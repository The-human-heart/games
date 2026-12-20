const {app,BrowserWindow,session,Menu} = require('electron')
const path = require('node:path')

function openTrainer(){
  const win=new BrowserWindow({
    width:1440,height:900,minWidth:850,minHeight:600,
    backgroundColor:'#080e18',icon:path.join(__dirname,'art/icon.png'),
    webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,devTools:!app.isPackaged}
  })
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',event=>event.preventDefault())
  win.webContents.on('before-input-event',(event,key)=>{
    if(key.type==='keyDown'&&key.key==='F11'&&!key.isAutoRepeat){
      event.preventDefault()
      win.setFullScreen(!win.isFullScreen())
    }
  })
  const personal=!app.isPackaged&&process.argv.includes('--personal')
  win.loadFile(path.join(__dirname,personal?'index.html':'www/index.html'))
}
app.whenReady().then(()=>{
  if(process.platform!=='darwin')Menu.setApplicationMenu(null)
  session.defaultSession.setPermissionRequestHandler((_,permission,callback)=>callback(permission==='fullscreen'))
  openTrainer()
  app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)openTrainer()})
})
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()})
