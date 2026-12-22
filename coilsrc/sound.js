/* SOUND: everything is synthesized. One snake step = one 16th note, so bites always land on the beat. */
const Snd=(()=>{
  let A,out,music,filt,duck,sfx,echo,noiseBuf,on=true,world='neon';
  const hz=m=>440*2**((m-69)/12);
  function init(){
    if(A)return;
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    A=new C();const g=v=>{const n=A.createGain();n.gain.value=v;return n};
    const comp=A.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;
    out=g(on?.8:0);comp.connect(out);out.connect(A.destination);
    music=g(.75);filt=A.createBiquadFilter();filt.type='lowpass';filt.frequency.value=1200;filt.Q.value=1;
    duck=g(1);duck.connect(filt);filt.connect(music);music.connect(comp);
    sfx=g(.9);sfx.connect(comp);
    noiseBuf=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const ir=A.createBuffer(2,A.sampleRate*1.8,A.sampleRate);
    for(let c=0;c<2;c++){const b=ir.getChannelData(c);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*(1-i/b.length)**3}
    const rev=A.createConvolver();rev.buffer=ir;const rg=g(.3),mr=g(.35);rev.connect(rg);rg.connect(comp);music.connect(mr);mr.connect(rev);
    echo=A.createDelay(1);const fb=g(.38),eg=g(.35),send=g(.6);echo.delayTime.value=.3;echo.connect(fb);fb.connect(echo);echo.connect(eg);eg.connect(comp);eg.connect(rev);
    sfx.connect(send);send.connect(echo);sfx.connect(rev);
  }
  function wake(){init();if(A&&A.state!=='running')A.resume().catch(()=>{})}
  function tone(t,f,dur,vol,{type='sawtooth',bus=sfx,cut,to,att=.004,det=0}={}){
    const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=det;
    if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    if(cut){const l=A.createBiquadFilter();l.type='lowpass';l.Q.value=4;l.frequency.setValueAtTime(cut,t);l.frequency.exponentialRampToValueAtTime(Math.max(120,cut*.2),t+dur);o.connect(l);l.connect(g)}else o.connect(g);
    g.connect(bus);o.start(t);o.stop(t+dur+.02);
  }
  function hiss(t,dur,vol,type,f,{to,bus=sfx,att=.002,q=1}={}){
    const n=A.createBufferSource(),l=A.createBiquadFilter(),g=A.createGain();n.buffer=noiseBuf;n.loop=true;l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,t);
    if(to)l.frequency.exponentialRampToValueAtTime(to,t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    n.connect(l);l.connect(g);g.connect(bus);n.start(t,Math.random()*.5);n.stop(t+dur+.02);
  }
  const LAYERS=[2,5,9,14,20],rnd=i=>{const x=Math.sin(i*127.1+3.7)*43758.5;return x-Math.floor(x)};
  // instruments
  const pluck=(t,m,v,o={})=>{tone(t,hz(m),.55,v,{type:'triangle',...o});tone(t,hz(m)*2.01,.16,v*.35,{type:'sine',...o})};
  const koto=(t,m,v,o={})=>{tone(t,hz(m)*1.012,.9,v,{type:'triangle',to:hz(m),...o});tone(t,hz(m)*3,.12,v*.3,{type:'sine',...o});hiss(t,.012,v*.5,'highpass',3000,{bus:o.bus})};
  const box=(t,m,v,o={})=>{tone(t,hz(m),.9,v,{type:'sine',...o});tone(t,hz(m)*4,.35,v*.35,{type:'sine',...o});tone(t,hz(m)*6.7,.08,v*.2,{type:'sine',...o})};
  const wood=(t,f,v,o={})=>{tone(t,f,.07,v,{type:'triangle',to:f*.7,...o});hiss(t,.02,v*.5,'bandpass',f*2.5,{q:3,bus:o.bus})};
  const drop=(t,f,v,o={})=>tone(t,f,.13,v,{type:'sine',to:f*2.6,...o});
  const bell=(t,m,v,o={})=>{tone(t,hz(m),1.4,v,{type:'sine',...o});tone(t,hz(m)*2.76,.6,v*.3,{type:'sine',...o})};
  const pad=(t,ms,len,v,o={})=>{for(const m of ms)for(const det of[-8,8])tone(t,hz(m),len,v,{type:'sawtooth',det,att:len*.3,...o})};
  // each world: scale for the bite melody, its bite voice, and a beat(n step, lv layers joined, len seconds per step)
  const M={
    neon:{root:57,sc:[0,3,5,7,10],bite(t,f){tone(t,f,.42,.26,{cut:Math.min(9000,f*7)});tone(t,f*2,.3,.12,{type:'triangle'});tone(t,f,.42,.1,{det:12,cut:f*5});tone(t,130,.09,.4,{type:'sine',to:420})},
      beat(t,i,lv,len,m,b){const n=i%16,bar=(i>>4)%4,ch=[[57,60,64],[53,57,60],[55,60,64],[55,59,62]][bar];
        if(n%2===0)tone(t,hz([45,41,48,43][bar]+(n%4===2?12:0)),len*1.8,.26,{...m,cut:1100});
        if(n%4===2)hiss(t,.05,.09,'highpass',7500,b);
        if(lv>=1&&n%4===0){tone(t,170,.2,.75,{type:'sine',to:46,...b});hiss(t,.012,.14,'highpass',2500,b);duck.gain.setValueAtTime(.45,t);duck.gain.linearRampToValueAtTime(1,t+len*2.6)}
        if(lv>=2)tone(t,hz(ch[[0,1,2,1][n%4]]+12+(n%8>5?12:0)),len*1.3,.06,{...m,type:'square',cut:3200});
        if(lv>=3&&n===0)pad(t,ch,len*16,.045,m);
        if(lv>=4&&(n===4||n===12)){hiss(t,.2,.3,'bandpass',1900,{...b,q:.6});tone(t,210,.1,.2,{type:'triangle',to:120,...b})}
        if(lv>=5&&n%2)hiss(t,.03,.05,'highpass',9000,b)}},
    space:{root:62,sc:[0,2,4,7,9],bite(t,f){bell(t,69+12*Math.log2(f/440),.22);tone(t,f/2,.7,.12,{type:'triangle'});hiss(t,.5,.1,'bandpass',f*2,{to:f*6,q:4,att:.05})},
      beat(t,i,lv,len,m,b){const n=i%32,bar=(i>>5)%4,ch=[[50,57,62,66],[45,52,57,64],[47,54,59,62],[43,50,55,62]][bar];
        if(n===0){pad(t,ch,len*36,.038,m);tone(t,hz(ch[0]-12),len*30,.24,{type:'triangle',att:.4,...m})}
        if(n%8===4)bell(t,[74,78,81,86][Math.floor(rnd(i)*4)],.05,b);
        if(lv>=1&&n%4===0)tone(t,hz(ch[(n/4)%4]+24),len*5,.05,{type:'sine',...b});
        if(lv>=2&&n%16===0)tone(t,110,.5,.55,{type:'sine',to:38,...b});
        if(lv>=3&&n%2===1)hiss(t,.04,.05,'highpass',8000,b);
        if(lv>=4&&n%2===0)tone(t,hz(ch[(n/2)%4]+12),len*2,.045,{...m,type:'square',cut:2200});
        if(lv>=5&&n%16===8)hiss(t,.5,.12,'bandpass',900,{...b,to:4000,q:2})}},
    koi:{root:62,sc:[0,2,5,7,9],bite(t,f){pluck(t,69+12*Math.log2(f/440),.3);drop(t+.02,420,.25);drop(t+.1,650,.12)},
      beat(t,i,lv,len,m,b){const n=i%16,bar=(i>>4)%4,ro=[50,45,43,45][bar],o=[0,7,12,14,17,19,24];
        if(n===0)tone(t,hz(ro),len*15,.2,{type:'triangle',att:.03,...m});
        if(n%4===0||rnd(i%64)>.72)pluck(t,ro+12+o[Math.floor(rnd(i%64+9)*7)],.12,b);
        if(n===10)drop(t,500+rnd(i)*500,.08,b);
        if(lv>=1&&n%8===6)pluck(t,ro+24+o[Math.floor(rnd(i%32)*5)],.08,b);
        if(lv>=2&&(n===0||n===6||n===8))tone(t,120,.28,.45,{type:'sine',to:62,...b});
        if(lv>=3&&n===0)pad(t,[ro+12,ro+19,ro+26],len*17,.028,m);
        if(lv>=4&&n%2===0)hiss(t,.05,n%4?.05:.09,'highpass',6000,b);
        if(lv>=5&&n%4===2)pluck(t,ro+31,.06,b)}},
    train:{root:60,sc:[0,2,4,7,9],bite(t,f){box(t,69+12*Math.log2(f/440),.28);wood(t,520,.4);wood(t+.06,390,.3)},
      beat(t,i,lv,len,m,b){const n=i%16,bar=(i>>4)%4,ro=[48,53,55,48][bar],ch=[0,4,7];
        hiss(t,n%4===0?.09:.045,n%4===0?.17:.07,'bandpass',n%4===0?1300:2300,{...b,q:.8});
        if(n%4===0)pluck(t,ro+(n%8?7:0),.3,b);
        if(n%8===2)wood(t,700,.14,b);
        if(lv>=1&&n%4===2)for(const c of ch)pluck(t,ro+12+c,.075,b);
        if(lv>=2&&(n%4===0||rnd(i%32)>.7))box(t,ro+24+[0,4,7,9,12][Math.floor(rnd(i%32+4)*5)],.08,b);
        if(lv>=3&&n%4===0)tone(t,150,.13,.5,{type:'sine',to:55,...b});
        if(lv>=4&&n%8===4)hiss(t,.12,.22,'highpass',2600,b);
        if(lv>=5&&i%64===0)for(const w of[72,76,79])tone(t,hz(w),.55,.05,{type:'square',cut:2400,...b})}},
    haunted:{root:57,sc:[0,2,3,7,8],bite(t,f){box(t,69+12*Math.log2(f/440),.28);tone(t,f/4,.5,.16,{type:'triangle',to:f/4.2});wood(t,900,.22)},
      beat(t,i,lv,len,m,b){const n=i%16,bar=(i>>4)%4,ch=[[57,60,64],[50,53,57],[52,56,59],[57,60,64]][bar];
        if(n%4===0)box(t,ch[[0,2,1,2][n/4]]+24,.11,b);
        if(n%8===4)wood(t,n===4?1500:1200,.07,b);
        if(lv>=1&&n%16===0)for(const c of ch)tone(t,hz(c-12),len*15,.05,{type:'square',cut:700,att:.15,...m});
        if(lv>=2&&(n===0||n===3)){tone(t,75,.22,.8,{type:'sine',to:42,...b})}
        if(lv>=3&&n%4===2)box(t,ch[Math.floor(rnd(i%48)*3)]+36,.055,b);
        if(lv>=4&&n===8)hiss(t,len*9,.09,'bandpass',500,{...b,to:1500,att:.5,q:5});
        if(lv>=5&&n%2===0)tone(t,hz(ch[(n/2)%3]),len*1.6,.08,{...m,cut:1600})}},
    garden:{root:62,sc:[0,1,5,7,8],bite(t,f){koto(t,69+12*Math.log2(f/440),.32);bell(t,81+12*Math.log2(f/440)-12,.08)},
      beat(t,i,lv,len,m,b){const n=i%32,o=[0,1,5,7,8,12,13];
        hiss(t,.09,.045,'bandpass',3200,{...b,q:.7}); // the rake in the sand
        if(n===0)tone(t,hz(38),len*30,.16,{type:'triangle',att:.5,...m});
        if(n%8===0||rnd(i%128)>.86)koto(t,50+o[Math.floor(rnd(i%128+5)*7)],.14,b);
        if(i%64===40){wood(t,300,.4,b);wood(t+.16,280,.12,b)}
        if(lv>=1&&n%16===12)koto(t,62+o[Math.floor(rnd(i%96)*7)],.1,b);
        if(lv>=2&&n===20)bell(t,86+[0,5,7][i%3],.035,b);
        if(lv>=3&&n===0)pad(t,[50,57,62],len*34,.022,m);
        if(lv>=4&&n===16)tone(t,90,.7,.35,{type:'sine',to:55,...b});
        if(lv>=5&&n%8===4)koto(t,74+o[Math.floor(rnd(i%64)*5)],.06,b)}},
  };
  const safe=f=>(...a)=>{if(A&&A.state==='running')f(...a)},T=()=>A.currentTime+.003;
  return{
    wake,get ctx(){return A},get out(){return out},set world(w){world=w},
    toggle(v){on=v;if(A)out.gain.setTargetAtTime(v?.8:0,A.currentTime,.02)},
    // i = step number, wait = seconds until it lands, len = seconds per step
    beat:safe((i,wait,len,bites,chain)=>{
      const t=A.currentTime+Math.max(.005,wait);
      filt.frequency.setTargetAtTime(Math.min(9000,1100+bites*70+chain*600),t,.25);echo.delayTime.setTargetAtTime(Math.min(.9,len*3),t,.1);
      M[world].beat(t,i,LAYERS.filter(x=>bites>=x).length,len,{bus:duck},{bus:music});
    }),
    bite:safe(chain=>{
      const w=M[world],t=T(),i=chain<=15?chain-1:10+(chain-1)%5,f=hz(w.root+12*Math.floor(i/5)+w.sc[i%5]);w.bite(t,f);
      if(chain%5===0)[0,1,2,3].forEach(k=>tone(t+.07*(k+1),f*[1.5,2,3,4][k],.3,.08,{type:'triangle'}));
    }),
    turn:safe(()=>world==='garden'||world==='koi'?hiss(T(),.07,.06,'bandpass',1800,{q:.8}):tone(T(),1300,.025,.05,{type:'triangle',to:800})),
    skim:safe(()=>hiss(T(),.32,.42,'bandpass',500,{to:5200,att:.1,q:2.5})),
    lost:safe(()=>tone(T(),330,.22,.07,{type:'triangle',to:165})),
    warp:safe(()=>{const t=T();tone(t,240,.28,.2,{type:'sine',to:1500});tone(t,247,.28,.12,{type:'triangle',to:1540});hiss(t,.3,.16,'bandpass',800,{to:6000,q:4})}),
    shed:safe(()=>{const t=T();hiss(t,.05,.5,'highpass',1800);hiss(t+.04,.35,.35,'bandpass',3200,{to:700,q:1.5});tone(t,300,.25,.3,{type:'triangle',to:90})}),
    stolen:safe(()=>{const t=T();tone(t,196,.16,.12,{type:'square',cut:1200});tone(t+.09,147,.25,.12,{type:'square',cut:1000})}),
    kill:safe(()=>{const t=T();tone(t,140,.4,.6,{type:'sine',to:40});hiss(t,.4,.35,'lowpass',4000,{to:300});[72,76,79,84].forEach((m,k)=>tone(t+.08*k,hz(m),.35,.11,{cut:5000}))}),
    event:safe(()=>{const t=T();[0,.11,.22].forEach((d,k)=>tone(t+d,hz(69+k*6),.16,.13,{type:'square',cut:3000}));hiss(t,.45,.16,'bandpass',400,{to:4500,att:.35,q:2})}),
    start:safe(()=>{const t=A.currentTime;filt.frequency.cancelScheduledValues(t);filt.frequency.setTargetAtTime(1200,t,.03);music.gain.cancelScheduledValues(t);music.gain.setTargetAtTime(.75,t,.03);
      if(world==='neon'){hiss(t,.05,.3,'highpass',3000);hiss(t+.13,.04,.22,'highpass',3500);hiss(t+.24,.3,.2,'highpass',2500);tone(t+.24,110,.5,.12,{cut:900})}
      else if(world==='train'){for(const w of[72,76,79])for(const d of[0,.22])tone(t+d,hz(w),d?.45:.15,.07,{type:'square',cut:2400})}
      else{const w=M[world];[0,1,2,4].forEach((k,j)=>w.bite(t+j*.11,hz(w.root+w.sc[k])))}}),
    crash:safe(()=>{const t=A.currentTime;
      filt.frequency.cancelScheduledValues(t);filt.frequency.setTargetAtTime(130,t,.16);music.gain.cancelScheduledValues(t);music.gain.setTargetAtTime(0,t+.25,.3);
      tone(t,95,.5,.8,{type:'sine',to:32});hiss(t,.5,.55,'lowpass',5000,{to:200});
      for(const f of[220,261.6,329.6])tone(t+.03,f,1.5,.13,{to:f*.18,cut:2600})}),
    pop:safe((k,n)=>{const t=T(),f=1700*(1-.75*k/n)+90;if(world==='train')wood(t,f*.6,.25);else if(world==='koi')drop(t,f*.5,.16);else if(world==='haunted')wood(t,f,.2);else tone(t,f,.11,.11,{type:'triangle'});hiss(t,.05,.09,'highpass',4500)}),
    best:safe(()=>{const w=M[world];[0,1,2,3,4,5,6].forEach(k=>w.bite(T()+k*.1,hz(w.root+12*Math.floor(k/5)+w.sc[k%5])))}),
  };
})();
