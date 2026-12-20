const $=s=>document.querySelector(s)
const paths={
  orbit:'M21 12a9 9 0 1 1-9-9 M3 17Q-1 24 13 15T17 4 M17 2v6m-3-3h6',
  target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 1v6m0 10v6M1 12h6m10 0h6 M11 12h2',
  reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2.3Q12 13 12 14 M12 17v.3',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  lines:'M4 15l5-10 6 13 5-9 M6 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 5h-2m8 13h-2m7-10h-2',
  tag:'M3 3h9l10 10-9 9L3 12Z M8 8h.6',
  grid:'M3 3h18v18H3Z M3 9h18M3 15h18M9 3v18M15 3v18',
  layout:'M2 4h20v16H2Z M15 4v16m0-8h7',
  controls:'M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  stop:'M6 6h12v12H6Z',play:'M6 4l13 8-13 8Z',pause:'M8 5v14m8-14v14',
  expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',swap:'M3 8h17l-5-5M21 16H4l5 5'
}
function icon(name){
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${name==='pause'?4:1.7}"><path d="${paths[name]}"/></svg>`
}
document.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)))
const cleanSky={lines:false,labels:false,grid:false,markers:false,reticle:false}
const ship={}, layers={...cleanSky}
let running=false, dirty=true, highlight='', mission=null, savedLayers, savedFrame
let immersive=false
const keys=new Set(), rates=[0,0,0,0]
const names=['Носовой','Левый борт','Правый борт','Кормовой','Верхний','Нижний']
const views=[0,1,2].map(i=>{
  const el=document.createElement('div')
  el.className='view'
  el.innerHTML=`<canvas></canvas><div class="camera"><span class="serial">0${i+1}</span>
    <select aria-label="Иллюминатор ${i+1}">${names.map(n=>`<option>${n}</option>`).join('')}</select>
    <button title="${i?'В основной вид':'Чистое небо на весь экран (F)'}">${icon(i?'swap':'expand')}</button></div>
    <footer><span>RA <b></b></span><span>DEC <b></b></span>
    <div class="zoom"><button title="Отдалить">−</button><span></span><button title="Приблизить">+</button></div></footer>`
  $('#windows').append(el)
  const canvas=el.querySelector('canvas'), select=el.querySelector('select')
  const [ra,dec]=el.querySelectorAll('b')
  const view={canvas,select,ra,dec,cam:i}
  view.zoom=fov=>{
    view.fov=Math.max(20,Math.min(120,Math.round(fov)))
    el.querySelector('.zoom span').textContent=view.fov+'°'
    dirty=true
  }
  const [swap,out,inside]=el.querySelectorAll('button')
  swap.onclick=()=>i?setCam(views[0],view.cam):toggleSky()
  select.onchange=()=>setCam(view,select.selectedIndex)
  out.onclick=()=>view.zoom(view.fov+5)
  inside.onclick=()=>view.zoom(view.fov-5)
  canvas.onwheel=e=>{e.preventDefault();view.zoom(view.fov+Math.sign(e.deltaY)*5)}
  let drag,pinch,lastTap=-Infinity
  const fingers=new Map()
  function gesture(){
    const [a,b]=fingers.values()
    const dx=b.x-a.x,dy=b.y-a.y
    return {distance:Math.max(1,Math.hypot(dx,dy)),angle:Math.atan2(dy,dx)}
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    if(e.pointerType==='touch'){
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(fingers.size>1){
        drag=null
        lastTap=-Infinity
        pinch={...gesture(),fov:view.fov}
        return
      }
    }
    drag={x:e.clientX,y:e.clientY,moved:false}
  }
  canvas.onpointermove=e=>{
    if(fingers.has(e.pointerId)){
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(pinch&&fingers.size===2){
        const current=gesture()
        view.zoom(pinch.fov*pinch.distance/current.distance)
        const axes=rotate(camera(ship.frame,view.cam),0,0,(pinch.angle-current.angle)/rad)
        ship.frame=camera(axes,[0,2,1,3,5,4][view.cam])
        pinch.angle=current.angle
        return
      }
    }
    if(!drag||!canvas.hasPointerCapture(e.pointerId))return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<3)return
    const axes=camera(ship.frame,view.cam)
    const result=rotate(axes,-dx/view.k/rad,dy/view.k/rad,0)
    ship.frame=camera(result,[0,2,1,3,5,4][view.cam])
    drag={x:e.clientX,y:e.clientY,moved:true}
    dirty=true
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    fingers.delete(e.pointerId)
    if(fingers.size<2)pinch=null
    drag=null
  }
  canvas.onpointerup=e=>{
    fingers.delete(e.pointerId)
    if(fingers.size<2)pinch=null
    if(drag&&!drag.moved){
      if(!immersive)pick(view,e.offsetX,e.offsetY)
      else if(e.pointerType==='touch'){
        if(e.timeStamp-lastTap<380)toggleSky()
        lastTap=e.timeStamp
      }
    }
    drag=null
  }
  canvas.ondblclick=()=>{if(immersive)toggleSky()}
  new ResizeObserver(()=>dirty=true).observe(canvas)
  return view
})
function setCam(view,index){
  const other=views.find(v=>v.cam===index)
  if(other)other.select.selectedIndex=other.cam=view.cam
  view.select.selectedIndex=view.cam=index
  dirty=true
}
function toggleLayout(){
  const single=$('#windows').classList.toggle('single')
  $('#layout').innerHTML=icon('layout')+(single?'1 вид':'3 вида')
  $('#layout').title=single?'Показать три вида':'Оставить основной вид'
  dirty=true
}
$('#layout').onclick=toggleLayout
$('#limit').onchange=()=>dirty=true
function setSky(value){
  immersive=value
  document.body.classList.toggle('immersive',value)
  if(value){
    document.activeElement.blur()
    play(true)
  }
  dirty=true
}
async function toggleSky(){
  if(immersive){
    setSky(false)
    if(document.fullscreenElement===views[0].canvas)await document.exitFullscreen()
    return
  }
  setSky(true)
  // Keep the borderless viewport if the host blocks native fullscreen.
  try{await views[0].canvas.requestFullscreen?.()}catch{}
}
document.addEventListener('fullscreenchange',()=>{
  if(immersive&&!document.fullscreenElement)setSky(false)
})
function setLayers(state){
  Object.assign(layers,state)
  for(const key in layers){
    const button=$('#'+key)
    button.classList.toggle('active',layers[key])
    button.setAttribute('aria-pressed',layers[key])
    button.onclick=()=>setLayers({[key]:!layers[key]})
  }
  dirty=true
}
const atlas=[...new Map(groups.map(g=>[g.id,g])).values()].sort((a,b)=>a.name.localeCompare(b.name,'ru'))
for(const g of atlas)$('#find').add(new Option(g.name,g.id))
$('#find').onchange=e=>{
  const g=atlas.find(g=>g.id===e.target.value)
  highlight=g?.id||''
  if(!g){dirty=true;return}
  stop()
  setCam(views[0],0)
  const points=groups.filter(x=>x.id===g.id).flatMap(x=>x.lines.flat())
  const center=unit(points.reduce(add))
  ship.frame=face(center)
  const radius=Math.max(...points.map(p=>angle(center,p)))
  const {clientWidth:w,clientHeight:h}=views[0].canvas
  views[0].zoom(Math.max(48,2*Math.atan(Math.tan(Math.min(80,radius+4)*rad)*Math.max(1,w/h))/rad))
}

