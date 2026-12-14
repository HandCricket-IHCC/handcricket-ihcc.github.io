#!/usr/bin/env python3
"""Makes the 7 public World Test Championship pages from series.html (same bar, hero and footer).
Run:  python3 tools/mkwtc.py   then   python3 tools/nav.py && python3 tools/seo.py
Safe to run again: it rewrites the pages. The content is drawn by p-wtc-page.js."""
import re, os, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = open(os.path.join(ROOT, 'series.html'), encoding='utf-8').read()
PAGES = [
 ('wtc', 'hub', 'IHCC World Test Championship', 'World Test Championship', 'The Hand Cricket World Test Championship: 12 Member Boards in two groups, one points table and a final of 5 Tests. Times are Pakistan time (PKT).'),
 ('wtc-table', 'table', 'Points table', 'World Test Championship Points Table', 'Rank, group, played, won, lost, drawn, tied and points of every board.'),
 ('wtc-upcoming', 'upcoming', 'Upcoming matches', 'World Test Championship Upcoming Matches', 'The Tests that are still to be played.'),
 ('wtc-results', 'results', 'Completed matches', 'World Test Championship Completed Matches', 'Every Test that has a result.'),
 ('wtc-series', 'series', 'Series results', 'World Test Championship Series Results', 'The result of each pair of boards.'),
 ('wtc-groups', 'groups', 'Groups', 'World Test Championship Groups', 'Group A and Group B, and who plays whom.'),
 ('wtc-rules', 'rules', 'Rules', 'World Test Championship Rules', 'Points, tie-break, the final and how a series is arranged.'),
]
E=html.escape
for name, key, h1, title, lede in PAGES:
    s = T
    s = re.sub(r'<title>.*?</title>', '<title>%s - IHCC</title>' % E(title), s, count=1, flags=re.S)
    s = re.sub(r'(<meta name="description" content=")[^"]*"', lambda m: m.group(1) + E(lede, quote=True) + '"', s, count=1)
    s = s.replace('https://handcricket-ihcc.github.io/series', 'https://handcricket-ihcc.github.io/' + name)
    # hero
    s = re.sub(r'<h1>Series</h1>', '<h1>%s</h1>' % E(h1 if key != 'hub' else 'World Test Championship'), s, count=1)
    s = re.sub(r'<p class="lede">.*?</p>', '<p class="lede">%s</p>' % E(lede), s, count=1, flags=re.S)
    # main
    main = '''<main id="main" class="wrap wide sp wtc" tabindex="-1" data-wtc="%s">
  <p class="msg" id="wtMsg" role="status" tabindex="-1">Loading the World Test Championship.</p>
  <div id="wtBox"></div>
</main>''' % key
    s = re.sub(r'<main id="main".*?</main>', lambda m: main, s, count=1, flags=re.S)
    s = s.replace('<link rel="stylesheet" href="p-series.css?v=d0077602">', '<link rel="stylesheet" href="p-series.css?v=d0077602">\n<link rel="stylesheet" href="p-wtc.css?v=00000000">')
    s = s.replace('<script src="p-series-page.js?v=40a19b8a"></script>', '<script src="ihcc-cal.js?v=00000000"></script>\n<script src="ihcc-print.js?v=00000000"></script>\n<script src="p-wtc-page.js?v=00000000"></script>')
    open(os.path.join(ROOT, name + '.html'), 'w', encoding='utf-8').write(s)
print('wtc: %d pages written' % len(PAGES))
