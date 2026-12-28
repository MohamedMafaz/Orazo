(function(root){
'use strict';
const icons=root.OrazoIcons,brands=root.OrazoBrands;
const norm=s=>s.toLowerCase().replace(/[^\p{L}\d]+/gu,' ').trim();
const aliases=new Map();
function alias(key,words){
 for(const word of words.split('|'))aliases.set(word,key);
}
const subjects={
 'user round':'person|human|man|woman|customer|client|user|visitor|buyer|patient|guest|student|child|individual',
 'users round':'teamwork|team|teachers|customers|people|parents|students|audience|collaboration|staff|community|employees|friends|users|family|children',
 'house':'home|house|building a house|residential|bedroom',
 'graduation cap':'education|college|university|graduate|graduates|degree|learning|school',
 'book open':'books|book|study|reading|read|story|library|lesson|lessons',
 'stethoscope':'doctor|healthcare|health|medicine|medical|diagnosis',
 'heart pulse':'heart rate|heartbeat|fitness|cardio',
 'car':'automobile|cars|vehicle|driver|driving|drive|taxi|cab',
 'bike':'cycling|bicycle|bikes|ride|rider',
 'truck':'delivery|deliver|delivers|shipping|ship|transport|courier|logistics',
 'plane':'airplane|aeroplane|flight|fly|flying|aircraft|travel|airline',
 'plane takeoff':'airport|takeoff|takes off',
 'trees':'forest|woods|park|nature|environment',
 'tree deciduous':'tree|tree grows|plant a tree',
 'sprout':'plant|seed|germination|agriculture|farming|plants|grows',
 'sun':'sunlight|sunshine|sunny|solar|sun|solar power',
 'cloud rain':'rain|rainfall|raining|precipitation|rainy|rains',
 'droplets':'water|water drops|evaporation|liquid|condensation',
 'waves':'river|ocean|sea|swimming|swim|beach|lake',
 'mountain':'mountains|hills|hill|mountain',
 'earth':'planet|earth|globe|world|worldwide|global',
 'moon':'night|lunar|moonlight',
 'rabbit':'hare|bunny|rabbit','bird':'birds|parrot|sparrow|pigeon|chicken','paw print':'animal|animals|pet|pets',
 'cup soda':'juice|drink|orange juice|beverage|drinks|soda|cup',
 'citrus':'orange|oranges|lemon|lemons|fruit','utensils':'food|restaurant|lunch|dinner|meal|eat|eating',
 'chef hat':'cooking|kitchen|cook|prepares|preparation|chef',
 'store':'shop|shopkeeper|shops|stores|seller|business|market|vending machine',
 'wallet':'money|finance|revenue|income|savings|profit|budget|costs',
 'credit card':'pay|payment|payments|pays|paid|credit card|checkout|billing|upi',
 'shopping cart':'cart|purchase|shopping|buy|buys|orders|order|places an order',
 'package':'product|package|packing|goods|parcel|box|packed|inventory',
 'chart line':'sales|increase|growth|growing|statistics|analytics|increases|growth rate',
 'lightbulb':'idea|ideas|innovation|solution|invention|electricity|light|bulb',
 'brain circuit':'artificial intelligence|ai|a i|machine learning|neural network|deep learning|model|models|intelligence|large language model|language model',
 'bot':'chatbot|robot|robots|agent|assistant|automation',
 'mic':'recording|microphone|mic|record|records|voice|speak|speaks|audio|speech|listening|listen|speaker|talk|talking',
 'file text':'transcribe|transcribes|transcription|speech to text|text|transcript|documents|document|pdf|report|form|resume',
 'image':'photo|picture|image|images|photos|visual|graphic|visuals',
 'pencil':'write|draw|drawing|draws|sketch|design|painting|art',
 'watch':'smartwatch|smart watch|wristwatch|wrist watch',
 'laptop':'computer|pc|laptop|developer|programmer','smartphone':'mobile|mobile app|smartphone|app|phone|device|android phone',
 'monitor':'front end|frontend|screen|display|desktop|show results|web app',
 'globe':'internet|web|website|browser|web browser|online',
 'server':'backend|back end|server|servers|hosting|service|services',
 'network':'gateway|api|a p i|api gateway|router|network|connection|connect|connections',
 'database':'data|database|databases|storage|stores data|save|saves|cache|caching|stored|store data',
 'cloud':'cloud computing|cloud|clouds','cloud upload':'upload|uploads|uploading',
 'cloud download':'downloads|download','code xml':'programming|code|software|coding|application|development',
 'shield check':'secure|safety|privacy|security|protection|verification|verified|verify',
 'lock keyhole':'authentication service|auth|log in|login|logs in|sign in|signs in|password|authentication',
 'test tube':'test|testing|tests|science|experiment','hammer':'build|builds|building|develop',
 'git commit horizontal':'commit|git commit','rocket':'launch|startup|space|deploy|deploys|deployment',
 'circle check big':'complete|completed|finish|confirmed|confirm|confirmation|success|approved|done',
 'list checks':'plan|planning|checklist|tasks','message circle':'chat|conversation|message|messages|communication',
 'mail':'email|e mail|send mail|mail|inbox','send':'send|sends|submit|submits|submission','search':'find|search|searches|look up',
 'scan line':'scan|scans|scanner|qr code|scan a code|scans a code|scan the code|scans the code','printer':'prints|printing|print|printer|kiosk',
 'factory':'production|manufacturing|industry|factory','map pin':'location|place|address|destination',
 'building 2':'city|company|organization|office|companies|buildings',
 'trophy':'win|winner|competition|hackathon|victory|champion','gamepad 2':'gaming|games|game',
 'film':'video|movie|cinema','alarm clock':'time|deadline|waiting|delay','zap':'energy|power|lightning|electric',
 'lock':'locked|encryption','camera':'camera|captures|photography','flag':'country|flag'
};
for(const [key,words] of Object.entries(subjects))if(icons[key])alias(key,words);
const commonBrands='google youtube linkedin github gitlab instagram facebook whatsapp telegram twitter netflix amazon amazonwebservices googlecloud googlemaps docker kubernetes mongodb postgresql redis javascript typescript python rust react nodedotjs openai chatgpt anthropic android spotify apple nvidia tesla samsung adobe figma uber slack discord vercel supabase flutter mysql firebase nextdotjs vuejs apachespark apachekafka snowflake grafana paypal stripe razorpay linux ollama huggingface cloudflare shopify githubactions'.split(' ');
const brandNames=new Map(Object.entries(brands).map(([k,v])=>[norm(v[0]),k]));
for(const k of commonBrands)if(brands[k] && k!=='apple')alias('@'+k,norm(brands[k][0])+'|'+k);
for(const [key,v] of Object.entries({postgresql:'postgres|post gre s q l|post gre sql',apachekafka:'kafka',apachespark:'spark',nodedotjs:'node js|nodejs',nextdotjs:'next js|nextjs',javascript:'java script',mongodb:'mongo|mongo db',github:'git hub',youtube:'you tube',googlecloud:'google cloud platform|google cloud',openai:'open ai|open a i',whatsapp:'whats app'}))if(brands[key])alias('@'+key,v);
const pictographs={penguin:'🐧',owl:'🦉',eagle:'🦅','golden eagle':'🦅',lion:'🦁',tiger:'🐅',elephant:'🐘',monkey:'🐒',horse:'🐎',cow:'🐄',bear:'🐻',panda:'🐼',dolphin:'🐬',whale:'🐋',snake:'🐍',butterfly:'🦋',bee:'🐝',rose:'🌹',sunflower:'🌻',banana:'🍌',mango:'🥭',watermelon:'🍉',train:'🚆',sunset:'🌇',volcano:'🌋',rainbow:'🌈',dinosaur:'🦕',astronaut:'🧑‍🚀',shark:'🦈',giraffe:'🦒',turtle:'🐢',frog:'🐸'};
for(const k of Object.keys(pictographs))alias('!'+k,k);
const ignore=new Set('a an the and of by it no on at in is all so as or this that about now just here let we i my you me your yes how do are like have from its into out over around can then some has up down to see use show put add make want need going take get next first second finally end move start last thank thanks topic words please much very today back run right left number more new something things good one only few draw presentation faster look talk point great really'.split(' '));
function select(phrase,explicit=false){
 if(!phrase)return;
 if(explicit && (brandNames.has(phrase)||Object.hasOwn(brands,phrase)))return '@'+(brandNames.get(phrase)||phrase);
 if(aliases.has(phrase))return aliases.get(phrase);
 if(!explicit && (ignore.has(phrase)||phrase.length<3))return;
 if(Object.hasOwn(icons,phrase))return phrase;
 if(phrase.endsWith('s') && !phrase.endsWith('ss')){
  const single=phrase.slice(0,-1);
  if(aliases.has(single))return aliases.get(single);
  if(Object.hasOwn(icons,single))return single;
 }
}
const cap=s=>s.replace(/^./,c=>c.toUpperCase()).replace(/\b(api|ai|aws|ui|pdf|qr|cpu|sql)\b/gi,s=>s.toUpperCase());
function match(s,explicit=false){
 const tokens=norm(s).split(' '),out=[];
 for(let i=0;i<tokens.length;){
  let found=false;
  for(let n=Math.min(4,tokens.length-i);n>0;n--){
    const phrase=tokens.slice(i,i+n).join(' '),key=select(phrase,explicit);
    if(phrase==='watch'&&!explicit&&tokens.length>1&&!/^(a|my|your|his|her|the|this|that|new|wrist|smart)$/.test(tokens[i-1]))continue;
    if(!key)continue;
    const label=key.startsWith('@')?brands[key.slice(1)][0]:cap(phrase);
    if(!out.some(x=>x.key===key))out.push({key,label,index:i});
    i+=n;found=true;break;
  }
  if(!found)i++;
 }
 return out;
}
const palette=['#207c72','#d55642','#356aba','#8856a6','#b7791c'];
function svg(key,i=0){
 const color=palette[i%palette.length];
 let content='';
 if(key.startsWith('@')){
   const item=brands[key.slice(1)];if(!item)return '';
   const c=/^(fff|000|fafafa|f[0-9a-f]f[0-9a-f]f)/i.test(item[1])?color:'#'+item[1];
   content='<path fill="'+c+'" d="'+item[2]+'"/>';
 }else if(key.startsWith('!')){
   content='<text x="12" y="19" font-size="18" text-anchor="middle" font-family="Segoe UI Emoji">'+pictographs[key.slice(1)]+'</text>';
 }else if(Object.hasOwn(icons,key))content='<g fill="none" stroke="'+color+'" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</g>';
 if(!content)return '';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 26 26">'+content+'</svg>');
}
function decorate(e){
 if(e.diagram)for(const [i,n] of e.diagram.nodes.entries()){
   if(n.icon)continue;
   const choices=match(n.label),hit=choices.find(x=>x.key.startsWith('@'))||choices.at(-1);
   n.icon=svg(hit?.key||['circle play','settings','circle check big','flag'][Math.min(i,3)],i);
 }
 if(e.chart)for(const [i,p] of e.chart.points.entries()){
   const hit=match(p.label)[0];if(hit && !p.icon)p.icon=svg(hit.key,i);
 }
}
function infer(s){
 const named=s.match(/\bcompany (?:called|named) (.+)$/);
 if(named)s='company '+named[1];
 s=s.replace(/^(?:now |and )?(?:here is |here's |show me |show |put up )?(?:the |a )?([\w -]+) logo$/,'logo of $1');
 const explicit=/\b(?:logo|brand|company|icon|flag)\b/.test(s);
 const text=s.replace(/(?:let's |lets )?(?:put up|show me|draw me|give me|draw|here is|here's|show|create|display|picture|sketch|imagine|talk about|talking about) (?:an? |the )?/g,'').replace(/\b(?:a logo|logo|an icon|icon|company|image|photo|picture|diagram|called|looks like)\b/g,' ').replace(/\bclouds? form\b/g,'clouds');
 const hits=match(text,explicit);
 if(!hits.length)return;
 const brand=hits.find(x=>x.key.startsWith('@'));
 const moving=/\b(?:goes|sends?|sends? (?:it )?to|travels?|received?|moves?|feeds?|send|buys?|processes|delivers?|brings?|connects?|passes?|flows?|takes?|visits?|uploads?|drives?|go to|walks?|rides?|orders?|makes?|turns? into|converted|converts?|transfers?|causes?|opens?|calls?|leads? to|before|after|becomes?|pays?|through|into|using|followed by|results? in|via|leaves|takes|moves|enters|stores|prints?)\b/.test(s);
 const comparison=/\b(compare|versus|vs|between|compared to|side by side)\b/.test(s);
 const grouping=/\b(?:includes?|consists? of|contains?|parts|components|types of|made of|has|are|have|uses?|stack|and|with)\b/.test(s);
 if(hits.length>=2 && (moving||comparison||grouping||s.includes(',')||/\bfrom\b.+\bto\b/.test(s))){
   const items=hits.slice(0,6);
   if(items.length>2 && /pays? by phone/.test(s) && items.at(-1)?.key==='smartphone'){
      items.pop();
      if(items.at(-1)?.key==='credit card')items.at(-1).label='Pay by phone';
   }
   if(comparison)return {pair:items.slice(0,2)};
   if(brand && !comparison && !moving && !s.includes('stack') && !s.includes(' and '))return {single:brand};
   return {labels:items.map(x=>x.label),keys:items.map(x=>x.key),layout:/\b(loop|cycle|repeats)\b/.test(s)?'cycle':moving||/\bfrom\b.+\bto\b/.test(s)?'flow':items.length>2?'hub':'flow'};
 }
 return {single:brand||hits.find(x=>x.key.startsWith('!'))||hits.at(-1)};
}
const tile=hit=>({kind:'logo',caption:hit.label,url:svg(hit.key),symbol:hit.key});
root.OrazoVisuals={match,svg,decorate,infer,tile,cap};
})(globalThis);
