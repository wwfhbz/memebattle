'use strict'
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {randomBytes,randomInt,createHash,scrypt,timingSafeEqual}=require('node:crypto')
const derive=require('node:util').promisify(scrypt)
const {DatabaseSync}=require('node:sqlite')
const rules=require('./docs/league.js'),{replay}=require('./docs/game.js')
const token=()=>randomBytes(32).toString('base64url')
const digest=x=>createHash('sha256').update(x).digest('base64url')
const fail=(msg,status=400)=>{throw Object.assign(Error(msg),{status})}
function app(env=process.env,exchange=fetch){
 const origin=new URL(env.PUBLIC_ORIGIN||'http://localhost:'+(env.PORT||3000)).origin
 const {X_CLIENT_ID:id,X_CLIENT_SECRET:secret}=env,enabled=!!(id&&secret)
 const redirect=origin+'/auth/x/callback'
 const db=new DatabaseSync(env.DB_FILE||'battle.sqlite')
 db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS users(uid TEXT PRIMARY KEY,name TEXT NOT NULL,salt TEXT,pw BLOB,coins INTEGER DEFAULT 0,stars INTEGER DEFAULT 0,wins INTEGER DEFAULT 0,games INTEGER DEFAULT 0,owned TEXT DEFAULT '[12,0,2]');
 CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,uid TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS matches(uid TEXT PRIMARY KEY,id TEXT,hero INTEGER,seed INTEGER,started INTEGER,result TEXT);
 CREATE INDEX IF NOT EXISTS ladder ON users(stars DESC,wins DESC,uid);`)
 const sql=q=>db.prepare(q)
 const user=uid=>{
  const a=sql('SELECT name,coins,stars,wins,games,owned FROM users WHERE uid=?').get(uid)
  if(!a)return null
  a.owned=JSON.parse(a.owned)
  a.position=a.games?sql('SELECT count(*)+1 AS n FROM users WHERE games>0 AND (stars>? OR (stars=? AND wins>?) OR (stars=? AND wins=? AND uid<?))').get(a.stars,a.stars,a.wins,a.stars,a.wins,uid).n:null
  a.honor=rules.honors[rules.role(a.stars,a.position)]
  return a
 }
 const save=(uid,u)=>sql('UPDATE users SET coins=?,stars=?,wins=?,games=?,owned=? WHERE uid=?').run(u.coins,u.stars,u.wins,u.games,JSON.stringify(u.owned),uid)
 const streams=new Set()
 const founder=()=>sql('SELECT uid,name FROM users WHERE games>0 AND stars>=? ORDER BY stars DESC,wins DESC,uid LIMIT 1').get(rules.top)
 function changed(before){
  const after=founder()
  const announcement=after&&after.uid!==before?.uid?after.name:null
  const event='data: '+JSON.stringify({announcement})+'\n\n'
  for(const stream of streams)stream.write(event)
 }
 const heartbeat=setInterval(()=>{for(const stream of streams)stream.write(': live\n\n')},20000)
 heartbeat.unref()
 const states=new Map(),limits=new Map()
 function limit(key,count){
  const now=Date.now(),r=limits.get(key)
  if(!r||r.exp<=now)limits.set(key,{n:1,exp:now+60000})
  else if(++r.n>count)fail('操作频繁，请稍后再试',429)
 }
 const cleanup=setInterval(()=>{
  for(const cache of [states,limits])for(const [k,v] of cache)if(v.exp<Date.now())cache.delete(k)
  sql('DELETE FROM sessions WHERE expires<?').run(Date.now())
 },60000);cleanup.unref()
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff')
  const json=obj=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(obj))}
  const go=url=>{res.writeHead(302,{Location:url});res.end()}
  const cookie=(name,val,age)=>res.setHeader('Set-Cookie',name+'='+val+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(origin.startsWith('https:')?'; Secure':''))
  const cookies=Object.fromEntries((req.headers.cookie||'').split(/; */).map(v=>v.split('=')))
  const session=digest(cookies.mm||'')
  function login(uid){
   const raw=token()
   sql('DELETE FROM sessions WHERE hash=?').run(session)
   sql('INSERT INTO sessions VALUES(?,?,?)').run(digest(raw),uid,Date.now()+2592000000)
   cookie('mm',raw,2592000)
  }
  try{
   const url=new URL(req.url,origin),route=url.pathname
   const ip=req.socket.remoteAddress
   if(req.method==='GET'){
    if(route==='/'||/^\/(index\.html|game\.js|league\.js|club\.js|club\.css|[fh]([0-9]|1[0-3])\.png)$/.test(route)){
     const file=route==='/'?'index.html':route.slice(1)
     res.setHeader('Content-Type',({html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',png:'image/png'})[file.split('.').pop()])
     if(file.endsWith('.png'))res.setHeader('Cache-Control','public,max-age=3600')
     return res.end(fs.readFileSync(path.join(__dirname,'docs',file)))
    }
    if(route==='/auth/x'&&enabled){
     limit(ip+'oauth',60)
     const state=token(),verifier=token(),key=token()
     states.set(state,{key,verifier,exp:Date.now()+600000})
     cookie('mmstate',key,600)
     return go('https://x.com/i/oauth2/authorize?'+new URLSearchParams({response_type:'code',client_id:id,redirect_uri:redirect,scope:'tweet.read users.read',state,code_challenge:digest(verifier),code_challenge_method:'S256'}))
    }
    if(route==='/auth/x/callback'&&enabled){
     const state=url.searchParams.get('state'),code=url.searchParams.get('code'),entry=states.get(state)
     if(!entry||entry.key!==cookies.mmstate||entry.exp<Date.now()||!code)return go('/?login=failed')
     states.delete(state)
     try{
      const t=await exchange('https://api.x.com/2/oauth2/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(id+':'+secret).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:redirect,code_verifier:entry.verifier}),signal:AbortSignal.timeout(10000)})
      if(!t.ok)return go('/?login=failed')
      const access=(await t.json()).access_token
      if(!access)return go('/?login=failed')
      const me=await exchange('https://api.x.com/2/users/me',{headers:{Authorization:'Bearer '+access},signal:AbortSignal.timeout(10000)})
      const a=(await me.json()).data
      if(!me.ok||!a||!/^\d+$/.test(a.id)||!/^\w{1,30}$/.test(a.username))return go('/?login=failed')
      const uid='x:'+a.id
      sql('INSERT INTO users(uid,name) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET name=excluded.name').run(uid,'@'+a.username)
      login(uid);return go('/')
     }catch{return go('/?login=failed')}
    }
   }
   const uid=sql('SELECT uid FROM sessions WHERE hash=? AND expires>?').get(session,Date.now())?.uid||''
   if(req.method==='GET'&&route==='/api/events'){
    res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','X-Accel-Buffering':'no'})
    res.write(': connected\n\n')
    streams.add(res)
    res.on('close',()=>streams.delete(res))
    return
   }
   if(req.method==='GET'&&route==='/api/me')return json({profile:user(uid),x:enabled})
   if(req.method==='GET'&&route==='/api/board')return json({rows:sql('SELECT name,stars,wins FROM users WHERE games>0 ORDER BY stars DESC,wins DESC,uid LIMIT 100').all().map((a,i)=>({...a,honor:rules.honors[rules.role(a.stars,i+1)]})),position:user(uid)?.position})
   if(req.method!=='POST'||req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/json'))fail('请求来源不匹配',403)
   let bytes=0,chunks=[]
   for await(const c of req){if((bytes+=c.length)>360000)fail('请求过大',413);chunks.push(c)}
   let data
   try{data=JSON.parse(Buffer.concat(chunks))}catch{fail('格式错误')}
   if(!data||typeof data!=='object')fail('无效请求')
   if(route==='/api/signup'||route==='/api/login'){
    limit(ip+'auth',30)
    const {name,password}=data
    if(typeof name!=='string'||!/^[-_a-zA-Z0-9一-龥]{2,16}$/.test(name)||typeof password!=='string'||password.length<8||password.length>128)fail('昵称 2–16 个中英文字、数字或 _ -，密码 8–128 位')
    const key='game:'+name.toLowerCase()
    limit('auth:'+key,10)
    const row=sql('SELECT salt,pw FROM users WHERE uid=?').get(key)
    const salt=row?.salt||token(),hash=await derive(password,salt,64)
    if(route==='/api/signup'){
     if(!sql('INSERT OR IGNORE INTO users(uid,name,salt,pw) VALUES(?,?,?,?)').run(key,name,salt,hash).changes)fail('昵称已被使用')
    }else if(!row||!timingSafeEqual(hash,row.pw))fail('昵称或密码错误')
    login(key);return json({profile:user(key)})
   }
   if(route==='/api/logout'){sql('DELETE FROM sessions WHERE hash=?').run(session);cookie('mm','',0);return json({})}
   if(!uid)fail('请重新登录',401)
   const u=user(uid)
   limit('play:'+uid,90)
   if(route==='/api/buy'){
    let next
    try{next=rules.buy(u,data.hero)}catch(e){fail(e.message)}
    save(uid,next);return json({profile:user(uid)})
   }
   if(route==='/api/start'){
    if(!u.owned.includes(data.hero))fail('英雄未解锁',403)
    const prev=sql('SELECT * FROM matches WHERE uid=?').get(uid)
    if(prev&&!prev.result){
     if(Date.now()-prev.started<2500)fail('已有对局，请稍后重试')
     const before=founder()
     save(uid,rules.settle(u,14))
     changed(before)
    }
    const match=token(),seed=randomInt(1,2147483647)
    sql('INSERT OR REPLACE INTO matches VALUES(?,?,?,?,?,NULL)').run(uid,match,data.hero,seed,Date.now())
    return json({match,seed,profile:user(uid)})
   }
   if(route==='/api/finish'){
    const m=sql('SELECT * FROM matches WHERE uid=? AND id=?').get(uid,data.match)
    if(!m)fail('对局不存在或已被新对局替代')
    if(m.result)return json({...JSON.parse(m.result),profile:user(uid)})
    if(Date.now()-m.started>1800000)fail('本局已过期')
    limit('finish:'+uid,12)
    let result
    try{result=replay(m.hero,m.seed,data.log)}catch{fail('对局记录无法验证')}
    if(Date.now()-m.started+350<result.ticks*10)fail('对局尚未结束')
    const next=rules.settle(u,result.place)
    const reward={place:result.place,gold:next.coins-u.coins,change:next.stars-u.stars}
    const before=founder()
    db.exec('BEGIN IMMEDIATE')
    try{
     save(uid,next)
     sql('UPDATE matches SET result=? WHERE uid=?').run(JSON.stringify(reward),uid)
     db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
    changed(before)
    return json({...reward,profile:user(uid)})
   }
   fail('接口不存在',404)
  }catch(e){res.statusCode=e.status||500;json({error:e.status?e.message:'服务暂时不可用'})}
 })
 server.on('close',()=>{clearInterval(cleanup);clearInterval(heartbeat);db.close()})
 return server
}
module.exports=app
if(require.main===module)app().listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('Meme Battle · '+(process.env.PUBLIC_ORIGIN||'http://localhost:'+(process.env.PORT||3000))))
