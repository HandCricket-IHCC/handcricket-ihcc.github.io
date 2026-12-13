#!/usr/bin/env python3
"""Automatic checks for the IHCC site. Run:  python3 tools/check.py
Used by GitHub Actions on every push. Exit code 1 means something must be fixed."""
import re, os, sys, glob, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
errors = []
def err(f, msg): errors.append('%s: %s' % (f, msg))
pages = sorted(glob.glob('*.html'))
ids_of = {}
for f in pages:
    s = open(f, encoding='utf-8').read()
    ids_of[f] = set(re.findall(r'\bid="([^"]+)"', s))
for f in pages:
    s = open(f, encoding='utf-8').read()
    if 'http-equiv="Content-Security-Policy"' not in s: err(f, 'no Content-Security-Policy meta')
    if not re.search(r'<html lang="[a-z-]+"', s): err(f, 'no lang on html')
    if '<meta name="viewport"' not in s: err(f, 'no viewport meta')
    if not re.search(r'<title>[^<]+</title>', s): err(f, 'no title')
    if f != '404.html' and 'name="description"' not in s: err(f, 'no description')
    if len(re.findall(r'<h1[ >]', s)) != 1: err(f, 'needs exactly one h1')
    if '<main' not in s: err(f, 'no main')
    # inline script and style are blocked by the CSP, so they must never appear
    for m in re.finditer(r'<script(?![^>]*\bsrc=)[^>]*>', s):
        if 'application/ld+json' not in m.group(0): err(f, 'inline script (blocked by CSP)')
    if re.search(r'\son[a-z]+="', s): err(f, 'inline event handler such as onclick (blocked by CSP)')
    if re.search(r'<style[ >]', s) or re.search(r'\sstyle="', s): err(f, 'inline style (blocked by CSP)')
    for m in re.finditer(r'<img\b[^>]*>', s):
        if ' alt=' not in m.group(0): err(f, 'image without alt text')
    for m in re.finditer(r'<a\b[^>]*target="_blank"[^>]*>', s):
        if 'noopener' not in m.group(0): err(f, 'target=_blank without rel=noopener')
    if re.search(r'[؀-ۿ]', s) and 'lang="ur"' not in s: err(f, 'Urdu text without lang="ur"')
    # local links and anchors
    for m in re.finditer(r'\b(?:href|src)="([^"#?]*)(?:\?[^"#]*)?(#[^"]*)?"', s):
        path, frag = m.group(1), m.group(2)
        if re.match(r'^(https?:|mailto:|tel:|data:|javascript:)', path) or path.startswith('//'): continue
        if path.startswith('/'): path = path[1:]
        if path.endswith('.html'): err(f, 'link still ends in .html: ' + path)
        if path != '' and '.' not in path and os.path.exists(path + '.html'): path = path + '.html'
        target = f if path == '' else path
        if path != '' and not os.path.exists(target): err(f, 'broken link: ' + path); continue
        if frag and len(frag) > 1 and target.endswith('.html') and frag[1:] not in ids_of.get(target, set()):
            # ids made by scripts are allowed to be missing in the static html
            err(f, 'anchor not found: %s%s' % (path, frag))
# extra safety checks (added 30 Nov 2026)
def _strip(t): return re.sub(r'<[^>]+>', '', t).strip()
for f in pages:
    s = open(f, encoding='utf-8').read()
    body = re.sub(r'<!--.*?-->', '', s, flags=re.S)
    ids = re.findall(r'\bid="([^"]+)"', body)
    for i in sorted(set(x for x in ids if ids.count(x) > 1)): err(f, 'duplicate id: ' + i)
    idset = set(ids)
    # references to ids must point somewhere
    for attr in ('for', 'aria-labelledby', 'aria-describedby', 'aria-controls'):
        for m in re.finditer(r'\s' + attr + r'="([^"]+)"', body):
            for ref in m.group(1).split():
                if ref not in idset: err(f, '%s points to missing id: %s' % (attr, ref))
    # every form field needs a name a screen reader can read
    labelled = set(re.findall(r'<label\b[^>]*\sfor="([^"]+)"', body))
    spans = [(m.start(), m.end()) for m in re.finditer(r'<label\b.*?</label>', body, flags=re.S)]
    for m in re.finditer(r'<(input|select|textarea)\b([^>]*)>', body):
        a = m.group(2)
        if any(x <= m.start() < y for x, y in spans): continue
        if re.search(r'type="(hidden|submit|button|checkbox|radio)"', a) and 'type="checkbox"' not in a and 'type="radio"' not in a: continue
        i = re.search(r'\bid="([^"]+)"', a)
        if not (('aria-label=' in a) or ('aria-labelledby=' in a) or (i and i.group(1) in labelled) or ('title=' in a)):
            err(f, 'form field with no label: ' + (i.group(1) if i else a.strip()[:40]))
    # a button with no words and no aria-label is read as "button" only
    for m in re.finditer(r'<button\b([^>]*)>(.*?)</button>', body, flags=re.S):
        if 'aria-label=' in m.group(1) or 'aria-labelledby=' in m.group(1): continue
        if not _strip(m.group(2)) and '<img' not in m.group(2): err(f, 'button with no name' + (' (id %s)' % re.search(r'id="([^"]+)"', m.group(1)).group(1) if 'id="' in m.group(1) else ''))
    # links with no words
    for m in re.finditer(r'<a\b([^>]*)>(.*?)</a>', body, flags=re.S):
        if 'aria-label=' in m.group(1): continue
        if not _strip(m.group(2)) and '<img' not in m.group(2): err(f, 'link with no name: ' + m.group(1).strip()[:50])
    # local scripts and styles must carry a ?v= fingerprint
    for m in re.finditer(r'<(?:script|link)\b[^>]*(?:src|href)="([^"]+\.(?:js|css))"', body):
        if not re.match(r'^(https?:|//)', m.group(1)) and '?v=' not in m.group(1) and not re.search(r'\d+\.\d+\.\d+', m.group(1)): err(f, 'no ?v= fingerprint: ' + m.group(1))
    # headings must not skip a level
    last = 0
    for m in re.finditer(r'<h([1-6])[ >]', body):
        n = int(m.group(1))
        if last and n > last + 1: err(f, 'heading jumps from h%d to h%d' % (last, n))
        last = n
