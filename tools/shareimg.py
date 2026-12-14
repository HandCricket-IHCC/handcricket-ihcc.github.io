#!/usr/bin/env python3
"""WhatsApp and social preview pictures (14 Dec 2026), 1200 x 630 pixels, in the look of share.png.
  share/board-<name>.png   one for each active Member Board: board colour, IHCC emblem, the board's name and its flag
  share/wtc-table.png      World Test Championship points table
  share/constitution.png   the IHCC Constitution
Called by tools/daily.py (GitHub Action, every day). Needs Pillow. The flag is drawn only where the program
rsvg-convert is installed (the GitHub Action installs it); without it a board picture has no flag and is made again,
with the flag, the next time the Action runs. share/images.json remembers how each picture was made, so a picture
that is already right is not made again (no needless changes in git)."""
import os, json, shutil, subprocess, tempfile
import math
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'share')
DESIGN = 2  # change this number to make every picture again after a change of the design below
W, H, S = 1200, 630, 2  # drawn at double size, then made smaller, for smooth edges
GOLD, CREAM, DARK, MID = (232, 201, 122), (244, 227, 176), (12, 46, 33), (27, 94, 67)

def font(weight, size):
    names = {600: 'barlow-condensed-latin-600-normal.woff2', 700: 'barlow-condensed-latin-700-normal.woff2'}
    try: return ImageFont.truetype(os.path.join(ROOT, names[weight]), size * S)
    except Exception:
        for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
            if os.path.exists(f): return ImageFont.truetype(f, int(size * S * .82))
        return ImageFont.load_default()

def hexrgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def mix(a, b, t): return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))

def background(colour):
    top, bottom = (16, 48, 36), (20, 80, 52)  # the green of share.png
    im = Image.new('RGB', (W * S, H * S), top); d = ImageDraw.Draw(im)
    for y in range(H * S):
        d.line([(0, y), (W * S, y)], fill=mix(top, bottom, y / (H * S)))
    for i, x in enumerate(range(0, W * S, 112 * S)):  # soft stripes, as on share.png
        if i % 2 == 0:
            ov = Image.new('RGB', (56 * S, H * S), (255, 255, 255)); im.paste(Image.blend(im.crop((x, 0, x + 56 * S, H * S)), ov, .035), (x, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 20 * S, H * S], fill=colour)               # the board's colour down the left side
    d.rectangle([0, (H - 26) * S, W * S, H * S], fill=colour)      # and along the bottom
    d.rectangle([0, (H - 8) * S, W * S, H * S], fill=GOLD)
    return im

def emblem(d, x, y, r):
    x, y, r = x * S, y * S, r * S
    d.ellipse([x - r, y - r, x + r, y + r], fill=DARK, outline=GOLD, width=7 * S)
    rr = r * .86
    for a in range(0, 360, 6):  # dotted ring
        import math
        px, py = x + rr * math.cos(math.radians(a)), y + rr * math.sin(math.radians(a))
        d.ellipse([px - 1.6 * S, py - 1.6 * S, px + 1.6 * S, py + 1.6 * S], fill=GOLD)
    br = r * .55; by = y - r * .08
    d.ellipse([x - br, by - br, x + br, by + br], fill=MID, outline=CREAM, width=4 * S)
    for side in (-1, 1):  # the two seams
        cx = x + side * br * 1.55
        d.arc([cx - br * 1.1, by - br * .95, cx + br * 1.1, by + br * .95], 180 - 38 if side > 0 else -38, 180 + 38 if side > 0 else 38, fill=CREAM, width=4 * S)
        for k in range(-3, 4):  # stitches across the seam
            a = math.radians((180 if side > 0 else 0) + k * 10)
            sx, sy = cx + br * 1.1 * math.cos(a), by + br * .95 * math.sin(a)
            d.line([(sx - side * 7 * S, sy), (sx + side * 3 * S, sy)], fill=CREAM, width=3 * S)
    lw, lh = r * 1.2, r * .34; ly = y + r * .52
    d.rounded_rectangle([x - lw / 2, ly, x + lw / 2, ly + lh], radius=8 * S, fill=GOLD)
    f = font(700, int(r / S * .27)); t = 'IHCC'
    bb = d.textbbox((0, 0), t, font=f)
    d.text((x - (bb[2] - bb[0]) / 2 - bb[0], ly + (lh - (bb[3] - bb[1])) / 2 - bb[1]), t, font=f, fill=DARK)

def spaced(d, xy, text, f, fill, gap):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=f, fill=fill); x += d.textlength(ch, font=f) + gap * S

