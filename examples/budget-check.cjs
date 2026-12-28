const {deepStrictEqual} = require('node:assert')
require('../windows/board.js')
const cases = [
  ['In January we spent forty dollars, in February fifty five dollars and in March seventy dollars', [40,55,70]],
  ['January 100 dollars, February 200 dollars, March 150 dollars', [100,200,150]],
  ['January 10.50 dollars, February 22.75 dollars, March 31.25 dollars', [10.50,22.75,31.25]],
  ['January 0 dollars, February 10 dollars, March 0 dollars', [0,10,0]],
  ['January minus twenty dollars, February fifty dollars, March thirty dollars', [-20,50,30]]
]
const rows = []
function check(board, phrase, expected) {
  board.parse(phrase)
  const data=board.current.chart
  const actual=data.points.map(p=>p.value)
  let match=true
  try {
    deepStrictEqual(data.points.map(p=>p.label), ['January','February','March'])
    deepStrictEqual(actual, expected)
    deepStrictEqual(data.unit, 'dollars')
  } catch {match=false}
  rows.push({phrase, expected:expected.join(', '), actual:actual.join(', '), match})
}
for (const [phrase,expected] of cases) check(new OrazoBoard.Board(),phrase,expected)
const board=new OrazoBoard.Board()
board.parse(cases[0][0])
check(board,'Actually correct March from seventy to eighty',[40,55,80])
console.table(rows)
console.log(rows.filter(r=>r.match).length+' of '+rows.length+' exact series matches')
