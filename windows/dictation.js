(function(root){
'use strict';
// Decode loops often end midway through another copy. Drop only exact
// repeated multi-word runs, leaving short emphatic repeats intact.
function cleanTranscript(text){
 const tokens=[...text.matchAll(/[\p{L}\p{M}\d]+(?:['’][\p{L}\p{M}\d]+)*/gu)];
 if(tokens.length>=6){
   for(let n=2;n<=Math.floor(tokens.length/2);n++){
     if(n===2&&tokens.length<3*n)continue;
     if(tokens.every((tok,i)=>tok[0].toLowerCase()===tokens[i%n][0].toLowerCase())){
       text=text.slice(0,tokens[n].index).trim();break;
     }
   }
 }
 return text
   .replace(/^my name my name is\b/i,'My name is')
   .replace(/\b(?:docks|docs)\b(?=\s+(?:run|ran|play|bark|chase|are running|are barking)\b.*\b(?:beach|park|leash|ball|grass|field|tail|frisbee)\b)/gi,w=>/^[A-Z]/.test(w)?'Dogs':'dogs')
   .replace(/\b(zebra|giraffe|elephant|dog|cat|bird|airplane)['’]s(?=\s+(?:live|fly|run|walk|graze|eat|sleep|swim)\b)/gi,'$1s')
   .replace(/\b(?:mohamm?ed|muhamm?ad)\s+(?:mafaz|mafas|ma faz|ma faas)(?:[ ,]+p\.?\s*r\.?)?(?!\w)/gi,w=>(/\bp\.?\s*r\.?$/i.test(w)?'Mohamed Mafaz P R':'Mohamed Mafaz'))
   .replace(/\bworld[\s-]+skills\b/gi,'WorldSkills')
   .replace(/\b(dindigal|dindugal|dindigle|dindigul)\b/gi,'Dindigul')
   .replace(/\bu[. ]*c[. ]*e[. ]*d[. ]*g[. ]*l\b/gi,'UCE DGL');
}
function correct(text,personal='',technical=true){
 let out=cleanTranscript(text.trim());
 for(const line of personal.split('\n')){
   const i=line.indexOf('=');
   if(i<=0)continue;
   const a=line.slice(0,i).trim(),b=line.slice(i+1).trim();
   if(!a||!b)continue;
   const escaped=a.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&');
   const pattern=new RegExp('(?<![\\p{L}\\p{M}\\p{N}])'+escaped+'(?![\\p{L}\\p{M}\\p{N}])','giu');
   out=out.replace(pattern,()=>b).slice(0,1200);
 }
 if(!technical)return out;
 out=out.replace(/\b(?:a p i|a pi|aid the (?:vi|i|eye)|a p eye|api) (gateway|endpoint|server|key|call|request)\b/gi,'API $1')
   .replace(/\bgit hub\b/gi,'GitHub').replace(/\bjava script\b/gi,'JavaScript');
 if(/\b(service|api|database|software|cache|developer|kafka|code|cloud|server)\b/i.test(out)){
   out=out.replace(/\b(rights|writes|connects|talks|saves) to (posters|post grass|post gres|postgres)\b/gi,(_,verb)=>verb.replace(/^rights$/i,'writes')+' to Postgres')
     .replace(/\b(cashes|caches|cached|caching) (in|with) (readers|red is|redis)\b/gi,(_,verb,prep)=>verb.replace(/^cash/i,'cach')+' '+prep+' Redis');
 }
 return out;
}
root.OrazoDictation={correct};
})(globalThis);
