// Extract static shapes from lucide-react 0.563.0, without loading React.
const fs=require('node:fs'),path=require('node:path');
const source=path.resolve(process.argv[2]);
const folder=path.join(source,'dist/esm/icons');
const all={};
for(const file of fs.readdirSync(folder).filter(f=>f.endsWith('.js'))){
 const text=fs.readFileSync(path.join(folder,file),'utf8');
 const match=text.match(/const __iconNode = (\[[\s\S]*?\]);/);
 if(!match)continue;
 const nodes=JSON.parse(match[1].replace(/([{,]\s*)(\w+):/g,'$1"$2":'));
 const svg=nodes.map(([tag,properties])=>{
  if(!/^(path|polyline|circle|ellipse|line|polygon|rect)$/.test(tag))throw Error(tag);
  const attrs=Object.entries(properties).filter(([k])=>k!=='key').map(([k,v])=>{
   if(!/^(x[12]?|y[12]?|cx|cy|d|r[xy]?|height|width|points|fill|stroke|strokeWidth|transform|opacity)$/.test(k)||/[<>&"]/.test(v))throw Error(k+' = '+v);
   return k+'="'+v+'"';
  });
  return '<'+tag+' '+attrs.join(' ')+'/>';
 }).join('');
 all[file.slice(0,-3).replaceAll('-',' ')]=svg;
}
fs.writeFileSync(path.join(__dirname,'icons.js'),'globalThis.OrazoIcons='+JSON.stringify(all)+';\n');
fs.copyFileSync(path.join(source,'LICENSE'),path.join(__dirname,'Lucide-LICENSE.txt'));
console.log(Object.keys(all).length,'icons');
