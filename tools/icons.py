#!/usr/bin/env python3
"""Icons (14 Dec 2026, round 3). The icons come from Lucide (lucide.dev, ISC licence, see tools/lucide/LICENSE.txt);
only the ones the site uses are kept in tools/lucide/. This tool writes them into tokens.css (between the ICONS
markers) as CSS custom properties, one for each icon:  --ic-search: url("data:image/svg+xml,...")
Rules of use (checked by tools/check.py):
  - an icon always stands next to written words, never alone, so the words still say everything;
  - an icon is decoration: <span class="ic" data-ic="search" aria-hidden="true"></span>, so a screen reader says
    nothing more than before, and never "image" or "graphic";
  - no icon on the menu group buttons (Rules, More) or on the format tabs (T20, ODI, Test).
The icon takes the colour of its text (currentColor), so it follows Light, Dark and High contrast by itself.
Add an icon: copy its .svg from the lucide-static package into tools/lucide/, then run  python3 tools/icons.py"""
import os, re, glob, urllib.parse
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', 'lucide')
START, END = '/* ICONS START (tools/icons.py writes this part; do not edit by hand) */', '/* ICONS END */'
def svg_data(path):
    s = open(path, encoding='utf-8').read()
    s = re.sub(r'<!--.*?-->', '', s, flags=re.S)
    s = re.sub(r'\sclass="[^"]*"', '', s)
    s = re.sub(r'\s+', ' ', s).replace('> <', '><').strip()
    s = s.replace('stroke="currentColor"', 'stroke="#000"')  # a mask only needs the shape
    return 'url("data:image/svg+xml,%s")' % urllib.parse.quote(s, safe=' =:/,.-";()')\
        .replace('"', "'").replace('%22', "'")
def block():
    names = sorted(os.path.basename(p)[:-4] for p in glob.glob(os.path.join(SRC, '*.svg')))
    out = [START, ':root {']
    for n in names: out.append('  --ic-%s: %s;' % (n, svg_data(os.path.join(SRC, n + '.svg'))))
    out.append('}')
    out.append('.ic { display: inline-block; flex: none; width: 1.125em; height: 1.125em; margin-inline-end: .4em; vertical-align: -.18em; background: currentColor; -webkit-mask: var(--ic) center / contain no-repeat; mask: var(--ic) center / contain no-repeat; }')
    out.append('h1 .ic, h2 .ic, h3 .ic { width: .9em; height: .9em; vertical-align: -.08em; }')
    for n in names: out.append('.ic[data-ic="%s"] { --ic: var(--ic-%s); }' % (n, n))
    out.append('@media (forced-colors: active) { .ic { forced-color-adjust: none; background: CanvasText; } a .ic { background: LinkText; } button .ic { background: ButtonText; } }')
    out.append('@media print { .ic { display: none; } }')
    out.append(END)
    return '\n'.join(out), names
def run(check=False):
    p = os.path.join(ROOT, 'tokens.css'); s = open(p, encoding='utf-8').read()
    b, names = block()
    if START in s: new = s[:s.index(START)] + b + s[s.index(END) + len(END):]
    else: new = s.rstrip('\n') + '\n\n/* Icons (Lucide, ISC licence): see tools/icons.py */\n' + b + '\n'
    if check: return new == s, names
    if new != s: open(p, 'w', encoding='utf-8').write(new)
    print('icons: %d in tokens.css' % len(names)); return True, names
if __name__ == '__main__':
    import sys
    if '--check' in sys.argv:
        ok, _ = run(True); print('icons: up to date' if ok else 'icons: tokens.css is out of date (run: python3 tools/icons.py)'); sys.exit(0 if ok else 1)
    run()
