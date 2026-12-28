const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
require('./posters.js');
require('./photos.js');
const base=path.resolve(__dirname,'../build/windows/ui');
const data=JSON.parse(fs.readFileSync(path.join(base,'photos/index.json'),'utf8'));
const photos=new OrazoPhotos.Photos(data);
assert.equal(photos.rows.length,5000);
assert.equal(photos.categories.size,80);
assert.equal(new Set(photos.rows.map(r=>r.id)).size,5000);
for(const row of photos.rows){
  assert.ok(row.captions.length>0&&row.w>0&&row.h>0&&photos.licenses.get(row.license));
  assert.ok(fs.statSync(path.join(base,OrazoPhotos.url(row))).size>0);
}
for(const key of ['zebra','red bus','dog on a beach','orange juice','a plane','kittens','pizza','hot dog','laptop','elephants','surfing','trains','flowers','city']){
 const image=photos.pick(key);
 assert.ok(image,key);
 assert.match(image.url,/^photos\/\d{12}\.jpg$/);
 assert.notEqual(photos.pick(key,image.photoId).photoId,image.photoId);
 console.log(key,image.photoId,photos.search(key).length);
}
assert.equal(photos.pick('zebras').photoId,photos.pick('zebra').photoId);
assert.ok(photos.search('dog').slice(0,10).every(x=>x.objects.dog&&!x.objects['hot dog']));
assert.equal(photos.pick('xylophone-on-mars-unknown'),undefined);
console.log('Offline photo tests passed:',photos.rows.length,'files,',photos.rows.reduce((s,r)=>s+r.captions.length,0),'captions.');
for(const name of ['brands','icons','visuals','board'])require('./'+name+'.js');
const board=new OrazoBoard.Board();
board.photos=photos;
const preview=board.previewPhoto('Every zebra');
assert.equal(preview.caption,'Zebra');
assert.equal(board.history.length,0);
assert.equal(board.current,undefined);
board.parse('Every zebra has a unique stripe pattern.');
assert.equal(board.current.id,preview.id);
board.preview=null;
const first=board.current;
for(const s of ["A zebra's stripes are unique.",'A zebra is a member of the horse family.','The zebra can run at 65 kilometers per hour.']){
 board.parse(s);assert.equal(board.current,first,s);
}
assert.equal(board.history.length,1);
const draft=board.previewPhoto('Zebras live in grassland');
assert.equal(draft.composition.link,'in');
assert.equal(board.current,first);
board.parse('Zebras live in grassland.');
const layered=board.current;
assert.equal(layered.id,draft.id);
assert.equal(layered.composition.tail,'grassland');
board.preview=null;
board.parse('A zebra has stripes.');
assert.equal(board.current,layered);
board.parse('Zebras live in grassland.');
assert.equal(board.history.length,2);
board.undo();assert.equal(board.current.composition,undefined);
for(const [text,name,verb,link,tail] of [
 ['Zebras live in grasslands','Zebras','live','in','grasslands'],
 ['A dog runs on the beach','Dog','runs','on','the beach'],
 ['A puppy is playing in the park','Puppy','is playing','in','the park'],
 ['Airplanes fly over mountains','Airplanes','fly','over','mountains'],
 ['A laptop on a desk','Laptop','','on','a desk'],
 ['A red bus in the city','Red bus','','in','the city'],
 ['Coffee on the table','Coffee','','on','the table'],
 ['A giraffe near a river','Giraffe','','near','a river'],
 ['A cat next to a sofa','Cat','','next to','a sofa'],
 ['Bicycles beside a road','Bicycles','','beside','a road'],
 ['Kites in the sky','Kites','','in','the sky'],
 ['Sheep in a field','Sheep','','in','a field'],
 ['A bird above the lake','Bird','','above','the lake'],
 ['Cows in front of a tree','Cows','','in front of','a tree']
]){
 const tile=photos.mention(text),c=tile?.composition;
 assert.ok(c,text);assert.deepEqual([c.name,c.verb,c.link,c.tail],[name,verb,link,tail],text);
 assert.equal(new Set([tile.url,c.second,c.backdrop]).size,3);
 for(const src of [tile.url,c.second,c.backdrop])assert.ok(fs.existsSync(path.join(base,src)),text);
 const next=photos.next(tile);assert.equal(next.composition.key,c.key);assert.notEqual(tile.url,next.url);
}
for(const text of ['We ran out of time','Dogs do not live in the sea','I have a dog in mind','A cat on an unknownxyz'])assert.ok(!photos.mention(text)?.composition,text);
console.log('Layered scenes, shot changes and spoken relations passed');
board.parse('We spotted an elephant near the river.');
assert.equal(board.current.caption,'Elephant');
board.undo();assert.equal(board.current.photoId,first.photoId);
for(const [s,caption] of [
 ['Yesterday I saw a giraffe in the zoo.','Giraffe'],
 ['We drove past a red bus.','Red bus'],
 ['We had orange juice for breakfast.','Orange juice'],
 ['My puppy is running on the beach.','Dog'],
 ['I love eating hot dogs.','Hot dog'],
 ['I was talking about zebras.','Zebra']
]){
 board.parse(s);assert.equal(board.current.caption,caption,s);
}
assert.equal(board.autoPhoto('Look at the zebra crossing.'),undefined);
assert.equal(board.autoPhoto('We train a model.'),undefined);
board.parse("Don't show me elephants.");assert.equal(board.current.caption,'Zebra');
board.parse('January 40 users, February 55, March 70');
board.parse('Actually correct March to 80');
assert.deepEqual(board.current.chart.points.map(p=>p.value),[40,55,80]);
board.parse('First we photograph a zebra, then we process the photo, then we present it.');
assert.equal(board.current.kind,'diagram');
board.parse('A customer scans a code and pays by phone');
assert.equal(board.current.kind,'diagram');
board.parse('We wrote the backend in Python');
assert.equal(board.current.caption,'Python');
board.gallery.set('zebra','blob:my-zebra');
board.parse('A zebra has black and white stripes.');
assert.equal(board.current.url,'blob:my-zebra');
console.log('Natural photo mentions, live previews, priority and undo passed');

for(const label of photos.categories){
 const result=photos.compose('A '+label+' in a field');
 assert.ok(result?.composition,label);
 assert.equal(result.composition.name.toLowerCase(),label);
}
board.gallery.set('tiger','blob:my-tiger');
board.gallery.set('rain forest','blob:rainforest');
board.parse('Tigers live in the rain forest');
assert.equal(board.current.url,'blob:my-tiger');
assert.equal(board.current.composition.backdrop,'blob:rainforest');
board.parse('A tiger in the grassland');
assert.equal(board.current.url,'blob:my-tiger');
assert.match(board.current.composition.backdrop,/^photos\//);
board.parse('A bird in a rain forest');
assert.match(board.current.url,/^photos\//);
assert.equal(board.current.composition.backdrop,'blob:rainforest');
console.log('All 80 subject classes and named custom photos passed');
