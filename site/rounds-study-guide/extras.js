// Ordering drills, sorting drills and the small diagrams shared by the app and the PDFs.
window.ORDERS = [
  {id:'o1', a:'ld', t:'Cardinal movements of labor', s:['Engagement','Descent','Flexion','Internal rotation','Extension','External rotation','Expulsion'], topic:'cardinal'},
  {id:'o2', a:'ld', t:'Shoulder dystocia', s:['Call for help and note the time','McRoberts position','Suprapubic pressure','Deliver the posterior arm or rotate the shoulders','Move to all fours','Zavanelli as a last resort'], topic:'shoulder'},
  {id:'o3', a:'pp', t:'Postpartum hemorrhage from atony', s:['Massage the uterus and call for help','Oxytocin','Tranexamic acid and a second uterotonic','Balloon or vacuum device','Compression sutures or embolization','Hysterectomy'], topic:'pph'},
  {id:'o4', a:'pn', t:'Eclamptic seizure', s:['Left side, airway and oxygen','Magnesium 4 to 6 g IV','Treat BP of 160/110 or higher','Stabilize the mother','Deliver'], topic:'preec'},
  {id:'o5', a:'ld', t:'Cord prolapse', s:['Lift the presenting part with your hand','Call for help and an emergency cesarean','Knee-chest or steep Trendelenburg','Move to the OR with your hand still in place','Deliver'], topic:'cord'},
  {id:'o6', a:'en', t:'DKA', s:['Start IV fluids','Check potassium','Start insulin if K is 3.5 or more','Add dextrose when glucose is under 250','Give basal insulin when the gap closes','Stop the drip 1 to 2 hours later'], topic:'dka'},
  {id:'o7', a:'re', t:'Severe hyperkalemia with a wide QRS', s:['IV calcium','Insulin with dextrose','Albuterol','Remove potassium: binder, diuretic or dialysis'], topic:'potassium'},
  {id:'o8', a:'ne', t:'Convulsive status epilepticus', s:['Airway, glucose, IV access','Lorazepam IV or midazolam IM','Repeat the benzodiazepine once','Levetiracetam, fosphenytoin or valproate','Intubate and start an anesthetic drip'], topic:'seizure'},
  {id:'o9', a:'id', t:'Septic shock', s:['Lactate and blood cultures','Broad antibiotics within 1 hour','30 mL/kg crystalloid','Norepinephrine to MAP 65','Add vasopressin','Add hydrocortisone'], topic:'sepsis'},
  {id:'o10', a:'en', t:'Pheochromocytoma before surgery', s:['Confirm with plasma metanephrines','Image the adrenals','Alpha-blocker','Beta-blocker','Remove the tumor'], topic:'adrenal'},
  {id:'o11', a:'ld', t:'Newborn who is not breathing', s:['Warm, dry and stimulate','Positive pressure ventilation by 60 seconds','Correct the mask and airway','Chest compressions if HR stays under 60','Epinephrine'], topic:'newborn'},
  {id:'o12', a:'pp', t:'Uterine inversion', s:['Stop oxytocin and call for help','Leave the placenta attached','Push the fundus back up','Relax the uterus if it will not go','Restart oxytocin'], topic:'inversion'}
];
window.SORTS = [
  {id:'s1', a:'pn', t:'Previa or abruption?', b:['Placenta previa','Abruption'], i:[['Painless bleeding',0],['Rigid, tender uterus',1],['Cocaine use',1],['No digital exam',0],['Prior cesareans',0],['Bleeding can be hidden',1],['Leading obstetric cause of DIC',1],['Soft uterus',0]]},
  {id:'s2', a:'ld', t:'Which deceleration?', b:['Early','Late','Variable'], i:[['Head compression',0],['Cord compression',2],['Placental insufficiency',1],['Abrupt drop',2],['Low point matches the peak',0],['Low point after the peak',1],['Try amnioinfusion',2],['Needs no treatment',0]]},
  {id:'s3', a:'gi', t:'Crohn or ulcerative colitis?', b:['Crohn','Ulcerative colitis'], i:[['Skip lesions',0],['Starts in the rectum',1],['Perianal fistula',0],['Pseudopolyps',1],['Full wall thickness',0],['Linked to PSC',1],['Cobblestoning',0],['Cured by colectomy',1]]},
  {id:'s4', a:'re', t:'Nephritic or nephrotic?', b:['Nephritic','Nephrotic'], i:[['RBC casts',0],['Protein over 3.5 g a day',1],['Cola-colored urine',0],['High lipids',1],['Hypertension',0],['Clot risk',1],['Low C3 after strep',0],['Minimal change disease',1]]},
  {id:'s5', a:'pn', t:'Pregnancy: fine or avoid?', b:['Generally fine','Avoid'], i:[['Labetalol',0],['Lisinopril',1],['Enoxaparin',0],['Warfarin',1],['Penicillin',0],['Valproate',1],['Insulin',0],['Isotretinoin',1],['Ibuprofen after 20 weeks',1],['Acetaminophen as needed',0]]},
  {id:'s6', a:'en', t:'DKA or HHS?', b:['DKA','HHS'], i:[['pH 7.1',0],['Glucose 950',1],['Kussmaul breathing',0],['Osmolality 340',1],['Usually type 1',0],['Older adult, slow onset',1],['Large ketones',0]]},
  {id:'s7', a:'gy', t:'Name the vaginitis', b:['BV','Candida','Trichomonas'], i:[['Clue cells',0],['Normal pH',1],['Strawberry cervix',2],['Always treat the partner',2],['Thick white discharge',1],['Fishy odor',0],['Hyphae on KOH',1],['Frothy yellow-green',2]]},
  {id:'s8', a:'ne', t:'Myasthenia or Guillain-Barré?', b:['Myasthenia','Guillain-Barré'], i:[['Worse late in the day',0],['No reflexes',1],['Ptosis',0],['Follows Campylobacter',1],['Thymoma',0],['Starts in the legs',1],['High CSF protein, few cells',1],['Avoid magnesium',0]]},
  {id:'s9', a:'pp', t:'PPH drugs: what rules it out?', b:['Methylergonovine','Carboprost'], i:[['Preeclampsia',0],['Asthma',1],['Chronic hypertension',0],['Coronary disease',0],['Causes heavy diarrhea',1],['Maximum 8 doses',1]]},
  {id:'s10', a:'cv', t:'What kind of shock?', b:['Distributive','Cardiogenic','Obstructive'], i:[['Large PE',2],['Anaphylaxis',0],['Massive MI',1],['Tamponade',2],['Sepsis',0],['Tension pneumothorax',2],['Myocarditis with EF 15%',1],['Spinal cord injury',0]]}
];

