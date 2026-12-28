using System;
using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Threading.Tasks;
using System.Collections.Generic;
using SherpaOnnx;

sealed class Whisper : IDisposable {
    const string Folder="sherpa-onnx-whisper-base.en";
    static readonly string[] files={"base.en-encoder.int8.onnx","base.en-decoder.int8.onnx","base.en-tokens.txt"};
    const string Source="https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/"+Folder+".tar.bz2";
    readonly OfflineRecognizer recognizer;
    readonly List<float> samples=new List<float>();
    bool tooLong;
    public static bool Available {
        get { foreach(var f in files)if(!File.Exists(Path.Combine(Folder,f)))return false;return true; }
    }
    const string LargeFolder="sherpa-onnx-whisper-small.en";
    public static bool SmallAvailable {
        get { foreach(var f in files)if(!File.Exists(Path.Combine(LargeFolder,f.Replace("base.en","small.en"))))return false;return true; }
    }
    public readonly bool Small;
    const string Multi="sherpa-onnx-whisper-small";
    public readonly bool Tamil;
    public static bool TamilAvailable {get{foreach(var f in files)if(!File.Exists(Path.Combine(Multi,f.Replace("base.en","small"))))return false;return true;}}
    // Tamil uses waveform endpoints. No English recognizer guesses are emitted.
    readonly List<byte[]> lead=new List<byte[]>();
    int speechSamples,quietSamples,voicedSamples;
    public void ResetTamil(){
        lead.Clear();speechSamples=quietSamples=voicedSamples=0;Clear();
    }
    public void TamilAudio(byte[] bytes, Action<string,bool> emit, Action refining){
        if(bytes!=null){
            int n=bytes.Length/2;
            double sum=0;
            for(int i=0;i<n;i++){double x=BitConverter.ToInt16(bytes,i*2)/32768.0;sum+=x*x;}
            bool voice=n>0 && sum/n>0.00000625;
            if(!voice && speechSamples==0){
                lead.Add(bytes);if(lead.Count>3)lead.RemoveAt(0);return;
            }
            if(speechSamples==0){foreach(var p in lead)Append(p);lead.Clear();}
            Append(bytes);speechSamples+=n;
            if(voice){quietSamples=0;voicedSamples+=n;}else quietSamples+=n;
            if(quietSamples<11200 && speechSamples<192000 && !(speechSamples>=128000 && quietSamples>=3200))return;
        }
        try{
            if(voicedSamples>=3200){
                if(refining!=null)refining();
                string text=Finish("");
                if(!String.IsNullOrWhiteSpace(text))emit(text,true);
            }
        }finally{ResetTamil();}
    }

