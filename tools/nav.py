#!/usr/bin/env python3
"""Writes the main menu (and the footer Explore list) into every page that has the SITEBAR / SITEFOOT markers.
The menu lives only here. Change MENU, then run:  python3 tools/nav.py
Items: (label, address, shortcut letter or None).  A tuple with a list is a group (a button that opens its links).
"""
import re, glob, os, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MENU = [
 ('Home', '/', 'H'),
 ('Boards', 'boards', 'B'),
 ('Series', 'series', None),
 ('WTC', 'wtc', None),
 ('News', 'news', 'N'),
 ('Elections', 'elections', 'V'),
 ('Core Committee', 'core', None),
 ('Rules', [('Constitution', 'constitution', None), ('Rule Book', 'rulebook', None), ('Playing Regulations', 'playing-regulations', None)]),
 ('More', [('FAQ', 'faq', 'Q'), ('Privacy', 'privacy', 'P')]),
]
FOOT_EXTRA = [('Keyboard shortcuts', 'keyboard-shortcuts', 'K'), ('Accessibility', 'accessibility', None), ('Help and contact', 'contact', None)]
APP = '<li><a href="https://play.google.com/store/apps/details?id=com.csrwithmk.mktournamenthub" rel="noopener">Get the MK Tournament Hub app</a></li>'
def link(label, href, sk, page, prefix):
    a = ' href="%s%s"' % (prefix if href != '/' else '', href) if href != '/' else ' href="/"'
    if href.rstrip('/') == page or (href == '/' and page == 'index'): a += ' aria-current="page"'
    if sk: a += ' data-sk="%s" aria-keyshortcuts="Alt+%s"' % (sk, sk)
    return '<a%s>%s</a>' % (a, html.escape(label))
def nav(page, prefix):
    out = []
    for it in MENU:
        if isinstance(it[1], list):
            cur = any(h == page for _, h, _ in it[1]); gid = 'ng-' + it[0].lower()
            lis = ''.join('<li>%s</li>' % link(l, h, s, page, prefix) for l, h, s in it[1])
            out.append('<li class="navgroup"><button type="button" class="groupbtn"%s aria-expanded="false" aria-controls="%s">%s</button><ul id="%s" data-open="false">%s</ul></li>' % (' data-current="true"' if cur else '', gid, it[0], gid, lis))
        else:
            out.append('<li>%s</li>' % link(it[0], it[1], it[2], page, prefix))
    return '<nav class="sitenav" id="siteNav" aria-label="Main" data-open="false"><ul>%s</ul></nav>' % ''.join(out)
def foot(page, prefix):
    flat = []
    for it in MENU:
        flat += it[1] if isinstance(it[1], list) else [it]
    return '<ul>%s</ul>' % (''.join('<li>%s</li>' % link(l, h, s, page, prefix) for l, h, s in flat + FOOT_EXTRA) + APP)
n = 0
for f in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
    s = open(f, encoding='utf-8').read(); page = os.path.basename(f)[:-5]
    if page.startswith('playing-regulations-'): page = 'playing-regulations'
    if '<!--SITEBAR-->' not in s: continue
    # 404 uses addresses from the root; other pages use plain relative names, as before
    prefix = '/' if page == '404' else ''
    new = re.sub(r'<nav class="sitenav".*?</nav>', lambda m: nav(page, prefix), s, count=1, flags=re.S)
    new = re.sub(r'(<nav aria-label="Footer">\s*<p class="fh">Explore</p>\s*)<ul>.*?</ul>', lambda m: m.group(1) + foot(page, prefix), new, count=1, flags=re.S)
    if new != s: open(f, 'w', encoding='utf-8').write(new); n += 1
print('nav: %d page(s) updated' % n)
