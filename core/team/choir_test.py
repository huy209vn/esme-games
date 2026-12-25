# Renders choir.js without a speaker and measures it. python3 team/choir_test.py [name ...]   WAVs and numbers go to /tmp/choir
import sys, os, json, base64, time
import numpy as np
from scipy.io import wavfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = '/tmp/choir'; SR = 48000; os.makedirs(OUT, exist_ok=True)
JS = r'''
window.render = async (scene, sec, fps, solo, sr) => {
  sr = sr || 48000; const ctx = new OfflineAudioContext(2, Math.floor(sec * sr), sr), log = { most: 0, singers: 0, frame: 0, shots: 0, trace: [] };
  const t00 = performance.now(), kit = Choir.build(ctx); log.build = performance.now() - t00;
  if (solo === 'choir') kit.battle.disconnect(); if (solo === 'battle') { kit.sung.disconnect(); }
  const f = new Function('t', 'dt', 'hear', 'kit', 'M', scene), M = {}; let i = 0, tt = 0;
  const go = () => { const t = i / fps, dt = 1 / fps, a = performance.now(); const s = f(t, dt, e => kit.hear(e), kit, M); if (s !== false) kit.frame(s || {}, dt); const d = performance.now() - a; tt += d; log.frame = Math.max(log.frame, d); log.singers = Math.max(log.singers, kit.singers); log.shots = Math.max(log.shots, kit.shots); if (i % fps === 0) log.trace.push([t, kit.count, kit.singers, kit.mode, kit.where]); i++; if (i / fps < sec - 0.02) ctx.suspend(i / fps).then(go); ctx.resume(); };
  ctx.suspend(0).then(go); const t0 = performance.now(), buf = await ctx.startRendering(); log.ms = performance.now() - t0; log.js = tt; log.most = kit.most; log.speed = sec * 1000 / log.ms;
  const L = buf.getChannelData(0), R = buf.getChannelData(1), a = new Float32Array(L.length * 2); for (let k = 0; k < L.length; k++) { a[k * 2] = L[k]; a[k * 2 + 1] = R[k]; }
  window.__a = new Uint8Array(a.buffer); return log;
};
window.take = (i, n) => { const b = window.__a.subarray(i, i + n); let s = ''; for (let k = 0; k < b.length; k += 32768) s += String.fromCharCode.apply(null, b.subarray(k, k + 32768)); return btoa(s); };
'''
def cpu():      # seconds of processor used by our own browser so far, so a busy machine does not spoil the number
    up, use = {}, {}
    for d in os.listdir('/proc'):
        if d.isdigit():
            try:
                f = open(f'/proc/{d}/stat').read().rsplit(')', 1)[1].split(); up[int(d)] = int(f[1]); use[int(d)] = (int(f[11]) + int(f[12])) / 100 if '--type=renderer' in open(f'/proc/{d}/cmdline').read() else 0
            except OSError: pass
    def ours(p):
        while p in up:
            if p == os.getpid(): return True
            p = up[p]
        return False
    return sum(u for p, u in use.items() if u and ours(p))
class Lab:
    def __enter__(s):
        s.p = sync_playwright().start(); s.b = s.p.chromium.launch(); s.g = s.b.new_page(); s.errors = []; s.g.on('pageerror', lambda e: s.errors.append(str(e))); s.g.on('console', lambda m: s.errors.append(m.text) if m.type == 'error' else None)
        s.g.add_script_tag(content=open(HERE + '/choir.js').read()); s.g.add_script_tag(content=JS); return s
    def __exit__(s, *a): s.b.close(); s.p.stop()
    def go(s, scene, sec, name=None, solo=None, fps=60, rate=SR):
        c0 = cpu(); log = s.g.evaluate('([a,b,c,d,e]) => render(a,b,c,d,e)', [scene, sec, fps, solo, rate]); log['cpu'] = cpu() - c0 - log['build'] / 1000; log['speed'] = sec / max(0.01, log['cpu']); n = int(sec * rate) * 8; raw = b''
        for i in range(0, n, 6000000): raw += base64.b64decode(s.g.evaluate('([a,b]) => take(a,b)', [i, 6000000]))
        a = np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
        if name: wavfile.write(f'{OUT}/{name}.wav', rate, (np.clip(a, -1, 1) * 32767).astype(np.int16))
        if s.errors: print('ERRORS', s.errors[:4]); s.errors.clear()
        return a, log
from scipy.signal import bilinear, lfilter, butter, sosfilt
def lufs(a):   # loudness the way broadcasters measure it, no gate
    f0, G, Q = 1681.97, 3.99984, 0.70717; K = np.tan(np.pi * f0 / SR); Vh = 10 ** (G / 20); Vb = Vh ** 0.49967; a0 = 1 + K / Q + K * K
    x = lfilter([(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], a, axis=0)
    f0, Q = 38.1355, 0.50033; K = np.tan(np.pi * f0 / SR); a0 = 1 + K / Q + K * K; x = lfilter([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x, axis=0)
    return -0.691 + 10 * np.log10(np.sum(np.mean(x ** 2, axis=0)) + 1e-12)
def db(x): return 20 * np.log10(np.sqrt(np.mean(np.square(x))) + 1e-9)
def band(a, lo, hi): return sosfilt(butter(4, [lo, hi], 'band', fs=SR, output='sos'), a, axis=0)
def report(name, a, log=None):
    m = a.mean(1); tot = db(m); print(f"{name:16s} lufs {lufs(a):6.1f} rms {db(a):6.1f} peak {20*np.log10(np.abs(a).max()+1e-9):6.1f} | rel dB <300 {db(band(m,20,300))-tot:5.1f}  300-3k {db(band(m,300,3000))-tot:5.1f}  2-5k {db(band(m,2000,5000))-tot:5.1f}  5k+ {db(band(m,5000,20000))-tot:5.1f}" + (f" | speed {log['speed']:.0f}x nodes {log['most']} singers {log['singers']} shots {log['shots']} js {log['js']:.0f}ms worst {log['frame']:.1f}ms build {log['build']:.0f}ms" if log else ''))
S = lambda **k: 'return ' + json.dumps({**dict(state='play', danger=0, open=0, terror=0, eyes=0, belly=0, her=1, theirs=0, left=1, zoom=1, camx=0), **k}) + ';'
GUNS = "const w=M.w||(M.w=()=>{for(let g=0;g<%d;g++)if(Math.random()<dt*8)hear({type:'gun',x:Math.cos(g)*168,y:Math.sin(g)*168,size:[0,1,0,2,0,1,0,0,1,3,2,0,1,0,3][g]})});w();"
