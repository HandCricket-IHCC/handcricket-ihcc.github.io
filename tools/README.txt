IHCC site tools. Run them from the main folder of the repository.

tools/build.py   Makes constitution.html, rulebook.html and the two draft .txt files from the texts in tools/masters (constitution.txt, rb1.txt, rb2.txt). Edit a master, then run it.
tools/stamp.py   Puts a fingerprint in every ?v= of a .js or .css link. Run it after every change of a script or style file, before pushing.
tools/check.py   The automatic test. GitHub Actions runs it on every push (file .github/workflows/check.yml). Run it yourself before pushing.

Order for a text change: edit tools/masters, python3 tools/build.py, python3 tools/stamp.py, python3 tools/check.py, push.
buildfaq.py: python3 tools/buildfaq.py rebuilds the question list in faq.html from tools/faq/*.txt (format: @topic, @q, Q/QU/A/AU/K).
seo.py: search engine tags (titles, descriptions, social tags, breadcrumbs, noindex); runs inside build.py. sitemap.py: rewrites sitemap.xml from the public pages and git dates; run it before a push.
nav.py: writes the main menu and the footer Explore list into every page (the menu lives only in that file). Runs inside build.py.
ihcc-load.js: one shared way to load data on a page (Loading line, plain error sentence, Try again button, retry when internet returns). Page scripts call IHCCLoad.run; check.py makes sure pages load it first.
ihcc-errors.js: one place that turns any error into a plain sentence (window.IHCCErr.text). Page scripts call it; check.py makes sure pages load it first.

check.py extra checks (30 Nov 2026): duplicate ids; for/aria-labelledby/aria-describedby/aria-controls pointing to a missing id; form fields with no label; buttons and links with no name; local scripts and styles without ?v= (files with a version number in the name are exempt); headings that skip a level.

Shared files (added 30 Nov 2026)
tokens.css: the ONE place for colours, shadows and site fonts. Every page loads it first. Change a colour there only.
ihcc-core.js: the Supabase address and key (IHCC.URL, IHCC.KEY, IHCC.rpcUrl) and the small helpers many scripts used to copy (el, when, fmtDate, fmtTime, pf, ask, errText, netCheck, say). Loaded before every page script; check.py fails if the order is wrong.
New page: add the tokens.css link before the other stylesheets and ihcc-core.js before the first p-/ihcc- script.

Smoke test and rollback
- python3 tools/smoke.py    opens every page in a browser and reports script errors (needs playwright)
- tools/ROLLBACK.txt        how to go back after a bad change (git revert, about 2 minutes)

Added 14 Dec 2026
- desk.css: the one design system of the work pages (desks, discipline, Core Committee sign-in, admin, election admin, nominations): compact header, the four button types (primary, alt/secondary, quiet, danger), status badges Overdue / Due soon / Open (IHCC.badge, IHCC.dueState). Load it last.
- ihcc-core.js: IHCC.sb() gives the one Supabase client of a page (PKCE Google sign-in); IHCC.when shows Pakistan time with "PKT"; IHCC.signedIn, IHCC.guard (busy guard against a double tap); IHCC.ask(question, yes, no, { danger: true }) puts the safe button first.
- sw.js: offline copies of home, Constitution, Rule Book, Playing Regulations (4 languages) and FAQ; menu.js registers it and shows the "You are offline" line. Live data pages are never cached.
- tokens.css "Touch targets" block, and check.py fails when a style file makes a button, field or stand-alone link smaller than 44 pixels.
- sql/: database changes written down for review. A file there is applied only after the owner says yes.

Added 14 Dec 2026 (round 2)
- Text size switch in the footer (menu.js, js-flag.js, tokens.css). Every text size in a style file must be in rem:
  python3 tools/rem.py turns px into rem, and check.py fails when a px text size comes back.
- Search IHCC (p-search.js, search.css) on the home page, the Member Boards page and the "Page not found" page. It asks the
  database for players and searches search-index.json for boards, clauses, FAQ, news and pages.
  tools/searchindex.py makes the index (build.py and daily.py run it; check.py fails when it is out of date).
- tools/daily.py and the GitHub Action .github/workflows/daily.yml (every day, 00:30 PKT): WhatsApp share pages b/<board>,
  preview pictures share/*.png (tools/shareimg.py, flags drawn with rsvg-convert on GitHub), match calendars calendar/*.ics,
  the saved news tools/news-cache.json and the search index. It uses the public key only; no secret.
- ihcc-core.js: IHCC.shareButton (Share with the phone's share sheet, or "Link copied."), IHCC.copyText, IHCC.plainDetail
  (history details as sentences), IHCC.boardSlug and the SLUG list of board web names.
- ihcc-cal.js: the "in your calendar" box (WTC home, upcoming matches, each board page).
- p-404.js: old and common addresses go to the right page; otherwise the page shows the address that was opened.
