'use strict'
const simulation=typeof document==='undefined'
const $=simulation?()=>({style:{}}):id=>document.getElementById(id),ctx=simulation?null:$('screen').getContext('2d'),bg=simulation?null:document.createElement('canvas'),g=simulation?null:bg.getContext('2d'),{PI,sin,cos,hypot,random,min,max}=Math,T=PI*2
const names='DOGE PEPE WIF BONK POPCAT PENGU SHIB MOODENG PNUT NEIRO FLOKI TURBO 哈基米 牛来'.split(' '),skills='火箭冲刺 震地蛙跳 毛帽护盾 全垒打 大嘴吸附 寒冰领域 忍者疾行 霸体反击 坚果爆弹 皇冠守护 狂战怒吼 涡轮增压 哈气声波 牛市冲锋'.split(' '),cooldown=[7,9,9,9,9,7,7,9,7,8,7,7,9,7],desc=['向前冲撞，威力翻倍，起步时获得 0.8 秒护盾','跃起 0.44 秒，落地震退身边对手','开启 2 秒护盾，同时减轻被击飞的惯性','近距离挥棒，大力击退对手','吸近对手，0.45 秒后向外弹飞','冰爆推开对手，减速 2.4 秒，封锁冲撞 1 秒','解除减速，重置冲撞。疾行 4 秒，冲撞带短盾，前 1.3 秒威力翻倍。','震退对手并开启 1.1 秒护盾','炸飞最近的对手，波及其周围','获得 1.5 秒护盾，加速 2 秒并重置冲撞','重置冲撞，短暂霸体，4 秒内冲撞威力翻倍','喷气震退对手并重置冲撞，3 秒内冲撞冷却减半','震退周围对手，使其减速 2 秒','带盾冲锋，接近边缘时自动刹车'],col=['ffac23','77d838','ff68ad','eb5023','58c5ff','479cff','ffb439','b689ee','d66b28','fac73e','ec3647','28e0bf','28d9ab','ff3544']
const tactics=[
'对准边缘的对手冲刺，静止时自动瞄准。',
'等对手冲过来再跳，用落地冲击反打。',
'被撞向边缘时立即开盾，再往中心走。',
'绕到对手内侧，贴近后把它打下天台。',
'站在安全区域吸住人群，等第二段弹飞。',
'先冰封再冲撞，趁对手无法冲刺时出击。',
'先冲撞，再开技能，立刻补第二次冲撞。',
'被包围时震开人群，趁护盾还在撤离。',
'靠近扎堆的对手，让爆炸同时击中多人。',
'先用冲撞进场，开盾后再冲一次。',
'冲撞后立即开技能，趁双倍威力连续进攻。',
'先冲进人群再喷气，趁冷却缩短连续冲撞。',
'等多人靠近再释放，追撞减速的对手。',
'沿一排对手冲锋，尽量一次顶飞多个目标。'
]
let idx=0,mode='home',W,H,dpr,mobile,muted=false,ac,best=0
try{best=+localStorage.mmwin||0}catch{}
function beep(f,d=.13,end=f*1.4){if(simulation||muted||!window.AudioContext)return;ac??=new AudioContext();ac.resume();let o=ac.createOscillator(),v=ac.createGain();o.type='triangle';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,ac.currentTime+d);v.gain.value=.16;v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(v).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
let heads=simulation?[]:names.map((n,i)=>{let b=document.createElement('button');b.style.setProperty('--c','#'+col[i]);b.innerHTML='<img src="f'+i+'.png"><b>'+n+'</b>';b.onclick=()=>{select(i);beep(420+i*25)};$('roster').append(b);return b.firstChild})
function select(i){
 idx=i
 $('hero').src='h'+i+'.png'
 $('hero').alt=names[i]
 $('fighter').textContent=names[i]
 $('ability').textContent=skills[i]
 $('recharge').textContent='冷却 '+cooldown[i]+' 秒'
 $('effect').textContent=desc[i]
 $('tactic').textContent=tactics[i]
 heads.forEach((h,j)=>{
  h.parentElement.classList.toggle('sel',i===j)
  h.parentElement.setAttribute('aria-pressed',String(i===j))
 })
 if(typeof club!=='undefined')club.paint(i)
}
const bodies=simulation?[]:names.map((n,i)=>{let im=new Image();im.src='h'+i+'.png';return im})
if(!simulation){select(12)}
function oval(c,x,y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,T);c.fill()}
function stroke(c,x,y,u,v,color,w){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
let stage=simulation?null:document.createElement('canvas')
function resize(){
W=innerWidth;H=innerHeight;mobile=W<=H;dpr=min(2,devicePixelRatio)
for(let c of [bg,$('screen')]){c.width=W*dpr;c.height=H*dpr;c.getContext('2d').scale(dpr,dpr)}
let x=W*(mobile?.5:.7),y=H*(mobile?.406:.532),r=min(W*.225,H*.31);if(mobile)r=min(W*.38,H*.15)
let sky=g.createLinearGradient(0,0,0,H);['#100b30','#30207a','#8346de','#321368','#110d29'].forEach((v,i)=>sky.addColorStop(i*.25,v));g.fillStyle=sky;g.fillRect(0,0,W,H)
let glow=g.createRadialGradient(x,y-r,0,x,y-r,r*1.8);glow.addColorStop(0,'#ff92ed');glow.addColorStop(.5,'#a15af7aa');glow.addColorStop(1,'#41189a00');g.fillStyle=glow;g.fillRect(0,0,W,H)
for(let i=0;i<225;i++){let a=random()*W,b=random()*H*.65;oval(g,a,b,random()*1.6,1,'#ffffffaa');if(i%19==0){stroke(g,a,b,a+W*.08,b-H*.06,'#ba9cff88',2);stroke(g,a,b,a+W*.025,b-H*.019,'white',2)}}
for(let i=0;i<3;i++){g.beginPath();g.arc(x,y-r*.8,r*(.81+i*.075),0,T);g.strokeStyle=['#feb5ff88','#ffffff44','#fff3'][i];g.lineWidth=i?1:4;g.stroke()}
for(let layer=0;layer<3;layer++){
for(let a=0;a<W;){let w=(.04+random()*.068)*H,b=H*(.58+layer*.1-random()*.26)
g.fillStyle=['#522b96','#331e73','#191342'][layer];g.fillRect(a,b,w,H);g.fillRect(a+w*.27,b-13,w*.4,16);stroke(g,a+w*.49,b-10,a+w*.49,b-44,'#aa7cdb',1);oval(g,a+w*.49,b-44,2,2,'#ff70dd')
for(let u=a+4;u<a+w-3;u+=8)for(let v=b+7;v<H*.81;v+=11)if(random()<.34){g.fillStyle=random()<.5?'#9377ff88':'#ff8cdc88';g.fillRect(u,v,4,5)}
a+=w+3}}
for(let k of [-1,1]){let b=.5;for(let i=0;i<13;i++){let u=k<0?i*W*.02:W-i*W*.019,v=(random()-.5)*.14,f=v>0?'#ff478d99':'#33ffecaa';stroke(g,u,H*(b-.023),u,H*(b+v+.023),f,2);stroke(g,u,H*b,u,H*(b+v),f,W*.011);b+=v*.6}}
let fade=g.createLinearGradient(0,H*.53,0,H*.86);fade.addColorStop(0,'#150d3200');fade.addColorStop(1,'#100c2b');g.fillStyle=fade;g.fillRect(0,0,W,H)
if(!mobile){let l=g.createLinearGradient(0,0,W*.56,0);l.addColorStop(0,'#140935bb');l.addColorStop(.6,'#150b3dc9');l.addColorStop(1,'#150b3d00');g.fillStyle=l;g.fillRect(0,0,W,H)}
stage.width=bg.width;stage.height=bg.height;stage.getContext('2d').drawImage(bg,0,0)
for(let [j,c] of [[.08,'#100b2f'],[.052,'#7435ff'],[.04,'#201256'],[0,'#aa9bff'],[-.013,'#3a2280']])oval(g,x,y+r*j,r,r*.18,c)
g.shadowColor='#38efff';g.shadowBlur=14;oval(g,x,y,r*.84,r*.14,'#70ffff');g.shadowBlur=0;oval(g,x,y,r*.812,r*.131,'#28175a');oval(g,x,y,r*.51,r*.082,'#110e29')
}
if(!simulation){onresize=resize;resize()}
function lobby(time){ctx.drawImage(bg,0,0,W,H);let x=W*(mobile?.5:.7),r=mobile?min(W*.38,H*.15):min(W*.225,H*.31)
for(let [a,b,s] of [[-.94,-.66,.108],[.85,-1.16,.159],[.99,-.36,.074],[-.65,-1.45,.068]]){
ctx.save();ctx.translate(x+r*a,H*(mobile?.406:.532)+b*r+sin(time*2+a*6)*6);ctx.rotate(a*.56);ctx.scale(s*r*(.76+.14*sin(time+a)),s*r)
for(let [u,v,c] of [[.18,1,'#ba510c'],[0,1,'#fff38b'],[0,.91,'#ffbd15'],[0,.77,'#de730a'],[0,.68,'#ffae13']])oval(ctx,u,0,v,v,c)
ctx.fillStyle='#fff587';ctx.font='bold 1.3px Arial';ctx.textAlign='center';ctx.fillText('$',0,.43);ctx.restore()}}
let players,p,clock,R,keys={},joy=[0,0],particles,coins,shake,feed,until,event,notice,rank,next,quake
let mult=[1,5,10,20,50,100],power=[1,1.3,1.6,2,2.8,4],risk=[1,1.4,1.8,2.5,4,7]
const tint=['#c4ddff','#57ff97','#46bfff','#cd88ff','#ffd448','#ff4b46']
const effects=['捡金币升档 · 杠杆越高越容易被撞飞','绿环 · 冲撞力 +30% · 更易被击飞','蓝电 · 冲撞提速 25% · 注意刹车','紫焰 · 范围击退 · 自身易飞','金雷 · 强力震退 · 再捡 1 枚进入秒杀','红焰 · 体型翻倍 · 冲撞与被撞都能秒杀']
let alertText='',alertEnd=0,explosions=[],peak=0,finishDelay=0
function alertMe(text,seconds=1.45){alertText=text;alertEnd=clock+seconds}
function tier(q,l){
 q.l=l;q.size=l===5?2:1+.05*l
 if(q===p)peak=max(peak,l)
}
function collect(q){
 if(q.l>=5)return
 tier(q,q.l+1);fx(q,tint[q.l],16)
 if(q===p){beep(420+q.l*118,.19,900+q.l*140);alertMe(q.l===4?'再捡 1 枚就到 100× · 当心被秒杀':q.l===5?'100×！冲撞秒杀 · 被撞也掉命':'升至 '+mult[q.l]+'× · '+effects[q.l])}
}
function closePosition(){
 if(!p.l){alertMe('已经是 1×，捡金币升档');return}
 tier(p,0);p.safeUntil=clock+1.2;fx(p,tint[0]);beep(760,.2,260);alertMe('已平仓 · 回到 1×')
}
function ram(a,b){
 a.targets.add(b)
 if(b.guard>0||b.ko)return
 if(a.l===5||b.l===5){
   b.ko=true;b.hit=clock;b.by=a;b.dash=0
   return
 }
 push(b,b.x-a.x,b.y-a.y,(a===p?23:12+min(11,clock*.4))*a.boost*power[a.l]*a.size*(a.rage>0?2:1)*(event==3&&clock<until?1.6:1),a)
 if(a.l>=3&&!a.pulse){
   a.pulse=true;a.ring=clock;a.range=a.l===3?3.4:4.4;a.ringColor=tint[a.l]
   for(let v of players)if(v!==a&&v!==b&&!v.ko&&dist(v,a)<a.range)push(v,v.x-a.x,v.y-a.y,a.l===3?15:24,a)
 }
}
function detonate(q){
 explosions.push({x:q.x,y:q.y,t:0})
 shake=16;beep(180,.45,32);fx(q,'#ff592c',34)
 for(let j=0;j<26;j++){
  let a=random()*T,r=3+random()*12
  particles.push({x:q.x,y:q.y,v:r*cos(a),w:r*sin(a),t:.52+random()*.32,gold:true})
 }
}
function resetKeys(){keys={};joy=[0,0];$('nub').style.transform=''}
let seed=0,frames=0,historyLog=[],pendingKeys=0,elapsed=0
function roll(){
 if(!seed)return random()
 seed=(Math.imul(seed,1664525)+1013904223)>>>0||1
 return seed/4294967296
}
function controls(x,y,mask){
 joy=[x/100,y/100]
 if(mask&1)act(' ')
 if(mask&2)act('e')
 if(mask&4)act('q')
}
function advance(){
 let [x,y]=input().map(v=>Math.round(max(-1,min(1,v))*100))
 let last=historyLog.at(-1)
 if(!last||last[1]!==x||last[2]!==y||pendingKeys)historyLog.push([frames,x,y,pendingKeys])
 const oldKeys=keys,oldJoy=joy
 keys={};controls(x,y,pendingKeys);pendingKeys=0
 step(.01);frames++
 keys=oldKeys;joy=oldJoy
}
function replay(hero,initial,log){
 if(!Array.isArray(log)||log.length>12310)throw Error('操作记录无效')
 let prev=-1
 for(const row of log){
  if(!Array.isArray(row)||row.length!==4||!row.every(Number.isInteger)||row[0]<=prev||row[0]>12305||Math.abs(row[1])>100||Math.abs(row[2])>100||row[3]<0||row[3]>7)throw Error('操作记录无效')
  prev=row[0]
 }
 idx=hero;start(initial)
 let n=0
 while(mode==='play'&&frames<12305){
   if(log[n]?.[0]===frames){const [,x,y,m]=log[n++];controls(x,y,m)}
   step(.01);frames++;particles.length=0
 }
 if(mode==='play'||n!==log.length)throw Error('比赛记录不完整')
 return {place:rank,ticks:frames}
}
function spawn(){let a=roll()*T,d=Math.sqrt(roll())*R*.89;return{x:d*cos(a),y:d*sin(a)}}
function start(initial=0){
seed=initial;frames=0;historyLog=[];pendingKeys=0;elapsed=0
resetKeys();beep(230,.23,820);mode='play';$('game').hidden=false;$('home').hidden=$('modal').hidden=true
peak=0;alertEnd=-3;explosions=[];finishDelay=0;clock=-2;R=12;particles=[];shake=0;until=0;feed='';next=10;event=0;quake=null;notice='';coins=Array.from({length:18},spawn).filter(c=>hypot(c.x,c.y-5.7)>2);coins.push({x:0,y:3.9},{x:0,y:1.8},{x:0,y:-.3})
players=Array.from({length:names.length},(_,k)=>{let a=T*k/names.length,d=k%2?8.8:5.7;return{i:(idx+k)%names.length,x:sin(a)*d,y:cos(a)*d,vx:0,vy:0,fx:-sin(a),fy:-cos(a),cd:k?2+roll()*5:0,sc:k?4+roll()*9:0,dash:0,l:0,ko:false,lock:0,safeUntil:0,lives:3,kills:0,size:1,guard:k?0:3.5,slow:0,fast:0,rage:0,think:0,hit:-5,burst:0,dead:false}})
p=players[0];hud()
}
function fx(q,color,n=15){for(let i=0;i<n;i++){let a=roll()*T,r=roll()*10;particles.push({x:q.x,y:q.y,v:cos(a)*r,w:sin(a)*r,t:.18+roll()*.32,color})}}
function push(q,a,b,f,who){
if(q.guard>0||q.ko)return
let h=hypot(a,b)||1,m=f*risk[q.l]/q.size
q.vx=a/h*m;q.vy=b/h*m;q.dash=0;q.hit=clock;q.by=who;fx(q,'#ffcd40')
if(q===p||who===p){beep(180,.18,45);shake=7}
}
function wave(q,r,f,origin=q){for(let u of players)if(q!=u&&dist(origin,u)<r)push(u,u.x-origin.x,u.y-origin.y,f*(q?power[q.l]:1),q);fx(origin,'#5effff',34)}
function dist(a,b){return hypot(a.x-b.x,a.y-b.y)}
function near(q){let best,low=Infinity;for(const u of players)if(u!==q){let d=(u.x-q.x)**2+(u.y-q.y)**2;if(d<low){low=d;best=u}}return best}
function dash(q,boost=1){
if(q.lock>0||q.cd>0&&boost==1||q.dash>0)return
let u=near(q)
if(q===p&&!input().some(Boolean)&&u)aim(q,u.x-q.x,u.y-q.y)
q.pulse=false;q.dash=.18;q.cd=q===p?1.65:3.4;if(q.fast>0&&q.i===6)q.guard=max(q.guard,.42)
if(q.fast>0&&q.i===11)q.cd*=.48
q.boost=boost;q.targets=new Set();if(q===p)beep(250,.13,840)
}
function protect(q,t){
 q.guard=max(q.guard,t)
 q.vx*=.25;q.vy*=.25
}
function special(q){
if(q.sc>0||([0,13].includes(q.i)&&(q.lock>0||q.dash>0)))return;
q.sc=cooldown[q.i];q.cast=clock;fx(q,'#80ffff',25);if(q===p){beep(450,.36,1300);alertMe(skills[q.i]+' · '+desc[q.i],1.8)}
switch(q.i){
case 0:protect(q,.8);dash(q,2);break
case 1:q.burst=.44;q.guard=max(q.guard,.45);break
case 2:protect(q,2);break
case 3:wave(q,3.8,40);break
case 4:wave(q,6,-16);q.burst=.45;break
case 5:
 for(let u of players)if(u!==q&&dist(q,u)<5&&u.guard<=0){
   u.slow=max(u.slow,2.4);u.lock=1;u.cd=max(u.cd,1)
 }
 wave(q,5,17);break
case 6:q.fast=4;q.slow=0;q.cd=0;protect(q,.65);q.rage=1.3;break
case 7:protect(q,1.1);wave(q,3.6,21);break
case 8:{
 const u=near(q)
 if(u){
  const d=dist(q,u)||1
  wave(q,3,23,{x:u.x-.55*(u.x-q.x)/d,y:u.y-.55*(u.y-q.y)/d})
 }
 break}
case 9:protect(q,1.5);q.fast=2;q.cd=0;break
case 10:q.rage=4;q.cd=0;protect(q,.5);break
case 11:q.cd=0;q.fast=3;wave(q,3.5,19);break
case 12:
q.sonic=clock
for(let u of players)if(u!==q&&dist(q,u)<5&&u.guard<=0)u.slow=2
wave(q,5,23);break
case 13:protect(q,1.2);dash(q,1.8);q.dash=.21;break
}}
function aim(q,x,y){let h=hypot(x,y);if(h){q.fx=x/h;q.fy=y/h}}
function input(){return [joy[0]+(keys.d||keys.arrowright||0)-(keys.a||keys.arrowleft||0),joy[1]+(keys.s||keys.arrowdown||0)-(keys.w||keys.arrowup||0)]}
function step(dt){
clock+=dt;if(clock<0)return
R=max(.25,12-max(0,clock-9)*.107)
if(clock>=next){next+=15;event=event%3+1;until=clock+3
notice=['','巨鲸砸盘 · 躲开红圈','牛市来了 · 金币雨','插针行情 · 击退增强'][event]
if(event==1)quake={x:p.x,y:p.y,end:clock+2}
if(event==2)coins.push(...Array.from({length:14},spawn))
beep(740,.25,210)}
if(quake&&clock>=quake.end){wave(null,4,32,quake);quake=null;shake=10}
for(let q of players){
for(let k of ['lock','guard','rage','slow','fast','cd','sc','dash','think'])q[k]-=dt
if(q.burst>0&&(q.burst-=dt)<=0)wave(q,4.2,q.i===1?27:29)
let run=1
if(q===p){let [x,y]=input();run=min(1,hypot(x,y));if(q.dash<=0)aim(q,x,y)}
else if(q.dash<=0){
let u=near(q);if(!u)continue
let edge=hypot(q.x,q.y)>R*.74
if(q.think<=0){q.think=.23+roll()*.28;let target=edge?{x:0,y:0}:u
aim(q,target.x-q.x+roll()*1.4-.7,target.y-q.y+roll()*1.4-.7)
if(!edge&&dist(q,u)<4.2&&roll()<.28)dash(q)
if(dist(q,u)<3.3&&roll()<.36)special(q)}
run=.64
}
if(q.boost>1&&q.dash>0&&hypot(q.x+q.fx*.48,q.y+q.fy*.48)>R-.12&&q.fx*q.x+q.fy*q.y>0)q.dash=0
let speed=q.dash>0?(q.l>=2?22.5:18):run*(q===p?5.9:5)*(q.fast>0?1.55:1)*(q.slow>0?.32:1)*(clock-q.hit<.21?.2:1)
q.x+=(q.fx*speed+q.vx)*dt;q.y+=(q.fy*speed+q.vy)*dt;q.vx*=Math.exp(-4*dt);q.vy*=Math.exp(-4*dt)
if(q.dash>0)fx(q,tint[q.l],2)
if(q.l<5&&clock>=q.safeUntil)for(let j=coins.length-1;j>=0;j--)if(dist(q,coins[j])<.94){coins.splice(j,1);collect(q);q.safeUntil=clock+.18;break}
}
for(let j=0;j<players.length;j++)for(let b of players.slice(j+1)){
let a=players[j];if(a.ko||b.ko)continue;let h=dist(a,b)||.001,d=(a.size+b.size)*.87-h;if(d<0)continue
let x=(b.x-a.x)/h,y=(b.y-a.y)/h
a.x-=x*d/2;a.y-=y*d/2;b.x+=x*d/2;b.y+=y*d/2
let attackA=a.dash>0&&!a.targets.has(b),attackB=b.dash>0&&!b.targets.has(a)
if(attackA)ram(a,b)
if(attackB)ram(b,a)
}
if(coins.length<15&&roll()<dt*3.6)coins.push(spawn())
coins=coins.filter(c=>hypot(c.x,c.y)<R)
for(let q of players)if(q.ko||hypot(q.x,q.y)>R+.16){
q.dead=--q.lives===0;fx(q,'#ff4074',28)
let by=clock-q.hit<2?q.by:null;if(by)by.kills++
let instant=q.ko,red=q.l===5||instant,reason=instant?(q.l===5?'100× 被冲撞爆仓':'遭到 100× 冲撞'):by?'被 '+names[by.i]+' 撞出天台':'掉出天台'
if(red)detonate(q)
if(q===p){q.reason=reason;alertMe(reason+' · −1 命',2)}
else if(by===p)alertMe((instant?'100× 秒杀！':'清算成功！')+names[q.i])
if(!q.dead){
let a=roll()*T
Object.assign(q,{x:cos(a)*R*.26,y:sin(a)*R*.26,ko:false,lock:0,slow:0,fast:0,rage:0,safeUntil:clock+.8,vx:0,vy:0,dash:0,guard:q===p?2.6:1.6,hit:-10,by:null,l:0,cd:.35,burst:0,size:1})
if(q===p)beep(110,.4,620)
}
feed=(red?'100× 爆仓！ ':'')+(by?(by===p?'你':names[by.i])+' 清算了 ':'')+names[q.i]+(by?'':' 爆仓了')+(q.dead?' · 淘汰':' · 剩 '+q.lives+' 命');$('feed').textContent=feed
}
players=players.filter(q=>!q.dead)
if(p.dead||players.length<=1||clock>=121){rank=p.dead?max(2,players.length+1):1+players.filter(u=>u.kills>p.kills).length;finish()}
}
function hud(){
$('stats').textContent='♥ '+p.lives+'　存活 '+players.length+'/'+names.length+'　清算 '+p.kills+'　'+Math.floor(max(0,clock))+'s'
$('tip').textContent=clock<0?'准备 '+Math.ceil(-clock)+' · 吃金币升档，按 Q 或点平仓降回 1×':quake?notice:clock<alertEnd?alertText:clock<until?notice:p.guard>0?'护盾生效 · 免疫冲撞':clock>9?'天台正在缩小':''
$('lev').innerHTML='平仓<br><small>Q → 1×</small>'
$('lev').style.opacity=p.l?1:.62
$('meter').style.color=tint[p.l]
$('meter').innerHTML='<div>'+mult.map((v,i)=>'<b style="color:'+tint[i]+';'+(p.l===i?'background:'+tint[i]+';color:#110f29':'')+'">'+v+'×</b>').join('')+'</div><span>'+effects[p.l]+'</span>'
$('dash').innerHTML=p.lock>0?'冰封<br>'+p.lock.toFixed(1):p.cd>0?p.cd.toFixed(1):'冲撞<br><small>空格</small>'
$('skill').innerHTML=p.sc>0?'<small>'+skills[idx]+'</small><br>'+p.sc.toFixed(1):'<small>'+skills[idx]+'</small><br>E'
$('feed').textContent=feed
}
function regalia(c,id,t,r){
 c.save();c.scale(r,r)
 c.lineWidth=.09
 c.strokeStyle=id===1?'#e43147':'#ffb122'
 c.beginPath();c.arc(0,0,1.05,0,T);c.stroke()
 c.strokeStyle='#fff4a1'
 for(let j=0;j<3;j++){
  const a=t*2+j*T/3
  c.beginPath();c.arc(0,0,1.05,a,a+.75);c.stroke()
 }
 if(id===1){
  c.lineWidth=.05;c.strokeStyle='#ffd351';c.fillStyle='#a30e36'
  for(const side of [-1,1]){
   c.save();c.scale(side,1)
   c.translate(.94,0);c.rotate(.12*sin(t*5))
   c.beginPath();c.moveTo(0,-.28);c.lineTo(.73,-.65);c.lineTo(.49,-.12)
   c.lineTo(.66,-.16);c.lineTo(.32,.3);c.lineTo(.48,.3);c.lineTo(.04,.62)
   c.closePath();c.fill();c.stroke();c.restore()
  }
  c.fillStyle='#ffcc32';c.strokeStyle='#6b2914'
  c.beginPath();c.moveTo(-.41,-.8);c.lineTo(-.57,-1.35);c.lineTo(-.22,-1.12)
  c.lineTo(0,-1.52);c.lineTo(.22,-1.12);c.lineTo(.57,-1.35);c.lineTo(.41,-.8)
  c.closePath();c.fill();c.stroke();oval(c,0,-1.04,.09,.14,'#ee173f')
 }
 c.restore()
}
function draw(dt,time){
ctx.drawImage(stage,0,0,W,H);ctx.fillStyle='#0b082d80';ctx.fillRect(0,0,W,H)
let k=min(W*.456,H*(mobile?.35:.37))/max(R,7),x=W/2,y=H*(mobile?.47:.49),c=ctx
shake*=.84;c.save();c.translate(x+(random()-.5)*shake,y+(random()-.5)*shake);c.scale(k,k*.86)
for(let [b,col] of [[.92,'#0c0525'],[.68,'#8134ff'],[.57,'#271350'],[.14,'#522399'],[0,'#ff4989'],[-.06,'#232052']])oval(c,0,b,R,R,col)
c.save();c.beginPath();c.arc(0,0,R-.09,0,T);c.clip()
for(let j=-12;j<=12;j+=2){stroke(c,j,-12,j,12,'#504487',.04);stroke(c,-12,j,12,j,'#504487',.04)}
c.strokeStyle='#7261bc';c.lineWidth=.08;c.beginPath();c.arc(0,0,R*.55,0,T);c.stroke()
c.textAlign='center';c.font='italic 1000 2.6px Arial';c.fillStyle='#ffffff14';c.fillText('MM',0,.9)
for(let a=0;a<T;a+=T/64){c.save();c.rotate(a);c.fillStyle=sin(a*10)>0?'#42ebd1':'#ff5089';c.fillRect(-.13,R-.72,.26,.69);c.restore()}
if(quake){oval(c,quake.x,quake.y,4,4,'#ff234982');oval(c,quake.x,quake.y,4-1.9*(quake.end-clock),4-1.9*(quake.end-clock),'#ff2a56cc')}
c.restore()
for(let u of coins){let w=.16+.13*Math.abs(cos(time*3+u.y));oval(c,u.x,u.y,w,.35,'#ff9822');oval(c,u.x,u.y-.07,w*.86,.3,'#ffeb5a')}
for(let q of players)if(clock-q.sonic<.6){
c.strokeStyle='#79ffdf';c.lineWidth=.09
for(let j of [0,1,2]){c.beginPath();c.arc(q.x,q.y,(clock-q.sonic)*7+j*.48,0,T);c.stroke()}}
for(let u of explosions){
 u.t+=dt;c.lineWidth=.14;c.strokeStyle='#ffbd41';c.globalAlpha=max(0,1-u.t/.55)
 c.beginPath();c.arc(u.x,u.y,.4+u.t*11,0,T);c.stroke();c.globalAlpha=1
}
explosions=explosions.filter(u=>u.t<.55)
for(let q of players)if(clock-q.ring<.32){
 c.strokeStyle=q.ringColor;c.lineWidth=.12;c.beginPath();c.arc(q.x,q.y,q.range*(clock-q.ring)/.32,0,T);c.stroke()
}
const order=[...players].sort((a,b)=>a===p?1:b===p?-1:a.y-b.y)
for(let q of order){
let me=q===p,r=q.size
c.save();c.translate(q.x,q.y)
oval(c,0,0,r,.61*r,me?'#49fff2':'#09031e99')
if(me){c.save();c.rotate(Math.atan2(q.fy,q.fx));c.fillStyle='#71ffff';c.beginPath();c.moveTo(r+.72,0);c.lineTo(r+.08,.35);c.lineTo(r+.08,-.35);c.fill();c.restore()}
c.scale(r,r/.86);c.translate(0,-.47-.07*sin(time*9+q.i)-(q.burst>0?.65:0))
if(clock-q.cast<.45){
 c.strokeStyle='#'+col[q.i];c.lineWidth=.07;c.globalAlpha=1-(clock-q.cast)/.45
 c.beginPath();c.arc(0,0,1.2+(clock-q.cast)*2.6,0,T);c.stroke();c.globalAlpha=1
}
if(q.guard>0||q.slow>0||q.rage>0)oval(c,0,0,1.23,1.23,q.rage>0?'#ff352ba6':'#50e9ff97')
c.rotate(q.fx*.09);let im=heads[q.i]
let radius=(me?1.16:1.025)*max(1,min(1.22,17/k))
if(q.l){
 c.save();c.scale(radius,radius);c.strokeStyle=tint[q.l];c.fillStyle=tint[q.l];c.lineWidth=.078
 c.beginPath();c.arc(0,0,1.18,0,T);c.stroke()
 if(q.l===2||q.l===4){
  for(let j=0;j<(q.l===4?5:3);j++){
   c.rotate(T/(q.l===4?5:3));let u=.08*sin(42*time+j)
   c.beginPath();c.moveTo(-.48,-1.05);c.lineTo(.03,-1.39-u);c.lineTo(-.08,-1.15);c.lineTo(.57,-1.26+u);c.stroke()
  }
 }else if(q.l>=3){
  for(let j=0;j<13;j++){
   c.rotate(T/13);c.beginPath();c.moveTo(-.27,-1.08);c.quadraticCurveTo(.05,-1.25,.15,-1.45-.14*sin(time*16+j));c.lineTo(.25,-1.08);c.fill()
  }
 }
 c.restore()
}
oval(c,0,0,radius+.105,radius+.105,me?'#65fffa':'#100828')
oval(c,0,0,radius,radius,'#'+col[q.i])
c.save();c.beginPath();c.arc(0,0,radius,0,T);c.clip()
if(im.naturalWidth)c.drawImage(im,-radius*1.16,-radius*1.18,radius*2.32,radius*2.32)
c.restore()
if(me&&(club.role()===1||club.role()===3))regalia(c,club.role(),time,radius)
c.restore()
}
c.restore()
for(let q of order){
let me=q===p,xx=x+q.x*k,yy=y+q.y*k*.86-(me?(club.role()===1?2.68:2.03):1.82)*max(k,min(1.22*k,17))*q.size
if(!me&&order.some(u=>u!==q&&Math.abs(xx-x-u.x*k)<k*1.88&&Math.abs(yy-y-u.y*k*.86+.47*k)<k*1.45*u.size))continue
c.textAlign='center';c.font='900 '+max(10,min(16,k*.48))+'px Arial';c.lineWidth=4;c.strokeStyle='#10092d';c.fillStyle=me?'#63ffff':q.l?tint[q.l]:'#fff'
let txt=me?'▼ 你 · '+names[p.i]+' '+mult[p.l]+'×':names[q.i]+(q.l?' '+mult[q.l]+'×':'');c.strokeText(txt,xx,yy);c.fillText(txt,xx,yy)}
for(let u of particles){u.t-=dt;u.x+=u.v*dt;u.y+=u.w*dt;if(u.gold){let ax=x+k*u.x,ay=y+k*.86*u.y;oval(c,ax,ay,6,7,'#e57b08');oval(c,ax,ay-1,4,5,'#ffeb44');continue}ctx.fillStyle=u.color;ctx.fillRect(x+k*u.x,y+k*.86*u.y,u.t*12,u.t*12)}
particles=particles.filter(u=>u.t>0)
if(explosions.length){let age=explosions.at(-1).t;c.strokeStyle='rgba(255,45,27,'+max(0,.76-age*1.6)+')';c.lineWidth=26;c.strokeRect(0,0,W,H)}
}
function show(title,msg,action,fn,back=true){
$('modal').hidden=false;$('title').textContent=title;$('msg').innerHTML=msg;$('ok').textContent=action;$('ok').onclick=fn;$('back').hidden=!back
}
function finish(){
if(simulation){mode="end";return}
if(explosions.length){mode='flash';finishDelay=.48;return}
results()
}
function results(){
 mode='end'
 beep(rank===1?400:260,.48,rank===1?1320:53)
 queueMicrotask(()=>club.results(rank,historyLog,frames))
}
function act(k){if(mode!='play'||clock<0)return
 if(k==' '){let [a,b]=input();if(p.dash<=0)aim(p,a,b);dash(p)}
 if(k=='q')closePosition()
 if(k=='e')special(p)
}
if(simulation)module.exports={replay}
else{
$('back').onclick=()=>{mode='home';$('home').hidden=false;$('modal').hidden=$('game').hidden=true;select(idx)}
$('help').onclick=()=>show('乱斗指南','每人 3 条命，撞出天台扣 1 命。<br>活到最后获胜，超时按清算数排名。<br>左侧摇杆或 WASD 移动，空格冲撞。<br>静止冲撞自动瞄准最近的对手。<br>每枚金币升一档，越高越容易被撞飞。<br>5× 加力，10× 提速，20× 和 50× 范围击退。<br>100× 体型翻倍，冲撞双方中挨撞者掉 1 命。<br>护盾可挡，普通接触不触发。<br>按 Q 或点平仓回到 1×，暂缓拾币 1.2 秒。<br><br>'+names[idx]+' · '+skills[idx]+'（E · '+cooldown[idx]+' 秒冷却）<br>'+desc[idx],'知道了',()=>{$('modal').hidden=true},false)
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'♫ 音效关':'♫ 音效开';beep(550)}
$('play').onclick=()=>club.play()
function pause(){if(mode!='play')return;mode='pause';resetKeys();show('已暂停',skills[idx]+' · '+cooldown[idx]+' 秒冷却<br>'+desc[idx]+'<br>WASD 移动　空格冲撞　Q 平仓　E 技能','继续乱斗',()=>{mode='play';$('modal').hidden=true})}
$('pause').onclick=pause
function queueAction(k){if(mode==='play'&&clock>=0)pendingKeys|=({' ':1,e:2,q:4}[k]||0)}
for(let [id,k] of [['lev','q'],['skill','e'],['dash',' ']])$(id).onpointerdown=e=>{e.preventDefault();queueAction(k)}
onkeydown=e=>{let k=e.key.toLowerCase();if(mode=='play'){e.preventDefault();keys[k]=1;if(!e.repeat){if(k=='escape')pause();else queueAction(k)}}}
onkeyup=e=>delete keys[e.key.toLowerCase()]
onblur=pause;document.onvisibilitychange=()=>{if(document.hidden)pause()}
let stick=$('stick')
function move(e){let b=stick.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2,d=max(b.width*.28,hypot(x,y));joy=[x/d,y/d];$('nub').style.transform='translate('+joy[0]*31+'px,'+joy[1]*31+'px)'}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))move(e)}
stick.onlostpointercapture=resetKeys
let last=0,tick=0
function loop(t){let dt=min(.08,(t-last)/1000);last=t
if(mode=='home')lobby(t/1000)
else if(mode==='flash'){draw(dt,t/1000);if((finishDelay-=dt)<=0)results()}
else if(mode=='play'){elapsed+=dt;while(elapsed>=.01&&mode==='play'){elapsed-=.01;advance()}draw(dt,t/1000);if(t>tick){hud();tick=t+70}}
requestAnimationFrame(loop)}
requestAnimationFrame(loop)

}
