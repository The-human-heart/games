const fs=require('node:fs')
const assert=require('node:assert/strict')
const asar=require('@electron/asar')
const web=fs.readdirSync('www')
for(const file of web){
  const source=fs.readFileSync(`www/${file}`)
  assert(!/\p{Script=Cyrillic}/u.test(source.toString()),`Unexpected Russian text in ${file}`)
  for(const folder of ['ios/App/App/public','android/app/src/main/assets/public'])
    assert(source.equals(fs.readFileSync(`${folder}/${file}`)),`${folder}/${file} needs sync`)
}
assert(fs.readFileSync('index.html','utf8').includes('lang="ru"'))
assert(fs.readFileSync('www/index.html','utf8').includes('lang="en"'))
assert(fs.readFileSync('www/sky.js','utf8').includes('Ursa Major'))
assert(fs.readFileSync('sky.js','utf8').includes('Большая Медведица'))
console.log('Mobile resources match the English web build; personal version is Russian')
for(const target of process.argv.slice(2)){
  const mac=target.startsWith('darwin')
  const root=`release/steam/StarMap-${target}/`+(mac?'StarMap.app/Contents/':'')
  const binary=root+(mac?'MacOS/StarMap':target.startsWith('win32')?'StarMap.exe':'StarMap')
  fs.accessSync(binary,fs.constants.R_OK)
  const archive=root+(mac?'Resources':'resources')+'/app.asar'
  for(const file of ['desktop.cjs','art/icon.png',...web.map(f=>'www/'+f)])
    assert(fs.readFileSync(file).equals(asar.extractFile(archive,file)),`${target}: stale ${file}`)
  console.log(`${target}: executable and offline package present, files match`)
}
