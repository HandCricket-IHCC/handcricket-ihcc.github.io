#!/usr/bin/env python3
"""Google structured data (14 Dec 2026, round 3). Hidden "who and what" data for search engines, in JSON-LD, so
Google can show the date, the boards and the logo straight in its results. Nothing on the page changes for a visitor
or a screen reader: it sits in a <script type="application/ld+json" id="ld-data"> that browsers do not show.
  wtc-upcoming.html  SportsEvent for every World Test Championship match still to be played (boards, date and time, status)
  wtc-results.html   SportsEvent for every match with a result
  news.html          NewsArticle for every news item (title, date, IHCC as author and publisher, picture, own address).
                     The text of the news is not copied: some older items carry a later "Update" line, and Google
                     should read the whole item on the page.
  boards.html        SportsTeam for every active Member Board (name, board page, flag, member of IHCC)
tools/daily.py runs it every day after reading the matches and the news, so it stays fresh. By hand:
   python3 tools/ldjson.py --wtc-json saved.json      (the news comes from tools/news-cache.json)
tools/check.py checks every JSON-LD block of every page with check() below.
Google itself decides when to show rich results; this only gives it complete and correct data."""
import os, re, json, sys, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
SITE = 'https://handcricket-ihcc.github.io/'
ORG = {'@type': 'SportsOrganization', '@id': SITE + '#org', 'name': 'International Hand Cricket Council', 'alternateName': 'IHCC',
       'url': SITE, 'logo': SITE + 'IHCC_logo.png', 'sport': 'Hand Cricket'}
TAG = '<script type="application/ld+json" id="ld-data">'

def news_id(date, title):
    slug = re.sub(r'[^a-z0-9]+', '-', str(title or '').lower()).strip('-')[:40].rstrip('-')
    return 'n-%s-%s' % (date, slug)

def team(code, display, _unused, flags):
    t = {'@type': 'SportsTeam', 'name': display, 'sport': 'Hand Cricket', 'memberOf': {'@id': SITE + '#org'}}
    if code: t['url'] = SITE + 'board?board=' + code
    if flags.get(code): t['logo'] = SITE + 'flags/%s.svg' % flags[code]
    return t

def events(matches, done, boards):
    by = {b['code']: b for b in boards}
    out = []
    for m in sorted(matches, key=lambda m: (m.get('ts') or '', m.get('id') or '')):
        if bool(m.get('result')) != done or not m.get('ts') or not m.get('id'): continue
        start = datetime.datetime.fromisoformat(m['ts'].replace('Z', '+00:00'))
        page = SITE + ('wtc-results' if done else 'wtc-upcoming')
        a, b = m.get('a_code'), m.get('b_code')
        flags = {k: v.get('flag') for k, v in by.items()}
        e = {'@type': 'SportsEvent', '@id': page + '#m-' + m['id'],
             'name': 'IHCC World Test Championship: %s v %s, Test %s of 3' % (m['a_display'], m['b_display'], m.get('no')),
             'description': ('%s. ' % m['series_name'] if m.get('series_name') else '') + 'Group %s of the IHCC World Test Championship.' % m.get('grp', ''),
             'sport': 'Hand Cricket', 'startDate': start.isoformat(), 'endDate': (start + datetime.timedelta(hours=2)).isoformat(),
             'eventStatus': 'https://schema.org/EventScheduled',
             'eventAttendanceMode': 'https://schema.org/OnlineEventAttendanceMode',
             'location': {'@type': 'VirtualLocation', 'url': page},
             'image': [SITE + 'share/wtc-table.png'],
             'organizer': {'@id': SITE + '#org'},
             'superEvent': {'@type': 'SportsEvent', 'name': 'IHCC World Test Championship', 'url': SITE + 'wtc'},
             'homeTeam': team(a, m['a_display'], None, flags), 'awayTeam': team(b, m['b_display'], None, flags),
             'competitor': [team(a, m['a_display'], None, flags), team(b, m['b_display'], None, flags)],
             'url': page}
        if done:
            w = m['a_display'] if m.get('winner') == m.get('a') else m['b_display']
            e['description'] += ' Result: ' + {'win': w + ' won', 'walkover': w + ' won by walkover', 'tie': 'tied', 'draw': 'drawn'}.get(m['result'], m['result']) + '.'
        out.append(e)
    return out

