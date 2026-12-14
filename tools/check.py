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
    if 'src="%s' % _u not in _all_html and 'src="/%s' % _u not in _all_html: err(_u, 'no page loads this script')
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

# one shortcut letter must not mean both a link and a button on the same page (14 Dec 2026);
# several buttons with one letter are allowed because only one of them is on screen at a time (sign-in views, tabs)
for _f in sorted(glob.glob('*.html')):
    _t = open(_f, encoding='utf-8').read(); _m = {}
    for _mm in re.finditer(r'<(a|button)\b([^>]*)data-sk="([A-Z])"([^>]*)>', _t):
        _m.setdefault(_mm.group(3), set()).add(_mm.group(1))
    for _k, _v in _m.items():
        if len(_v) > 1: err(_f, 'Alt+%s is used for both a link and a button; give one of them another letter' % _k)
# touch targets (14 Dec 2026): nothing a finger presses may be made smaller than 44 pixels tall in any style file,
# and a tick box or round option must stay at least 22 pixels. tokens.css holds the rules that make them 44 pixels.
if 'Touch targets (14 Dec 2026)' not in open('tokens.css', encoding='utf-8').read(): err('tokens.css', 'the touch target rules are missing')
_TAP = re.compile(r'(^|[\s>+~(,])(a|button|select|summary)(?=$|[.:\[#\s)])|\[role="?button"?\]|input(?![^\s]*(checkbox|radio|hidden))')
_TICK = re.compile(r'checkbox|radio|\.opt input|\.ck input|\.consent input')
for _css in sorted(glob.glob('*.css')):
    _t = re.sub(r'/\*.*?\*/', '', open(_css, encoding='utf-8').read(), flags=re.S)
    for _m in re.finditer(r'([^{}]+)\{([^{}]*)\}', _t):
        _sels = [x.strip() for x in _m.group(1).split(',') if x.strip()]
        _body = _m.group(2)
        for _sel in _sels:
            if _sel.startswith('@') or '::' in _sel: continue
            _last = re.split(r'\s+|>|\+|~', _sel.strip())[-1]
            for _p in re.finditer(r'(?<![-\w])(min-height|height)\s*:\s*(\d+(?:\.\d+)?)px', _body):
                _n = float(_p.group(2))
                _w = re.search(r'(?<![-\w])width\s*:\s*(\d+(?:\.\d+)?)px', _body)
                _square = _last.startswith('input') and _w and float(_w.group(1)) == _n  # a square input is a tick box
                if _TICK.search(_sel) or _square:
                    if _n < 22: err(_css, 'tick box or option smaller than 22 pixels: %s' % _sel)
                elif _TAP.search(' ' + _last) and _n < 44:
                    err(_css, 'touch target smaller than 44 pixels: %s { %s: %spx }' % (_sel, _p.group(1), _p.group(2)))

# Round 2 of 14 Dec 2026
# text sizes must be in rem, or the footer "Text size" switch does not reach them
r = subprocess.run([sys.executable, 'tools/rem.py', '--check'], capture_output=True, text=True)
if r.returncode != 0: err('text size', r.stdout.strip())
for _t in ('data-text="large"', 'data-text="xlarge"'):
    if _t not in open('tokens.css', encoding='utf-8').read(): err('tokens.css', 'the text size rules are missing: ' + _t)
# the Search IHCC index must match the documents, FAQ, boards and saved news
_si = open('search-index.json', 'rb').read() if os.path.exists('search-index.json') else b''
subprocess.run([sys.executable, 'tools/searchindex.py'], check=True, capture_output=True)
if open('search-index.json', 'rb').read() != _si:
    err('search-index.json', 'out of date (run: python3 tools/searchindex.py)'); open('search-index.json', 'wb').write(_si)
