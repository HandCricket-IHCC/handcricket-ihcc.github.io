#!/usr/bin/env python3
"""Speed (14 Dec 2026, round 3). Makes pages open faster on a weak connection, and checks that they stay light.
   python3 tools/speed.py          puts the speed tags in every page (safe to run again and again)
   python3 tools/speed.py --check  only checks (tools/check.py runs this) and prints the weight of every page
What it does in each page:
  - menu.js and shortcuts.js get "defer": the phone shows the page first and runs them right after. (js-flag.js, the
    colour theme and text size, stays first on purpose, so the page is never painted in the wrong colours. clean-url.js
    and frame-guard.js stay too: they must act before anything else.)
  - the two fonts that every page needs at once (body text and headings) are fetched early ("preload").
  - pages that read the database open the connection to it early ("preconnect").
The check also adds up what each page must download before it can be used (the page, its styles, its scripts and the
two early fonts) and fails when a page is heavier than BUDGET. The database library (supabase-js) is counted too."""
import re, os, glob, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = 'https://krkrpcnovdobnscknfnw.supabase.co'
FONTS = ['source-sans-3-latin-400-normal.woff2', 'barlow-condensed-latin-700-normal.woff2']
DEFER = ['menu.js', 'shortcuts.js']
BUDGET = 520 * 1024  # bytes a page needs before it can be used, without gzip (the real download is about a third); the heaviest pages are the signed-in work pages with the database library
MARK = '<!--speed-->'

def tags(page, s):
    pre = '/' if page == '404.html' else ''
    out = [MARK]
    if 'tokens.css' in s:
        for f in FONTS: out.append('<link rel="preload" href="%s%s" as="font" type="font/woff2" crossorigin>' % (pre, f))
    if re.search(r'src="/?(ihcc-core|news-lib|supabase-js[^"]*)\.js', s) and DB in s:
        out.append('<link rel="preconnect" href="%s" crossorigin>' % DB)
    return '\n'.join(out) + '\n' if len(out) > 1 else ''

def apply(s, page):
    s = re.sub(r'<!--speed-->\n(?:<link rel="(?:preload|preconnect)"[^>]*>\n)*', '', s)
    t = tags(page, s)
    if t:
        # right after the viewport line, before the styles, so the fetches start as early as possible
        m = re.search(r'<meta name="viewport"[^>]*>\n', s)
        if m: s = s[:m.end()] + t + s[m.end():]
    for f in DEFER:
        s = re.sub(r'<script src="(/?%s\?v=[A-Za-z0-9]+)"></script>' % re.escape(f), r'<script defer src="\1"></script>', s)
    return s

def weight(page, s):
    total = len(s.encode('utf-8')); seen = set()
    for m in re.finditer(r'(?:src|href)="/?([A-Za-z0-9_.\-]+\.(?:js|css|woff2))(?:\?[^"]*)?"', s):
        f = m.group(1)
        if f in seen: continue
        seen.add(f); p = os.path.join(ROOT, f)
        if os.path.exists(p): total += os.path.getsize(p)
    return total

def main():
    check = '--check' in sys.argv; bad = []; rows = []
    for f in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
        page = os.path.basename(f); s = open(f, encoding='utf-8').read()
        if '<!--SITEBAR-->' not in s and 'tokens.css' not in s: continue
        n = apply(s, page)
        if n != s:
            if check: bad.append('%s: speed tags missing or out of date (run: python3 tools/speed.py)' % page)
            else: open(f, 'w', encoding='utf-8').write(n); s = n
        w = weight(page, s); rows.append((w, page))
        if w > BUDGET: bad.append('%s: %d KB to download before use, more than the %d KB budget' % (page, w // 1024, BUDGET // 1024))
    if '--report' in sys.argv or not check:
        for w, p in sorted(rows, reverse=True)[:8]: print('  %4d KB  %s' % (w // 1024, p))
    if bad:
        print('\n'.join(bad)); sys.exit(1)
    print('speed: %d pages, all within %d KB' % (len(rows), BUDGET // 1024))
if __name__ == '__main__': main()
