/*ENGINE: rules only, no DOM. test.js runs this block in Node.*/
const W=15,H=22,DIRS={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]},OPP={U:'D',D:'U',L:'R',R:'L'},CHAIN_STEPS=24;
const EVENTS={mirror:'Mirror',ice:'Ice',squeeze:'Squeeze',runaway:'Runaway',feast:'Feast',blackout:'Blackout'},EV_STEPS=80,HUSK_STEPS=70;
const K=(x,y)=>x+y*W,inside=(x,y,m=0)=>x>=m&&y>=m&&x<W-m&&y<H-m;
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function newGame(mode='classic',rnd=Math.random){
  const s={mode,rnd,snake:[],dir:'U',went:'U',queue:[],grow:0,grace:false,score:0,bites:0,chain:0,bestChain:0,left:0,skim:true,skims:0,saves:0,steps:0,
    foods:[],walls:new Map(),raked:new Map(),warp:null,warps:0,sheds:1,bigShed:0,rival:null,kills:0,ev:null,evLeft:0,events:0,log:[]};
  for(let i=0;i<5;i++)s.snake.push({x:7,y:14+i});s.tail={x:7,y:19};
  if(mode==='daily'||mode==='zen'){
    // stones never touch each other or the wall, so there is always a way around
    const want=mode==='zen'?5:6+Math.floor(rnd()*4),put=[];
    for(let n=0;n<600&&put.length<want;n++){const x=2+Math.floor(rnd()*(W-4)),y=2+Math.floor(rnd()*(H-4));
      if(x>4&&x<10&&y>8||put.some(p=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y))<3))continue;put.push({x,y});s.walls.set(K(x,y),{x,y,stone:true})}
  }
  if(mode==='hunted')s.rival=spawnRival(s);
  if(mode==='portals')s.foods=[placeFood(s),placeFood(s)];
  else if(mode==='daily'||mode==='zen')s.foods=[placeFood(s)];else s.foods=[{x:7,y:7}];
  if(mode==='portals')while(s.foods[0].x===s.foods[1].x&&s.foods[0].y===s.foods[1].y)s.foods[1]=placeFood(s);
  return s;
}
const stepMs=s=>s.mode==='zen'?170:Math.max(84,150-s.bites*1.6);
// two turns can wait in line, so a quick double turn never gets lost
function turn(s,d,raw){
  if(s.ev==='mirror'&&!raw)d=OPP[d];
  const last=s.queue.at(-1);
  if(s.queue.length>1||d===(last||s.dir)||d===OPP[last||s.went])return false;
  s.queue.push(d);return true;
}
// a tap turns toward its side of the board; dx,dy = tap minus board center.
// Two taps in one corner make a U-turn, because the second reads from the first turn.
function tapDir(s,dx,dy){return'UD'.includes(s.queue.at(-1)||s.went)?dx<0?'L':'R':dy<0?'U':'D'}
// the squeeze closes two rings after a 12-step warning, but never traps a head already out there
const margin=s=>s.ev==='squeeze'&&s.evLeft<EV_STEPS-12&&inside(s.snake[0].x,s.snake[0].y,2)?2:0;
function blocked(s,x,y){
  if(!inside(x,y,margin(s))||s.walls.has(K(x,y)))return true;
  if(s.rival&&!s.rival.dead&&s.rival.snake.some(p=>p.x===x&&p.y===y))return true;
  if(s.mode==='zen')return false;
  const n=s.snake.length-(s.grow?0:1); // the tail tip moves away this step unless growing
  for(let i=0;i<n;i++)if(s.snake[i].x===x&&s.snake[i].y===y)return true;
  return false;
}
function taken(s){const t=new Set(s.walls.keys());for(const p of s.snake)t.add(K(p.x,p.y));for(const f of s.foods)t.add(K(f.x,f.y));if(s.warp)t.add(K(s.warp.x,s.warp.y));if(s.rival&&!s.rival.dead)for(const p of s.rival.snake)t.add(K(p.x,p.y));return t}
function placeFood(s){
  const t=taken(s),m=s.mode==='portals'||s.ev==='squeeze'?2:0,ok=i=>!t.has(i)&&inside(i%W,Math.floor(i/W),m)&&!(s.mode==='zen'&&s.raked.has(i));
  // drawing raw cells keeps a seeded run nearly the same for every player
  for(let n=0;n<60;n++){const i=Math.floor(s.rnd()*W*H);if(ok(i))return{x:i%W,y:Math.floor(i/W)}}
  let free=[];for(let i=0;i<W*H;i++)if(ok(i))free.push(i);
  if(!free.length)for(let i=0;i<W*H;i++)if(!t.has(i))free.push(i);
  if(!free.length)return null;const i=free[Math.floor(s.rnd()*free.length)];return{x:i%W,y:Math.floor(i/W)};
}
function raked(s){return Math.floor(100*s.raked.size/(W*H-s.walls.size))}
// best direction toward food that keeps the most room to move
function seek(s,me,dir){
  const wall=taken(s);for(const f of s.foods)wall.delete(K(f.x,f.y));
  if(!me.grow){const t=me.snake.at(-1);wall.delete(K(t.x,t.y))}
  const m=margin(s),ok=(x,y)=>inside(x,y,m)&&!wall.has(K(x,y)),h=me.snake[0],food=new Set(s.foods.map(f=>K(f.x,f.y)));let best=null,score=-1;
  for(const d in DIRS){
    const x=h.x+DIRS[d][0],y=h.y+DIRS[d][1];if(!ok(x,y))continue;
    const seen=new Set([K(x,y)]),q=[[x,y,0]];let dist=999;
    for(const[a,b,n]of q){if(food.has(K(a,b)))dist=Math.min(dist,n);
      for(const k in DIRS){const u=a+DIRS[k][0],v=b+DIRS[k][1];if(ok(u,v)&&!seen.has(K(u,v))){seen.add(K(u,v));q.push([u,v,n+1])}}}
    const v=Math.min(seen.size,me.snake.length*2)*1000-dist+(d===dir?.5:0);if(v>score){score=v;best=d}
  }
  return best;
}
function autopilot(s){const d=seek(s,s,s.dir);if(d)turn(s,d,true)}
function spawnRival(s){
  const h=s.snake[0],x=h.x<W/2?W-2:1,down=h.y>H/2,r={snake:[],grow:0,dead:0,dir:down?'D':'U'};
  for(let i=0;i<5;i++)r.snake.push({x,y:down?5-i:H-6+i});
  const t=new Set(s.snake.map(p=>K(p.x,p.y)));if(r.snake.some(p=>t.has(K(p.x,p.y))))return null;
  s.foods=s.foods.map(f=>r.snake.some(p=>p.x===f.x&&p.y===f.y)?placeFood(s)||f:f);
  r.tail=r.snake.at(-1);return r;
}
function moveRival(s){
  let r=s.rival;if(r.dead){if(!--r.dead){const n=spawnRival(s);if(n)s.rival=n;else r.dead=6}return}
  r.still=s.steps%4===0;if(r.still)return; // a little slower than you
  const d=seek(s,r,r.dir);
  if(!d){s.kills++;s.score+=50;s.log.push({t:'kill',cells:r.snake});r.dead=26;return}
  r.dir=d;const x=r.snake[0].x+DIRS[d][0],y=r.snake[0].y+DIRS[d][1];
  r.tail=r.snake.at(-1);r.snake.unshift({x,y});if(r.grow){r.grow--;r.tail=r.snake.at(-1)}else r.snake.pop();
  const i=s.foods.findIndex(f=>f.x===x&&f.y===y);
  if(i>=0){s.log.push({t:'stolen',x,y});s.foods.splice(i,1);if(r.snake.length<24)r.grow+=2;const f=placeFood(s);if(f)s.foods.push(f)}
}
// drop the back half as a wall that crumbles after a while
function shed(s){
  if(s.mode!=='shed'||!s.sheds||s.snake.length<6)return null;
  s.sheds--;const cut=s.snake.splice(Math.ceil(s.snake.length/2));for(const p of cut)s.walls.set(K(p.x,p.y),{x:p.x,y:p.y,left:HUSK_STEPS});
  s.tail=s.snake.at(-1);s.grow=0;s.gain=cut.length*3;s.score+=s.gain;s.bigShed=Math.max(s.bigShed,cut.length);return cut;
}
function startEvent(s){
  const ids=Object.keys(EVENTS).filter(e=>e!==s.lastEv);s.ev=s.lastEv=ids[Math.floor(s.rnd()*ids.length)];s.evLeft=EV_STEPS;s.events++;
  if(s.ev==='squeeze')s.foods=s.foods.map(f=>inside(f.x,f.y,2)?f:placeFood(s)||f);
  if(s.ev==='feast')for(let i=0;i<5;i++){const f=placeFood(s);if(f)s.foods.push(f)}
  s.log.push({t:'event',id:s.ev});
}
function world(s){
  for(const[k,w]of s.walls)if(!w.stone&&!--w.left){s.walls.delete(k);s.log.push({t:'crumble',x:w.x,y:w.y})}
  if(s.ev==='runaway'&&s.steps%3===0){const h=s.snake[0],far=(x,y)=>Math.abs(x-h.x)+Math.abs(y-h.y);
    s.foods=s.foods.map(f=>{if(far(f.x,f.y)>6)return f;const t=taken(s);let b=f;for(const d in DIRS){const x=f.x+DIRS[d][0],y=f.y+DIRS[d][1];if(inside(x,y)&&!t.has(K(x,y))&&far(x,y)>far(b.x,b.y))b={x,y}}return b})}
  if(s.ev&&!--s.evLeft){if(s.ev==='feast')s.foods.length=Math.min(1,s.foods.length);s.log.push({t:'calm'});s.ev=null}
  if(s.rival)moveRival(s);
}
function advance(s,x,y){s.tail=s.snake.at(-1);s.snake.unshift({x,y});if(s.grow){s.grow--;s.tail=s.snake.at(-1)}else s.snake.pop()}
// returns move | eat | skim | warp | grace | dead | win. Side effects of modes land in s.log.
function step(s){
  s.log=[];const h=s.snake[0],was=s.went;
  if(s.warp){const w=s.warp;s.warp=null;s.steps++;advance(s,w.x,w.y);s.warps++;s.foods=[placeFood(s)].filter(Boolean);const b=placeFood(s);if(b)s.foods.push(b);world(s);return'warp'}
  const ahead=d=>blocked(s,h.x+DIRS[d][0],h.y+DIRS[d][1]);
  if(s.queue.length){if(s.ev==='ice'&&!s.slid&&!ahead(was))s.slid=true;else{s.dir=s.queue.shift();s.slid=false}}
  if(s.mode==='zen'&&ahead(s.dir)){ // never dies: glides along whatever it meets
    const f=s.foods[0]||{x:7,y:11},d=k=>Math.abs(h.x+DIRS[k][0]-f.x)+Math.abs(h.y+DIRS[k][1]-f.y);
    s.dir=[was,...Object.keys(DIRS).sort((a,b)=>d(a)-d(b))].find(k=>k!==OPP[was]&&!ahead(k))||s.dir}
  const x=h.x+DIRS[s.dir][0],y=h.y+DIRS[s.dir][1];
  if(blocked(s,x,y)){if(s.grace)return'dead';s.grace=true;return'grace'}
  if(s.grace)s.saves++;s.grace=false;s.steps++;
  const close=s.mode!=='zen'&&s.dir!==was&&ahead(was);
  s.raked.set(K(h.x,h.y),[was,s.dir]);s.went=s.dir;advance(s,x,y);
  if(s.left&&!--s.left)s.chain=0;
  let r='move';const i=s.foods.findIndex(f=>f.x===x&&f.y===y);
  if(i>=0){
    const[f]=s.foods.splice(i,1),zen=s.mode==='zen';s.bites++;s.chain++;s.bestChain=Math.max(s.bestChain,s.chain);s.skim=true;
    if(zen){if(s.snake.length<16)s.grow++;s.gain=0}else{s.left=CHAIN_STEPS;s.grow+=2;s.gain=10*Math.min(8,s.chain);s.score+=s.gain}
    if(s.mode==='shed'&&s.bites%3===0)s.sheds=Math.min(3,s.sheds+1);
    if(s.mode==='portals'&&s.foods.length){s.warp=s.foods[0];s.foods=[]}
    else if(!s.foods.length){const n=placeFood(s);if(n)s.foods.push(n);else return'win'}
    if(s.mode==='mayhem'&&s.bites%5===0&&!s.ev)startEvent(s);
    r='eat';
  }else if(close&&s.skim){s.skim=false;s.skims++;s.gain=5;s.score+=5;r='skim'} // one per bite, so circling the wall can't farm points
  if(s.mode==='zen'){s.score=raked(s);if(s.raked.size>=W*H-s.walls.size-1&&!s.raked.has(K(x,y))||s.score>=100){s.score=100;s.raked.set(K(x,y),[s.dir,s.dir]);return'win'}}
  world(s);return r;
}
/*END ENGINE*/
