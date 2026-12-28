(() => {
'use strict';
const bridge=window.chrome.webview,send=text=>bridge.postMessage(text);
const board=new OrazoBoard.Board(), testing=location.search==='?selftest=1';
const status=text=>{$('status').textContent=text;$('status').title=text};
const input=$('speechInput'),pending=new Map();
let requests=0,queue=Promise.resolve(),epoch=0,session=0,active=false,ending=false;
let stream,ctx,node,source,trackTimer;
const testData=[];
let testRefinements=0;
let photos,photoPage=0,photoMatches=[],photoTimer;
const pageSize=24;
const photosReady=fetch('photos/index.json',{cache:'no-store'}).then(async response=>{
 if(!response.ok)return;
 photos=new OrazoPhotos.Photos(await response.json());
 try{
   const pack=await fetch('local/topics.json',{cache:'no-store'});
   if(pack.ok){
     photos.albums=new OrazoAlbums.Albums(await pack.json());
     for(const label of ['Mafaz','WorldSkills','UCE DGL']){
       if(!photos.albums.find(label))continue;
       const button=document.createElement('button');button.textContent=label;
       button.onclick=()=>{$('photoQuery').value=label;listPhotos()};
       $('photoTopics').append(button);
     }
   }
 }catch(e){if(testing)send('test:Album pack '+e.message)}
 board.photos=photos;
 $('browsePhotos').textContent='Photos · '+(photos.rows.length+(photos.albums?.rows.length||0)).toLocaleString('en-US');
 $('browsePhotos').hidden=$('photoExample').hidden=false;
}).catch(error=>{if(testing)send('test:Photo index failure '+error.message);else status('Photo library unavailable. Offline drawings are still available.')});
function listPhotos(page=0){
 const query=$('photoQuery').value.trim();
 const results=$('photoResults');
 photoMatches=photos.search(query);
 photoPage=Math.min(page,Math.max(0,Math.ceil(photoMatches.length/pageSize)-1));
 const start=photoPage*pageSize,end=Math.min(start+pageSize,photoMatches.length);
 $('photoCount').textContent=photoMatches.length?(start+1)+'–'+end+' of '+photoMatches.length.toLocaleString('en-US'):'No matches';
 $('prevPage').disabled=photoPage===0;
 $('nextPage').disabled=end>=photoMatches.length;
 for(const b of $('photoTopics').children)b.setAttribute('aria-pressed',String((query||'All').toLowerCase()===b.textContent.toLowerCase()));
 results.replaceChildren();
 if(!end){
   const empty=document.createElement('p');empty.textContent='Try a shorter phrase or another subject.';results.append(empty);
 }
 for(const row of photoMatches.slice(start,end)){
   const b=document.createElement('button'),img=new Image(),license=photos.licenses.get(row.license);
   img.alt=row.captions[0];img.loading='lazy';img.decoding='async';img.src=OrazoPhotos.url(row);
   b.title=row.local?img.alt+' (local photo)':[img.alt,'COCO 2017 · '+row.id,license?.name,license?.url,row.source].filter(Boolean).join('\n');
   b.onclick=()=>{
     epoch++;board.put(photos.tile(row,query));draw();$('photoPicker').close();
     status('Offline photo · Say “next photo” for another');
   };
   b.append(img);results.append(b);
 }
 results.scrollTop=0;
}
$('browsePhotos').onclick=()=>{listPhotos();$('photoPicker').showModal();$('photoQuery').focus()};
$('closePhotos').onclick=()=>$('photoPicker').close();
$('photoQuery').oninput=()=>{clearTimeout(photoTimer);photoTimer=setTimeout(()=>listPhotos(),120)};
$('prevPage').onclick=()=>listPhotos(photoPage-1);
$('nextPage').onclick=()=>listPhotos(photoPage+1);
for(const button of $('photoTopics').children)button.onclick=()=>{
 $('photoQuery').value=button.textContent==='All'?'':button.textContent;listPhotos();
};
let dictating=false,voiceTimer,flush,started=false;
const fixSpeech=t=>OrazoDictation.correct(t,testing?'':$('corrections').value,testing||$('techWords').checked);
let smallModel=false,tamilModel=false;
function orazoRoute(raw){
 const text=raw.normalize('NFC').trim();
 if(!/[\u0B80-\u0BFF]/u.test(text))return raw;
 const clean=text.replace(/[.!?,।]+$/gu,'').trim();
 const commands=[
 [/^(?:அடுத்த|வேறொரு|வேற)\s*(?:படம்|படத்தை|போட்டோ)(?:\s*(?:காட்டு|காட்டுங்கள்|காட்டுங்க))?$/u,'Next photo'],
 [/^(?:பலகையை|திரையை|அனைத்தையும்|எல்லாவற்றையும்|போர்டை)\s*(?:அழி|அழிக்கவும்|காலி செய்|அழித்துவிடு|கிளியர் பண்ணு)$/u,'Clear the board'],
 [/^(?:முந்தைய நிலைக்கு திரும்பு|பின்செல்|திரும்பப் பெறு|அன்டூ)$/u,'Undo'],
 [/^(?:தலைப்பு|குறிப்பு)\s+(.+)$/u,'Note ']
 ];
 for(const [pattern,key] of commands){const m=clean.match(pattern);if(m)return key+(m[1]||'')}
 if(/வேண்டாம்|காட்டாதே|காட்டாதீ|அழிக்காதே/u.test(clean))return text;
 const words=[
 ['Mafaz','மஃ?பாஸ|மஃ?பஸ்|மஃ?பாஜ்'],
 ['WorldSkills','வேர்ல்ட்\\s*ஸ்கில்ஸ்|உலகத்?\\s*திறன் போட்டி'],
 ['UCE DGL','திண்டுக்கல்.{0,24}பொறியியல் கல்லூரி|பொறியியல் கல்லூரி.{0,14}திண்டுக்கல்|யூ சி இ'],
 ['Zebras','வரிக்?\\s*குதிரை|ஜீப்ரா|ஸீப்ரா'],['Giraffes','ஒட்டகச்?\\s*சிவிங்கி'],['Elephants','யானை'],['Dogs','நாய்|நாய்க|நாயி'],['Cats','பூனை'],['Birds','பறவை'],['Horses','குதிரை'],['Cows','பசு|மாடு|மாடுக'],['Sheep','செம்மறியாடு'],['Bears','கரடி'],['Airplanes','விமான|ஏரோபிளேன்'],['Cars','கார்(?=$|[ .,!]|கள்|கள|இல்|ல்|ஐ|உம்)|காரை|காரும்|காரில்'],['Bicycles','மிதிவண்டி|சைக்கிள்'],['Motorcycles','மோட்டார் சைக்கிள்|பைக்'],['Bus','பேருந்த|பஸ்'],['Train','ரயில்|ரயில்க|தொடர்வண்டி'],['Boat','படகு|படகி|படகுக'],['Truck','லாரி|சரக்குந்து'],['Laptop','மடிக்கணினி|லேப்டாப்'],['Phone','கைபேசி|தொலைபேசி|செல்போன்'],['Keyboard','விசைப்பலகை'],['Mouse','சுட்டி|மவுஸ்'],['TV','தொலைக்காட்சி'],['Clock','கடிகார'],['Smart watch','ஸ்மார்ட் வாட்ச்'],['Apple','ஆப்பிள்'],['Banana','வாழைப்பழ'],['Orange','ஆரஞ்சு'],['Pizza','பீட்சா|பீஸ்ஸா'],['Cake','கேக்'],['Sandwich','சாண்ட்விச்'],['Carrot','கேரட்'],['Chair','நாற்காலி'],['Bottle','பாட்டில்'],['Cup','கோப்பை'],['Book','புத்தக'],['Umbrella','குடை'],['Backpack','முதுகுப்பை'],['Kite','பட்டம்'],['Ball','பந்து'],['Python','பைதான்|பைத்தான்|பைதன்|பைத்தன்'],['Google','கூகுள்|கூகிள்'],['JavaScript','ஜாவாஸ்கிரிப்ட்'],['GitHub','கிட்ஹப்'],['Database','தரவுத்தள'],['Computer','கணினி']
 ];
 const places=[['grasslands','புல்வெளி|புல் வெளி'],['the beach','கடற்கரை'],['the river','ஆறு|ஆற்றி|நதி'],['mountains','மலை'],['the forest','காடு|காட்டி|வனம்|வனத்தி'],['the sky','வானம்|வானத்தி'],['the ocean','கடல்|கடலி'],['the road','சாலை'],['the park','பூங்கா'],['a desk','மேசை'],['the city','நகரம்|நகரத்தி'],['the kitchen','சமையலறை']];
 const matches=entries=>entries.map(([name,ta])=>{
   const aliases={Zebras:'zebras?',Dogs:'dogs?',Cats:'cats?',Birds:'birds?',Elephants:'elephants?',Airplanes:'(air)?planes?',Bicycles:'bikes?|bicycles?',Cars:'cars?',Giraffes:'giraffes?'};
   const rx=new RegExp('(?:^|[^\\p{L}\\p{M}])(?:'+ta+'|(?:'+(aliases[name]||name.replace(/^(the |a )/,''))+')(?![a-z]))','iu');
   return {name,pos:clean.search(rx)};
 }).filter(x=>x.pos>=0).sort((a,b)=>a.pos-b.pos).map(x=>x.name);
 const names=matches(words),place=matches(places)[0];
 if(names.includes('Mafaz')&&names.includes('WorldSkills'))return 'Mafaz competed at WorldSkills'+(/ஷாங்காய்|Shanghai/i.test(clean)?' Shanghai':'');
 if(names.length>=2&&/ஒப்பிட|வித்தியாச|வேறுபா|compare|versus/i.test(clean))return 'Compare '+names.slice(0,2).map(x=>x.replace(/s$/,'')).join(' and ');
 const subject=names[0];
 if(!subject)return place?'Show me a photo of '+place:text;
 if(subject==='WorldSkills')return subject+(/ஆசியா|asia/i.test(clean)?' Asia':/ஷாங்காய்|shanghai/i.test(clean)?' Shanghai':'');
 if(subject==='Mafaz')return 'Mohamed Mafaz P R';
 if(place){
   const verb=/பறக்|பறந்|பறக்க|fly/i.test(clean)?'fly':/ஓட|ஓடி|ஓடு|run/i.test(clean)?'run':/வாழ|வசிக்|live/i.test(clean)?'live':'';
   const link=/அருக|பக்கத்தி|near/i.test(clean)?'near':/கீழ்|கீழே|under/i.test(clean)?'under':/மேலே|மேலாக|மேல்|over/i.test(clean)?(verb==='fly'?'over':'on'):/beach|road|desk/.test(place)?'on':'in';
   return [subject,verb,link,place].filter(Boolean).join(' ');
 }
 return subject;
}
function setWhisper(){
 if(tamilModel&&!$('engine').querySelector('[value="ta"]'))$('engine').add(new Option("தமிழ் · Tamil (offline)","ta"));
 if(smallModel&&!$('engine').querySelector('[value="base"]'))$('engine').add(new Option('Whisper Base · faster','base'));
 if(!$('engine').querySelector('[value="whisper"]'))$('engine').add(new Option(smallModel?'Whisper Small · accurate':'Whisper Base · English','whisper'));
 $('install').hidden=true;
 const preferred=testing?'whisper':localStorage.getItem('voiceEngineV2');
 $('engine').value=tamilModel&&preferred==='ta'?'ta':preferred==='vosk'?'vosk':smallModel&&preferred==='base'?'base':'whisper';
 $('modelInfo').textContent=(smallModel?'Whisper Small and Base':'Whisper Base')+' installed. Whisper checks the audio after you pause. Early photo previews may show incorrect guesses.';
 showEngine();
}
function showEngine(){
 $('voiceSettings').textContent='Speech · '+({whisper:smallModel?'Small':'Whisper',ta:'தமிழ்',base:'Base',vosk:'Vosk'}[$('engine').value]);
}
$('voiceSettings').onclick=()=>$('speechOptions').showModal();
$('earlyPhotos').checked=!testing&&localStorage.getItem('earlyPhotos')==='yes';
$('corrections').value=localStorage.getItem('corrections')||'';
$('techWords').checked=localStorage.getItem('technical')!=='no';
$('saveSpeech').onclick=()=>{
 localStorage.setItem('earlyPhotos',$('earlyPhotos').checked?'yes':'no');
 localStorage.setItem('corrections',$('corrections').value);
 localStorage.setItem('technical',$('techWords').checked?'yes':'no');
 localStorage.setItem('voiceEngineV2',$('engine').value);
 showEngine();
 $('speechOptions').close();
};
$('install').onclick=()=>{
 $('install').disabled=true;
 $('modelInfo').textContent='Downloading the model from GitHub. Your voice stays local.';
 send('install-whisper');
};
$('dictate').onclick=()=>{
 if(active)return;
 dictating=!dictating;
 clearTimeout(voiceTimer);
 $('dictate').classList.toggle('on',dictating);
 $('dictate').textContent=dictating?'End dictation':'Win + H';
 $('mic').disabled=$('fixture').disabled=$('audioFile').disabled=dictating;
 input.focus();
 status(dictating?'Press Win + H for online voice typing. Pause to draw.':'Ready');
};
input.addEventListener('input',e=>{
 clearTimeout(voiceTimer);
 if(!dictating||e.isComposing)return;
 voiceTimer=setTimeout(()=>{
   if(dictating && input.value.trim() && document.activeElement===input){
     const text=input.value;input.value='';submit(orazoRoute(fixSpeech(text)));
   }
 },1550);
});
const device=$('device');
let micPreference=localStorage.getItem('orazoMic')||'auto',deviceScan=0;
device.onchange=()=>{
 micPreference=device.value||'default';
 localStorage.setItem('orazoMic',micPreference);
 device.title=device.selectedOptions[0].text;
};
async function microphones(){
 const scan=++deviceScan;
 try{
   const devices=await navigator.mediaDevices.enumerateDevices();
   if(scan!==deviceScan)return device.value;
   const {inputs,id}=OrazoMic.choose(devices,micPreference);
   device.length=1;
   inputs.forEach((d,i)=>device.add(new Option(d.label||'Microphone '+(i+1),d.deviceId)));
   device.value=id;
   device.title=device.selectedOptions[0].text;
 }catch{}
 return device.value;
}
let checkLevel,levelTimer;
function watchMic(track){
 const quiet=OrazoMic.signalMonitor(performance.now());
 let warned=false;
 checkLevel=rms=>{
   if(!active||ending)return;
   const silent=track.muted||quiet(performance.now(),rms);
   if(silent===warned)return;
   warned=silent;
   status(silent?'No mic signal. Unmute or stop and choose another input.':'Listening');
 };
 levelTimer=setInterval(()=>checkLevel?.(),500);
}
// Provisional speech may change. Keep it out of the undo stack and
// reconcile it with the final transcript before committing a board edit.
let cueTimer,cueId;
function cancelCue(){
 clearTimeout(cueTimer);cueId=null;
}
function speechCue(text){
 const tile=board.previewPhoto(text);
 if(!tile){
   cancelCue();
   if(board.preview)draw();
   return;
 }
 const key=tile.id+'|'+(tile.composition?.key||'');
 if(cueId===key)return;
 cancelCue();cueId=key;
 cueTimer=setTimeout(()=>{
   if(key!==cueId||!active||ending)return;
   $('welcome').hidden=true;
   renderBoard([tile]);
 },220);
}
function renderBoard(items,...args){
 demo.show(items,...args);
 const single=items.length===1?items[0]:null;
 const art=single?.url?.startsWith('local/')?'url('+single.url+')':'none';
 $('board').style.setProperty('--album-art',art);
 OrazoScenes.render($('board'),single);
 OrazoPosters.render($('board'),single);
}
function draw(){
 cancelCue();board.preview=null;
 $('welcome').hidden=board.items.length>0;
 renderBoard(...board.scene());
 $('undo').disabled=!board.history.length;
 $('clear').disabled=!board.items.length;
}
function request(provider,text){
 const id=String(++requests);
 return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{pending.delete(id);reject(Error('Provider timed out'))},30000);
   pending.set(id,result=>{clearTimeout(timer);result.error?reject(Error(result.error)):resolve(result.value)});
   send('ai:'+JSON.stringify({provider,id,text,instructions:OrazoBoard.prompt}));
 });
}
async function webImage(subject,logo){
 const signal=AbortSignal.timeout(8000);
 if(logo){
   const key=subject.toLowerCase().replace(/[^a-z0-9]+/g,'-');
   if(!key)throw Error('No logo name');
   const result=await fetch('https://api.iconify.design/logos/'+key+'.svg?height=512',{signal,credentials:'omit'});
   if(!result.ok || !result.headers.get('content-type')?.includes('image/svg+xml'))throw Error('No logo found');
   return URL.createObjectURL(await result.blob());
 }
 const params=new URLSearchParams({action:'query',format:'json',formatversion:'2',origin:'*',redirects:'1',prop:'pageimages',pithumbsize:'960',pilicense:'free',titles:subject});
 const result=await fetch('https://en.wikipedia.org/w/api.php?'+params,{signal,credentials:'omit'});
 const url=(await result.json()).query?.pages?.[0]?.thumbnail?.source;
 if(!url?.startsWith('https://upload.wikimedia.org/'))throw Error('No matching photo');
 const img=new Image();img.src=url;await img.decode();return url;
}
function submit(text){
 if(!text.trim())return;
 text=text.trim().slice(0,1200);
 $('heard').textContent=text;
 const provider=$('provider').value, token=epoch,web=$('webImages').checked,gen=$('gen').checked;
 queue=queue.then(async()=>{
   await photosReady;
   if(token!==epoch)return;
   const current=board.current;
   if(photos && current?.photoId && /^(?:(?:show|give)(?: me)? )?(?:the |a )?(?:next|another|different) (?:one|photo|picture|image)[.!?]*$/i.test(text)){
     const next=photos.next(current);
     if(!next||next.photoId===current.photoId){status('No other matching photo');return}
     board.put(next,'edit');draw();status('Offline photo');return;
   }
   let plan,warning;
   if(provider!=='local' && !board.autoPhoto(text)){
     status('Thinking…');
     try{
       const raw=await request(provider,JSON.stringify({board:JSON.parse(board.context()),sentence:OrazoBoard.normalize(text)}));
       plan=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));
     }catch(e){warning='Using offline mode · '+e.message}
   }
   if(token!==epoch)return;
   const photo=board.parse(text,plan);
   if(photo?.subject){
     let url,local;
     if(photos && !photo.logo && !/\b(?:icon|flag|logo)\b/i.test(photo.spoken)){
       const query=photo.subject.replace(/^(?:(?:a |the |an )?(?:real )?(?:photo|image|picture|photograph)s? (?:of |showing )?)?(?:a |an |the )?/i,'').replace(/\s+please$/i,'').trim();
       const match=query && (photos.albums?.mention(query)||photos.compose(query)||photos.pick(query,current?.photoId));
       if(match){
         const img=new Image();img.src=match.url;
         try{await img.decode();local=match;url=match.url}catch{}
       }
     }
     if(token!==epoch)return;
     if(!url && web && $('webImages').checked){
       status('Looking for '+photo.subject);
       try{url=await webImage(photo.subject,photo.logo)}
       catch(e){warning='Image lookup failed · '+e.message}
     }
     if(token!==epoch)return;
     if(!url && !photo.logo && gen && $('gen').checked){
       status('Generating image…');
       try{
         const data=await request('baseten',photo.subject);
         if(token!==epoch)return;
         url='data:image/jpeg;base64,'+data;
         warning='';
       }catch(e){warning='Image unavailable · '+e.message}
     }
     if(url){
       board.put(local||{kind:photo.logo?'logo':'image',caption:photo.subject,url},photo.mode);
     }else if(board.illustrate(photo.spoken,photo.mode)||board.illustrate(photo.subject,photo.mode)){
       if(warning?.startsWith('Image lookup'))warning='Using offline drawing';
     }else{
       board.fallback(photo.subject,photo.mode);warning='';
     }
   }
   if(token!==epoch)return;
   draw();
   if(testing)testData.push({text,values:board.current?.chart?.points.map(p=>p.value),svg:$('board').textContent});
   if(board.current?.poster!=null)warning='';
   status(warning||((active?'Listening':'Ready')+(board.current?' · '+({logo:'Illustration',chart:'Chart',image:'Image',diagram:'Diagram',text:board.current?.poster!=null?'Text design '+(board.current.poster+1):'Notes'}[board.current.kind]):'')));
 }).catch(e=>status(e.message));
}
function release(){
 clearInterval(levelTimer);checkLevel=null;$('level').value=0;
 clearTimeout(trackTimer);
 stream?.getTracks().forEach(t=>t.stop());stream=null;
 if(node){node.port.onmessage=null;node.disconnect();node=null}
 if(source){source.onended=null;source.disconnect();source=null}
 if(ctx){if(ctx.close)ctx.close().catch(()=>{});ctx=null}
}
function reset(){
 cancelCue();if(board.preview)draw();
 flush=null;release();active=false;ending=false;started=false;
 if(!testing)microphones();
 $('level').hidden=true;$('dictate').disabled=$('engine').disabled=false;
 $('mic').classList.remove('on');$('mic').textContent='Start mic';$('mic').disabled=false;
 $('device').disabled=$('audioFile').disabled=$('fixture').disabled=false;
}
function stop(){
 if(!active||ending)return;
 if(!started){session++;reset();status('Ready');return}
 ending=true;status('Finishing…');$('mic').disabled=true;
 const current=session;
 function complete(){
   if(!flush||current!==session)return;
   flush=null;release();send('stop:'+current);
 }
 flush=complete;
 if(node && !testing){node.port.postMessage('flush');trackTimer=setTimeout(complete,300)}
 else complete();
}
function feed(samples){
 if(!active)return;
 let power=0;
 for(const x of samples)power+=x*x;
 const rms=Math.sqrt(power/samples.length);
 checkLevel?.(rms/32768);
 $('level').value=Math.min(1,rms/5500);
 send('pcm:'+session+':'+btoa(String.fromCharCode(...new Uint8Array(samples.buffer,samples.byteOffset,samples.byteLength))));
}
async function start(file){
 if(dictating)return;
 if(active){stop();return}
 const id=String(++session);
 active=true;
 $('level').hidden=false;$('dictate').disabled=$('engine').disabled=true;
 $('mic').classList.add('on');$('mic').textContent='Stop';
 $('device').disabled=$('audioFile').disabled=$('fixture').disabled=true;
 status('Starting…');
 try{
   ctx=testing?new OfflineAudioContext(1,320000,16000):new AudioContext({sampleRate:16000});
   const audio=ctx;
   if(!testing)await audio.resume();
   if(id!==String(session)||ending||!active)return;
   send('start:'+id+':'+$('engine').value);
   started=true;
   await audio.audioWorklet.addModule('pcm.js');
   if(id!==String(session)||ending||!active)return;
   if(file){
     const bytes=file==='sample'?await (await fetch('luna-edit-talk.wav')).arrayBuffer():await file.arrayBuffer();
     const buffer=await audio.decodeAudioData(bytes);
     if(id!==String(session)||ending||!active)return;
     source=audio.createBufferSource();source.buffer=buffer;
     source.connect(audio.destination);source.onended=stop;
   }else{
     const cancelled=()=>id!==String(session)||ending||!active;
     const mic=await OrazoMic.open(navigator.mediaDevices,micPreference,microphones,cancelled);
     if(!mic)return;
     if(cancelled()){mic.getTracks().forEach(t=>t.stop());return}
     stream=mic;source=audio.createMediaStreamSource(stream);
     const track=stream.getAudioTracks()[0];
     track.onended=stop;
     watchMic(track);
   }
   node=new AudioWorkletNode(audio,'capture');
   let count=0;
   node.port.onmessage=e=>{if(e.data===null){flush?.();return}feed(e.data);if(testing && ++count===200)stop()};
   source.connect(node);node.connect(audio.destination);
   if(file)source.start();
   status(file?'Transcribing audio':$('engine').value==='ta'?'கேட்கிறது · Pause for Tamil text':'Listening');
   if(testing)await audio.startRendering();
 }catch(e){
   if(id!==String(session)||ending||!active)return;
   send('stop:'+id);session++;reset();status(e.name==='NotAllowedError'?'Microphone permission needed. Check Windows privacy settings.':e.message);
   if(testing)send('test:'+e.message+' '+e.stack);
 }
}
bridge.addEventListener('message',event=>{
 const m=event.data;
 if(m.session && m.session!==String(session))return;
 if(m.type==='config'){
   smallModel=!!m.small;tamilModel=!!m.tamil;
   if(m.whisper)setWhisper();else showEngine();
   if(tamilModel)$('modelInfo').textContent='English and தமிழ் are installed. Tamil shows a transcript after a pause. Choose Tamil for Tamil-led mixed speech.';
   if(m.openai)$('provider').add(new Option('OpenAI · online','openai'));
   if(m.router)$('provider').add(new Option('OpenRouter · online','router'));
   if(m.ollama)$('provider').add(new Option('Ollama','ollama'));
   $('genChoice').hidden=!m.images;
   if(testing)start('sample');
 }else if(m.type==='ai'){
   const id=String(m.id);pending.get(id)?.(m);pending.delete(id);
 }else if(m.type==='download'){
   $('modelInfo').textContent=m.error||m.message||'Ready';
   if(m.error){$('install').disabled=false;$('install').textContent='Retry download'}
   if(m.done){localStorage.setItem('voiceEngineV2','whisper');setWhisper()}
 }else if(m.type==='refining'){
   if(testing)testRefinements++;
   status($('engine').value==='ta'?'குரலை உரையாக்குகிறது…':'Refining speech…');
 }else if(m.type==='speech'){
   const text=fixSpeech(m.value);
   $('heard').textContent=m.final?text:'Draft · '+text;
   if(m.final){cancelCue();submit(orazoRoute(text))}
   else if(photos&&active&&!ending&&$('earlyPhotos').checked)speechCue(text);
 }else if(m.type==='ended'){
   reset();status('Ready');
   if(testing)queue.then(testWindow);
 }else if(m.type==='error'){
   session++;reset();status(m.message);if(testing)send('test:'+m.message);
 }
});
$('mic').onclick=()=>start();
$('audioFile').onclick=()=>$('audioPick').click();
$('audioPick').onchange=e=>{if(e.target.files.length)start(e.target.files[0]);e.target.value=''};
$('fixture').onclick=()=>start('sample');
$('images').onclick=()=>$('imgPick').click();
$('imgPick').onchange=e=>{
 const names=[];
 for(const f of e.target.files){
   if(!['image/jpeg','image/png','image/webp'].includes(f.type))continue;
   const name=f.name.replace(/\.[^.]+$/,'').toLowerCase().replace(/[-_]/g,' ');
   board.gallery.set(name,URL.createObjectURL(f));names.push(name);
 }
 if(names.length)status('Added '+names.length+' · Say “show '+names[0]+'”');
 e.target.value='';
};
$('send').onsubmit=e=>{e.preventDefault();submit(orazoRoute(input.value));input.value='';input.focus()};
$('heard').title='Click to edit the last transcript';
$('heard').onclick=()=>{input.value=$('heard').textContent.replace(/^Draft · /,'');input.focus()};
document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>submit(b.dataset.example));
$('provider').onchange=()=>{epoch++;status($('provider').value==='local'?'Offline':$('provider').value==='ollama'?'Using local Ollama':'Transcripts and board text will go to '+$('provider').selectedOptions[0].text)};
$('webImages').onchange=()=>status($('webImages').checked?'Picture and logo names go to Wikipedia and Iconify':'Web images off');
$('undo').onclick=()=>{epoch++;board.undo();draw()};
$('clear').onclick=()=>{epoch++;board.clear();draw();$('heard').textContent=''};
$('themeChoice').onchange=e=>applyState({theme:e.target.value});
function full(on){
 if(document.body.classList.contains('presenting')===on)return;
 document.body.classList.toggle('presenting',on);
 $('leave').hidden=!on;send(on?'full':'restore');input.blur();
}
$('present').onclick=()=>full(true);
$('leave').onclick=()=>full(false);
document.addEventListener('keydown',e=>{
 if($('photoPicker').open){e.stopImmediatePropagation();return}
 if(e.key==='Escape'){full(false);$('blank').classList.remove('on');toggleGrid(false)}
 if(e.target.matches('input,select,button,textarea')||$('speechOptions').open){e.stopImmediatePropagation();return}
 if(e.key==='f')full(!document.body.classList.contains('presenting'));
 if(e.key==='m')start();
},true);
async function testWindow(){
 try{
   if($('engine').value==='whisper' && testRefinements<3)throw Error('Whisper did not refine the chart and both edits.');
   const expected=['40,55,70','40,55,80','40,55,80,95'];
   if(!expected.every(v=>testData.some(r=>r.values?.join(',')===v&&r.svg.includes('March'))))throw Error(JSON.stringify(testData).slice(0,1500));
   board.parse('First we record then we transcribe then we draw');draw();
   if(!$('board').textContent.includes('Transcribe'))throw Error('Diagram failed');
   applyState({theme:'slate'});board.parse('Remove transcribe');draw();
   if(board.current.diagram.nodes.length!==2)throw Error('Edit failed');
   board.undo();draw();if(board.current.diagram.nodes.length!==3)throw Error('Undo failed');
   if(!document.querySelector('#board .tile:last-child svg.g image[href^="data:image/"]'))throw Error('Missing diagram icons');
   board.parse('We wrote the backend in Python');draw();
   const img=document.querySelector('#board .tile.logo:last-child img.fg');
   if(!img)throw Error('Missing logo');
   await new Promise(ok=>setTimeout(ok,300));
   await img.decode();
   if(!img.naturalWidth||board.current.caption!=='Python')throw Error('Logo failed to render');
   board.parse('let us continue with the rest of this presentation');
   if(board.current.caption!=='Python')throw Error('Filler replaced the logo');
   board.parse('a customer scans a code and pays by phone');draw();
   if(board.current.diagram?.nodes.length<3 || !document.querySelector('#board .tile:last-child svg.g image'))throw Error('Payment flow failed');
   if(photos){
     if(photos.rows.length!==5000||$('browsePhotos').hidden)throw Error('Photo index incomplete');
     const previous=board.current;
     active=true;
     speechCue('zebras live');
     await new Promise(ok=>setTimeout(ok,500));
     const preview=board.preview;
     if(!preview?.photoId||board.current!==previous||
       ![...document.querySelectorAll('#board .tile img.fg')].some(i=>i.src.endsWith(preview.url)))
       throw Error('Live photo preview did not appear');
     speechCue('zebras live in grasslands');
     await new Promise(ok=>setTimeout(ok,650));
     const visibleScene=()=>document.querySelector('#board .wordscene.playing:not(.departing)');
     const stage=visibleScene();
     if(!stage||stage.querySelector('.connector').textContent!=='in'||stage.querySelector('.setting').textContent!=='grasslands'||board.current!==previous)throw Error('Layered preview failed');
     if(stage.querySelectorAll('img').length!==3||![...stage.querySelectorAll('img')].every(img=>img.naturalWidth))throw Error('Layered photo decode failed');
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&getComputedStyle(stage.querySelector('.connector')).animationName!=='stampLink')throw Error('Connector animation missing');
     active=false;
     submit('Zebras live in grasslands.');await queue;
     const first=board.current;
     if(!first?.photoId||first.id!==preview.id||first.caption!=='Zebra')throw Error('Spoken photo lookup failed');
     await new Promise(ok=>setTimeout(ok,250));
     const photoImg=[...document.querySelectorAll('#board .tile img.fg')].find(i=>i.src.endsWith(first.url));
     if(!photoImg)throw Error('Photo missing on board');
     await photoImg.decode();
     submit('Every zebra has a unique stripe pattern.');await queue;
     if(board.current!==first||visibleScene()!==stage)throw Error('Repeated mention changed photo');
     submit('Next photo.');await queue;
     if(!board.current?.photoId||board.current.photoId===first.photoId)throw Error('Next photo failed');
     board.undo();if(board.current.photoId!==first.photoId)throw Error('Photo undo failed');
     submit('We saw an elephant near the river.');await queue;
     if(board.current.caption!=='Elephant'||board.current.composition?.link!=='near')throw Error('Topic switch failed');
     submit('Dogs run on the beach.');await queue;
     await new Promise(ok=>setTimeout(ok,450));
     if(visibleScene()?.getAttribute('aria-label')!=='Dogs run on the beach')throw Error('Second scene failed');
     submit('Show me a photo of a zebra.');await queue;
     if(board.current.caption!=='Zebra'||visibleScene())throw Error('Explicit photo lookup failed');
     $('browsePhotos').click();$('photoQuery').value='red bus';listPhotos();
     const choice=$('photoResults').querySelector('button');
     if(!choice)throw Error('Photo picker search failed');
     choice.click();
     if(board.current.caption!=='Red bus'||$('photoPicker').open)throw Error('Photo picker selection failed');
     if(!photos.licenses.size)throw Error('Missing source licenses');
   }
   if(photos?.albums){
     for(const row of photos.albums.rows){
       const img=new Image();img.src=row.local;await img.decode();
       if(!img.naturalWidth)throw Error('Unreadable local image');
     }
     for(const [sentence,expected] of [
       ['My name is Mohamed Mafaz P R.','local/mafaz.webp'],
       ['Mafaz studies at University College of Engineering Dindigul.','local/mafaz.webp'],
       ['I study at UCE DGL.','local/uce.jpg'],
       ['I competed at WorldSkills Asia.','local/taipei.webp'],
       ['Next photo.','local/speed.webp'],
       ['Mafaz competed at WorldSkills Shanghai.','local/mafaz.webp'],
       ['WorldSkills.','local/shanghai.webp']
     ]){
       await submitAndCheck(sentence);
       if(board.current.url!==expected)throw Error('Album routing '+sentence);
       if(sentence.startsWith('Mafaz ')&&!board.current.composition)throw Error('Missing personal composition');
     }
   }
   async function submitAndCheck(s){submit(s);await queue}
   const designs=new Set();
   for(let i=0;i<50;i++){
     const phrase='Curiosity makes the impossible feel possible. '+String.fromCharCode(65+i%26)+(i<26?'a':'b');
     await submitAndCheck(phrase);
     const frame=document.querySelector('#board .typeframe');
     if(!frame||frame.textContent!==phrase)throw Error('Missing text design '+i);
     const line=frame.querySelector('.typeline'),box=line.parentElement;
     if(line.scrollHeight>box.clientHeight||line.scrollWidth>box.clientWidth)throw Error('Clipped text '+board.current.poster);
     designs.add(frame.className);
   }
   if(designs.size!==50)throw Error('Incomplete text deck '+designs.size);
   const last=board.current.poster;
   await submitAndCheck('Show a picture of qzxvqunlisted.');
   if(board.current.poster==null)throw Error('Photo fallback failed');
   await submitAndCheck('Undo.');
   if(board.current.poster!==last)throw Error('Poster undo failed');
   const long='Possibilities unfold quietly. '.repeat(40).trim();
   board.fallback(long);draw();
   const line=document.querySelector('.typeframe .typeline');
   if(line.textContent!==long||line.scrollHeight>line.parentElement.clientHeight||line.scrollWidth>line.parentElement.clientWidth)throw Error('Long text fallback failed');
   await submitAndCheck('Clear the board.');
   if(document.querySelector('.typeframe'))throw Error('Poster clear failed');
   // A Python logo was drawn earlier. Start at a complete shuffle boundary.
   board.iconDeck.length=0;
   const iconStyles=new Set();
   for(let i=0;i<50;i++){
     board.parse(i%2?'We wrote the backend in Python':'I bought a smart watch');draw();
     const el=document.querySelector('#board .tile.logo:last-child');
     if(!el||!el.dataset.icon||!el.dataset.tone)throw Error('Missing icon style');
     if(Number(el.dataset.tone)*10+Number(el.dataset.icon)!==board.current.iconStyle)throw Error('Wrong icon design');
     iconStyles.add(el.dataset.tone+'-'+el.dataset.icon);
     const symbol=el.querySelector('img');
     for(let wait=0;!symbol.getAttribute('src')&&wait<100;wait++)await new Promise(ok=>setTimeout(ok,10));
     if(!symbol.getAttribute('src'))throw Error('No source for '+board.current.caption);
     try{await symbol.decode()}catch(e){throw Error('Cannot decode '+board.current.caption+' '+e.message)}
     if(!symbol.naturalWidth||getComputedStyle(el).containerType!=='size')throw Error('Icon CSS missing '+board.current.caption);
   }
   if(iconStyles.size!==50)throw Error('Incomplete icon deck');
   send('test:passed');
 }catch(e){send('test:'+e.message)}
}
if(!testing){microphones();navigator.mediaDevices?.addEventListener('devicechange',()=>{if(!active)microphones()})}
window.addEventListener('load',()=>{draw();send('hello')});
})();
