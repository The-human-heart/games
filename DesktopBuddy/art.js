const $ = s => document.querySelector(s)
function brush(canvas){
  const ctx=canvas.getContext('2d')
  return (x,y,w,h,color)=>{
    ctx.fillStyle=color
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
}
function landscape(){
  const canvas=$('#world'), ctx=canvas.getContext('2d'), r=brush(canvas)
  let seed=27
  const rand=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n)
  function disk(x,y,a,b,c){
    for(let j=-b;j<=b;j++){
      const w=Math.round(a*Math.sqrt(1-j*j/(b*b)))
      r(x-w,y+j,2*w+1,1,c)
    }
  }
  function glow(x,y,size,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,size)
    g.addColorStop(0,color); g.addColorStop(1,'transparent')
    r(x-size,y-size,size*2,size*2,g)
  }
  const sky=ctx.createLinearGradient(0,0,0,94)
  ;['#292761','#574397','#9861bc','#ed8caa','#ffd598'].forEach((c,i)=>sky.addColorStop(i/4,c))
  r(0,0,360,99,sky)
  for(let i=0;i<130;i++){
    const x=rand(360),y=rand(66)
    r(x,y,1,1,'#ffe9ce99')
    if(i%10===0){r(x-1,y,3,1,'#fff3c4');r(x,y-2,1,5,'#fff3c4')}
  }
  glow(252,36,34,'#ffc48888')
  for(let y=-14;y<=14;y++)for(let x=-14;x<=14;x++)
    if(x*x+y*y<187 && (x-6)**2+(y+5)**2>151)r(252+x,36+y,1,1,'#fff4b2')
  for(let i=0;i<17;i++){
    const x=rand(360),y=36+rand(44)
    for(let k=0;k<7;k++){
      const w=rand(22),h=rand(6)
      r(x+k*5,y-h,w,h+1,'#ffc0b955'); r(x+k*5,y+2,w,1,'#ffbeaa8c')
    }
  }
  function pine(x,y,h,c,light){
    r(x-1,y-h,3,h,c)
    for(let a=0;a<5;a++){
      const top=y-h+Math.floor(a*h*.15)
      for(let j=0;j<h*.29;j++){
        const w=Math.floor(j*(.33+a*.09)+rand(3)*h/95)
        r(x-w,top+j,w*2+1,1,c)
        if(light && rand(3)) r(x+(x<180?w:-w),top+j,rand(3)+1,1,light)
      }
    }
  }
  for(let l=0;l<3;l++){
    const c=['#a369a4','#735597','#493e7a'][l]
    for(let x=0;x<360;x++){
      const h=10+l*2+Math.abs(x-180)*.09+Math.sin(x*.055+l*3)*5+Math.sin(x*.15)*2
      const y=Math.round(93+l*6-h)
      r(x,y,1,100-y,c)
      if(l && !rand(4)) pine(x,y+3,4+rand(11),c)
    }
  }
  const lake=ctx.createLinearGradient(0,95,0,132)
  lake.addColorStop(0,'#e08eae');lake.addColorStop(.4,'#8c6cc1');lake.addColorStop(1,'#494188')
  r(0,95,360,40,lake)
  for(let i=0;i<440;i++){
    const x=rand(360),y=rand(37)
    r(x,95+y,rand(14)+1,1,Math.abs(x-248)<rand(26)?'#ffdb95':'#fbb5df50')
  }
  for(const side of [0,1]){
    for(let i=0;i<32;i++){
      const d=rand(128),x=side?359-d:d
      pine(x,100+rand(6),12+rand(28)*(1-d/145),'#353568')
      r(x,101,10,rand(5)+2,'#353568')
    }
    for(const [d,h] of [[67,65],[45,92],[27,78],[3,129],[88,39]]){
      pine(side?359-d:d,125,h+rand(16),'#201f4a','#3a3468')
    }
    for(let i=0;i<100;i++){
      const d=rand(132),y=106+rand(19)+d*.12,x=side?359-d:d
      disk(x,y,9,7,'#5d4981');disk(x,y+2,10,7,rand(2)?'#30315e':'#22274f')
    }
  }
  for(let x=0;x<360;x++){
    const y=124+Math.round(Math.sin(x*.04)*2)-rand(3)
    r(x,y,1,50,'#191b3d')
    r(x,y,1,17+rand(10),'#28505a')
    r(x,y,1,6+rand(8),'#458574')
    r(x,y,1,rand(6)+1,'#8ab875')
  }
  for(let i=0;i<1100;i++){
    const x=rand(360),y=124+rand(45)
    r(x,y,rand(5)+1,1,y>148?'#363560':'#255365')
    if(rand(4)===0){
      r(x,y-2,1,3,'#499575');r(x+1,y-3,1,2,'#499575')
      if(!rand(3))disk(x,y-3,1,1,['#ffcf70','#fb92be','#ad89fd'][rand(3)])
    }
  }
  // Wooden lamp and hanging lantern
  r(56,68,6,68,'#231936');r(58,70,3,63,'#764453');r(61,69,1,64,'#e39060')
  r(52,71,31,5,'#271b39');r(53,72,29,2,'#ac6358')
  for(let i=0;i<11;i++)r(61+i,84-i,3,3,'#543148')
  r(76,75,1,11,'#231936');r(71,86,11,16,'#241830');r(73,88,7,11,'#ffb441')
  r(69,86,15,2,'#34203d');r(73,84,7,2,'#34203d');r(69,100,15,2,'#34203d')
  glow(76,94,32,'#ff9520b0');r(75,90,3,7,'#fff5b1')
  for(const [x,y,s] of [[303,136,9],[316,139,5],[35,146,6],[96,135,4]]){
    disk(x,y,Math.ceil(s*.44),s,'#ffceac')
    disk(x,y-s,s,Math.ceil(s*.7),'#a03960')
    disk(x,y-s-2,s-1,Math.floor(s*.6),'#fd695c')
    r(x-3,y-s-4,3,3,'#ffefbc');r(x+2,y-s-2,2,2,'#ffefbc')
  }
  for(let i=0;i<40;i++){
    const x=rand(360),y=65+rand(85)
    glow(x,y,6,'#ffbd4555');r(x,y,1,2,'#ffe897')
  }
}

