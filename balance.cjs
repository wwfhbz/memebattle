const fs=require('fs')
const src=fs.readFileSync(process.argv[2]||'docs/game.js','utf8').split('function draw(')[0].replace('select(12)','').replace('onresize=resize;resize()','').replace('p.dead||players.length','players.length').replace('p=players[0];hud()', 'p={x:0,y:0};').replace('q.dead=--q.lives===0;', 'q.dead=--q.lives===0;if(q.dead)q.time=clock;').replace('k?2+','true?2+').replace('k?4+','true?4+').replace('guard:k?0:3.5','guard:0').replace('run=.54+q.i%4*.065','run=.64')
const fake={style:{setProperty(){}},append(){},getContext(){},firstChild:{}}
new Function('document','window','Image','Math',src+`
function finish(){mode='end'}
fx=()=>{};detonate=()=>{}
const totals=names.map(()=>[0,0,0])
let count=+(process.argv[4]||840)
for(let j=0;j<count;j++){
 let s=10000+count*(+process.argv[3]||0)+j
 Math.seed(s);idx=s%14;start();let list=players
 while(mode==='play')step(0.02)
 for(let q of list){let row=totals[q.i];row[0]+=+!q.dead;row[1]+=q.kills;row[2]+=q.time||clock}
}
console.table(names.map((role,i)=>({role,winPercent:100*totals[i][0]/count,clears:totals[i][1]/count,survival:totals[i][2]/count})))
`)({getElementById(){return fake},createElement(){return fake}},{},class{},Object.assign(Object.create(Math),{seed(n){this.n=n;global.tmp=this},random:()=>{let m=global.tmp;return (m.n=Math.imul(m.n,1664525)+1013904223>>>0)/4294967296},get dummy(){return 0}}))
