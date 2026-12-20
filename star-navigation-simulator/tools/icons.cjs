const sharp=require('sharp')
const fs=require('node:fs')
const res='android/app/src/main/res'
const ios='ios/App/App/Assets.xcassets'
const mark=`<g transform="translate(512 512)">
  <ellipse rx="430" ry="162" transform="rotate(-37)" fill="none" stroke="#5ae3d6" stroke-width="28"/>
  <path d="M0-417Q29-33 328 0Q29 32 0 417Q-29 32-328 0Q-29-33 0-417" fill="#ebfffc"/>
  <circle cx="288" cy="-260" r="55" fill="#71f6e0" stroke="#0c1c33" stroke-width="16"/>
  <circle cx="-235" cy="-206" r="21" fill="#a3c8fd"/>
  <circle cx="200" cy="286" r="14" fill="#fff"/>
</g>`
const png=(size,scale=1,transparent=false)=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
<defs><radialGradient id="sky"><stop stop-color="#1a4260"/><stop offset="1" stop-color="#080e18"/></radialGradient></defs>
${transparent?'':'<rect width="1024" height="1024" fill="url(#sky)"/>'}
<g transform="translate(512 512) scale(${scale}) translate(-512 -512)">${mark}</g></svg>`))
  .png()
async function build(){
  fs.mkdirSync('art',{recursive:true})
  const icon=await png(1024).removeAlpha().toBuffer()
  fs.writeFileSync('art/icon.png',icon)
  fs.writeFileSync(`${ios}/AppIcon.appiconset/AppIcon-512@2x.png`,icon)
  await png(512).removeAlpha().toFile('art/play.png')
  const sizes=[16,32,64,128,256,512,1024]
  const images=await Promise.all(sizes.map(n=>png(n).toBuffer()))
  const chunks=images.map((data,i)=>{
    const head=Buffer.alloc(8)
    head.write(['icp4','icp5','icp6','ic07','ic08','ic09','ic10'][i])
    head.writeUInt32BE(data.length+8,4)
    return Buffer.concat([head,data])
  })
  const icns=Buffer.concat([Buffer.alloc(8),...chunks])
  icns.write('icns');icns.writeUInt32BE(icns.length,4)
  fs.writeFileSync('art/icon.icns',icns)
  const win=images.slice(0,5)
  const ico=Buffer.alloc(6+16*win.length)
  ico.writeUInt16LE(1,2);ico.writeUInt16LE(win.length,4)
  let offset=ico.length
  win.forEach((data,i)=>{
    const n=6+i*16
    ico[n]=ico[n+1]=sizes[i]%256
    ico.writeUInt16LE(1,n+4);ico.writeUInt16LE(32,n+6)
    ico.writeUInt32LE(data.length,n+8);ico.writeUInt32LE(offset,n+12)
    offset+=data.length
  })
  fs.writeFileSync('art/icon.ico',Buffer.concat([ico,...win]))
  for(const [suffix,factor] of Object.entries({mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4})){
    const prefix=`${res}/mipmap-${suffix}/ic_launcher`
    await png(108*factor,.63,true).toFile(prefix+'_foreground.png')
    await png(48*factor,.9).toFile(prefix+'.png')
    fs.copyFileSync(prefix+'.png',prefix+'_round.png')
  }
  for(const folder of fs.readdirSync(res).filter(x=>x.startsWith('drawable'))){
    const file=`${res}/${folder}/splash.png`
    if(!fs.existsSync(file))continue
    const {width,height}=await sharp(file).metadata()
    const logo=await png(Math.round(Math.min(width,height)*.3),1,true).toBuffer()
    await sharp({create:{width,height,channels:3,background:'#080e18'}}).composite([{input:logo}]).png().toFile(file)
  }
  const splash=await png(2732,.2).toBuffer()
  for(const file of fs.readdirSync(`${ios}/Splash.imageset`).filter(x=>x.endsWith('.png')))
    fs.writeFileSync(`${ios}/Splash.imageset/${file}`,splash)
}
build()
