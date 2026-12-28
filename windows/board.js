// Convert a final transcript into one board edit. The original Orazo renderer
// owns the layout and animation of the individual charts, diagrams and text.
(function(root){
'use strict';
const small='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const nums=Object.fromEntries(small.map((v,i)=>[v,i]));
'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((v,i)=>nums[v]=20+i*10);
const scale={hundred:100,thousand:1000,million:1000000,billion:1000000000};
const words=Object.keys({...nums,...scale}).join('|');
const numberPhrase=new RegExp('\\b(?:'+words+')(?:[ -](?:and )?(?:'+words+'))*\\b','gi');
function normalize(s){
 return s.toLowerCase().replace(/[’‘]/g,"'").replace(/^(okay|please|now|thanks|thank you|let's),\s+/,'$1 ').replace(/(\d),(?=\d{3}\b)/g,'$1').replace(numberPhrase,phrase=>{
   let total=0,n=0;
   for(const w of phrase.split(/[ -]/)){
     if(w==='and')continue;
     if(w==='hundred')n=(n||1)*100;
     else if(scale[w]){total+=(n||1)*scale[w];n=0}
     else n+=nums[w];
   }
   return String(total+n)
 }).replace(/(\d+)\s+point\s+(\d+)/g,'$1.$2').replace(/\s*(?:per cent|percent)\b/g,'%').trim();
}
const clean=x=>String(x||'').trim().replace(/^[\s:,.!?-]+|[\s.,!?]+$/g,'').slice(0,160);
const title=x=>clean(x).replace(/^./,c=>c.toUpperCase()).replace(/\b(api|aws|ai|ui|cpu|gpu|sql|html|css|usa|uk)\b/gi,m=>m.toUpperCase());
const copy=x=>JSON.parse(JSON.stringify(x));
const V=root.OrazoVisuals;
const contains=(s,v)=>(' '+s.replace(/[^\p{L}\d]+/gu,' ')+' ').includes(' '+v.toLowerCase().replace(/[^\p{L}\d]+/gu,' ')+' ');
function chartData(s){
 const points=[],matches=[...s.matchAll(/\b\d+(?:\.\d+)?%?/g)];
 if(matches.length===2 && /\bfrom\s+\d+(?:\.\d+)?%?\s+to\s+\d+/.test(s)){
   return matches.map((m,i)=>({label:i?'After':'Before',value:parseFloat(m[0])}));
 }
 const period=/\b(january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|last year|this year|next year)\b/gi;
 const periodAfter=matches.length && !s.slice(0,matches[0].index).match(period) && s.match(period)?.length===matches.length;
 let prev=0;
 for(let i=0;i<matches.length;i++){
   const m=matches[i],after=s.slice(m.index+m[0].length,matches[i+1]?.index??s.length);
   let before=s.slice(prev,m.index);
   prev=m.index+m[0].length;
   const time=(periodAfter?after:before).match(period);
   before=before.split(/[,;:]|\band\b|\bwhile\b/).pop()
     .replace(/^.*?\b(?:chart|graph|compare|show me|show|comparing|plot|versus|vs|against)\b\s*(?:of|for|with)?\s*/,'')
     .replace(/^\s*(?:users|members|units|dollars|people|customers|sales|revenue)\s+/,'')
     .replace(/\b(in|was|is|were|we|had|have|has|there|at|to|reached|hit|grew|up|from|of|are|got|with|and|for|the)\b/g,' ');
   let label=time?.at(-1)||clean(before.replace(/\s+/g,' ')).replace(/^(revenue|sales) /,'');
   if(!label) label=clean(after.split(/,|;|\band\b/)[0].replace(/^\s*(of|for)\s+/,''));
   if(!label)label='Value '+(i+1);
   points.push({label:title(label).slice(0,55),value:parseFloat(m[0])});
 }
 return points.filter(p=>Number.isFinite(p.value)).slice(0,10)
}
function diagram(layout,labels,heading,links){
 const nodes=labels.slice(0,10).map((label,i)=>({id:'n'+i,label:title(label)}));
 const edges=links?links.map(([a,b])=>({from:'n'+a,to:'n'+b})):nodes.slice(1).map((node,i)=>({from:layout==='hub'?'n0':'n'+i,to:node.id}));
 if(layout==='cycle')edges.push({from:nodes.at(-1).id,to:'n0'});
 return {kind:'diagram',diagram:{layout,title:heading,auto_edges:!links,nodes,edges}};
}
function textCard(list){
 return {kind:'text',text:{blocks:list.slice(0,8).map((text,i)=>({id:'b'+i,kind:i?'bullet':text.length<80?'heading':'paragraph',text:clean(text)}))}}
}
const prompt='Choose one visual for this spoken sentence using the current board for context. Return only JSON. Options: {"type":"chart","kind":"bar|line|pie|stat","title":"...","unit":"...","points":[{"label":"...","value":10}]}, {"type":"diagram","layout":"flow|cycle|hub|timeline","title":"...","labels":["...","..."]}, {"type":"text","lines":["heading","point"]}, {"type":"photo","subject":"..."}, {"type":"none"}. Never make up numbers. Preserve old numbers when correcting. Ignore filler.';
class Board{
 constructor(){this.iconDeck=[];this.posterDeck=[];this.items=[];this.history=[];this.focus=-1;this.mark=-1;this.seq=0;this.gallery=new Map()}
 fallback(raw,mode='replace'){
   const text=raw.trim().slice(0,1200);
   if(!text||this.current?.poster!=null&&this.current.text.blocks[0].text===text)return;
   const poster=root.OrazoPosters.draw(this.posterDeck,this.lastPoster);
   this.lastPoster=poster;
   this.put({kind:'text',poster,text:{blocks:[{id:'b0',kind:'paragraph',text}]}},mode);
 }
 save(){this.history.push({items:copy(this.items),focus:this.focus,mark:this.mark});if(this.history.length>24)this.history.shift()}
 undo(){const x=this.history.pop();if(x)Object.assign(this,x)}
 clear(){this.save();this.items=[];this.focus=this.mark=-1}
 get current(){return this.items[this.focus<0?this.items.length-1:this.focus]}
 iconStyle(item){
   if(item.kind==='logo'&&item.url&&item.iconStyle==null){
     item.iconStyle=root.OrazoPosters.draw(this.iconDeck,this.lastIconStyle);
     this.lastIconStyle=item.iconStyle;
   }
   return item;
 }
 put(item,mode='replace'){
   this.iconStyle(item);
   this.save();
   if(mode==='edit' && this.current){
     const i=this.items.indexOf(this.current);item.id=this.current.id;this.items[i]=item;
   }else{
     item.id=item.photoId && this.preview?.photoQuery===item.photoQuery ? this.preview.id : 'item'+(++this.seq);
     if(mode==='add')this.items=[...this.items.slice(-3),item];else this.items=[item];
     this.focus=this.mark=-1;
   }
 }
 scene(){
   const els=copy(this.items);
   if(V)els.forEach(V.decorate);
   if(this.focus>=0 && els.length>1)els[this.focus].focus=true;
   return [els,this.focus>=0&&els.length>1?'hero':'auto',this.mark<0?[]:[{id:'a'+this.seq,kind:'highlight',targets:[els[this.mark].id]}]];
 }
 context(){return JSON.stringify(this.items,(k,v)=>k==='url'||k==='icon'||k==='composition'?undefined:v)}
 illustrate(s,mode){
   const visual=V?.infer(s);
   if(!visual)return false;
   if(visual.single)this.put(V.tile(visual.single),mode);
   else if(visual.pair){
     this.save();this.focus=this.mark=-1;
     this.items=visual.pair.map(x=>this.iconStyle({...V.tile(x),id:'item'+(++this.seq)}));
   }else{
     const e=diagram(visual.layout,visual.labels,'');
     e.diagram.nodes.forEach((node,i)=>node.icon=V.svg(visual.keys[i],i));
     this.put(e,mode);
   }
   return true;
 }

 autoPhoto(raw){
   if(!this.photos)return;
   const s=normalize(raw).replace(/^[\s:,.!?-]+|[\s.,!?]+$/g,'').slice(0,1200);
   if(!s||/^(?:please )?(?:show|picture|display|add|beside|remove|delete|clear|undo|take away|zoom|circle|highlight|focus|list|note|heading|title|text|write down|rename|replace|change|compare|next photo|next image)\b/.test(s))return;
   if(/\b(?:logo|brand|icon|diagram|chart|graph|timeline|steps|flowchart|versus|vs|compare|percent|revenue|sales)\b|%|;|->/.test(s))return;
   if(/\b(?:api|database|software|backend|programming|code|github|server)\b/.test(s)&&!this.photos.albums?.find(s))return;
   if(/\b(?:don't|do not|never|stop)\s+(?:show|display|draw|put|bring)\b/.test(s))return;
   if(/\b(?:first|next|then|finally)\b.*\b(?:then|next|finally)\b/.test(s))return;
   if(/\d/.test(s)&&(/\d.*\D+.*\d/.test(s)||/\b(correct|actually|sorry|update|instead|users|customers|january|february|march|april|may|june|july|august|september|october|november|december)\b/.test(s)))return;
   const custom=this.gallery.size&&this.photos.compose(s,this.gallery);
   if(!custom&&[...this.gallery.keys()].some(k=>contains(s,k)))return;
   const tile=custom||this.photos.mention(s);
   if(!tile)return;
   const current=this.current;
   // Keep "next photo" choices and avoid adding duplicates to Undo.
   if(current?.photoId&&current.photoQuery===tile.photoQuery){
     if(!tile.composition)return current;
     if(current.composition?.key===tile.composition.key&&current.composition.backdrop===tile.composition.backdrop&&
        (!custom||current.url===tile.url))return current;
   }
   return tile;
 }
 previewPhoto(raw){
   const tile=this.autoPhoto(raw);
   if(!tile||tile===this.current)return;
   if(this.preview?.photoQuery===tile.photoQuery){
     if(this.preview.composition?.key!==tile.composition?.key)this.preview={...tile,id:this.preview.id};
     return this.preview;
   }
   this.preview={...tile,id:'preview'+(++this.seq)};
   return this.preview;
 }
 parse(raw,ai){
   const s=normalize(raw).replace(/^[\s:,.!?-]+|[\s.,!?]+$/g,'').slice(0,1200),cur=this.current,chart=cur?.chart,d=cur?.diagram;
   if(/\b(?:don't|do not|never|stop)\s+(?:show|display|draw|put|bring)(?:ing)?\b/.test(s))return;
   if(!s || /^(thanks?( everyone)?|thank you|um|uh|okay|hello)$/.test(s))return;
   if(/^(?:(?:please|okay|let's) )*(?:clear(?: the)?(?: board| screen| canvas| everything)?|move on.*|next topic|start over)$/.test(s))return this.clear();
   if(/^(?:undo|go back)(?: that)?$/.test(s))return this.undo();
   let target=this.items.findIndex(x=>contains(s,x.caption||x.diagram?.title||x.chart?.title||x.text?.blocks[0]?.text||'---'));
   if(target<0 && /^(?:remove|delete|take |let's take )/.test(s)){
     const matches=this.items.filter(x=>x.caption && contains(s,x.caption.split(' ').at(-1)));
     if(matches.length===1)target=this.items.indexOf(matches[0]);
   }
   const ordinal=['first','second','third','fourth'].findIndex(x=>contains(s,x));
   const index=target>=0?target:ordinal>=0?ordinal:this.items.length-1;
   if(index>=0 && index<this.items.length){
     if(/^(zoom (?:in|into)|focus on|circle|highlight|frame|notice)\b/.test(s)){this.save();if(/^(zoom|focus)/.test(s))this.focus=index;else this.mark=index;return}
     if(/^(?:zoom out|compare (?:those|them)|show all|remove highlight)$/.test(s)){this.save();this.mark=this.focus=-1;return}
     if(/^(remove|delete|take |let's take )/.test(s)){
       if(d){
         const labels=d.nodes.filter(n=>!contains(s,n.label)).map(n=>n.label);
         if(labels.length>0 && labels.length<d.nodes.length)return this.put(diagram(d.layout,labels,d.title),'edit');
       }
       if(chart){
         const points=chart.points.filter(p=>!contains(s,p.label));
         if(points.length && points.length<chart.points.length)return this.put({kind:'chart',chart:{...chart,points}},'edit');
       }
       if(target>=0 || ordinal>=0 || /\b(it|this|that|last|chart|diagram|photo)\b/.test(s)){this.save();this.items.splice(index,1);this.focus=this.mark=-1}
       return;
     }
   }
   const mode=/^(also |add (?:a |another )?|beside |compare with )/.test(s)?'add':'replace';
   if(/^(?:list|note|heading|title|write down|text|takeaway)\b/.test(s)||raw.includes(';')){
     const parts=raw.replace(/^(?:list|heading|title|note|write down|text|takeaway)\s*:?\s+/i,'').split(/[:;]|\n/).map(clean).filter(Boolean);
     if(parts.length)return this.put(textCard(parts),mode);
   }
   const rename=s.match(/^(?:please )?(?:rename|change) (.+?) to (.+)$/);
   if(rename && !/\d/.test(rename[2]) && (chart||d)){
     const next=copy(cur),item=(next.chart?.points||next.diagram.nodes).find(p=>p.label.toLowerCase()===rename[1]);
     if(item){item.label=title(rename[2]);return this.put(next,'edit')}
   }
   const values=[...s.matchAll(/\b\d+(?:\.\d+)?/g)].map(m=>Number(m[0]));
   if(chart && values.length && /\b(correct|actually|sorry|change|instead|update|meant|make that)\b/.test(s)){
     let i=chart.points.findIndex(p=>contains(s,p.label));
     if(i<0)i=ordinal;
     if(i<0 && values.length>1)i=chart.points.findIndex(p=>p.value===values[0]);
     if(i<0)i=chart.points.length-1;
     if(!chart.points[i])return;
     const next=copy(cur);next.chart.points[i].value=values.at(-1);return this.put(next,'edit');
   }
   if(chart && !values.length && /\b(bar|pie|line) (chart|graph)\b/.test(s)){
      const next=copy(cur);next.chart.kind=s.match(/\b(bar|pie|line) /)[1];return this.put(next,'edit');
   }
   const topic=this.autoPhoto(raw);
   if(topic&&ai?.type!=='chart'&&ai?.type!=='diagram'){
     if(topic!==cur)this.put(topic,mode);
     return;
   }
   if(d && /\b(loop|cycle|circular)\b/.test(s) && !/\b(first|then)\b/.test(s))return this.put(diagram('cycle',d.nodes.map(n=>n.label),d.title),'edit');
   if(d && /^(?:and )?(?:then|finally|next|add)\b/.test(s) && !values.length && mode!=='add'){
      const label=s.replace(/^(?:and )?(?:then|finally|next|add)\s+(?:we )?/,'');
      return this.put(diagram(d.layout,[...d.nodes.map(n=>n.label),label],d.title),'edit');
   }
   const photo=s.match(/(?:^|\b)(?:picture of|photo of|image of|show me|show|picture|logo of|flag of|zoom into)\s+(?:an? |the )?(.+?)$|what (?:an? )?(.+) looks like/);
   const found=[...this.gallery.keys()].sort((a,b)=>b.length-a.length).find(k=>contains(s,k));
   if(found)return this.put({kind:'image',url:this.gallery.get(found),caption:title(found)},mode);
   if(ai?.type==='none' && !V)return;
   if(ai?.type==='chart' && Array.isArray(ai.points) && ai.points.length && ai.points.length<=10){
      const known=[...values,...(chart?.points.map(p=>p.value)||[])];
      if(ai.points.every(p=>p && known.includes(p.value) && clean(p.label)))return this.put({kind:'chart',chart:{kind:['bar','line','pie','stat'].includes(ai.kind)?ai.kind:'bar',title:clean(ai.title),unit:clean(ai.unit),points:ai.points.map(p=>({label:clean(p.label),value:p.value}))}},mode);
   }
   if(ai?.type==='diagram' && Array.isArray(ai.labels) && ai.labels.length>=2)return this.put(diagram(['flow','cycle','hub','timeline'].includes(ai.layout)?ai.layout:'flow',ai.labels,clean(ai.title)),mode);
   if(ai?.type==='text' && Array.isArray(ai.lines) && ai.lines.length && !V?.infer(s) && !values.length && !/\bthen\b/.test(s))return this.put(textCard(ai.lines),mode);
   const logo=s.match(/(?:logo (?:for|of) (.+)|(?:show (?:me )?(?:the )?)?([\w -]+) logo)$/);
   if(ai?.type==='photo' || logo || (photo && !values.length && !/\b(chart|graph|diagram|steps|timeline|flow)\b/.test(s))){
      const subject=clean(logo?.[1]||logo?.[2]||ai?.subject||photo?.[1]||photo?.[2]);if(subject)return {subject,mode,logo:!!logo,spoken:s};
   }
   const relation=/^(?:the |a )?(.+?) (?:talks to|calls|feeds|connects to|sends to|writes to|sends data to) (.+)$/;
   const relations=s.split(/(?:,\s*(?:and )?| and )(?=(?:the )?[\w-]+ (?:talks to|calls|feeds|connects to|sends to|writes to|sends data to) )/).map(part=>part.match(relation)).filter(Boolean);
   if(relations.length){
      const labels=d?.title==='Architecture'?d.nodes.map(n=>n.label):[];
      const links=labels.length?d.edges.map(e=>[Number(e.from.slice(1)),Number(e.to.slice(1))]):[];
      const node=x=>{
        const name=title(x.replace(/^(?:our |the |a )/,''));
        const key=name.toLowerCase();
        let i=labels.findIndex(l=>l.toLowerCase()===key);
        if(i<0 && /^(gateway|server|database|cache|queue|browser)$/.test(key)){
          const matches=labels.filter(l=>l.toLowerCase().endsWith(' '+key));
          if(matches.length===1)i=labels.indexOf(matches[0]);
        }
        if(i<0)i=labels.push(name)-1;
        return i;
      };
      for(const [,from,to] of relations){
        const a=node(from);
        const targets=to.split(/,|\band\b/).map(clean).map(x=>x.replace(/^(?:caches (?:in|with)|publishes (?:events )?to|writes to|sends (?:data )?to|calls|feeds) /,'')).filter(Boolean);
        for(const b of targets.map(node))if(a!==b && Math.max(a,b)<10 && !links.some(([x,y])=>x===a && y===b))links.push([a,b]);
      }
      if(links.length)return this.put(diagram('flow',labels,'Architecture',links),labels.length && d?.title==='Architecture'?'edit':mode)
   }
   if(/\b(first|then|finally|step one|flowchart|timeline|process|steps)\b|->|→/.test(s) && !/\b(first|second) (number|bar|value)\b/.test(s)){
     const stages=s.replace(/^.*?\bfirst\b/,'').replace(/^.*?(?:flowchart|timeline|steps|process)\s*(?:is|of|:)?\s*/,'').split(/\s*(?:,|;|->|→|\b(?:and )?(?:then|next|finally|lastly|second|third|fourth)\b)\s*/).map(v=>clean(v).replace(/^(?:and |we )+/,'')).filter(Boolean);
     if(stages.length>=2 || /\bfirst\b/.test(s))return this.put(diagram(s.includes('timeline')?'timeline':s.includes('cycle')?'cycle':'flow',stages,s.includes('timeline')?'Timeline':'Process'),mode);
   }
   if(values.length && (values.length>=2 || chart || /%|\b(users|units|revenue|sales|people|customers|members|dollars|million|chart|graph|students|orders|cars|apples|oranges|cups|rupees|subscribers|visitors|january|february|march|april|may|june|july|august|september|october|november|december)\b/.test(s))){
     const points=chartData(s);
     if(!points.length)return;
     const unit=s.includes('%')?'%':s.match(/\b(users|units|people|members|customers|dollars)\b/)?.[1]||'';
     const kind=s.includes('pie')?'pie':s.includes('line')?'line':'bar';
     if(chart && points.length===1 && !/\b(?:new|another)\b/.test(s)){
        const next=copy(cur), p=points[0],old=next.chart.points.find(x=>x.label===p.label);
        if(old)old.value=p.value;else if(next.chart.points.length<10)next.chart.points.push(p);
        return this.put(next,'edit');
     }
     const heading=s.includes('revenue')?'Revenue':s.includes('sales')?'Sales':unit==='%'?'Breakdown':unit?title(unit):'Comparison';
     return this.put({kind:'chart',chart:{kind,title:heading,unit,points}},mode);
   }
   if(this.illustrate(s,mode))return;
   if(!this.items.length && V && !/^(okay|well|so|i think|and|yes|now|uh|um|here we go|let's start)$/.test(s)){
      const parts=s.split(/\s+(?:and then|followed by|after that|and finally|then|before|after|leads to|causes|becomes|turns into|consists of|includes|depends on)\s+|\s*,\s*/).filter(Boolean);
      if(parts.length>=2)return this.put(diagram('flow',parts,''),mode);
   }
   if(/^(?:okay|well|so|i think|and|yes|now|uh|um|here we go|let's start|let us continue with the rest of this presentation)$/.test(s))return;
   this.fallback(raw,mode);
 }
}
root.OrazoBoard={Board,prompt,normalize};
})(typeof window==='undefined'?globalThis:window);
