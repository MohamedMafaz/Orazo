# Orazo's spoken chart language

Teachers can describe a series, correct one point and change the view without opening a spreadsheet. The Windows board implements a small stateful command language inside ordinary English. It is an interpreter, with no compilation step. Vosk and Whisper supply transcripts in the desktop workflow. The command interpreter itself uses pattern matching.

## Run the example

From the repository root with Node.js 20 or later, run `node examples/chart.cjs`. No packages, network or microphone are needed. Edit the strings in that file to try other data. For voice input use the [Windows instructions](../windows/README.md).

| Input | Effect |
| --- | --- |
| January forty users, February fifty five, March seventy | Create a bar chart with 40, 55 and 70 |
| Actually correct March from seventy to eighty | Replace March, keeping January and February |
| and in April we hit ninety five | Append April to the current series |
| make it a line chart | Change the view while preserving values |

## Syntax of this subset

    series      = month amount "users" ("," month amount)+
    correction  = "actually correct" month "from" amount "to" amount
    addition    = "and in" month "we hit" amount
    view        = "make it a" ("line" | "bar") "chart"

A month is an English month name. Amounts here are nonnegative numbers expressed in digits or English words. This describes the demonstrated subset, not every sentence the board accepts.

## Execution model

[Board.parse](../windows/board.js) normalizes number phrases, checks for commands that operate on the active item and extracts labeled points. Commands run in order. A correction requires context. In this example the chart keeps its identity even when the view changes. See [the regression tests](../windows/tests.cjs) for position-based edits and undo.

The conversational syntax trades strict error messages for ease of speaking. Ambiguous labels, negative numbers and recognition errors can yield an unintended edit. Inspect the result and undo a mistake. The [video](https://youtu.be/Rqbg4IbkUyw) visualizes the four board outputs with a separate renderer starting at 0:45.
