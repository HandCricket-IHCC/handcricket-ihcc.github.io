#!/usr/bin/env python3
"""Write sitemap.xml: every public page that has a canonical address and is not noindex.
lastmod is the date of the last git commit that changed the page.   Run:  python3 tools/sitemap.py
"""
import re, os, glob, subprocess, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://handcricket-ihcc.github.io/'
def last(f):
    r = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', f], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    return r or datetime.date.today().isoformat()
rows = []
for f in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
    s = open(f, encoding='utf-8').read(); name = os.path.basename(f)[:-5]
    if 'name="robots"' in s and 'noindex' in s: continue
    m = re.search(r'rel="canonical" href="([^"]+)"', s)
    if not m: continue
    rows.append((m.group(1), last(os.path.basename(f))))
rows.sort(key=lambda r: (r[0] != SITE, r[0]))
out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
out += ['  <url><loc>%s</loc><lastmod>%s</lastmod></url>' % r for r in rows]
out.append('</urlset>')
open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('sitemap: %d addresses' % len(rows))
