#!/usr/bin/env python3
"""Search engine tags for the public pages: title, description, Open Graph, Twitter, breadcrumb data,
and noindex for pages that must not be in search. Safe to run again and again.
Run after tools/build.py:   python3 tools/seo.py
"""
import re, os, json, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://handcricket-ihcc.github.io/'
# page: (title, description, breadcrumb name). Titles about 50 to 60 letters, descriptions 120 to 160.
PAGES = {
 'boards': ('Hand Cricket Member Boards and Squad Lists - IHCC',
   'The 12 Member Boards of the International Hand Cricket Council: leaders, Captains, squad lists, announcements and channels of each Hand Cricket board.', 'Boards'),
 'elections': ('IHCC Elections, Results and Voting Members',
   'Results, voting members, turnout and how elections work in the International Hand Cricket Council (IHCC), including the Core Committee elections.', 'Elections'),
 'core': ('IHCC Core Committee: Chairman, Secretary, CEO and CFO',
   'Meet the IHCC Core Committee: the Chairman, Deputy Chairman, General Secretary, CEO, CFO and Women\'s Director, with their duties and terms of office.', 'Core Committee'),
 'news': ('IHCC News and Official Announcements',
   'Official announcements, notices and news of the International Hand Cricket Council (IHCC) and its Member Boards.', 'News'),
 'series': ('Hand Cricket Series and Fixtures - IHCC',
   'Upcoming and running Hand Cricket series between IHCC Member Boards, with dates, boards, captains, officials and broadcast details.', 'Series'),
 'wtc': ('Hand Cricket World Test Championship - IHCC',
   'The IHCC World Test Championship: 12 Member Boards in two groups, 3 Tests against every board of the group, one points table and a final of 5 Tests.', 'World Test Championship'),
 'wtc-table': ('World Test Championship Points Table - IHCC',
   'The live points table of the IHCC World Test Championship: rank, group, played, won, lost, drawn, tied and points of all 12 boards.', 'WTC Points Table'),
 'wtc-upcoming': ('World Test Championship Upcoming Matches - IHCC',
   'The upcoming Tests of the IHCC World Test Championship with the date and time in Pakistan time and in your own time.', 'WTC Upcoming Matches'),
 'wtc-results': ('World Test Championship Completed Matches - IHCC',
   'Every completed Test of the IHCC World Test Championship with the result and the scores, the newest first.', 'WTC Completed Matches'),
 'wtc-series': ('World Test Championship Series Results - IHCC',
   'The result of each pair of boards in the IHCC World Test Championship, showing who won each series of three Tests.', 'WTC Series Results'),
 'wtc-groups': ('World Test Championship Groups - IHCC',
   'Group A and Group B of the IHCC World Test Championship, and which boards play each other.', 'WTC Groups'),
 'wtc-rules': ('World Test Championship Rules - IHCC',
   'The rules of the IHCC World Test Championship: points, tie-break, the final, how a series is arranged and how results are corrected.', 'WTC Rules'),
 'constitution': ('IHCC Constitution: Rules of the Hand Cricket Council',
   'Read the Constitution of the International Hand Cricket Council (IHCC): boards, Directors, elections, discipline and money. In force from 3 December 2026.', 'Constitution'),
 'rulebook': ('IHCC Rule Book: Squads, Badges, Elections, Discipline',
   'The IHCC Rule Book: detailed rules for squads, display names, badges, elections, complaints, sanctions, fees and series. In force from 3 December 2026.', 'Rule Book'),
 'playing-regulations': ('IHCC Playing Regulations: Hand Cricket Match Rules',
   'The IHCC Playing Regulations: how Hand Cricket matches are played in T20, ODI and Test, with batting, bowling, points, timer and match procedures.', 'Playing Regulations'),
 'playing-regulations-roman-urdu': ('IHCC Playing Regulations in Roman Urdu - IHCC',
   'The IHCC Playing Regulations in Roman Urdu, to help understand the rules of play. The English text is the official one and is followed if there is a difference.', 'Playing Regulations (Roman Urdu)'),
 'playing-regulations-urdu': ('IHCC Playing Regulations in Urdu - IHCC',
   'The IHCC Playing Regulations in Urdu, to help understand the rules of play. The English text is the official one and is followed if there is a difference.', 'Playing Regulations (Urdu)'),
 'playing-regulations-hindi': ('IHCC Playing Regulations in Hindi - IHCC',
   'The IHCC Playing Regulations in Hindi, to help understand the rules of play. The English text is the official one and is followed if there is a difference.', 'Playing Regulations (Hindi)'),
 'faq': ('IHCC FAQ: Questions and Answers in English and Roman Urdu',
   'Answers to common questions about IHCC in English and Roman Urdu: Member Boards, players, swaps, voting, elections, complaints, money and match rules.', 'FAQ'),
 'privacy': ('Privacy and Data Notice - IHCC',
   'What information IHCC keeps about players and leaders, who can see it, how Google sign-in is used, and how to ask for your data to be removed.', 'Privacy'),
 'accessibility': ('Accessibility Statement - IHCC',
   'How the IHCC website works with screen readers, keyboards and large text, what is not perfect yet, and how to report an accessibility problem.', 'Accessibility'),
 'contact': ('Contact IHCC - International Hand Cricket Council',
   'Contact the International Hand Cricket Council (IHCC) by email for questions, complaints, accessibility problems and information about Member Boards.', 'Contact'),
}
NOINDEX = ['board-manage', '404']
def esc(s): return html.escape(s, quote=True)
def rd(f): return open(os.path.join(ROOT, f + '.html'), encoding='utf-8').read()
def wr(f, s): open(os.path.join(ROOT, f + '.html'), 'w', encoding='utf-8').write(s)
def setmeta(s, attr, key, val):
    pat = re.compile(r'<meta %s="%s" content="[^"]*">' % (attr, re.escape(key)))
    tag = '<meta %s="%s" content="%s">' % (attr, key, esc(val))
    if pat.search(s): return pat.sub(lambda m: tag, s, 1)
    return None