function cat(canvas,hat,sleep,t,joy,look,xp=0){
  const ctx=canvas.getContext('2d'), r=brush(canvas)
  ctx.clearRect(0,0,44,42)
  const ink='#391f36',fur='#fff0cc',shade='#eeb487',ginger='#f78a42',pink='#ff908a'
  function box(x,y,w,h,c,k=1){
    r(x+k,y,w-k*2,h,c);r(x,y+k,w,h-k*2,c)
  }
  box(4,38,37,4,'#17163288',1)
  ctx.save()
  ctx.translate(0,joy?-3:0)
  if(xp>=100){
    for(let side=0;side<2;side++){
      const lift=Math.round(Math.sin(t/210)*2)
      for(let j=0;j<3;j++){
        const x=side?32:1+j*2,y=21+j*4+lift
        box(x,y,11-j*2,6,ink)
        box(x+1,y+1,9-j*2,4,xp>=300?'#ffce52':'#8cbbff')
        r(x+1,y+1,8-j*2,2,'#fff7da')
      }
    }
  }
  if(xp>=300){
    for(let i=0;i<5;i++){
      const x=21+Math.cos(t/900+i*1.26)*19,y=18+Math.sin(t/900+i*1.26)*15
      r(x-1,y,3,1,'#ffdc63');r(x,y-1,1,3,'#fff6bb')
    }
  }
  const wave=Math.round(Math.sin(t/480)*2)
  for(let i=0;i<2;i++){
    const c=i?ginger:ink
    box(29+i,33+i,12-2*i,6-2*i,c)
    box(36+i,26+wave+i,7-2*i,11-wave-2*i,c,2)
  }
  r(37,28+wave,5,3,fur)
  box(9,23,25,17,ink,4);box(10,24,23,15,shade,4);box(12,25,18,13,fur,3)
  for(const x of [11,24]){
    box(x,36,8,5,ink);box(x+1,36,6,4,fur)
  }
  box(9,28,24,5,ink);box(10,29,22,3,'#da364e');r(13,32,5,4,'#d63845')
  box(19,31,5,5,ink);box(20,32,3,3,'#ffce48')
  ctx.translate(0,sleep?4:Math.round(Math.sin(t/430)*.7))
  for(const x of [7,25]){
    for(let j=0;j<10;j++){
      const dx=x===7?0:9-j
      r(x+dx,7+j,3+j,1,ink)
      if(j)r(x+dx+1,7+j,1+j,1,ginger)
      if(j>=4)r(x+dx+2,7+j,j-3,1,pink)
    }
  }
  box(6,13,31,17,ink,3);box(8,12,27,19,ink,3)
  box(7,14,29,15,shade,3);box(9,13,25,17,shade,3)
  box(7,14,29,13,fur,3);box(9,13,25,16,fur,3)
  for(let j=0;j<7;j++){
    r(8,12+j,10-j,1,ginger);r(25+j,12+j,10-j,1,ginger)
  }
  r(19,13,2,3,ginger);r(22,13,2,2,ginger)
  for(const x of [13,27]){
    if(sleep||joy||t%4100<150){
      r(x-1,23,5,1,ink);if(joy)r(x,22,3,1,ink)
    }else{
      box(x+look,20,3,5,ink);r(x+look,21,1,1,'white')
    }
    r(x<20?10:29,25,4,2,pink)
  }
  r(20,23,3,1,ink);r(21,24,1,2,ink);r(19,26,2,1,ink);r(22,26,2,1,ink)
  for(const x of [4,35]){r(x,24,4,1,ink);r(x,27,4,1,ink)}
  if(hat===1){
    r(21,7,2,6,ink);box(13,5,9,6,ink);box(14,6,7,4,'#77bd43')
    box(22,2,9,7,ink);box(23,3,7,5,'#92df53');r(24,4,4,1,'#d5ff87')
  }else if(hat===2){
    box(13,5,17,8,ink);r(14,6,15,6,'#ff6088');r(20,7,3,4,'#b73268')
  }else if(hat===3){
    for(let i=0;i<3;i++){r(15+i*5,4,3,7,ink);r(16+i*5,5,1,6,'#ffe457')}
    box(14,8,15,6,ink);r(15,9,13,4,'#ffb52e');r(20,10,3,2,'#f04766')
  }
  ctx.restore()
}
landscape()
