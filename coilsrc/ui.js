{
const $=id=>document.getElementById(id),cv=$('c'),screen2d=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('coil1.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('coil1.'+k,JSON.stringify(v))}catch{}}};
const svg=p=>`<svg class="i" viewBox="0 0 24 24"><path d="${p}"/></svg>`;
const MODES={
  classic:{name:'Classic',note:'Walls kill, speed climbs',icon:'M4 18h10a4 4 0 0 0 0-8H9a3 3 0 0 1 0-6h9'},
  zen:{name:'Zen',note:'No crashing. Rake it all',icon:'M4 8c4-4 12-4 16 0M4 13c4-4 12-4 16 0M4 18c4-4 12-4 16 0'},
  portals:{name:'Portals',note:'Eat one, exit the other',icon:'M7 4a3 8 0 1 0 .1 0M17 4a3 8 0 1 0 .1 0M10 12h4'},
  shed:{name:'Shed',note:'Drop your tail as a wall',icon:'M3 12h6M12 6v12M16 8v8M20 10v4'},
  hunted:{name:'Hunted',note:'A rival wants your food',icon:'M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 1 0 .1 0'},
  mayhem:{name:'Mayhem',note:'Trouble every 5 bites',icon:'M13 2 5 14h6l-1 8 8-12h-6z'},
};
const T=Object.assign({bites:0,games:0,bests:{},badges:[],worlds:[],all:false,daily:{}},store.get('stats',{}));
if(T.bests.classic==null)T.bests.classic=store.get('best',0); // scores from the first version
const pref=Object.assign({world:'neon',mode:'classic',two:false},store.get('pref',{}));let sound=store.get('sound',true);
const open=id=>T.all||T.bites>=WORLDS[id].need;
if(!WORLDS[pref.world]||!open(pref.world))pref.world='neon';if(!MODES[pref.mode])pref.mode='classic';
const BADGES=[
  ['first','First bite','Eat something',S=>S.bites>0],['b25','Long boy','25 bites in a run',S=>S.bites>=25&&S.mode!=='zen'],['b45','Unhinged jaw','45 bites in a run',S=>S.bites>=45&&S.mode!=='zen'],
  ['c10','In tune','Chain of 10',S=>S.bestChain>=10&&S.mode!=='zen'],['c20','Virtuoso','Chain of 20',S=>S.bestChain>=20&&S.mode!=='zen'],['s1','Four figures','Score 1,000',S=>S.score>=1000],['s3','High voltage','Score 3,000',S=>S.score>=3000],
  ['skim','Close shave','6 close calls in a run',S=>S.skims>=6],['save','Nine lives','Dodge 5 crashes at the last instant in a run',S=>S.saves>=5],
  ['warp','Frequent flyer','12 portal trips in a run',S=>S.warps>=12],['shed','New skin','Shed 12 or more at once',S=>S.bigShed>=12],['kill','Apex','Outlast a rival',S=>S.kills>0],['kill3','Top of the food chain','Outlast 3 rivals in a run',S=>S.kills>=3],
  ['may','Storm chaser','Reach 4 events in Mayhem',S=>S.events>=4],['zen','Perfect garden','Rake 100% in Zen',S=>S.mode==='zen'&&S.score>=100],['str','Regular','3-day Daily Run streak',()=>T.daily.streak>=3],['wld','World tour','Play in all six worlds',()=>T.worlds.length>=6],
];
const save=()=>{store.set('stats',T);store.set('pref',pref)};
let cur='neon',S=newGame(pref.mode),mode='menu',nextAt=0,ms=150,beatNo=0,frozen=false,run=null;
let bulges=[],bits=[],words=[],rings=[],shake=0,flash=0,pulse=0,foodAt=0,dead=0,popped=0,pausedAt=0,last=0,wonAt=0;

/* ---- ground, sand and layout ---- */
function paint(id){wall=mk(vw*dpr,vh*dpr);const b=wall.getContext('2d');b.scale(dpr,dpr);WORLDS[id].ground(b,seeded(7));lm=mk(vw/cell*LS,vh/cell*LS);lg=lm.getContext('2d');resand()}
function resand(){
  sand=null;if(cur!=='garden')return;sand=mk(vw*dpr,vh*dpr);const b=sand.getContext('2d');b.scale(dpr,dpr);
  b.save();b.beginPath();b.rect(ox,oy,cell*W,cell*H);b.clip();b.lineWidth=cell*.07;
  for(const w of S.walls.values())if(w.stone){b.fillStyle='#d9ccaa';b.beginPath();b.arc(px(w.x),py(w.y),cell*1.5,0,7);b.fill();for(let r=.62;r<1.5;r+=.25)for(const[o,c]of[[0,'#a89671'],[.07,'#f3ead0']]){b.strokeStyle=c;b.beginPath();b.arc(px(w.x),py(w.y),cell*(r+o),0,7);b.stroke()}}
  b.restore();for(const[k,[i,o]]of S.raked)rake(k%W,Math.floor(k/W),i,o);
}
function rake(x,y,i,o){ // four grooves through one cell, bending round its inner corner on a turn
  if(!sand)return;const b=sand.getContext('2d');b.save();b.translate(ox+x*cell,oy+y*cell);b.scale(cell,cell);b.beginPath();b.rect(0,0,1,1);b.clip();b.fillStyle='#ddd0af';b.fillRect(0,0,1,1);
  const from=OPP[i],cx=from==='R'||o==='R'?1:0,cy=from==='D'||o==='D'?1:0;b.lineWidth=.075;
  for(const q of[.125,.375,.625,.875])for(const[d,c]of[[0,'#a3916b'],[.07,'#f7eed6']]){const u=q+d;b.strokeStyle=c;b.beginPath();
    if(from===OPP[o]||i===o){if('LR'.includes(o)){b.moveTo(0,u);b.lineTo(1,u)}else{b.moveTo(u,0);b.lineTo(u,1)}}else b.arc(cx,cy,u,0,7);b.stroke()}
  b.restore();
}
function layout(){
  vw=cv.clientWidth;vh=cv.clientHeight;if(!vw||!vh)return;dpr=Math.min(2,devicePixelRatio||1);cv.width=vw*dpr;cv.height=vh*dpr;const foot=S.mode==='shed'&&mode!=='menu'?92:22;
  cell=Math.max(8,Math.floor(Math.min((vw-28)/W,(vh-68-foot)/H)));ox=Math.round((vw-cell*W)/2);oy=Math.round(68+Math.max(0,(vh-68-foot-cell*H)/2));
  $('hud').style.width=cell*W+12+'px';paint(cur);
}
function setWorld(id){cur=id;document.body.dataset.w=id;Snd.world=id;bits=[];words=[];rings=[];layout()}

/* ---- drawing ---- */
function scene(o){ // paints one frame of o.S in the current world
  const Q=WORLDS[cur],s=o.S,now=o.now,black=s.ev==='blackout',after=Q.dark||black,v=curve(s.snake,s.tail,o.p).filter(q=>q[2]>=o.gone),len=s.snake.length,alive=o.gone<len&&v.length>1;if(v.length)v[0][3]=1;
  const rv=s.rival&&!s.rival.dead?curve(s.rival.snake,s.rival.tail,s.rival.still?1:o.p):null,h=v[0]||[s.snake[0].x,s.snake[0].y];
  const lights=()=>{
    lg.globalCompositeOperation='source-over';lg.globalAlpha=1;lg.fillStyle=black?'#0a0a13':Q.lit;lg.fillRect(0,0,lm.width,lm.height);lg.globalCompositeOperation='lighter';
    if(cur==='neon'&&!black){const k=LS/cell;for(const[w,a]of[[7,.05],[4,.08],[2,.14]]){lg.globalAlpha=a*(1+.7*o.pulse)*o.on;lg.strokeStyle='#6f6bff';lg.lineWidth=w;lg.strokeRect((ox-4)*k,(oy-4)*k,(cell*W+8)*k,(cell*H+8)*k)}}
    const HL=Q.lampH||L.white,BL=Q.lampB||L.cold,FL=Q.lampF||L.fire;
    if(alive){for(let i=0;i<v.length;i+=9)light(v[i][2]<len*.5&&!after?HL:BL,v[i][0],v[i][1],after?1.7:2.7,after?.4:.27+.08*o.pulse);
      if(!o.gone)for(let i=0;i<(black?2:1);i++)light(HL,h[0],h[1],after?7+o.warm*2:4.6+o.warm*2,after?.9:.6+.25*o.warm)}
    for(const f of s.foods)light(FL,f.x,f.y,after?3+.15*Math.sin(now/70):3.8,(after?.95:.62)*o.lit*o.on);if(s.warp)light(FL,s.warp.x,s.warp.y,3,.8);
    if(rv)for(let i=0;i<rv.length;i+=9)light(after?L.hot:L.blue,rv[i][0],rv[i][1],2.4,.35);
    if(o.flash>.01)light(L.white,h[0],h[1],13,o.flash*.6);
  };
  const multiply=()=>{g.globalAlpha=1;g.globalCompositeOperation='multiply';g.drawImage(lm,0,0,vw,vh);g.globalCompositeOperation='source-over'};
  g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=true;g.drawImage(wall,0,0,vw,vh);if(sand)g.drawImage(sand,0,0,vw,vh);
  if(Q.lit||black)lights();if(Q.lit&&!after)multiply();
  g.translate(o.jx||0,o.jy||0);g.lineCap=g.lineJoin='round';
  Q.under?.(now);Q.frame?.(o.on);
  if(s.mode==='zen'&&cur!=='garden'){g.fillStyle='#fff';g.globalAlpha=.13;for(const k of s.raked.keys())g.fillRect(ox+k%W*cell+1.5,oy+Math.floor(k/W)*cell+1.5,cell-3,cell-3);g.globalAlpha=1}
  if(s.ev==='squeeze'){const closed=s.evLeft<EV_STEPS-12;g.globalAlpha=closed?.55:.25+.25*Math.sin(now/60);g.fillStyle=closed?'#000':'#ff3b3b';g.beginPath();g.rect(ox,oy,cell*W,cell*H);g.rect(ox+2*cell,oy+2*cell,cell*(W-4),cell*(H-4));g.fill('evenodd');g.globalAlpha=1;if(closed){g.strokeStyle='#ff5a4d';g.lineWidth=3;g.strokeRect(ox+2*cell,oy+2*cell,cell*(W-4),cell*(H-4))}}
  for(const r of rings){g.globalAlpha=r.l*.55;g.strokeStyle='#d8fff6';g.lineWidth=1.6;g.beginPath();g.arc(px(r.x),py(r.y),cell*(.4+(1-r.l)*1.9),0,7);g.stroke()}g.globalAlpha=1;
  for(const[k,w]of s.walls)if(w.stone)at(w.x,w.y,0,()=>Q.stone(k,now));else{g.globalAlpha=Math.min(1,w.left/14);at(w.x,w.y,0,()=>{box(-.42,-.36,.86,.84,.2,'#0005');box(-.43,-.43,.86,.86,.2,Q.husk);g.globalAlpha*=.4;for(const q of[-.2,0,.2])line(.05,'#fff',-.25,q,.25,q)});g.globalAlpha=1}
  const hole=(x,y,i)=>at(x,y,now/500,()=>{disc(0,0,.62,'#0009');for(let q=0;q<3;q++){g.strokeStyle=['#ff9d3c','#4fb7ff'][i&1];g.globalAlpha=.95-q*.25;g.lineWidth=.1;g.beginPath();g.arc(0,0,.78-q*.17,q*2,q*2+4.4);g.stroke()}g.globalAlpha=1});
  if(s.mode==='portals'){s.foods.forEach((f,i)=>hole(f.x,f.y,i));if(s.warp)hole(s.warp.x,s.warp.y,1);v.forEach((q,i)=>{if(q[3]&&i){hole(q[0],q[1],0);hole(v[i-1][0],v[i-1][1],1)}})}
  for(const f of s.foods){g.globalAlpha=o.lit*o.on;at(f.x,f.y,0,()=>Q.food(now),(.4+.6*o.ig)*(s.mode==='portals'?.8:1));g.globalAlpha=1}
  if(s.left&&o.live&&s.foods[0]&&s.mode!=='mayhem'||s.left&&o.live&&s.foods.length===1)for(const f of s.foods){g.strokeStyle='#ffd36b';g.lineWidth=2.5;g.beginPath();g.arc(px(f.x),py(f.y),cell*.88,-1.571,-1.571+6.283*s.left/CHAIN_STEPS);g.stroke()}
  const look=(snk,hd,rival)=>({len:snk.length,now,warm:rival?0:o.warm,rival,head:rival||!o.gone,bulge:d=>{let w=0;if(!rival)for(const b of o.bulges)w+=.36*Math.exp(-((d-b)**2)*.9);return w},near:s.foods.reduce((a,f)=>Math.max(a,1-Math.hypot(f.x-hd[0],f.y-hd[1])/3),0)});
  if(rv)Q.snake(rv,look(s.rival.snake,rv[0],true));if(alive)Q.snake(v,look(s.snake,h,false));g.globalAlpha=1;
  if(Q.lit||black)if(after){g.setTransform(dpr,0,0,dpr,0,0);multiply()}
  Q.over?.(now);
}
const live=()=>mode==='play'||mode==='pause';
function draw(now){
  const over=mode==='dying'||mode==='over',p=frozen||over?1:Math.max(0,Math.min(1,1-(nextAt-(mode==='pause'?pausedAt:now))/ms)),ig=Math.max(0,Math.min(1,(now-foodAt)/420)),won=mode==='over'&&!popped;
  g=screen2d;scene({S,now,p,gone:over?popped:0,on:over&&!won?Math.max(.25,1-popped/S.snake.length):1,ig,lit:cur==='neon'&&ig<1&&!calm?(Math.sin(ig*38)>.1||ig>.8?1:.15):1,warm:S.mode==='zen'?0:Math.min(1,S.chain/8),pulse,flash,bulges,live:live(),jx:shake*(Math.random()-.5)*cell*.7,jy:shake*(Math.random()-.5)*cell*.7});
  g.setTransform(dpr,0,0,dpr,0,0);
  for(const b of bits){g.globalAlpha=Math.max(0,b.puff?b.l*.4:b.l);g.fillStyle=b.c;g.beginPath();g.arc(px(b.x),py(b.y),cell*(b.puff?.15+(1-b.l)*.5:b.r*2*b.l),0,7);g.fill()}
  const font=getComputedStyle(document.body).getPropertyValue('--font'),fs=+getComputedStyle(document.body).getPropertyValue('--fs');
  const text=(t,x,y,z,c)=>{g.font=`${z*fs}px ${font}`;g.lineWidth=4;g.strokeStyle='#150a12cc';g.fillStyle=c;g.strokeText(t,x,y);g.fillText(t,x,y)};
  g.textAlign='center';for(const w of words){g.globalAlpha=Math.min(1,w.l*2);text(w.t,Math.max(70,Math.min(vw-70,px(w.x))),py(w.y),w.z||Math.max(18,cell*.85),w.c)}g.globalAlpha=1;
  if(live()){
    if(S.mode!=='zen'&&S.chain>1)text('×'+Math.min(8,S.chain),vw/2,S.ev?28:42,26,'#ffd36b');
    if(S.ev){text(EVENTS[S.ev],vw/2,S.chain>1?49:36,18,'#fff');g.fillStyle='#fff4';g.fillRect(vw/2-45,56,90,4);g.fillStyle='#ffd36b';g.fillRect(vw/2-45,56,90*S.evLeft/EV_STEPS,4)}
  }
  const dim=mode==='menu'?.34:mode==='pause'||mode==='over'&&S.mode!=='zen'?.64:0;if(dim){g.fillStyle=`rgba(12,6,14,${dim})`;g.fillRect(0,0,vw,vh)}
}
function thumb(id,c){ // the real painters on a tiny stage
  const keep=[g,vw,vh,dpr,cell,ox,oy,cur,S];vw=158;vh=112;dpr=2;cell=20;ox=12;oy=12;cur=id;c.width=316;c.height=224;
  S=newGame('classic',seeded(3));S.snake=[[5,2],[4,2],[3,2],[3,3],[2,3],[1,3],[1,2],[1,1],[2,1]].map(([x,y])=>({x,y}));S.tail={x:3,y:1};S.foods=[{x:6,y:3}];if(id==='garden')for(let i=0;i<8;i++)for(const y of[0,1,2,3,4])S.raked.set(K(i,y),['R','R']);
  paint(id);g=c.getContext('2d');scene({S,now:2500,p:1,gone:0,on:1,ig:1,lit:1,warm:0,pulse:0,flash:id==='haunted'?.5:0,bulges:[],live:false});
  [g,vw,vh,dpr,cell,ox,oy,cur,S]=keep;
}

/* ---- the run ---- */
function spark(x,y,n,col,v=5){for(let i=0;i<n&&bits.length<420;i++){const a=Math.random()*6.283,q=v*(.3+Math.random());bits.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q,l:1,d:1.2+Math.random()*1.6,c:Array.isArray(col)?col[i%col.length]:col,r:.05+Math.random()*.08})}}
const say=(t,x,y,c,z)=>words.push({t,x:Math.max(1.5,Math.min(W-2.5,x)),y:Math.max(1,y),c,z,l:1}),buzz=v=>{try{navigator.vibrate?.(v)}catch{}};
const day=(d=new Date())=>d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate();
const dayWorld=()=>{const d=new Date();return Object.keys(WORLDS)[Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)%6]};
function begin(r){ // r = {mode, seed?, two?, scores}
  run=r;S=newGame(r.mode,r.seed!=null?rng(r.seed):Math.random);mode='play';beatNo=0;frozen=false;bulges=[];shake=popped=0;flash=.7;
  setWorld(r.mode==='daily'?dayWorld():pref.world);
  const now=performance.now();ms=stepMs(S);nextAt=now+750;foodAt=now;for(const i of['menu','paused','end','stats'])$(i).hidden=true;
  if(r.two)say('Player '+(r.scores.length+1),7,6,'#fff',34);
  Snd.wake();Snd.start();hud();document.activeElement?.blur?.();
}
function start(m=pref.mode){begin({mode:m,seed:m==='daily'?day():pref.two?Math.random()*1e9|0:null,two:pref.two&&m!=='daily'&&m!=='zen',scores:[]})}
const again=()=>run.two&&run.scores.length===1?begin(run):start(run.mode==='daily'?'daily':pref.mode);
function hud(){
  const z=S.mode==='zen',b=S.mode==='daily'?T.daily.date===day()&&T.daily.best:T.bests[S.mode];$('hud').hidden=mode==='menu';$('score').textContent=S.score+(z?'%':'');$('best').textContent=b?(S.mode==='daily'?'Today ':'Best ')+b+(z?'%':''):'';
  $('pause').style.visibility=mode==='play'?'visible':'hidden';$('shed').hidden=S.mode!=='shed'||mode!=='play';$('shed').textContent='Shed ×'+S.sheds;$('shed').disabled=!S.sheds||S.snake.length<6;
}
function pause(){if(mode!=='play')return;mode='pause';pausedAt=performance.now();$('paused').hidden=false;$('quit').textContent=S.mode==='zen'?'Finish garden':'End run';hud()}
function resume(){const d=performance.now()-pausedAt;mode='play';foodAt+=d;ms=stepMs(S);nextAt=performance.now()+700;$('paused').hidden=true;hud();Snd.wake();document.activeElement?.blur?.()}
function die(now){mode='dying';dead=now;popped=0;shake=calm?0:1;flash=calm?0:1;Snd.crash();buzz([40,50,90]);hud()}
function finish(){
  $('paused').hidden=true;mode='over';wonAt=performance.now();const m=S.mode,z=m==='zen',won=[],had=Object.keys(WORLDS).filter(open),unit=z?'%':'';let title='';
  T.games++;T.bites+=S.bites;if(!T.worlds.includes(cur))T.worlds.push(cur);
  if(m==='daily'){const d=day(),y=new Date();y.setDate(y.getDate()-1);if(T.daily.date!==d)T.daily={date:d,best:0,streak:T.daily.date===day(y)?T.daily.streak+1:1};if(S.score>T.daily.best){T.daily.best=S.score;title="Today's best"}}
  if(S.score>(T.bests[m]||0)){T.bests[m]=S.score;if(!z&&m!=='daily')title='New best'}
  for(const[id,name,,ok]of BADGES)if(!T.badges.includes(id)&&ok(S)){T.badges.push(id);won.push('Badge: '+name)}
  for(const id in WORLDS)if(open(id)&&!had.includes(id))won.push(WORLDS[id].name+' unlocked');
  if(z)title=S.score>=100?'Perfect garden':'Garden raked';if(run.two){run.scores.push(S.score);const[a,b]=run.scores;title=b==null?'Player 1':a===b?'A tie':`Player ${a>b?1:2} wins`}
  if(won.length||title==='New best'||title==="Today's best"||z)Snd.best();save();
  $('title').textContent=title;$('title').hidden=!title;document.querySelector('.facts').hidden=z;$('final').textContent=run.scores.length===2?run.scores.join(' – '):S.score+unit;$('fb').textContent=S.bites;$('fc').textContent=S.bestChain;$('won').innerHTML=won.map(w=>`<p>${w}</p>`).join('');
  $('again').textContent=run.scores.length===1?'Player 2, go':run.two?'Rematch':z?'New garden':'Again';$('copy').hidden=m!=='daily';$('copy').textContent='Copy result';$('end').className='over'+(z?' garden':'');$('end').hidden=false;hud();
}
function home(){mode='menu';S=newGame(pref.mode);run=null;popped=0;frozen=false;bulges=[];setWorld(pref.world);nextAt=performance.now()+300;foodAt=performance.now();$('end').hidden=true;$('menu').hidden=false;drawMenu();hud()}
function useShed(){if(mode!=='play')return;const cut=shed(S);if(!cut)return;Snd.shed();buzz(20);shake=calm?0:.35;for(const c of cut)spark(c.x,c.y,3,WORLDS[cur].husk,2.5);say('+'+S.gain,S.snake[0].x,S.snake[0].y-1,'#fff');bulges=[];hud()}
function tick(now){
  const demo=mode==='menu';if(demo){autopilot(S);if(S.snake.length>13)shed(S)}
  const foods=S.foods.slice(),chain=S.chain,h0=S.snake[0],r=step(S),h=S.snake[0],Q=WORLDS[cur];
  if(r==='grace'){frozen=true;nextAt=now+130;return}
  if(r==='dead'){if(demo){S=newGame(pref.mode);bulges=[];foodAt=now;nextAt=now+400;resand()}else die(now);return}
  frozen=false;ms=demo?140:stepMs(S);
  const way=S.raked.get(K(h0.x,h0.y));if(way)rake(h0.x,h0.y,...way);
  if(cur==='koi'&&(way&&way[0]!==way[1]||S.steps%5===0))rings.push({x:h.x,y:h.y,l:1});
  if(cur==='train'&&S.steps%2===0)bits.push({x:h.x,y:h.y,vx:.4,vy:-.8,l:1,d:.9,c:'#fff',puff:1});
  if(cur==='space'&&!calm){const c=S.snake[Math.floor(Math.random()*S.snake.length)];spark(c.x,c.y,2,['#9fe8ff','#3ab6ff'],1)}
  if(r==='eat'||r==='win'&&S.mode!=='zen'){
    const f=foods.find(f=>f.x===h.x&&f.y===h.y)||h;bulges.push(0);foodAt=now;spark(f.x,f.y,calm?6:22,Q.spark);flash=Math.max(flash,.35);if(cur==='koi')rings.push({x:h.x,y:h.y,l:1});
    if(!demo){if(S.gain)say('+'+S.gain,h.x,h.y-1,S.chain>1?'#ffd36b':'#fff');Snd.bite(S.chain);if(S.warp)Snd.warp();buzz(12)}
    if(demo&&S.bites>12){S=newGame(pref.mode);bulges=[];resand();return}
  }else if(r==='warp'){foodAt=now;spark(h.x,h.y,12,['#ff9d3c','#4fb7ff'],4)}
  else if(r==='skim'&&!demo){say('Close! +5',h.x,h.y-1,'#7dffe6');Snd.skim();buzz(8);spark(h.x,h.y,8,Q.spark,3)}
  if(r==='win'){if(demo){S=newGame(pref.mode);resand()}else finish();return}
  for(const l of S.log){
    if(l.t==='crumble')spark(l.x,l.y,4,Q.husk,1.6);
    if(l.t==='kill')for(const c of l.cells)spark(c.x,c.y,6,Q.spark,4);
    if(demo)continue;
    if(l.t==='kill'){Snd.kill();say('Rival down! +50',l.cells[0].x,l.cells[0].y,'#ffd36b',26);shake=calm?0:.5}
    if(l.t==='stolen'){Snd.stolen();say('Stolen',l.x,l.y-1,'#ff9b8a');foodAt=now}
    if(l.t==='event'){Snd.event();say(EVENTS[l.id]+'!',7,7,'#fff',44);foodAt=now;shake=calm?0:.4}
  }
  if(chain>1&&!S.chain&&!demo)Snd.lost();
  if(beatNo%4===0)pulse=1;
  if(!demo){Snd.beat(beatNo,(now+ms-performance.now())/1000,ms/1000,S.bites,S.mode==='zen'?2:S.chain);hud()}
  beatNo++;
}
function steer(d){if(mode!=='play'||!turn(S,d))return;Snd.turn();if(S.grace)nextAt=performance.now()} // a save during the grace moment acts at once
function frame(now){
  requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;if(!wall)return;
  if(mode==='play'||mode==='menu'){
    if(now-nextAt>400)nextAt=now; // after a stall, carry on rather than leap ahead
    while(now>=nextAt&&(mode==='play'||mode==='menu')){const due=nextAt,m0=ms;nextAt+=ms;tick(due);if(!frozen&&ms!==m0)nextAt=due+ms}
  }
  if(mode==='dying'){
    const t=now-dead,n=S.snake.length,span=Math.min(1500,350+n*45),want=Math.min(n,Math.floor(n*Math.max(0,t-260)/span));
    while(popped<want){const c=S.snake[popped];spark(c.x,c.y,calm?2:7,WORLDS[cur].spark,4);if(popped%Math.ceil(n/26)===0)Snd.pop(popped,n);popped++}
    if(t>260+span+350)finish();dt*=Math.min(1,.18+t/1300); // slow motion easing back to normal
  }
  if(mode!=='pause'){
    bulges=bulges.map(b=>b+dt*17).filter(b=>b<S.snake.length+2);
    for(const b of bits){b.x+=b.vx*dt;b.y+=b.vy*dt;if(!b.puff)b.vy+=6*dt;b.vx*=1-2*dt;b.l-=b.d*dt}bits=bits.filter(b=>b.l>0);
    for(const w of words){w.y-=1.6*dt;w.l-=(w.z?.8:1.1)*dt}words=words.filter(w=>w.l>0);for(const q of rings)q.l-=1.1*dt;rings=rings.filter(q=>q.l>0);
    shake*=Math.exp(-dt*9);flash*=Math.exp(-dt*6);pulse*=Math.exp(-dt*7);
  }
  if(!$('stats').hidden)return;draw(now);
}

