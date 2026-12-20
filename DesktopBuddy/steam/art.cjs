const {app,BrowserWindow}=require('electron')
const fs=require('node:fs')
const path=require('node:path')

// Reuse the shipped sprites and landscape, without touching the player's save.
async function paint(){
  await document.fonts.load('64px "Press Start 2P"','Desktop Buddy')
  const pet=document.createElement('canvas')
  pet.width=44;pet.height=42
  cat(pet,1,false,700,true,0)
  const pictures={}
  for(const [name,w,h] of [
    ['icon',512,512],['header',920,430],['small',462,174],['main',1232,706],
    ['vertical',748,896],['library',600,900],['hero',3840,1240],['logo',1280,540]
  ]){
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const c=canvas.getContext('2d')
    c.imageSmoothingEnabled=false
    const portrait=h>w
    if(name==='icon'){
      c.drawImage(pet,-30,10,560,535)
    }else{
      if(name!=='logo'){
        const scale=Math.max(w/360,h/168)
        c.drawImage(document.querySelector('#world'),(w-scale*360)/2,(h-scale*168)*.58,scale*360,scale*168)
        const size=name==='hero'?h*.66:portrait?w*.84:Math.min(w*.43,h*.96)
        c.drawImage(pet,w*(portrait?.5:name==='hero'?.54:.78)-size/2,h*(portrait?.87:.94)-size*.95,size,size*.95)
      }
      if(name!=='hero'){
        const width=w*(name==='logo'?.93:portrait?.86:.52)
        const x=w*(portrait||name==='logo'?.5:.315)
        const y=h*(portrait?.25:.5)
        c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
        for(const [text,dy,color] of [['Desktop',-.55,'#fff6d9'],['Buddy',.75,'#ffcf66']]){
          const size=Math.round(width/(text==='Desktop'?7:5.4))
          c.font=`${size}px "Press Start 2P"`
          const baseline=y+dy*width/7
          c.strokeStyle='#211733';c.lineWidth=size*.2
          c.strokeText(text,x,baseline+size*.09)
          c.strokeText(text,x,baseline)
          c.fillStyle=color;c.fillText(text,x,baseline)
        }
      }
    }
    pictures[name]=canvas.toDataURL().split(',')[1]
  }
  return pictures
}
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,webPreferences:{partition:'art'}})
  await win.loadFile(path.join(__dirname,'../index.html'))
  const images=await win.webContents.executeJavaScript(`(${paint.toString()})()`)
  fs.mkdirSync('steam/assets',{recursive:true})
  for(const [name,bytes] of Object.entries(images)){
    fs.writeFileSync(name==='icon'?'icon.png':`steam/assets/${name}.png`,Buffer.from(bytes,'base64'))
  }
  fs.copyFileSync('steam/assets/header.png','steam/assets/library-header.png')
  app.quit()
}).catch(err=>{console.error(err);app.exit(1)})
