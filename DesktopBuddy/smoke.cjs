// Launch a separate profile so smoke tests never spend the player's coins.
const { app } = require('electron')
const { mkdtempSync } = require('node:fs')
const { join } = require('node:path')
const assert = require('node:assert/strict')
const delay = require('node:timers/promises').setTimeout
app.setPath('userData',mkdtempSync(join(app.getPath('temp'),'buddy-test-')))
app.once('browser-window-created',(_,win)=>{
  const run=js=>win.webContents.executeJavaScript(js)
  win.webContents.once('did-finish-load',async()=>{
    try {
      await delay(600)
      assert.equal(await run('document.documentElement.scrollHeight <= innerHeight'),true)
      assert.equal(await run(`(()=>{
        pet.click();$('#feed').click()
        for(let i=0;i<3;i++)$('#play').click()
        state.nextChest=0; update(); $('#treasure').click()
        if(!finished()||ready())return false
        hub()
        if($('.evo').children.length!==3||dialog.scrollHeight>dialog.clientHeight)return false
        $('#claim').click()
        if(!state.daily.claimed)return false
        action('flip');action('dance')
        const before=state.xp
        focus(25);state.focusEnd=Date.now()-1;update();update()
        return state.xp===before+25 && state.xp>=100
      })()`),true)
      await run("$('#outside').click()")
      await delay(500)
      assert.deepEqual(win.getSize(),[164,170])
      assert(win.isAlwaysOnTop())
      const [x]=win.getPosition()
      await delay(500)
      assert.notEqual(win.getPosition()[0],x)
      await run("action('chase')")
      await delay(400)
      await run("stopChase();window.desktop('grab',{x:80,y:80})")
      await delay(150)
      await run("send('drop')")
      const area=require('electron').screen.getDisplayMatching(win.getBounds()).workArea
      const deadline=Date.now()+5000
      while(Date.now()<deadline && win.getPosition()[1]!==area.y+area.height-170)await delay(60)
      await delay(1500)
      assert.equal(win.getPosition()[1],area.y+area.height-170)
      win.focus()
      await delay(150)
      const click=button=>{
        for(const type of ['mouseDown','mouseUp'])
          win.webContents.sendInputEvent({type,x:82,y:108,button,clickCount:1})
      }
      const {Menu}=require('electron')
      let opened=false
      Menu.prototype.popup=({callback})=>{opened=true;callback()}
      click('right')
      await delay(250)
      assert(opened,'Right click must request the pet menu')
      await run('state.nextChest=0')
      click('left')
      await delay(500)
      assert.deepEqual(win.getSize(),[900,680])
      assert(!win.isAlwaysOnTop())
      console.log('Desktop round trip passed')
      app.exit(0)
    } catch(error) {
      console.error(error)
      app.exit(1)
    }
  })
})
require('./main.cjs')
