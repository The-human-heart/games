// Regenerate with node catalog.cjs after installing d3-celestial@0.7.35.
const fs = require('node:fs')
const data = name => require(`d3-celestial/data/${name}.json`)
const names = data('starnames')
const english=process.argv.includes('--en')
// Cross the local meridian from the north pole, unwrapping edges at ±180°.
const bounds = data('constellations.bounds').features
const ids = new Set(bounds.map(g=>g.id))
function constellation([ra,dec]){
  return bounds.find(({id,geometry})=>{
    let inside=id==='UMi'
    const path=geometry.coordinates[0]
    for(let i=1;i<path.length;i++){
      const [a,y]=path[i-1], [b,z]=path[i]
      const dx=(b-a+540)%360-180, x=(ra-a+540)%360-180
      if((x<0)!==(x<dx) && y+(z-y)*x/dx>dec)inside=!inside
    }
    return inside
  })?.id
}
const stars = data('stars.8').features.filter(s => s.properties.mag <= 7.4)
  .sort((a,b) => a.properties.mag - b.properties.mag)
  .map(({geometry,properties,id}) => {
    const n = names[id]
    const group=ids.has(n?.c) ? n.c : constellation(geometry.coordinates)
    if(!group)throw Error(`Missing constellation for HIP ${id}`)
    const name=english?n?.name:n?.ru||n?.name
    return [...geometry.coordinates, properties.mag, Number(properties.bv), name||'', group, id]
  })
const lines = data('constellations.lines').features
const groups = data('constellations').features.map(({id,properties},i) => {
  if (lines[i].id !== id) throw Error(id)
  // Use standard astronomical names: Ursa Major, not the Big Dipper asterism.
  const label=english?properties.name:properties.ru
  return [id,label.replace(/\s/g,' '),lines[i].geometry.coordinates]
})
fs.writeFileSync(english?'www/sky.js':'sky.js',`const catalog=${JSON.stringify({stars,groups})};\n`)
if(!english)fs.copyFileSync('node_modules/d3-celestial/LICENSE','LICENSE-celestial.txt')
console.log(`${english?'EN':'RU'}: ${stars.length} stars`)
