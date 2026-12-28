'use strict';
// Import only images and annotations from the official COCO 2017 validation set.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const crypto=require('node:crypto'), {execFileSync}=require('node:child_process');
const downloads=process.argv[2]||path.join(os.homedir(),'Downloads');
const build=path.resolve(__dirname,'../build'), ui=path.join(build,'windows/ui');
const work=fs.mkdtempSync(path.join(build,'coco-'));
const destination=path.join(ui,'photos');
const hashes={
  annotations_trainval2017:'113a836d90195ee1f884e704da6304dfaaecff1f023f49b6ca93c4aaae470268',
  val2017:'4f7e2ccb2866ec5041993c9cf2a952bbed69647b115d0f74da7ce8f4bef82f05'
};
async function archive(base){
  const end=Date.now()+(process.argv.includes('--wait')?1800000:0);
  const checked=new Set();
  do{
    for(const name of fs.readdirSync(downloads)){
      if(!new RegExp('^'+base+'(?: \\(\\d+\\))?\\.zip$','i').test(name)||checked.has(name))continue;
      const file=path.join(downloads,name),hash=crypto.createHash('sha256');
      for await(const chunk of fs.createReadStream(file))hash.update(chunk);
      checked.add(name);
      if(hash.digest('hex')===hashes[base]){console.log('Verified',name);return file}
      console.warn('Ignoring archive with unexpected checksum',name);
    }
    if(Date.now()>=end)break;
    await new Promise(done=>setTimeout(done,4000));
  }while(true);
  throw Error('Missing verified '+base+'.zip in '+downloads);
}
function extract(file,names){
  execFileSync('tar.exe',['-xf',file,'-C',work,...names],{windowsHide:true,stdio:'inherit'});
}
async function main(){
  if(fs.existsSync(destination))throw Error('Already installed at '+destination);
  const annotations=await archive('annotations_trainval2017');
  extract(annotations,['annotations/captions_val2017.json','annotations/instances_val2017.json']);
  const load=name=>JSON.parse(fs.readFileSync(path.join(work,'annotations',name+'_val2017.json'),'utf8'));
  const instances=load('instances'), captions=load('captions');
  const names=new Map(instances.categories.map(c=>[c.id,c.name]));
  const rows=new Map(instances.images.map(i=>[i.id,{id:i.id,w:i.width,h:i.height,license:i.license,source:i.flickr_url,objects:{},captions:[]}]));
  for(const a of instances.annotations){
    const row=rows.get(a.image_id),key=names.get(a.category_id);
    const area=Math.round(a.area*1000/(row.w*row.h));
    row.objects[key]=Math.max(1,area,row.objects[key]||0);
  }
  for(const a of captions.annotations)rows.get(a.image_id).captions.push(a.caption.trim().replace(/\s+/g,' '));
  if(rows.size!==5000||[...rows.values()].some(r=>!r.captions.length))throw Error('Incomplete COCO metadata');
  const data={licenses:instances.licenses,rows:[...rows.values()]};
  fs.writeFileSync(path.join(work,'index.json'),JSON.stringify(data));
  console.log(rows.size,'photo records,',captions.annotations.length,'captions,',names.size,'categories');
  extract(await archive('val2017'),['val2017/']);
  const dir=path.join(work,'val2017'),unique=new Set();
  for(const row of rows.values()){
    const file=path.join(dir,String(row.id).padStart(12,'0')+'.jpg');
    const bytes=fs.readFileSync(file);
    if(bytes.readUInt16BE(0)!==0xffd8||bytes.lastIndexOf(Buffer.from([255,217]))<0)throw Error('Invalid JPEG '+file);
    const digest=crypto.createHash('sha256').update(bytes).digest('hex');
    if(unique.has(digest))throw Error('Duplicate image '+file);
    unique.add(digest);
  }
  fs.renameSync(path.join(work,'index.json'),path.join(dir,'index.json'));
  fs.renameSync(dir,destination);
  for(const name of ['instances','captions'])fs.unlinkSync(path.join(work,'annotations',name+'_val2017.json'));
  fs.rmdirSync(path.join(work,'annotations'));fs.rmdirSync(work);
  console.log('Installed',unique.size,'unique JPEGs in',destination);
}
main().catch(e=>{console.error(e);process.exitCode=1});
