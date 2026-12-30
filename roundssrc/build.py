# Rebuilds data.js for fantasyapp.io/rounds-study-guide. Edit the .txt files, then: cd roundssrc && python3 build.py
import re,json,sys
KEYS=dict(G='g',P='p',S='s',D='d',T='t',W='w',M='m',X='x')
topics=[]
for f in('im.txt','ob.txt'):
    for blk in re.split(r'^# ',open(f).read(),flags=re.M)[1:]:
        L=blk.strip().split('\n'); h=[x.strip() for x in L[0].split('|')]
        t=dict(id=h[0],a=h[1],n=h[2])
        if len(h)>3:t['f']=h[3]
        for l in L[1:]:
            k,v=l[0],l[2:].strip()
            if k in 'PSDTW': t[KEYS[k]]=[x.strip() for x in v.split(' ; ')]
            elif k in 'GMX': t[KEYS[k]]=v
            elif k=='C': t['c']=[[c.strip() for c in r.split('|')] for r in v.split(';;')]
            elif k=='Q':
                q=[x.strip() for x in v.split('||')]; assert len(q)==6,(t['id'],len(q)); t['q']=q
            else: sys.exit('bad line '+l)
        miss=[k for k in 'gpsdtwmxq' if k not in t]; assert not miss,(t['id'],miss)
        if 'c' in t: assert len({len(r) for r in t['c']})==1,t['id']
        def walk(v):
            if isinstance(v,str): assert v.count('**')%2==0,(t['id'],v)
            elif isinstance(v,(list,dict)): [walk(z) for z in (v.values() if isinstance(v,dict) else v)]
        walk(t)
        topics.append(t)
LAB={
 'fhr':dict(p='What normal looks like',s='Decelerations',d='Categories',t='What to do'),
 'labor':dict(p='What drives labor',s='True or false labor',d='What to check',t='Care by stage'),
 'cardinal':dict(p='Pelvis basics',s='Fetal positions',d='How to tell',t='Movements and care'),
 'newborn':dict(p='Apgar score',s='What you see',d='How to check',t='What to do'),
 'gbs':dict(p='Who carries it',d='Screening',t='Prophylaxis'),
 'prenatal':dict(p='Dating and folate',s='Milestones',d='Tests by week',t='Shots and prevention'),
 'pain':dict(p='Pain pathways',s='What to watch',d='Before the block',t='Options'),
 'bc':dict(p='How well they work',s='What to ask',d='Before starting',t='Methods'),
 'opdel':dict(p='Reasons',s='Must be true first',d='Station',t='How it is done'),
 'induce':dict(p='Reasons',s='Unfavorable cervix',d='Bishop score',t='Methods'),
 'ppother':dict(d='Follow-up schedule'),'meno':dict(p='When it happens'),
 'acidbase':dict(d='The math'),'shock':dict(p='Four types')}
for t in topics:
    if t['id'] in LAB: t['l']=LAB.pop(t['id'])
assert not LAB
drugs=[]
for l in open('drugs.txt').read().strip().split('\n'):
    c=[x.strip() for x in l.split('|')]; assert len(c)==8,(c[0],len(c)); assert all(x.count('**')%2==0 for x in c),c[0]
    drugs.append(dict(id='d'+str(len(drugs)+1),**dict(zip(('n','a','ex','how','use','ae','no','tip'),c))))
top=[]
for l in open('top.txt').read().strip().split('\n'):
    if l.startswith('## '): grp=l[3:]
    elif l.startswith('# '): lst=l[2:]; num=0
    else:
        c=l.split('|'); assert len(c)==6 and l.count('**')%2==0,l; num+=1
        top.append(dict(id=lst+str(num),k=lst,a=grp,**dict(zip(('n','br','cl','use','dose','w'),c))))
for k in('im','ob','ld'):
    ns=[t['n'] for t in top if t['k']==k]; assert len(ns)==len(set(ns))==100,(k,len(ns))
ids=[t['id'] for t in topics]; assert len(ids)==len(set(ids))
ex=open('../site/rounds-study-guide/extras.js').read()
for x in re.findall(r"topic:'(\w+)'",ex): assert x in ids,x
for t in topics:
    if 'f' in t: assert 'F.'+t['f']+'=' in ex,t['f']
allt=json.dumps([topics,drugs,top],ensure_ascii=False)+ex
okc=set(map(chr,range(32,127)))|set('≥≤→↑↓±×°–—·•½²µéöü’‘“”≠\n')
print('unsupported',{c for c in allt if c not in okc})
open('../site/rounds-study-guide/data.js','w').write('window.TOPICS='+'[\n'+',\n'.join(json.dumps(t,ensure_ascii=False) for t in topics)+'\n];\nwindow.DRUGS=[\n'+',\n'.join(json.dumps(t,ensure_ascii=False) for t in drugs)+'\n];\n')
open('../site/rounds-study-guide/top.js','w').write('window.TOP=[\n'+',\n'.join(json.dumps(t,ensure_ascii=False) for t in top)+'\n];\n')
from collections import Counter; print(len(topics),Counter(t['a'] for t in topics),len(drugs))
