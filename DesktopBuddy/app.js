const sprites={
  paw:['.pp...pp.', '.pp...pp.', '....p....','pp.ppp.pp','ppppppppp','..ppppp..','.ppppppp.','.ppp.ppp.'],
  coin:['..ooooo..','.oyyyyyo.','oywwyyyyo','oywyooyyo','oyyyoyyyo','oyyyoyyyo','oyyyyyyyo','.ooooooo.','..ddddd..'],
  fish:['.....bbb...','...bwwwwb..','..bwwbbbbb.','bbbbbwbkbbb','.bbbbbbbbbb','.baaaaaaaab','aa.aaaaaaa.','....aaaa...','.....aa....'],
  ball:['...rrr...','.rrwwwrr.','.rwwbbbr.','rwwbbbbbR','rwbbwwbbR','rwbbwwbbR','.rbbbbbR.','.RRbbbRR.','...RRR...'],
  moon:['...yy...w','..yw...www','.yww....w','yyww.....','yyww.....','yywww....','.yywwwwwy','.oyyyyyy.','..ooooo..'],
  bag:['...ooo...','..o...o..','..o...o..','ywwwwwwwy','yoyyyyyoy','yyyyyyyyy','yyyoooyyy','oyyyyyyyo','ooooooooo'],
  shirt:['.vv...vv.','vvvwwwwvv','vvvvvvvvv','vVvvvvvVv','..vvvvv..','..vvwvv..','..vvvvv..','..VVVVV..'],
  heart:['.rr...rr.','rwrr.rrrr','rwrrrrrrr','rrrrrrrrr','.rrrrrrR.','..rrrRR..','...rRR...','....R....'],
  star:['....y....','...yyy...','...ywy...','yyyyyyyyy','.yyyyyyy.','..yyyyy..','..yyoyy..','.yyo.oyy.','.yo...oy.'],
  bolt:['....bbb..','...bbb...','..bbb....','.bbbbbbb.','...bbbb..','...bbb...','..bbb....','..bb.....','.b.......']
}
const colors={p:'#bdabff',y:'#ffd360',w:'#fff6da',o:'#ed912f',d:'#a95829',r:'#ff758e',R:'#d44374',a:'#508dcc',b:'#77d8ff',v:'#c4a2ff',V:'#895bcb',k:'#25172c'}
function icons(){
  document.querySelectorAll('i[data-icon]').forEach(el=>{
    const map=sprites[el.dataset.icon], canvas=document.createElement('canvas')
    canvas.width=map[0].length;canvas.height=map.length
    const draw=brush(canvas)
    map.forEach((row,y)=>[...row].forEach((c,x)=>{if(colors[c])draw(x,y,1,1,colors[c])}))
    el.replaceChildren(canvas)
  })
}
const stats=['Сытость','Настроение','Энергия']
const hats=['Без аксессуара','Росток','Бант','Корона']
const prices=[0,0,35,120]
const state=JSON.parse(localStorage.getItem('buddy')||'null')??{
  name:'Моти',values:[80,90,70],xp:0,coins:50,owned:[0,1],hat:1,
  sleep:false,sound:true,last:Date.now(),petAt:0
}
const pet=$('#pet'), dialog=$('dialog'), content=$('#content')
let joy=0,look=0,away=false,audio,timeout
const send=cmd=>window.desktop?.(cmd)
function chime(){
  if(!state.sound)return
  audio??=new AudioContext()
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
  o.type='triangle';o.frequency.value=540;o.frequency.setValueAtTime(810,t+.06)
  g.gain.value=.09;g.gain.exponentialRampToValueAtTime(.001,t+.23)
  o.connect(g).connect(audio.destination);o.start();o.stop(t+.23)
}
$('#stats').innerHTML=stats.map((title,i)=>`<div><i data-icon="${['heart','star','bolt'][i]}"></i>${title}<span></span><div class="meter"><div></div></div></div>`).join('')
icons()
function restingMessage(){
  $('output').classList.toggle('heart',!state.sleep)
  $('output').textContent=state.sleep?'Z z z':'♥'
}
function render(){
  localStorage.setItem('buddy',JSON.stringify(state))
  $('#name').textContent=state.name
  $('#level').textContent=`Ур. ${1+Math.floor(state.xp/100)}`
  $('#xp div').style.width=state.xp%100+'%'
  $('#xp').title=`Опыт: ${state.xp%100} / 100`
  $('#coins span').textContent=state.coins
  $('#sleep span').textContent=state.sleep?'Разбудить':'Уложить'
  $('#sound').innerHTML=`<svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"><path d="M3 9h4l5-5v16l-5-5H3Z M16 8${state.sound?'q4 4 0 8 M19 5q7 7 0 14':'l6 8m0-8-6 8'}"/></svg>`
  $('#sound').title=state.sound?'Выключить звук':'Включить звук'
  state.values.forEach((v,i)=>{
    const row=$('#stats').children[i]
    row.querySelector('span').textContent=v+'%'
    row.querySelector('.meter div').style.width=v+'%'
  })
  send(state.sleep?'sleep':'awake')
  restingMessage()
}
function tick(){
  const minutes=Math.floor((Date.now()-state.last)/60000)
  if(minutes<1)return
  state.last+=minutes*60000
  state.values=state.values.map((v,i)=>Math.min(100,Math.max(0,v+minutes*[-1,-1,state.sleep?5:-1][i])))
  state.coins+=Math.min(minutes,120)
  render()
}
function say(text,happy=true){
  if(happy) joy=performance.now()+850
  clearTimeout(timeout)
  $('output').classList.remove('heart')
  $('output').classList.add('message')
  $('output').textContent=text
  timeout=setTimeout(()=>{$('output').classList.remove('message');restingMessage()},1700)
  chime()
}
function reward(amount,text){
  const up=state.xp%100+amount>=100
  state.xp+=amount
  if(up)state.coins+=20
  render()
  say(up?'Новый уровень! +20 монет':`${text} +${amount} XP`)
}
$('#feed').onclick=()=>{
  if(state.sleep)return say('Я сплю…',false)
  if(state.values[0]===100)return say('Я сыт!')
  state.values[0]=Math.min(100,state.values[0]+25)
  reward(5,'Ням!')
}
$('#play').onclick=()=>{
  if(state.sleep || state.values[2]<10)return say('Хочу поспать',false)
  if(state.values[0]<5)return say('Я проголодался',false)
  state.values[1]=Math.min(100,state.values[1]+20)
  state.values[2]-=10;state.values[0]-=5;state.coins+=3
  progress('play')
  pet.animate([{translate:'0'},{translate:'-60% -15%'},{translate:'50% -26%'},{translate:'0'}],900)
  reward(10,'+3 монеты!')
}
$('#sleep').onclick=()=>{state.sleep=!state.sleep;render();chime()}
function toggle(){
  stopChase()
  away=!away
  document.body.classList.toggle('away',away)
  send(away?'out':'home')
  pet.title=away?'Вернуться домой':'Погладить'
  if(away)say(window.desktop?'ПКМ — меню':'Клик — домой',false)
}
$('#outside').onclick=toggle
pet.onclick=()=>{
  if(dragged)return
  if(away){
    toggle()
    if(ready() && !state.focusEnd)collect()
    return
  }
  if(state.sleep)return say('Мур…',false)
  if(Date.now()-state.petAt<30000)return say('Мур-р-р!')
  state.petAt=Date.now()
  progress('pet')
  state.values[1]=Math.min(100,state.values[1]+5)
  reward(2,'Мур!')
}
document.onpointermove=e=>{
  const rect=pet.getBoundingClientRect()
  look=Math.sign(Math.trunc((e.clientX-rect.x-rect.width/2)/32))
}
function openPanel(title){
  $('h2').textContent=title;content.replaceChildren()
  if(!dialog.open)dialog.showModal()
}
function wardrobe(shop){
  openPanel(shop?'Магазин':'Гардероб')
  hats.forEach((hat,i)=>{
    const owned=state.owned.includes(i)
    if(shop?prices[i]===0:!owned)return
    const btn=document.createElement('button')
    btn.innerHTML=`<canvas width="44" height="42"></canvas>${hat}<span>${shop?(owned?'Куплено':prices[i]+' монет'):(state.hat===i?'Надето':'Надеть')}</span>`
    cat(btn.firstChild,i,false,500,false,0)
    btn.disabled=shop?owned||state.coins<prices[i]:state.hat===i
    btn.onclick=()=>{
      if(shop){state.coins-=prices[i];state.owned.push(i)}
      state.hat=i;render();dialog.close();say('Как я выгляжу?')
    }
    content.append(btn)
  })
  if(shop)content.insertAdjacentHTML('beforeend',`<p>Баланс: ${state.coins} монет. Каждую минуту питомец находит монету. За игру — ещё три.</p>`)
}
$('#shop').onclick=$('#coins').onclick=()=>wardrobe(true)
$('#dress').onclick=()=>wardrobe(false)
$('#settings').onclick=()=>{
  openPanel('Настройки')
  content.innerHTML='<form><label>Имя питомца<input maxlength="10" required pattern=".*\\S.*"></label><button>Сохранить</button></form>'
  $('input').value=state.name
  $('form').onsubmit=e=>{e.preventDefault();state.name=$('input').value.trim();render();dialog.close()}
}
$('#close').onclick=()=>dialog.close()
$('#sound').onclick=()=>{state.sound=!state.sound;render();chime()}
$('#min').onclick=()=>send('min')
$('#quit').onclick=()=>send('quit')
if(window.desktop)document.body.classList.add('desktop')
document.onkeydown=e=>{if(e.key==='Escape'&&away)toggle()}
tick();render()
setInterval(tick,5000)
setInterval(()=>{
  const t=performance.now()
  cat($('#pet canvas'),state.hat,state.sleep,t,t<joy,look,state.xp)
},90)
