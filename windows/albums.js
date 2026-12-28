// Optional local albums. Images and aliases stay in ui/local across UI builds.
(function(root){
'use strict';
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
class Albums{
 constructor(pack){
   const rows=new Map();
   for(const [file,caption] of Object.entries(pack.photos)){
     if(!/^[\w-]+\.(webp|jpe?g|png)$/i.test(file))continue;
     rows.set(file,{local:'local/'+file,id:'album-'+file,captions:[caption],objects:{}});
   }
   this.rows=[...rows.values()];
   this.groups=pack.groups.map(([name,aliases,files])=>({
     name,photos:files.map(file=>rows.get(file)).filter(Boolean),
     aliases:[...new Set([name,...aliases].map(norm).filter(Boolean))]
   })).filter(group=>group.photos.length);
 }
 find(text){
   const s=' '+norm(text)+' ';
   let best;
   for(const group of this.groups)for(const alias of group.aliases){
     const at=s.indexOf(' '+alias+' ');
     if(at<0||best&&(at>best.at||at===best.at&&alias.length<=best.alias.length))continue;
     best={group,alias,at,rest:s.slice(at+alias.length+1).trim()};
   }
   return best;
 }
 search(query){
   const match=this.find(query);
   if(match)return match.group.photos;
   const q=norm(query);
   if(!q||q.length<3)return [];
   return this.rows.filter(row=>norm(row.captions[0]).includes(q));
 }
 tile(row,query){
   const caption=this.find(query)?.group.name||row.captions[0];
   return {kind:'image',url:row.local,photoId:row.id,photoQuery:caption,caption};
 }
 mention(text){
   if(/\b(?:not|ignore|skip|without|forget|except|never|no)\b/i.test(text))return;
   const hit=this.find(text);
   if(!hit)return;
   const {group,rest}=hit;
   const tile=this.tile(group.photos[0],group.name);
   const other=this.find(rest);
   if(!other||other.group===group)return tile;
   const match=rest.slice(0,other.at).trim().match(/^(?:(.{1,42}) )?(at|in|near|with|by|from|for|inside|outside|during)$/);
   if(!match)return tile;
   const [,verb='',link]=match;
   const bg=other.group.photos.find(row=>row.local!==tile.url);
   if(!bg)return tile;
   const secondary=group.photos.find(r=>r!==bg&&r.local!==tile.url);
   const tail=other.group.name;
   tile.composition={name:group.name,verb,link,tail,backdrop:bg.local,second:secondary?.local,
     accent:'gold',key:[group.name,verb,link,tail].join('|')};
   return tile;
 }
 next(current){
   const pictures=this.search(current.photoQuery).filter(row=>row.local!==current.composition?.backdrop);
   if(pictures.length<2)return;
   const i=(pictures.findIndex(r=>r.id===current.photoId)+1)%pictures.length;
   const tile=this.tile(pictures[i],current.photoQuery);
   if(current.composition)tile.composition={...current.composition,second:pictures[(i+1)%pictures.length].local};
   return tile;
 }
}
root.OrazoAlbums={Albums};
})(globalThis);