const axes=[
  ['Рыскание','A','D','влево','вправо'],
  ['Тангаж','S','W','вниз','вверх'],
  ['Крен','Q','E','влево','вправо'],
  ['Скорость','Z','X','назад','вперёд']
]
const sliders=axes.map(([title,left,right,min,max],i)=>{
  const el=document.createElement('div')
  el.className='axis'
  const limit=i===3?100:30
  el.innerHTML=`<label for="axis${i}">${title}<output></output></label>
    <input id="axis${i}" type="range" min="${-limit}" max="${limit}" step="${i===3?1:.1}" value="0">
    <div class="ends"><div><kbd>${left}</kbd> <span>${min}</span></div><div><span>${max}</span> <kbd>${right}</kbd></div></div>`
  $('#axes').append(el)
  const input=el.querySelector('input')
  input.oninput=()=>setRate(i,+input.value)
  input.ondblclick=()=>setRate(i,0)
  return {input,output:el.querySelector('output'),limit}
})
function setRate(i,value){
  const {input,output,limit}=sliders[i]
  rates[i]=value
  input.value=value
  output.textContent=(value>0?'+':'')+(i===3?value+' км/с':value.toFixed(1)+'°/с')
  const end=50+50*value/limit
  input.style.background=`linear-gradient(90deg,#37465b ${Math.min(50,end)}%,var(--accent) 0 ${Math.max(50,end)}%,#37465b 0)`
}
function stop(){
  keys.clear()
  sliders.forEach((_,i)=>setRate(i,0))
  dirty=true
}
function play(value){
  running=value
  document.body.classList.toggle('running',value)
  $('#play').innerHTML=value?icon('pause')+'Пауза':icon('play')+'Старт'
}
$('#stop').onclick=stop
$('#play').onclick=()=>play(!running)
function reset(){
  stop();play(false)
  Object.assign(ship,{position:[0,0,0],path:0,time:0,frame:face(direction(84,1))})
  views.forEach((v,i)=>{v.select.selectedIndex=v.cam=i;v.zoom(i?95:82)})
  $('#find').value=highlight=''
  setRate(0,1)
  telemetry()
}
$('#reset').onclick=()=>mission?newMission():reset()
window.onkeydown=e=>{
  if($('#info').open||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='KeyF'||(immersive&&e.code==='Escape')){
    e.preventDefault()
    if(!e.repeat)toggleSky()
    return
  }
  if(e.target.tagName==='SELECT')return
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){
    e.preventDefault()
    if(!e.repeat)play(!running)
  }
  if(e.code==='KeyR')stop()
  keys.add(e.code)
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>keys.clear()
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){keys.clear();play(false)}
})
function telemetry(){
  const seconds=Math.floor(ship.time)
  $('time').textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
  $('#position').textContent='Путь: '+ship.path.toLocaleString('ru',{maximumFractionDigits:1})+' км'
}
function info(title,content){
  play(false)
  keys.clear()
  $('article').innerHTML=`<h2>${title}</h2>${content}`
  $('#info').showModal()
}
$('#position').onclick=()=>info('Положение от точки старта',`<p>${ship.position.map((x,i)=>'XYZ'[i]+': '+x.toFixed(2)+' км').join('<br>')}</p>
  <p>Удаление: ${Math.hypot(...ship.position).toFixed(2)} км. X направлена к RA 0 ч, Y — к RA 6 ч на экваторе, Z — к северному полюсу мира.</p>
  Скорость задана вдоль носа корабля. Звёзды считаются бесконечно далёкими: перелёт меняет положение, но не рисунок неба. Координаты рассчитаны по движению, а не по звёздам.`)
