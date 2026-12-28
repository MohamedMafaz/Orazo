const fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(process.argv[2]);
const data=new Map(JSON.parse(fs.readFileSync(path.join(dir,'data/simple-icons.json'))).map(x=>[x.title,x.hex]));
const brands={};
for(const file of fs.readdirSync(path.join(dir,'icons'))){
 if(!file.endsWith('.svg'))continue;
 const text=fs.readFileSync(path.join(dir,'icons',file),'utf8');
 const title=text.match(/<title>([^<]+)<\/title>/)?.[1]?.replaceAll('&amp;','&');
 const d=text.match(/<path d="([a-zA-Z0-9 .,+-]+)"/)?.[1];
 if(title && d)brands[file.slice(0,-4)]=[title,data.get(title)||'226A59',d];
}
fs.writeFileSync(path.join(__dirname,'brands.js'),'globalThis.OrazoBrands='+JSON.stringify(brands)+';\n');
fs.copyFileSync(path.join(dir,'LICENSE.md'),path.join(__dirname,'Brands-LICENSE.md'));
console.log(Object.keys(brands).length,'logos');
