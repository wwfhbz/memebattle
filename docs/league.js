'use strict'
const League=(()=>{
 const prices=[0,300,0,400,400,500,400,500,300,300,500,400,0,300]
 const tiers=['韭菜萌新','现货纸手','合约赌徒','土狗猎手','链上聪明钱','链上巨鲸','链上皇／合约战神']
 const top=(tiers.length-1)*9
 const tier=n=>Math.min(tiers.length-1,Math.floor(n/9))
 const honors=['','交易所创始人','交易所联合创始人','加密资本大佬']
 function role(n,pos){
  if(n<top||!Number.isInteger(pos)||pos<1||pos>100)return 0
  return pos===1?1:pos<=10?2:3
 }
 const starter=()=>({name:'游客',coins:0,owned:[12,0,2],stars:0,games:0,wins:0})
 function title(n){
  const t=tier(n)
  return tiers[t]+(n>=top?' ★'+n:' '+['Ⅲ','Ⅱ','Ⅰ'][Math.floor(n/3)%3]+' '+('★'.repeat(n%3)+'☆'.repeat(3-n%3)))
 }
 function settle(u,place){
  const gain=place===1?100:0
  const stars=Math.max(0,u.stars+(place===1?3:place<=3?2:place<=6?1:place<=10?0:-1))
  return {...u,stars,coins:u.coins+gain,wins:u.wins+Number(place===1),games:u.games+1}
 }
 function buy(u,i){
  if(!Number.isInteger(i)||!prices[i]||u.owned.includes(i))throw Error('英雄无效或已解锁')
  if(u.coins<prices[i])throw Error('金币不足')
  return {...u,coins:u.coins-prices[i],owned:[...u.owned,i]}
 }
 return {prices,tiers,tier,top,honors,role,starter,title,settle,buy}
})()
if(typeof module!=='undefined')module.exports=League
