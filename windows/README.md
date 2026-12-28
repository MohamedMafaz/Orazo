# Orazo on Windows x64

Open **build\windows\Orazo.exe** from the project folder. Keep the DLLs, ui directory and English voice model beside it. Windows 10/11 x64, .NET Framework 4.8 and the Microsoft Edge WebView2 Runtime are needed. The prebuilt app works without Rust, Python, a Mac or an API key.

## Offline speech

Orazo initially prefers the built-in microphone array when available. Select another microphone or **Default mic** to follow Windows. Orazo remembers the selection on this PC. If there is no input signal, check mute or stop listening and change the microphone beside **Win + H**.

The Start-Orazo.cmd launcher opens this Windows build. **Speech · Small** uses Whisper Small English on the CPU. Select **Speech · Base** for faster recognition on slower machines. Vosk shows an immediate draft. After a pause, Whisper checks the audio and Orazo uses the corrected sentence to draw. The first phrase may take longer during model startup. For continuous speech longer than 29 seconds without a boundary, the app keeps the full Vosk draft. Stop sends the last partial audio buffer for processing.

Select **Speech** to switch to Vosk alone for lower latency, turn off technical corrections, or teach the app names by entering one replacement per line, such as "world skills = WorldSkills". Select **Done** to save. The separate Win + H option uses Microsoft's online voice typing.

## Animated cards

Icons and logos use a shuffled set of 50 designs, combining 10 layouts with five visual treatments. A separate set of 50 text cards handles unmatched phrases. Try "I bought a smart watch" and "Compare a car and a bike".

## Offline photos

Talk about a familiar subject in English. For example, say "Zebras live in grasslands" or "We saw a giraffe near the river." By default, Orazo waits for confirmation after a pause. To see provisional matches, enable **Preview photos before the transcript is confirmed** under Speech. Repeating the same topic keeps the selected shot. Use "Next photo" to switch shots. Automatic matching uses object names, common synonyms and selected caption terms. For more specific descriptions, ask for the photo explicitly or search the library.

### Animated scenes

Say a subject and its setting in one sentence. Try “Dogs run on the beach”, “Airplanes fly over mountains”, or “A laptop on a desk”. Orazo layers up to two snapshots over a matching background and animates the connecting phrase. A single subject brings up a photo. “Next photo” changes the snapshots while keeping the scene. The popup and drawing effects respect the Windows reduced motion setting.

To extend the offline vocabulary, use **Add images** with named JPEG, PNG or WebP files for this session. For example, add tiger.jpg and rain-forest.jpg, then say “Tigers live in the rain forest”. You can also combine your own picture with an installed setting. Use English filenames of one to three words, with spaces, underscores or hyphens. Automatic matching uses the words in the transcript and photo captions. It can miss a rare subject or select an approximate image.

Click **Photos** to browse or search the installed COCO 2017 validation set. Click a thumbnail to put it on the board. Say "Show me a photo of a zebra", "Next photo", "Also show a red bus" or "Show a dog on a beach". Use a short subject for best results. Your own named images take priority. Local photo requests use object labels, size and English captions. Unmatched requests can still use the existing drawings and optional web or generation settings. The collection covers common objects and scenes, and has gaps for rare species, brands, and specific landmarks.

Orazo reads the JPEGs and search index under build\windows\ui\photos. Hover over a result for the caption, COCO ID, source and license. The photos have individual licenses, including noncommercial ones. Check the original photo and credit requirements before publishing. The original COCO page is https://cocodataset.org/#download.

For a fresh installation, build Windows and download val2017.zip and annotations_trainval2017.zip from the COCO page or https://huggingface.co/datasets/pcuenq/coco-2017-mirror/tree/main. Run the following from the orazo directory. The importer uses Node.js and Windows tar, checks both SHA-256 digests, and leaves your original downloads in place. Existing installations survive a UI rebuild.

~~~powershell
node .\windows\import-photos.cjs "$env:USERPROFILE\Downloads"
node .\windows\photo-tests.cjs
~~~

### Local albums and text designs

This installation includes optional photo groups in build/windows/ui/local. The files stay on this machine. Say “Mafaz”, “WorldSkills Asia”, “WorldSkills Shanghai”, “UCE DGL”, or “Mafaz studies at University College of Engineering Dindigul”. Open Photos to browse the local groups. Local album files are separate from the source code and survive UI builds.

If no photo, diagram, chart or illustration matches, Orazo shows the transcript on an animated type card. It shuffles through 50 designs using ten arrangements and five type styles. Undo restores the original layout. Filler words and board commands retain their existing behavior.

## First presentation

