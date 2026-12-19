const fs=require('fs'),assert=require('node:assert/strict')
const game=fs.readFileSync('docs/game.js','utf8').split('function draw(')[0].replace('select(12)','').replace('onresize=resize;resize()','')
const stub={style:{setProperty(){}},append(){},getContext(){},firstChild:{}}
const document={getElementById(){return stub},createElement(){return stub}},window={},Image=class{}
new Function('document','window','Image','assert',game+`
function finish(){mode='end'}
idx=12;start();clock=5;let u=players[1];u.x=p.x+1;u.y=p.y;special(p);assert.equal(u.slow,2);assert.ok(u.vx>0)
idx=13;start();clock=5;p.guard=0;special(p);assert.ok(p.guard>0&&p.dash>0&&p.boost>1)
start();clock=6
for(let i=1;i<=5;i++){collect(p);assert.equal(p.l,i)}
assert.equal(p.size,2);closePosition();assert.equal(p.size,1);assert.equal(p.l,0)
for(let [l1,l2,guard,lost] of [[5,0,0,1],[0,5,0,1],[5,5,0,1],[5,0,1,0],[4,0,0,0]]){
 start();clock=5;let b=players[1];players=[p,b];p.x=p.y=b.y=0;b.x=1.55
 coins=[];tier(p,l1);tier(b,l2);b.guard=guard;p.guard=0;dash(p);step(.01)
 assert.equal(b.lives,3-lost);assert.equal(p.kills,lost)
 if(lost){assert.equal(b.l,0);assert.ok(particles.some(x=>x.gold));assert.equal(explosions.length,1)}
}
start();clock=6;coins=[{x:p.x,y:p.y}];step(.01);assert.equal(p.l,1)
closePosition();coins=[{x:p.x,y:p.y}];step(.01);assert.equal(p.l,0)
for(let l=0;l<=5;l++){
 start();clock=5;coins=[];tier(p,l);p.x=p.y=0;let b=players[1],v=players[2];players=[p,b,v]
 b.x=6;b.y=0;v.x=0;v.y=3;dash(p);step(.01)
 assert.ok(Math.abs(Math.hypot(p.x,p.y)-(l>=2?.225:.18))<.001)
 ram(p,b);assert.equal(v.hit===clock,l===3||l===4)
}
for(let i=0;i<14;i++){
 idx=i;start();clock=6
 const v=players[1];players=[p,v];p.guard=0;p.x=p.y=v.y=0;v.x=2.5
 special(p);assert.equal(p.sc,cooldown[i]);p.sc-=.5;special(p);assert.equal(p.sc,cooldown[i]-.5)
 if(i===8)assert.ok(v.vx>0)
 if(i===5){assert.equal(v.lock,1);v.cd=0;dash(v);assert.equal(v.dash,0)}
 if(i===6){p.guard=0;dash(p);assert.ok(p.guard>0)}
 if(i===11){dash(p);assert.ok(p.cd<1)}
 if(i===0||i===13){p.x=11.8;p.fx=1;p.fy=0;step(.01);assert.equal(p.lives,3);assert.ok(p.dash<=0)}
}
let times=[]
for(let j=0;j<140;j++){
idx=j%14;start();assert.equal(players.length,14)
for(let k=0;k<13000&&mode=='play';k++){
if(clock>0&&j%2){if(k%220===0)dash(p);if(k%830===0)special(p)}
step(.01);particles.length=0
for(let q of players)assert.ok(Number.isFinite(q.x+q.y))
}
assert.equal(mode,'end');assert.ok(rank>=1&&rank<=14);times.push(clock)
}
times.sort((a,b)=>a-b);console.log('140 rounds, seconds',times[0],times[70],times[139])
`)(document,window,Image,assert)
