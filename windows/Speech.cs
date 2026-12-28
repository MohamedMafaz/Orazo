using System;
using System.IO;
using System.Text;
using System.Runtime.InteropServices;
using System.Web.Script.Serialization;
using System.Collections.Generic;

sealed class Speech : IDisposable {
    const string Lib = "libvosk.dll";
    [DllImport(Lib)] static extern void vosk_set_log_level(int level);
    [DllImport(Lib)] static extern IntPtr vosk_model_new(string path);
    [DllImport(Lib)] static extern void vosk_model_free(IntPtr model);
    [DllImport(Lib)] static extern IntPtr vosk_recognizer_new(IntPtr model, float rate);
    [DllImport(Lib)] static extern void vosk_recognizer_free(IntPtr rec);
    [DllImport(Lib)] static extern int vosk_recognizer_accept_waveform(IntPtr rec, byte[] bytes, int len);
    [DllImport(Lib)] static extern IntPtr vosk_recognizer_result(IntPtr rec);
    [DllImport(Lib)] static extern IntPtr vosk_recognizer_partial_result(IntPtr rec);
    [DllImport(Lib)] static extern IntPtr vosk_recognizer_final_result(IntPtr rec);
    IntPtr model, rec;
    readonly JavaScriptSerializer json = new JavaScriptSerializer();
    string last = "";
    public Speech() {
        vosk_set_log_level(-1);
        model = vosk_model_new("vosk-model-small-en-us-0.15");
        if (model == IntPtr.Zero) throw new Exception("English model missing. Rebuild the Windows package.");
    }
    public void Begin() {
        if(rec != IntPtr.Zero) vosk_recognizer_free(rec);
        rec = vosk_recognizer_new(model,16000);
        last = "";buffered=0;
        if(rec == IntPtr.Zero) throw new Exception("Could not start speech recognition.");
    }
    public bool Feed(byte[] pcm, Action<string,bool> emit) {
        if(rec == IntPtr.Zero) return false;
        var status = pcm == null ? 1 : vosk_recognizer_accept_waveform(rec,pcm,pcm.Length);
        if(status < 0) throw new Exception("Could not decode audio.");
        bool final = status == 1;
        IntPtr raw = pcm == null ? vosk_recognizer_final_result(rec) :
            final ? vosk_recognizer_result(rec) : vosk_recognizer_partial_result(rec);
        var value = json.Deserialize<Dictionary<string,string>>(Marshal.PtrToStringAnsi(raw))[final ? "text" : "partial"];
        if(final || (value.Length > 0 && value != last)) emit(value,final);
        last = final ? "" : value;
        return final;
    }
    public static IEnumerable<byte[]> Wav(string file) {
        using(var f=new BinaryReader(File.OpenRead(file))) {
            if(f.ReadUInt32()!=0x46464952) throw new InvalidDataException("Expected WAV");
            f.ReadUInt32();
            if(f.ReadUInt32()!=0x45564157) throw new InvalidDataException("Expected WAVE");
            bool ok=false;
            while(f.BaseStream.Position+8<=f.BaseStream.Length) {
                var tag=Encoding.ASCII.GetString(f.ReadBytes(4));
                int n=f.ReadInt32();
                if(n<0 || f.BaseStream.Position+n>f.BaseStream.Length) throw new InvalidDataException();
                long next=f.BaseStream.Position+n+(n&1);
                if(tag=="fmt " && n>=16) {
                    ok=f.ReadUInt16()==1 && f.ReadUInt16()==1 && f.ReadUInt32()==16000 && f.ReadUInt32()==32000 && f.ReadUInt16()==2 && f.ReadUInt16()==16;
                }
                if(tag=="data" && ok) {
                    while(n>0) { int size=Math.Min(n,3200);yield return f.ReadBytes(size); n-=size; }
                    yield break;
                }
                f.BaseStream.Position=next;
            }
            throw new InvalidDataException("Expected 16 kHz mono PCM16.");
        }
    }
    int buffered;
    public void Decode(byte[] pcm, Whisper whisper, Action<string,bool> emit, Action refining) {
        if(whisper!=null && whisper.Tamil){whisper.TamilAudio(pcm,emit,refining);return;}
        if(whisper!=null){whisper.Append(pcm);if(pcm!=null)buffered+=pcm.Length;}
        var boundary=Feed(pcm,(text,final)=>{
            if(final && whisper!=null){
                if(refining!=null && text.Length>0)refining();
                text=whisper.Finish(text);
            }
            if(!String.IsNullOrWhiteSpace(text))emit(text,final);
        });
        if(boundary){buffered=0;if(whisper!=null)whisper.Clear();}
        else if(whisper!=null && buffered>=32000*20){Decode(null,whisper,emit,refining);Begin();}
    }
    public static void Transcribe(string file, string output, bool refine, bool tamil=false) {
        var results=new List<string>();
        using(var whisper=refine?new Whisper(true,tamil):null)
        using(var s=new Speech()){
            s.Begin();
            Action<string,bool> collect=(t,done)=>{if(done)results.Add(t);};
            foreach(var bytes in Wav(file))s.Decode(bytes,whisper,collect,null);
            s.Decode(null,whisper,collect,null);
        }
        if(results.Count==0) throw new Exception("No transcript");
        File.WriteAllLines(output,results);
    }
    public void Dispose() {
        if(rec!=IntPtr.Zero) vosk_recognizer_free(rec);
        if(model!=IntPtr.Zero) vosk_model_free(model);
        rec=model=IntPtr.Zero;
    }
}
