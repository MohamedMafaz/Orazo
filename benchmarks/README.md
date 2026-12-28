# Windows replay benchmark

December 28, 2026 · Intel Core i5-1155G7 · Windows x64 · 20 seconds of prerecorded English speech at 16 kHz mono.

## Method

From the extracted Orazo folder, run Orazo.exe with the argument `--test`. Read window-test.txt for the result. For timed transcription, run `Orazo.exe --transcribe ui\luna-edit-talk.wav result.txt` and repeat with `--transcribe-whisper`. Wait for process exit and measure elapsed time from process start. Repeat three times per mode.

## Results

Vosk alone took 2.790, 8.448 and 3.196 seconds. Vosk with Whisper Base took 7.845, 14.671 and 5.776 seconds. Medians were 3.196 and 7.845 seconds. These measurements include model startup and file transcription. Video capture ran concurrently during part of the test. [Raw timings](timing.csv).

The Windows integration test passed using the bundled sample. An instrumented recording used the same board and speech engine, capturing WebView2 frames and synchronizing the original input audio to the playback start. The [event log](events.txt) records 40/55/70, then 40/55/80 and finally 40/55/80/95. The opening sentence shows a growth illustration before any chart data.

All 19 board tests passed. The separate [budget test](../examples/Budget.md) documents a negative-number limitation. Check amounts, signs and labels. This single clean sample cannot establish live microphone latency or general recognition accuracy.
