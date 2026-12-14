import re, html, sys, os
# Run from anywhere: python3 tools/build.py
# Masters (the texts to edit) are in tools/masters. Edit them, run this, then run tools/stamp.py, then push.
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(HERE,'masters')+os.sep
sys.path.insert(0,HERE)
import langs
REPO=os.path.dirname(HERE)+os.sep
esc=lambda s: html.escape(s,quote=False)
NUM=r'\d+\.\d+[A-Z]?'
def link_refs(t, doc):
    # t already escaped
    def run(m):
        pre=m.group(1) or ''; kind=m.group(2); lst=m.group(3)
        const = pre.strip()=='Constitution'
        if doc=='c': base=('rulebook#r-' if kind.startswith('rule') else '#c-')
        else: base=('constitution#c-' if (const or kind.startswith('clause')) else '#r-')
        def one(n):
            return '<a href="%s%s">%s</a>'%(base,n.group(0).replace('.','-'),n.group(0))
        return pre+kind+' '+re.sub(NUM,one,lst)
    t=re.sub(r'(Constitution )?(clauses?|rules?) ((?:'+NUM+r'(?:\([a-z]\))?(?:, | and | to | or )?)+)',run,t)
    def art(m):
        pre=m.group(1) or ''
        if doc=='c': href='#art-'+m.group(3)
        else: href='constitution#art-'+m.group(3)
        return pre+'<a href="%s">Article %s</a>'%(href,m.group(3))
    t=re.sub(r'(Constitution )?(Article )(\d+[A-Z]?)\b',art,t)
    return t
def fmt(t,doc):
    t=esc(t)
    t=link_refs(t,doc)
    t=t.replace('[Locked]','<span class="lk">[Locked]</span>')
    t=re.sub(r'\[(to be decided[^\]]*|[^\]]*to be decided[^\]]*)\]',lambda m:'<span class="tbd">[%s]</span>'%m.group(1),t)
    return t
TITLES={}
TOOLS=''
def tools_html(U):
    return ('<section class="doctools" aria-labelledby="toolsH"><h2 id="toolsH">%s</h2>\n'
      '<form id="dsearch" role="search" class="sform"><div><label for="dq">%s</label><input id="dq" type="text" autocomplete="off" aria-describedby="dstat"></div><button class="go" type="submit">%s</button></form>\n'
      '<form id="djump" class="sform"><div><label for="dn">%s</label><input id="dn" type="text" inputmode="decimal" autocomplete="off"></div><button class="go" type="submit">%s</button><button class="go" type="button" id="dcopy">%s</button></form>\n'
      '<p id="dstat" role="status" aria-live="polite" class="field-hint"></p>\n<ol id="dres" class="sres"></ol></section>')%(esc(U['find']),esc(U['search_label']),esc(U['search_btn']),esc(U['jump_label']),esc(U['go']),esc(U['copy']))
