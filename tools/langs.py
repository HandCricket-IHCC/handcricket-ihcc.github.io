"""Translations of the Playing Regulations: Roman Urdu, Urdu and Hindi.
The English master (tools/masters/playing.txt) is the only official text. Each translation is a line-by-line copy of it in
tools/masters/playing.<name>.txt: same lines, same rule numbers, same order. check_parallel() fails if any line is missing or
out of order, so a translation can never drift from the English without the build saying so.
Used by tools/build.py. Words such as wicket, over, striker, walkover stay in English in every translation.
"""
import re, csv, io

PARTS = [  # key, file name part, page, label shown in the switcher
    ('en', None, 'playing-regulations', 'English', 'en'),
    ('ru', 'roman-urdu', 'playing-regulations-roman-urdu', 'Roman Urdu', 'en'),
    ('ur', 'urdu', 'playing-regulations-urdu', 'اردو', 'ur'),
    ('hi', 'hindi', 'playing-regulations-hindi', 'हिंदी', 'hi'),
]

EN_UI = dict(code='en', chapter='Chapter', prev='Previous', next='Next', back='Back to contents', contents='Contents',
    find='Find a clause', search_label='Search the text', search_btn='Search',
    jump_label='Go to clause number, for example 8.19', go='Go', copy='Copy link')

LANGS = {
 'ru': dict(code='ru', slug='roman-urdu', page='playing-regulations-roman-urdu', name='Roman Urdu', htmllang=None, dir=None,
    title='IHCC Playing Regulations in Roman Urdu',
    desc='The IHCC Playing Regulations in Roman Urdu, to help understand the rules of play. The English text is the official one and is followed if there is a difference.',
    lede='Roman Urdu version, for understanding only. The English text is the official one.',
    chapter='Chapter', prev='Pichla', next='Agla', back='Fehrist par wapas', contents='Fehrist',
    find='Rule talash karein', search_label='Matan mein talash karein', search_btn='Talash',
    jump_label='Rule number par jayein, maslan 8.3', go='Jayein', copy='Link copy karein',
    box_h='3 December 2026 se laagu',
    box_p='Playing Regulations 3 December 2026 se laagu hain, Constitution aur Rule Book ke saath.',
    notice='Yeh Roman Urdu nuskha sirf samajhne ke liye hai. Maayari aur asli nuskha English ka hai. Agar koi farq ho to English maana jayega.',
    dl_this='Is nuskhe ko plain text file mein download karein', dl_en='English text file (maayari nuskha)',
    dl_csv='Chaaron zabanon ki aik CSV file download karein (English, Roman Urdu, Urdu, Hindi)',
    dl_h='Download', sw_label='Is page ko in zabanon mein parhein',
    other='Rule Book parhein',
    strings=dict(clause='Rule', min2='Kam az kam 2 harf likhein.', none='{q} ke liye kuch nahi mila.', res1='1 nateeja.', resN='{n} nateeje.',
      more=' Pehle {n} dikha rahe hain. Mazeed lafz likh kar talash tang karein.', badnum='Rule number likhein, jaise 8.3.',
      nonum='Is document mein rule {num} nahi hai.', moved='Rule {num} par aa gaye.', copied='Rule {num} ka link copy ho gaya.',
      copyfail='Copy nahi ho saka. Link yeh hai: {link}', copy='Link copy karein', copyaria='Rule {num} ka link copy karein',
      dock='Page ke shortcuts', dockToc='Fehrist', dockTop='Upar')),
 'ur': dict(code='ur', slug='urdu', page='playing-regulations-urdu', name='اردو', htmllang='ur', dir='rtl',
    title='IHCC Playing Regulations in Urdu',
    desc='The IHCC Playing Regulations in Urdu, to help understand the rules of play. The English text is the official one and is followed if there is a difference.',
    lede='Urdu version, for understanding only. The English text is the official one.',
    chapter='Chapter', prev='پچھلا', next='اگلا', back='فہرست پر واپس', contents='فہرست',
    find='Rule تلاش کریں', search_label='متن میں تلاش کریں', search_btn='تلاش',
    jump_label='Rule number پر جائیں، مثلاً 8.3', go='جائیں', copy='Link copy کریں',
    box_h='3 دسمبر 2026 سے لاگو',
    box_p='یہ Playing Regulations، Constitution اور Rule Book کے ساتھ، 3 دسمبر 2026 سے لاگو ہیں۔',
    notice='یہ اردو نسخہ صرف سمجھنے کے لیے ہے۔ معیاری اور اصل نسخہ English کا ہے۔ اگر کوئی فرق ہو تو English مانا جائے گا۔',
    dl_this='اس نسخے کو plain text file میں download کریں', dl_en='English text file (معیاری نسخہ)',
    dl_csv='چاروں زبانوں کی ایک CSV file download کریں (English, Roman Urdu, Urdu, Hindi)',
    dl_h='Download', sw_label='اس page کو ان زبانوں میں پڑھیں',
    other='Rule Book پڑھیں',
    strings=dict(clause='Rule', min2='کم از کم 2 حروف لکھیں۔', none='{q} کے لیے کچھ نہیں ملا۔', res1='1 نتیجہ۔', resN='{n} نتائج۔',
      more=' پہلے {n} دکھا رہے ہیں۔ مزید الفاظ لکھ کر تلاش تنگ کریں۔', badnum='Rule number لکھیں، جیسے 8.3۔',
      nonum='اس document میں rule {num} نہیں ہے۔', moved='Rule {num} پر آ گئے۔', copied='Rule {num} کا link copy ہو گیا۔',
      copyfail='Copy نہیں ہو سکا۔ Link یہ ہے: {link}', copy='Link copy کریں', copyaria='Rule {num} کا link copy کریں',
      dock='Page کے shortcuts', dockToc='فہرست', dockTop='اوپر')),
 'hi': dict(code='hi', slug='hindi', page='playing-regulations-hindi', name='हिंदी', htmllang='hi', dir=None,
    title='IHCC Playing Regulations in Hindi',
    desc='The IHCC Playing Regulations in Hindi, to help understand the rules of play. The English text is the official one and is followed if there is a difference.',
    lede='Hindi version, for understanding only. The English text is the official one.',
    chapter='Chapter', prev='पिछला', next='अगला', back='विषय सूची पर वापस', contents='विषय सूची',
    find='Rule खोजें', search_label='पाठ में खोजें', search_btn='खोजें',
    jump_label='Rule number पर जाएँ, जैसे 8.3', go='जाएँ', copy='Link copy करें',
    box_h='3 दिसंबर 2026 से लागू',
    box_p='Playing Regulations 3 दिसंबर 2026 से लागू हैं, Constitution और Rule Book के साथ।',
    notice='यह हिंदी संस्करण सिर्फ़ समझने के लिए है। मानक और असली संस्करण English का है। अगर कोई फ़र्क़ हो तो English माना जाएगा।',
    dl_this='इस संस्करण को plain text file में download करें', dl_en='English text file (मानक संस्करण)',
    dl_csv='चारों भाषाओं की एक CSV file download करें (English, Roman Urdu, Urdu, Hindi)',
    dl_h='Download', sw_label='इस page को इन भाषाओं में पढ़ें',
    other='Rule Book पढ़ें',
    strings=dict(clause='Rule', min2='कम से कम 2 अक्षर लिखें।', none='{q} के लिए कुछ नहीं मिला।', res1='1 नतीजा।', resN='{n} नतीजे।',
      more=' पहले {n} दिखा रहे हैं। और शब्द लिखकर खोज छोटी करें।', badnum='Rule number लिखें, जैसे 8.3।',
      nonum='इस document में rule {num} नहीं है।', moved='Rule {num} पर आ गए।', copied='Rule {num} का link copy हो गया।',
      copyfail='Copy नहीं हो सका। Link यह है: {link}', copy='Link copy करें', copyaria='Rule {num} का link copy करें',
      dock='Page के shortcuts', dockToc='विषय सूची', dockTop='ऊपर')),
}

