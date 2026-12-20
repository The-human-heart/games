// Add application resources when cross-building an unsigned release on Linux.
import fs from 'node:fs'
import {NtExecutable,NtExecutableResource} from 'pe-library'
import {Resource,Data} from 'resedit'
const file='dist/win-unpacked/DesktopBuddy.exe'
const version=JSON.parse(fs.readFileSync('package.json')).version
const exe=NtExecutable.from(fs.readFileSync(file))
const res=NtExecutableResource.from(exe)
const icon=Data.IconFile.from(fs.readFileSync('steam/assets/icon.ico'))
const group=Resource.IconGroupEntry.fromEntries(res.entries)[0]
Resource.IconGroupEntry.replaceIconsForResource(res.entries,group.id,group.lang,icon.icons.map(i=>i.data))
const info=Resource.VersionInfo.fromEntries(res.entries)[0]
info.setFileVersion(version,1033)
info.setProductVersion(version,1033)
info.setStringValues({lang:1033,codepage:1200},{
  ProductName:'Desktop Buddy', FileDescription:'Desktop Buddy',
  OriginalFilename:'DesktopBuddy.exe',InternalName:'DesktopBuddy',CompanyName:''
})
info.outputToResourceEntries(res.entries)
res.outputResource(exe)
fs.writeFileSync(file,Buffer.from(exe.generate()))
