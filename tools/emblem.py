#!/usr/bin/env python3
"""The IHCC emblem (14 Dec 2026, round 3): a gold hand holding a red ball in a dark green ring with a gold edge.
It is the same picture as favicon.svg and the app icons. This tool puts it in every page where the old round crest
(a green ball with seams and an "IHCC" bar) was: the site bar, the big emblem of the hero and the footer.
The documents (Constitution, Rule Book, Playing Regulations) take their site bar and footer from faq.html in
tools/build.py, so they follow by themselves. Safe to run again and again:   python3 tools/emblem.py
The picture is drawn with fixed colours, so it looks the same in Light, Dark and High contrast; it is decoration only
(aria-hidden), and the "IHCC home" link keeps its name from its words."""
import re, glob, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# the drawing of favicon.svg, without its own <svg> wrapper
BODY = ('<circle cx="64" cy="64" r="61" fill="#123826" stroke="#d4a537" stroke-width="4"/>'
        '<g fill="#e8c97a"><rect x="27" y="50" width="12" height="40" rx="6" transform="rotate(-18 33 90)"/>'
        '<rect x="40" y="28" width="12" height="62" rx="6"/><rect x="55" y="22" width="12" height="68" rx="6"/>'
        '<rect x="70" y="26" width="12" height="64" rx="6"/><rect x="85" y="34" width="12" height="56" rx="6" transform="rotate(10 91 90)"/>'
        '<rect x="32" y="76" width="64" height="32" rx="16"/></g>'
        '<circle cx="64" cy="70" r="20" fill="#c62828" stroke="#fff" stroke-width="2.5"/>'
        '<path d="M51 58c6 6 6 16 0 24M77 58c-6 6-6 16 0 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>')
def svg(cls=None):
    c = ' class="%s"' % cls if cls else ''
    return '<svg%s viewBox="0 0 128 128" aria-hidden="true" focusable="false">%s</svg>' % (c, BODY)
OLD = 'M43 30c9 11 9 31 0 44'  # a line that only the old crest has
def run():
    n = 0
    for f in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
        s = open(f, encoding='utf-8').read()
        def rep(m):
            whole = m.group(0)
            if OLD not in whole: return whole
            return svg('ball emblem') if 'class="ball"' in whole else svg('emblem')
        new = re.sub(r'<svg\b[^>]*>.*?</svg>', rep, s, flags=re.S)
        if new != s: open(f, 'w', encoding='utf-8').write(new); n += 1
    print('emblem: %d page(s) updated' % n)
if __name__ == '__main__': run()
