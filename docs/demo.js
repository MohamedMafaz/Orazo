const $=id=>document.getElementById(id)
const steps=['January forty users, February fifty five, March seventy','Actually correct March from seventy to eighty','and in April we hit ninety five','make it a line chart']
const actions=['Correct March →','Add April →','Switch to line →','Replay example ↺']
let index=0
function render(i) {
 index=i
 const board=new OrazoBoard.Board()
 steps.slice(0,i+1).forEach(phrase=>board.parse(phrase))
 const chart=board.current.chart, points=chart.points
 const coords=points.map(({value},k)=>[(k+.5)*480/points.length,194-value*1.7])
 let svg='<path d="M3 194H477" stroke="#aaa99f"/>'
 if(chart.kind==='line')svg+='<polyline fill="none" stroke="#09675b" stroke-width="6" points="'+coords.join(' ')+'"/>'
 coords.forEach(([x,y],k)=>{
 const color=(i===1&&k===2||i===2&&k===3)?'#ff952d':'#14bc99'
 svg+=chart.kind==='line'?'<circle cx="'+x+'" cy="'+y+'" r="10" fill="'+color+'"/>':'<rect x="'+(x-34)+'" y="'+y+'" rx="8" width="68" height="'+(194-y)+'" fill="'+color+'"/>'
 svg+='<g fill="#080d36" text-anchor="middle"><text x="'+x+'" y="'+(y-11)+'" font-weight="bold" font-size="22">'+points[k].value+'</text><text x="'+x+'" y="221" font-size="18">'+points[k].label+'</text></g>'
 })
 $('graph').innerHTML=svg
 $('graph').setAttribute('aria-label',chart.kind+' chart. '+points.map(p=>p.label+' '+p.value).join(', '))
 $('step').textContent='TRANSCRIPT   /   0'+(i+1)+' OF 04'
 $('words').textContent=steps[i]
 $('next').textContent=actions[i]
}
$('next').onclick=()=>render((index+1)%steps.length)
$('reset').onclick=()=>render(0)
render(0)
