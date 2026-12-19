import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {PNG} from 'pngjs'
import fs from 'node:fs'
let colors=['ff9e21','64ce49','ba7236','ff6222','ece9dd','27345a','ed5522','ab86c5','9e5024','ffdf93','f39530','ffdb22','f8f3e9','ffb408']
let dark='171329',white='fff3d7',red='ff2148',gold='ffb817'
for(let i=0;i<14;i++){
let root=new T.Group(),c=colors[i],a=[red,'7953fc','ee5899','222037','2ab6cc','32beff','383656','ff709b','1d273a','275aff','ff4148','32ddc4','28bbac','ee3042'][i]
function shape(g,color,x,y,z,angle=0,parent=root){
let m=new T.Mesh(g);m.userData.c=color;m.position.set(x,y,z);m.rotation.z=angle;parent.add(m);return m}
function b(color,x,y,z,w,h,d,r=.1,t=0,p){return shape(new RoundedBoxGeometry(w,h,d,4,r),color,x,y,z,t,p)}
function o(color,x,y,z,w,h,d,t=0,p){let m=shape(new T.SphereGeometry(1,38,24),color,x,y,z,t,p);m.scale.set(w,h,d);return m}
let frog=i==1||i==11,bird=i==5,hip=i==7
// boots, jacket and gloves
for(let s of [-1,1]){
b(dark,s*.38,.34,0,.55,.57,.58,.18,-s*.16)
b(a,s*.44,.22,.14,.68,.37,.91,.17).rotation.y=s*.21
b(white,s*.44,.095,.14,.7,.17,.94,.08).rotation.y=s*.21
o(c,s*.74,.95,.05,.29,.48,.32,-s*.67)
b(a,s*.94,.86,.35,.55,.59,.58,.2,s*.22)
o(a,s*.76,.83,.62,.15,.19,.14)
}
b(dark,0,.91,0,1.36,1.12,1.04,.41)
b('424164',0,.95,.51,.07,.72,.06)
for(let s of [-1,1])b(a,.35*s,.78,.51,.32,.075,.07,.03,s*.25)
b(a,0,1.38,0,1.63,.42,1.37,.2)
o(gold,0,1.21,.7,.205,.21,.07)
b(white,0,1.21,.77,.15,.15,.03,.02,.785)
b(a,1.04,1.39,-.5,1.59,.37,.19,.09,.3)
b(a,1.92,1.55,-.5,.73,.35,.18,.07,-.23)
let h=new T.Group();root.add(h);h.position.y=2.32;h.rotation.z=-.065
let B=(...args)=>b(...args,h),O=(...args)=>o(...args,h)
if(i==12||i==9||i==1)O(c,0,0,0,1.25,1.04,.93,0)
else B(c,0,0,0,2.4,1.85,1.78,.69,0)
for(let s of [-1,1]){
if(!frog&&!bird&&i!=13){
if(i==12){
shape(new T.ConeGeometry(.52,1.05,4),'9d887b',s*.82,.82,0,-s*.26,h)
shape(new T.ConeGeometry(.33,.7,4),'ff9d9a',s*.84,.82,.19,-s*.26,h)
}else if(hip||i==8)O(c,s*.92,.77,0,.3,.32,.21,0)
else{
B(c,s*(i==12?1.01:.83),i==12?.58:.74,0,.76,.91,.53,.21,s*.57)
B('ff8765',s*(i==12?1.03:.85),i==12?.64:.81,.19,.45,.56,.29,.13,s*.57)
}}
if(frog||bird)O(bird?white:c,s*.5,frog?.64:.07,.52,.56,.57,.41,0)
if(frog)O(white,s*.5,.58,.79,.39,.41,.21,0)
if(i==12){
O('81756f',s*.55,.65,.45,.43,.36,.22,s*.34)
O('87bba2',s*.63,.3,.88,.28,.31,.12,0)
O(dark,s*.61,.3,.98,.212,.259,.09,0)
O(white,s*.56,.38,1.07,.058,.058,.03,0)
for(let j=0;j<3;j++)B('865c5d',s*.94,-.38+j*.13,1.17,.63,.033,.024,.01,s*(j-1)*.24)
continue}
if(i==13){
O('e77814',s*1.03,.23,0,.5,.24,.21,s*.4)
O(white,s*1.04,.79,0,.234,.58,.23,-s*.6)
O(white,s*1.29,1.13,0,.138,.352,.147,s*.18)
B(dark,s*.49,.45,.94,.58,.15,.1,.07,s*.37)
}
if(i==1){
O('ffeb9d',s*.5,.56,1,.275,.28,.063,0)
O(dark,s*.51,.55,1.07,.067,.235,.04,0)
B('318d42',s*.5,.83,1,.7,.19,.17,.08,s*.12)
continue}
if(i==6){
B(dark,s*.61,.08,.898,.86,.38,.17,.155,s*.38)
B('fffac9',s*.62,.065,.998,.42,.13,.088,.06,s*.38)
continue}
if(i==8){
O(white,s*.53,.1,.84,.4,.39,.14,0)
O(dark,s*.54,.1,.975,.24,.28,.074,0)
O(white,s*.46,.19,1.05,.066,.07,.03,0)
continue}
let y=frog?.57:.08
O(dark,s*.51,y,frog?.98:.92,.144,.215,.08,0)
O('ffffff',s*.51-.04,y+.08,frog?1.05:.99,.044,.05,.03,0)
if(!frog)B(white,s*.52,.39,.88,.29,.115,.085,.056,s*.32)
O('ff8871',s*.8,-.19,.805,.17,.091,.06,0)
}
if(i==12){
O('fff7e4',0,-.25,.94,.82,.66,.54,0)
for(let s of [-1,1])O('ffffff',s*.29,-.39,1.26,.45,.34,.27,0)
B('ff8797',0,-.15,1.47,.45,.45,.22,.105,.785)
for(let s of [-1,1])O('9f495e',s*.148,-.13,1.584,.06,.035,.034,0)
B(dark,0,-.5,1.51,.04,.21,.055,.02,0)
}else if(i==13){
for(let j of [-1,0,1])O('cf381b',j*.23,.88,.51,.22,.39,.23,-.55)
B('ffa465',0,-.37,.881,1.85,.91,.69,.34,0)
for(let s of [-1,1])O('703018',s*.36,-.29,1.23,.125,.14,.053,0)
shape(new T.TorusGeometry(.288,.084,14,42),'ffdd35',0,-.624,1.32,0,h)
}else if(i==4){
O(dark,0,-.38,1,.54,.59,.14,0)
O('a02848',0,-.52,1.06,.405,.373,.114,0)
O('ff7193',0,-.73,1.137,.29,.137,.065,0)
B('ff8588',0,.11,1.145,.22,.13,.07,.065,0)
for(let s of [-1,1])for(let j of [-1,1])B('534965',s*.91,-.28+j*.088,.97,.54,.034,.04,.01,s*j*.18)
}else if(i==8){
for(let s of [-1,1]){
O('ffc192',s*.46,-.39,.8,.59,.396,.33,0)
B(white,s*.11,-.67,1.132,.19,.374,.089,.042,s*.05)}
O(dark,0,-.21,1.12,.22,.16,.12,0)
}else if(i==1){
O('b7ed51',0,-.36,.75,1.04,.47,.32,0)
B('3e193a',0,-.34,1.05,1.46,.13,.11,.062,.09)
O('ff598a',.42,-.51,1.12,.17,.32,.09,.22)
}else if(bird)B(gold,0,-.22,.96,.58,.32,.39,.15,0)
else if(hip||frog){
B(hip?'e6b2ce':'b1ef57',0,-.3,.85,1.8,.8,.51,.26,0)
for(let s of [-1,1])O(dark,.41*s,-.19,1.11,.07,.086,.04,0)
B(dark,0,-.45,1.1,.63,.07,.08,.03,0)
}else{
O(dark,0,-.49,.962,.32,i==4?.38:.23,.115,0)
O('ff5278',0,-.64,1.055,.19,.125,.07,0)
for(let s of [-1,1])O(white,s*.385,-.388,.826,.61,.318,.26,s*.13)
B(dark,0,-.237,1.082,.39,.235,.175,.1,0)
O('846979',-.073,-.18,1.166,.06,.024,.02,0)
}
if(i==7)for(let s of [-1,1])B('fff5cd',s*.43,-.63,1.13,.18,.24,.075,.05,0)
if(i==11)for(let s of [-1,1]){
shape(new T.TorusGeometry(.39,.104,12,32),'1e3359',s*.5,.56,1.06,0,h)
O('1da5bf',s*.5,.56,1.081,.34,.34,.074,0)
B('a7ffff',s*.5,.56,1.164,.094,.46,.05,.04,-.61)}
if(i==3)for(let s of [-1,1]){
O('fff2dd',s*.54,.05,.91,.269,.295,.093,0)
B(dark,s*.54,.05,1,.089,.428,.05,.041,.72)
B(dark,s*.54,.05,1,.089,.428,.05,.041,-.72)}
if(i==0){
for(let s of [-1,1]){
B(dark,s*.543,.1,.975,1.01,.569,.18,.14,s*.09)
B('352775',s*.543,.08,1.06,.86,.391,.04,.075,s*.09)
for(let j of [0,.155])B('71eaff',s*.543+j-.16,.09,1.09,j?.052:.115,.356,.027,.01,-.52)
}
B(dark,0,.18,1,.35,.1,.1,.04,0)
}
if([2,3,10].includes(i)){
O(a,0,.71,0,1.21,.64,.9,0)
B(a,0,.62,.35,2.42,.39,1.21,.19,0)
if(i==2){O(a,0,1.39,0,.26,.26,.26,0);for(let j=-5;j<=5;j++)B('ff91c8',j*.18,.61,.96,.055,.27,.04,.02,0)}
else if(i==3)B(dark,0,.59,.89,1.92,.11,.86,.05,0)
else for(let s of [-1,1])O(white,s*1.09,1,.13,.16,.55,.16,-s*.58)
B(gold,0,.65,.99,.26,.26,.08,.04,.785)
}
if(i==10){
B('697997',0,.75,.39,2.36,.53,1.16,.212,0)
B(gold,0,.74,.99,.18,.76,.141,.062,0)
for(let s of [-1,1])O('d64415',s*.93,-.49,.65,.234,.572,.236,s*.27)
}
if(i==9)for(let s of [-1,0,1])B(gold,s*.43,1.01,.23,.47,.72,.27,.08,-s*.32)
if([0,3,6,10].includes(i)){
let bat=new T.Group();root.add(bat);bat.position.set(-.94,.85,.31);bat.rotation.z=.43;bat.rotation.x=-.32
shape(new T.CylinderGeometry(.205,.075,2.56,24),gold,0,1,0,0,bat)
o(gold,0,2.28,0,.205,.13,.205,0,bat)
for(let j of [.35,.46,1.8,1.93])shape(new T.CylinderGeometry(.118+j*.046,.118+j*.046,.07,28),dark,0,j,0,0,bat)
}
for(let face of [0,1]){
root.rotation.set(face?.17:.095,face?0:-.29,0);root.updateMatrixWorld()
let w=face?320:1200,png=new PNG({width:w,height:w}),zbuf=new Float32Array(w*w).fill(-100),scale=w/(face?3.07:4.58)
root.traverse(m=>{
if(!m.isMesh)return
let g=m.geometry,ix=g.index?.array,pts=[],norm=new T.Matrix3().getNormalMatrix(m.matrixWorld),rgb=m.userData.c.match(/../g).map(x=>parseInt(x,16))
for(let k=0;k<g.attributes.position.count;k++){
let v=new T.Vector3().fromBufferAttribute(g.attributes.position,k).applyMatrix4(m.matrixWorld),n=new T.Vector3().fromBufferAttribute(g.attributes.normal,k).applyNormalMatrix(norm)
let l=Math.max(0,-.52*n.x+.68*n.y+.51*n.z),rim=Math.pow(1-Math.abs(n.z),3),gl=Math.pow(Math.max(0,-.3*n.x+.4*n.y+.866*n.z),24)*58
pts.push([w/2+(v.x+(face?0:.16))*scale,w/2+((face?2.46:1.99)-v.y)*scale,v.z,...rgb.map((x,j)=>x*([.66,.54,.71][j]+l*.54)+rim*(n.x>0?[59,146,240]:[160,80,80])[j]+gl)])
}
for(let k=0;k<(ix?.length||pts.length);k+=3){
let [u,v,t]=[0,1,2].map(j=>pts[ix?ix[k+j]:k+j]),a=v[0]-u[0],b=v[1]-u[1],d=t[0]-u[0],e=t[1]-u[1],det=a*e-b*d;if(det>=0)continue
for(let y=Math.max(0,Math.ceil(Math.min(u[1],v[1],t[1])));y<=Math.min(w-1,Math.max(u[1],v[1],t[1]));y++)
for(let x=Math.max(0,Math.ceil(Math.min(u[0],v[0],t[0])));x<=Math.min(w-1,Math.max(u[0],v[0],t[0]));x++){
let f=((x-u[0])*e-(y-u[1])*d)/det,r=((y-u[1])*a-(x-u[0])*b)/det,q=1-f-r;if(Math.min(f,r,q)<-1e-6)continue
let off=y*w+x,z=q*u[2]+f*v[2]+r*t[2];if(z<zbuf[off])continue
zbuf[off]=z;for(let j=3;j<6;j++)png.data[4*off+j-3]=Math.min(255,q*u[j]+f*v[j]+r*t[j]);png.data[off*4+3]=255
}
}
})
fs.writeFileSync('docs/'+(face?'f':'h')+i+'.png',PNG.sync.write(png))
}}