def build(doc, lines, title, h1, desc, fname, txtname, draftline, intro, other, L=None, sw='', extra='', lede=None):
    U=L or langs.EN_UI
    roman=[]
    out=[]; toc=[]
    i=0
    body=[]
    cur_ch=None
    units=[]
    for ln in lines:
        mm=re.match(r'^ARTICLE (\d+[A-Z]?): ',ln) if doc=='c' else re.match(r'^CHAPTER (\d+): ',ln)
        if mm:
            if doc=='c': units.append(('art-'+mm.group(1),'Article '+mm.group(1)))
            else: units.append(('ch-'+mm.group(1),U['chapter']+' '+mm.group(1)))
    ui=[-1]; done=[True]
    def flush():
        k=ui[0]
        if k<0 or done[0]: return
        done[0]=True
        parts=[]
        if k>0: parts.append('<a href="#%s">%s: %s</a>'%(units[k-1][0],U['prev'],units[k-1][1]))
        if k<len(units)-1: parts.append('<a href="#%s">%s: %s</a>'%(units[k+1][0],U['next'],units[k+1][1]))
        parts.append('<a href="#tocH">%s</a>'%esc(U['back']))
        body.append('<p class="pn">'+' '.join(parts)+'</p>')
    for ln in lines:
        s=ln.rstrip('\n')
        if not s.strip(): continue
        m=re.match(r'^CHAPTER ([IVXL0-9]+): (.*)$',s)
        if m:
            flush()
            if doc=='r': ui[0]+=1; done[0]=False
            cid='ch-'+m.group(1).lower()
            name=TITLES.get('Chapter '+m.group(1),m.group(2))
            body.append('<h2 id="%s">%s %s: %s</h2>'%(cid,esc(U['chapter']),m.group(1),esc(name)))
            toc.append(('ch',cid,'%s %s: %s'%(U['chapter'],m.group(1),name)))
            continue
        m=re.match(r'^ARTICLE (\d+[A-Z]?): (.*)$',s)
        if m:
            flush(); ui[0]+=1; done[0]=False
            aid='art-'+m.group(1)
            name=TITLES.get('Article '+m.group(1),m.group(2))
            body.append('<h3 id="%s">Article %s: %s</h3>'%(aid,m.group(1),esc(name)))
            toc.append(('art',aid,'Article %s: %s'%(m.group(1),name)))
            continue
        m=re.match(r'^(Part [A-Z]): (.*)$',s)
        if m:
            body.append('<h3>%s: %s</h3>'%(m.group(1),fmt(m.group(2),doc)))
            continue
        m=re.match(r'^('+NUM+r') (.*)$',s)
        if m:
            n=m.group(1); pid=('c-' if doc=='c' else 'r-')+n.replace('.','-')
            body.append('<p class="cl" id="%s"><span class="num">%s</span> %s</p>'%(pid,n,fmt(m.group(2),doc)))
            continue
        m=re.match(r'^\s{4}(.*)$',s)
        if m:
            body.append('<p class="sub">%s</p>'%fmt(m.group(1),doc)); continue
        body.append('<p>%s</p>'%fmt(s.strip(),doc))
    flush()
    tochtml=[]
    inart=False
    for k,idv,txt in toc:
        if k=='ch':
            if inart: tochtml.append('</ul></li>'); inart=False
            tochtml.append('<li><a href="#%s">%s</a>'%(idv,esc(txt)))
            tochtml.append('<ul class="toc2">'); inart=True
        else:
            tochtml.append('<li><a href="#%s">%s</a></li>'%(idv,esc(txt)))
    if inart: tochtml.append('</ul></li>')
    # chapters without articles: leave empty ul out
    tocs='\n'.join(tochtml).replace('<ul class="toc2"></ul>','')
    tocs=re.sub(r'<ul class="toc2">\s*</ul>','',tocs)
    page=open(REPO+'faq.html').read()
    head=page.split('<main id="main"')[0]
    foot='<!--SITEFOOT-->'+page.split('<!--SITEFOOT-->',1)[1]
    foot=re.sub(r'(<script src="notice\.js\?v=[A-Za-z0-9]+"></script>)',(r'\1\n<script src="doc-str.js?v=0"></script>\n<script src="ihcc-print.js?v=0"></script>\n<script src="doc.js?v=0"></script>' if L else r'\1\n<script src="ihcc-print.js?v=0"></script>\n<script src="doc.js?v=0"></script>'),foot,count=1)
    head=re.sub(r'<meta name="description" content="[^"]*">','<meta name="description" content="%s">'%esc(desc),head)
    head=re.sub(r'\n<link rel="stylesheet" href="faq\.css\?v=[A-Za-z0-9]+">','',head)
    head=head.replace('FAQ - IHCC',title+' - IHCC')
    head=head.replace('https://handcricket-ihcc.github.io/faq','https://handcricket-ihcc.github.io/'+fname[:-5])
    head=re.sub(r'<meta property="og:description" content="[^"]*">','<meta property="og:description" content="%s">'%esc(desc),head)
    head=re.sub(r'(<link rel="stylesheet" href="notice\.css\?v=[A-Za-z0-9]+">)',r'\1\n<link rel="stylesheet" href="doc.css?v=0">',head,count=1)
    head=head.replace('<h1>Questions and answers</h1>','<h1><span class="ic" data-ic="book-open" aria-hidden="true"></span>%s</h1>'%esc(h1))  # 14 Dec 2026: book icon beside the title of each rules document
    head=re.sub(r'<p class="lede">.*?</p>','<p class="lede">%s</p>'%esc(lede or desc),head,flags=re.S)
    head=head.replace('<a href="faq" aria-current="page"','<a href="faq"')
    head=head.replace('<a href="%s"'%fname[:-5],'<a href="%s" aria-current="page"'%fname[:-5],1)
    if L:
        box=('<section class="docbox" aria-labelledby="dbx"><h2 id="dbx">%s</h2><p>%s</p><p>%s</p>%s</section>')%(esc(U['box_h']),esc(U['box_p']),esc(U['notice']),extra)
        tl=tools_html(U)
        attrs=(' lang="%s"'%L['htmllang'] if L['htmllang'] and L['htmllang']!='en' else '')+(' dir="%s"'%L['dir'] if L['dir'] else '')+' data-lang="%s"'%L['slug']
    else:
        box=('<section class="docbox" aria-labelledby="dbx"><h2 id="dbx">In force from 3 December 2026</h2>'
          '<p>%s</p>'
          '<p>Words in <span class="tbd">[square brackets]</span> are matters that the Board of Directors will decide and add.</p>'
          '<p><a href="%s" download>Download this text as a plain text file</a>. <a href="%s">%s</a></p>%s</section>')%(esc(draftline),txtname,other[0][:-5],esc(other[1]),extra)
        tl=TOOLS; attrs=''
    main=('<main id="main" class="wrap docpage" tabindex="-1" data-doc="'+doc+'"'+attrs+'>\n'+sw+box+tl+
      '\n<nav aria-labelledby="tocH" class="doctoc"><h2 id="tocH">'+esc(U['contents'])+'</h2><ul>\n'+tocs+'\n</ul></nav>\n'+'\n'.join(body)+'\n</main>\n')
    open(REPO+fname,'w').write(head+main+foot)
