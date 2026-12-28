// The underlying photo tile remains available to the normal board layout
// for comparisons, annotations, the grid and fallback on decode errors.
(function(root){
'use strict';
let mounted,requested,revision=0;
function element(parent,tag,cls,text){
 const node=document.createElement(tag);
 node.className=cls;
 if(text)node.textContent=text;
 parent.append(node);
 return node;
}
function picture(parent,cls,src,alt){
 const img=element(parent,'img',cls);
 img.alt=alt;img.draggable=false;img.src=src;
 return img;
}
function snapshot(parent,cls,src,name){
 const frame=element(parent,'div','snapshot '+cls);
 return picture(frame,'shot',src,name);
}
function stroke(parent,cls,box,d){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('class',cls);svg.setAttribute('viewBox',box);
 svg.setAttribute('aria-hidden','true');svg.setAttribute('preserveAspectRatio','none');
 const path=document.createElementNS(ns,'path');
 path.setAttribute('d',d);path.setAttribute('pathLength','1');
 svg.append(path);parent.append(svg);
}
const ctx=document.createElement('canvas').getContext('2d');
// Size each line once in em so a resize or presentation toggle needs no
// new DOM, and the connector never runs off the edge of the stage.
function fit(node,max,width,extra=0){
 const style=getComputedStyle(node);
 ctx.font=style.fontStyle+' '+style.fontWeight+' 100px '+style.fontFamily;
 const em=ctx.measureText(node.textContent).width/100;
 node.style.fontSize=Math.min(max,width/(em+extra))+'em';
}
function build(board,tile){
 const c=tile.composition;
 const stage=element(board,'div','wordscene '+c.accent);
 stage.setAttribute('role','img');
 stage.setAttribute('aria-label',[c.name,c.verb,c.link,c.tail].filter(Boolean).join(' '));
 const bg=picture(stage,'landscape',c.backdrop,c.tail);
 const copy=element(stage,'div','spoken');
 const name=element(copy,'div','subject',c.name);
 const middle=element(copy,'div','relation');
 if(c.verb)element(middle,'span','action',c.verb);
 const link=element(middle,'span','connector',c.link);
 stroke(link,'rays','0 0 48 54','M5 22 Q9 14 10 6 M17 31 L37 13 M24 44 L44 41');
 const place=element(copy,'div','setting',c.tail);
 stroke(place,'sweep','0 0 230 17','M3 13 Q108 -3 226 8 Q147 6 70 14');
 const stack=element(stage,'div',c.second?'snapshots':'snapshots single');
 const secondary=c.second&&snapshot(stack,'upper',c.second,c.name);
 const main=snapshot(stack,'lower',tile.url,c.name);
 fit(name,1.28,5.1);
 if(c.tail.length>26){
   place.classList.add("long-name");
   place.style.fontSize=".46em";
 }else fit(place,1.04,5.1);
 fit(middle,.67,4.5,1.8);
 return {stage,bg,main,secondary};
}
function dismiss(stage){
 if(!stage)return;
 stage.classList.add('departing');
 setTimeout(()=>stage.remove(),320);
}
async function render(board,tile){
 const c=tile?.composition;
 const key=c&&JSON.stringify([c.key,tile.url,c.second,c.backdrop]);
 if(key===requested)return;
 requested=key;
 const version=++revision;
 if(!key){dismiss(mounted);mounted=null;return}
 const {stage,bg,main,secondary}=build(board,tile);
 const [back,front,extra]=await Promise.allSettled([bg.decode(),main.decode(),secondary?.decode()]);
 if(version!==revision){stage.remove();return}
 if(back.status==='rejected'||front.status==='rejected'){
   stage.remove();dismiss(mounted);mounted=null;requested=null;return;
 }
 if(extra.status==='rejected'){
   secondary.parentElement.parentElement.classList.add('single');
   secondary.parentElement.remove();
 }
 dismiss(mounted);
 mounted=stage;
 stage.classList.add('playing');
}
root.OrazoScenes={render};
})(globalThis);

