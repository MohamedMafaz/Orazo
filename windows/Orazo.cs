using System;
using System.IO;
using System.Drawing;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Collections.Concurrent;
using System.Web.Script.Serialization;
using System.Net.Http;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class Orazo : Form {
    const string Origin="https://orazo.local/";
    readonly WebView2 view = new WebView2 { Dock=DockStyle.Fill };
    readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength=16000000 };
    readonly BlockingCollection<string> audio=new BlockingCollection<string>(500);
    readonly Dictionary<string,string> config = new Dictionary<string,string>();
    readonly HttpClient http = new HttpClient(new HttpClientHandler{AllowAutoRedirect=false}) { Timeout=TimeSpan.FromSeconds(25) };
    readonly bool test;
    string Get(string k) { string v;return Environment.GetEnvironmentVariable(k) ?? (config.TryGetValue(k,out v)? v : ""); }
    [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [STAThread] static int Main(string[] args) {
        Directory.SetCurrentDirectory(AppDomain.CurrentDomain.BaseDirectory);
        try {
            if(args.Length==3 && args[0]=="--transcribe-ta"){Speech.Transcribe(args[1],args[2],true,true);return 0;}
            if(args.Length==3 && (args[0]=="--transcribe" || args[0]=="--transcribe-whisper")) {
                Speech.Transcribe(args[1],args[2],args[0]=="--transcribe-whisper");return 0;
            }
            SetProcessDPIAware();
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new Orazo(args.Length>0 && args[0]=="--test"));
            return Environment.ExitCode;
        } catch(Exception e) {
            File.WriteAllText("startup-error.txt",e.ToString());
            if(args.Length==0) MessageBox.Show(e.Message,"Orazo");
            return 1;
        }
    }
    Orazo(bool testing) {
        test=testing;
        Text="Orazo | Voice"; Width=1260; Height=790; MinimumSize=new Size(810,540);
        StartPosition=FormStartPosition.CenterScreen;
        if(File.Exists("Orazo.ico")) Icon=new Icon("Orazo.ico");
        if(test) {ShowInTaskbar=false;Opacity=0;}
        Controls.Add(view);
        foreach(string file in new[]{@"..\..\.env",".env"}) {
            if(!File.Exists(file) || (file.StartsWith("..") && !File.Exists(@"..\..\app\src-tauri\Cargo.toml"))) continue;
            foreach(string line in File.ReadAllLines(file)) {
                int i=line.IndexOf('=');
                if(i>0 && !line.TrimStart().StartsWith("#"))config[line.Substring(0,i).Trim()]=line.Substring(i+1).Trim().Trim('"','\'');
            }
        }
        Shown+=async (sender,args)=>{
            try {
                var profile=test?Path.Combine(Path.GetTempPath(),"Orazo-Voice-Test"):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Orazo","WebView");
                var env=await CoreWebView2Environment.CreateAsync(null,profile);
                await view.EnsureCoreWebView2Async(env);
                var web=view.CoreWebView2;
                web.SetVirtualHostNameToFolderMapping("orazo.local",Path.GetFullPath("ui"),CoreWebView2HostResourceAccessKind.DenyCors);
                web.NavigationStarting+=(s,e)=>{if(!e.Uri.StartsWith(Origin,StringComparison.Ordinal))e.Cancel=true;};
                web.NewWindowRequested+=(s,e)=>e.Handled=true;
                web.Settings.AreHostObjectsAllowed=false;
                web.Settings.AreDefaultContextMenusEnabled=false;
                web.Settings.IsStatusBarEnabled=false;
                web.WebMessageReceived+=(s,e)=>{
                    if(!e.Source.StartsWith(Origin,StringComparison.Ordinal))return;
                    try {Receive(e.TryGetWebMessageAsString());}
                    catch(Exception ex) {Send(new{type="error",message=ex.Message});}
                };
                var worker=new Thread(Decode){IsBackground=true};worker.Start();
                web.Navigate(Origin+"index.html"+(test?"?selftest=1":""));
            }catch(Exception e){Fail(e.ToString());}
        };
        FormClosing+=(s,e)=>{audio.CompleteAdding();http.Dispose();};
        if(test){
            var timer=new System.Windows.Forms.Timer{Interval=60000};
            timer.Tick+=(s,e)=>{timer.Stop();Fail("Window timed out");};timer.Start();
        }
    }
    void Fail(string msg){
        File.WriteAllText("startup-error.txt",msg);
        if(!test)MessageBox.Show(msg,"Orazo could not start");
        Environment.ExitCode=1;Close();
    }
    void Send(object message){
        if(IsDisposed || Disposing || !IsHandleCreated)return;
        if(InvokeRequired){
            try {BeginInvoke(new Action<object>(Send),message);}catch(InvalidOperationException){}
            return;
        }
        view.CoreWebView2.PostWebMessageAsJson(json.Serialize(message));
    }
    void Decode(){
        Speech engine=null;
        Whisper accurate=null;
        bool refine=false;
        string session="";
        try {
            foreach(string line in audio.GetConsumingEnumerable()){
                try {
                    var fields=line.Split(new[]{':'},3);
                    if(fields[0]=="start"){
                        session=fields[1]; if(engine==null) engine=new Speech(); engine.Begin();
                        bool tamil=fields.Length==3 && fields[2]=="ta";
                        refine=fields.Length==3 && (tamil||fields[2]=="whisper"||fields[2]=="base");
                        if(refine){
                            bool small=tamil||(fields[2]=="whisper"&&Whisper.SmallAvailable);
                            if(accurate!=null && (accurate.Small!=small || accurate.Tamil!=tamil)){accurate.Dispose();accurate=null;}
                            if(accurate==null)accurate=new Whisper(small,tamil);
                            accurate.ResetTamil();
                        }
                        Send(new {type="ready",session});continue;
                    }
                    if(session=="" || session!=fields[1])continue;
                    bool end=fields[0]=="stop";
                    byte[] pcm=end?null:Convert.FromBase64String(fields[2]);
                    engine.Decode(pcm,refine?accurate:null,
                        (value,final)=>Send(new{type="speech",value,final,session}),
                        ()=>Send(new{type="refining",session}));
                    if(end){Send(new{type="ended",session});session="";}
                } catch(Exception e){Send(new{type="error",message=e.Message,session});session="";}
            }
        }finally{if(engine!=null)engine.Dispose();if(accurate!=null)accurate.Dispose();}
    }
    bool installing;
    async void InstallWhisper(){
        if(installing)return;
        installing=true;
        try{
            await Whisper.Install(s=>Send(new{type="download",message=s}));
            using(var check=new Whisper()){}
            Send(new{type="download",done=true});
        }catch(Exception e){Send(new{type="download",error=e.GetBaseException().Message});}
        finally{installing=false;}
    }
    FormWindowState previous;
    void Receive(string msg){
        if(msg=="hello"){
            Send(new{type="config",whisper=Whisper.Available||Whisper.SmallAvailable,small=Whisper.SmallAvailable,tamil=Whisper.TamilAvailable,openai=Get("OPENAI_API_KEY")!="",router=Get("OPENROUTER_API_KEY")!="",ollama=Get("OLLAMA_MODEL"),images=Get("BASETEN_API_KEY")!="" && Get("BASETEN_URL")!=""});
        }else if(msg=="install-whisper" && !test){InstallWhisper();
        }else if(msg=="full"){
            previous=WindowState;WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;WindowState=FormWindowState.Maximized;
        }else if(msg=="restore"){
            WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.Sizable;WindowState=previous;
        }else if(msg.StartsWith("test:") && test){
            File.WriteAllText("window-test.txt",msg);
            Environment.ExitCode=msg=="test:passed"?0:1;Close();
        }else if(msg.StartsWith("ai:")){Ask(msg.Substring(3));}
        else if(msg.StartsWith("start:") || msg.StartsWith("stop:") || msg.StartsWith("pcm:")){
            if(msg.Length>250000 || !audio.TryAdd(msg))Send(new{type="error",message="Audio queue full. Please restart listening."});
        }
    }
    async void Ask(string payload) {
        int id=0;
        try {
            var data=json.Deserialize<Dictionary<string,string>>(payload);
            id=int.Parse(data["id"]);
            var provider=data["provider"];
            string url, key, model=Get("CANVAS_MODEL");
            object body;
            if(provider=="baseten"){
                url=Get("BASETEN_URL");key=Get("BASETEN_API_KEY");
                if(!url.StartsWith("https://") || !new Uri(url).Host.EndsWith(".baseten.co"))throw new Exception("Set a Baseten HTTPS endpoint.");
                body=new{prompt=data["text"]+", high quality photograph, plain background",width=768,height=768};
            }else {
                if(provider=="openai"){
                    url="https://api.openai.com/v1/chat/completions";key=Get("OPENAI_API_KEY");
                    model=model==""?"gpt-4.1-mini":model.Replace("openai/","");
                }else if(provider=="router"){
                    url="https://openrouter.ai/api/v1/chat/completions";key=Get("OPENROUTER_API_KEY");
                    if(model=="")model="openai/gpt-4.1-mini";
                }else if(provider=="ollama"){
                    url="http://127.0.0.1:11434/v1/chat/completions";key="";model=Get("OLLAMA_MODEL");
                    if(model=="")throw new Exception("Set OLLAMA_MODEL to an installed model.");
                }else throw new Exception("Unknown provider");
                body=new{model,messages=new[]{new{role="system",content=data["instructions"]},new{role="user",content=data["text"]}}};
            }
            if(provider!="ollama" && key=="")throw new Exception("Missing provider key");
            using(var request=new HttpRequestMessage(HttpMethod.Post,url)){
                if(key!="")request.Headers.Authorization=new System.Net.Http.Headers.AuthenticationHeaderValue(provider=="baseten"?"Api-Key":"Bearer",key);
                request.Content=new StringContent(json.Serialize(body),Encoding.UTF8,"application/json");
                using(var response=await http.SendAsync(request)){
                    response.EnsureSuccessStatusCode();
                    var obj=json.Deserialize<Dictionary<string,object>>(await response.Content.ReadAsStringAsync());
                    string value;
                    if(provider=="baseten")value=(string)obj["result"];
                    else {
                        var choice=(Dictionary<string,object>)((object[])obj["choices"])[0];
                        value=(string)((Dictionary<string,object>)choice["message"])["content"];
                    }
                    Send(new{type="ai",id,value});
                }
            }
        }catch(Exception e){Send(new{type="ai",id,error=e.Message});}
    }
}
