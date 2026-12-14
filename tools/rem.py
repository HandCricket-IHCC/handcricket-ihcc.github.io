#!/usr/bin/env python3
"""Text size in rem (14 Dec 2026). The footer "Text size" switch (Normal, Large, Extra large) makes the root size of the
page bigger (tokens.css). That only reaches text whose size is in rem or em, so every font-size, font and line-height
written in px in a style file is turned into rem here (16px = 1rem). Safe to run again and again.
Run after changing a style file:   python3 tools/rem.py      Check only (used by tools/check.py):   python3 tools/rem.py --check
"""
import re, sys, glob, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DECL = re.compile(r'((?<![-\w])(?:font-size|font|line-height)\s*:\s*)([^;{}]*)')
PX = re.compile(r'(?<![\w.])(\d+(?:\.\d+)?)px\b')
def rem(m):
    n = float(m.group(1)) / 16
    t = ('%.4f' % n).rstrip('0').rstrip('.')
    return (t[1:] if t.startswith('0.') else t) + 'rem'
def fix(css):
    return DECL.sub(lambda m: m.group(1) + PX.sub(rem, m.group(2)), css)
def main():
    check = '--check' in sys.argv; bad = []
    for f in sorted(glob.glob(os.path.join(ROOT, '*.css'))):
        s = open(f, encoding='utf-8').read(); n = fix(s)
        if n != s:
            if check: bad.append(os.path.basename(f))
            else: open(f, 'w', encoding='utf-8').write(n)
    if bad: print('text sizes in px (run: python3 tools/rem.py): ' + ', '.join(bad)); sys.exit(1)
    print('rem: all text sizes are in rem')
main()
