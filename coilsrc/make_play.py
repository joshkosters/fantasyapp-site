# Builds site/coil/play/index.html from shell.html and the four scripts beside it.
# Same sources as the standalone Coil artifact (run with --artifact to write that version to stdout);
# the site copy only adds the favicon, a description and a link back to the landing page.
import os,re,sys
d=os.path.dirname(os.path.abspath(__file__))
rd=lambda f:open(os.path.join(d,f),encoding='utf8').read()
h=re.sub(r'/\*SRC (\S+)\*/',lambda m:rd(m[1]).strip(),rd('shell.html'))
if '--artifact' in sys.argv: sys.stdout.write(h);sys.exit()
def rep(a,b):
    global h
    assert h.count(a)==1,a;h=h.replace(a,b)
h=re.sub(r'<meta name="claude:search"[^>]*>\n','',h)
rep('<title>Coil</title>','<title>Coil · fantasyapp.io</title><meta name="description" content="Snake, set to music. Six worlds, six modes and a new board every day. Free in your browser."><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">')
rep('<section id="hero">','<section id="hero" style="position:relative"><a href="/coil/" class="alt" style="position:absolute;top:12px;left:14px;color:inherit;text-decoration:none;font-size:15px;display:flex;align-items:center;background:#0006">fantasyapp.io</a>')
out=os.path.join(d,'..','site','coil','play','index.html');os.makedirs(os.path.dirname(out),exist_ok=True)
open(out,'w',encoding='utf8').write(h);print('wrote',out,len(h))
