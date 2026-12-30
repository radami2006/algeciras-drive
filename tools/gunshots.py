"""Makes public/armas from the field recordings of The Free Firearm Sound Library
(Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney, CC0):
https://opengameart.org/content/the-free-firearm-sound-library

    python tools/gunshots.py "path/to/Prepared SFX Library"

Needs numpy, scipy, soundfile and ffmpeg (or imageio-ffmpeg). A raw shot is a
snap of a few milliseconds: each weapon mixes the microphone by the gun with
the one down the range, adds the low end of a full-power rifle and brings up
the body and the tail, as the ear hears them next to the shooter.
"""
import glob, os, shutil, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt, sosfiltfilt

RATE = 44100
# near take, far take, pitch, share of the far microphone, low end, seconds, seconds from afar
GUNS = {
  'pistol':   ('X_39P', 'X_31P', .97, .42, .55, 1.1, 1.8),   # Walther PPQ, 9 mm
  'smg':      ('G_31P', 'G_20P', 1.0, .38, .40, .8, 1.6),    # Carl Gustav M45, 9 mm
  'rifle':    ('C_28P', 'C_31P', 1.0, .45, .75, 1.2, 2.0),   # AK-47, 7.62x39
  'carbine':  ('D_32P', 'D_24P', 1.0, .55, .50, 1.1, 2.0),   # AR-15, 5.56x45
  'lmg':      ('M_21P', 'M_26P', 1.0, .50, .85, 1.2, 2.0),   # Mosin Nagant, 7.62x54R
  'revolver': ('V_27P', 'A_34P', .88, .55, .95, 1.6, 2.1),   # S&W 642 and Colt 1911
  'shotgun':  ('O_21P', 'O_17P', .97, .50, 1.0, 1.7, 2.2),   # Benelli Nova, 12 gauge
  'sawnoff':  ('N_30P', 'N_26P', .86, .60, 1.25, 1.9, 2.2),  # Mossberg 190, 12 gauge
  'sniper':   ('W_29P', 'W_24P', .96, .62, 1.1, 2.5, 2.6),   # Tikka T3, .30-06
}
LOW = 'B_24P'  # Springfield 1917, .30-06

def shots(root, name):
    """Every shot of a take, from just before it starts to the next one."""
    a, r = sf.read(glob.glob(os.path.join(glob.escape(root), '*', name + '.wav'))[0], always_2d=True)
    m, hop = np.abs(a).max(1), r // 200
    e = m[:len(m) // hop * hop].reshape(-1, hop).max(1)
    at, last = [], -999
    for i in range(1, len(e)):
        if e[i] > .35 and i - last > 200: at.append(i); last = i  # one a second: echoes and repeats stay inside
    out = []
    for i, w in enumerate(at):
        s = max(0, (w - 2) * hop); s += int(np.argmax(m[s:s + 6 * hop] > .06)) - int(.0015 * r)
        end = (at[i + 1] - 4) * hop if i + 1 < len(at) else len(a)
        out.append(resample_poly(a[max(0, s):end], 147, 320) if r == 96000 else a[max(0, s):end])
    return out

def pitched(a, k):
    n = np.arange(0, len(a) - 1, k)
    return np.stack([np.interp(n, np.arange(len(a)), a[:, c]) for c in range(2)], 1)
def fit(a, n): return np.pad(a[:n], ((0, max(0, n - len(a))), (0, 0)))
def band(a, kind, hz, order=2): return sosfilt(butter(order, hz, kind, fs=RATE, output='sos'), a, axis=0)
def unit(a): return a / np.abs(a).max()

def returns(a):
    """Where the bank answers: the first sample of the far take over half its echo."""
    e = np.abs(a[int(.06 * RATE):int(.26 * RATE)]).max(1)
    return int(.06 * RATE) + int(np.argmax(e > .4 * e.max()))
def shifted(a, start, to):
    out = np.zeros_like(a); n = len(a) - max(start, to)
    out[to:to + n] = a[start:start + n]
    return out

def master(a, body, drive, seconds):
    """Leads the level down an even slope. The takes drop 40 dB at once and come
    back with the echo of the bank, a tenth of a second later: brought up as it
    is, that would be heard as a second shot. `body` is where the slope starts."""
    a = unit(a)
    env = np.sqrt(sosfiltfilt(butter(1, 90, fs=RATE, output='sos'), (a ** 2).mean(1)).clip(1e-10))
    t = np.arange(len(a)) / RATE
    top = env[:int(.03 * RATE)].max()
    # dB under the crack: a quick fall to the body, then the long tail.
    want = top * 10 ** (np.interp(t / seconds, [0, .012, .05, .12, .28, .55, 1], [0, -2, body, body - 6, body - 14, body - 25, body - 44]) / 20)
    gain = np.clip(.9 * np.log(want / env), -4, 4.4)
    gain = np.exp(sosfiltfilt(butter(1, 70, fs=RATE, output='sos'), gain))
    a = unit(a * gain[:, None])
    a = band(np.tanh(a * drive), 'highpass', 32)
    a *= np.clip((seconds - t) / (.3 * seconds), 0, 1)[:, None]
    return unit(a) * .95

def main():
    root, here = sys.argv[1], os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, '..', 'public', 'armas'); os.makedirs(out, exist_ok=True)
    exe = shutil.which('ffmpeg')
    if not exe: import imageio_ffmpeg; exe = imageio_ffmpeg.get_ffmpeg_exe()
    low = pitched(shots(root, LOW)[0], .72)
    for gun, (near, far, k, share, deep, secs, long) in GUNS.items():
        N, F = shots(root, near), shots(root, far)
        n = int(secs * RATE); takes = {}
        for i in (0, 1):
            a = unit(fit(pitched(N[i % len(N)], k), n))
            b = unit(fit(pitched(F[i % len(F)], k), n))
            # The boom off the bank, moved up to right behind the crack: the body.
            boom = shifted(b, returns(b), int(.006 * RATE))
            sub = unit(fit(band(low, 'lowpass', 170), n))
            t = np.arange(n)[:, None] / RATE
            takes[gun + '-' + 'ab'[i]] = master(a + share * (.5 * b + unit(boom)) + deep * sub * np.exp(-t * 7), -7, 2.6, secs)
        n = int(long * RATE)
        takes[gun + '-lejos'] = master(band(.6 * (f := unit(fit(pitched(F[-1], k * .97), n))) + unit(shifted(f, returns(f), int(.02 * RATE))), 'lowpass', 5200), -9, 1.6, long)
        for name, a in takes.items():
            with tempfile.NamedTemporaryFile(suffix='.wav') as f:
                sf.write(f.name, a, RATE, format='WAV')
                subprocess.run([exe, '-v', 'error', '-y', '-i', f.name, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '80k' if 'lejos' in name else '128k', os.path.join(out, name + '.mp3')], check=True)
        print(gun, len(N), len(F))

if __name__ == '__main__': main()
