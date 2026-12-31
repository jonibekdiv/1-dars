#!/usr/bin/env python3
"""Yozilgan ovozlarni (ElevenLabs, eleven_v4) bo'laklarga kesadi: assets/ovoz/*.mp3 va olomon shovqini.
Ishlatish: python3 -I asbob/ovoz.py <manba papka>  (e.mp3 erkak, a.mp3 ayol, b.mp3 Qor bobo, g.mp3 qo'shiqchi)"""
import subprocess, sys, pathlib, numpy as np
M = pathlib.Path(sys.argv[1]); O = pathlib.Path(__file__).resolve().parent.parent / 'assets/ovoz'; O.mkdir(exist_ok=True); SR = 44100
K = {'e': [(0.1,1.9),(3.5,5.5),(6.5,7.9),(8.9,10.72),(11.5,12.6),(13.5,15.13),(15.94,17.2),(17.95,19.5),(20.22,21.4),(22.28,24.62),(25.31,27.5),(28.2,30.72),(31.2,32.78),(33.42,35.2)],
     'a': [(.1,2.15),(3.8,6.02),(7.1,8.72),(9.88,11.93),(12.92,14.28),(15.35,17.14),(18.17,19.65),(20.73,22.5),(23.48,24.92),(25.97,28.64),(29.54,32),(32.95,35.95),(36.91,38.45),(39.35,42.16)],
     'b': [(.15,3.32),(4.2,8.1),(9,12.4),(13.3,15.15),(15.91,18.3)], 'g': [(.15,3.5),(4.95,7.8),(8.72,11.52)]}
def oqi(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(f),'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).copy()
def yoz(x, f, br='56k'): subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-b:a',br,'-ar','32000','-map_metadata','-1',str(f)],input=x.astype(np.float32).tobytes(),check=True)
B = []
for k, L in K.items():
    w = oqi(M / f'{k}.mp3')
    for i, (a, b) in enumerate(L):
        x = w[int(a*SR):int(b*SR)].copy(); n = int(.03*SR); x[:n] *= np.linspace(0,1,n); x[-2*n:] *= np.linspace(1,0,2*n)
        x *= .12 / max(1e-4, np.sqrt(np.mean(x[np.abs(x) > .01]**2))); x = np.tanh(x*1.1)/1.1; yoz(x, O / f'{k}{i}.mp3')
        if k in 'ea': B.append(x)
# olomon: yigirmata gap ustma-ust, balandligi har xil, uzoqdan eshitilgandek; oxiri boshiga ulanadi
r = np.random.default_rng(7); N = 9*SR; Y = np.zeros(N)
for t in range(46):
    x = B[r.integers(len(B))]; q = r.uniform(.86,1.16); x = np.interp(np.arange(0,len(x)-1,q),np.arange(len(x)),x)
    F = np.fft.rfft(x, 2**17); f = np.fft.rfftfreq(2**17,1/SR); x = np.fft.irfft(F/(1+(f/r.uniform(700,1700))**2))[:len(x)+4000]
    np.add.at(Y, (r.integers(N)+np.arange(len(x))) % N, x*r.uniform(.3,1))
e = r.normal(size=int(.9*SR))*np.exp(-np.arange(int(.9*SR))/SR/.22); H = np.fft.rfft(e/np.sqrt((e**2).sum()), N); Y = .6*Y + .55*np.fft.irfft(np.fft.rfft(Y)*H, N)
Y *= .13/np.sqrt((Y**2).mean()); yoz(np.tanh(Y), O / 'olomon.mp3')
