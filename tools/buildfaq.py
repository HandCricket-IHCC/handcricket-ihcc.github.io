#!/usr/bin/env python3
"""Makes the main part of faq.html from the question files in tools/faq/*.txt.
Run from the main folder:  python3 tools/buildfaq.py
Order for a change of the FAQ: edit tools/faq/*.txt, python3 tools/buildfaq.py, python3 tools/build.py,
python3 tools/stamp.py, python3 tools/check.py, push.

File format (one or more topics per file):
  @topic id | English title | Roman Urdu title
  @q slug
  Q:  English question
  QU: Roman Urdu question
  A:  English answer (several lines allowed; a line starting with "1. " is a numbered step,
      a line starting with the bullet sign is a list item, any other line is a paragraph)
  AU: Roman Urdu answer (same rules)
  K:  extra search words in English and Roman Urdu
  # a line starting with a hash is a note and is ignored
"""
import re, os, sys, glob, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAQDIR = os.path.join(ROOT, 'tools', 'faq')
esc = lambda s: html.escape(s, quote=True)
TAGS = ('Q', 'QU', 'A', 'AU', 'K')

def parse():
    topics = []  # each: dict(id, en, ur, qs=[])
    errors = []
    for path in sorted(glob.glob(os.path.join(FAQDIR, '*.txt'))):
        cur_t = None; cur_q = None; tag = None
        for n, raw in enumerate(open(path, encoding='utf-8').read().split('\n'), 1):
            line = raw.rstrip()
            where = '%s:%d' % (os.path.basename(path), n)
            if not line.strip() or line.lstrip().startswith('# '):
                continue
            m = re.match(r'^@topic\s+([a-z0-9-]+)\s*\|\s*(.+?)\s*\|\s*(.+)$', line)
            if m:
                cur_t = dict(id=m.group(1), en=m.group(2), ur=m.group(3), qs=[]); topics.append(cur_t); cur_q = None; tag = None; continue
            m = re.match(r'^@q\s+([a-z0-9-]+)\s*$', line)
            if m:
                if cur_t is None: errors.append(where + ': @q before @topic'); continue
                cur_q = dict(id=m.group(1), where=where, Q=[], QU=[], A=[], AU=[], K=[]); cur_t['qs'].append(cur_q); tag = None; continue
            m = re.match(r'^(QU|Q|AU|A|K):\s?(.*)$', line)
            if m:
                if cur_q is None: errors.append(where + ': text before @q'); continue
                tag = m.group(1)
                if m.group(2).strip(): cur_q[tag].append(m.group(2).strip())
                continue
            if cur_q is None or tag is None: errors.append(where + ': text without a tag: ' + line[:40]); continue
            cur_q[tag].append(line.strip())
    seen = set()
    for t in topics:
        for q in t['qs']:
            if q['id'] in seen: errors.append(q['where'] + ': duplicate id ' + q['id'])
            seen.add(q['id'])
            for k in ('Q', 'QU', 'A', 'AU', 'K'):
                if not q[k]: errors.append(q['where'] + ': missing ' + k + ' in ' + q['id'])
            if len(q['Q']) > 1 or len(q['QU']) > 1: errors.append(q['where'] + ': a question must be one line: ' + q['id'])
            for k in ('Q', 'QU', 'A', 'AU'):
                for l in q[k]:
                    if '*' in l: errors.append(q['where'] + ': asterisk in ' + k + ' of ' + q['id'])
    return topics, errors

def blocks(lines, label=None):
    """lines -> html. label: 'Roman Urdu' puts a visible label in the first paragraph."""
    out = []; i = 0; first = True
    def lab(text):
        nonlocal first
        if label and first:
            first = False
            return '<strong>%s:</strong> %s' % (esc(label), text)
        first = False
        return text
    while i < len(lines):
        l = lines[i]
        if re.match(r'^\d+\.\s', l):
            items = []
            while i < len(lines) and re.match(r'^\d+\.\s', lines[i]):
                items.append(re.sub(r'^\d+\.\s+', '', lines[i])); i += 1
            if label and first:
                out.append('<p class="ur"><strong>%s:</strong></p>' % esc(label)); first = False
            out.append('<ol%s>%s</ol>' % (' class="ur"' if label else '', ''.join('<li>%s</li>' % esc(x) for x in items)))
        elif l.startswith('•'):
            items = []
            while i < len(lines) and lines[i].startswith('•'):
                items.append(lines[i].lstrip('•').strip()); i += 1
            if label and first:
                out.append('<p class="ur"><strong>%s:</strong></p>' % esc(label)); first = False
            out.append('<ul%s>%s</ul>' % (' class="ur"' if label else '', ''.join('<li>%s</li>' % esc(x) for x in items)))
        else:
            out.append('<p%s>%s</p>' % (' class="ur"' if label else '', lab(esc(l)))); i += 1
    return ''.join(out)

