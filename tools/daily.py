#!/usr/bin/env python3
"""Daily refresh (14 Dec 2026). The GitHub Action .github/workflows/daily.yml runs this every day and after a change
of the files it reads; it can also be run by hand:   python3 tools/daily.py
It makes:
  b/<name>.html          WhatsApp share page of each active Member Board (b/pakistan and so on). WhatsApp and other apps
                         read its preview (board name, picture, one line); a person who opens it goes straight to the
                         real board page (board?board=PHCB).
  share/*.png            the preview pictures (tools/shareimg.py)
  calendar/ihcc-wtc.ics  every World Test Championship match, for a calendar app to subscribe to
  calendar/<name>.ics    the matches of one board
  search-index.json      what the "Search IHCC" box searches (tools/searchindex.py)
  Google structured data in wtc-upcoming.html, wtc-results.html, news.html and boards.html (tools/ldjson.py, round 3)
The board list, short names, colours and flags come from ihcc-core.js, so a new board needs no change here.
The matches come from the public database function public_wtc, read with the public (publishable) key that every
page already uses; no secret is needed. Offline test:  python3 tools/daily.py --wtc-json saved.json
"""
import os, re, sys, json, html, datetime, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
SITE = 'https://handcricket-ihcc.github.io/'
PKT = datetime.timezone(datetime.timedelta(hours=5))

def core():
    s = open(os.path.join(ROOT, 'ihcc-core.js'), encoding='utf-8').read()
    url = re.search(r'var URL = "([^"]+)"', s).group(1); key = re.search(r'var KEY = "([^"]+)"', s).group(1)
    boards = [dict(name=m[0], code=m[1], display=m[2], join=m[3], active=m[4] == 'true') for m in
              re.findall(r'\{ name: "([^"]+)", code: "([^"]+)", display: "([^"]+)", join: "([^"]+)", active: (true|false) \}', s)]
    slug = dict(re.findall(r'(\w+): "([a-z-]+)"', re.search(r'var SLUG = \{(.*?)\};', s, re.S).group(1)))
    cols = dict(re.findall(r'"([A-Za-z ]+)": "(#[0-9a-f]{6})"', re.search(r'var cols = \{(.*?)\};', s, re.S).group(1)))
    flags = dict(re.findall(r'"([A-Za-z ]+)": "([a-z-]+)"', re.search(r'var map = \{(.*?)\};', s, re.S).group(1)))
    def pick(m, b):
        for k, v in m.items():
            if b['name'].startswith(k) or b['display'].startswith(k) or b['join'].startswith(k): return v
        return None
    for b in boards:
        b['slug'] = slug.get(b['code'], ''); b['colour'] = pick(cols, b) or '#1b5e43'; b['flag'] = pick(flags, b)
    return url, key, [b for b in boards if b['active'] and b['slug']]

def write(path, text):
    p = os.path.join(ROOT, path); os.makedirs(os.path.dirname(p), exist_ok=True)
    old = open(p, encoding='utf-8').read() if os.path.exists(p) else None
    if old != text:
        open(p, 'w', encoding='utf-8', newline='').write(text); return True
    return False

# ---------- share pages ----------
def share_page(b):
    e = lambda t: html.escape(t, quote=True)
    real = '/board?board=' + b['code']
    title = b['display']; desc = '%s is a Member Board of the International Hand Cricket Council. See its leaders, squad and matches.' % b['display']
    img = SITE + 'share/board-%s.png' % b['slug'] if os.path.exists(os.path.join(ROOT, 'share', 'board-%s.png' % b['slug'])) else SITE + 'share.png'
    return '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'none'; style-src 'none'; img-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="robots" content="noindex, follow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t} - IHCC</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{site}board?board={code}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="International Hand Cricket Council">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{site}b/{slug}">
<meta property="og:image" content="{img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{t}, a Member Board of IHCC">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url={real}">
</head>
<body>
<main>
<h1>{t}</h1>
<p>Opening the board page. If it does not open by itself, <a href="{real}">open the {t} page</a>.</p>
</main>
</body>
</html>
'''.format(t=e(title), d=e(desc), site=SITE, code=e(b['code']), slug=b['slug'], img=img, real=e(real))

def share_pages(boards):
    n = 0
    for b in boards: n += write('b/%s.html' % b['slug'], share_page(b))
    n += write('b/index.html', '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'none'; style-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="robots" content="noindex, follow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Member Boards - IHCC</title>
<meta http-equiv="refresh" content="0; url=/boards">
</head>
<body>
<main>
<h1>Member Boards</h1>
<p>Opening the Member Boards page. If it does not open by itself, <a href="/boards">open the Member Boards</a>.</p>
</main>
</body>
</html>
''')
    keep = set('%s.html' % b['slug'] for b in boards) | {'index.html'}
    for f in os.listdir(os.path.join(ROOT, 'b')):
        if f.endswith('.html') and f not in keep: os.remove(os.path.join(ROOT, 'b', f)); n += 1
    return n

# ---------- calendars ----------
def ics_text(t):
    t = str(t).replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,')
    return t.replace('\r\n', '\\n').replace('\n', '\\n')
def fold(line):
    b = line.encode('utf-8'); out = []
    while len(b) > 75:
        cut = 75 if not out else 74
        while cut > 0 and (b[cut] & 0xC0) == 0x80: cut -= 1  # never cut inside a letter
        out.append(b[:cut]); b = b[cut:]
    out.append(b)
    return '\r\n '.join(x.decode('utf-8') for x in out)