def read(path):
    return open(path, encoding='utf-8').read().split('\n')

def classify(lines):
    """One (kind, key) per non-empty line, so two files can be compared."""
    out = []
    for i, ln in enumerate([l for l in lines if l.strip()]):
        m = re.match(r'^CHAPTER (\d+): ', ln)
        if i == 0: out.append(('title', '')); continue
        if i == 1: out.append(('intro', '')); continue
        if m: out.append(('chapter', m.group(1))); continue
        m = re.match(r'^Chapter (\d+): ', ln)
        if m: out.append(('toc', m.group(1))); continue
        m = re.match(r'^(Part [A-Z]): ', ln)
        if m: out.append(('part', m.group(1))); continue
        m = re.match(r'^(\d+\.\d+[A-Z]?) ', ln)
        if m: out.append(('clause', m.group(1))); continue
        m = re.match(r'^\s{4}\(([a-z])\) ', ln)
        if m: out.append(('sub', m.group(1))); continue
        out.append(('other', ''))
    return out

def check_parallel(en, tr, name):
    a, b = classify(en), classify(tr)
    for i in range(max(len(a), len(b))):
        x = a[i] if i < len(a) else None; y = b[i] if i < len(b) else None
        if x != y:
            raise SystemExit('%s: line %d does not match the English master (English has %r, translation has %r)' % (name, i + 1, x, y))

def units(lines):
    """[(key, text)]: one row for the title, the introduction, each Part heading, each chapter heading and each clause (with its (a), (b) items).
    The contents list (from the line after the introduction up to the next empty line) is left out."""
    rows = []
    n = 0          # count of non-empty lines seen
    in_toc = False
    for ln in lines:
        if not ln.strip():
            in_toc = False
            continue
        n += 1
        if n == 1: rows.append(('Title', ln.strip())); continue
        if n == 2: rows.append(('Introduction', ln.strip())); continue
        if n == 3: in_toc = True; continue
        if in_toc: continue
        m = re.match(r'^CHAPTER (\d+): (.*)$', ln)
        if m: rows.append(('Chapter ' + m.group(1), m.group(2).strip())); continue
        m = re.match(r'^(Part [A-Z]): (.*)$', ln)
        if m: rows.append((m.group(1), m.group(2).strip())); continue
        m = re.match(r'^(\d+\.\d+[A-Z]?) (.*)$', ln)
        if m: rows.append((m.group(1), m.group(2).strip())); continue
        if re.match(r'^\s{4}\(', ln): rows[-1] = (rows[-1][0], rows[-1][1] + '\n' + ln.strip())
    return rows

def build_csv(en, others):
    """others: [(column name, lines)]. Returns the CSV text (UTF-8 with a mark so Excel reads Urdu and Hindi)."""
    base = units(en)
    cols = [dict(units(l)) for _, l in others]
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator='\r\n')
    w.writerow(['Number', 'English'] + [n for n, _ in others])
    for k, t in base:
        w.writerow([k, t] + [c.get(k, '') for c in cols])
    return '﻿' + buf.getvalue()
