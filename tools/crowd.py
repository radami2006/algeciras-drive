"""Build an anonymous crowd from fragments of the game's street voices."""
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

folder = Path(__file__).resolve().parents[1] / 'public' / 'voces'
rng = np.random.default_rng(550)
voices = [sf.read(p) for p in sorted(folder.glob('calle-*.mp3'))]
rate = 24000
mix = np.zeros(19 * rate)
for _ in range(18):
    i = rng.integers(0, 4000)
    while i < len(mix):
        a, sr = voices[rng.integers(len(voices))]
        size = int(sr * rng.uniform(.085, .19))
        pos = rng.integers(0, len(a) - size)
        grain = a[pos:pos + size]
        if rng.random() < .65:
            grain = grain[::-1]
        chunk = np.interp(np.arange(0, size, sr / rate * rng.uniform(.77, 1.21)), np.arange(size), grain)
        mix[(i + np.arange(len(chunk))) % len(mix)] += chunk * np.hanning(len(chunk))
        i += rng.integers(1800, 4900)
mix = sosfilt(butter(3, [165, 1650], fs=rate, btype='bandpass', output='sos'), mix)
mix[:400] *= np.linspace(0, 1, 400)
mix[-400:] *= np.linspace(1, 0, 400)
sf.write(folder / 'ambiente-murmullo.mp3', mix * .8 / max(abs(mix)), rate, compression_level=.65)
