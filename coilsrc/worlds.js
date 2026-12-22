/* WORLDS: how each one paints its ground, snake and food. All painters use the shared view below, in cell units. */
let g,vw,vh,dpr=1,cell,ox,oy,wall,lm,lg,sand;const LS=5;
const px=x=>ox+(x+.5)*cell,py=y=>oy+(y+.5)*cell,mix=(a,b,t)=>a+(b-a)*t;
function mk(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function lamp(rgb){const c=mk(64,64),x=c.getContext('2d'),q=x.createRadialGradient(32,32,0,32,32,32);
  [[0,1],[.25,.55],[.55,.17],[1,0]].forEach(([p,a])=>q.addColorStop(p,`rgba(${rgb},${a})`));x.fillStyle=q;x.fillRect(0,0,64,64);return c}
const L={hot:lamp('255,60,100'),amb:lamp('255,140,60'),mint:lamp('60,245,210'),white:lamp('255,235,235'),blue:lamp('90,120,255'),cold:lamp('150,190,255'),fire:lamp('255,170,80'),teal:lamp('30,110,150'),dust:lamp('190,110,60')};
const light=(l,x,y,r,a)=>{if(a<=0)return;lg.globalAlpha=Math.min(1,a);const k=LS/cell;lg.drawImage(l,(ox+(x+.5-r)*cell)*k,(oy+(y+.5-r)*cell)*k,r*2*LS,r*2*LS)};
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647;
// run f with the origin at a cell's center, one unit = one cell
function at(x,y,a,f,k=1){g.save();g.translate(px(x),py(y));g.rotate(a);g.scale(cell*k,cell*k);f();g.restore()}
const disc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,6.284);g.fill()},oval=(x,y,a,b,r,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,6.284);g.fill()},
  box=(x,y,w,h,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()},line=(w,c,...p)=>{g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()};

/* the body as a smooth curve: [x, y, cells from the head, 1 where a new piece starts (portals)] */
function curve(s,tail,p){
  const C=[...s,tail],next=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1,lerp=(a,b)=>next(a,b)?{x:mix(a.x,b.x,p),y:mix(a.y,b.y,p)}:b;
  const n=C.length,P=s.slice();P[0]=lerp(s[1],s[0]);P.push(lerp(tail,s.at(-1)));
  const o=[],D=i=>i?Math.min(n-2,i-1+p):0;let i=0;
  while(i<n){
    let j=i;while(j<n-1&&(next(C[j],C[j+1])||j===n-2))j++;
    o.push([P[i].x,P[i].y,D(i),1]);
    for(let k=i+1;k<j;k++){const a={x:(P[k-1].x+P[k].x)/2,y:(P[k-1].y+P[k].y)/2},c=P[k],b={x:(P[k+1].x+P[k].x)/2,y:(P[k+1].y+P[k].y)/2};
      for(let q=0;q<=4;q++){const t=q/4,u=1-t;o.push([u*u*a.x+2*u*t*c.x+t*t*b.x,u*u*a.y+2*u*t*c.y+t*t*b.y,Math.max(0,D(k)-.5+t),0])}}
    o.push([P[j].x,P[j].y,D(j)+.001,0]);i=j+1;
  }
  return o;
}
function ribbon(v,wide,color){ // tail first, so the head ends up on top
  if(typeof wide==='number'&&typeof color==='string'){g.strokeStyle=color;g.lineWidth=cell*wide;g.beginPath();v.forEach((q,i)=>q[3]||!i?g.moveTo(px(q[0]),py(q[1])):g.lineTo(px(q[0]),py(q[1])));g.stroke();return} // one path, so see-through glows stay even
  for(let i=v.length-1;i>0;i--){if(v[i][3])continue;const a=v[i],b=v[i-1];g.strokeStyle=typeof color==='string'?color:color(a[2]);g.lineWidth=cell*(typeof wide==='number'?wide:wide(a[2]));
    g.beginPath();g.moveTo(px(a[0]),py(a[1]));g.lineTo(px(b[0]),py(b[1]));g.stroke()}
}
function along(v,gap,f,from=0){ // calls f(k) at even steps down the body, in the body's own frame
  let k=Math.ceil((v[0][2]-from)/gap-1e-6);const hits=[];
  for(let i=1;i<v.length;i++){const a=v[i-1],b=v[i];if(b[3])continue;
    while(from+k*gap<=b[2]+1e-6){const t=b[2]>a[2]?Math.max(0,Math.min(1,(from+k*gap-a[2])/(b[2]-a[2]))):0;hits.push([mix(a[0],b[0],t),mix(a[1],b[1],t),Math.atan2(a[1]-b[1],a[0]-b[0]),k]);k++}}
  for(const[x,y,a,n]of hits.reverse())at(x,y,a,()=>f(n));
}
const facing=v=>{const a=v[0],b=v[Math.min(3,v.length-1)];return Math.atan2(a[1]-b[1],a[0]-b[0])};
const eyes=(x,y,r,now,w='#fff',c='#221')=>{const k=now%3700<110?.15:1;for(const s of[-1,1]){oval(x,y*s,r,r*k,0,w);oval(x+r*.35,y*s,r*.55,r*.6*k,0,c)}};
const sway=(v,now)=>v.map((q,i)=>{const b=v[Math.min(v.length-1,i+1)],a=v[Math.max(0,i-1)],dx=a[0]-b[0],dy=a[1]-b[1],l=Math.hypot(dx,dy)||1,o=Math.sin(q[2]*1.15-now/130)*.085*Math.min(1,q[2]);return[q[0]-dy/l*o,q[1]+dx/l*o,q[2],q[3]]});

