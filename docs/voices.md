# Recorded voices

Every line the game speaks is recorded ahead of time with a free neural voice
([Kokoro-82M](https://github.com/thewh1teagle/kokoro-onnx), Apache 2.0) and shipped as small mp3 clips in
`public/voice/` (copied to `dist/voice/` by the build). Nothing runs in the cloud and no keys are needed.

## How a line finds its clip

`speak()` in `src/speech.ts` splits text into sentences. Each sentence is looked up by a hash of
the voice settings and the sentence text (`src/voice/clips.ts`), so any code that produces a
recorded sentence gets the clip automatically.

- **Whole sentence** recorded: story dialogue, question prompts, bank questions, hints and tutor lines.
- **Stitched**: sentences with numbers that change (add/subtract within 100 and 1000, explanations,
  number choices) play the number clips (0 to 1020) and the recorded words between them.
- **Answer choices** play the letter clip, then the choice.
- **Anything else** (for example a line with the player's name) uses the device voice for that sentence.
- If `voice/manifest.json` can't load (the single-file `game.html`), everything uses the device voice.

Settings has a "Recorded voices / Device voice" switch.

## Voices

Each character's `voice.clip` in `src/data/characters.ts` names an entry in `src/voice/voices.ts`
(Kokoro voice, speed, and an effect like `magic` echo or `deep` pitch). Changing an entry changes
its clip keys, so the next recording run re-records just those lines.

## Re-recording after text changes

Needs Python 3 and `ffmpeg` on your PATH (used to add voice effects and encode mp3).

```sh
npx vite-node scripts/voice-lines.ts        # writes voice/lines.json (every line the game can say)
python3 -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile   # once
# once: put kokoro-v1.0.onnx and voices-v1.0.bin from the kokoro-onnx GitHub release
#       "model-files-v1.0" in ~/.cache/kokoro/
.venv/bin/python scripts/record-voices.py   # records only new or changed lines, removes unused clips
```

`tests/voice.test.ts` fails if story lines are missing from `voice/lines.json`, if fewer than 99%
of question sentences have clips there, or if any line in `voice/lines.json` has no recorded clip in
`public/voice/manifest.json`. So after a text change, both scripts have to be re-run for tests to pass.

Clips load the first time they play. If one can't load (for example offline before it was fetched),
that sentence uses the device voice instead of going silent.