# scripts must be valid
for js in sorted(glob.glob('*.js')):
    r = subprocess.run(['node', '--check', js], capture_output=True, text=True)
    if r.returncode != 0: err(js, 'JavaScript error: ' + r.stderr.strip().splitlines()[0] if r.stderr.strip() else 'JavaScript error')
# events file for the home banner
import json
try:
    for e in json.load(open('events.json', encoding='utf-8')):
        for k in ('from', 'to', 'title', 'text'):
            if k not in e: err('events.json', 'missing ' + k)
except Exception as ex:
    err('events.json', 'not valid: %s' % ex)
# sitemap
sm = open('sitemap.xml', encoding='utf-8').read()
for u in re.findall(r'<loc>https://handcricket-ihcc\.github\.io/([^<]*)</loc>', sm):
    if u.endswith('.html'): err('sitemap.xml', 'address ends in .html: ' + u)
    if u and not os.path.exists(u + '.html'): err('sitemap.xml', 'page not found: ' + u)
# the shared error file must come before any script that uses it
_uses = [f for f in glob.glob('*.js') if 'window.IHCCErr' in open(f, encoding='utf-8').read() and f not in ('ihcc-errors.js', 'ihcc-core.js')]
for _f in sorted(glob.glob('*.html')):
    _s = open(_f, encoding='utf-8').read()
    _i = _s.find('ihcc-errors.js')
    for _u in _uses:
        _j = _s.find('src="%s?' % _u)
        if _j >= 0 and (_i < 0 or _i > _j): err(_f, '%s needs ihcc-errors.js loaded before it' % _u)
# the shared core file must come before any script that uses window.IHCC.
_uses3 = [f for f in glob.glob('p-*.js') if 'window.IHCC.' in open(f, encoding='utf-8').read()]
for _f in sorted(glob.glob('*.html')):
    _s = open(_f, encoding='utf-8').read()
    _i = _s.find('ihcc-core.js')
    for _u in _uses3:
        _j = _s.find('src="%s?' % _u)
        if _j >= 0 and (_i < 0 or _i > _j): err(_f, '%s needs ihcc-core.js loaded before it' % _u)
# the shared loading file must come before any script that uses it
_uses2 = [f for f in glob.glob('*.js') if 'window.IHCCLoad' in open(f, encoding='utf-8').read() and f not in ('ihcc-load.js', 'ihcc-core.js')]
for _f in sorted(glob.glob('*.html')):
    _s = open(_f, encoding='utf-8').read()
    _i = _s.find('ihcc-load.js')
    for _u in _uses2:
        _j = _s.find('src="%s?' % _u)
        if _j >= 0 and (_i < 0 or _i > _j): err(_f, '%s needs ihcc-load.js loaded before it' % _u)
# every page script must be used by some page (a forgotten script tag leaves a section stuck on "Loading")
_all_html = ' '.join(open(_f, encoding='utf-8').read() for _f in glob.glob('*.html'))
for _u in sorted(glob.glob('p-*.js')):
    if 'src="%s' % _u not in _all_html: err(_u, 'no page loads this script')
