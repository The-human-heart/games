const fs = require('node:fs')
const translate=require('./en.cjs')
const {execFileSync}=require('node:child_process')
const {Script}=require('node:vm')
const {webDir} = require('../capacitor.config.json')
const licenses=['LICENSE-celestial.txt',...['core','android','ios'].map(n=>`node_modules/@capacitor/${n}/LICENSE`)]
const text=licenses.map(file=>`${file}\n${fs.readFileSync(file,'utf8')}`).join('\n\n')
fs.writeFileSync('notices.js',`const notices=${JSON.stringify(text)};\n`)
// Only public, offline assets belong in the installed application.
const files = ['index.html','style.css','app.js','flight.js','render.js','sky.js','notices.js','LICENSE-celestial.txt']
if(webDir!=='www')throw Error('Unexpected staging directory')
fs.rmSync(webDir,{recursive:true,force:true})
fs.mkdirSync(webDir)
execFileSync(process.execPath,['catalog.cjs','--en'],{stdio:'inherit'})
for(const file of files){
  const output=`${webDir}/${file}`
  const source=fs.readFileSync(file==='sky.js'?output:file,'utf8')
  const content=['index.html','app.js','render.js'].includes(file)?translate(source):source
  const leftover=content.match(/.{0,30}\p{Script=Cyrillic}.{0,50}/u)
  if(leftover)throw Error(`${file}: missing English translation: ${leftover[0]}`)
  if(file.endsWith('.js'))new Script(content,{filename:file})
  if(file!=='sky.js')fs.writeFileSync(output,content)
}
