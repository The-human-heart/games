const {packager}=require('@electron/packager')
const fs=require('node:fs')
const path=require('node:path')
const {name,productName,version,main,devDependencies}=require('../package.json')
const platform=process.argv[2]||process.platform
const arch=process.argv[3]||process.arch
if(!['linux','darwin','win32'].includes(platform)||!['x64','arm64'].includes(arch))
  throw Error('Usage: npm run steam -- linux|win32|darwin x64|arm64')
const dir=path.resolve('release/stage')
fs.rmSync(dir,{recursive:true,force:true})
fs.cpSync('www',`${dir}/www`,{recursive:true})
fs.mkdirSync(`${dir}/art`)
fs.copyFileSync('art/icon.png',`${dir}/art/icon.png`)
fs.copyFileSync(main,`${dir}/${main}`)
const author=process.env.STARMAP_PUBLISHER||productName
fs.writeFileSync(`${dir}/package.json`,JSON.stringify({name,productName,version,main,author}))
packager({
  dir,name:productName,platform,arch,appVersion:version,appBundleId:require('../capacitor.config.json').appId,
  electronVersion:devDependencies.electron,prune:false,asar:true,overwrite:true,
  out:'release/steam',icon:path.resolve('art/icon')
}).then(paths=>console.log(paths.join('\n'))).catch(error=>{
  console.error(error.message)
  process.exitCode=1
})
