#!/usr/bin/env python3
"""Smoke test: opens every page in a real browser and reports script errors.
Run from the repo root:  python3 tools/smoke.py
Needs: pip install playwright (and a Chrome/Chromium). Network calls to the database are blocked on purpose,
so a page that shows "Try again" is fine; a page with a script error or no heading is not.
Exit code 0 = all pages fine, 1 = a problem was found."""
import asyncio, glob, os, shutil, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8799

def chrome():
    for c in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", shutil.which("google-chrome") or "", shutil.which("chromium") or ""):
        if c and os.path.exists(c):
            return c
    return None

async def main():
    try:
        from playwright.async_api import async_playwright
    except ImportError:
        print("playwright is not installed (pip install playwright)"); return 1
    pages = sorted(os.path.basename(x) for x in glob.glob(os.path.join(ROOT, "*.html")))
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    bad = 0
    try:
        async with async_playwright() as p:
            kw = {"args": ["--no-sandbox"]}
            if chrome(): kw["executable_path"] = chrome()
            b = await p.chromium.launch(**kw)
            ctx = await b.new_context(viewport={"width": 430, "height": 900})
            await ctx.route("**/*supabase.co/**", lambda r: r.abort())   # no real database in a test
            for pg in pages:
                page = await ctx.new_page(); problems = []
                page.on("pageerror", lambda e, pr=problems: pr.append("script error: " + str(e)[:140]))
                try:
                    await page.goto("http://localhost:%d/%s" % (PORT, pg), wait_until="load", timeout=15000)
                    await page.wait_for_timeout(800)
                    h = await page.evaluate("document.querySelectorAll('h1').length")
                    if h < 1: problems.append("no h1 heading")
                except Exception as e:
                    problems.append("did not open: " + str(e)[:80])
                print(("PROBLEM " if problems else "ok      ") + pg + ("  " + "; ".join(problems) if problems else ""))
                bad += 1 if problems else 0
                await page.close()
            await b.close()
    finally:
        srv.terminate()
    print("\n%d of %d pages have a problem." % (bad, len(pages)) if bad else "\nSmoke test passed: %d pages." % len(pages))
    return 1 if bad else 0

sys.exit(asyncio.run(main()))
