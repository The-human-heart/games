const {contextBridge,ipcRenderer} = require('electron')
contextBridge.exposeInMainWorld('desktop',(cmd,data)=>ipcRenderer.send('buddy',cmd,data))
contextBridge.exposeInMainWorld('onBuddyAction',fn=>ipcRenderer.on('action',(_,id,data)=>fn(id,data)))
