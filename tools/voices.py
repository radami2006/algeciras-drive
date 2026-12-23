"""Synthesise the story's lines with Piper: python tools/voices.py MODELS [--all]

MODELS holds es_ES-davefx-medium.onnx and es_ES-sharvard-medium.onnx (with their
.json) from https://huggingface.co/rhasspy/piper-voices. Needs piper-tts,
ffmpeg and node. Writes public/voces/<id>.mp3, src/story/voices.js (which file
belongs to which line) and docs/GUION.md (the script to record from).

A file that is already there stays as it is unless --all is given, so that a
real recording saved under the same name is never overwritten. When a line's
text changes, delete its file and run this again.
"""
import json, os, subprocess, sys, tempfile, wave
from concurrent.futures import ThreadPoolExecutor
from piper_tts import PiperVoice, SynthesisConfig

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'voces')
# model, speaker, pitch, length (above 1, slower)
CAST = {
    'Nerea': ('sharvard', 1, 1.0, 1.0), 'Encarna': ('sharvard', 1, .88, 1.12), 'Toñi': ('sharvard', 1, .94, .9), 'Bea': ('sharvard', 1, 1.07, .95),
    'Saúl': ('sharvard', 0, 1.06, 1.0), 'Curro': ('davefx', None, .86, 1.12), 'Chano': ('davefx', None, .95, 1.08), 'Grillo': ('davefx', None, 1.13, .84),
    'Quini': ('sharvard', 0, .92, .95), 'Comprador': ('davefx', None, 1.02, .95), 'Agente': ('sharvard', 0, .88, .92),
}


def seconds(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True, check=True)
    return round(float(r.stdout), 2)


def main(models, every):
    os.makedirs(OUT, exist_ok=True)
    lines = json.loads(subprocess.run(['node', os.path.join(ROOT, 'tools', 'lines.mjs')], capture_output=True, text=True, check=True).stdout)
    voices = {}
    with tempfile.TemporaryDirectory() as tmp:
        jobs = []
        for line in lines:
            path = os.path.join(OUT, line['id'] + '.mp3')
            if os.path.exists(path) and not every:
                continue
            model, speaker, pitch, length = CAST[line['who']]
            voice = voices.get(model) or voices.setdefault(model, PiperVoice.load(os.path.join(models, f'es_ES-{model}-medium.onnx')))
            # A couple of words on their own come out in a rush.
            length *= 1.18 if len(line['text']) < 26 else 1
            raw = os.path.join(tmp, line['id'] + '.wav')
            text = line['text'] if line['text'][-1] in '.?!…' else line['text'] + '.'
            with wave.open(raw, 'wb') as w:
                # The pitch is raised by playing faster, so the reading is slowed to match.
                voice.synthesize_wav(text, w, syn_config=SynthesisConfig(speaker_id=speaker, length_scale=length * pitch))
            trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03'
            tone = f'asetrate={round(22050 * pitch)},aresample=22050,highpass=f=70,{trim},areverse,{trim},areverse,loudnorm=I=-18:TP=-2:LRA=7,aresample=22050'
            jobs.append(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', tone, '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', path])
        with ThreadPoolExecutor() as pool:
            list(pool.map(lambda job: subprocess.run(job, check=True), jobs))
    for old in set(os.listdir(OUT)) - {line['id'] + '.mp3' for line in lines}:
        print('sin uso:', old)
    with open(os.path.join(ROOT, 'src', 'story', 'voices.js'), 'w') as f:
        f.write('// Written by tools/voices.py: line key -> file in public/voces.\nexport const voices = {\n')
        f.write(',\n'.join(f"  '{line['key']}': '{line['id']}'" for line in lines) + '\n};\n')
    with open(os.path.join(ROOT, 'docs', 'GUION.md'), 'w') as f:
        f.write('# Guion para grabar\n\nLo escribe `tools/voices.py`. Cada frase tiene su archivo en `public/voces/`. Para cambiar la voz sintética por una '
                'grabación, se guarda en MP3 (mono) con ese mismo nombre; el código no cambia. Solo voces de quien haya dado permiso: la web es pública.\n')
        for who in dict.fromkeys(line['who'] for line in lines):
            own = [line for line in lines if line['who'] == who]
            f.write(f'\n## {who} ({len(own)})\n\n| Archivo | Frase |\n|---|---|\n' + ''.join(f"| `{line['id']}.mp3` | {line['text']} |\n" for line in own))
    files = [os.path.join(OUT, line['id'] + '.mp3') for line in lines]
    print(len(lines), 'frases,', len(jobs), 'nuevas,', round(sum(map(seconds, files))), 's,', sum(map(os.path.getsize, files)) // 1024, 'KB')


main(sys.argv[1], '--all' in sys.argv)