# every active board has its WhatsApp share page and its calendar, and the all-matches calendar exists
_core = open('ihcc-core.js', encoding='utf-8').read()
_slug = dict(re.findall(r'(\w+): "([a-z-]+)"', re.search(r'var SLUG = \{(.*?)\};', _core, re.S).group(1)))
for _code, _act in re.findall(r'code: "([A-Z]+)", display: "[^"]+", join: "[^"]+", active: (true|false)', _core):
    if _act != 'true': continue
    if _code not in _slug: err('ihcc-core.js', 'board %s has no short web name in SLUG' % _code); continue
    _bp = os.path.join('b', _slug[_code] + '.html')
    if not os.path.exists(_bp): err(_bp, 'missing (run: python3 tools/daily.py)'); continue
    _bs = open(_bp, encoding='utf-8').read()
    if 'og:image' not in _bs or 'board?board=' + _code not in _bs: err(_bp, 'share page is not right (run: python3 tools/daily.py)')
    if not os.path.exists(os.path.join('calendar', _slug[_code] + '.ics')): err('calendar', 'missing %s.ics (run: python3 tools/daily.py)' % _slug[_code])
if not os.path.exists('calendar/ihcc-wtc.ics'): err('calendar', 'missing ihcc-wtc.ics (run: python3 tools/daily.py)')
# the old-address list of the "Page not found" page must point to real pages
_nf = open('p-404.js', encoding='utf-8').read()
for _p in re.findall(r'"([a-z0-9-]+)"', re.search(r'var PAGES = \[(.*?)\];', _nf, re.S).group(1)):
    if not os.path.exists(_p + '.html'): err('p-404.js', 'PAGES lists a page that does not exist: ' + _p)
for _p in re.findall(r':\s*"(/[a-z0-9-]*)"', re.search(r'var OLD = \{(.*?)\};', _nf, re.S).group(1)):
    if _p != '/' and not os.path.exists(_p[1:] + '.html'): err('p-404.js', 'OLD sends visitors to a page that does not exist: ' + _p)

# Round 3 of 14 Dec 2026
# the old round crest is gone everywhere; the new emblem (tools/emblem.py) is in the site bar of every public page
for _f in sorted(glob.glob('*.html')):
    _t = open(_f, encoding='utf-8').read()
    if 'M43 30c9 11 9 31 0 44' in _t: err(_f, 'still has the old IHCC crest (run: python3 tools/emblem.py)')
    if '<!--SITEBAR-->' in _t and 'class="emblem"' not in _t: err(_f, 'the site bar has no IHCC emblem')
# icons: up to date in tokens.css, always beside words, never on the menu group buttons or the format tabs
r = subprocess.run([sys.executable, 'tools/icons.py', '--check'], capture_output=True, text=True)
if r.returncode != 0: err('tokens.css', r.stdout.strip())
_known = set(os.path.basename(x)[:-4] for x in glob.glob('tools/lucide/*.svg'))
for _f in sorted(glob.glob('*.html')) + sorted(glob.glob('*.js')):
    _t = open(_f, encoding='utf-8').read()
    for _n in re.findall(r'data-ic="([a-z0-9-]+)"', _t) + re.findall(r'(?:withIcon\([^,()]+, |icon\()"([a-z0-9-]+)"', _t):
        if _n not in _known: err(_f, 'icon "%s" is not in tools/lucide' % _n)
    for _m in re.finditer(r'<span class="ic"[^>]*>', _t):
        if 'aria-hidden="true"' not in _m.group(0): err(_f, 'an icon must have aria-hidden="true"')
    for _m in re.finditer(r'<button[^>]*class="groupbtn"[^>]*>(.*?)</button>', _t, re.S):
        if 'class="ic"' in _m.group(1): err(_f, 'no icon on a menu group button')
for _f in ('p-board.js', 'p-playing.js'):
    if os.path.exists(_f) and re.search(r'fmt-tabs[^\n]*(withIcon|data-ic)', open(_f, encoding='utf-8').read()): err(_f, 'no icon on the format tabs')
# speed tags and page weight (tools/speed.py)
r = subprocess.run([sys.executable, 'tools/speed.py', '--check'], capture_output=True, text=True)
if r.returncode != 0: err('speed', r.stdout.strip())
# Google structured data must be valid on every page (tools/ldjson.py)
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import ldjson
for _f in sorted(glob.glob('*.html')):
    for _p in ldjson.check(_f): err(_f, _p)