def fit(d, text, weight, size, width, lines=2):
    while size > 30:
        f = font(weight, size); words = text.split(); rows = [[]]
        for w in words:
            trial = ' '.join(rows[-1] + [w])
            if rows[-1] and d.textlength(trial, font=f) > width * S: rows.append([w])
            else: rows[-1].append(w)
        if len(rows) <= lines: return f, [' '.join(r) for r in rows], size
        size -= 4
    return font(weight, size), [text], size

def chip(d, x, y, text, f):
    w = d.textlength(text, font=f) + 52 * S
    d.rounded_rectangle([x, y, x + w, y + 66 * S], radius=14 * S, outline=(205, 214, 208), width=3 * S)
    bb = d.textbbox((0, 0), text, font=f)
    d.text((x + 26 * S, y + (66 * S - (bb[3] - bb[1])) / 2 - bb[1]), text, font=f, fill=(255, 255, 255))
    return x + w + 18 * S

def flag_png(svg):
    exe = shutil.which('rsvg-convert')
    if not exe or not os.path.exists(svg): return None
    tmp = tempfile.mktemp(suffix='.png')
    try:
        subprocess.run([exe, '-w', str(132 * S), '-h', str(99 * S), '-o', tmp, svg], check=True, capture_output=True)
        return Image.open(tmp).convert('RGBA')
    except Exception: return None
    finally:
        try: os.remove(tmp)
        except OSError: pass

def card(path, colour, kicker, title, chips, flag=None):
    im = background(colour); d = ImageDraw.Draw(im)
    emblem(d, 205, 222, 124)
    spaced(d, (388 * S, 102 * S), kicker.upper(), font(600, 30), GOLD, 7)
    f, rows, size = fit(d, title, 700, 88, 740)
    y = 150 * S
    for r in rows:
        d.text((384 * S, y), r, font=f, fill=(255, 255, 255)); y += int(size * 1.08 * S)
    x, cy = 80 * S, 470 * S
    if flag is not None:
        fx = flag.resize((132 * S, 99 * S))
        frame = Image.new('RGBA', (fx.width + 8 * S, fx.height + 8 * S), (255, 255, 255, 255))
        im.paste(frame, (x, cy - 16 * S), frame); im.paste(fx, (x + 4 * S, cy - 12 * S), fx)
        x += frame.width + 24 * S
    cf = font(600, 31)
    for c in chips: x = chip(d, x, cy, c, cf)
    im = im.resize((W, H), Image.LANCZOS)
    im.save(path, optimize=True)

def make(boards):
    """boards: list of dicts with slug, display, colour (#rrggbb), flag (file name without .svg). Returns names made."""
    os.makedirs(OUT, exist_ok=True)
    mf = os.path.join(OUT, 'images.json')
    try: state = json.load(open(mf, encoding='utf-8'))
    except Exception: state = {}
    can_flag = bool(shutil.which('rsvg-convert')); made = []
    jobs = []
    for b in boards:
        jobs.append(('board-%s.png' % b['slug'], {'design': DESIGN, 'title': b['display'], 'colour': b['colour'], 'flag': can_flag and bool(b.get('flag'))},
                     lambda p, b=b: card(p, hexrgb(b['colour']), 'IHCC Member Board', b['display'], ['Leaders', 'Squad', 'Matches'],
                                         flag_png(os.path.join(ROOT, 'flags', b['flag'] + '.svg')) if b.get('flag') else None)))
    jobs.append(('wtc-table.png', {'design': DESIGN}, lambda p: card(p, (212, 165, 55), 'IHCC World Test Championship', 'Points Table', ['12 Member Boards', 'Two groups', 'Updated after every Test'])))
    jobs.append(('constitution.png', {'design': DESIGN}, lambda p: card(p, (27, 94, 67), 'International Hand Cricket Council', 'The IHCC Constitution', ['In force from 3 December 2026', 'Boards, elections, discipline'])))
    for name, want, fn in jobs:
        p = os.path.join(OUT, name)
        have = state.get(name)
        # a picture that already has its flag is kept when this computer cannot draw flags
        if os.path.exists(p) and have and (have == want or (have.get('flag') and not want.get('flag') and dict(have, flag=False) == want)): continue
        fn(p); state[name] = want; made.append(name)
    keep = set(n for n, _, _ in jobs)
    for n in list(state):
        if n not in keep: state.pop(n)
    json.dump(state, open(mf, 'w', encoding='utf-8'), indent=1, sort_keys=True); open(mf, 'a').write('\n')
    return made
