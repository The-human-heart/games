const rad = Math.PI/180
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const scale = (a,k) => a.map(x=>x*k)
const add = (a,b) => a.map((x,i)=>x+b[i])
const unit = a => scale(a,1/Math.hypot(...a))
const neg = a => scale(a,-1)
const angle = (a,b) => Math.acos(Math.max(-1,Math.min(1,dot(a,b))))/rad
function direction(ra,dec){
  const a=ra*rad, d=dec*rad
  return [Math.cos(a)*Math.cos(d),Math.sin(a)*Math.cos(d),Math.sin(d)]
}
function coords([x,y,z]){
  return [(Math.atan2(y,x)/rad+360)%360,Math.atan2(z,Math.hypot(x,y))/rad]
}
// Sky as seen from inside the sphere: increasing right ascension is to the left.
function face(f){
  const [ra,dec]=coords(f)
  return [f,direction(ra-90,0),direction(ra,dec+90)]
}
function camera([f,r,u],index){
  return [[f,r,u],[neg(r),f,u],[r,neg(f),u],[neg(f),neg(r),u],[u,r,neg(f)],[neg(u),r,f]][index]
}
// Exponential of the body angular velocity matrix, in degrees per step.
function rotate(frame,yaw,pitch,roll){
  const speed=Math.hypot(yaw,pitch,roll)
  if(!speed) return frame
  const y=yaw/speed,p=pitch/speed,b=roll/speed
  const derivative=([f,r,u])=>[
    add(scale(r,y),scale(u,p)),add(scale(f,-y),scale(u,-b)),add(scale(f,-p),scale(r,b))
  ]
  const d=derivative(frame), dd=derivative(d)
  const s=Math.sin(speed*rad), c=1-Math.cos(speed*rad)
  return frame.map((v,i)=>add(v,add(scale(d[i],s),scale(dd[i],c))))
}
function advance(ship,dt,[yaw,pitch,roll,speed]){
  const step=[yaw*dt,pitch*dt,roll*dt]
  const mid=rotate(ship.frame,...step.map(x=>x/2))
  ship.position=add(ship.position,scale(mid[0],speed*dt))
  ship.path+=Math.abs(speed)*dt
  ship.frame=rotate(ship.frame,...step)
  ship.time+=dt
}
