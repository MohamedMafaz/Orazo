# Teaching monthly spending with Orazo

A teacher can ask a class to compare three months of fictional spending, correct a mistaken amount and discuss the effect without stopping to redraw the chart. The Windows app uses Vosk and Whisper for local speech recognition. A deterministic interpreter handles amounts, month labels and edits, so users can inspect the data behind each change.

## Reproduce the exercise

From the repository root, run `node examples/budget-check.cjs` with Node.js 20 or later. No downloads beyond Node and this repository are needed for the test. Edit the transcript strings to try other series. The [Windows build](../windows/README.md) adds the microphone and visual interface.

Say “In January we spent forty dollars, in February fifty five dollars and in March seventy dollars.” Then say “Actually correct March from seventy to eighty.” Ask students to compare March against a fictional $75 budget. A $5 surplus becomes a $5 overrun. The class calculates the difference. Orazo shows the changing series.

## Evaluation and limits

Six synthetic test cases, created for this exercise on December 28, 2026, use fictional January through March totals. The reference is a hand-labeled table of months, amounts and units in the test file. All three labels, all three amounts and the dollar unit must match for a pass.

| Case | Reference in dollars | Board output | Result |
| --- | --- | --- | --- |
| Words | 40, 55, 70 | 40, 55, 70 | Pass |
| Integers | 100, 200, 150 | 100, 200, 150 | Pass |
| Cents | 10.50, 22.75, 31.25 | 10.50, 22.75, 31.25 | Pass |
| Zero | 0, 10, 0 | 0, 10, 0 | Pass |
| Negative | -20, 50, 30 | 20, 50, 30 | Fail |
| Correction | 40, 55, 80 | 40, 55, 80 | Pass |

Five of six series matched. The parser lost the sign of a negative amount. Treating a refund as spending could overstate expenses. Use only nonnegative expenses and check amounts, labels and units against original records. Never enter account details. The test feeds text directly into the board and measures neither microphone accuracy nor financial outcomes. This small educational example does not provide investment advice.

Mohamed Mafaz P R built Orazo. The demonstration uses the existing Windows board, Vosk, Whisper, sherpa-onnx and WebView2. Codex helped prepare the synthetic evaluation and documentation.
