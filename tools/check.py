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
_uses = [f for f in glob.glob('*.js') if 'window.IHCCErr' in open(f, encoding='utf-8').read() and f != 'ihcc-errors.js']
for _f in sorted(glob.glob('*.html')):
    _s = open(_f, encoding='utf-8').read()
    _i = _s.find('ihcc-errors.js')
    for _u in _uses:
        _j = _s.find('src="%s?' % _u)
        if _j >= 0 and (_i < 0 or _i > _j): err(_f, '%s needs ihcc-errors.js loaded before it' % _u)
# the shared loading file must come before any script that uses it
_uses2 = [f for f in glob.glob('*.js') if 'window.IHCCLoad' in open(f, encoding='utf-8').read() and f != 'ihcc-load.js']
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
before = {f: open(f, 'rb').read() for f in ['constitution.html', 'rulebook.html', 'playing-regulations.html', 'constitution.txt', 'rulebook.txt', 'playing-regulations.txt']}
subprocess.run([sys.executable, 'tools/build.py'], check=True, capture_output=True)
subprocess.run([sys.executable, 'tools/seo.py'], check=True, capture_output=True)
subprocess.run([sys.executable, 'tools/nav.py'], check=True, capture_output=True)
subprocess.run([sys.executable, 'tools/stamp.py'], check=True, capture_output=True)
for f, b in before.items():
    if open(f, 'rb').read() != b:
        err(f, 'does not match tools/masters (run: python3 tools/build.py then python3 tools/stamp.py)')
        open(f, 'wb').write(b)
if errors:
    print('PROBLEMS FOUND (%d):' % len(errors)); print('\n'.join(errors)); sys.exit(1)
print('All checks passed: %d pages, %d scripts.' % (len(pages), len(glob.glob('*.js'))))
