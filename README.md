![Orazo — Speak it. See it.](Orazo-Cover.png)

# Orazo for Windows

Turn spoken explanations into charts and diagrams, then edit them by voice. After setup, the English speech workflow can run offline.

![Scripted board demo](Orazo-Demo.gif)

[Download the 20-second walkthrough](Orazo-Walkthrough.mp4). It visualizes actual board outputs from scripted transcripts using a separate renderer. It is silent and does not measure microphone accuracy.

[Watch the 2 minute 15 second silent presentation](Orazo-Presentation.mp4)

## Run

On Windows x64 with .NET Framework 4.8 and WebView2, run ` .\windows\build.ps1 ` from PowerShell, then open `build\windows\Orazo.exe`. The build downloads dependencies. See [Windows notes](windows/README.md) for speech models and controls. This source export excludes personal audio, optional photos, speech models, local configuration, the Mac app and bundled test recordings. The optional audio replay test requires a separate fixture.

## Verify the board and speech controls

Run `node windows/tests.cjs` and `node windows/speech-tests.cjs`. The suites use simulated input. For a classroom exercise, ask students to predict how correcting March from 70 to 80 changes the slope between February and March, then switch the chart to a line to check their prediction.

[Devpost project](https://devpost.com/software/orazo)



## Try the interpreter

- [Spoken chart syntax and a four-command example](examples/Language.md)
- [Monthly spending lesson, test cases and known limitations](examples/Budget.md)
- [Transit meeting exercise](examples/transit.html) — download the repository and open this file locally. Replay the correction with the keyboard or mouse. The live region announces the updated fictional passenger counts. This AI-assisted example uses the existing parser with a new HTML view.
- [Education pitch deck](Orazo-Pitch.pdf)
