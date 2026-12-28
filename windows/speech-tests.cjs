const assert = require('node:assert/strict');
require('./dictation.js');
const {correct} = globalThis.OrazoDictation;
for (const [input,expected] of [
  ['aid the vi gateway','API gateway'],
  ['a p i gateway','API gateway'],
  ['the service writes to posters and caches in readers','the service writes to Postgres and caches in Redis'],
  ['we printed posters for our readers','we printed posters for our readers'],
  ['the library has readers','the library has readers'],
]) assert.equal(correct(input, '', true), expected);
assert.equal(correct('post grass and post grasses','post grass = Postgres',false),'Postgres and post grasses');
assert.equal(correct('aid the vi gateway','',false),'aid the vi gateway');
console.log('Speech correction tests passed');

// Stop can occur between 100 ms messages. Preserve that partial frame exactly once.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
let Capture;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'pcm.js'),'utf8'),{
  AudioWorkletProcessor:class {port={}},
  registerProcessor:(name,impl)=>{assert.equal(name,'capture');Capture=impl}
});
const capture=new Capture(), packets=[];
capture.port.postMessage=data=>packets.push(data===null?null:Array.from(data));
capture.process([[new Float32Array(1599).fill(0.5)]]);
assert.equal(packets.length,0);
capture.process([[new Float32Array([1,-1,0.25,0])]]);
capture.port.onmessage({data:'flush'});
assert.equal(packets[0].length,1600);
assert.equal(packets[0].at(-1),32767);
assert.deepEqual(packets.slice(1),[[-32767,8192,0],null]);
assert.equal(capture.process([[new Float32Array([1])]]),false);
console.log('Audio stop and partial buffer tests passed');

for(const [spoken,written] of [
 ['My name is Mohammed Mafaz PR.','My name is Mohamed Mafaz P R'],
 ["Zebra's live in grasslands.",'Zebras live in grasslands.'],
 ['Docks run on the beach.','Dogs run on the beach.'],
 ['The docks are on the beach.','The docks are on the beach.'],
 ['Docs run in the cloud.','Docs run in the cloud.'],
 ['I competed at World Skills Asia.','I competed at WorldSkills Asia.'],
 ['I bought a smart watch I bought a smart watch I bought','I bought a smart watch'],
 ['My favorite animal is the elephant My favorite animal is the elephant My favorite animal is','My favorite animal is the elephant'],
 ['Please repeat that, please.','Please repeat that, please.']
])assert.equal(correct(spoken),written);

require('./microphone.js');
const {choose,open,signalMonitor}=OrazoMic;
const list=['Default - Headset Microphone','Headset Microphone','Microphone Array (Intel)','Stereo Mix']
  .map((label,i)=>({label,kind:'audioinput',deviceId:['default','headset','array','mix'][i]}));
assert.equal(choose(list,'auto').id,'array');
assert.equal(choose(list,'default').id,'');
assert.equal(choose(list,'headset').id,'headset');
assert.equal(choose(list,'removed').id,'array');
assert.equal(choose([],'auto').id,'');
assert.equal(choose(list.slice(0,2),'auto').id,'');
const silence=signalMonitor(0);
assert.equal(silence(3900,0.00019),false);
assert.equal(silence(4000,0.00040),true);
assert.equal(silence(4100,0.07232),false);
assert.equal(silence(16099),false);
assert.equal(silence(16100),true);
async function verifyMic(){
 const calls=[],stopped=[];
 const media={getUserMedia:async({audio})=>{
   const id=audio.deviceId?.exact||'default';
   calls.push(id);
   const track={getSettings:()=>({deviceId:id}),stop:()=>stopped.push(id)};
   return {getTracks:()=>[track],getAudioTracks:()=>[track]};
 }};
 const refresh=async()=>choose(calls.length?list:[],'auto').id;
 const stream=await open(media,'auto',refresh,()=>false);
 assert.deepEqual(calls,['default','array']);
 assert.deepEqual(stopped,['default']);
 assert.equal(stream.getAudioTracks()[0].getSettings().deviceId,'array');
 calls.length=0;
 await open(media,'headset',async()=>'headset',()=>false);
 assert.deepEqual(calls,['headset']);
 calls.length=0;
 assert.equal(await open(media,'auto',refresh,()=>calls.length>0),null);
 assert.deepEqual(stopped,['default','default']);
 console.log('Microphone selection, permission, cancellation and signal tests passed');
}
verifyMic().catch(error=>{console.error(error);process.exitCode=1});