def stamp(dt): return dt.astimezone(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
def ts(s): return datetime.datetime.fromisoformat(s.replace('Z', '+00:00'))
def pkt_words(dt):
    p = dt.astimezone(PKT); h = p.hour % 12 or 12
    return '%d:%02d %s PKT (Pakistan time), %s %d %s %d' % (h, p.minute, 'PM' if p.hour >= 12 else 'AM', p.strftime('%A'), p.day, p.strftime('%B'), p.year)
def result_words(m):
    w = m['a_display'] if m.get('winner') == m.get('a') else m['b_display']
    return {'win': w + ' won', 'walkover': w + ' won by walkover', 'tie': 'Tied', 'draw': 'Drawn'}.get(m.get('result') or '', '')

def calendar(name, desc, matches, start):
    L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IHCC//World Test Championship calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
         'X-WR-CALNAME:' + ics_text(name), 'X-WR-CALDESC:' + ics_text(desc), 'X-WR-TIMEZONE:Asia/Karachi',
         'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H']
    for m in sorted(matches, key=lambda m: (m['ts'], m['id'])):
        t = ts(m['ts']); title = 'IHCC World Test Championship: %s and %s, Test %s of 3' % (m['a_display'], m['b_display'], m['no'])
        d = []
        if m.get('series_name'): d.append('Series: %s (Group %s).' % (m['series_name'], m.get('grp', '')))
        d.append('Starts %s.' % pkt_words(t))
        r = result_words(m)
        if r: d.append('Result: %s.' % r)
        d.append('Fixtures and results: %swtc-upcoming' % SITE)
        L += ['BEGIN:VEVENT', 'UID:wtc-%s@ihcc' % m['id'],
              'DTSTAMP:' + stamp(ts(m['entered_at']) if m.get('entered_at') else start),
              'DTSTART:' + stamp(t), 'DTEND:' + stamp(t + datetime.timedelta(hours=2)),
              'SUMMARY:' + ics_text(title), 'DESCRIPTION:' + ics_text(' '.join(d)), 'URL:%swtc-upcoming' % SITE,
              'STATUS:CONFIRMED', 'TRANSP:OPAQUE']
        if not r:  # a reminder one hour before a match that is still to be played
            L += ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ics_text('In 1 hour: %s and %s, Test %s of 3' % (m['a_display'], m['b_display'], m['no'])), 'TRIGGER:-PT1H', 'END:VALARM']
        L.append('END:VEVENT')
    L.append('END:VCALENDAR')
    return '\r\n'.join(fold(x) for x in L) + '\r\n'

def calendars(j, boards):
    ms = [m for m in (j.get('matches') or []) if m.get('ts') and m.get('id')]
    start = datetime.datetime.fromisoformat((j.get('config') or {}).get('start', '2026-12-03') + 'T00:00:00+00:00')
    n = write('calendar/ihcc-wtc.ics', calendar('IHCC World Test Championship', 'Every match of the IHCC World Test Championship. Times are shown in your own time zone; the description also gives Pakistan time (PKT). Updated every day by handcricket-ihcc.github.io.', ms, start))
    for b in boards:
        mine = [m for m in ms if b['code'] in (m.get('a_code'), m.get('b_code'))]
        n += write('calendar/%s.ics' % b['slug'], calendar('%s: IHCC matches' % b['display'], 'The IHCC World Test Championship matches of %s. Updated every day by handcricket-ihcc.github.io.' % b['display'], mine, start))
    return n

def fetch(url, key, fn='public_wtc'):
    req = urllib.request.Request(url + '/rest/v1/rpc/' + fn, data=b'{}', method='POST',
                                 headers={'apikey': key, 'Content-Type': 'application/json', 'User-Agent': 'IHCC-site-daily'})
    with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)

def main():
    url, key, boards = core()
    import shareimg, searchindex
    made = shareimg.make(boards)
    print('pictures made: %s' % (', '.join(made) or 'none'))
    print('share pages changed: %d' % share_pages(boards))
    j = None
    if '--wtc-json' in sys.argv: j = json.load(open(sys.argv[sys.argv.index('--wtc-json') + 1], encoding='utf-8'))
    else:
        try: j = fetch(url, key)
        except Exception as e: print('::warning::could not read the matches (%s); the calendars were not changed' % e)
    if j is not None:
        if not isinstance(j, dict) or not isinstance(j.get('matches'), list): print('::warning::the matches came back in an unknown shape; calendars not changed')
        else: print('calendars changed: %d' % calendars(j, boards))
    # the news as the News page shows it (public_news), for the search index
    try:
        nw = fetch(url, key, 'public_news')
        if isinstance(nw, list):
            items = [{'published_on': str(n.get('published_on', ''))[:10], 'title': n.get('title', ''), 'body': n.get('body', '')} for n in nw]
            print('news saved: %s' % write('tools/news-cache.json', json.dumps(items, ensure_ascii=False, indent=1) + '\n'))
    except Exception as e: print('::warning::could not read the news (%s); the saved news was kept' % e)
    print('search index changed: %s' % searchindex.build())
    # round 3 (14 Dec 2026): Google structured data from the same matches and news
    import ldjson
    try: saved = json.load(open(os.path.join(ROOT, 'tools', 'news-cache.json'), encoding='utf-8'))
    except Exception: saved = []
    ok = j if (isinstance(j, dict) and isinstance(j.get('matches'), list)) else None
    print('structured data changed: %d page(s)' % ldjson.build(ok, saved, boards))
main()
