'use strict'
const club=(()=>{
 const key='mayhem-guest-06',panel=$('panel'),page=$('page')
 let online=false,ready=false,xEnabled=false,account=null,guest=League.starter(),ticket=null,busy=false
 try{const old=JSON.parse(localStorage.getItem(key));if(old&&Array.isArray(old.owned))guest=old}catch{}
 const current=()=>account||guest
 const saveGuest=u=>{guest=u;try{localStorage.setItem(key,JSON.stringify(u))}catch{alertMe('浏览器未允许保存')}}
 const status=msg=>$('status').textContent=msg
 const escape=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const delta=n=>(n>0?'+':'')+n
 function paint(i=idx){
  const u=current(),owned=u.owned.includes(i),price=League.prices[i]
  heads.forEach((h,j)=>{
   const b=h.parentElement,locked=!u.owned.includes(j)
   b.classList.toggle('locked',locked)
   b.dataset.cost='◉ '+League.prices[j]
   b.setAttribute('aria-label',names[j]+(locked?' 未解锁 '+League.prices[j]+' 金币':' 已拥有'))
  })
  $('identity').textContent=account?account.name:'游客 · 登录'
  $('gold').textContent='◉ '+u.coins
  $('ladder').textContent=account?League.title(u.stars).split(' ')[0]+' · 榜':'段位榜'
  $('count').textContent='已解锁 '+u.owned.length+' / 14'
  $('record').textContent=account?League.title(u.stars)+' · '+u.wins+' 胜':'本机夺冠 '+u.wins+' 次'
  $('play').disabled=busy||!ready
  $('play').textContent=!ready?'加载中…':busy?'请稍候…':!owned?'解锁 · '+price+' 金币':account?'开始排位 ▶':'开始试玩 ▶'
  $('matchinfo').textContent=!owned?'还差 '+Math.max(0,price-u.coins)+' 金币 · 夺冠 +100':account?League.title(u.stars)+' · 人机排位 · 冠军 +100':'游客人机赛 · 冠军 +100 · 登录冲榜'
 }
 async function api(route,body){
  const r=await fetch('/api/'+route,{cache:'no-store',signal:AbortSignal.timeout(15000),...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
  if(!r.headers.get('content-type')?.includes('application/json'))throw Error('账号服未连接')
  const out=await r.json()
  if(!r.ok)throw Error(out.error||'连接失败')
  return out
 }
 function open(title,html){
  if(busy)return
  page.innerHTML='<h2>'+title+'</h2>'+html
  status('');if(!panel.open)panel.showModal();panel.scrollTop=0
 }
 $('dismiss').onclick=()=>{if(!busy)panel.close()}
 panel.oncancel=e=>{if(busy)e.preventDefault()}
 async function task(fn){
  if(busy)return
  busy=true;paint()
  try{await fn()}catch(e){
   if(panel.open)status(e.message)
   else show('连接失败',escape(e.message),'返回大厅',$('back').onclick,false)
  }finally{busy=false;paint()}
 }
 function identity(){
  if(account){
   open('我的账号','<strong>'+escape(account.name)+'</strong><p>'+League.title(account.stars)+' · '+account.games+' 场 · '+account.wins+' 冠<br>全服排名 '+(account.position?'#'+account.position:'尚未上榜')+' · '+account.coins+' 金币</p><div class="bar"><button id="logout">退出登录</button></div>')
   $('logout').onclick=()=>task(async()=>{await api('logout',{});account=null;panel.close();select(12)})
   return
  }
  if(!online){open('本机试玩','<p>当前页面未连接账号服务器。可以在本机赢金币、解锁英雄。登录、排位和全服榜需要打开服务器版。</p>');return}
  open('登录冲榜',(xEnabled?'<div class="bar"><button id="xlogin">𝕏　使用 X 登录</button></div>':'<p>X 登录尚未配置，可使用游戏账号。</p>')+
    '<form id="signin"><input name="user" autocomplete="username" placeholder="游戏昵称（2–16 字）" required minlength="2" maxlength="16"><input name="pass" type="password" autocomplete="current-password" placeholder="密码（至少 8 位）" required minlength="8" maxlength="128"><div class="bar"><button class="hot" value="login">登录</button><button value="signup">注册新账号</button></div></form><small>昵称会显示在排行榜。游客、游戏账号和 X 账号的进度独立，金币不互转。注册请使用独立密码，暂不支持找回。</small>')
  if(xEnabled)$('xlogin').onclick=()=>location.assign('/auth/x')
  $('signin').onsubmit=e=>{
   e.preventDefault();let form=e.target
   task(async()=>{
    status('正在登录…')
    account=(await api(e.submitter?.value||'login',{name:form.user.value.trim(),password:form.pass.value})).profile
    form.reset();panel.close();select(12)
   })
  }
 }
 function rules(){
  let u=current()
  open('链上段位','<strong>'+(account?League.title(u.stars)+' · '+u.stars+' 星':'登录后参加排位')+'</strong><p>每局 1 名玩家对战 13 个机器人，全服榜只统计玩家账号。冠军 +3 星，第 2–3 名 +2 星，第 4–6 名 +1 星，第 7–10 名保星，其余 −1 星。退出未结算的排位，下次开局按末名计。</p><div class="tiers">'+League.tiers.map((s,i)=>'<span class="'+(account&&Math.min(7,Math.floor(u.stars/9))===i?'now':'')+'">'+s+' · '+9*i+' 星</span>').join('')+'</div><p>每 3 星升一小段，从 Ⅲ 到 Ⅰ。每 9 星升一大段，登月后继续累星。</p><div class="bar"><button id="scores">全服排行</button><button class="hot" id="enter">'+(account?'返回大厅':'登录')+'</button></div>')
  $('scores').onclick=board;$('enter').onclick=()=>account?panel.close():identity()
 }
 async function board(){
  open('全服排行','<div class="bar"><button id="rules">段位规则</button><button id="entry">'+(account?'我的账号':'登录冲榜')+'</button></div><small>按星数、冠军次数排序 · 前 50 名</small><div id="scoresList">正在读取…</div>')
  $('rules').onclick=rules;$('entry').onclick=identity
  const list=$('scoresList')
  if(!online){list.textContent='本机试玩未连接全服榜';return}
  try{
   let r=await api('board')
   list.innerHTML='<p>'+(account?'我的排名 '+(r.position?'#'+r.position:'待完成首局'):'登录后可上榜')+'</p>'+ (r.rows.map((a,j)=>'<div class="line"><b>'+(j+1)+'</b><span>'+escape(a.name)+'<br><em>'+League.title(a.stars)+'</em></span><b>'+a.stars+' 星 · '+a.wins+' 冠</b></div>').join('')||'还没有战绩，来争首位！')
  }catch{list.textContent='暂时无法获取排名'}
 }
 function wallet(){
  open('我的金币','<h2 class="money">◉ '+current().coins+'</h2><p>每次夺冠获得 100 枚英雄金币。选择带标价的头像，可查看技能并永久解锁。场内拾取的金币只提升杠杆。</p><small>'+(account?'当前账号跨设备保存。':'游客进度仅保存在本机，不会带入账号。')+' 金币仅供游戏内使用。</small>')
 }
 function purchase(i){
  const price=League.prices[i],u=current(),diff=price-u.coins
  open('解锁 '+names[i],'<strong>'+skills[i]+'</strong><p>'+desc[i]+'</p><p class="money">售价 '+price+' · 余额 '+u.coins+'</p><p>'+(diff>0?'还需夺冠 '+Math.ceil(diff/100)+' 次。':(account?'为当前账号':'为本机游客')+'永久解锁，购买后剩余 '+(u.coins-price)+' 金币。')+'</p><div class="bar"><button id="confirmBuy" class="hot">'+(diff>0?'选哈基米去赚金币':'确认解锁')+'</button></div>')
  $('confirmBuy').onclick=()=>task(async()=>{
   if(diff>0){panel.close();select(12);return}
   if(account)account=(await api('buy',{hero:i})).profile
   else saveGuest(League.buy(guest,i))
   panel.close();select(i)
  })
 }
 function play(){
  if(busy||!ready)return
  const i=idx
  if(!current().owned.includes(i))return purchase(i)
  task(async()=>{
   ticket=account?await api('start',{hero:i}):null
   if(ticket)account=ticket.profile
   select(i);start(ticket?.seed||0)
  })
 }
 async function results(place,log,ticks){
  const old=current(),previous=old.stars
  if(ticket){
   show('结算中','服务器正在核对本局…','请稍候',()=>{},false)
   try{
    let r=await api('finish',{match:ticket.match,log,ticks})
    place=r.place;account=r.profile
   }catch(e){
    show('结算未完成',escape(e.message)+'<br>未确认奖励，请重试。','重试结算',()=>results(place,log,ticks));return
   }
  }else saveGuest({...League.settle(old,place),stars:0})
  let u=current()
  paint()
  show(place===1?'成功登月！':'第 '+place+' 名',names[idx]+' · '+Math.floor(clock)+' 秒 · 清算 '+p.kills+' 人 · 最高 '+mult[peak]+'×<br>'+(p.dead?escape(p.reason||'')+'<br>':'')+'<strong class="money">英雄金币 +'+(place===1?100:0)+'　余额 '+u.coins+'</strong><br>'+(account?League.title(u.stars)+'　'+delta(u.stars-previous)+' 星<br>全服第 '+u.position+' 名':'本机试玩 · 登录后参加排位'),'再来一局',play)
 }
 $('identity').onclick=identity;$('gold').onclick=wallet;$('ladder').onclick=board
 $('sound').addEventListener('click',()=>$('sound').classList.toggle('off',muted))
 async function init(){
  paint()
  if(location.protocol!=='file:'){
   try{let r=await api('me');online=true;account=r.profile;xEnabled=r.x}catch{}
  }
  ready=true;paint()
  if(location.search.includes('login=failed')){identity();status('X 登录未完成，请重试');history.replaceState(null,'',location.pathname)}
 }
 return {paint,play,results,init}
})()
club.init()