import re as _re
def grab(lines):
    for l in lines:
        m=_re.match(r'^\s*((?:Chapter|Article) [IVXL0-9]+[A-Z]?): (.*)$',l)
        if m and m.group(1) not in TITLES: TITLES[m.group(1)]=m.group(2)
# Constitution
c=open(OUT+'constitution.txt').read().split('\n')
grab(c)
ci=[i for i,l in enumerate(c) if l.startswith('CHAPTER I: ')][0]
intro_c=c[1]
TOOLS='''<section class="doctools" aria-labelledby="toolsH"><h2 id="toolsH">Find a clause</h2>
<form id="dsearch" role="search" class="sform"><div><label for="dq">Search the text</label><input id="dq" type="text" autocomplete="off" aria-describedby="dstat"></div><button class="go" type="submit">Search</button></form>
<form id="djump" class="sform"><div><label for="dn">Go to clause number, for example 8.19</label><input id="dn" type="text" inputmode="decimal" autocomplete="off"></div><button class="go" type="submit">Go</button><button class="go" type="button" id="dcopy">Copy link</button></form>
<p id="dstat" role="status" aria-live="polite" class="field-hint"></p>
<ol id="dres" class="sres"></ol></section>'''
build('c',c[ci:],'The IHCC Constitution','The IHCC Constitution','The Constitution of the International Hand Cricket Council.','constitution.html','constitution.txt','The Constitution of the International Hand Cricket Council comes into force on 3 December 2026.',intro_c,('rulebook.html','Read the Rule Book'))
open(REPO+'constitution.txt','w').write('\n'.join(c))
# Rule book
TITLES.clear()
r1=open(OUT+'rb1.txt').read().split('\n'); r2=open(OUT+'rb2.txt').read().split('\n')
ri=[i for i,l in enumerate(r1) if l.startswith('CHAPTER 1: ')][0]
r2i=[i for i,l in enumerate(r2) if l.startswith('CHAPTER 8: ')][0]
intro_r=r1[1]
grab(r1)
TOOLS='''<section class="doctools" aria-labelledby="toolsH"><h2 id="toolsH">Find a clause</h2>
<form id="dsearch" role="search" class="sform"><div><label for="dq">Search the text</label><input id="dq" type="text" autocomplete="off" aria-describedby="dstat"></div><button class="go" type="submit">Search</button></form>
<form id="djump" class="sform"><div><label for="dn">Go to clause number, for example 8.19</label><input id="dn" type="text" inputmode="decimal" autocomplete="off"></div><button class="go" type="submit">Go</button><button class="go" type="button" id="dcopy">Copy link</button></form>
<p id="dstat" role="status" aria-live="polite" class="field-hint"></p>
<ol id="dres" class="sres"></ol></section>'''
build('r',r1[ri:]+r2[r2i:],'The IHCC Rule Book','The IHCC Rule Book','The detailed rules of the International Hand Cricket Council.','rulebook.html','rulebook.txt','The Rule Book of the International Hand Cricket Council comes into force on 3 December 2026, together with the Constitution.',intro_r,('constitution.html','Read the Constitution'))
open(REPO+'rulebook.txt','w').write('\n'.join(r1+r2[r2i-0:]) if False else ('\n'.join(r1)+'\n'+'\n'.join(r2[2:])).replace('Part 1 of 2: Chapters 1 to 7. ','').replace(' Part 2 holds Chapters 8 to 13.',''))

# Playing Regulations
TITLES.clear()
pl=open(OUT+'playing.txt').read().split('\n')
pi=[i for i,l in enumerate(pl) if l.startswith('Part A: ') and i>5][0]
grab(pl)
def switcher(cur, label):
    li=''
    for key,slug,page,name,hl in langs.PARTS:
        at=(' lang="%s"'%hl if key in ('ur','hi') else '')+(' aria-current="page"' if key==cur else '')
        li+='<li><a href="%s"%s>%s</a></li>'%(page,at,esc(name))
    return '<nav class="langsw" aria-labelledby="lswH"><p id="lswH" class="lswh">%s</p><ul>%s</ul></nav>\n'%(esc(label),li)
