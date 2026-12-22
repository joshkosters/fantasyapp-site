const fs=require('fs'),A=require('assert');
const src=fs.readFileSync(__dirname+'/engine.js','utf8');
const E=new Function(src+';return{newGame,turn,step,autopilot,tapDir,shed,rng,K,W,H,EVENTS,startEvent,OPP}')();
let s=E.newGame(),r;A(!E.turn(s,'D'));A(E.turn(s,'L')&&E.turn(s,'D')&&!E.turn(s,'R'));
E.step(s);E.step(s);A.deepEqual(s.snake[0],{x:6,y:15});
s=E.newGame();s.foods=[{x:0,y:0}];do r=E.step(s);while(r==='move');A.equal(r,'grace');
A(E.turn(s,'R'));A.equal(E.step(s),'skim');A.equal(s.score,5);
do r=E.step(s);while(r==='move');A.equal(r,'grace');A.equal(E.step(s),'dead');
s=E.newGame();s.foods=[{x:0,y:0}];
for(const[dx,dy,want]of[[5,5,'R'],[5,5,'D'],[-5,-5,'L'],[-5,-5,'U']]){const d=E.tapDir(s,dx,dy);A.equal(d,want);A(E.turn(s,d));if('DU'.includes(want)){E.step(s);E.step(s)}}
// same seed, same board
A.deepEqual([...E.newGame('daily',E.rng(5)).walls.keys()],[...E.newGame('daily',E.rng(5)).walls.keys()]);
s=E.newGame('shed');A.equal(E.shed({...s,snake:s.snake.slice(0,4)}),null);for(let i=0;i<6;i++)s.snake.push({x:8+i%6,y:18});A.equal(E.shed(s).length,5);A.equal(s.walls.size,5);
s=E.newGame('mayhem');s.ev='mirror';s.evLeft=9;E.turn(s,'L');A.equal(s.queue[0],'R');
const seen=new Set();
for(const mode of['classic','daily','portals','shed','hunted','mayhem','zen']){
  const out=[];let extra={};
  for(let g=0;g<25;g++){s=E.newGame(mode,E.rng(g*77+1));let n=0;
    do{
      if(mode==='zen'){if(s.rnd()<.25)E.turn(s,'UDLR'[Math.floor(s.rnd()*4)])}else E.autopilot(s);
      if(mode==='shed'&&s.snake.length>16)E.shed(s);
      r=E.step(s);n++;for(const l of s.log){extra[l.t]=(extra[l.t]||0)+1;if(l.id)seen.add(l.id)}
      const cells=s.snake.map(p=>E.K(p.x,p.y));A(s.snake.every(p=>p.x>=0&&p.y>=0&&p.x<E.W&&p.y<E.H));
      if(mode!=='zen'){A.equal(new Set(cells).size,cells.length,mode);A(!cells.some(c=>s.walls.has(c)),mode+' in wall')}
      else A(r!=='grace'&&r!=='dead','zen died');
      if(s.rival&&!s.rival.dead)A(!s.rival.snake.some(p=>cells.includes(E.K(p.x,p.y))),'overlap');
      if(r!=='dead'&&r!=='win')A(s.foods.length||s.warp,mode+' no food');
      const f=s.foods.map(p=>E.K(p.x,p.y));A.equal(new Set(f).size,f.length,'food stacked');A(!f.some(k=>cells.includes(k)||s.walls.has(k)),mode+' food buried '+r);
    }while(r!=='dead'&&r!=='win'&&n<6000);
    out.push(mode==='zen'?s.score:s.bites)}
  out.sort((a,b)=>a-b);console.log(mode.padEnd(8),'min/med/max',out[0],out[12],out[24],JSON.stringify(extra));
}
A.equal(seen.size,Object.keys(E.EVENTS).length);console.log('ok');
