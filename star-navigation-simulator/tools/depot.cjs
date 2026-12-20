// Generate a local SteamPipe configuration only. Never sign in or upload.
const fs=require('node:fs')
const path=require('node:path')
const [app, depot, target, mode='preview']=process.argv.slice(2)
const id=value=>/^[1-9]\d*$/.test(value)
if(!id(app)||!id(depot)||!['win32-x64','linux-x64','darwin-arm64','darwin-x64'].includes(target)||!['preview','upload'].includes(mode)){
  throw Error('Usage: node tools/depot.cjs APP_ID DEPOT_ID win32-x64|linux-x64|darwin-arm64|darwin-x64 [preview|upload]')
}
const root=path.resolve(`release/steam/StarMap-${target}`)
const binary=target.startsWith('darwin')?'StarMap.app/Contents/MacOS/StarMap':target.startsWith('win32')?'StarMap.exe':'StarMap'
fs.accessSync(path.join(root,binary))
const folder=path.resolve('release/steam-scripts',target)
fs.mkdirSync(path.join(folder,'logs'),{recursive:true})
const vdf=`"AppBuild"
{
  "AppID" "${app}"
  "Desc" "StarMap ${require('../package.json').version} ${target}"
  "Preview" "${mode==='preview'?1:0}"
  "ContentRoot" "${root.replaceAll('\\','/')}"
  "BuildOutput" "${folder.replaceAll('\\','/')}/logs"
  "Depots"
  {
    "${depot}"
    {
      "FileMapping"
      {
        "LocalPath" "*"
        "DepotPath" "."
        "Recursive" "1"
      }
    }
  }
}
`
const output=path.join(folder,`${mode}.vdf`)
fs.writeFileSync(output,vdf)
console.log(output)
