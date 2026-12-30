// One-page Letter PDFs drawn with jsPDF. Used by the app, and by make_book.js for the full book.
(function(root){
  const INK='#1d1c18', MUTE='#6b675c', LINE='#d8d1c2', W=612, H=792, MX=36;
  const COL={im:'#4f6040',ob:'#6b4430',ld:'#8a693a',rx:'#1d1c18'};
  const TINT={p:'#f3efe6',s:'#f3efe6',d:'#f3efe6',t:'#e3e8da',w:'#f1e2cc'};
  const LABEL={p:'Causes and risks',s:'Signs and symptoms',d:'Diagnosis',t:'Treatment',w:"Don't miss"};
  const hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
  function choices(t){const o=t.q.slice(1,5).map((x,i)=>({x,ok:i===0}));let h=hash(t.id);
    for(let i=3;i>0;i--){h=(h*1103515245+12345)>>>0;const j=(h>>>8)%(i+1);[o[i],o[j]]=[o[j],o[i]]}return o}

  function create(jsPDF,fonts){
    const doc=new jsPDF({unit:'pt',format:'letter',compress:true});
    for(const [k,st] of [['r','normal'],['b','bold']]){doc.addFileToVFS('fig-'+k+'.ttf',fonts[k]);doc.addFont('fig-'+k+'.ttf','Fig',st)}
    doc.setFont('Fig','normal');return doc}

  const words=s=>{const out=[];s.split(/(\*\*.+?\*\*)/).forEach(seg=>{if(!seg)return;const b=seg.startsWith('**')&&seg.endsWith('**')&&seg.length>4;
    (b?seg.slice(2,-2):seg).split(/(\s+)/).forEach(w=>{if(w)out.push({w,b})})});return out};
  // Wraps **bold** text. Draws when y is given, always returns the height used.
  function rich(doc,s,x,y,w,size,o={}){
    const lh=size*1.27;doc.setFontSize(size);let line=[],lw=0,n=0;
    const flush=()=>{while(line.length&&/^\s+$/.test(line[line.length-1].w))line.pop();
      if(y!=null){let cx=x;const by=y+n*lh+size*.82;
        for(const q of line){doc.setFont('Fig',q.b||o.bold?'bold':'normal');
          if(o.blank&&q.b&&!/^\s+$/.test(q.w)){doc.setDrawColor(o.color||MUTE);doc.setLineWidth(.7);doc.line(cx,by+1.5,cx+q.m-1,by+1.5)}
          else{doc.setTextColor(o.color||INK);doc.text(q.w,cx,by)}
          cx+=q.m}}
      line=[];lw=0;n++};
    const groups=[];for(const q of words(s)){doc.setFont('Fig',q.b||o.bold?'bold':'normal');q.m=doc.getTextWidth(q.w);
      const sp=/^\s+$/.test(q.w),g=groups[groups.length-1];if(!sp&&g&&!g.sp)g.push(q);else groups.push(Object.assign([q],{sp}))}
    for(const g of groups){const m=g.reduce((a,q)=>a+q.m,0);
      if(lw+m>w&&line.length&&!g.sp)flush();
      if(!line.length&&g.sp)continue;
      line.push(...g);lw+=m}
    if(line.length)flush();return n*lh}

  function box(doc,key,items,x,y,w,size,o,h){
    const pad=9,ls=size+.5;const inner=w-pad*2-9;let yy=y+pad;const draw=h!=null;
    if(draw){doc.setFillColor(TINT[key]);doc.roundedRect(x,y,w,h,7,7,'F');doc.setFont('Fig','bold');doc.setFontSize(ls);doc.setTextColor(o.col);doc.text(o.lab&&o.lab[key]||LABEL[key],x+pad,yy+ls*.8)}
    yy+=ls*1.45;
    for(const it of items){if(draw){doc.setFillColor(o.col);doc.circle(x+pad+2,yy+size*.52,1.4,'F')}
      yy+=rich(doc,it,x+pad+9,draw?yy:null,inner,size,o)+size*.28}
    return yy-y+pad-size*.28}

  function figure(doc,f,x,y,w){const k=w/340;
    for(const q of f.d){
      if(q.r){doc.setFillColor(q.c);doc.rect(x+q.r[0]*k,y+q.r[1]*k,q.r[2]*k,q.r[3]*k,'F')}
      else if(q.p){doc.setDrawColor(q.c);doc.setLineWidth((q.w||1)*k);doc.setLineCap('round');doc.setLineJoin('round');doc.setLineDashPattern(q.dash?[3,3]:[],0);
        const [a,...r]=q.p;let px=a[0],py=a[1];doc.lines(r.map(([u,v])=>{const d=[(u-px)*k,(v-py)*k];px=u;py=v;return d}),x+a[0]*k,y+a[1]*k,[1,1],'S',false);doc.setLineDashPattern([],0)}
      else{doc.setFont('Fig',q.b?'bold':'normal');doc.setFontSize(q.s*k);doc.setTextColor(q.c);doc.text(q.t,x+q.x*k,y+q.y*k,{align:q.a==='middle'?'center':'left'})}}
    return f.h*k}

  function table(doc,c,x,y,w,size,o){const n=c[0].length,first=n>3?w*.2:w*.26,cw=(w-first)/(n-1);let yy=y;
    c.forEach((r,i)=>{const hs=r.map((v,j)=>rich(doc,v,0,null,(j?cw:first)-10,size,{bold:!i||!j}));const h=Math.max(...hs)+6;
      if(o.draw){if(!i){doc.setFillColor(o.col);doc.rect(x,yy,w,h,'F')}else{doc.setDrawColor(LINE);doc.setLineWidth(.6);doc.line(x,yy+h,x+w,yy+h)}
        r.forEach((v,j)=>rich(doc,v,x+(j?first+(j-1)*cw:0)+6,yy+3,(j?cw:first)-10,size,{bold:!i||!j,color:i?INK:'#ffffff'}))}
      yy+=h});return yy-y}

  function layout(doc,t,sys,o,size,draw){
    const w=W-MX*2,gap=9,half=(w-gap)/2,col=o.col=COL[sys.k];o.lab=t.l;let y=0;
    const titleSize=25;doc.setFont('Fig','bold');doc.setFontSize(titleSize);const ts=Math.min(titleSize,titleSize*(w-90)/doc.getTextWidth(t.n));
    if(draw){doc.setFillColor(col);doc.rect(0,0,W,86,'F');doc.setFont('Fig','normal');doc.setFontSize(9.5);doc.setTextColor('#ffffff');doc.text(sys.n+(o.blank?'  ·  Recall worksheet':''),MX,26);
      doc.setFont('Fig','bold');doc.setFontSize(ts);doc.text(t.n,MX,50);rich(doc,t.g,MX,60,w,11.5,{color:'#ffffff'})}
    y=98;
    const two=(a,b)=>{const ha=box(doc,a,t[a],0,0,half,size,o),hb=box(doc,b,t[b],0,0,half,size,o),h=Math.max(ha,hb);
      if(draw){box(doc,a,t[a],MX,y,half,size,o,h);box(doc,b,t[b],MX+half+gap,y,half,size,o,h)}y+=h+gap};
    two('p','s');two('d','t');
    let h=box(doc,'w',t.w,0,0,w,size,o);if(draw)box(doc,'w',t.w,MX,y,w,size,o,h);y+=h+gap;
    if(t.c)y+=table(doc,t.c,MX,y,w,size,{...o,draw})+gap;
    if(t.f){const f=root.FIGS[t.f],fw=Math.min(w,f.h>130?330:400),fx=MX+(w-fw)/2;if(draw)figure(doc,f,fx,y,fw);y+=f.h*fw/340+3;
      if(draw){doc.setFont('Fig','normal');doc.setFontSize(8.5);doc.setTextColor(MUTE);doc.text(f.cap,W/2,y+7,{align:'center'})}y+=12+gap}
    h=rich(doc,t.m,0,null,w-118,size+1)+16;if(draw){doc.setFillColor(col);doc.roundedRect(MX,y,w,h,7,7,'F');doc.setFont('Fig','bold');doc.setFontSize(size+1);doc.setTextColor('#ffffff');doc.text('Memory hook',MX+10,y+8+(size+1)*.82);rich(doc,t.m,MX+106,y+8,w-118,size+1,{color:'#ffffff',blank:o.blank})}y+=h+gap+2;
    if(draw){doc.setFont('Fig','bold');doc.setFontSize(size+1);doc.setTextColor(col);doc.text('Test yourself',MX,y+size)}y+=size*1.6;
    y+=rich(doc,t.q[0],MX,draw?y:null,w,size)+4;
    const cs=choices(t);for(let i=0;i<4;i+=2){const a='ABCD'[i]+'.  '+cs[i].x,b='ABCD'[i+1]+'.  '+cs[i+1].x;const hh=Math.max(rich(doc,a,MX,draw?y:null,half,size),rich(doc,b,MX+half+gap,draw?y:null,half,size));y+=hh+2}
    return y}

  function sheet(doc,t,sys,o={}){
    let size=12;while(size>7.6&&layout(doc,t,sys,{...o},size,false)>H-52)size-=.2;
    const end=layout(doc,t,sys,{...o},size,true);
    // Answer is printed upside down so it does not give itself away.
    const cs=choices(t),i=cs.findIndex(c=>c.ok);doc.setFont('Fig','normal');doc.setFontSize(8);doc.setTextColor(MUTE);
    const lines=doc.splitTextToSize('ABCD'[i]+'. '+t.q[5],W-MX*2-6);lines.forEach((l,n)=>doc.text(l,W-MX,H-26-n*9.5,{angle:180}));
    doc.setFontSize(7.5);doc.text('Study aid. Confirm doses and protocols before patient care.',MX,H-9);
    return {size,end}}

  function drugs(doc,list,title){
    const w=(W-MX*2-10)/2,rows=[['how','Works by'],['use','Use for'],['ae','Side effects'],['no','Avoid'],['tip','Pearl']];let first=true;
    const head=()=>{doc.setFillColor(COL.rx);doc.rect(0,0,W,48,'F');doc.setFont('Fig','bold');doc.setFontSize(18);doc.setTextColor('#ffffff');doc.text(title,MX,31);
      doc.setFont('Fig','normal');doc.setFontSize(7.5);doc.setTextColor(MUTE);doc.text('Study aid. Confirm doses and protocols before patient care.',MX,H-9)};
    const card=(d,x,y,h)=>{const s=9;let yy=y+10;const go=h!=null;if(go){doc.setFillColor('#f3efe6');doc.roundedRect(x,y,w,h,7,7,'F')}
      yy+=rich(doc,d.n,x+10,go?yy:null,w-20,12.5,{bold:true,color:COL.im})+1;yy+=rich(doc,d.ex,x+10,go?yy:null,w-20,s,{color:MUTE})+4;
      for(const [k,l] of rows){if(go){doc.setFont('Fig','bold');doc.setFontSize(8.2);doc.setTextColor(COL.ob);doc.text(l,x+10,yy+s*.82)}yy+=rich(doc,d[k],x+66,go?yy:null,w-76,s)+3}
      return yy-y+7};
    let y=[60,60];head();
    for(const d of list){const h=card(d,0,0);let c=y[0]<=y[1]?0:1;if(y[c]+h>H-24){c=1-c;if(y[c]+h>H-24){doc.addPage();head();y=[60,60];c=0}}
      card(d,MX+c*(w+10),y[c],h);y[c]+=h+10}}

  function top(doc,list,title){
    const X=[MX,MX+150,MX+262,MX+410],CW=[144,106,142,130],s=8.6;let y,grp;
    const head=()=>{doc.setFillColor(COL.im);doc.rect(0,0,W,48,'F');doc.setFont('Fig','bold');doc.setFontSize(18);doc.setTextColor('#ffffff');doc.text(title,MX,31);
      doc.setFont('Fig','normal');doc.setFontSize(7.5);doc.setTextColor(MUTE);doc.text('Study aid, usual adult doses unless marked newborn. Confirm before patient care.',MX,H-9);
      doc.setFont('Fig','bold');doc.setFontSize(8.5);doc.setTextColor(COL.ob);['Drug and class','Use for','Usual dose','Watch'].forEach((t,i)=>doc.text(t,X[i],62));y=68};
    head();
    for(const d of list){const cells=yy=>[rich(doc,d.n,X[0],yy,CW[0],s+.8,{bold:true})+rich(doc,(d.br===d.n?'':d.br+'. ')+d.cl,X[0],yy==null?null:yy+rich(doc,d.n,0,null,CW[0],s+.8,{bold:true}),CW[0],s-.6,{color:MUTE}),...['use','dose','w'].map((k,i)=>rich(doc,d[k],X[i+1],yy,CW[i+1],s))];
      const h=Math.max(...cells(null))+7,g=d.a!==grp;if(y+h+(g?20:0)>H-22)doc.addPage(),head();
      if(g){grp=d.a;doc.setFont('Fig','bold');doc.setFontSize(11.5);doc.setTextColor(COL.im);doc.text(grp,MX,y+13);y+=19}
      cells(y+3);y+=h;doc.setDrawColor(LINE);doc.setLineWidth(.5);doc.line(MX,y,W-MX,y)}}

  function drills(doc,orders,sorts){
    let y;const head=t=>{doc.setFillColor(COL.im);doc.rect(0,0,W,48,'F');doc.setFont('Fig','bold');doc.setFontSize(18);doc.setTextColor('#ffffff');doc.text(t,MX,31);y=64};
    const shuffle=(a,id)=>{a=a.slice();let h=hash(id);for(let i=a.length-1;i>0;i--){h=(h*1103515245+12345)>>>0;const j=(h>>>8)%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
    const key=[];const title='Practice: number the steps in order';head(title);
    orders.forEach(o=>{const n=o.s.length*17+30;if(y+n>H-30){doc.addPage();head(title)}y+=rich(doc,o.t,MX,y,W-MX*2,12.5,{bold:true,color:COL.ob})+4;
      const sh=shuffle(o.s,o.id);sh.forEach(s=>{doc.setDrawColor(MUTE);doc.setLineWidth(.7);doc.line(MX+4,y+11,MX+24,y+11);rich(doc,s,MX+32,y,W-MX*2-32,10.5);y+=17});
      key.push(o.t+': '+sh.map(s=>o.s.indexOf(s)+1).join(', '));y+=12});
    const t2='Practice: sort each clue';doc.addPage();head(t2);
    sorts.forEach(o=>{const n=Math.ceil(o.i.length/2)*17+48;if(y+n>H-30){doc.addPage();head(t2)}y+=rich(doc,o.t,MX,y,W-MX*2,12.5,{bold:true,color:COL.ob})+2;y+=rich(doc,o.b.map((b,i)=>'ABC'[i]+' = '+b).join('     '),MX,y,W-MX*2,10,{color:MUTE})+5;
      o.i.forEach(([s],i)=>{const x=MX+(i%2)*270;doc.setDrawColor(MUTE);doc.line(x+4,y+11,x+24,y+11);rich(doc,s,x+32,y,230,10.5);if(i%2||i===o.i.length-1)y+=17});
      key.push(o.t+' '+o.i.map(v=>'ABC'[v[1]]).join(', '));y+=12});
    doc.addPage();head('Practice answers');key.forEach(k=>{y+=rich(doc,k,MX,y,W-MX*2,10.5)+6})}

  function cover(doc,systems,topics){
    doc.setFillColor(COL.im);doc.rect(0,0,W,150,'F');doc.setFont('Fig','bold');doc.setFontSize(32);doc.setTextColor('#ffffff');doc.text('Medicine and OB/GYN study sheets',MX,72);
    doc.setFont('Fig','normal');doc.setFontSize(12);doc.text('One page per topic, then drug cards and practice drills',MX,98);doc.text('Topics follow the 2025 PANCE blueprint. Written December 2026.',MX,116);
    const cw=172,y=[172,172,172];let page=2;for(const s of systems){const ts=topics.filter(t=>t.a===s.id),c=y.indexOf(Math.min(...y)),x=MX+c*(cw+12);
      doc.setFont('Fig','bold');doc.setFontSize(11);doc.setTextColor(COL[s.k]);doc.text(s.n,x,y[c]);let yy=y[c]+13;
      doc.setFont('Fig','normal');for(const t of ts){doc.setFontSize(8);const m=doc.getTextWidth(t.n);if(m>cw-16)doc.setFontSize(8*(cw-16)/m);doc.setTextColor(INK);doc.textWithLink(t.n,x,yy,{pageNumber:page});doc.setFontSize(8);doc.setTextColor(MUTE);doc.text(String(page),x+cw,yy,{align:'right'});page++;yy+=11}
      y[c]=yy+11}
    if(Math.max(...y)>H-10)throw new Error('contents overflow '+y)}

  root.SheetPDF={create,cover,sheet,drugs,top,drills,rich,choices,COL};
})(typeof window==='undefined'?globalThis:window);