/* ---- menu ---- */
$('worlds').innerHTML=Object.entries(WORLDS).map(([id,w])=>`<button data-id="${id}"><canvas></canvas><span>${w.name}<small></small></span></button>`).join('');
$('modes').innerHTML=Object.entries(MODES).map(([id,m])=>`<button class="mode" data-id="${id}">${svg(m.icon)}<span>${m.name}<small>${m.note}</small></span></button>`).join('');
function drawMenu(){
  for(const b of $('worlds').children){const id=b.dataset.id,ok=open(id);b.className=ok?'':'no';b.setAttribute('aria-pressed',id===pref.world);b.querySelector('small').textContent=ok?'':`Eat ${WORLDS[id].need-T.bites} more to unlock`}
  for(const b of $('modes').children)b.setAttribute('aria-pressed',b.dataset.id===pref.mode);
  $('two').setAttribute('aria-checked',pref.two);$('pick').textContent=`${MODES[pref.mode].name} in ${WORLDS[pref.world].name}${pref.two&&pref.mode!=='zen'?', two players':''}`;
  const d=T.daily,done=d.date===day();$('dtext').textContent=`Today in ${WORLDS[dayWorld()].name}. `+(done?`Your best ${d.best}, ${d.streak}-day streak`:'Same stones and food for everyone');
  $('stext').textContent=`${T.bites} bites, ${T.badges.length} of ${BADGES.length} badges`;
}
function choose(){save();S=newGame(pref.mode);bulges=[];setWorld(pref.world);foodAt=performance.now();drawMenu()}
$('worlds').onclick=e=>{const b=e.target.closest('button');if(!b||!open(b.dataset.id))return;pref.world=b.dataset.id;choose();Snd.wake();Snd.bite(3)};
$('modes').onclick=e=>{const b=e.target.closest('button');if(!b)return;pref.mode=b.dataset.id;if(pref.mode==='zen')pref.world='garden';choose()};
$('two').onclick=()=>{pref.two=!pref.two;save();drawMenu()};$('daily').onclick=()=>start('daily');
function drawStats(){
  $('bests').innerHTML=[...Object.entries(MODES).map(([id,m])=>[m.name,(T.bests[id]||0)+(id==='zen'?'%':'')]),['Daily Run',T.bests.daily||0],['Runs',T.games]].map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('');
  $('badges').innerHTML=BADGES.map(([id,n,how])=>`<div class="${T.badges.includes(id)?'got':''}">${n}<small>${how}</small></div>`).join('');$('unlock').hidden=Object.keys(WORLDS).every(open);
}
$('openstats').onclick=()=>{drawStats();$('stats').hidden=false};$('closestats').onclick=()=>{$('stats').hidden=true;drawMenu()};$('unlock').onclick=()=>{T.all=true;save();drawStats()};
$('copy').onclick=async()=>{const t=`Coil Daily Run, ${new Date().toLocaleDateString([],{month:'short',day:'numeric'})}: ${S.score} points, ${S.bites} bites, chain of ${S.bestChain}`;try{await navigator.clipboard.writeText(t);$('copy').textContent='Copied'}catch{$('copy').textContent="Couldn't copy"}};

