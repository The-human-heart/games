const fs=require('node:fs')
const path=require('node:path')
const {version}=require('../package.json')
const args=process.argv.slice(2)
const upload=args.at(-1)==='--upload-config'
if(upload)args.pop()
if(args.length<2 || args.length>3 || new Set(args).size!==args.length ||
    args.some(v=>!/^[1-9]\d*$/.test(v)||Number(v)>4294967295)){
  throw Error('npm run steam:vdf -- APP_ID WINDOWS_DEPOT_ID [LINUX_DEPOT_ID] [--upload-config]')
}
const [app,win,linux]=args
const root=path.resolve(__dirname,'../dist')
const builds=[[win,'win-unpacked','DesktopBuddy.exe']]
if(linux)builds.push([linux,'linux-unpacked','desktop-buddy'])
const depots=builds.map(([id,dir,exe])=>{
  for(const file of [exe,'resources/app.asar','licenses/Electron.txt','licenses/Rubik.txt','licenses/PressStart2P.txt']){
    fs.accessSync(path.join(root,dir,file))
  }
  return `    "${id}"
    {
      "FileMapping"
      {
        "LocalPath" "${dir}/*"
        "DepotPath" "."
        "Recursive" "1"
      }
    }`
}).join('\n')
fs.mkdirSync(path.join(root,'steam-cache'),{recursive:true})
const output=path.join(root,upload?'upload.vdf':'preview.vdf')
fs.writeFileSync(output,`"AppBuild"
{
  "AppID" "${app}"
  "Desc" "Desktop Buddy ${version}"
  "Preview" "${upload?0:1}"
  "ContentRoot" "."
  "BuildOutput" "steam-cache"
  "Depots"
  {
${depots}
  }
}
`)
console.log(output)
