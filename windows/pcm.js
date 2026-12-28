class Capture extends AudioWorkletProcessor {
 constructor(){
   super();this.pcm=new Int16Array(1600);this.offset=0;
   this.port.onmessage=()=>{
     if(this.offset)this.port.postMessage(this.pcm.slice(0,this.offset));
     this.port.postMessage(null);this.done=true;
   };
 }
 process(inputs){
   if(this.done)return false;
   const channel=inputs[0][0];
   if(channel)for(const sample of channel){
     this.pcm[this.offset++]=Math.round(32767*Math.max(-1,Math.min(1,sample)));
     if(this.offset===1600){this.port.postMessage(this.pcm);this.offset=0}
   }
   return true;
 }
}
registerProcessor('capture',Capture);
