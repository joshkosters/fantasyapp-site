{
// ---------- data ----------
const T=TOPICS, D=DRUGS, byId={}; T.forEach(t=>byId[t.id]=t); D.forEach(d=>byId[d.id]=d);
const sysOf={}; SYSTEMS.forEach(s=>sysOf[s.id]=s);
const GROUPS=[{id:'im',n:'Internal medicine',c:'green',s:SYSTEMS.filter(s=>s.k==='im').map(s=>s.id),i:'heart'},{id:'ob',n:'OB/GYN',c:'brown',s:['gy','pn'],i:'venus'},{id:'ld',n:'Labor and delivery',c:'tan',s:['ld','pp'],i:'baby'}];
const inGroup=(g,a)=>g==='all'||GROUPS.find(x=>x.id===g).s.includes(a);
const COLOR={im:'var(--green)',ob:'var(--brown)',ld:'var(--ochre)'};
const SECT=[['p','Causes and risks'],['s','Signs and symptoms'],['d','Diagnosis'],['t','Treatment'],['w',"Don't miss"]];
const DROWS=[['how','Works by'],['use','Use for'],['ae','Side effects'],['no','Avoid'],['tip','Pearl']];

// ---------- helpers ----------
const $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>[...e.querySelectorAll(s)], app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const md=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<mark>$1</mark>');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pad=n=>String(n).padStart(2,'0'), ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=(add=0)=>{const d=new Date();d.setDate(d.getDate()+add);return ymd(d)};
const P={home:'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',book:'M12 6c-2-1.500-5-2-8-1.500v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-13c-3-.5-6 0-8 1.500zM12 6v13',play:'M8 5l11 7-11 7z',pill:'M10.500 20.500a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7zM8.500 8.500l7 7',chart:'M5 20V11M12 20V4M19 20v-6',search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',down:'M12 4v11M7 11l5 5 5-5M5 20h14',heart:'M3 12h4l2-5 4 11 2.500-6H21',venus:'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 14v7M9 18h6',baby:'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 5c-1-1.500.5-3 2-2M9 12v.5M15 12v.5M9.500 16c1.500 1 3.500 1 5 0',tick:'M5 12l5 5 9-10',close:'M6 6l12 12M18 6L6 18'};
const icon=(n,s=24)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
let toastT;const toast=m=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),3500)};

// ---------- saved progress ----------
// shortcut: progress lives on this device only, add Firebase sign-in like the other apps if it must sync
// c: cards {b: box 0-6, d: due date, t: last change}; q: quiz results {r: right, n: total}; l: daily log {k: cards, n: questions, r: right}
const KEY='rounds-v1', STEPS=[0,1,3,7,16,35,90];
let S={c:{},q:{},l:{}};
try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const log=(f,v=1)=>{const l=S.l[today()]||(S.l[today()]={k:0,n:0,r:0});l[f]+=v};
const rate=(id,g)=>{const c=S.c[id]||{b:0};const b=g===0?0:g===1?Math.max(1,c.b):Math.min(6,Math.max(2,c.b+1));S.c[id]={b,d:today(STEPS[b]),t:Date.now()};log('k');save()};
const answer=(id,ok)=>{if(!byId[id]){log('n');if(ok)log('r');return save()}const q=S.q[id]||(S.q[id]={r:0,n:0});q.n++;log('n');if(ok){q.r++;log('r')}else{const c=S.c[id]||{b:0};S.c[id]={b:0,d:today(),t:Date.now(),x:c.x}}save()};
const seen=ts=>ts.filter(t=>S.c[t.id]).length;
const due=()=>Object.keys(S.c).filter(k=>byId[k]&&S.c[k].d<=today()).sort((a,b)=>S.c[a].d<S.c[b].d?-1:S.c[a].d>S.c[b].d?1:S.c[a].b-S.c[b].b);
const nextIn=(id,g)=>{const b=(S.c[id]||{b:0}).b,n=STEPS[g===0?0:g===1?Math.max(1,b):Math.min(6,Math.max(2,b+1))];return n?plural(n,'day'):'today'};

// ---------- PDFs ----------
let pdfReady;
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('load '+src));document.head.append(s)});
const loadPdf=()=>pdfReady||(pdfReady=Promise.all([script('jspdf.umd.min.js'),script('fonts.js'),script('pdf.js')]).catch(e=>{pdfReady=null;throw e}));
const fileName=s=>s.replace(/[^A-Za-z0-9]+/g,' ').trim()+'.pdf';
const makePdf=async(name,draw,btn)=>{
  const old=btn.innerHTML;btn.disabled=true;btn.textContent='Making PDF';
  try{await loadPdf();await new Promise(r=>setTimeout(r,30));const doc=SheetPDF.create(jspdf.jsPDF,PDF_FONTS);draw(doc);
    const a=document.createElement('a');a.href=URL.createObjectURL(doc.output('blob'));a.download=fileName(name);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);toast('PDF ready')}
  catch(e){console.error(e);toast('The PDF did not finish. Check your connection and try again.')}
  btn.disabled=false;btn.innerHTML=old};