def articles(news):
    out = []
    for n in news:
        d = str(n.get('published_on', ''))[:10]; t = n.get('title', '')
        if not re.match(r'\d{4}-\d{2}-\d{2}$', d) or not t: continue
        u = SITE + 'news#' + news_id(d, t)
        out.append({'@type': 'NewsArticle', '@id': u, 'url': u, 'mainEntityOfPage': SITE + 'news', 'headline': t[:110],
                    'datePublished': d + 'T00:00:00+05:00', 'dateModified': d + 'T00:00:00+05:00',
                    'image': [SITE + 'share.png'], 'inLanguage': 'en',
                    'author': {'@type': 'Organization', 'name': 'International Hand Cricket Council', 'url': SITE},
                    'publisher': {'@id': SITE + '#org'}})
    return out

def graph(items):
    return {'@context': 'https://schema.org', '@graph': [ORG] + items}

def put(page, data):
    p = os.path.join(ROOT, page); s = open(p, encoding='utf-8').read()
    block = TAG + '\n' + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '\n</script>\n'
    if TAG in s: new = re.sub(re.escape(TAG) + r'.*?</script>\n', lambda m: block, s, count=1, flags=re.S)
    else:
        i = s.index('</head>'); new = s[:i] + block + s[i:]
    if new != s: open(p, 'w', encoding='utf-8').write(new); return True
    return False

def build(j, news, boards):
    """j: what public_wtc gives (None keeps the match data as it is); news: list of items; boards: from daily.core()."""
    n = 0
    if j and isinstance(j.get('matches'), list):
        n += put('wtc-upcoming.html', graph(events(j['matches'], False, boards)))
        n += put('wtc-results.html', graph(events(j['matches'], True, boards)))
    if news: n += put('news.html', graph(articles(news)))
    flags = {b['code']: b.get('flag') for b in boards}
    n += put('boards.html', graph([team(b['code'], b['display'], None, flags) for b in boards]))
    return n

REQUIRED = {'SportsEvent': ['name', 'startDate', 'location', 'competitor', 'eventStatus'], 'NewsArticle': ['headline', 'datePublished', 'image', 'author', 'publisher'],
            'SportsTeam': ['name', 'sport'], 'SportsOrganization': ['name', 'url', 'logo'], 'Organization': ['name', 'url'], 'BreadcrumbList': ['itemListElement']}
def check(path):
    """problems with the JSON-LD of one page (empty list when all is well)"""
    s = open(path, encoding='utf-8').read(); bad = []
    for m in re.finditer(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', s, re.S):
        try: d = json.loads(m.group(1))
        except Exception as e: bad.append('JSON-LD is not valid JSON: %s' % e); continue
        if d.get('@context') not in ('https://schema.org', 'http://schema.org'): bad.append('JSON-LD without @context schema.org')
        for o in d.get('@graph', [d]):
            t = o.get('@type')
            for k in REQUIRED.get(t, []):
                if k not in o: bad.append('%s without %s' % (t, k))
            for k in ('startDate', 'endDate', 'datePublished'):
                if k in o:
                    try: datetime.datetime.fromisoformat(o[k])
                    except Exception: bad.append('%s %s is not a date' % (t, k))
    return bad

if __name__ == '__main__':
    import importlib.util
    spec = importlib.util.spec_from_file_location('daily_core', os.path.join(ROOT, 'tools', 'daily.py'))
    src = open(os.path.join(ROOT, 'tools', 'daily.py'), encoding='utf-8').read().replace('\nmain()\n', '\n')
    g = {'__file__': os.path.join(ROOT, 'tools', 'daily.py'), '__name__': 'daily_core'}; exec(compile(src, 'daily.py', 'exec'), g)
    _, _, boards = g['core']()
    j = json.load(open(sys.argv[sys.argv.index('--wtc-json') + 1], encoding='utf-8')) if '--wtc-json' in sys.argv else None
    news = json.load(open(os.path.join(ROOT, 'tools', 'news-cache.json'), encoding='utf-8'))
    print('structured data: %d page(s) changed' % build(j, news, boards))