/* ---- input ---- */
const KEYS={ArrowUp:'U',ArrowDown:'D',ArrowLeft:'L',ArrowRight:'R',w:'U',s:'D',a:'L',d:'R'},skip=()=>performance.now()-dead>500;
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;Snd.wake();const d=KEYS[e.key]||KEYS[e.key.toLowerCase()];
  if(d&&mode==='play'){e.preventDefault();if(!e.repeat)steer(d);return}
  if(e.key==='p'||e.key==='Escape')return!$('stats').hidden?$('closestats').click():mode==='pause'?resume():mode==='over'?home():pause();
  if((e.key===' '||e.key==='Enter')&&e.target.tagName!=='BUTTON'){e.preventDefault();if(e.repeat||!$('stats').hidden)return;
    if(mode==='menu')start();else if(mode==='over'||mode==='dying'&&skip()){if(mode==='dying')finish();again()}else if(mode==='pause')resume();else if(S.mode==='shed'&&e.key===' ')useShed();else pause()}
});
const touches=new Map(); // one entry per finger, so two thumbs can overlap
$('stage').addEventListener('pointerdown',e=>{if(mode!=='menu'&&!e.target.closest('button'))touches.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp,moved:false})});
addEventListener('pointermove',e=>{
  const f=touches.get(e.pointerId);if(!f)return;const dx=e.clientX-f.x,dy=e.clientY-f.y;if(Math.max(Math.abs(dx),Math.abs(dy))<16)return;
  f.moved=true;steer(Math.abs(dx)>Math.abs(dy)?dx>0?'R':'L':dy>0?'D':'U');f.x=e.clientX;f.y=e.clientY; // keep the finger down to chain turns
});
addEventListener('pointerup',e=>{
  Snd.wake();const f=touches.get(e.pointerId);touches.delete(e.pointerId);if(!f||f.moved)return;
  if(mode==='dying'){if(skip()&&f.t>dead+300){finish();if(!run.two&&!$('won').children.length)again()}return}
  const b=cv.getBoundingClientRect(),y=f.y-b.top;
  if(mode==='play'&&e.timeStamp-f.t<300&&y>60)steer(tapDir(S,f.x-b.left-ox-cell*W/2,y-oy-cell*H/2)); // a resting finger is not a tap
});
addEventListener('pointercancel',e=>touches.delete(e.pointerId));
$('shed').addEventListener('pointerdown',e=>{e.preventDefault();useShed()});
$('play').onclick=()=>start();$('again').onclick=again;$('resume').onclick=resume;$('pause').onclick=pause;$('quit').onclick=finish;$('home').onclick=home;
function setSound(){$('waves').style.display=sound?'':'none';$('mute').setAttribute('aria-pressed',!sound);$('snd').setAttribute('aria-checked',sound);Snd.toggle(sound)}
$('mute').onclick=$('snd').onclick=()=>{sound=!sound;store.set('sound',sound);setSound();$('mute').blur()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('blur',pause);
setWorld(pref.world);for(const b of $('worlds').children)thumb(b.dataset.id,b.querySelector('canvas'));layout();
new ResizeObserver(()=>{if(cv.clientWidth!==vw||cv.clientHeight!==vh)layout()}).observe(cv);
setSound();drawMenu();hud();nextAt=performance.now()+300;foodAt=performance.now();requestAnimationFrame(frame);
}