def render(topics):
    total = sum(len(t['qs']) for t in topics)
    h = []
    h.append('<main id="main" class="wrap" tabindex="-1">')
    h.append('  <section aria-labelledby="faq">')
    h.append('    <h2 id="faq">Frequently asked questions</h2>')
    h.append('    <p class="fq-lede">%d questions, each in English and in Roman Urdu. The English text is the official one; the Roman Urdu is for understanding (Constitution clause 4.2). The full rules are in the <a href="constitution">Constitution</a>, the <a href="rulebook">Rule Book</a> and the <a href="playing-regulations">Playing Regulations</a>.</p>' % total)
    h.append('    <section class="fq-tools" id="fqTools" aria-labelledby="fqToolsH" hidden>')
    h.append('      <h3 id="fqToolsH">Find a question</h3>')
    h.append('      <div class="sform">')
    h.append('        <div><label for="fqSearch">Search the questions and answers (English or Roman Urdu)</label><input id="fqSearch" type="search" autocomplete="off" aria-describedby="fqStat fqHint"></div>')
    h.append('        <div><label for="fqTopic">Topic</label><select id="fqTopic"><option value="">All topics</option>%s</select></div>' % ''.join('<option value="%s">%s / %s</option>' % (esc(t['id']), esc(t['en']), esc(t['ur'])) for t in topics))
    h.append('        <fieldset class="fq-lang"><legend>Language</legend><span><input type="radio" name="fqLang" id="fqLangBoth" value="both" checked><label for="fqLangBoth">Both</label></span> <span><input type="radio" name="fqLang" id="fqLangEn" value="en"><label for="fqLangEn">English only</label></span> <span><input type="radio" name="fqLang" id="fqLangUr" value="ur"><label for="fqLangUr">Roman Urdu only</label></span></fieldset>')
    h.append('      </div>')
    h.append('      <p id="fqHint" class="field-hint">Type one or more words. Every word must be found. For example: swap, vote, badge, complaint, captain, fee. Roman Urdu words work too, for example: shikayat, vote, badge, captain.</p>')
    h.append('      <p><button type="button" class="go" id="fqOpen">Open all answers</button> <button type="button" class="go" id="fqClose">Close all answers</button> <button type="button" class="go" id="fqClear">Clear the search</button></p>')
    h.append('      <p id="fqStat" role="status" aria-live="polite" class="field-hint"></p>')
    h.append('    </section>')
    h.append('    <nav class="fq-topics" aria-labelledby="fqNavH"><h3 id="fqNavH">Topics</h3><ul>')
    for t in topics:
        h.append('      <li><a href="#t-%s">%s / %s</a> (%d)</li>' % (esc(t['id']), esc(t['en']), esc(t['ur']), len(t['qs'])))
    h.append('    </ul></nav>')
    h.append('    <div id="fqList" data-lang="both">')
    for t in topics:
        h.append('    <section class="fqt" id="t-%s" data-topic="%s" aria-labelledby="th-%s">' % (esc(t['id']), esc(t['id']), esc(t['id'])))
        h.append('      <h3 id="th-%s">%s <span class="tu">/ %s</span></h3>' % (esc(t['id']), esc(t['en']), esc(t['ur'])))
        for q in t['qs']:
            h.append('      <details class="fq" id="q-%s" data-t="%s" data-k="%s">' % (esc(q['id']), esc(t['id']), esc(' '.join(q['K']))))
            h.append('        <summary><span class="qe">%s</span><span class="qu">%s</span></summary>' % (esc(q['Q'][0]), esc(q['QU'][0])))
            h.append('        <div class="fae">%s</div>' % blocks(q['A']))
            h.append('        <div class="fau">%s</div>' % blocks(q['AU'], 'Roman Urdu'))
            h.append('      </details>')
        h.append('    </section>')
    h.append('    </div>')
    h.append('    <p id="fqNone" class="msg" role="status" hidden>No question matches. Try fewer words or another spelling, or choose "All topics". If you still cannot find it, write to <a href="mailto:handcricket.ihcc@gmail.com">handcricket.ihcc@gmail.com</a>.</p>')
    h.append('  </section>')
    h.append('  <script src="faq.js?v=0"></script>')
    h.append('</main>')
    return '\n'.join(h)

def main():
    topics, errors = parse()
    if errors:
        print('\n'.join(errors)); sys.exit(1)
    page = open(os.path.join(ROOT, 'faq.html'), encoding='utf-8').read()
    a = page.index('<main id="main"'); b = page.index('</main>') + len('</main>')
    page = page[:a] + render(topics) + page[b:]
    open(os.path.join(ROOT, 'faq.html'), 'w', encoding='utf-8').write(page)
    print('faq.html: %d topics, %d questions' % (len(topics), sum(len(t['qs']) for t in topics)))

if __name__ == '__main__':
    main()
