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
 const role=()=>account?League.role(account.stars,account.position):0
 const rank=(n,short=false)=>'<b class="rank t'+League.tier(n)+'">'+(short?League.tiers[League.tier(n)].split('／')[0]:League.title(n))+'</b>'
 const tag=a=>a?.honor?'<small class="honor">'+escape(a.honor)+'</small>':''
 function avatar(a){
  const id=League.role(a.stars,a.position)
  return '<span class="portrait r'+id+'"><b>'+escape(Array.from(a.name.replace(/^@/,''))[0])+'</b></span>'
 }
 let timer
 function flash(id,msg,duration){
  const el=$(id)
  if(id==='news')(panel.open?panel:document.body).append(el)
  clearTimeout(el.timeout)
  el.textContent=msg;el.hidden=false
  el.timeout=setTimeout(()=>el.hidden=true,duration)
 }
 panel.addEventListener('close',()=>document.body.append($('news')))
 function live(){
  if(!window.EventSource)return
  const stream=new EventSource('/api/events')
  const refresh=async()=>{
   timer=null
   if(busy){timer=setTimeout(refresh,500);return}
   const old=account
   try{
    if(old){
     const {profile}=await api('me')
     if(account===old&&profile?.name===old.name&&!busy){
      account=profile;paint()
      if(panel.open&&$('logout'))identity()
     }
    }
    if(panel.open&&$('scoresList'))await populate($('scoresList'))
   }catch{}
  }
  stream.onopen=()=>{if(!timer)timer=setTimeout(refresh,300)}
  stream.onmessage=e=>{
   const {announcement}=JSON.parse(e.data)
   if(announcement)flash('news','♛ 全服登顶 · '+announcement+' 成为交易所创始人！',5000)
   if(!timer)timer=setTimeout(refresh,350)
  }
 }
 function paint(i=idx){
  const u=current(),owned=u.owned.includes(i),price=League.prices[i]
  heads.forEach((h,j)=>{
   const b=h.parentElement,locked=!u.owned.includes(j)
   b.classList.toggle('locked',locked)
   b.dataset.cost='◉ '+League.prices[j]
   b.setAttribute('aria-label',names[j]+(locked?' 未解锁 '+League.prices[j]+' 金币':' 已拥有'))
  })
  $('identity').innerHTML=account?(role()?avatar(account):'')+escape(account.name):'游客 · 登录'
  $('gold').textContent='◉ '+u.coins
  $('ladder').innerHTML=account?rank(u.stars,true)+' · 榜':'段位榜'
  $('count').textContent='已解锁 '+u.owned.length+' / 14'
  $('record').innerHTML=account?rank(u.stars,true)+' · '+(u.honor?tag(u):u.wins+' 胜'):'本机夺冠 '+u.wins+' 次'
  $('play').disabled=busy||!ready
  $('play').textContent=!ready?'加载中…':busy?'请稍候…':!owned?'解锁 · '+price+' 金币':account?'开始排位 ▶':'开始试玩 ▶'
  $('matchinfo').innerHTML=!owned?'还差 '+Math.max(0,price-u.coins)+' 金币 · 夺冠 +100':account?rank(u.stars)+' · 人机排位 · 夺冠 +100':'游客人机赛 · 冠军 +100 · 登录冲榜'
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
   open('我的账号',avatar(account)+' <strong>'+escape(account.name)+'</strong> '+tag(account)+'<p>'+rank(account.stars)+' · '+account.games+' 场 · '+account.wins+' 冠<br>全服排名 '+(account.position?'#'+account.position:'尚未上榜')+' · '+account.coins+' 金币</p><div class="bar"><button id="logout">退出登录</button></div>')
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
  const steps=League.tiers.map((s,i)=>'<span class="'+(account&&League.tier(u.stars)===i?'now':'')+'"><b class="rank t'+i+'">'+('ⅠⅡⅢⅣⅤⅥⅦ'[i])+' '+s+'</b> · '+9*i+' 星</span>').join('')
  open('币圈段位',(account?rank(u.stars)+' '+tag(u):'登录后参加排位')+
   '<div class="tiers">'+steps+'</div><p>每 3 星升一小段，Ⅲ → Ⅱ → Ⅰ。每 9 星升一大段。链上皇与合约战神同级，达到 54 星后继续累星。</p>'+
   '<b class="money">全服限定 · 仅限最高段，随名次转移</b><p>♛ 第 1 名 · 交易所创始人<br>唯一皇冠、赤金双翼皮肤、全服登顶公告<br>第 2–10 名 · 交易所联合创始人 · 专属入场动画<br>第 11–100 名 · 加密资本大佬 · 动态金色头像框</p>'+
   '<small>每局 1 人对战 13 个机器人。冠军 +3 星，第 2–3 名 +2 星，第 4–6 名 +1 星，第 7–10 名保星，其余 −1 星。退出未结算的排位，下次开局按末名计。</small><div class="bar"><button id="scores">全服排行</button><button class="hot" id="enter">'+(account?'返回大厅':'登录')+'</button></div>')
  $('scores').onclick=board;$('enter').onclick=()=>account?panel.close():identity()
 }
 async function board(){
  open('全服排行','<div class="bar"><button id="rules">段位规则</button><button id="entry">'+(account?'我的账号':'登录冲榜')+'</button></div><small>按星数、冠军次数排序 · 前 100 名 · 54 星起授予限定身份</small><div id="scoresList">正在读取…</div>')
  $('rules').onclick=rules;$('entry').onclick=identity
  await populate($('scoresList'))
 }
 async function populate(list){
  if(!online){list.textContent='本机试玩未连接全服榜';return}
  try{
   let r=await api('board')
   list.innerHTML='<p>'+(account?'我的排名 '+(r.position?'#'+r.position:'待完成首局'):'登录后可上榜')+'</p>'+ (r.rows.map((a,j)=>'<div class="line"><b>'+(j+1)+'</b>'+avatar({...a,position:j+1})+'<span>'+escape(a.name)+' '+tag(a)+'<br>'+rank(a.stars)+'</span><b>'+a.stars+' 星 · '+a.wins+' 冠</b></div>').join('')||'还没有战绩，来争首位！')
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
   if(role()===2)flash('arrival','交易所联合创始人 · '+account.name+' 入场',1850)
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
  show(place===1?'成功登月！':'第 '+place+' 名',names[idx]+' · '+Math.floor(clock)+' 秒 · 清算 '+p.kills+' 人 · 最高 '+mult[peak]+'×<br>'+(p.dead?escape(p.reason||'')+'<br>':'')+'<strong class="money">英雄金币 +'+(place===1?100:0)+'　余额 '+u.coins+'</strong><br>'+(account?rank(u.stars)+'　'+delta(u.stars-previous)+' 星<br>全服第 '+u.position+' 名 '+tag(u):'本机试玩 · 登录后参加排位'),'再来一局',play)
 }
 $('identity').onclick=identity;$('gold').onclick=wallet;$('ladder').onclick=board
 $('sound').addEventListener('click',()=>$('sound').classList.toggle('off',muted))
 async function init(){
  paint()
  if(location.protocol!=='file:'){
   try{let r=await api('me');online=true;account=r.profile;xEnabled=r.x}catch{}
  }
  ready=true;paint();if(online)live()
  if(location.search.includes('login=failed')){identity();status('X 登录未完成，请重试');history.replaceState(null,'',location.pathname)}
 }
 return {role,paint,play,results,init}
})()
club.init()
