const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'battle-'))
const DB_FILE=path.join(dir,'test.sqlite')
const rules=require('./docs/league')
const {replay}=require('./docs/game')
const origin='http://localhost:3000'
let mockCalls=0
const app=require('./server.cjs')({DB_FILE,PUBLIC_ORIGIN:origin,X_CLIENT_ID:'fake',X_CLIENT_SECRET:'fake'},async url=>{
 mockCalls++
 return Response.json(url.endsWith('token')?{access_token:'mock'}:{data:{id:'12345',username:'demo'}})
})
app.listen(0,'127.0.0.1',async()=>{
 const db=new DatabaseSync(DB_FILE)
 const base='http://127.0.0.1:'+app.address().port
 let cookie=''
 async function req(route,body,code=200){
  const r=await fetch(base+'/api/'+route,{headers:{cookie,origin,'content-type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
  const data=await r.json()
  assert.equal(r.status,code,JSON.stringify(data))
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
  return data
 }
 try{
  let u=rules.starter()
  assert.deepEqual(u.owned,[12,0,2])
  for(let i=0;i<3;i++)u=rules.settle(u,1)
  assert.equal(u.coins,300);assert.equal(u.stars,9);assert.match(rules.title(9),/现货散户/)
  assert.equal(rules.settle(rules.starter(),14).stars,0)
  const cred={name:'玩家A',password:'test-account-only'}
  await req('start',{hero:0},401)
  const a=await req('signup',cred)
  assert.deepEqual(a.profile.owned,[12,0,2])
  await req('buy',{hero:13},400)
  await req('start',{hero:13},403)
  db.prepare('update users set coins=300').run()
  assert.equal((await req('buy',{hero:13})).profile.coins,0)
  await req('buy',{hero:13},400)
  const {match,seed}=await req('start',{hero:13})
  const log=[[0,0,0,0],[220,0,-100,0],[235,0,-100,2],[281,0,0,1]]
  const expected=replay(13,seed,log)
  await req('finish',{match,log:[[0,999,0,1]]},400)
  await req('finish',{match,log},400)
  db.prepare('update matches set started=started-180000').run()
  const r=await req('finish',{match,log,place:1,gold:999})
  assert.equal(r.place,expected.place);assert.equal(r.gold,expected.place===1?100:0)
  assert.deepEqual(await req('finish',{match,log}),r)
  assert.equal((await req('board')).rows[0].name,cred.name)
  await req('logout',{});assert.equal((await req('me')).profile,null)
  assert.ok((await req('login',cred)).profile.owned.includes(13))
  let x=await fetch(base+'/auth/x',{redirect:'manual'})
  let state=new URL(x.headers.get('location')).searchParams.get('state')
  const url=base+'/auth/x/callback?code=mock&state='+state
  await fetch(url,{redirect:'manual'});assert.equal(mockCalls,0)
  let opt={redirect:'manual',headers:{cookie:x.headers.get('set-cookie').split(';')[0]}}
  let ok=await fetch(url,opt);cookie=ok.headers.get('set-cookie').split(';')[0]
  assert.equal((await req('me')).profile.name,'@demo')
  await fetch(url,opt);assert.equal(mockCalls,2)
  console.log('Accounts, owner checks, replay, duplicate settlement, rankings and mock X passed')
 }finally{db.close();app.close(()=>fs.rmSync(dir,{recursive:true,force:true}))}
})