const packPdf=(ts,blank)=>doc=>ts.forEach((t,i)=>{if(i)doc.addPage();SheetPDF.sheet(doc,t,sysOf[t.a],{blank})});

// ---------- shared pieces ----------
const topicRow=t=>{if(t.dose)return `<a class="item" href="#top-${t.k}-${t.id}"><span><b>${esc(t.n)}</b><span class="mute sm">${esc(t.cl)}, ${SETS.find(s=>s[0]===t.k)[2].replace('Top','top')}</span></span><span class="chev">${icon('next',20)}</span></a>`;const c=S.c[t.id],d=!!t.how;return `<a class="item" href="#${d?'d-'+t.id:'t-'+t.id}"><span><b>${esc(t.n)}</b>${c?`<span class="bar" style="display:block;margin-top:8px;max-width:220px" role="img" aria-label="Memory level ${c.b} of 6"><i style="width:${Math.max(4,c.b/6*100)}%"></i></span>`:''}</span><span class="chev">${icon('next',20)}</span></a>`};
const back=(href,label)=>`<a class="ic" style="margin-left:-10px;flex:none" href="${href}" aria-label="${label}">${icon('back')}</a>`;
const segs=(opts,cur,attr)=>`<div class="seg" role="group">${opts.map(([v,l])=>`<button data-${attr}="${v}" aria-pressed="${v===cur}">${l}</button>`).join('')}</div>`;
const figSvg=k=>{const f=FIGS[k];return `<svg viewBox="0 0 340 ${f.h}" role="img" aria-label="${esc(f.cap)}">${f.d.map(q=>q.r?`<rect x="${q.r[0]}" y="${q.r[1]}" width="${q.r[2]}" height="${q.r[3]}" fill="${q.c}"/>`:q.p?`<polyline points="${q.p.map(p=>p.join()).join(' ')}" fill="none" stroke="${q.c}" stroke-width="${q.w}" stroke-linecap="round" stroke-linejoin="round"${q.dash?' stroke-dasharray="3 3"':''}/>`:`<text x="${q.x}" y="${q.y}" font-size="${q.s}" fill="${q.c}" text-anchor="${q.a||'start'}"${q.b?' font-weight="700"':''}>${esc(q.t)}</text>`).join('')}</svg>`};
const rateBar=id=>`<div class="rate">${['Forgot','Shaky','Knew it'].map((l,g)=>`<button class="btn" data-rate="${g}">${l}<small>${g===0||nextIn(id,g)==='today'?'Again today':'In '+nextIn(id,g)}</small></button>`).join('')}</div>`;
let hideKey=false, drugHide=false, area='all', drugGroup=null, libGroup='all';

// ---------- screens ----------
const V={};
V.today=()=>{
  const dd=due(), started=Object.keys(S.c).length;
  const tiles=GROUPS.map(g=>{const ts=T.filter(t=>g.s.includes(t.a));return {h:'#library-'+g.id,n:g.n,c:g.c,i:g.i,a:seen(ts),b:ts.length,u:'topics'}}).concat({h:'#drugs',n:'Drug cards',c:'black',i:'pill',a:seen(D),b:D.length,u:'classes, 300 drugs'});
  const n=Math.min(12,dd.length+Math.max(0,8-dd.length));
  app.innerHTML=`<div class="top"><div><p class="mute">${new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</p><h1>Today</h1></div><a class="ic" href="#library" aria-label="Search all topics">${icon('search')}</a></div>
  <div class="tiles">${tiles.map(t=>`<a class="tile" href="${t.h}" style="background:var(--${t.c})${t.c==='tan'?';color:var(--ink)':''}">${icon(t.i,28)}<b>${t.n}</b><span>${t.a?t.a+' of '+t.b+' studied':t.b+' '+t.u}</span></a>`).join('')}</div>
  <section class="card go"><div><h2>${dd.length?plural(dd.length,'card')+' to review':started?'Reviews are done':'Start with '+n+' cards'}</h2><p class="mute">${dd.length?'Reviewing right before you forget is what makes it last.':started?'Add '+n+' new cards, or come back tomorrow.':'Read a clue, name the diagnosis, then rate yourself. Each card comes back just before you would forget it.'}</p></div><a class="btn" href="#cards">${icon('play',20)}${dd.length?'Review now':started?'Learn new cards':'Start studying'}</a></section>
  ${dd.length?`<section class="gap"><h2>Due today</h2><div class="list two">${dd.slice(0,6).map(k=>topicRow(byId[k])).join('')}</div></section>`:`<section class="gap"><h2>${started?'Next up':'Good first topics'}</h2><div class="list two">${(started?fresh().slice(0,4):['labor','fhr','preec','acs'].map(k=>byId[k])).map(topicRow).join('')}</div></section>`}
  <p class="mute sm gap">Study aid only, not reviewed by a clinician. Confirm doses and protocols before patient care. Progress is saved on this device.</p>`;
};
const fresh=()=>{const by=SYSTEMS.map(s=>T.filter(t=>t.a===s.id&&!S.c[t.id])),o=[];for(let i=0;by.some(b=>b[i]);i++)for(const b of by)if(b[i])o.push(b[i]);return o}; // one from each system in turn

