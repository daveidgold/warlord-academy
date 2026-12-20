"""Record every game line with the free Kokoro-82M neural voice (Apache 2.0).

Reads voice/lines.json (from `npx vite-node scripts/voice-lines.ts`) and writes
public/voice/<key>.mp3 plus public/voice/manifest.json. Only new or changed lines are
recorded; clips no longer used are deleted.

Setup (once):
  python -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile
  download kokoro-v1.0.onnx and voices-v1.0.bin from
  https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 into ~/.cache/kokoro/
Needs ffmpeg on PATH.
Run:  .venv/bin/python scripts/record-voices.py [--limit N]
"""
import json, os, subprocess, sys, tempfile, time
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'voice')
MODEL = os.environ.get('KOKORO_DIR', os.path.expanduser('~/.cache/kokoro'))
SR = 24000

# ffmpeg filters for each voice effect (pitch via asetrate, tempo kept the same).
def pitch(f):
    return f'asetrate={int(SR * f)},aresample={SR},atempo={1 / f:.4f}'
FX = {
    None: None,
    'deep': pitch(0.88),
    'deeper': pitch(0.8),
    'small': pitch(1.15),
    'young': pitch(1.08),
    'magic': pitch(0.94) + ',aecho=0.8:0.6:50|110:0.22|0.12',
    'monster': pitch(0.75) + ',aecho=0.8:0.7:70|140:0.3|0.2',
    'stone': pitch(0.88) + ',aecho=0.8:0.75:90|180:0.3|0.2',
}

def trim(a, tail):
    idx = np.where(np.abs(a) > 0.01)[0]
    if not len(idx):
        return a
    pad = int(SR * 0.02)
    return a[max(0, idx[0] - pad): min(len(a), idx[-1] + int(SR * tail))]

def main():
    limit = int(sys.argv[sys.argv.index('--limit') + 1]) if '--limit' in sys.argv else None
    data = json.load(open(os.path.join(ROOT, 'voice', 'lines.json')))
    voices, lines = data['voices'], data['lines']
    os.makedirs(OUT, exist_ok=True)
    todo = [l for l in lines if not os.path.exists(os.path.join(OUT, l['key'] + '.mp3'))]
    if limit:
        todo = todo[:limit]
    print(f'{len(lines)} clips, {len(todo)} to record')
    k = Kokoro(os.path.join(MODEL, 'kokoro-v1.0.onnx'), os.path.join(MODEL, 'voices-v1.0.bin'))
    t0 = time.time()
    with tempfile.TemporaryDirectory() as tmp:
        for i, l in enumerate(todo):
            v = voices[l['voice']]
            lang = 'en-gb' if v['kokoro'].startswith('b') else 'en-us'
            audio, sr = k.create(l['say'], voice=v['kokoro'], speed=v['speed'], lang=lang)
            # Pieces that get stitched together need tight edges; whole sentences keep a short tail.
            audio = trim(np.asarray(audio, dtype=np.float32), 0.03 if l['kind'] != 'sentence' else 0.12)
            wav = os.path.join(tmp, 'a.wav')
            sf.write(wav, audio, sr)
            af = FX[v.get('fx')]
            cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', wav] + (['-af', af] if af else []) + \
                  ['-ac', '1', '-ar', str(SR), '-b:a', '32k', os.path.join(OUT, l['key'] + '.mp3')]
            subprocess.run(cmd, check=True)
            if i % 100 == 0:
                print(f'  {i}/{len(todo)}  {time.time() - t0:.0f}s', flush=True)
    keep = {l['key'] for l in lines}
    have = []
    for f in os.listdir(OUT):
        if f.endswith('.mp3'):
            if f[:-4] in keep:
                have.append(f[:-4])
            else:
                os.remove(os.path.join(OUT, f))
    json.dump(sorted(have), open(os.path.join(OUT, 'manifest.json'), 'w'), separators=(',', ':'))
    size = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f'public/voice: {len(have)} clips, {size / 1e6:.1f} MB')

if __name__ == '__main__':
    main()
