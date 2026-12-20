const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const {catalog,face,direction,rotate,camera,advance,dot,stars,flux,pointProfile} = vm.runInNewContext(
  ['sky.js','flight.js','render.js'].map(file=>fs.readFileSync(file,'utf8')).join('\n') +
  '\n;({catalog,face,direction,rotate,camera,advance,dot,stars,flux,pointProfile})'
)
const ids = new Set(catalog.groups.map(g=>g[0]))
assert.equal(ids.size,88)
assert.ok(catalog.stars.every(s=>ids.has(s[5])))
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`)
near(flux(1)/flux(6),100)
assert.ok(stars.every((s,i)=>!i||s.mag>=stars[i-1].mag))
assert.ok(stars.every(s=>s.profile.at(-1)==='rgb(0,0,0)'))
const brightness=mag=>pointProfile(mag,.5).reduce((sum,c,i)=>sum+(i||.25)*Number(c.match(/\d+/)[0]),0)
for(let i=-14;i<74;i++)assert.ok(brightness(i/10)>brightness((i+1)/10))
const frame = face(direction(0,0))
near(dot(rotate(frame,90,0,0)[0],frame[1]),1)
near(dot(rotate(frame,0,90,0)[0],frame[2]),1)
near(dot(rotate(frame,0,0,90)[2],frame[1]),1)
let pose = frame
for(let i=0;i<10000;i++)pose=rotate(pose,.08,-.05,.11)
for(const [i,inverse] of [0,2,1,3,5,4].entries()){
  const restored=camera(camera(pose,i),inverse)
  for(let j=0;j<3;j++)for(let k=0;k<3;k++)near(dot(pose[j],restored[k]),Number(j===k))
}
const ship={frame,position:[0,0,0],time:0,path:0}
advance(ship,5,[0,0,0,20])
advance(ship,2,[0,0,0,-10])
near(ship.position[0],80)
near(ship.path,120)
near(ship.time,7)
console.log('OK: catalog, rotation axes, camera transforms, position and path')
