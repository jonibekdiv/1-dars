#!/usr/bin/env python3
"""Politsiya ovozlari: ElevenLabs yozuvlaridan uzluksiz aylanadigan bo'lak kesadi, o'q va ratsiya ovozini yig'adi.
python3 asbob/sirena.py <yozuvlar papkasi: h1 w1 y1 .mp3>  ->  assets/ovoz/p-*.mp3
Aylanma fayl boshida va oxirida .15 s takror bor: js loopStart/loopEnd bilan chalganda mp3 bo'shlig'i eshitilmaydi."""
import subprocess, sys, pathlib
import numpy as np
R = 32000; K = pathlib.Path(sys.argv[1]); C = pathlib.Path(__file__).resolve().parent.parent / 'assets/ovoz'
def oqi(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(K / f), '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def yoz(n, x, kb): x = x / np.abs(x).max() * .89; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', f'{kb}k', str(C / n)], input=x.astype(np.float32).tobytes(), check=True); print(n, round(len(x) / R, 3))
def tekis(x, s, kuch=1):  # balandligini tekislaydi
    n = int(s * R); w = np.hanning(n); e = np.sqrt(np.convolve(x * x, w / w.sum(), 'same')) + 1e-5; return x / e ** kuch
def fft(x, f): X = np.fft.rfft(x); return np.fft.irfft(X * f(np.fft.rfftfreq(len(x), 1 / R)), len(x))
def aylana(x, a, b, q, kf):  # a..b dan, b atrofida a ga eng o'xshash joyni topib, kf soniya qorishtiradi
    A, m = int(a * R), int(kf * R); s = x[A:A + m]; best = max(range(int((b - q) * R), int((b + q) * R), 4), key=lambda i: float(np.dot(s, x[i:i + m])) / (np.linalg.norm(x[i:i + m]) + 1e-9))
    y = x[A:best].copy(); t = np.linspace(0, np.pi / 2, m); y[:m] = s * np.sin(t) + x[best:best + m] * np.cos(t); return y
def ilova(y): p = int(.15 * R); return np.concatenate([y[-p:], y, y[:p]])
hp = lambda c: (lambda f: (f / c) ** 4 / (1 + (f / c) ** 4)); lp = lambda c: (lambda f: 1 / (1 + (f / c) ** 6))
if __name__ == '__main__':
    x = fft(oqi('w1.mp3'), hp(350)); yoz('p-uzun.mp3', ilova(aylana(tekis(x, .25, .7), 1.62, 5.96, .05, .03)), 64)
    x = fft(oqi('y1.mp3'), hp(480)); yoz('p-tez.mp3', ilova(aylana(tekis(x, .7), 4.02, 5.6, .16, .03)), 64)
    x = fft(oqi('h1.mp3'), hp(32)); yoz('p-vert.mp3', ilova(aylana(tekis(x, 1.2, .8), 2, 11, .25, .25)), 80)
    r = np.random.default_rng(7); n = int(1.3 * R); t = np.arange(n) / R; z = r.normal(size=n)  # to'pponcha: qarsillash, zarb, ko'cha aks-sadosi
    k = z * np.exp(-t * 95) * 1.5 + fft(z, lp(1500)) * np.exp(-t * 26) * 1.6 + np.sin(2 * np.pi * (62 * t + 5 * (1 - np.exp(-t * 28)))) * np.exp(-t * 20) * 1.1; k[:24] *= np.linspace(0, 1, 24); q = k.copy()
    for d, g, c in ((.071, .3, 2600), (.128, .22, 1900), (.214, .15, 1400), (.33, .09, 1000)): i = int(d * R); q[i:] += fft(k, lp(c))[:-i] * g
    q += fft(r.normal(size=n), lp(1100)) * np.exp(-t * 5.2) * .16 * (1 - np.exp(-t * 60)); q = np.tanh(q * 1.3) * np.minimum(1, (1.3 - t) * 8); yoz('p-oq.mp3', q, 64)
    n = int(.34 * R); t = np.arange(n) / R; s = fft(r.normal(size=n), lambda f: hp(500)(f) * lp(2900)(f)); s /= np.abs(s).max(); e = np.where(t < .028, 1, np.where(t < .23, .2, np.where(t < .3, .85, 0)))  # ratsiya: bosildi, shovqin, qo'yildi
    e = np.convolve(e, np.ones(60) / 60, 'same'); yoz('p-rats.mp3', np.tanh(s * e * 3) + np.sin(2 * np.pi * 1180 * t) * ((t > .03) & (t < .085)) * .35, 64)