    public Whisper(bool useSmall=true,bool tamil=false){
        Tamil=tamil;
        if(tamil&&!TamilAvailable)throw new FileNotFoundException("Tamil model files are missing.");
        Small=tamil||(useSmall && SmallAvailable);
        Func<string,string> path=f=>Tamil?Path.Combine(Multi,f.Replace("base.en","small")):Small?Path.Combine(LargeFolder,f.Replace("base.en","small.en")):Path.Combine(Folder,f);
        if(!Small&&!Available)throw new FileNotFoundException("Download Whisper from Speech settings first.");
        var cfg=new OfflineRecognizerConfig();
        cfg.FeatConfig.SampleRate=16000;
        cfg.FeatConfig.FeatureDim=80;
        cfg.ModelConfig.NumThreads=Math.Min(Small?4:2,Environment.ProcessorCount);
        cfg.ModelConfig.Whisper.TailPaddings=100;
        cfg.ModelConfig.Provider="cpu";
        cfg.ModelConfig.Whisper.Encoder=path(files[0]);
        cfg.ModelConfig.Whisper.Decoder=path(files[1]);
        cfg.ModelConfig.Whisper.Language=Tamil?"ta":"en";
        cfg.ModelConfig.Whisper.Task="transcribe";
        cfg.ModelConfig.Tokens=path(files[2]);
        cfg.DecodingMethod="greedy_search";
        recognizer=new OfflineRecognizer(cfg);
    }
    public void Clear(){samples.Clear();tooLong=false;}
    public void Append(byte[] bytes){
        if(bytes==null||tooLong)return;
        // Keep the complete live transcript if speech outlasts Whisper's window.
        if(samples.Count+bytes.Length/2>16000*29){tooLong=true;return;}
        for(int i=0;i+1<bytes.Length;i+=2)samples.Add(BitConverter.ToInt16(bytes,i)/32768f);
    }
    static bool Repeating(string result,string draft){
        // A decoder loop can replace an entire phrase with repeated tokens.
        var words=System.Text.RegularExpressions.Regex.Split(result.ToLowerInvariant().Trim(' ','.','!','?'),@"[\s,.!?]+");
        if(words.Length<6 || words.Length<draft.Split(' ').Length*1.5)return false;
        for(int period=1;period<=words.Length/3;period++){
            int matched=period;
            while(matched<words.Length && words[matched]==words[matched%period])matched++;
            if(matched>=period*3 && matched*5>=words.Length*4)return true;
        }
        return false;
    }
    public string Finish(string draft){
        if(tooLong || samples.Count<4000){Clear();return draft;}
        // Recover a phrase even if the draft decoder missed it. Reject
        // silence before asking the second decoder to interpret empty audio.
        int first=-1,last=-1,loud=0;double peak=0;
        for(int i=0;i+320<=samples.Count;i+=320){
            double power=0;
            for(int j=i;j<i+320;j++){power+=samples[j]*samples[j];peak=Math.Max(peak,Math.Abs(samples[j]));}
            if(power/320>(Tamil?0.00000625:0.000016)){if(first<0)first=i;last=i+320;loud++;}
        }
        bool missing=String.IsNullOrWhiteSpace(draft);
        if(missing && (loud<9 || peak<(Tamil?0.007:0.025))){Clear();return "";}
        int start=Math.Max(0,first-5600);
        int end=last<0?samples.Count:Math.Min(samples.Count,last+8000);
        var segment=new float[Math.Max(16000,end-start)];
        samples.CopyTo(start,segment,0,end-start);Clear();
        if(peak>0.005 && peak<0.25){float gain=(float)Math.Min(6,0.4/peak);for(int i=0;i<segment.Length;i++)segment[i]*=gain;}
        using(var s=recognizer.CreateStream()){
            s.SetOption("max_tokens_per_second",Tamil?"32":"10");
            s.SetOption("max_context_tokens",Tamil?"-1":"320");
            s.AcceptWaveform(16000,segment);
            recognizer.Decode(s);
            string result=System.Text.RegularExpressions.Regex.Replace(s.Result.Text, @"(?:\s*//)+\s*$", "").Trim().TrimEnd('/').Trim();
            if(missing && (result.Length<2 || (!Tamil && result.Split(' ').Length>2+(last-first)/2000) ||
                System.Text.RegularExpressions.Regex.IsMatch(result,@"^(thank you|thanks|you|the|thank you for watching|subscribe)[.!?]*$",System.Text.RegularExpressions.RegexOptions.IgnoreCase)))return "";
            return result.Length==0||result.StartsWith("[")||result.StartsWith("(")||Repeating(result,draft)?draft:result;
        }
    }
    public void Dispose(){recognizer.Dispose();}
    public static async Task Install(Action<string> progress){
        if(Available)return;
        const string part=Folder+".part";
        long start=File.Exists(part)?new FileInfo(part).Length:0;
        using(var client=new HttpClient{Timeout=TimeSpan.FromMinutes(30)})
        using(var req=new HttpRequestMessage(HttpMethod.Get,Source)){
            if(start>0)req.Headers.Range=new System.Net.Http.Headers.RangeHeaderValue(start,null);
            using(var resp=await client.SendAsync(req,HttpCompletionOption.ResponseHeadersRead)){
                if((int)resp.StatusCode==416){File.Delete(part);throw new IOException("Incomplete archive. Retry the download.");}
                resp.EnsureSuccessStatusCode();
                if((int)resp.StatusCode!=206)start=0;
                else if(resp.Content.Headers.ContentRange==null||resp.Content.Headers.ContentRange.From!=start)throw new IOException("Unexpected range for voice model.");
                var count=start;
                using(var input=await resp.Content.ReadAsStreamAsync())
                using(var output=new FileStream(part,start>0?FileMode.Append:FileMode.Create,FileAccess.Write)){
                    var buffer=new byte[131072]; int size;
                    while((size=await input.ReadAsync(buffer,0,buffer.Length))>0){
                        if(count+size>245000000)throw new IOException("Unexpected model size.");
                        if(count/1048576!=(count+size)/1048576)progress(((count+size)/1048576)+" MB downloaded");
                        count+=size;
                        await output.WriteAsync(buffer,0,size);
                    }
                }
                if(resp.Content.Headers.ContentLength.HasValue && count-start!=resp.Content.Headers.ContentLength.Value)throw new IOException("Partial download. Retry to resume.");
            }
        }
        progress("Preparing model");
        await Task.Run(()=>{
            string tmp="voice-"+Guid.NewGuid().ToString("N");
            Directory.CreateDirectory(tmp);
            var args="-xf "+part+" -C "+tmp;
            foreach(string f in files)args+=" "+Folder+"/"+f;
            var info=new ProcessStartInfo(Path.Combine(Environment.SystemDirectory,"tar.exe"),args){UseShellExecute=false,CreateNoWindow=true};
            using(var p=Process.Start(info)){
                p.WaitForExit();
                if(p.ExitCode!=0){File.Delete(part);throw new IOException("Incomplete model. Please retry.");}
            }
            foreach(var f in files){
                var item=new FileInfo(Path.Combine(tmp,Folder,f));
                if(!item.Exists||item.Length<10000||(item.Attributes & FileAttributes.ReparsePoint)!=0)throw new IOException("Invalid speech model");
            }
            Directory.CreateDirectory(Folder);
            foreach(var f in files)File.Copy(Path.Combine(tmp,Folder,f),Path.Combine(Folder,f),true);
            foreach(var f in files)File.Delete(Path.Combine(tmp,Folder,f));
            Directory.Delete(Path.Combine(tmp,Folder));Directory.Delete(tmp);
            File.Delete(part);
        });
    }
}