V.library=g=>{ if(g)libGroup=g;
  app.innerHTML=`<div class="top"><h1>Topics</h1></div><label><span class="sm" style="position:absolute;clip-path:inset(50%)">Search topics and drugs</span><input type="search" id="find" placeholder="Search topics, drugs or symptoms" autocomplete="off"></label><div style="margin-top:12px">${segs([['all','All'],['im','Internal med'],['ob','OB/GYN'],['ld','Labor']],libGroup,'lib')}</div><div id="out"></div>`;
  const out=$('#out'), C=2*Math.PI*30;
  const draw=()=>{const q=$('#find').value.trim().toLowerCase();
    if(q){const ws=q.split(/\s+/),score=x=>{const n=x.n.toLowerCase(),all=JSON.stringify(x).toLowerCase();return ws.every(w=>n.includes(w))?2:ws.every(w=>all.includes(w))?1:0};
      const hit=[...T,...D,...TOP].map(x=>[score(x),x]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).slice(0,40);
      out.innerHTML=hit.length?`<div class="list two">${hit.map(x=>topicRow(x[1])).join('')}</div>`:`<p class="card" style="margin-top:12px">Nothing matches "${esc(q)}". Try a shorter word, like a drug name or one symptom.</p>`;return}
    out.innerHTML=`<div class="list two">${SYSTEMS.filter(s=>inGroup(libGroup,s.id)).map(s=>{const ts=T.filter(t=>t.a===s.id),p=seen(ts)/ts.length;return `<a class="sys" href="#sys-${s.id}"><span><h2>${s.n}</h2><span class="mute sm">${plural(ts.length,'topic')}</span></span>${p?`<svg class="ring" viewBox="0 0 72 72" role="img" aria-label="${seen(ts)} of ${ts.length} studied"><circle cx="36" cy="36" r="30" fill="none" stroke="#e6dfd1" stroke-width="7"/><circle cx="36" cy="36" r="30" fill="none" stroke="${COLOR[s.k]}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C*p} ${C}" transform="rotate(-90 36 36)"/><text x="36" y="41" text-anchor="middle">${Math.round(p*100)}%</text></svg>`:`<span class="mute">${icon('next',20)}</span>`}</a>`}).join('')}</div>`};
  $('#find').oninput=draw;$$('[data-lib]').forEach(b=>b.onclick=()=>{libGroup=b.dataset.lib;$$('[data-lib]').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});draw();
};
V.sys=id=>{const s=sysOf[id];if(!s)return V.library();const ts=T.filter(t=>t.a===id);
  const wt={im:id==='ms'?'Musculoskeletal is 8% of the PANCE':s.n.split(' ')[0]+' is '+s.w+'% of the PANCE'}[s.k]||'Reproductive is 7% of the PANCE';
  app.innerHTML=`<div class="top" style="justify-content:flex-start">${back('#library','All topics')}<div><h1>${s.n}</h1><p class="mute">${wt}</p></div></div>
  <div class="row"><a class="btn" href="#quiz-${id}">Quiz this section</a>${pdfBtn('packp','Section PDF')}${pdfBtn('packw','Blank worksheets')}</div><div class="list two" style="margin-top:20px">${ts.map(topicRow).join('')}</div>`;
  on('#packp',b=>makePdf(s.n+' study sheets',packPdf(ts),b));on('#packw',b=>makePdf(s.n+' worksheets',packPdf(ts,true),b));
};
const pdfBtn=(id,l)=>`<button class="btn line" id="${id}">${icon('down',20)}${l}</button>`;
const on=(s,f)=>{const e=$(s);if(e)e.onclick=()=>f(e)};