$('#help').onclick=()=>info('Звёздная навигация',`
  <p><b>F</b> — чистое небо на весь экран. Основной иллюминатор показывает только звёзды, полёт запускается с заданными скоростями. Выход — Esc, F или двойной щелчок.</p>
  <p><b>Старт</b> включает вращение и полёт. Ползунки задают постоянные скорости. R обнуляет их. Пробел — пуск или пауза вне кнопок и списков.</p>
  <p>Тяните небо в любом окне. Колесо меняет горизонтальный угол обзора. Щелчок по звезде открывает её карточку. Выбор созвездия направляет нос к его фигуре.</p>
  <p><b>Свой курс</b> запоминает направление носа и верх корабля до перезагрузки страницы, затем сбивает ориентацию. Восстановите её по звёздам. Подсказка покажет, куда повернуть.</p>
  <p><b>A/D</b> — поворот, <b>W/S</b> — тангаж, <b>Q/E</b> — крен. Удерживайте Shift для точного наведения. Ручные повороты доступны и на паузе. <b>Z/X</b> — ход назад и вперёд при запущенном полёте.</p>
  <p>RA — прямое восхождение центра окна в часах, DEC — склонение. Ноль крена означает, что север неба сверху в носовом окне. Положение корабля — по кнопке «Путь».</p>
  <p><b>До 6,5ᵐ</b> — ориентир для тёмного неба без оптики. Уменьшите предел, чтобы скрыть слабые звёзды. Яркость рассчитана по звёздным величинам и сжата для экрана. Атмосфера и рассеянный свет Млечного Пути не моделируются.</p>
  <p><b>Метки</b> обводят звёзды фигуры выбранного созвездия или всех фигур, если ничего не выбрано. В полноэкранном режиме все подсказки скрыты.</p>
  <p>На сенсорном экране ведите одним пальцем для поворота, двумя меняйте масштаб и вращайте вид. Двойное касание возвращает интерфейс из чистого неба.</p>
  <details><summary>Конфиденциальность</summary><p>StarMap работает без аккаунта, рекламы и аналитики. Тренажёр не отправляет разработчику данные о вас и ваших занятиях. Курс и состояние полёта хранятся в памяти до перезапуска. Покупку и возвраты обрабатывает магазин по своим правилам.</p></details>
  <details><summary>Источники и лицензии</summary><p>D3-Celestial 0.7.35 · XHIP (Anderson & Francis, 2012) · границы Davenhall & Leggett (1989) · IAU · переводы Stellarium и Wikipedia. Данные отобраны и преобразованы для StarMap. Учебный симулятор, не для реальной навигации.</p><pre id="notices"></pre></details>`)
