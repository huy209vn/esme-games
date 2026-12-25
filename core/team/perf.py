"""How long her picture takes per frame, on a canvas as big as a phone's (780 x 1688). python3 perf.py [slowdown]"""
import sys
from playwright.sync_api import sync_playwright
STATES = {'calm': {'belly': 0.3}, 'calm, hp low': {'belly': 0.3, 'hp': 0.2, 'hurt': 0.5}, 'arms open': {'open': 1, 'belly': 0.6}, 'half terror': {'open': 1, 'terror': 0.5, 'eyes': 1, 'belly': 0.8}, 'full terror': {'open': 1, 'terror': 1, 'eyes': 1, 'belly': 0.8}, 'asleep': {'sleep': 1}}
JS = """async o => { var k = document.createElement('canvas'), k2 = document.createElement('canvas'), i, s = state(o), a = [], b = [], full = [], z = 1.26; [k, k2].forEach(function (q) { q.width = 780; q.height = 1688; document.body.append(q); }); var c = k.getContext('2d'), d = k2.getContext('2d');
  function layer(g) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 780, 1688); g.translate(390, 844); g.scale(z, z); }
  for (i = 0; i < 200; i++) { s.t = i / 60; layer(c); layer(d); var t0 = performance.now(); Mother.back(c, s); Mother.front(d, s); var t1 = performance.now(); s.guns.forEach(function (G) { Mother.barrel(d, G, s); }); var t2 = performance.now(); if (i > 60) { a.push(t1 - t0); b.push(t2 - t1); } if (i % 2) await new Promise(requestAnimationFrame); }
  for (i = 0; i < 60; i++) { s.t = i / 60; t0 = performance.now(); layer(c); layer(d); Mother.back(c, s); Mother.front(d, s); s.guns.forEach(function (G) { Mother.barrel(d, G, s); }); c.getImageData(0, 0, 1, 1); d.getImageData(0, 0, 1, 1); full.push(performance.now() - t0); }
  k.remove(); k2.remove(); function mean(q) { q.sort(function (x, y) { return x - y; }); q = q.slice(0, Math.ceil(q.length * 0.9)); return q.reduce(function (x, y) { return x + y; }, 0) / q.length; } return [mean(a), mean(b), mean(full)]; }"""
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.on('pageerror', lambda m: print('ERROR', m)); g.goto('file:///home/claude/esme-games/core/team/art.html')
    if len(sys.argv) > 1: g.context.new_cdp_session(g).send('Emulation.setCPUThrottlingRate', {'rate': float(sys.argv[1])})
    print('%-14s %12s %12s %22s' % ('state', 'back+front', '15 barrels', 'all, pixels in software'))
    for n, o in STATES.items(): r = g.evaluate(JS, o); print('%-14s %9.2f ms %9.2f ms %19.1f ms' % (n, *r))
    b.close()
