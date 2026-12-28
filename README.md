![Orazo — Speak it. See it.](Orazo-Cover.png)

# Orazo for Windows

Turn spoken explanations into charts and diagrams, then edit them by voice. After setup, the English speech workflow can run offline.

[Windows Full (210 MiB)](https://github.com/MohamedMafaz/Orazo/releases/download/v1.0.0/Orazo-Windows-x64.zip) · [Windows Light (Vosk, 65 MiB)](https://github.com/MohamedMafaz/Orazo/releases/download/v1.0.0/Orazo-Light-x64.zip) · [Website](https://mohamedmafaz.github.io/Orazo/) · [Windows replay](docs/replay.mp4) · [Benchmarks](benchmarks/README.md)

Extract the entire ZIP, then open Orazo.exe. Choose Sample talk to replay the included 20-second recording. Select Start mic to use your own voice. Both unsigned builds include English Vosk. Full also includes Whisper Base. Optional web features need internet access.

[Judge presentation with recorded app footage](Orazo-Judges.mp4)

## Run

On Windows x64 with .NET Framework 4.8 and WebView2, run ` .\windows\build.ps1 ` from PowerShell, then open `build\windows\Orazo.exe`. The build downloads dependencies. See [Windows notes](windows/README.md) for speech models and controls. This source export excludes personal audio, optional photos, speech models, local configuration, the Mac app and additional test recordings. A 20-second English sample is included.

## Verify the board and speech controls

Run `node windows/tests.cjs` and `node windows/speech-tests.cjs`. The suites use simulated input. For a classroom exercise, ask students to predict how correcting March from 70 to 80 changes the slope between February and March, then switch the chart to a line to check their prediction.

[Devpost project](https://devpost.com/software/orazo)



## Try the interpreter

- [Spoken chart syntax and a four-command example](examples/Language.md)
- [Monthly spending lesson, test cases and known limitations](examples/Budget.md)
- [Transit meeting exercise](examples/transit.html) — download the repository and open this file locally. Replay the correction with the keyboard or mouse. The live region announces the updated fictional passenger counts. This AI-assisted example uses the existing parser with a new HTML view.
- [Education pitch deck](Orazo-Pitch.pdf)

