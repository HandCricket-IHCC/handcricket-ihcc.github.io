#!/usr/bin/env python3
"""Search index for the "Search IHCC" box (14 Dec 2026): search-index.json.
Fields: g kind (b board, r rule, q question, n news, p page), n the line shown, u the address, k more words to search,
l the document's name and x the clause number (a rule is found by its name only together with other words, so
"constitution" finds the Constitution page and "constitution 5.1" finds clause 5.1).
It lists every clause of the Constitution, the Rule Book and the Playing Regulations, every FAQ question,
the Member Boards, the news on the News page and the main pages, each with the one line that is shown as a link.
Players are not in it: the box asks the database for players (public_player_search), as before.
Run by tools/build.py and tools/daily.py, and by hand:   python3 tools/searchindex.py
tools/check.py fails when search-index.json is out of date."""
import os, re, json, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'search-index.json')
NEWS = os.path.join(ROOT, 'tools', 'news-cache.json')  # the news as the News page shows it, saved by tools/daily.py
DOCS = [('constitution', 'Constitution', 'c-'), ('rulebook', 'Rule Book', 'r-'), ('playing-regulations', 'Playing Regulations', 'r-')]
PAGES = [('/', 'Home', 'home page, welcome, about IHCC, match centre'), ('/boards', 'Member Boards and squads', 'boards, squads, teams, join a board'),
         ('/series', 'Series', 'series, fixtures, approved series, captains, officials'), ('/wtc', 'World Test Championship', 'wtc, world test championship, test'),
         ('/wtc-table', 'WTC points table', 'wtc, points table, standings, rank'), ('/wtc-upcoming', 'WTC upcoming matches', 'wtc, fixtures, schedule, upcoming matches, calendar'),
         ('/wtc-results', 'WTC completed matches', 'wtc, results, scores'), ('/wtc-series', 'WTC series results', 'wtc, series results'),
         ('/wtc-groups', 'WTC groups', 'wtc, group a, group b'), ('/wtc-rules', 'WTC rules', 'wtc, rules, points, tie-break, final'),
         ('/news', 'News and announcements', 'news, announcements, updates'), ('/elections', 'Elections and results', 'elections, voting, results, voters'),
         ('/core', 'Core Committee', 'core committee, chairman, deputy chairman, general secretary, ceo, cfo, women\'s director'),
         ('/constitution', 'Constitution', 'constitution, articles, clauses, law'), ('/rulebook', 'Rule Book', 'rule book, rules, detailed rules'),
         ('/playing-regulations', 'Playing Regulations', 'playing regulations, match rules, how to play'), ('/faq', 'FAQ, questions and answers', 'faq, questions, answers, help'),
         ('/privacy', 'Privacy and data notice', 'privacy, data, information, google sign-in'), ('/accessibility', 'Accessibility statement', 'accessibility, screen reader, talkback, nvda, text size'),
         ('/contact', 'Help and contact', 'contact, email, help, complaint'), ('/keyboard-shortcuts', 'Keyboard shortcuts', 'keyboard shortcuts, alt keys'),
         ('/complaint', 'Make a complaint', 'complaint, report, discipline'), ('/register', 'Register as a player', 'register, join, sign up'),
         ('/directors-result', 'Directors\' Election result', 'directors election result, ceo, cfo, women\'s director')]

def text(s):
    s = re.sub(r'<[^>]+>', ' ', s); s = html.unescape(s)
    return re.sub(r'\s+', ' ', s).strip()
def short(s, n=120):
    if len(s) <= n: return s
    cut = s[:n].rsplit(' ', 1)[0]; return cut.rstrip(',;:') + '...'
def read(name): return open(os.path.join(ROOT, name + '.html'), encoding='utf-8').read()

def boards():
    s = open(os.path.join(ROOT, 'ihcc-core.js'), encoding='utf-8').read()
    out = []
    for name, code, disp, join, act in re.findall(r'\{ name: "([^"]+)", code: "([^"]+)", display: "([^"]+)", join: "([^"]+)", active: (true|false) \}', s):
        if act != 'true': continue
        out.append({'g': 'b', 'n': '%s (%s)' % (disp, code), 'u': '/board?board=' + code, 'k': ' '.join([disp, name, join, code])})
    return out

def docs():
    out = []
    for page, label, pre in DOCS:
        s = read(page)
        for m in re.finditer(r'<p class="cl" id="(%s[0-9-]+)"><span class="num">([^<]+)</span>(.*?)</p>' % re.escape(pre), s, re.S):
            t = text(m.group(3))
            out.append({'g': 'r', 'n': '%s %s: %s' % (label, m.group(2), short(t)), 'u': '/%s#%s' % (page, m.group(1)), 'l': label, 'x': m.group(2), 'k': short(t, 420)})
        for m in re.finditer(r'<h[23] id="((?:art|ch|part)-[0-9]+)">(.*?)</h[23]>', s, re.S):
            t = text(m.group(2)); out.append({'g': 'r', 'n': '%s, %s' % (label, t), 'u': '/%s#%s' % (page, m.group(1)), 'l': label, 'k': t})
    return out

def faq():
    out = []; s = read('faq')
    for m in re.finditer(r'<details class="fq" id="([^"]+)"([^>]*)>\s*<summary><span class="qe">(.*?)</span>(?:<span class="qu">(.*?)</span>)?</summary>(.*?)</details>', s, re.S):
        qe, qu = text(m.group(3)), text(m.group(4) or ''); body = text(m.group(5))
        k = re.search(r'data-k="([^"]*)"', m.group(2)); k = html.unescape(k.group(1)) if k else ''
        out.append({'g': 'q', 'n': qe, 'u': '/faq#' + m.group(1), 'k': short(' '.join([qu, k, body]), 420)})
    return out

def news(items=None):
    out = []
    if items is None and os.path.exists(NEWS):
        try: items = json.load(open(NEWS, encoding='utf-8'))
        except Exception: items = None
    if items is None:
        s = read('news'); items = []
        for m in re.finditer(r'<article class="news">\s*<h3>(.*?)</h3>\s*<time datetime="([0-9-]+)">.*?</time>(.*?)</article>', s, re.S):
            items.append({'title': text(m.group(1)), 'published_on': m.group(2), 'body': text(m.group(3))})
    for n in items:
        t = text(n.get('title', '')); d = n.get('published_on', '')
        out.append({'g': 'n', 'n': '%s, %s' % (t, nice(d)), 'u': '/news#' + news_id(d, t), 'k': short(text(n.get('body', '')), 300)})
    return out

MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
def nice(d):
    m = re.match(r'(\d{4})-(\d{2})-(\d{2})', d or '')
    return '%d %s %s' % (int(m.group(3)), MONTHS[int(m.group(2)) - 1], m.group(1)) if m else d
def news_id(date, title):
    """the id of a news item on the News page (the same rule as p-news.js)"""
    slug = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')[:40].strip('-')
    return 'n-%s-%s' % (date, slug)

def pages():
    return [{'g': 'p', 'n': n, 'u': u, 'k': k} for u, n, k in PAGES]

def build():
    data = {'v': 1, 'items': boards() + docs() + faq() + news() + pages()}
    t = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
    old = open(OUT, encoding='utf-8').read() if os.path.exists(OUT) else None
    if old != t: open(OUT, 'w', encoding='utf-8').write(t); return True
    return False

if __name__ == '__main__':
    print('search index changed: %s' % build())
