// Prefer the laptop array when Windows routes audio to an idle headset.
// Never switch input mid-phrase. A manual choice, including Default, wins.
globalThis.OrazoMic=(()=>{
 'use strict';
 function choose(devices,preference){
   const inputs=devices.filter(d=>d.kind==='audioinput'&&d.deviceId&&!['default','communications'].includes(d.deviceId));
   const builtIn=inputs.find(d=>/microphone array|array microphone|internal mic|built[- ]in mic/i.test(d.label));
   const selected=preference==='default'?null:inputs.find(d=>d.deviceId===preference)||builtIn;
   return {inputs,id:selected?.deviceId||''};
 }
 async function open(media,preference,refresh,cancelled){
   const request=id=>media.getUserMedia({audio:{
     deviceId:id?{exact:id}:undefined,channelCount:1,autoGainControl:true,
     echoCancellation:true,noiseSuppression:true
   }});
   let current;
   try{
     const initial=await refresh();
     if(cancelled())return null;
     // Before the first permission grant WebView can conceal device names.
     current=await request(initial);
     if(cancelled())return null;
     const confirmed=await refresh();
     if(cancelled())return null;
     const actual=current.getAudioTracks()[0].getSettings().deviceId;
     if(confirmed && confirmed!==initial && confirmed!==actual && preference!=='default'){
       current.getTracks().forEach(track=>track.stop());
       current=await request(confirmed);
     }
     if(cancelled())return null;
     const result=current;current=null;
     return result;
   }finally{current?.getTracks().forEach(track=>track.stop())}
 }
 function signalMonitor(start){
   let last=start,heard=false;
   return (now,rms=0)=>{
     if(rms>=0.0015){heard=true;last=now}
     return now-last>=(heard?12000:4000);
   };
 }
 return {choose,open,signalMonitor};
})();