$('#help').addEventListener('click',()=>$('#notices').textContent=notices)

function pick(view,x,y){
  let nearest=null, best=14
  for(const p of view.visible){
    const score=Math.hypot(p.x-x,p.y-y)+Math.max(0,p.star.mag)*.8
    if(score<best){best=score;nearest=p.star}
  }
  if(!nearest)return
  const g=atlas.find(g=>g.id===nearest.id)
  if(mission&&!mission.course&&!mission.done){
    if(nearest.id===mission.group.id)finish('Верно! '+mission.group.name+' · '+(nearest.name||'HIP '+nearest.hip))
    else $('#task').innerHTML=mission.text+'<br>Это '+(g?.name||'звезда без обозначения созвездия')+'. Попробуйте ещё.'
    return
  }
  const [a,d]=coords(nearest.v)
  info(nearest.name||'HIP '+nearest.hip,`<p>${g?.name||''} · HIP ${nearest.hip}</p>
    RA ${(a/15).toFixed(3)} ч · DEC ${d.toFixed(2)}°<br>Звёздная величина: ${nearest.mag}`)
}
function mode(training){
  $('#train').classList.toggle('active',training)
  $('#explore').classList.toggle('active',!training)
  $('#mission').hidden=!training
  $('#capture').hidden=training
  $('.finder').hidden=training
  if(training){
    savedLayers={...layers}
    newMission()
  }else{
    mission=null;highlight=''
    stop();play(false);setLayers(savedLayers)
  }
}
$('#train').onclick=()=>{if(!mission)mode(true)}
$('#capture').onclick=()=>{
  savedFrame=ship.frame
  $('#exercise').options[2].disabled=false
  $('#exercise').selectedIndex=2
  mode(true)
}
$('#explore').onclick=()=>{if(mission)mode(false)}
$('#exercise').onchange=$('#next').onclick=newMission
function newMission(){
  reset();stop()
  setLayers(cleanSky)
  const course=$('#exercise').selectedIndex!==0
  const custom=$('#exercise').selectedIndex===2
  const choices=stars.filter(s=>s.mag<1.6&&s.name&&s.id&&s.id!==mission?.group.id)
  const star=choices[Math.floor(Math.random()*choices.length)]
  const group=atlas.find(g=>g.id===star.id)
  const goal=custom?savedFrame:face(star.v)
  const text=custom?'Верните <b>нос и верх</b> корабля в запомненное положение. Допуск 3°.'
    :course?`Наведите нос на <b>${star.name}</b> (${group.name}), север вверх. Допуск 3°.`
    :`Найдите <b>${group.name}</b> и нажмите на звезду этого созвездия.`
  mission={course,group:custom?{id:''}:group,goal,text}
  $('#task').innerHTML=text
  $('#hint').disabled=false
  ship.frame=rotate(rotate(goal,0,0,Math.random()*180-90),Math.random()<.5?-52:52,Math.random()*24-12,0)
  setRate(0,1);play(true)
}
$('#hint').onclick=()=>{
  mission.hint=true
  highlight=mission.group.id
  setLayers({labels:true,markers:!!highlight})
}
function finish(text){
  mission.done=true;stop();play(false)
  $('#task').innerHTML='<b>'+text+'</b>'
  $('#hint').disabled=true
  highlight=mission.group.id
  setLayers({labels:true,lines:true})
}
function checkMission(){
  const {goal,course,hint,text}=mission
  const [f,r,u]=ship.frame
  const error=angle(f,goal[0]),upError=angle(u,goal[2])
  if(course&&error<=3&&upError<=3){finish('Курс восстановлен! Нос: '+error.toFixed(1)+'°, верх: '+upError.toFixed(1)+'°');return}
  if(!hint)return
  const yaw=Math.atan2(dot(r,goal[0]),dot(f,goal[0]))/rad
  const pitch=Math.asin(Math.min(1,Math.max(-1,dot(u,goal[0]))))/rad
  const roll=Math.atan2(dot(r,goal[2]),dot(u,goal[2]))/rad
  const guide=error>3?`От носа: ${yaw>0?'вправо':'влево'} ${Math.abs(yaw).toFixed(1)}°, ${pitch>0?'вверх':'вниз'} ${Math.abs(pitch).toFixed(1)}°`
    :course?`Крен: ${roll>0?'E':'Q'} ${Math.abs(roll).toFixed(1)}°`:'Цель в центре носового окна'
  $('#task').innerHTML=text+'<br>'+guide
}
let last=performance.now(),lastUpdate=0
function tick(now){
  const dt=Math.min(.1,(now-last)/1000)
  last=now
  const precision=keys.has('ShiftLeft')||keys.has('ShiftRight')
  const speeds=axes.map(([,left,right],i)=>{
    const sign=Number(keys.has('Key'+right))-Number(keys.has('Key'+left))
    if(sign&&(running||i<3))return sign*(i===3?50:precision?2:20)
    return running?rates[i]:0
  })
  const turning=speeds.slice(0,3).some(Boolean)
  if(running)advance(ship,dt,speeds)
  else if(turning)ship.frame=rotate(ship.frame,...speeds.slice(0,3).map(v=>v*dt))
  dirty ||= turning
  if(now-lastUpdate>100){
    telemetry()
    if(mission&&!mission.done)checkMission()
    lastUpdate=now
  }
  if(dirty){
    const limit=Number($('#limit').value)
    if(immersive)paint(views[0],ship.frame,cleanSky,'',limit)
    else for(const v of views)paint(v,ship.frame,layers,highlight,limit)
    dirty=false
  }
  requestAnimationFrame(tick)
}
setLayers(layers)
reset()
requestAnimationFrame(tick)