for _f in ('wtc-upcoming.html', 'wtc-results.html', 'news.html', 'boards.html'):
    if 'id="ld-data"' not in open(_f, encoding='utf-8').read(): err(_f, 'no structured data (run: python3 tools/ldjson.py)')

# round 4 (14 Dec 2026): Print or save as PDF, form drafts, report link
for _f in ('wtc-table.html', 'wtc-results.html', 'board.html', 'constitution.html', 'rulebook.html', 'playing-regulations.html', 'playing-regulations-roman-urdu.html', 'playing-regulations-urdu.html', 'playing-regulations-hindi.html'):
    _t = open(_f, encoding='utf-8').read()
    _a, _b = _t.find('src="ihcc-print.js'), max(_t.find('src="p-wtc-page.js'), _t.find('src="p-board.js'), _t.find('src="doc.js'))
    if _a < 0 or _a > _b: err(_f, 'ihcc-print.js must load before the page script (Print or save as PDF)')
for _f in ('register.html', 'complaint.html', 'nominations.html', 'board-manage.html', 'gs-desk.html', 'dc-desk.html', 'ceo-desk.html', 'cfo-desk.html', 'ch-desk.html', 'wd-desk.html', 'gs-discipline.html'):
    if 'src="ihcc-draft.js' not in open(_f, encoding='utf-8').read(): err(_f, 'no ihcc-draft.js (form drafts)')
_d = open('ihcc-draft.js', encoding='utf-8').read()
if 'pass' not in _d or 'one-time-code' not in _d: err('ihcc-draft.js', 'passwords and sign-in codes must never be kept')
if 'Report a problem on this page' not in open('menu.js', encoding='utf-8').read(): err('menu.js', 'the footer "Report a problem on this page" link is missing')

# feedback sounds (14 Dec 2026): every page loads ihcc-sound.js and the 13 files exist
for _f in sorted(glob.glob('*.html')):
    if 'src="ihcc-sound.js' not in open(_f, encoding='utf-8').read(): err(_f, 'no ihcc-sound.js (feedback sounds)')
for _n in ('tap', 'success', 'error', 'vote', 'playing10', 'copy', 'loaded', 'bat', 'signin', 'signout', 'warn', 'notify', 'win'):
    if not os.path.exists('audio/sfx/%s.mp3' % _n): err('audio/sfx', 'missing sound %s.mp3' % _n)

# 14 Dec 2026: every page that loads supabase-js must also load frame-guard.js (clickjacking guard); Playing Regulations pages carry hreflang
for _f in sorted(__import__('glob').glob('*.html')):
    _t = open(_f, encoding='utf-8').read()
    if 'supabase-js' in _t and 'frame-guard.js' not in _t:
        err(_f, 'loads supabase-js but not frame-guard.js')
for _f in ('playing-regulations', 'playing-regulations-roman-urdu', 'playing-regulations-urdu', 'playing-regulations-hindi'):
    if 'hreflang="hi"' not in open(_f + '.html', encoding='utf-8').read():
        err(_f + '.html', 'has no hreflang links')

# visit record and board welcome (14 Dec 2026): every page loads ihcc-visit.js; the board page loads the welcome; the 12 board welcome files exist
for _f in pages:
    if 'src="ihcc-visit.js' not in open(_f, encoding='utf-8').read(): err(_f, 'no ihcc-visit.js (visit record)')
if 'src="ihcc-board-welcome.js' not in open('board.html', encoding='utf-8').read(): err('board.html', 'no ihcc-board-welcome.js')
for _s in ('afghanistan', 'australia', 'bangladesh', 'england', 'india', 'nepal', 'new-zealand', 'pakistan', 'south-africa', 'sri-lanka', 'uae', 'usa'):
    if not os.path.exists('audio/board/%s.mp3' % _s): err('audio/board', 'missing %s.mp3' % _s)

if errors:
    print('PROBLEMS FOUND (%d):' % len(errors)); print('\n'.join(errors)); sys.exit(1)
print('All checks passed: %d pages, %d scripts.' % (len(pages), len(glob.glob('*.js'))))
