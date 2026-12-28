(function(root){
'use strict';
const stop=new Set('a an the of this is at in on out from to for by with and next please me real photograph photographs photo photos image images picture pictures show display find give put up some another different more here now us there are like looks looking into large small very close view'.split(' '));
const synonyms={
 airplanes:'airplane',aeroplane:'airplane',aircraft:'airplane',plane:'airplane',jetliner:'airplane',
 bike:'bicycle',bikes:'bicycle',motorbike:'motorcycle',automobile:'car',autos:'car',
 couch:'sofa',television:'tv',cellphone:'phone',smartphone:'phone',mobile:'phone',cell:'phone',
 notebook:'laptop',kitty:'cat',kitten:'cat',puppy:'dog',doggy:'dog',canine:'dog',
 kids:'child',kid:'child',children:'child',people:'person',men:'man',women:'woman',
 seaside:'beach',ocean:'sea',aeroplanes:'airplane',buses:'bus',sandwiches:'sandwich',
 skis:'ski',skiing:'ski',riding:'ride',surfing:'surf',flying:'fly',running:'run',
 snowy:'snow',mountainous:'mountain',coast:'beach',oranges:'orange',tomatoes:'tomato',
 hotdogs:'hotdog',skateboarding:'skateboard',trucks:'truck'
};
function word(s){
 if(Object.hasOwn(synonyms,s))return synonyms[s];
 if(s.length>4&&s.endsWith('ies'))s=s.slice(0,-3)+'y';
 else if(s.length>3&&s.endsWith('s')&&!/(ss|us|is|ous)$/.test(s))s=s.slice(0,-1);
 return Object.hasOwn(synonyms,s)?synonyms[s]:s;
}
function terms(text){
 const clean=text.toLowerCase().replace(/\bhot[ -]dogs?\b/g,'hotdog').replace(/\bteddy bears?\b/g,'teddybear');
 return [...new Set((clean.match(/[a-z0-9]+/g)||[]).filter(w=>!stop.has(w)).map(word))];
}
const url=row=>row.local||'photos/'+String(row.id).padStart(12,'0')+'.jpg';
// Captions include thousands of verbs and incidental words. Use object labels
// and concrete subjects for automatic cues. Explicit searches still use every word.
const extraTopics='owl dolphin duck seagull goat kitten puppy beach ocean mountain river forest waterfall lake sunset flower tree palm street city building bridge airport kitchen bedroom bathroom garden park coffee computer phone camera bicycle airplane helicopter motorcycle surfing skiing tennis baseball soccer skateboard umbrella'.split(' ');
const background=new Set('beach ocean mountain river forest lake street city building garden park tree'.split(' '));
const ambiguous=new Set('person remote tie book bear train orange apple sink mouse fork cup clock'.split(' '));
const topicKey=s=>s.split(' ').map(word).join(' ');
// Resolve the two sides of a spatial phrase independently. Caption matches
// extend the vocabulary beyond detector classes, including environments.
const relation=/\b(next to|in front of|on top of|in|on|by|at|near|beside|under|above|over|below|behind|through|across|around|inside|outside|along|among|against|into|with)\b/g;
const places='grassland savanna savannah plain meadow grass field forest woodland jungle woods mountain hill countryside desert beach shore coast seaside ocean sea water river lake pond waterfall snow ice sky cloud sunset park garden farm city town village building bridge tower airport runway station track road street highway sidewalk zoo room bedroom bathroom kitchen restaurant cafe table desk floor ground wall shelf branch tree bed sofa chair stadium court playground school pool harbor harbour sand rock fence window roof market trail path'.split(' ');
const placeAlias={savanna:'savannah',woodland:'forest',wood:'forest',seaside:'beach',coast:'beach',shore:'beach',harbour:'harbor'};
const palette={sea:'aqua',ocean:'aqua',water:'aqua',beach:'aqua',river:'aqua',sky:'aqua',snow:'aqua',lake:'aqua',city:'lime',street:'lime',road:'lime',park:'lime',forest:'lime'};
const article=/^(?:a|an|the|this|that|some|our|your|my|their|its|his|her)$/;
const descriptor=/^(?:huge|large|little|small|beautiful|big|open|grassy|wild|green|blue|red|black|white|brown|yellow|tall|high|busy|deep|rainy|sunny|dry|wide|african|sandy|long|hot|cold|wooden|new|old|snowy|lush|dense|vast|dark|bright|clear|calm|empty)$/;
const filler=new Set('there here now then we us it you i they he she them who these those to and for an of one many no not any very can do is are has as has like have be was were so from out live lives moving sitting standing running walking back front middle side top bottom way fact case mind time real life world end today day night morning evening winter summer spring fall background foreground'.split(' '));
const wordsOf=s=>s.match(/[a-z0-9]+/g)||[];
const pretty=s=>s.charAt(0).toUpperCase()+s.slice(1);
function indexedNoun(p,key){
 if(filler.has(key)||stop.has(key)||key.length<3||/ing$/.test(key)||!/^[a-z]+$/.test(key))return false;
 const rows=p.index.get(word(key));
 if(!rows)return false;
 // Require some noun evidence before treating incidental caption words as subjects.
 let count=0;
 const noun=new RegExp('\\b(?:an?|the|some|several|many|two|three|four|his|her|their) (?:[a-z]+ )?'+word(key)+'s?\\b','i');
 for(const [row,score] of rows)if(score>=2&&row.captions.some(c=>noun.test(c))&&++count===2)return true;
 return false;
}
function lookup(p,tokens,i,allowExtra,custom){
 for(const n of [3,2,1]){
   if(i+n>tokens.length)continue;
   const label=tokens.slice(i,i+n).join(' '),key=topicKey(label);
   let query=p.topics.get(key)||p.locations.get(key);
   if(custom?.has(key))return {query:query||label,label,end:i+n,src:custom.get(key)};
   if(n===1&&allowExtra&&!query&&indexedNoun(p,label))query=word(label);
   if(!query)continue;
   if(n===1&&i&&/^(red|yellow|blue|green|black|white|brown)$/.test(tokens[i-1])&&
      /^(bus|car|train|truck|boat|bicycle|motorcycle|airplane|umbrella|flower)$/.test(query)){
     return {query:tokens[i-1]+' '+query,label:tokens[i-1]+' '+label,end:i+1};
   }
   return {query,label,end:i+n};
 }
}
function panorama(p,query,subject){
 const key=subject+'|'+query;
 if(p.landscapes.has(key))return p.landscapes.get(key);
 // Prefer wide views with space around the subject. Penalise prominent
 // unrelated objects and close-ups that would obscure the setting.
 const q=placeAlias[query]||query;
 const options=p.search(q);
 if(/^(grassland|savannah)$/.test(q))options.push(...p.search('grass field'));
 const natural=/^(beach|sea|sky|mountain|lake|river|forest|snow|field|grassland|savannah|park|water|garden)$/.test(q);
 let result,high=-Infinity;
 for(const [rank,row] of options.entries()){
   const area=Object.entries(row.objects).reduce((total,[name,size])=>
     total+size*(name===q?0:name===subject?0.35:1),0);
   const captions=row.captions.join(' ');
   const scenery=natural&&/\b(sand|sandy|shore|waves|ocean|sunset|trees|hills|horizon|countryside|scenery|valley|peaks|range|shoreline)\b/i.test(captions)?2:0;
   const score=scenery+3*Math.min(1.8,row.w/row.h)+5/(1+rank/8)-area/60-
     (natural&&/\b(window|wing|wings|advertising|sign|closeup|umbrellas|indoor|indoors)\b/i.test(captions)?5:0)+
     (row.objects[subject]?2:0)+(/\b(view|wide|landscape|scenic|skyline|panoramic|distance)\b/i.test(captions)?2:0)-
     (/\b(close up|closeup|close-up|portrait|toy)\b/i.test(captions)?4:0);
   if(score>high){result=row;high=score}
 }
 p.landscapes.set(key,result);
 return result;
}
function sceneShots(p,query,setting,verb,bg){
 const actions=terms(verb).filter(v=>!filler.has(v)&&!['live','found','sit','stand','lay','lie'].includes(v));
 const placeKeys=terms(placeAlias[setting]||setting);
 if(/^(grassland|savanna|savannah|meadow)$/.test(setting))placeKeys.push('grass','field');
 const scored=p.shots(query).filter(r=>url(r)!==bg).map((r,i)=>{
   const area=r.objects[query];
   const evidence=keys=>Math.max(0,...keys.map(k=>p.index.get(k)?.get(r)||0));
   const action=evidence(actions),place=evidence(placeKeys);
   const score=6/(1+i/8)+Math.min(9,action*2.5)+Math.min(5,place*1.7)+
     (action&&place?3:0)+(r.w>=r.h?1:0)-(area<20?4:0)-(area>480?1:0);
   return {r,score};
 });
 return scored.sort((a,b)=>b.score-a.score).map(x=>x.r);
}
function composition(p,s,gallery){
 const custom=gallery?.size?new Map([...gallery].map(([name,src])=>[topicKey(name),src])):null;
 if(/\b(?:not|never|without|no|instead of|don't|doesn't|can't|cannot|zebra crossing|bear in mind)\b/.test(s))return;
 for(const link of s.matchAll(relation)){
   const left=wordsOf(s.slice(0,link.index).split(/[.!?;]/).at(-1)).slice(-13);
   const right=wordsOf(s.slice(link.index+link[0].length).split(/[.!?;,]/)[0]).slice(0,7);
   if(!left.length||!right.length)continue;
   let place,subject,i=0;
   if(article.test(right[0]))i++;
   const start=i;
   for(;i<right.length&&i<=start+3;i++){
     place=lookup(p,right,i,true,custom);
     if(place)break;
     if(!descriptor.test(right[i]))break;
   }
   if(!place)continue;
   for(let j=0;j<left.length;j++){
     const hit=lookup(p,left,j,false,custom);
     if(hit){subject=hit;j=hit.end-1}
   }
   if(!subject){
     for(let j=0;j<left.length;j++){
       subject=lookup(p,left,j,true,custom);
       if(subject)break;
     }
   }
   if(!subject||subject.query===place.query)continue;
   const verb=left.slice(subject.end).join(' ');
   if(verb.split(' ').length>4||/\b(?:and|but|or|of|to|from|without|as|about|that|which|because|has|have|with|than|while|when)\b/.test(verb))continue;
   const query=subject.query,setting=place.query;
   const bg=place.src||panorama(p,setting,query);
   if(!bg)continue;
   const backdrop=place.src||url(bg);
   const matches=subject.src?[]:sceneShots(p,query,setting,verb,backdrop);
   if(!subject.src&&!matches.length)continue;
   const tile=subject.src?{kind:'image',caption:pretty(query),photoQuery:query,photoId:'custom:'+query,url:subject.src}:p.tile(matches[0],query);
   const name=pretty(subject.label),tail=right.slice(0,place.end).join(' ');
   tile.composition={name,verb,setting,link:link[0],tail,backdrop,
     accent:palette[setting]||'gold',second:matches[1]&&url(matches[1]),
     key:[name,verb,link[0],tail].join('|')};
   return tile;
 }
}
class Photos{
 constructor(data){
   this.rows=data.rows;
   this.licenses=new Map(data.licenses.map(l=>[l.id,l]));
   this.index=new Map();
   this.categories=new Set();
   for(const row of this.rows){
     const scores=new Map();
     for(const caption of row.captions){
       const words=terms(caption);
       words.forEach((term,index)=>scores.set(term,(scores.get(term)||0)+1+(index<2?0.75:0)));
     }
     for(const [label,area] of Object.entries(row.objects)){
       this.categories.add(label);
       // Very large masks often mean the photographer is inside the vehicle.
       const coverage=Math.sqrt(Math.min(area,550)/1000)*5-(area>800?2:0);
       for(const term of terms(label))scores.set(term,(scores.get(term)||0)+2+coverage);
       if(label==='surfboard'&&scores.has('surf')&&row.objects.person)scores.set('surf',scores.get('surf')+2);
       if(label==='laptop'&&scores.has('computer'))scores.set('computer',scores.get('computer')+3);
     }
     for(const [term,score] of scores){
       if(!this.index.has(term))this.index.set(term,new Map());
       this.index.get(term).set(row,score);
     }
   }
   this.topics=new Map();
   for(const name of [...extraTopics,...this.categories,'orange juice','ice cream','traffic jam','bus stop','train station','coffee cup','tennis court','baseball field','soccer ball','mountain bike']){
     if(name!=='person')this.topics.set(topicKey(name),name);
   }
   this.best=new Map();
   this.locations=new Map(places.map(n=>[topicKey(n),n]));
   this.locations.set('living room','living room');
   this.landscapes=new Map();this.shotCache=new Map();
 }
 shots(query){
   if(!this.shotCache.has(query)){
     const rows=this.search(query,true);
     const ranked=rows.map((row,i)=>{
       const captions=row.captions.join(' ');
       const score=7/(1+i/10)+Math.min(row.w/row.h,1.45)*2+Math.min(row.objects[query]||0,400)/150-
         (/\b(?:fence|cage|bars|metal|toy|painting|statue|drawing)\b/i.test(captions)?4:0);
       return {row,score};
     });
     this.shotCache.set(query,ranked.sort((a,b)=>b.score-a.score).map(x=>x.row));
   }
   return this.shotCache.get(query);
 }
 next(current){
   if(current.url?.startsWith("local/"))return this.albums?.next(current);
   const scene=current.composition;
   if(current.photoId==='custom:'+current.photoQuery)return;
   if(!scene)return this.pick(current.photoQuery,current.photoId);
   const options=sceneShots(this,current.photoQuery,scene.setting,scene.verb,scene.backdrop);
   if(options.length<2)return;
   const idx=(options.findIndex(r=>r.id===current.photoId)+1)%options.length;
   const next=this.tile(options[idx],current.photoQuery);
   next.composition={...scene,second:url(options[(idx+1)%options.length])};
   return next;
 }
 compose(text,gallery){return composition(this,text.toLowerCase(),gallery)}
 mention(text){
   const s=text.toLowerCase().replace(/[’']/g,"'");
   if(/\b(?:zebra crossings?|zebra stripes? pattern|apple (?:inc|pay|watch|music|iphone|macbook)|train (?:a |the |our )?(?:model|network|ai)|bear with|bear in mind|remote work|book (?:a|the|my|your)|computer mouse driver)\b/.test(s))return;
   const layered=this.albums?.mention(s)||this.compose(s);
   if(layered)return layered;
   const tokens=s.match(/[a-z0-9]+/g)||[];
   let subject,scene;
   for(let i=0;i<tokens.length;i++){
     const pair=i+1<tokens.length&&this.topics.get(topicKey(tokens.slice(i,i+2).join(' ')));
     const name=pair||this.topics.get(word(tokens[i]));
     if(!name)continue;
     const before=tokens.slice(Math.max(0,i-3),i).join(' ');
     if(/(?:^| )(?:no|not|without|except|ignore|forget|skip)(?: a| an| the)?$/.test(before))continue;
     if(ambiguous.has(name)&&tokens.length>1&&tokens[i]===name&&
        !/\b(?:a|an|the|that|this|my|our|your|his|her|about|of|by|on|in|some)$/.test(before))continue;
     if(pair)i++;
     let query=name;
     const color=before.match(/\b(red|yellow|blue|green|black|white|brown)$/);
     if(color&&/^(bus|car|train|truck|boat|bicycle|motorcycle|airplane|umbrella|flower)$/.test(name))query=color[1]+' '+name;
     if(background.has(name))scene=query;
     else if(!subject||/\b(about|instead|now|actually|rather|mean|to|another)$/.test(before))subject=query;
   }
   const query=subject||scene;
   if(!query)return;
   if(!this.best.has(query)){
     const shot=this.shots(query)[0];
     const match=shot?this.tile(shot,query):this.pick(query.replace(/^(red|yellow|blue|green|black|white|brown) /,''));
     this.best.set(query,match);
   }
   const best=this.best.get(query);
   if(best)return {...best};
 }
 search(query,voice=false){
   if(this.albums){
     if(!query.trim())return [...this.albums.rows,...this.rows];
     const named=this.albums.search(query);
     if(named.length)return named;
   }
   if(!query.trim())return this.rows;
   const keys=terms(query);
   if(!keys.length||keys.some(k=>!this.index.has(k)))return [];
   const lists=keys.map(k=>this.index.get(k)).sort((a,b)=>a.size-b.size);
   const results=[];
   for(const row of lists[0].keys()){
     if(!lists.every(l=>l.has(row)))continue;
     const scores=lists.map(l=>l.get(row));
     if(voice&&keys.length===1&&scores[0]<2)continue;
     const phrase=keys.length>1?row.captions.filter(c=>c.toLowerCase().includes(query.toLowerCase())).length:0;
     const score=scores.reduce((a,b)=>a+b,0)+Math.min(...scores)+phrase*3+
       (row.w>=row.h?0.35:0)+Math.min(row.w,row.h)/1000;
     results.push({row,score});
   }
   return results.sort((a,b)=>b.score-a.score||a.row.id-b.row.id).map(v=>v.row);
 }
 tile(row,query){
   if(row.local)return this.albums.tile(row,query);
   const label=query.trim()||Object.entries(row.objects).sort((a,b)=>b[1]-a[1])[0]?.[0]||row.captions[0];
   return {kind:'image',caption:label[0].toUpperCase()+label.slice(1),url:url(row),photoId:row.id,photoQuery:query};
 }
 pick(query,previous){
   const results=this.search(query,true);
   if(!results.length)return;
   const n=previous?results.findIndex(r=>r.id===previous):-1;
   return this.tile(results[(n+1)%results.length],query);
 }
}
root.OrazoPhotos={Photos,url,terms};
})(globalThis);
