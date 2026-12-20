let dragged=false, pointer, chaseEnd=0
const tasks=[
  ['pet','Погладить питомца',1],
  ['play','Сыграть вместе',3],
  ['loot','Найти сундук',1]
]
const save=()=>localStorage.setItem('buddy',JSON.stringify(state))
const ready=()=>Date.now()>=state.nextChest
const clock=end=>{
  const s=Math.max(0,Math.ceil((end-Date.now())/1000))
  return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`
}
function daily(){
  const day=new Date().toDateString()
  if(day!==state.daily?.day){
    state.daily={day,pet:0,play:0,loot:0,claimed:false}
    save()
  }
}
function progress(id){
  daily()
  state.daily[id]++
}
const finished=()=>tasks.every(([id,,n])=>state.daily[id]>=n)
function collect(){
  if(!ready())return
  const coins=Math.random()<.15?50:10+Math.floor(Math.random()*10)
  state.nextChest=Date.now()+180000
  state.coins+=coins
  progress('loot')
  reward(12,`+${coins} монет`)
  update()
}
function focus(minutes){
  state.duration=minutes
  state.focusEnd=minutes?Date.now()+minutes*60000:0
  if(minutes)stopChase()
  syncRoam()
  save()
  update()
}
function stopChase(){
  chaseEnd=0
  window.desktop?.('chase',false)
}
function trick(id){
  if(state.sleep)return say('Я сплю…',false)
  const frames=id==='flip'
    ? ['rotate(0)','translateY(-12%) rotate(180deg) scale(.76)','rotate(360deg)']
    : ['rotate(0)','rotate(-14deg) translateY(-7%)','rotate(14deg)','rotate(0)']
  $('#pet canvas').animate(frames.map(transform=>({transform})),{
    duration:650,iterations:id==='flip'?1:4,easing:'ease-in-out'
  })
  say(id==='flip'?'Хоп!':'♪ ♫')
}
function syncRoam(){
  window.desktop?.('quiet',!!(state.still || state.focusEnd))
}
function action(id,data){
  switch(id){
    case 'outside':if(!away)toggle();break
    case 'motion':
      pet.dataset.motion=data.kind
      pet.style.setProperty('--face',data.face)
      look=0
      break
    case 'roam':
      state.still=!state.still
      if(state.still)stopChase()
      syncRoam();save()
      say(state.still?'Отдохну':'Побежали!')
      break
    case 'home':if(away)toggle();break
    case 'quests':if(away)toggle();hub();break
    case 'chase':
      if(chaseEnd){stopChase();return}
      if(state.sleep)return say('Сначала разбуди',false)
      if(!away)toggle()
      chaseEnd=Date.now()+20000
      window.desktop?.('chase',true)
      say('Догоню!')
      break
    case 'land':
      $('#pet canvas').animate([{transform:'scale(1.1,.8)'},{transform:'none'}],260)
      break
    case 'dance':case 'flip':trick(id);break
    case 'loot':collect();break
    case 'focus':focus(state.focusEnd?0:25);break
    case 'feed':case 'sleep':case 'quit':$('#'+id).click();break
  }
}
window.onBuddyAction?.(action)
pet.onpointerenter=()=>{if(away)window.desktop?.('hover',true)}
pet.onpointerleave=()=>{if(away)window.desktop?.('hover',false)}
document.oncontextmenu=e=>{
  if(!away||!window.desktop)return
  e.preventDefault()
  window.desktop('menu',{sleep:state.sleep,still:!!state.still,loot:ready(),next:clock(state.nextChest),
    timer:state.focusEnd?clock(state.focusEnd):''})
}
pet.onpointerdown=e=>{
  dragged=false
  if(!away||!window.desktop||e.button!==0)return
  pointer={x:e.clientX,y:e.clientY,startX:e.screenX,startY:e.screenY}
  pet.setPointerCapture(e.pointerId)
}
pet.onpointermove=e=>{
  if(!pointer||dragged||Math.hypot(e.screenX-pointer.startX,e.screenY-pointer.startY)<6)return
  dragged=true
  stopChase()
  window.desktop('grab',pointer)
}
pet.onlostpointercapture=pet.onpointercancel=pet.onpointerup=()=>{
  if(pointer && dragged)send('drop')
  pointer=null
}
$('#sleep').addEventListener('click',stopChase)
$('#treasure').onclick=collect
const paint=brush($('#treasure canvas'))
paint(0,2,18,13,'#351d35');paint(2,0,14,3,'#351d35')
paint(1,3,16,11,'#bc5031');paint(2,1,14,4,'#ff963e')
for(const x of [2,14])paint(x,2,2,12,'#ffce54')
paint(1,6,16,2,'#482535');paint(7,5,4,5,'#ffe777');paint(8,6,2,3,'#6c3928')

function hub(){
  daily()
  openPanel('Приключения')
  dialog.classList.add('adventure')
  content.innerHTML=`
    <div class="evo"></div>
    <div class="choices"><button id="flip">Сальто</button><button id="dance">Танец</button>
    ${window.desktop?'<button id="chase">Погоня</button>':''}</div>
    <h3>Фокус <span id="timer"></span></h3>
    <div class="choices" id="durations"></div>
    <h3>Задания на сегодня</h3>
    ${tasks.map(([id,label,n])=>`<div class="task">${label}<span>${Math.min(state.daily[id],n)} / ${n}</span></div>`).join('')}
    <button id="claim"></button>
    <p id="hint"></p>`
  for(const id of ['flip','dance','chase']){
    const btn=$('#'+id)
    if(btn)btn.onclick=()=>{dialog.close();action(id)}
  }
  $('#claim').onclick=()=>{
    daily()
    if(!finished()||state.daily.claimed)return
    state.daily.claimed=true;state.coins+=30
    dialog.close();reward(30,'+30 монет')
  }
  refreshHub()
  evolution()
}
function refreshHub(){
  if(!dialog.open||!$('#durations'))return
  $('#timer').textContent=state.focusEnd?clock(state.focusEnd):'+1 монета и 1 XP за минуту'
  const options=$('#durations'), active=!!state.focusEnd
  if(options.dataset.active!==String(active)){
    options.dataset.active=String(active)
    options.replaceChildren()
    for(const m of active?[0]:[5,15,25]){
      const b=document.createElement('button')
      b.textContent=m?`${m} мин`:'Отменить сессию'
      b.onclick=()=>{focus(m);dialog.close()}
      options.append(b)
    }
  }
  $('#claim').disabled=state.daily.claimed||!finished()
  $('#claim').textContent=state.daily.claimed?'Награда получена':'Забрать 30 монет и 30 XP'
  $('#hint').textContent=(ready()?'Сундук ждёт в лесу!':`До сундука ${clock(state.nextChest)}.`)
    +(window.desktop?' На рабочем столе перетащи кота или нажми правую кнопку мыши.':'')
}
$('#hub').onclick=hub
dialog.addEventListener('close',()=>dialog.classList.remove('adventure'))
function evolution(){
  const rank=state.xp>=300?2:state.xp>=100?1:0
  const el=$('.evo')
  if(!el||el.dataset.rank===String(rank))return
  el.dataset.rank=String(rank)
  for(const [i,xp] of [0,100,300].entries()){
    const item=document.createElement('div')
    item.classList.toggle('current',rank===i)
    item.innerHTML=`<canvas width="44" height="42"></canvas>${['Котёнок','Крылатый','Звёздный'][i]}<small>${rank===i?'Сейчас':xp+' XP'}</small>`
    cat(item.firstChild,state.hat,false,800,false,0,xp)
    el.append(item)
  }
}
function update(){
  daily()
  if(chaseEnd && Date.now()>=chaseEnd){stopChase();say('Ещё раз?')}
  if(state.focusEnd && Date.now()>=state.focusEnd){
    const bonus=state.duration||25
    state.focusEnd=0
    syncRoam()
    state.coins+=bonus
    reward(bonus,'Перерыв!')
  }
  $('#treasure').hidden=!ready()||!!state.focusEnd
  $('#hub span').textContent=state.focusEnd?clock(state.focusEnd):'Приключения'
  $('#hub').classList.toggle('available',finished()&&!state.daily.claimed)
  if(away && performance.now()>joy && !$('output').matches('.message')){
    if(state.focusEnd||ready()||chaseEnd){
      $('output').classList.remove('heart')
      $('output').textContent=state.focusEnd?clock(state.focusEnd):chaseEnd?'Лови! '+clock(chaseEnd):'★ Сундук!'
    }else restingMessage()
  }
  refreshHub();evolution()
}
state.nextChest??=Date.now()+30000
daily();save();update();syncRoam()
setInterval(update,500)
