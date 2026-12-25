"""Renders pictures of the Mother. python3 art.py name '{"terror":1}' ...  or python3 art.py set"""
import sys, json, base64
from playwright.sync_api import sync_playwright
P = dict(w=1240, h=1500, z=2, x=0, y=-110)     # close to a phone with 3 pixels per point
def main(jobs):
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page(); g.on('console', lambda m: print('console', m.text)); g.on('pageerror', lambda m: print('ERROR', m))
        g.goto('file:///home/claude/esme-games/core/team/art.html')
        for name, o in jobs:
            d = dict(P); d.update(o); u = g.evaluate('o=>scene(o)', d); open(f'/tmp/art/{name}.png', 'wb').write(base64.b64decode(u.split(',')[1])); print(name)
        b.close()
if __name__ == '__main__':
    a = sys.argv[1:]; main([(a[i], json.loads(a[i + 1])) for i in range(0, len(a), 2)])
