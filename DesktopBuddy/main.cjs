const {app, BrowserWindow, ipcMain, screen, Menu} = require('electron')
const path = require('node:path')
const {createRoamer}=require('./roam.cjs')
if(app.isPackaged && !app.requestSingleInstanceLock())app.exit(0)
// Wayland does not support positioning a window at desktop coordinates.
if (process.platform === 'linux' && process.env.DISPLAY) {
  app.commandLine.appendSwitch('ozone-platform','x11')
  // Tiny 2D sprites do not need a GPU context on XWayland.
  app.disableHardwareAcceleration()
}

app.whenReady().then(() => {
  const win = new BrowserWindow({
    icon:path.join(__dirname,'icon.png'),
    width:900, height:680, frame:false, transparent:true, resizable:false,
    show:false, webPreferences:{preload:path.join(__dirname,'preload.cjs')}
  })
  app.on('second-instance',()=>{
    if(win.isMinimized())win.restore()
    if(home)action('home')
    win.show()
  })
  let home, area, roamer, walk, paused, quiet=false, lastFrame, restUntil=0
  let pose='', facing=1,nearSince=0
  function animate(kind,face=facing){
    if(kind===pose && face===facing)return
    pose=kind;facing=face
    win.webContents.send('action','motion',{kind,face})
  }
  let drag, flight, chase=false, menuOpen=false, hovered=false
  const action=id=>win.webContents.send('action',id)
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
  function move(){
    const now=performance.now(),dt=Math.min(60,now-lastFrame)
    lastFrame=now
    if(win.isMinimized() || menuOpen)return
    const [x,y]=win.getPosition(), p=screen.getCursorScreenPoint()
    const left=area.x,right=left+area.width-164,floor=area.y+area.height-170
    const near=hovered || (p.x>=x && p.x<x+164 && p.y>=y && p.y<y+170)
    // A stationary pointer may be in our path. Give time to click, then move on.
    nearSince=near?(nearSince||now):0
    if(drag){
      animate('grab')
      const nx=clamp(p.x-drag.dx,left,right),ny=clamp(p.y-drag.dy,area.y,floor)
      drag.vx=(nx-x)*.65+drag.vx*.35
      drag.vy=(ny-y)*.65+drag.vy*.35
      win.setPosition(nx,ny)
    }else if(flight){
      animate('jump',Math.sign(flight.vx)||facing)
      flight.vy+=1.6
      const nx=clamp(Math.round(x+flight.vx),left,right)
      const ny=clamp(Math.round(y+flight.vy),area.y,floor)
      if(nx===left || nx===right)flight.vx*=-.6
      if(ny===area.y)flight.vy=Math.abs(flight.vy)
      win.setPosition(nx,ny)
      if(ny===floor){
        if(flight.vy<5){
          flight=null;action('land');animate('rest')
          roamer.reset();restUntil=now+2000
        }
        else {flight.vy*=-.43;flight.vx*=.65}
      }
    }else if(chase && !paused){
      const dx=p.x-x-82,dy=p.y-y-105,d=Math.hypot(dx,dy)
      animate('follow',Math.sign(dx)||facing)
      if(d>44)win.setPosition(clamp(x+Math.round(11*dx/d),left,right),clamp(y+Math.round(11*dy/d),area.y,floor))
    }else if((near && now-nearSince<1600) || now<restUntil){
      if(pose!=='perch')animate('rest')
    }else{
      const next=roamer.step(x,y,p,now,dt,paused||quiet)
      animate(next.kind,next.face)
      if(x!==next.x || y!==next.y)win.setPosition(next.x,next.y)
    }
  }
  function mode(outside) {
    clearInterval(walk)
    if (outside && !home) {
      home = win.getBounds()
      area = screen.getDisplayMatching(home).workArea
      roamer=createRoamer(area)
      lastFrame=performance.now()
      restUntil=0
      win.setBounds({width:164,height:170,x:area.x+area.width-180,y:area.y+area.height-170})
      walk=setInterval(move,25)
    } else if (home && !outside) {
      chase=false;drag=flight=null
      hovered=false
      animate('rest')
      win.setBounds(home)
      home=null
    }
    win.setAlwaysOnTop(outside,'floating')
  }
  ipcMain.on('buddy',(_,cmd,data)=>{
    if(home && cmd==='hover')hovered=!!data
    if(home && cmd==='grab' && Number.isFinite(data?.x) && Number.isFinite(data?.y)){
      flight=null
      drag={dx:Math.round(data.x),dy:Math.round(data.y),vx:0,vy:0}
    }
    if(cmd==='drop' && drag){
      flight={vx:clamp(drag.vx,-38,38),vy:clamp(drag.vy,-38,38)}
      drag=null
    }
    if(cmd==='quiet')quiet=!!data
    if(home && cmd==='chase'){
      if(chase && !data && !drag && !flight)flight={vx:0,vy:0}
      chase=!!data
    }
    if(home && cmd==='menu' && !menuOpen){
      menuOpen=true
      const entries=[
        ['home','Вернуться домой'],['chase',chase?'Закончить погоню':'Поймать курсор · 20 сек'],
        ['roam',data.still?'Продолжить прогулку':'Пауза прогулки'],
        ['flip','Сальто'],['dance','Танец'],['feed','Покормить'],['sleep',data.sleep?'Разбудить':'Уложить'],
        ['loot',data.loot?'Открыть сундук':`Сундук через ${data.next}`],
        ['focus',data.timer?`Остановить фокус · ${data.timer}`:'Фокус · 25 минут'],
        ['quests','Задания и эволюция'],['quit','Выйти']
      ]
      Menu.buildFromTemplate(entries.map(([id,label])=>({
        label,enabled:id!=='loot'||data.loot,click:()=>action(id)
      }))).popup({window:win,callback:()=>{menuOpen=false}})
    }
    if(cmd==='out' && !home) mode(true)
    if(cmd==='home' && home) mode(false)
    if(cmd==='sleep' || cmd==='awake') paused=cmd==='sleep'
    if(cmd==='min') win.minimize()
    if(cmd==='quit') app.quit()
  })
  win.webContents.on('did-start-loading',()=>{if(home) mode(false)})
  win.once('ready-to-show',()=>win.show())
  win.on('closed',()=>{clearInterval(walk); app.quit()})
  win.loadFile('index.html').then(()=>{
    if(app.commandLine.hasSwitch('roam') || process.argv.includes('--roam'))action('outside')
  })
})