V.t=id=>{const t=byId[id];if(!t||!t.g)return V.library();const s=sysOf[t.a],ts=T.filter(x=>x.a===t.a),i=ts.indexOf(t),col=COLOR[s.k];
  app.innerHTML=`<div class="top">${back('#sys-'+t.a,s.n)}<span style="flex:1"></span><button class="sw" id="hide" role="switch" aria-checked="${hideKey}">Hide key words<i></i></button></div>
  <header class="head" style="background:${col}"><p class="sm">${s.n}</p><h1>${esc(t.n)}</h1><p>${esc(t.g)}</p></header>
  <div class="sheet ${hideKey?'hide':''}" id="sheet">${SECT.map(([k,l])=>`<section class="sec ${k}${k==='w'?' wide':''}"><h2>${t.l&&t.l[k]||l}</h2><ul>${t[k].map(x=>`<li>${md(x)}</li>`).join('')}</ul></section>`).join('')}
  ${t.f?`<section class="sec fig wide">${figSvg(t.f)}<p class="mute sm">${esc(FIGS[t.f].cap)}</p></section>`:''}
  ${t.c?`<section class="sec wide"><table><thead><tr>${t.c[0].map(x=>`<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${t.c.slice(1).map(r=>`<tr>${r.map((x,j)=>j?`<td>${esc(x)}</td>`:`<th scope="row">${esc(x)}</th>`).join('')}</tr>`).join('')}</tbody></table></section>`:''}
  <section class="sec m wide" style="background:${col}"><h2>Memory hook</h2><p>${md(t.m)}</p></section>
  <section class="sec wide stack" id="q"><h2>Test yourself</h2></section>
  <section class="sec wide stack"><h2>How well did you know this?</h2>${rateBar(id)}</section></div>
  <div class="row" style="margin-top:12px">${pdfBtn('p1','PDF')}${pdfBtn('p2','Blank worksheet')}</div>
  <div class="bot">${ts[i-1]?`<a href="#t-${ts[i-1].id}">${icon('back',18)}${esc(ts[i-1].n)}</a>`:'<span></span>'}${ts[i+1]?`<a href="#t-${ts[i+1].id}" style="text-align:end;justify-content:flex-end">${esc(ts[i+1].n)}${icon('next',18)}</a>`:''}</div>`;
  question($('#q'),t);
  on('#hide',b=>{hideKey=!hideKey;b.setAttribute('aria-checked',hideKey);$('#sheet').classList.toggle('hide',hideKey);$$('mark.on').forEach(m=>m.classList.remove('on'));marks()});
  const marks=()=>$$('#sheet mark').forEach(m=>{if(hideKey){m.tabIndex=0;m.setAttribute('role','button');m.setAttribute('aria-label','Hidden word, tap to show')}else{['tabindex','role','aria-label'].forEach(a=>m.removeAttribute(a))}});marks();
  const show=e=>{const m=e.target.closest('mark');if(m&&hideKey&&(e.type==='click'||e.key==='Enter'||e.key===' ')){e.preventDefault();m.classList.toggle('on');m.classList.contains('on')?m.removeAttribute('aria-label'):m.setAttribute('aria-label','Hidden word, tap to show')}};
  $('#sheet').onclick=show;$('#sheet').onkeydown=show;
  $$('[data-rate]').forEach(b=>b.onclick=()=>{rate(id,+b.dataset.rate);const d=S.c[id].d;toast(d===today()?'Back in your reviews today':'You will see this again '+new Date(d+'T12:00').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'}))});
  on('#p1',b=>makePdf(t.n,doc=>SheetPDF.sheet(doc,t,s),b));on('#p2',b=>makePdf(t.n+' worksheet',doc=>SheetPDF.sheet(doc,t,s,{blank:true}),b));
};
// Draws one multiple choice question inside el. done(ok) runs once it is answered.
const question=(el,t,done)=>{const cs=shuffle(t.q.slice(1,5).map((x,i)=>({x,ok:!i})));
  el.insertAdjacentHTML('beforeend',`<p class="stem">${esc(t.q[0])}</p><div class="stack">${cs.map((c,i)=>`<button class="opt" data-c="${i}">${esc(c.x)}</button>`).join('')}</div><div class="res" aria-live="polite"></div>`);
  const bs=$$('[data-c]',el);bs.forEach((b,i)=>b.onclick=()=>{const ok=cs[i].ok;bs.forEach((x,j)=>{x.disabled=true;x.classList.add(cs[j].ok?'ok':j===i?'no':'done')});answer(t.id,ok);
    $('.res',el).innerHTML=`<div class="why"><b>${ok?'Correct.':'Not this one.'}</b> ${esc(t.q[5])}</div>`;if(done)done(ok)})};

// ---------- practice ----------
const ACTS=[['quiz','Mixed quiz','10 patient cases. Mixing topics makes recall stronger.'],['cards','Flashcards','Clue first, answer second, spaced over days.'],['match','Match','Pair five clues with their diagnosis.'],['order','Put it in order','Emergencies and procedures, step by step.'],['sort','Sort it','Split clues between look-alike conditions.'],['dump','Brain dump','Write all you remember, then check the gaps.'],['drugcards','Drug recall','Name the class, picture its risks, flip.'],['topquiz','Top 100 quiz','Ten drugs, name the class. Then see use, dose and warning.']];
V.practice=()=>{
  app.innerHTML=`<div class="top"><h1>Practice</h1></div>${segs([['all','All'],['im','Internal med'],['ob','OB/GYN'],['ld','Labor']],area,'area')}<div class="list two" style="margin-top:14px">${ACTS.map(a=>`<a class="item" href="#${a[0]}"><span><b>${a[1]}</b><span class="mute sm">${a[2]}</span></span><span class="chev">${icon('next',20)}</span></a>`).join('')}</div><div class="row" style="margin-top:16px">${pdfBtn('dr','Printable drills')}</div>`;
  $$('[data-area]').forEach(b=>b.onclick=()=>{area=b.dataset.area;$$('[data-area]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  on('#dr',b=>makePdf('Practice drills',doc=>SheetPDF.drills(doc,ORDERS,SORTS),b));
};
const run=(title,i,n)=>{document.body.classList.add('run');app.innerHTML=`<div class="top"><a class="ic" style="margin-left:-10px;flex:none" href="#practice" aria-label="Leave practice">${icon('close')}</a><h2 style="flex:1">${title}</h2><span class="mute">${i+1} of ${n}</span></div><div class="bar" style="margin-bottom:16px;background:#cfc7b6"><i style="width:${i/n*100}%"></i></div><section class="card stack" id="play" style="max-width:720px;margin:0 auto"></section>`;window.scrollTo(0,0);return $('#play')};
const finish=(r,n,missed,again)=>{document.body.classList.remove('run');app.innerHTML=`<div class="top"><h1>${r===n?'All correct':r/n>=.7?'Solid round':'Worth another pass'}</h1></div><section class="card"><p class="score">${r}<span class="mute" style="font-size:28px"> of ${n}</span></p><div class="row" style="margin-top:18px"><button class="btn" id="again">Go again</button><a class="btn line" href="#practice">All activities</a></div></section>${missed.length?`<section class="gap"><h2>Read these again</h2><div class="list two">${missed.map(topicRow).join('')}</div></section>`:''}`;$('#again').onclick=again;window.scrollTo(0,0)};
const nextBtn=(el,last,f)=>{el.insertAdjacentHTML('beforeend',`<button class="btn" id="nx" style="width:100%">${last?'See results':'Next'}</button>`);const b=$('#nx');b.onclick=f;b.focus({preventScroll:true});b.scrollIntoView({block:'nearest'})};

V.quiz=sys=>{const pool=T.filter(t=>sys?t.a===sys:inGroup(area,t.a));
  // Missed and unseen questions come first.
  const qs=shuffle(pool).sort((a,b)=>{const f=t=>{const q=S.q[t.id];return q?q.r/q.n+.01*q.n:.45};return f(a)-f(b)}).slice(0,10);const list=shuffle(qs),miss=[];let r=0;
  const go=i=>{if(i>=list.length)return finish(r,list.length,miss,()=>V.quiz(sys));const t=list[i],el=run(sys?sysOf[sys].n+' quiz':'Mixed quiz',i,list.length);
    question(el,t,ok=>{ok?r++:miss.push(t);$('.res',el).insertAdjacentHTML('beforeend',`<a class="btn text" href="#t-${t.id}">Open ${esc(t.n)}</a>`);nextBtn(el,i===list.length-1,()=>go(i+1))})};go(0)};

const flash=(ids,title,again)=>{let i=0,r=0;const miss=[];if(!ids.length)return V.practice();
  const go=()=>{if(i>=ids.length)return finish(r,ids.length,miss,again);const t=byId[ids[i]],drug=!!t.how,el=run(title,i,ids.length);
    el.innerHTML=`<div class="face"><p class="mute">${drug?'What does this do, and who should avoid it?':'What is it, and what do you do first?'}</p><p class="stem">${esc(drug?t.n:t.x)}</p>${drug?`<p>${esc(t.ex)}</p>`:''}</div><button class="btn" id="flip" style="width:100%">Show answer</button>`;
    $('#flip').onclick=()=>{el.innerHTML=(drug?`<h2 style="font-size:24px">${esc(t.n)}</h2><div class="drug">${dl_(t)}</div>`:`<p class="mute">${esc(t.x)}</p><h2 style="font-size:26px">${esc(t.n)}</h2><div><h3>${t.l&&t.l.t||'Treatment'}</h3><ul class="sec" style="padding:6px 0 0">${t.t.slice(0,3).map(x=>`<li>${md(x)}</li>`).join('')}</ul></div><div class="why">${md(t.m)}</div><a class="btn text" href="#t-${t.id}">Open full sheet</a>`)+rateBar(t.id);
      $$('[data-rate]',el).forEach(b=>b.onclick=()=>{const g=+b.dataset.rate;rate(t.id,g);if(g===2)r++;else if(g===0)miss.push(t);i++;go()})}};go()};
V.cards=()=>{const dd=due();const d=dd.filter(k=>byId[k].how||inGroup(area,byId[k].a)).slice(0,12);const ids=d.concat(fresh().filter(t=>inGroup(area,t.a)).slice(0,Math.max(0,8-d.length)).map(t=>t.id));flash(ids.length?ids:shuffle(T.filter(t=>inGroup(area,t.a))).slice(0,8).map(t=>t.id),'Flashcards',V.cards)};
V.drugcards=()=>{const pool=area==='all'||area==='im'?D.filter(d=>area==='all'||!/Women|Labor/.test(d.a)):D.filter(d=>area==='ld'?/Labor/.test(d.a):/Women|Labor/.test(d.a));flash(shuffle(pool).sort((a,b)=>((S.c[a.id]||{b:-.5}).b)-((S.c[b.id]||{b:-.5}).b)).slice(0,8).map(d=>d.id),'Drug recall',V.drugcards)};

V.match=()=>{const five=shuffle(T.filter(t=>inGroup(area,t.a))).slice(0,5),el=run('Match',0,1);let a=null,b=null,left=5;const miss=new Set;$('.top .mute').textContent='5 pairs';
  el.innerHTML=`<p class="mute">Tap a clue, then its diagnosis.</p><div class="pair"><div>${shuffle(five).map(t=>`<button class="opt" data-l="${t.id}">${esc(t.x)}</button>`).join('')}</div><div>${shuffle(five).map(t=>`<button class="opt" data-r="${t.id}">${esc(t.n)}</button>`).join('')}</div></div><div aria-live="polite" id="say" class="mute" style="min-height:24px"></div>`;
  const pick=(btn,side)=>{$$(`[data-${side}]`).forEach(x=>x.classList.remove('sel'));btn.classList.add('sel');if(side==='l')a=btn;else b=btn;if(!a||!b)return;
    const A=a,B=b;a=b=null;if(A.dataset.l===B.dataset.r){[A,B].forEach(x=>{x.classList.remove('sel');x.classList.add('ok');x.disabled=true});$('#say').textContent='Matched';if(!--left){five.forEach(t=>answerMatch(t,!miss.has(t.id)));nextBtn(el,true,()=>finish(5-miss.size,5,five.filter(t=>miss.has(t.id)),V.match))}}
    else{miss.add(A.dataset.l);[A,B].forEach(x=>{x.classList.remove('sel');x.classList.add('no');setTimeout(()=>x.classList.remove('no'),600)});$('#say').textContent='Not a pair. Try again.'}};
  $$('[data-l]').forEach(x=>x.onclick=()=>pick(x,'l'));$$('[data-r]').forEach(x=>x.onclick=()=>pick(x,'r'))};
const answerMatch=(t,ok)=>{log('k');if(!ok){S.c[t.id]={b:0,d:today(),t:Date.now()}}save()};

V.order=()=>{const pool=shuffle(ORDERS.filter(o=>inGroup(area,o.a))),list=pool.slice(0,3),miss=[];let r=0;
  const go=i=>{if(i>=list.length)return finish(r,list.length,miss,V.order);const o=list[i],el=run('Put it in order',i,list.length);let n=0,bad=0;
    el.innerHTML=`<p class="stem">${esc(o.t)}</p><p class="mute">Tap what comes next.</p><ol class="stack" id="ok"></ol><div class="stack" id="pool">${shuffle(o.s).map(s=>`<button class="opt">${esc(s)}</button>`).join('')}</div><p id="say" aria-live="polite" class="mute" style="min-height:24px"></p>`;
    $$('#pool .opt').forEach(b=>b.onclick=()=>{if(b.textContent===o.s[n]){n++;$('#ok').insertAdjacentHTML('beforeend',`<li class="num"><b>${n}</b><span>${esc(o.s[n-1])}</span></li>`);b.remove();$('#say').textContent='';if(n===o.s.length){log('k');save();bad?miss.push(byId[o.topic]):r++;$('#say').textContent=bad?plural(bad,'wrong tap')+' this time.':'Right the first time.';nextBtn(el,i===list.length-1,()=>go(i+1))}}
      else{bad++;b.classList.add('no');setTimeout(()=>b.classList.remove('no'),500);$('#say').textContent='Something comes before that.'}})};go(0)};

V.sort=()=>{const o=shuffle(SORTS.filter(s=>inGroup(area,s.a)))[0],list=shuffle(o.i);let r=0;
  const go=i=>{if(i>=list.length){log('k');save();return finish(r,list.length,[],V.sort)}const [txt,ans]=list[i],el=run(esc(o.t),i,list.length);
    el.innerHTML=`<div class="face" style="min-height:160px"><p class="stem">${esc(txt)}</p></div><div class="stack">${o.b.map((b,k)=>`<button class="opt" data-k="${k}">${esc(b)}</button>`).join('')}</div>`;
    $$('[data-k]').forEach((b,k,all)=>b.onclick=()=>{all.forEach((x,j)=>{x.disabled=true;x.classList.add(j===ans?'ok':j===k?'no':'done')});if(k===ans)r++;nextBtn(el,i===list.length-1,()=>go(i+1))})};go(0)};

V.dump=id=>{const t=byId[id]||shuffle(T.filter(t=>inGroup(area,t.a)))[0],el=run('Brain dump',0,1);$('.top .mute').textContent='';
  let draft='';try{const d=JSON.parse(localStorage.getItem('rounds-draft')||'{}');if(d.id===t.id)draft=d.v}catch{}
  el.innerHTML=`<h2 style="font-size:26px">${esc(t.n)}</h2><label for="bd" class="mute">Causes, signs, tests, treatment, what not to miss. Two minutes, no peeking.</label><textarea id="bd" rows="9">${esc(draft)}</textarea><button class="btn" id="cmp" style="width:100%">Compare with the sheet</button><button class="btn text" id="skip" style="width:100%">Give me another topic</button>`;
  $('#bd').oninput=e=>{try{localStorage.setItem('rounds-draft',JSON.stringify({id:t.id,v:e.target.value}))}catch{}};
  $('#skip').onclick=()=>V.dump();
  $('#cmp').onclick=()=>{const mine=$('#bd').value.trim();try{localStorage.removeItem('rounds-draft')}catch{}
    el.innerHTML=`<h2 style="font-size:26px">${esc(t.n)}</h2>${mine?`<div class="why" style="white-space:pre-wrap">${esc(mine)}</div>`:''}<p class="mute">Tick what you had.</p>${SECT.map(([k,l])=>`<div><h3>${t.l&&t.l[k]||l}</h3>${t[k].map(x=>`<button class="check" aria-pressed="false"><i>${icon('tick',16)}</i><span>${md(x)}</span></button>`).join('')}</div>`).join('')}<button class="btn" id="dn" style="width:100%">Finish</button>`;window.scrollTo(0,0);
    $$('.check').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'));
    $('#dn').onclick=()=>{const n=$$('.check').length,r=$$('.check[aria-pressed=true]').length;rate(t.id,r/n>=.7?2:r/n>=.4?1:0);finish(r,n,r/n>=.7?[]:[t],()=>V.dump())}}};

// ---------- drugs ----------
const dl_=(d,rows=DROWS)=>`<dl>${rows.map(([k,l])=>`<dt>${l}</dt><dd>${md(d[k])}</dd>`).join('')}</dl>`;
const SETS=[['cls','Classes','Drug cards'],['im','Internal','Top 100: internal medicine'],['ob','OB/GYN','Top 100: OB/GYN'],['ld','Labor','Top 100: labor and delivery']];
const TROWS=[['use','Use for'],['dose','Usual dose'],['w','Watch']];
let drugSet='cls';
V.drugs=only=>openDrugs('cls',only);
V.top=a=>{const [k,id]=(a||'im').split('-');openDrugs(SETS.some(s=>s[0]===k)?k:'im',id)};
const openDrugs=(set,only)=>{drugSet=set;const top=set!=='cls',list=top?TOP.filter(d=>d.k===set):D,gs=[...new Set(list.map(d=>d.a))],title=SETS.find(s=>s[0]===set)[2],hit=only&&list.find(d=>d.id===only);
  if(hit)drugGroup=hit.a;if(!gs.includes(drugGroup))drugGroup=gs[0];
  app.innerHTML=`<div class="top"><h1>${title}</h1></div><div class="seg" role="group" aria-label="Drug list">${SETS.map(s=>`<button data-set="${s[0]}" aria-pressed="${s[0]===set}">${s[1]}</button>`).join('')}</div>
  <div class="chips" role="group" aria-label="Section">${gs.map(g=>`<button data-dg="${g}" aria-pressed="${g===drugGroup}">${g}</button>`).join('')}</div>
  <div class="row" style="justify-content:space-between;align-items:center;margin-top:10px"><button class="sw" id="dh" role="switch" aria-checked="${drugHide}">Hide key words<i></i></button><div class="row">${top?`<a class="btn" href="#topquiz-${set}">Quiz me</a>`:''}${pdfBtn('dp',top?'PDF':'All cards PDF')}</div></div><div id="dc" class="drugs"></div>
  ${top?'<p class="mute sm gap">Doses are usual starting points for adults unless the card says newborn. Check a drug reference, kidney function and your unit protocol before ordering.</p>':''}`;
  const draw=()=>{const e=$('#dc');e.classList.toggle('hide',drugHide);e.innerHTML=list.filter(d=>d.a===drugGroup).map(d=>`<article class="card drug" id="c-${d.id}"><h2>${esc(d.n).replace(/\//g,'/<wbr>')}</h2><p class="mute sm" style="margin-top:4px">${esc(top?(d.br===d.n?'':d.br):d.ex)}</p>${top?`<p style="margin-top:6px"><mark>${esc(d.cl)}</mark></p>`:''}${dl_(d,top?TROWS:DROWS)}</article>`).join('')};draw();
  $('#dc').onclick=e=>{const m=e.target.closest('mark');if(m&&drugHide)m.classList.toggle('on')};
  $$('[data-set]').forEach(b=>b.onclick=()=>{location.hash=b.dataset.set==='cls'?'drugs':'top-'+b.dataset.set});
  $$('[data-dg]').forEach(b=>b.onclick=()=>{drugGroup=b.dataset.dg;$$('[data-dg]').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
  on('#dh',b=>{drugHide=!drugHide;b.setAttribute('aria-checked',drugHide);draw()});on('#dp',b=>makePdf(title,doc=>top?SheetPDF.top(doc,list,title):SheetPDF.drugs(doc,D,'Pharmacology quick reference'),b));
  $$('[data-set][aria-pressed=true],[data-dg][aria-pressed=true]').forEach(c=>c.parentNode.scrollLeft=c.offsetLeft-60);
  if(hit)setTimeout(()=>{const c=$('#c-'+only);if(c)c.scrollIntoView({block:'start'})},30);
};
// Wrong choices never share a main word with the right class, so only one answer fits.
const keyWords=c=>c.toLowerCase().match(/[a-z0-9]{4,}/g)||[];
const topQuestion=d=>{const kw=keyWords(d.cl),wrong=[];for(const x of shuffle(TOP.filter(x=>x.k===d.k)))if(wrong.length<3&&x.cl!==d.cl&&!wrong.includes(x.cl)&&!keyWords(x.cl).some(w=>kw.includes(w)))wrong.push(x.cl);
  const plain=s=>s.replace(/\*\*/g,'');return {...d,q:[`What class is ${d.n}${d.br===d.n?'':' ('+d.br+')'}?`,d.cl,...wrong,`Use: ${plain(d.use)}. Dose: ${plain(d.dose)}. Watch: ${plain(d.w)}.`]}};
V.topquiz=set=>{const list=shuffle(TOP.filter(d=>set?d.k===set:area==='all'||d.k===area)).slice(0,10).map(topQuestion),miss=[];let r=0;
  const go=i=>{if(i>=list.length)return finish(r,list.length,miss,()=>V.topquiz(set));const d=list[i],el=run('Top 100 quiz',i,list.length);
    question(el,d,ok=>{ok?r++:miss.push(d);nextBtn(el,i===list.length-1,()=>go(i+1))})};go(0)};

// ---------- progress ----------
V.progress=()=>{const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const l=S.l[ymd(d)]||{};return {n:d.toLocaleDateString('en-US',{weekday:'short'}),q:l.n||0,k:l.k||0}});
  const max=Math.max(5,...days.map(d=>Math.max(d.q,d.k))),tot=Object.values(S.q).reduce((a,q)=>[a[0]+q.r,a[1]+q.n],[0,0]),strong=Object.keys(S.c).filter(k=>byId[k]&&S.c[k].b>=4).length,any=days.some(d=>d.q+d.k);
  const rows=SYSTEMS.map(s=>{const q=T.filter(t=>t.a===s.id).reduce((a,t)=>{const x=S.q[t.id];return x?[a[0]+x.r,a[1]+x.n]:a},[0,0]);return {s,p:q[1]?q[0]/q[1]:null,n:q[1]}}).filter(r=>r.p!==null).sort((a,b)=>a.p-b.p);
  const weak=T.filter(t=>S.q[t.id]&&S.q[t.id].r/S.q[t.id].n<.6).slice(0,6);
  app.innerHTML=`<div class="top"><h1>Progress</h1></div><div class="stat"><section class="card" style="background:var(--brown)"><p class="score">${strong}</p><p>in long-term memory</p></section><section class="card" style="background:var(--green)"><p class="score">${tot[1]?Math.round(tot[0]/tot[1]*100)+'%':'0'}</p><p>${tot[1]?'quiz accuracy':'quiz questions so far'}</p></section></div>
  <section class="card" style="margin-top:12px"><h2>Last 7 days</h2>${any?`<div class="days">${days.map(d=>`<div role="img" aria-label="${d.n}: ${d.k} cards, ${d.q} questions"><span class="mute">${d.k+d.q||''}</span><span class="col"><i style="height:${d.k/max*100}%"></i><i style="height:${d.q/max*100}%"></i></span><span class="mute">${d.n}</span></div>`).join('')}</div><div class="key sm"><span>Cards</span><span>Questions</span></div>`:'<p class="mute" style="margin-top:8px">Your daily cards and questions will show here after your first session.</p>'}</section>
  ${rows.length?`<section class="card" style="margin-top:12px"><h2>Quiz accuracy, weakest first</h2>${rows.map(r=>`<a class="sysrow" href="#sys-${r.s.id}"><span>${r.s.n}</span><b>${Math.round(r.p*100)}%</b><span class="bar"><i style="width:${r.p*100}%;background:${COLOR[r.s.k]}"></i></span></a>`).join('')}</section>`:''}
  ${weak.length?`<section class="gap"><h2>Study these next</h2><div class="list two">${weak.map(topicRow).join('')}</div></section>`:''}
  <section class="gap mute sm" style="max-width:70ch"><p>A card counts as long-term memory once you have recalled it over at least 16 days. Forgotten cards come back the same day.</p><p style="margin-top:8px">Written December 2026 from general medical knowledge and checked in part against ACOG guidance (labor 2024, fetal monitoring 2025), AHA/ACC (ACS and hypertension 2025, lipids and PE 2026), AHA/ASA stroke 2026, Surviving Sepsis 2026, GOLD 2026, ATS pneumonia 2025 and ACG H. pylori 2024. It has not been reviewed by a clinician. Confirm doses and protocols before patient care.</p></section>`;
};

// ---------- routing ----------
const NAV=[['today','Today','home'],['library','Topics','book'],['practice','Practice','play'],['drugs','Drugs','pill'],['progress','Progress','chart']];
const render=()=>{document.body.classList.remove('run');const h=(location.hash.slice(1)||'today').split('-'),k=h[0],a=h.slice(1).join('-');
  const v=k==='d'?()=>V.drugs(a):V[k]?()=>V[k](a||undefined):V.today;v();
  const tab={t:'library',sys:'library',d:'drugs',quiz:'practice',cards:'practice',match:'practice',order:'practice',sort:'practice',dump:'practice',drugcards:'practice',top:'drugs',topquiz:'practice'}[k]||(V[k]?k:'today');
  $('nav').innerHTML=NAV.map(([id,n,i])=>`<a href="#${id}"${id==='practice'?' class="mid"':''}${tab===id?' aria-current="page"':''}>${id==='practice'?`<span>${icon(i)}</span>`:icon(i)}${n}</a>`).join('')};
const route=()=>{render();window.scrollTo(0,0);app.focus({preventScroll:true})};
addEventListener('hashchange',route);
// Tapping the link of the screen you are already on starts it again.
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.getAttribute('href')===location.hash)route()});
render();
}
