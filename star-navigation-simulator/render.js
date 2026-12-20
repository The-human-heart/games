// Pogson flux relative to magnitude 3. Apply the same optical profile to
// every point source, then compress the dynamic range for an sRGB monitor.
const flux=mag=>10**(-.4*(mag-3))
const pointRadius=2.5
function pointProfile(mag,bv){
  const light=flux(mag)
  const tint=Math.max(-1,Math.min(1,(bv-.5)*1.2))*Math.min(1,light)
  const rgb=[1+.13*Math.min(tint,0),1-.06*Math.abs(tint),1-.22*Math.max(tint,0)]
  return Array.from({length:11},(_,i)=>{
    if(i===10)return 'rgb(0,0,0)'
    const distance=pointRadius*i/10
    const signal=light*Math.exp(-.5*(distance/.48)**2)
    const level=255*(1-Math.exp(-signal))**(1/2.2)
    return `rgb(${rgb.map(c=>Math.round(c*level)).join(',')})`
  })
}
const stars=catalog.stars.map(([ra,dec,mag,bv,name,id,hip])=>({
  v:direction(ra,dec),mag,name,id,hip,profile:pointProfile(mag,bv)
}))
const groups=catalog.groups.map(([id,name,paths])=>{
  const lines=paths.map(path=>path.map(pair=>direction(...pair)))
  const points=lines.flat()
  const center=unit(points.reduce(add))
  return {id,name,center,lines,points:[...new Map(points.map(p=>[p.join(),p])).values()]}
})
const gridLines=[]
for(let a=0;a<360;a+=15) gridLines.push(Array.from({length:61},(_,i)=>direction(a,i*3-90)))
for(let d=-75;d<=75;d+=15) gridLines.push(Array.from({length:121},(_,i)=>direction(i*3,d)))

function paint(view,frame,layers,target,limit){
  const {canvas,cam,fov}=view
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const ratio=Math.min(devicePixelRatio,2)
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio)
  }
  const ctx=canvas.getContext('2d'), axes=camera(frame,cam),[f,r,u]=axes
  const k=view.k=w/2/Math.tan(fov*rad/2)
  const minDepth=k/Math.hypot(k,w/2,h/2)-.0001
  ctx.setTransform(ratio,0,0,ratio,0,0)
  ctx.fillStyle='black'
  ctx.fillRect(0,0,w,h)
  const [ra,dec]=coords(f)
  view.ra.textContent=(ra/15).toFixed(2)+' ч'
  view.dec.textContent=(dec>=0?'+':'')+dec.toFixed(1)+'°'
  function project(v){
    const z=dot(v,f)
    return z<.02?null:[w/2+k*dot(v,r)/z,h/2-k*dot(v,u)/z]
  }
  function trace(lines,color,width){
    ctx.beginPath()
    for(const line of lines){
      let pen=false
      for(const v of line){
        const point=project(v)
        if(point)pen?ctx.lineTo(...point):ctx.moveTo(...point)
        pen=!!point
      }
    }
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  if(layers.grid)trace(gridLines,'#96bad633',.8)
  for(const g of groups){
    if(layers.lines)trace(g.lines,g.id===target?'#65ffde':'#689fe09e',g.id===target?1.6:1)
    if(layers.markers&&(!target||g.id===target)){
      ctx.strokeStyle='#65e1d6aa'
      ctx.lineWidth=1
      for(const v of g.points){
        const p=project(v)
        if(!p)continue
        ctx.beginPath();ctx.arc(...p,5,0,2*Math.PI);ctx.stroke()
      }
    }
  }
  view.visible=[]
  const small=w<520
  ctx.globalCompositeOperation='lighter'
  for(const star of stars){
    const {v,mag,profile}=star
    if(mag>limit)break
    if(dot(v,f)<minDepth)continue
    const p=project(v)
    if(!p)continue
    const [x,y]=p
    if(x<0||x>w||y<0||y>h)continue
    const point=ctx.createRadialGradient(x,y,0,x,y,pointRadius)
    for(let i=0;i<profile.length;i++)point.addColorStop(i/(profile.length-1),profile[i])
    ctx.fillStyle=point
    ctx.fillRect(x-pointRadius,y-pointRadius,2*pointRadius,2*pointRadius)
    view.visible.push({x,y,star})
  }
  ctx.globalCompositeOperation='source-over'
  const boxes=[]
  function label(text,x,y,color,font){
    ctx.font=font
    const width=ctx.measureText(text).width
    if(x<5||x+width>w-5||y<53||y>h-39||boxes.some(([a,b,c])=>Math.abs(b-y)<16&&x<c+6&&x+width>a-6))return
    boxes.push([x,y,x+width])
    ctx.lineWidth=3;ctx.strokeStyle='#030915bb';ctx.strokeText(text,x,y)
    ctx.fillStyle=color;ctx.fillText(text,x,y)
  }
  if(layers.labels){
    for(const g of groups){
      const p=project(g.center)
      if(!p)continue
      const text=g.name.toUpperCase(),font=`600 ${small?10:12}px Arial`
      ctx.font=font
      label(text,p[0]-ctx.measureText(text).width/2,p[1]-18,g.id===target?'#68ffe3':'#94bff1',font)
    }
    for(const {x,y,star} of view.visible){
      if(star.mag>(small?1.5:2.3))break
      if(star.name)label(star.name,x+8,y+5,'#d7e0ec',`${small?10:12}px Arial`)
    }
  }
  if(!layers.reticle)return
  ctx.translate(w/2,h/2)
  ctx.lineWidth=1;ctx.strokeStyle='#76e9daaa'
  ctx.beginPath()
  for(let i=0;i<4;i++){
    ctx.moveTo(6,0);ctx.lineTo(16,0);ctx.rotate(Math.PI/2)
  }
  ctx.stroke()
}
