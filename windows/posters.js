(function(root){
'use strict';
// Each deck includes ten arrangements in five distinct type and surface styles.
const layouts=['center','spine','quotation','plaque','rule','brackets','margin','banner','folio','underline'];
const editions=['ink','signal','paper','indigo','studio'];
const count=layouts.length*editions.length;
function draw(deck,previous){
 if(!deck.length){
   function mix(list){
     for(let i=list.length-1;i>0;i--){
       const j=Math.floor(Math.random()*(i+1));
       [list[i],list[j]]=[list[j],list[i]];
     }
     return list;
   }
   const styles=layouts.map(()=>mix([...editions.keys()]));
   let last=previous;
   for(let round=0;round<editions.length;round++){
     const order=mix([...layouts.keys()]);
     if(order[0]===last%layouts.length)[order[0],order[1]]=[order[1],order[0]];
     for(const layout of order){
       last=layout+layouts.length*styles[layout].pop();deck.unshift(last);
     }
   }
 }
 return deck.pop();
}
function fit(frame){
 const box=frame.querySelector('.typebox'),line=box.firstElementChild;
 if(!box.clientWidth||!box.clientHeight)return;
 let low=1,high=Math.max(2,Math.min(frame.clientWidth*.16,frame.clientHeight*.27));
 for(let i=0;i<12;i++){
   const mid=(high+low)/2;
   line.style.fontSize=mid+'px';
   if(line.scrollHeight<=box.clientHeight-3&&line.scrollWidth<=box.clientWidth)low=mid;
   else high=mid;
 }
 line.style.fontSize=Math.floor(low*10)/10+'px';
}
let active,resize;
function render(board,tile){
 const id=tile?.poster;
 if(active&&active.dataset.item===tile?.id&&Number(active.dataset.poster)===id)return;
 resize?.disconnect();active?.remove();active=null;
 board.classList.toggle('has-poster',Number.isInteger(id));
 if(!Number.isInteger(id))return;
 const frame=document.createElement('div');
 frame.className='typeframe '+layouts[id%layouts.length]+' '+editions[Math.floor(id/layouts.length)];
 frame.dataset.item=tile.id;frame.dataset.poster=String(id);
 const box=document.createElement('div'),line=document.createElement('div');
 box.className='typebox';line.className='typeline';line.dir='auto';
 const content=tile.text.blocks[0].text;
 // Plain text nodes keep dictated markup inert and preserve names, numbers and casing.
 const pieces=content.split(/(\s+)/);
 const wordIndexes=pieces.map((x,i)=>/\S/.test(x)?i:-1).filter(i=>i>=0);
 const emphasis=[1,4,6,9].includes(id%10)?wordIndexes[0]:wordIndexes.at(-1);
 for(let i=0;i<pieces.length;i++){
   if(i!==emphasis){line.append(document.createTextNode(pieces[i]));continue}
   const accent=document.createElement('span');accent.textContent=pieces[i];line.append(accent);
 }
 box.append(line);frame.append(box);board.append(frame);active=frame;
 fit(frame);
 resize=new ResizeObserver(()=>fit(frame));resize.observe(frame);
}
root.OrazoPosters={draw,render,count};
})(globalThis);
