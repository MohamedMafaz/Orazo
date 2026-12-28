const assert=require('node:assert/strict');
const {test}=require('node:test');
require('./icons.js');
require('./brands.js');
require('./visuals.js');
require('./posters.js');
require('./board.js');
const board=(...sentences)=>{const b=new OrazoBoard.Board();for(const text of sentences)b.parse(text);return b};
const month='January forty users, February fifty five, March seventy';
test('live data and correction',()=>{
 const b=board(month,'Actually correct March from seventy to eighty','and in April we hit ninety five');
 assert.deepEqual(b.current.chart.points.map(p=>p.value),[40,55,80,95]);
 assert.equal(b.current.id,'item1');
 b.parse('Sorry the first number was 48');assert.equal(b.current.chart.points[0].value,48);
 b.parse('make it a line chart');assert.equal(b.current.chart.kind,'line');
 b.undo();assert.equal(b.current.chart.kind,'bar');
});
test('periods after values',()=>{
 const b=board('we had 40 users in january and 55 users in february');
 assert.deepEqual(b.current.chart.points,[{label:'January',value:40},{label:'February',value:55}]);
});
test('comparison',()=>{
 assert.deepEqual(board('Sales increased from 100 to 150').current.chart.points.map(p=>p.label),['Before','After']);
});
test('percentages',()=>{
 const b=board('pie chart apples 40 percent oranges 60 percent');
 assert.equal(b.current.chart.unit,'%');assert.equal(b.current.chart.kind,'pie');
 assert.deepEqual(b.current.chart.points.map(p=>p.value),[40,60]);
});
test('architecture references',()=>{
 const b=board('The API talks to Postgres and Kafka, and Kafka feeds Spark');
 assert.deepEqual(b.current.diagram.nodes.map(n=>n.label),['API','Postgres','Kafka','Spark']);
 assert.deepEqual(b.current.diagram.edges[2],{from:'n2',to:'n3'});
});
test('Whisper punctuation and repeated references to services',()=>{
 const b=board('A browser talks to our API gateway.',
   'The Gateway calls the authentication service and the order service.',
   'The Order service writes to Postgres, caches in Redis, and publishes events to Kafka.');
 assert.deepEqual(b.current.diagram.nodes.map(n=>n.label),['Browser','API gateway','Authentication service','Order service','Postgres','Redis','Kafka']);
 assert.deepEqual(b.current.diagram.edges.map(e=>e.from),['n0','n1','n1','n3','n3','n3']);
 b.parse("Okay, let's move on to the next topic.");
 assert.equal(b.items.length,0);
 b.parse('Let’s make this presentation about a company called Google.');
 assert.equal(b.current.caption,'Google');
 b.parse('Thanks, everyone.');
 assert.equal(b.current.caption,'Google');
});
test('diagram edits',()=>{
 const b=board('First we commit then we build then we test and finally we deploy','take the test step out of the diagram','rename deploy to release','it runs in a loop');
 assert.deepEqual(b.current.diagram.nodes.map(n=>n.label),['Commit','Build','Release']);
 assert.equal(b.current.diagram.layout,'cycle');
 b.parse("okay let's move on to the next topic");assert.equal(b.items.length,0);
 b.undo();assert.equal(b.current.diagram.edges.length,3);
});
test('images stay local if already present',()=>{
 const b=board(month);b.gallery.set('owl','blob:example');b.parse('also show the owl');
 assert.equal(b.items.length,2);b.parse('zoom in on the owl');assert.equal(b.scene()[1],'hero');
 b.parse('circle the owl');assert.equal(b.scene()[2][0].targets[0],b.current.id);
 b.parse('take the owl away');assert.equal(b.current.kind,'chart');
 assert.equal(b.parse('show the Python logo').subject,'python');
});
test('remote chart cannot introduce unspoken values',()=>{
 const b=board();b.parse(month,{type:'chart',points:[{label:'March',value:9000}]});
 assert.deepEqual(b.current.chart.points.map(p=>p.value),[40,55,70]);
});
test('structured lists',()=>assert.equal(board('Milestones: design; build; test').current.text.blocks.length,4));
test('spoken topics turn into local illustrations',()=>{
 const b=board('We wrote the backend in Python');
 assert.equal(b.current.caption,'Python');
 assert.match(b.current.url,/^data:image\/svg/);
 b.parse('let us continue with the rest of this presentation');
 assert.equal(b.current.caption,'Python');
 b.parse('Penguins are great swimmers');
 assert.equal(b.current.symbol,'!penguin');
});
test('illustrated payment flow',()=>{
 const b=board('A customer scans a code and pays by phone');
 assert.deepEqual(b.current.diagram.nodes.map(n=>n.label),['Customer','Scans a code','Pay by phone']);
 assert.ok(b.scene()[0][0].diagram.nodes.every(n=>n.icon.startsWith('data:image/svg+xml')));
});
test('compare and highlight',()=>{
 const b=board('Compare a car and a bike','circle the bike');
 assert.equal(b.items.length,2);
 assert.deepEqual(b.scene()[2][0].targets,[b.items[1].id]);
});
test('illustrated architecture and context sent without image data',()=>{
 const b=board('The API talks to Postgres and Kafka');
 assert.ok(b.scene()[0][0].diagram.nodes.every(n=>n.icon.startsWith('data:image/svg+xml')));
 assert.ok(!b.context().includes('data:image'));
});
test('filler never erases a chart',()=>{
 const b=board(month,'let us continue with the rest of this presentation');
 assert.equal(b.current.kind,'chart');
 b.parse('Note this is important');
 assert.equal(b.current.kind,'text');
});

test('text deck covers every design without consecutive layout repeats',()=>{
 const b=board();let last;
 for(let run=0;run<3;run++){
   const seen=new Set();
   for(let i=0;i<50;i++){
     b.fallback('Unmapped phrase '+i);
     const id=b.current.poster;assert.notEqual(id%10,last);last=id%10;seen.add(id);
   }
   assert.equal(seen.size,50);
 }
 const original=b.current.poster;b.parse('Clear');b.undo();assert.equal(b.current.poster,original);
});
test('unmatched speech keeps exact wording',()=>{
 const phrase='Curiosity makes the impossible feel possible.';
 const b=board(phrase);assert.ok(Number.isInteger(b.current.poster));assert.equal(b.current.text.blocks[0].text,phrase);
});

test('new icons shuffle independently and restore with undo',()=>{
 const b=board();const seen=new Set();
 for(let i=0;i<50;i++){
   b.parse(i%2?'We wrote the backend in Python':'I bought a smart watch');
   const tile=b.current;
   assert.equal(tile.kind,'logo');
   assert.ok(Number.isInteger(tile.iconStyle));
   seen.add(tile.iconStyle);
   assert.equal(b.scene()[0][0].iconStyle,tile.iconStyle);
 }
 assert.equal(seen.size,50);
 const before=b.current.iconStyle;
 b.parse('Compare a car and a bike');
 assert.ok(b.items.every(t=>Number.isInteger(t.iconStyle)));
 b.undo();assert.equal(b.current.iconStyle,before);
});

test('smart watch is a noun, watch can be a verb',()=>{
 assert.equal(board('I bought a smart watch').current.caption,'Smart watch');
 assert.notEqual(board('Watch closely').current?.caption,'Watch');
});
