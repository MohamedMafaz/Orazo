require('../windows/board.js')
const board = new OrazoBoard.Board()
for (const phrase of [
  'January forty users, February fifty five, March seventy',
  'Actually correct March from seventy to eighty',
  'and in April we hit ninety five',
  'make it a line chart'
]) {
  board.parse(phrase)
  const {id,chart} = board.current
  console.log(phrase, '=>', id, chart.kind, chart.points)
}
