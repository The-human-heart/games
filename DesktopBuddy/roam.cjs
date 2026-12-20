// Positions refer to the top left of the transparent window, in screen DIP.
function createRoamer(area, random=Math.random){
  const left=area.x, top=area.y
  const right=Math.max(left,left+area.width-164)
  const floor=Math.max(top,top+area.height-170)
  const bound=(v,a,b)=>Math.max(a,Math.min(v,b))
  const width=right-left, height=floor-top
  const range=(a,b)=>a+(b-a)*random()
  let plan, previous='', side=-1, hops=0, untilFollow=0
  function start(x,y,p,now,quiet){
    let kind, duration, tx=x,ty=y,arc=0
    if(quiet){
      kind=y===floor?'rest':'jump'
      ty=floor;duration=kind==='rest'?1500:650
    }else if(y<floor && previous!=='perch' && previous!=='follow'){
      kind='perch';duration=range(900,2100)
    }else if(y<floor && (previous==='follow'||hops<=0)){
      kind='jump';ty=floor;duration=1050;arc=50
      tx=bound(x+side*220,left,right)
    }else{
      const roll=random()
      if(!previous)kind='jump'
      else if(hops>0 || roll<.23)kind='climb'
      else if(roll<.44 && now>=untilFollow)kind='follow'
      else if(roll<.58)kind='jump'
      else if(roll<.79)kind='run'
      else if(roll<.93 || previous==='rest')kind='walk'
      else kind='rest'
      if(x-left<180)side=1
      else if(right-x<180)side=-1
      else if(random()<.32)side*=-1
      if(kind==='climb'){
        if(!hops)hops=2+Math.floor(random()*2)
        hops--
        ty=bound(y-range(110,245),top+height*.14,floor)
        tx=bound(x+side*range(160,360),left,right)
        duration=900;arc=range(65,120)
      }else if(kind==='follow'){
        duration=range(2900,4600);untilFollow=now+18000
        side=p.x>left+area.width/2?-1:1
      }else if(kind==='jump'){
        tx=bound(x+side*range(220,450),left,right)
        duration=1050;arc=range(120,260)
      }else if(kind==='rest'){
        duration=range(800,2100)
      }else{
        const run=kind==='run'
        tx=bound(x+side*(run?range(430,860):range(130,300)),left,right)
        duration=Math.max(400,Math.abs(tx-x)/(run?.41:.112))
      }
    }
    previous=kind
    plan={kind,x,y,tx,ty,arc,duration,elapsed:0,quiet}
  }
  return {
    reset(){plan=null;previous='';hops=0},
    step(x,y,p,now,dt,quiet=false){
      if(!plan || plan.elapsed>=plan.duration || plan.quiet!==quiet){
        if(quiet)hops=0
        start(x,y,p,now,quiet)
      }
      const a=plan
      a.elapsed+=dt
      const t=Math.min(1,a.elapsed/a.duration)
      let nx=a.x+(a.tx-a.x)*t, ny=a.y+(a.ty-a.y)*t-4*a.arc*t*(1-t)
      if(a.kind==='follow'){
        // Aim beside the pointer, not at it: leave the user's click target free.
        const dx=p.x+side*155-82-x,dy=p.y-90-y
        const scale=Math.min(1,dt*.48/Math.max(1,Math.hypot(dx,dy)))
        nx=x+dx*scale;ny=y+dy*scale
      }
      return {x:Math.round(bound(nx,left,right)),y:Math.round(bound(ny,top,floor)),
        kind:a.kind,face:Math.sign(nx-x)||side}
    }
  }
}
module.exports={createRoamer}