/* painters. o = {len, now, near 0..1 to food, warm 0..1 chain, bulge(d), rival, head: is the head still there} */
const WORLDS={
neon:{name:'Neon',need:0,font:'"Tilt Neon"',lit:'#1d1322',spark:['#7dffe6','#ff6b86'],husk:'#8f7bff',lampH:L.hot,lampB:L.amb,lampF:L.mint,
  ground(b,r){
    b.fillStyle='#5c4a50';b.fillRect(0,0,vw,vh);
    const m=Math.max(1,cell*.07),x0=ox-Math.ceil(ox/cell/2)*2*cell-2*cell,y0=oy-Math.ceil(oy/cell)*cell;
    for(let y=y0,j=Math.round((y0-oy)/cell);y<vh;y+=cell,j++)for(let x=x0-(j&1?cell:0);x<vw;x+=cell*2){
      const v=r()*34,w=cell*2-m*2,h=cell-m*2;b.fillStyle=`rgb(${196+v|0},${150+v*.8|0},${146+v*.9|0})`;b.beginPath();b.roundRect(x+m,y+m,w,h,cell*.09);b.fill();
      b.fillStyle='#fff3';b.fillRect(x+m*2,y+m,w-m*2,m);b.fillStyle='#2004';b.fillRect(x+m*2,y+cell-m*2.2,w-m*2,m*1.2);
      for(let k=0;k<5;k++){b.fillStyle=r()>.5?'#0002':'#fff2';b.fillRect(x+m+r()*(w-3),y+m+r()*(h-3),1+r()*2.4,1+r()*1.6)}}
  },
  frame(on){g.beginPath();g.roundRect(ox-5,oy-5,cell*W+10,cell*H+10,9);for(const[w,c,a]of[[10,'#6f6bff',.16],[4.5,'#7f7bff',.85],[1.5,'#e6e4ff',.9]]){g.globalAlpha=a*on;g.lineWidth=w;g.strokeStyle=c;g.stroke()}g.globalAlpha=1},
  snake(v,o){
    const main=o.rival?'#5f7dff':'#ff4a70',tint=d=>{const t=d/o.len;return o.rival?`rgb(${mix(90,170,t)|0},${mix(120,90,t)|0},255)`:`rgb(255,${mix(66,176,t)|0},${mix(108,58,t)|0})`};
    for(const q of[1.35,1])g.globalAlpha=.2+o.warm*.07,ribbon(v,q,main);g.globalAlpha=1;
    const w=d=>.64*Math.min(1,.42+(o.len-d)*.2)+o.bulge(d);ribbon(v,w,tint);ribbon(v,d=>w(d)*.2,o.rival?'#dfe6ff':'#ffdccb');
    if(o.head)at(v[0][0],v[0][1],facing(v),()=>{
      if(Math.sin(o.now/310)>.82){line(.06,'#4df5d6',.4,0,.72,0,.84,-.1);line(.06,'#4df5d6',.72,0,.84,.1)}
      const j=o.near*.55;g.fillStyle=o.rival?'#6f8bff':'#ff5277';g.beginPath();g.moveTo(-.1,0);g.arc(.02,0,.47,j,6.283-j);g.closePath();g.fill();eyes(.06,.25,.155,o.now,'#fff','#2a0716')});
  },
  food(now){const r=.31+.035*Math.sin(now/170);for(const[w,c,a]of[[.34,'#4df5d6',.2],[.15,'#4df5d6',1],[.05,'#f2fffc',1]]){const ga=g.globalAlpha;g.globalAlpha=ga*a;g.lineWidth=w;g.strokeStyle=c;
    g.beginPath();g.moveTo(0,-r*.62);g.bezierCurveTo(r*1.5,-r*1.45,r*1.35,r*1.15,0,r*.86);g.bezierCurveTo(-r*1.35,r*1.15,-r*1.5,-r*1.45,0,-r*.62);g.moveTo(0,-r*.7);g.quadraticCurveTo(r*.1,-r*1.35,r*.6,-r*1.5);g.stroke();g.globalAlpha=ga}},
  stone(){for(const[w,a]of[[.26,.25],[.1,1]]){g.globalAlpha=a;line(w,'#8f7bff',-.28,-.28,.28,.28);line(w,'#8f7bff',.28,-.28,-.28,.28);g.lineWidth=w;g.strokeRect(-.4,-.4,.8,.8)}g.globalAlpha=1}},

garden:{name:'Zen Garden',need:0,font:'"Yuji Syuku"',spark:['#ffc4d6','#fff3f6'],husk:'#8a6d49',
  ground(b,r){
    b.fillStyle='#3d5232';b.fillRect(0,0,vw,vh);
    for(let i=0;i<vw*vh/60;i++){b.fillStyle=['#4e6a3c','#324628','#5c7a45','#2b3d24'][r()*4|0];b.beginPath();b.arc(r()*vw,r()*vh,1+r()*3,0,7);b.fill()}
    b.fillStyle='#0004';b.beginPath();b.roundRect(ox-10,oy-6,cell*W+22,cell*H+22,6);b.fill();
    b.fillStyle='#3a291d';b.beginPath();b.roundRect(ox-9,oy-9,cell*W+18,cell*H+18,4);b.fill();b.fillStyle='#5f4531';b.fillRect(ox-7,oy-8,cell*W+14,2);
    b.fillStyle='#c4b38d';b.fillRect(ox,oy,cell*W,cell*H);
    for(let i=0;i<W*H*26;i++){b.fillStyle=['#d8c9a5','#b09f79','#cfbf99','#a3926d'][r()*4|0];b.fillRect(ox+r()*cell*W,oy+r()*cell*H,1.4,1.4)}
  },
  snake(v,o){
    g.save();g.translate(cell*.1,cell*.16);ribbon(v,.56,'#4a3d2444');g.restore();
    const c=o.rival?['#c9a24a','#8a6a26','#e8cd84']:['#5d9a4c','#38692f','#a6d186'],w=d=>.56*Math.min(1,.55+(o.len-d)*.2)+o.bulge(d);
    ribbon(v,w,c[1]);ribbon(v,d=>w(d)*.8,c[0]);g.save();g.translate(-cell*.07,-cell*.09);ribbon(v,.09,c[2]);g.restore();
    along(v,1,k=>{if(!k)return;const h=w(k)/2+.03;line(.1,c[1],0,-h,0,h);line(.035,c[2],.07,-h*.8,.07,h*.8)});
    if(o.head)at(v[0][0],v[0][1],facing(v),()=>{for(const s of[-1,1])oval(-.32,.34*s,.3,.1,.5*s+3.14,s>0?'#7fb765':'#6aa553');oval(.04,0,.46,.38,0,c[1]);oval(.05,-.01,.42,.34,0,c[0]);oval(.1,-.14,.2,.07,0,c[2]);eyes(.16,.21,.11,o.now,'#fffbe8','#1c2a16')});
  },
  food(now){const k=1+.05*Math.sin(now/400);oval(.07,.12,.36,.34,0,'#4a3d2433');for(let i=0;i<5;i++){g.save();g.rotate(i*1.2566+now/5000);oval(0,-.23*k,.155,.2,0,'#f7a8c0');oval(0,-.26*k,.1,.13,0,'#ffd9e4');g.restore()}disc(0,0,.09,'#c9446e');for(let i=0;i<5;i++)disc(Math.cos(i*1.2566+.6)*.15,Math.sin(i*1.2566+.6)*.15,.026,'#f6d365')},
  stone(n){oval(.1,.16,.5,.4,.3,'#4a3d2455');oval(0,0,.48,.4,.4+n%3,'#5b5d5a');oval(-.06,-.07,.36,.27,.4+n%3,'#83867f');oval(-.12,-.13,.16,.09,.3,'#a9aca2');oval(.2,.16,.17,.12,.5,'#6d8a4a')},
  over(now){for(let i=0;i<7;i++){const t=(now/9000*(1+i*.09)+i*.37)%1.2;oval(vw*((i*.31+t*.55)%1.1),vh*(t*1.05-.1),5,2.8,now/600+i,'#ffcadaaa')}}},

space:{name:'Deep Space',need:25,font:'Michroma',spark:['#ffe9a8','#9fe8ff'],husk:'#6d8fb8',
  ground(b,r){
    b.fillStyle='#050a18';b.fillRect(0,0,vw,vh);
    for(let i=0;i<46;i++){const t=r(),x=t*vw+(r()-.5)*vw*.5,y=vh*(1-t)+(r()-.5)*vh*.3,s=60+r()*200;b.globalAlpha=.05+r()*.1;b.drawImage(i%4?L.teal:L.dust,x-s/2,y-s/2,s,s)}
    for(let i=0;i<340;i++){b.globalAlpha=.25+r()*.75;b.fillStyle=['#fff','#bfe4ff','#ffe2b8'][r()*3|0];const s=r()**4*2.2+.5;b.fillRect(r()*vw,r()*vh,s,s)}
    b.globalAlpha=1;const x=vw*.84,y=vh*.93,q=Math.min(vw,vh)*.2,p=b.createRadialGradient(x-q*.5,y-q*.5,q*.1,x,y,q);p.addColorStop(0,'#e9b27a');p.addColorStop(.6,'#8a4a3a');p.addColorStop(1,'#1b1020');b.fillStyle=p;b.beginPath();b.arc(x,y,q,0,7);b.fill();
    b.fillStyle='#04091499';b.fillRect(ox,oy,cell*W,cell*H);b.fillStyle='#8fd0ee55';for(let i=0;i<=W;i++)for(let j=0;j<=H;j++)b.fillRect(ox+i*cell-.8,oy+j*cell-.8,1.6,1.6);
    b.strokeStyle='#8fd0ee';b.lineWidth=1.5;b.strokeRect(ox-4,oy-4,cell*W+8,cell*H+8);b.lineWidth=4;const e=cell*1.4;for(const[cx,sx]of[[ox-6,1],[ox+cell*W+6,-1]])for(const[cy,sy]of[[oy-6,1],[oy+cell*H+6,-1]]){b.beginPath();b.moveTo(cx+e*sx,cy);b.lineTo(cx,cy);b.lineTo(cx,cy+e*sy);b.stroke()}
  },
  under(now){for(let i=0;i<34;i++){const x=(i*97.3)%vw,y=(i*i*31.7)%vh;g.globalAlpha=.5+.5*Math.sin(now/500+i*2);g.fillStyle='#fff';g.fillRect(x,y,1.8,1.8)}g.globalAlpha=1},
  snake(v,o){
    const tint=d=>{const t=d/o.len;return o.rival?`rgb(${mix(255,190,t)|0},${mix(150,40,t)|0},${mix(110,70,t)|0})`:`rgb(${mix(235,40,Math.min(1,t*1.5))|0},${mix(250,130,t)|0},${mix(255,215,t)|0})`};
    g.globalCompositeOperation='lighter';g.globalAlpha=.22;for(const q of[1.4,1])ribbon(v,q,o.rival?'#ff5a3a':'#3ab6ff');g.globalCompositeOperation='source-over';g.globalAlpha=1;
    ribbon(v,d=>mix(.7,.3,d/o.len)+.05*Math.sin(d*2.4-o.now/70)+o.bulge(d),tint);ribbon(v,d=>.24*(1-d/o.len)+.05,'#fff');
    if(o.head){const a=v[0],s=cell*(3.6+o.warm);g.globalCompositeOperation='lighter';g.globalAlpha=.8;g.drawImage(o.rival?L.amb:L.cold,px(a[0])-s/2,py(a[1])-s/2,s,s);g.globalCompositeOperation='source-over';g.globalAlpha=1;
      at(a[0],a[1],facing(v),()=>{disc(.02,0,.48,o.rival?'#ffb08a':'#cfefff');disc(.06,0,.39,'#fff');eyes(.12,.2,.1,o.now,'#0b2038','#8fe0ff')})}
  },
  food(now){g.globalCompositeOperation='lighter';g.drawImage(L.fire,-1.1,-1.1,2.2,2.2);g.globalCompositeOperation='source-over';g.rotate(now/1400);for(const[r,c]of[[.46,'#ffc94d'],[.28,'#fffbe0']]){g.fillStyle=c;g.beginPath();for(let i=0;i<8;i++){const q=i%2?r*.38:r*(1+.1*Math.sin(now/200));g.lineTo(Math.cos(i*.7854)*q,Math.sin(i*.7854)*q)}g.closePath();g.fill()}},
  stone(n,now){g.rotate(n+now/9000);g.fillStyle='#5a5560';g.beginPath();for(let i=0;i<9;i++){const r=.4+.09*Math.sin(n*3+i*2.3);g.lineTo(Math.cos(i*.698)*r,Math.sin(i*.698)*r)}g.closePath();g.fill();oval(-.08,-.1,.24,.2,.3,'#8a8391');disc(.12,.12,.09,'#403c48');disc(-.14,.06,.06,'#6b6574')}},

koi:{name:'Koi Pond',need:60,font:'"Kaisei Decol"',spark:['#ffd1e0','#c8fff4'],husk:'#4f7f62',
  ground(b,r){
    b.fillStyle='#0c4a50';b.fillRect(0,0,vw,vh);
    for(let i=0;i<vw*vh/420;i++){b.globalAlpha=.1+r()*.25;b.fillStyle=['#5fa39a','#083a40','#8fbfa8','#2b7a78'][r()*4|0];b.beginPath();b.ellipse(r()*vw,r()*vh,3+r()*9,2+r()*6,r()*3,0,7);b.fill()}b.globalAlpha=1;
    b.fillStyle='#0a5a6066';b.fillRect(0,0,vw,vh);b.fillStyle='#ffffff0b';for(let i=0;i<W;i++)for(let j=0;j<H;j++)if(i+j&1)b.fillRect(ox+i*cell,oy+j*cell,cell,cell);
    const rock=(x,y)=>{const a=cell*(.42+r()*.16),c=cell*(.36+r()*.1),t=r()*3,s=110+r()*40|0;b.fillStyle='#04282c88';b.beginPath();b.ellipse(x+2,y+4,a,c,t,0,7);b.fill();b.fillStyle=`rgb(${s-28},${s-18},${s-22})`;b.beginPath();b.ellipse(x,y,a,c,t,0,7);b.fill();b.fillStyle=`rgb(${s+22},${s+30},${s+22})`;b.beginPath();b.ellipse(x-a*.15,y-c*.22,a*.66,c*.56,t,0,7);b.fill()};
    for(let i=-1;i<=W;i+=.82){rock(ox+(i+.5)*cell,oy-cell*.44);rock(ox+(i+.5)*cell,oy+cell*(H+.44))}for(let j=0;j<H;j+=.82){rock(ox-cell*.44,oy+(j+.5)*cell);rock(ox+cell*(W+.44),oy+(j+.5)*cell)}
    const pad=(x,y,q)=>{const t=r()*6;b.fillStyle='#03222688';b.beginPath();b.arc(x+3,y+5,q,0,7);b.fill();b.fillStyle='#3f8f4f';b.beginPath();b.moveTo(x,y);b.arc(x,y,q,t+.25,t+6.05);b.fill();b.strokeStyle='#7fc27a';b.lineWidth=1;for(let i=1;i<8;i++){b.beginPath();b.moveTo(x,y);b.lineTo(x+Math.cos(t+i*.78)*q*.85,y+Math.sin(t+i*.78)*q*.85);b.stroke()}};
    const below=vh-oy-cell*H;for(let i=0;i<9;i++){const top=i%3===0;pad(r()*vw,top?r()*oy*.7:vh-r()*Math.max(8,below-cell),14+r()*20)}
    if(ox>90)for(let i=0;i<10;i++)pad(i%2?r()*(ox-60):vw-r()*(ox-60),r()*vh,20+r()*30);
  },
  under(now){g.strokeStyle='#bff5ea';g.lineWidth=1.2;for(let i=0;i<7;i++){const t=(now/5200+i*.143)%1;g.globalAlpha=.13*Math.sin(t*3.14);const x=ox+((i*5.7+2)%W)*cell,y=oy+((i*8.3+3)%H)*cell;for(const q of[1,1.7]){g.beginPath();g.ellipse(x,y,cell*2*t*q,cell*1.5*t*q,.4,0,7);g.stroke()}}g.globalAlpha=1},
  snake(v0,o){
    const v=sway(v0,o.now),w=d=>.7*Math.min(1,.3+(o.len-d)*.13)+o.bulge(d),base=o.rival?'#2b3036':'#fff4e8';
    g.save();g.translate(cell*.18,cell*.34);ribbon(v,w,'#02282c33');g.restore();
    at(v.at(-1)[0],v.at(-1)[1],facing(v.slice(-4))+Math.sin(o.now/130)*.35,()=>{for(const s of[-1,1])oval(-.3,.14*s,.4,.13,-.45*s,o.rival?'#4a5058cc':'#ffe3cfcc')});
    if(v[0][2]<1)along(v,1.1,k=>{if(k===1)for(const s of[-1,1])oval(-.12,.44*s,.3,.13,(-.7+Math.sin(o.now/210)*.3)*s,o.rival?'#5a616acc':'#ffe9d9cc')});
    const spot=d=>{const n=Math.sin(d*1.55+1.2)+.7*Math.sin(d*.71+.5);return n>.55?o.rival?'#d9a441':'#f4602a':n<-1.15&&!o.rival?'#23262c':base};
    ribbon(v,w,base);ribbon(v,d=>w(d)*.86,spot);g.globalAlpha=.35;ribbon(v,d=>w(d)*.12,'#fff');g.globalAlpha=1;
    if(o.head)at(v[0][0],v[0][1],facing(v),()=>{for(const s of[-1,1])line(.035,'#ffd9b8',.36,.12*s,.62,.26*s+Math.sin(o.now/160)*.04);oval(.06,0,.44,.36,0,base);oval(-.04,0,.26,.26,0,o.rival?'#d9a441':'#f4602a');eyes(.16,.27,.085,o.now,'#fff','#10171a')});
  },
  food(now){const b=Math.sin(now/600)*.03;oval(.1,.2,.42,.34,0,'#02282c44');g.translate(0,b);disc(0,0,.44,'#3f8f4f');for(const[n,r,l,c]of[[8,.2,.24,'#f291b2'],[7,.13,.2,'#ffc4d6'],[5,.07,.14,'#fff0f4']])for(let i=0;i<n;i++){g.save();g.rotate(i*6.283/n+n);oval(0,-r,.09,l*.75,0,c);g.restore()}disc(0,0,.07,'#ffd35c')},
  stone(n){oval(.12,.2,.5,.42,0,'#02282c66');oval(0,0,.5,.43,n%3,'#5d6f6b');oval(-.07,-.09,.36,.27,n%3,'#8fa39b');oval(.16,.1,.2,.13,.4,'#5c8a4e')}},

train:{name:'Toy Train',need:120,font:'"Bowlby One"',spark:['#ffd23f','#ef4444'],husk:'#a9753f',
  ground(b,r){
    const h=Math.max(26,cell*1.5);for(let y=0,j=0;y<vh;y+=h,j++){let x=-r()*160;while(x<vw){const w=130+r()*130,v=r()*20|0;b.fillStyle=`rgb(${104+v},${62+v*.7|0},${36+v*.5|0})`;b.fillRect(x,y,w-1.5,h-1.5);b.fillStyle='#0001';for(let k=0;k<4;k++)b.fillRect(x+r()*w*.5,y+r()*h,w*.4,1.2);x+=w}}
    b.fillStyle='#0005';b.beginPath();b.roundRect(ox-8,oy-4,cell*W+22,cell*H+22,10);b.fill();b.fillStyle='#e0a458';b.beginPath();b.roundRect(ox-11,oy-11,cell*W+22,cell*H+22,9);b.fill();b.fillStyle='#f4c785';b.fillRect(ox-6,oy-10,cell*W+12,2.5);
    for(let i=0;i<W;i++)for(let j=0;j<H;j++){b.fillStyle=i+j&1?'#83bd52':'#79b248';b.fillRect(ox+i*cell,oy+j*cell,cell+.5,cell+.5)}
    for(let i=0;i<260;i++){const x=ox+r()*cell*W,y=oy+r()*cell*H;b.fillStyle=r()>.5?'#9bd268':'#669c3b';b.fillRect(x,y,1.5,3)}
    for(let i=0;i<16;i++){const x=ox+r()*cell*W,y=oy+r()*cell*H,q=cell*.07;b.fillStyle='#fff';for(let k=0;k<5;k++){b.beginPath();b.arc(x+Math.cos(k*1.257)*q,y+Math.sin(k*1.257)*q,q*.7,0,7);b.fill()}b.fillStyle='#ffd23f';b.beginPath();b.arc(x,y,q*.6,0,7);b.fill()}
  },
  snake(v,o){
    along(v,.34,()=>line(.1,'#7d5230',0,-.36,0,.36));for(const s of[-1,1]){const q=v.map((p,i)=>{const b=v[Math.min(v.length-1,i+1)],a=v[Math.max(0,i-1)],l=Math.hypot(a[0]-b[0],a[1]-b[1])||1;return[p[0]-(a[1]-b[1])/l*.2*s,p[1]+(a[0]-b[0])/l*.2*s,p[2],p[3]]});ribbon(q,.055,'#c9ced6')}
    const cars=o.rival?['#444b57','#6b7280','#374151']:['#ffc928','#3b82f6','#f97316','#22a06b','#a855c7'];
    ribbon(v,.12,'#33241a');
    along(v,1,k=>{if(k===0)return;const c=cars[k%cars.length],s=1+o.bulge(k)*.8;g.scale(s,s);box(-.36,-.22,.8,.6,.1,'#1d2a1055');for(const x of[-.24,.24])for(const y of[-.34,.34])box(x-.1,y-.06,.2,.12,.04,'#2b2b2b');box(-.41,-.31,.82,.62,.11,c);box(-.33,-.23,.66,.46,.07,'#0002');box(-.36,-.28,.72,.1,.05,'#fff5');
      if(k%3===0)for(const x of[-.18,.02,.2])disc(x,.02,.12,'#5b3a1e');else if(k%3===1){disc(-.14,.02,.13,'#fff8');disc(.15,.02,.13,'#fff8')}else box(-.2,-.12,.4,.26,.04,'#fff6')});
    if(o.head)at(v[0][0],v[0][1],facing(v),()=>{const c=o.rival?['#20242c','#4b5563']:['#d92c2c','#ff5a4d'];box(-.42,-.24,.98,.66,.12,'#1d2a1055');for(const x of[-.26,.06,.32])for(const y of[-.36,.36])box(x-.1,y-.06,.2,.12,.04,'#222');box(-.46,-.35,.42,.7,.08,c[0]);box(-.39,-.27,.27,.54,.05,'#ffd23f');box(-.1,-.27,.58,.54,.2,c[0]);box(-.06,-.23,.46,.15,.07,c[1]);disc(.24,0,.15,'#26262b');disc(.24,0,.09,'#55555e');g.fillStyle='#ffd23f';g.beginPath();g.moveTo(.46,-.28);g.lineTo(.64,0);g.lineTo(.46,.28);g.closePath();g.fill();eyes(.42,.17,.09,o.now,'#fff','#111')});
  },
  food(now){g.rotate(Math.sin(now/300)*.09);const h=.02*Math.sin(now/200);box(-.3,-.24,.74,.74,.1,'#1d2a1055');box(-.4,-.4+h,.8,.8,.12,'#e23b3b');box(-.31,-.31+h,.62,.62,.07,'#ffe7bd');g.fillStyle='#2f6fe0';g.beginPath();for(let i=0;i<10;i++){const q=i%2?.11:.25;g.lineTo(Math.sin(i*.628)*q,-Math.cos(i*.628)*q+h)}g.closePath();g.fill()},
  stone(n){oval(.14,.2,.46,.38,0,'#1d2a1055');disc(0,0,.47,'#2e6b32');for(let i=0;i<7;i++)disc(Math.cos(i*.9+n)*.26,Math.sin(i*.9+n)*.26,.18,'#3f8a3f');disc(-.08,-.1,.2,'#62b152');disc(.12,.08,.07,'#e23b3b');disc(-.18,.12,.06,'#e23b3b')}},

haunted:{name:'Haunted',need:200,font:'"Pirata One"',lit:'#4b4672',dark:true,spark:['#ffb35c','#e8e2cf'],husk:'#cfc6ab',lampH:L.white,lampB:L.cold,lampF:L.fire,
  ground(b,r){
    b.fillStyle='#2c2a33';b.fillRect(0,0,vw,vh);const x0=ox-Math.ceil(ox/cell)*cell,y0=oy-Math.ceil(oy/cell)*cell;
    for(let y=y0;y<vh;y+=cell)for(let x=x0;x<vw;x+=cell){const v=r()*36|0;b.fillStyle=`rgb(${112+v},${108+v},${128+v})`;b.beginPath();b.roundRect(x+1,y+1,cell-2,cell-2,cell*.14);b.fill();b.fillStyle='#ffffff1c';b.fillRect(x+3,y+2,cell-6,1.5);b.fillStyle='#0002';b.fillRect(x+3,y+cell-4,cell-6,2);
      if(r()>.84){b.strokeStyle='#0005';b.lineWidth=1.2;b.beginPath();let a=x+r()*cell,c=y+2;b.moveTo(a,c);for(let k=0;k<4;k++){a+=(r()-.5)*cell*.5;c+=cell*.24;b.lineTo(a,c)}b.stroke()}
      if(r()>.9){b.fillStyle='#5f7a4a77';b.beginPath();b.arc(x+r()*cell,y+r()*cell,cell*.22,0,7);b.fill()}}
    b.strokeStyle='#4a4560';b.lineWidth=7;b.strokeRect(ox-4,oy-4,cell*W+8,cell*H+8);b.fillStyle='#fff';
    const post=(x,y,a)=>{b.save();b.translate(x,y);b.rotate(a);b.beginPath();b.moveTo(-2.4,2);b.lineTo(-2.4,-4);b.lineTo(-4,-4);b.lineTo(0,-10);b.lineTo(4,-4);b.lineTo(2.4,-4);b.lineTo(2.4,2);b.fill();b.restore()};
    for(let i=0;i<=W;i++){post(ox+i*cell,oy-4,0);post(ox+i*cell,oy+cell*H+4,3.1416)}for(let j=0;j<=H;j++){post(ox-4,oy+j*cell,-1.5708);post(ox+cell*W+4,oy+j*cell,1.5708)}
  },
  snake(v,o){
    const c=o.rival?['#7d4a4a','#b87b72','#4a2525']:['#cfc6ab','#fbf5e0','#6d6650'];
    ribbon(v,.13,c[2]);const fade=k=>Math.min(1,.45+(o.len-k*.62)*.16);
    along(v,.62,k=>{if(!k)return;const s=1.3*fade(k)*(1+o.bulge(k*.62)*1.4);g.scale(s,s);if(k>1&&k<9){g.lineWidth=.07;g.strokeStyle=c[0];for(const q of[-1,1]){g.beginPath();g.moveTo(0,.1*q);g.quadraticCurveTo(-.02,.46*q,-.26,.45*q);g.stroke()}}box(-.17,-.17,.34,.34,.1,c[2]);box(-.15,-.16,.3,.3,.09,c[1]);for(const q of[-1,1])oval(-.04,.21*q,.09,.1,0,c[0]);disc(0,0,.055,c[2])});
    if(o.head)at(v[0][0],v[0][1],facing(v),()=>{const j=.05+o.near*.2;for(const s of[-1,1])oval(.2,(.13+j)*s,.27,.09,.12*s,c[0]);oval(-.04,0,.43,.38,0,c[2]);oval(-.03,-.01,.41,.36,0,c[1]);oval(.28,0,.2,.2,0,c[1]);for(const s of[-1,1]){oval(.1,.17*s,.13,.11,.3*s,'#1a1016');disc(.12,.17*s,.05,o.rival?'#ff3b3b':'#7dffb8')}for(const s of[-1,1])oval(.38,.05*s,.035,.022,0,'#1a1016')});
  },
  food(now){const f=1+.12*Math.sin(now/60)+.08*Math.sin(now/37);g.globalCompositeOperation='lighter';g.globalAlpha*=.8;g.drawImage(L.fire,-1.2*f,-1.3*f,2.4*f,2.4*f);g.globalCompositeOperation='source-over';g.globalAlpha=1;oval(0,.36,.3,.1,0,'#8d8372');box(-.17,-.08,.34,.46,.06,'#f3e6c4');oval(-.17,.05,.06,.12,0,'#fff6dd');oval(0,-.08,.17,.05,0,'#fff6dd');oval(0,-.28,.11*f,.22*f,0,'#ff9d2e');oval(0,-.23,.06,.13*f,0,'#fff3b0')},
  stone(n){oval(.08,.32,.46,.16,0,'#0006');g.fillStyle='#5b576b';g.beginPath();g.moveTo(-.34,.4);g.lineTo(-.34,-.12);g.arc(0,-.12,.34,3.1416,0);g.lineTo(.34,.4);g.closePath();g.fill();g.fillStyle='#a19cb5';g.beginPath();g.moveTo(-.29,.36);g.lineTo(-.29,-.12);g.arc(0,-.12,.29,3.1416,0);g.lineTo(.27,.36);g.closePath();g.fill();line(.07,'#4a4658',0,-.28,0,.12);line(.07,'#4a4658',-.13,-.13,.13,-.13)},
  over(now){for(let i=0;i<4;i++){const s=vw*.9;g.globalAlpha=.075;g.drawImage(L.cold,((now/90*(i+2)+i*400)%(vw+s))-s,vh*(.1+i*.24)-s*.2,s,s*.45)}g.globalAlpha=1}},
};