# search engine tags on indexable pages
_titles = {}
for _f in sorted(glob.glob('*.html')):
    _s = open(_f, encoding='utf-8').read()
    if 'noindex' in _s or 'rel="canonical"' not in _s: continue
    _t = re.search(r'<title>(.*?)</title>', _s, re.S).group(1).strip(); _d = re.search(r'<meta name="description" content="([^"]*)"', _s)
    if len(_t) > 75: err(_f, 'title is longer than 75 letters')
    if not _d or not (70 <= len(_d.group(1)) <= 175): err(_f, 'description must be 70 to 175 letters')
    if _t in _titles: err(_f, 'same title as ' + _titles[_t])
    _titles[_t] = _f
# version numbers
r = subprocess.run([sys.executable, 'tools/stamp.py', '--check'], capture_output=True, text=True)
if r.returncode != 0: err('versions', r.stdout.strip() + ' (run: python3 tools/stamp.py)')
# generated pages must match the masters
before = {f: open(f, 'rb').read() for f in ['constitution.html', 'rulebook.html', 'playing-regulations.html', 'constitution.txt', 'rulebook.txt', 'playing-regulations.txt'] + [p + e for p in ('playing-regulations-roman-urdu', 'playing-regulations-urdu', 'playing-regulations-hindi') for e in ('.html', '.txt')] + ['playing-regulations.csv']}
subprocess.run([sys.executable, 'tools/build.py'], check=True, capture_output=True)
subprocess.run([sys.executable, 'tools/seo.py'], check=True, capture_output=True)
subprocess.run([sys.executable, 'tools/nav.py'], check=True, capture_output=True)
subprocess.run([sys.executable, 'tools/stamp.py'], check=True, capture_output=True)
for f, b in before.items():
    if open(f, 'rb').read() != b:
        err(f, 'does not match tools/masters (run: python3 tools/build.py then python3 tools/stamp.py)')
        open(f, 'wb').write(b)
# freshness (13 Dec 2026): pages that say "Last updated" must not go stale, the format lengths must agree everywhere, and the notice file must not run dry
import datetime
_MON = {m: i + 1 for i, m in enumerate(['January','February','March','April','May','June','July','August','September','October','November','December'])}
for f in ['index.html', 'news.html', 'accessibility.html', 'contact.html', 'core.html']:
    m = re.search(r'Last updated: (\d{1,2}) ([A-Za-z]+) (\d{4})', open(f, encoding='utf-8').read())
    if m and m.group(2) in _MON:
        age = (datetime.date.today() - datetime.date(int(m.group(3)), _MON[m.group(2)], int(m.group(1)))).days
        if age > 60: err(f, 'Last updated is %d days old: check the page and change the date' % age)
_home = open('index.html', encoding='utf-8').read()
_tv = re.search(r'<strong>Test</strong><span>(\d+) overs', _home)
if _tv:
    for f in ['feed.xml', 'news.html', 'faq.html']:
        for m in re.finditer(r'Test is (\d+) overs', open(f, encoding='utf-8').read()):
            if m.group(1) != _tv.group(1): err(f, 'says Test is %s overs but the home page says %s' % (m.group(1), _tv.group(1)))
try:
    _ev = json.load(open('events.json', encoding='utf-8'))
    _now = datetime.datetime.now(datetime.timezone.utc)
    if not any(datetime.datetime.fromisoformat(e['to']) > _now for e in _ev):
        print('WARNING events.json: no notice is current or coming up, so the home page shows no notice')
except Exception as e:
    err('events.json', 'cannot be read: %s' % e)

# one row, one swipe rules (13 Dec 2026)
for _js in sorted(glob.glob('p-*.js')) + ['ihcc-core.js']:
    for _n, _l in enumerate(open(_js, encoding='utf-8').read().split('\n'), 1):
        if re.search(r'\.setAttribute\("aria-label"', _l) and re.search(r'\b(li|row)\.setAttribute\("aria-label"', _l):
            err(_js, 'line %d: aria-label on a list item; use IHCC.rowItem with one sentence instead' % _n)
        if re.search(r'(table|tbl)\.setAttribute\("aria-hidden"', _l):
            err(_js, 'line %d: aria-hidden on a table; screen readers must still reach the data table' % _n)
        if 'share-text' not in _l and re.search(r'"[^"\n]*(?<!\.)\.\.(?!\.)[^"\n]*"', _l):
            err(_js, 'line %d: ".." in page text; write short sentences ending in a full stop (IHCC.sentence). Mark share-text lines with /* share-text */' % _n)
for _c in sorted(glob.glob('*.css')):
    if re.search(r'-9999px', open(_c, encoding='utf-8').read()):
        print('WARNING %s: left:-9999px found; if it hides real text from the eye, use the .rsay overlay pattern (a honeypot or a screen-reader-only label is fine)' % _c)
if errors:
    print('PROBLEMS FOUND (%d):' % len(errors)); print('\n'.join(errors)); sys.exit(1)
print('All checks passed: %d pages, %d scripts.' % (len(pages), len(glob.glob('*.js'))))