1. Click **Sample talk** to play the repository's WAV through the local speech recognizer, or click **Start mic** and allow microphone access. After first permission, stop and select another input if needed. **Open audio** accepts audio formats WebView2 can decode.
2. Say “In January we had forty users, in February fifty five and in March seventy.” Pause briefly for the board to update.
3. Say “Actually correct March from seventy to eighty.” Then “In April we hit ninety five.” Try “Make it a line chart.”
4. Say “First we record, then we transcribe, then we draw.” Try “It runs in a loop.” Other examples include “The API talks to Postgres and Kafka, and Kafka feeds Spark” and “Clear the board.”
5. Click a transcript to edit it. Undo the unwanted visual before resubmitting as needed. You can also type into the bottom field and press Enter. Use **Add images** to load named JPG, PNG or WebP files for a session. For example, add owl.jpg and say “Show the owl.” Say “Also show the eagle” to add eagle.jpg alongside it.

Move the window to your presentation monitor, then select **Present**. Esc returns to the controls. Outside the text field, M toggles listening, F toggles presentation, B blanks the board and G toggles the image gallery. Stop the mic or close Orazo when finished. If the microphone is blocked, check Windows Settings > Privacy & security > Microphone and desktop app access. If no audio device is available, typed input still works.

## How this version works

The Windows executable loads the app/dist canvas, preview layout helpers, SVG renderer and text fitting in WebView2. It captures 16 kHz mono samples in an AudioWorklet and streams them into Vosk on a background thread. Speech recognition runs on the CPU. The offline board uses English rules for charts, corrections, flows, simple architecture diagrams, lists and layout changes. Offline drawings includes 1,668 Lucide symbols and 3,479 Simple Icons brand marks. Try “We wrote the backend in Python”, “A customer scans a code and pays by phone”, or “Compare a car and a bike”. Unmatched phrases become animated text cards. Start with “Note” or “Title” for an explicit text card. Recognition can miss names and technical words. This installation also includes offline photos. See Lucide-LICENSE.txt and Brands-LICENSE.md for licenses. Individual brand marks are subject to their respective trademark rights.

Offline is the default. It sends no audio or transcript to external services. **Web images** sends requested picture subjects to English Wikipedia and logo identifiers to Iconify. Availability and usage rights vary by image. For other optional features, set the following in a local .env beside the executable or at the repository root, then restart and select the provider. Never commit or share this file.

- OLLAMA_MODEL selects an already installed model on the local Ollama server at 127.0.0.1 port 11434.
- OPENAI_API_KEY or OPENROUTER_API_KEY enables the matching cloud provider. CANVAS_MODEL overrides the default model name. Selecting a cloud provider sends the current transcript segment and board text, excluding image URLs. Provider charges may apply. If a call fails the local rules take over.
- BASETEN_URL and BASETEN_API_KEY enable a separate Baseten checkbox. It sends missing photo subjects to your configured Baseten deployment, which must return a base64 image in the result field.

## Build and check

Run from the orazo directory in PowerShell.

```powershell
.\windows\build.ps1
node .\windows\tests.cjs
node .\windows\speech-tests.cjs
$process = Start-Process .\build\windows\Orazo.exe -ArgumentList '--test' -Wait -PassThru -WindowStyle Hidden
$process.ExitCode
Get-Content .\build\windows\window-test.txt
```

The build uses the Windows .NET Framework C# compiler, WebView2 SDK assemblies from Visual Studio or NuGet, Vosk 0.3.45 for Windows x64 from PyPI and vosk-model-small-en-us-0.15 from Alpha Cephei. The build uses sherpa-onnx 2.0.4 for Whisper and can reuse the verified base.en-encoder.int8.onnx, base.en-decoder.int8.onnx and base.en-tokens.txt files from Downloads. To include Small, keep small.en-encoder.int8.onnx and small.en-decoder.int8.onnx in Downloads alongside the Base files. The build verifies both models and can reuse the Base token list. Keep both sherpa-onnx-whisper-base.en and sherpa-onnx-whisper-small.en beside Orazo.exe. Without these files the app starts with Vosk and offers a Whisper download under Speech. No Python installation is needed. Node is only required for the JavaScript tests.

The desktop test sends 20 seconds of the original recording through the audio worklet, recognizer, board and SVG renderer. It checks the monthly data, March correction, April addition, diagram icons, theme switch, removal, undo, Python logo rendering, filler handling an illustrated payment flow and both sets of 50 animated designs. A successful run writes test:passed and exits with code 0. This test does not access a microphone or any online provider.

The Rust/Tauri path remains separate. It includes Windows CPU, image protocol, startup and optional photo index changes. It still needs a Rust/MSVC toolchain, CMake, LLVM and Whisper/Silero model files. The Windows executable above uses the C# host, Vosk and Whisper.

## Sources

- https://huggingface.co/csukuangfj/sherpa-onnx-whisper-base.en/tree/main
- https://huggingface.co/csukuangfj/sherpa-onnx-whisper-small.en/tree/main
- https://github.com/k2-fsa/sherpa-onnx

- https://pypi.org/project/vosk/0.3.45/
- https://alphacephei.com/vosk/models
- https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.2903.40