// Diagrams: lists of primitives on a 340 x 120 canvas, drawn as SVG on screen and as vectors in the PDF.
// line: {p:[[x,y]..], c, w, dash}   text: {t, x, y, s, c, a, b}   box: {r:[x,y,w,h], c, o}
(function(){
  const K='#1d1c18', G='#4f6040', B='#7b5437', T='#b9966b', M='#6b675c';
  const g=(x,m,s,h)=>h*Math.exp(-((x-m)**2)/(2*s*s));
  // One heartbeat. at = R wave x. Heights in px, baseline y0.
  const beat=(x,at,o={})=>(o.noP?0:g(x,at-(o.pr||18),3,5))-g(x,at-3.2,1,3)+g(x,at,o.w||1.3,o.h||30)-g(x,at+3.4,(o.w||1.3),6)
    +(o.st?(x>at+3&&x<at+24?o.st*Math.min(1,(x-at-3)/3)*Math.min(1,(at+24-x)/6):0):0)+g(x,at+18,o.tw||4.5,o.t||7);
  const strip=(f,y,x0,x1)=>{const p=[];for(let x=x0;x<=x1;x+=.6)p.push([+x.toFixed(1),+(y-f(x)).toFixed(2)]);return p};
  const sum=(rs,o)=>x=>rs.reduce((a,r,i)=>a+beat(x,r,typeof o==='function'?o(i):o),0);
  const wob=(x,a)=>a*(Math.sin(x*.9)+Math.sin(x*1.7+1)+.7*Math.sin(x*2.9));
  const F={};
  F.af={h:114,cap:'Top: atrial fibrillation. Bottom: atrial flutter.',d:[
    {p:strip(x=>sum([24,72,100,158,186,240,300],{noP:1,h:26,t:4})(x)+wob(x,.8),40,0,340),c:K,w:1.2},
    {t:'No P waves, uneven spacing',x:2,y:57,s:11,c:M},
    {p:strip(x=>{const s=(x%17)/17;return sum([30,98,166,234,302],{noP:1,h:24,t:0})(x)+7*(s<.75?s/.75:(1-s)/.25)},92,0,340),c:B,w:1.2},
    {t:'Sawtooth waves, regular',x:2,y:109,s:11,c:M}]};
  F.stemi={h:78,cap:'ST elevation next to a normal beat.',d:[
    {p:strip(sum([34,90],{h:28}),50,0,150),c:M,w:1.2},{t:'Normal',x:2,y:72,s:11,c:M},
    {p:strip(sum([210,270,326],{h:24,st:13,t:12,tw:6}),50,176,340),c:B,w:1.5},{t:'STEMI: raised ST segment',x:178,y:72,s:11,c:B}]};
  F.block={h:152,cap:'Three AV blocks. P marks each atrial beat.',d:(()=>{
    const row=(ps,rs,y,label,c)=>[{p:strip(x=>ps.reduce((a,p)=>a+g(x,p,3,5),0)+rs.reduce((a,r)=>a+beat(x,r,{noP:1,h:22,t:4}),0),y,0,340),c,w:1.2},...ps.map(p=>({t:'P',x:p,y:y-7,s:9,c:M,a:'middle'})),{t:label,x:2,y:y+17,s:11,c:M}];
    return [...row([20,76,132,188,244,300],[38,102,166,262,326],30,'Mobitz I: PR grows, then a beat drops',K),
      ...row([20,76,132,188,244,300],[38,94,150,262,318],80,'Mobitz II: PR stays fixed, a beat drops without warning',B),
      ...row([14,58,102,146,190,234,278,322],[34,110,186,262,338],130,'3rd degree: P waves and QRS ignore each other',G)]})()};
  F.vt={h:116,cap:'Top: ventricular tachycardia. Bottom: torsades de pointes.',d:[
    {p:strip(x=>17*Math.sin(x*.3)+3*Math.sin(x*.6),28,0,340),c:K,w:1.3},{t:'Wide and regular',x:2,y:58,s:11,c:M},
    {p:strip(x=>(3+13*Math.abs(Math.sin(x*.03)))*Math.sin(x*.42),82,0,340),c:B,w:1.3},{t:'Twists around the baseline',x:2,y:111,s:11,c:M}]};
  F.hyperk={h:74,cap:'What rising potassium does to the ECG.',d:[
    {p:strip(sum([40,84],{h:26}),46,0,104),c:M,w:1.2},{t:'Normal',x:2,y:68,s:11,c:M},
    {p:strip(sum([150,194],{h:22,t:26,tw:2.6}),46,116,222),c:B,w:1.4},{t:'Peaked T',x:118,y:68,s:11,c:B},
    {p:strip(x=>18*Math.sin((x-236)*.13),36,236,340),c:K,w:1.5},{t:'Sine wave: arrest',x:236,y:68,s:11,c:K}]};
  F.murmurs={h:128,cap:'Where each murmur sits between S1 and S2.',d:(()=>{
    const out=[];const sh=(ox,oy,name,pts)=>{for(const [x,l] of [[ox,'S1'],[ox+64,'S2'],[ox+138,'S1']]){out.push({p:[[x,oy-11],[x,oy+11]],c:K,w:2},{t:l,x,y:oy+21,s:9,c:M,a:'middle'})}
      out.push({p:[[ox,oy],[ox+138,oy]],c:'#cfc7b6',w:.7});for(const q of pts)out.push({p:q.map(([x,y])=>[ox+x,oy-y]),c:B,w:1.3});out.push({t:name,x:ox,y:oy-15,s:11,c:K,b:1})};
    const z=(a,b,f)=>{const p=[];for(let x=a,i=0;x<=b;x+=1.6,i++)p.push([x,(i%2?1:-1)*f((x-a)/(b-a))]);return [p]};
    sh(14,30,'Aortic stenosis',z(8,58,u=>9*Math.sin(Math.PI*u)));
    sh(186,30,'Mitral regurgitation',z(2,62,()=>6));
    sh(14,92,'Aortic regurgitation',z(66,118,u=>9*(1-u)));
    sh(186,92,'Mitral stenosis',[[[74,8],[74,-8]],...z(80,134,u=>4+4*u*u)]);
    return out})()};
  F.decels={h:176,cap:'Fetal heart rate on top, contraction below. The dashed line marks the contraction peak.',d:(()=>{
    const out=[];const col=(ox,name,why,f)=>{const peak=ox+52;
      out.push({p:[[peak,22],[peak,136]],c:T,w:.9,dash:1});
      out.push({p:strip(x=>-f(x-ox)+wob(x,.7),44,ox,ox+104),c:K,w:1.3});
      out.push({p:strip(x=>g(x,peak,13,26),130,ox,ox+104),c:B,w:1.5});
      out.push({t:name,x:ox,y:13,s:13,c:K,b:1},{t:why[0],x:ox,y:152,s:11,c:M},{t:why[1],x:ox,y:166,s:11,c:M})};
    col(0,'Early',['Head compression','Mirrors contraction'],x=>g(x,52,12,22));
    col(118,'Late',['Placenta problem','Low after the peak'],x=>g(x,74,12,24));
    col(236,'Variable',['Cord compression','Abrupt drop'],x=>x>38&&x<66?34*Math.min(1,(x-38)/3)*Math.min(1,(66-x)/3):0);
    return out})()};
  F.labor={h:118,cap:'Dilation over time. Slow before 6 cm is normal.',d:[
    {r:[34,12,172,78],c:'#ece5d6'},{r:[206,12,78,78],c:'#d5dccb'},{r:[284,12,52,78],c:'#e3cfb4'},
    {p:[[34,84],[80,79],[130,71],[176,60],[206,48],[232,34],[258,22],[284,16],[336,16]],c:K,w:2},
    {p:[[34,48],[206,48]],c:B,w:.9,dash:1},
    {t:'10 cm',x:0,y:20,s:10.5,c:M},{t:'6 cm',x:4,y:51,s:10.5,c:B},{t:'0',x:18,y:90,s:10.5,c:M},
    {t:'Latent phase',x:40,y:27,s:12,c:K,b:1},{t:'prolonged after 16 h',x:40,y:41,s:10.5,c:M},
    {t:'Active',x:211,y:82,s:12,c:K,b:1},{t:'Pushing',x:288,y:82,s:11,c:K,b:1},
    {t:'Arrest: 6 cm+ and no change in 4 h adequate or 6 h weak',x:0,y:110,s:11,c:B}]};
  F.previa={h:155,cap:'Placenta position decides the bleeding pattern.',d:(()=>{
    const out=[];const arc=(cx,cy,rx,ry,a,b)=>{const p=[];for(let t=a;t<=b+.001;t+=(b-a)/40)p.push([+(cx+rx*Math.cos(t)).toFixed(1),+(cy+ry*Math.sin(t)).toFixed(1)]);return p};
    const D=Math.PI/180;const womb=(cx,name,note)=>{out.push({p:[[cx-6,122],[cx-9,108],...arc(cx,62,40,46,115*D,425*D),[cx+9,108],[cx+6,122]],c:K,w:2.4});
      out.push({t:name,x:cx,y:137,s:12,c:K,b:1,a:'middle'},{t:note,x:cx,y:149,s:10,c:M,a:'middle'})};
    womb(56,'Normal','High on the wall');womb(170,'Previa','Covers the os, no pain');womb(284,'Abruption','Peels off, painful');
    out.push({p:arc(56,62,34,40,190*D,285*D),c:B,w:8});
    out.push({p:arc(170,62,33,40,50*D,130*D),c:B,w:8});
    out.push({p:arc(284,62,24,30,190*D,285*D),c:B,w:8},{p:arc(284,62,33,40,195*D,280*D),c:'#9c3b2e',w:4});
    return out})()};
  window.FIGS=F;
})();