def dl_list(items):
    return '<ul class="dllist">'+''.join('<li><a href="%s"%s>%s</a></li>'%(h,(' download' if h.endswith(('.txt','.csv')) else ''),esc(t)) for h,t in items)+'</ul>'
CSVNAME='playing-regulations.csv'
en_extra=('<p>The Roman Urdu, Urdu and Hindi versions help players understand the rules. The English text is the official one.</p>'+
  dl_list([('playing-regulations-roman-urdu.txt','Download the Roman Urdu text, for understanding only'),('playing-regulations-urdu.txt','Download the Urdu text, for understanding only'),
           ('playing-regulations-hindi.txt','Download the Hindi text, for understanding only'),(CSVNAME,'Download all four languages in one CSV file (English, Roman Urdu, Urdu, Hindi)')]))
build('r',pl[pi:],'The IHCC Playing Regulations','The IHCC Playing Regulations','The standard rules of play for every IHCC series and tournament.','playing-regulations.html','playing-regulations.txt','The Playing Regulations apply from 3 December 2026, together with the Constitution and the Rule Book.',pl[1],('rulebook.html','Read the Rule Book'),
      sw=switcher('en','Read this page in:'),extra=en_extra)
open(REPO+'playing-regulations.txt','w').write('\n'.join(pl))
# Translations of the Playing Regulations (Roman Urdu, Urdu, Hindi), each a line-by-line copy of the English master
cols=[]
for key,slug,page,name,hl in langs.PARTS[1:]:
    L=langs.LANGS[key]
    tr=open(OUT+'playing.%s.txt'%L['slug'],encoding='utf-8').read().split('\n')
    langs.check_parallel(pl,tr,'playing.%s.txt'%L['slug'])
    cols.append(({'ru':'Roman Urdu','ur':'Urdu','hi':'Hindi'}[key],tr))
    TITLES.clear(); grab(tr)
    pti=[i for i,l in enumerate(tr) if l.startswith('Part A: ') and i>5][0]
    ex=dl_list([(L['page']+'.txt',L['dl_this']),('playing-regulations.txt',L['dl_en']),(CSVNAME,L['dl_csv']),('rulebook',L['other'])])
    build('r',tr[pti:],L['title'],'The IHCC Playing Regulations',L['desc'],L['page']+'.html',L['page']+'.txt','',tr[1],('rulebook.html',L['other']),
          L=L,sw=switcher(key,L['sw_label']),extra=ex,lede=L['lede'])
    open(REPO+L['page']+'.txt','w',encoding='utf-8').write(L['notice']+'\n\n'+'\n'.join(tr))
open(REPO+CSVNAME,'w',encoding='utf-8',newline='').write(langs.build_csv(pl,cols))
import json as _json
open(REPO+'doc-str.js','w',encoding='utf-8').write('/* Words for the translated Playing Regulations pages. Written by tools/build.py from tools/langs.py; do not edit by hand. */\nwindow.DOCSTR = '+_json.dumps({L['slug']:L['strings'] for L in langs.LANGS.values()},ensure_ascii=False,indent=1)+';\n')

# 14 Dec 2026: hreflang links, so search engines know the four Playing Regulations pages are the same document in four languages
_HL=[('en','playing-regulations'),('ur-Latn','playing-regulations-roman-urdu'),('ur','playing-regulations-urdu'),('hi','playing-regulations-hindi')]
_alt=''.join('<link rel="alternate" hreflang="%s" href="https://handcricket-ihcc.github.io/%s">\n'%(c,p) for c,p in _HL)+'<link rel="alternate" hreflang="x-default" href="https://handcricket-ihcc.github.io/playing-regulations">\n'
for _c,_p in _HL:
    _t=open(REPO+_p+'.html',encoding='utf-8').read()
    _t=re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n','',_t)
    _m=re.search(r'<link rel="canonical"[^>]*>\n?',_t)
    if _m:
        _g=_m.group(0) if _m.group(0).endswith('\n') else _m.group(0)+'\n'
        _t=_t[:_m.start()]+_g+_alt+_t[_m.end():]
        open(REPO+_p+'.html','w',encoding='utf-8').write(_t)

import subprocess as _sp, sys as _sys
_sp.run([_sys.executable, REPO+'tools/seo.py'], check=True)
_sp.run([_sys.executable, REPO+'tools/nav.py'], check=True)
_sp.run([_sys.executable, REPO+'tools/searchindex.py'], check=True)  # 14 Dec 2026: the Search IHCC box follows the documents