def main():
    for f, (title, desc, crumb) in PAGES.items():
        s = rd(f)
        s = re.sub(r'<title>.*?</title>', lambda m: '<title>%s</title>' % esc(title), s, count=1, flags=re.S)
        for attr, key, val in (('name', 'description', desc), ('property', 'og:title', title), ('property', 'og:description', desc)):
            r = setmeta(s, attr, key, val)
            if r is None: raise SystemExit('%s: missing %s' % (f, key))
            s = r
        # twitter title and description (added once, then replaced)
        for key, val in (('twitter:title', title), ('twitter:description', desc)):
            r = setmeta(s, 'name', key, val)
            if r is None:
                s = s.replace('<meta name="twitter:card"', '<meta name="%s" content="%s">\n<meta name="twitter:card"' % (key, esc(val)), 1)
            else: s = r
        # breadcrumb data
        ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "IHCC", "item": SITE},
            {"@type": "ListItem", "position": 2, "name": crumb, "item": SITE + f}]}
        block = '<script type="application/ld+json" id="ld-bc">\n%s\n</script>\n' % json.dumps(ld, separators=(',', ':'))
        if 'id="ld-bc"' in s: s = re.sub(r'<script type="application/ld\+json" id="ld-bc">.*?</script>\n', lambda m: block, s, count=1, flags=re.S)
        else: s = s.replace('<meta property="og:type"', block + '<meta property="og:type"', 1)
        wr(f, s)
    for f in NOINDEX:
        s = rd(f)
        if 'name="robots"' not in s:
            s = s.replace('<meta name="viewport"', '<meta name="robots" content="noindex, nofollow">\n<meta name="viewport"', 1)
            wr(f, s)
    print('seo: %d pages tagged, %d noindex' % (len(PAGES), len(NOINDEX)))
main()
