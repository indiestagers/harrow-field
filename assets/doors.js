// Run node assets/doors.js with @napi-rs/canvas to print the close-up.
// The full plate extends from y=-250 to 1250 for the tall phone crop.
const {createCanvas,Path2D}=require('@napi-rs/canvas')
const fs=require('node:fs')
const scale=1.2, ink='#392e38', gold='#f8ce87', ivory='#fff0c7'
let seed=1846, g
const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
const r=(a,b)=>a+(b-a)*random(), pick=a=>a[Math.floor(random()*a.length)]
function start(x,y,w,h){
  g=createCanvas(w*scale,h*scale).getContext('2d')
  g.scale(scale,scale)
  g.translate(-x,-y)
  g.lineJoin=g.lineCap='round'
}
function path(d,fill,stroke,w=1){
  const p=new Path2D(d)
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
}
function wash(y,Y,...colors){
  const fill=g.createLinearGradient(0,y,0,Y)
  colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c))
  return fill
}
function oval(x,y,w,h,c,a=0){
  g.fillStyle=c
  g.beginPath()
  g.ellipse(x,y,w,h,a,0,Math.PI*2)
  g.fill()
}
function line(x,y,X,Y,c,w=1){
  const dx=X-x,dy=Y-y,k=w/(Math.hypot(dx,dy)||1)
  const u=dy*k,v=-dx*k
  path(`M${x-u*.55} ${y-v*.55} q${dx*.5+r(-1,1)} ${dy*.5+r(-1,1)} ${dx+u} ${dy+v} L${x+u*.55} ${y+v*.55}`,c)
}
// Break up the edges and leave small flecks of stock through the ink.
function print(name,quality){
  const {width:w,height:h}=g.canvas
  const image=g.getImageData(0,0,w,h),out=image.data,src=out.slice()
  const noise=Float32Array.from({length:w*h},()=>r(-1,1))
  function texture(x,y,size){
    const u=x/size,v=y/size,a=u%1,b=v%1,i=Math.floor(u)+Math.floor(v)*w
    return (1-b)*((1-a)*noise[i]+a*noise[i+1])+b*((1-a)*noise[i+w]+a*noise[i+w+1])
  }
  for(let i=0;i<w*h;i++){
    const x=i%w,y=Math.floor(i/w)
    const X=x+Math.round(texture(x,y,15)*1.65+noise[i]*.7)
    const Y=y+Math.round(texture(x+63,y,11)*1.7+texture(x,y,3))
    const j=4*(Math.min(h-1,Math.max(0,Y))*w+Math.min(w-1,Math.max(0,X)))
    out[4*i+3]=src[j+3]
    if(!src[j+3])continue
    const tooth=noise[i]*10+texture(x,y,4)*7+texture(x,y,38)*3
    const fleck=random()<.016?r(.08,.38):0
    for(let c=0;c<3;c++)out[4*i+c]=src[j+c]*(1-fleck)+fleck*237+tooth
  }
  g.resetTransform()
  g.putImageData(image,0,0)
  fs.writeFileSync('assets/doors-'+name+'.webp',g.canvas.toBuffer('image/webp',quality))
}
function both(draw){
  for(const side of [1,-1]){
    g.save()
    if(side<0){g.translate(2000,0);g.scale(-1,1)}
    draw(side)
    g.restore()
  }
}
function flower(x,y,s){
  const color=pick(['#efa68b','#ffeed0','#e1b7a0','#f0cf9b'])
  for(let i=0;i<6;i++){
    const a=i*1.05
    oval(x+Math.cos(a)*s,y+Math.sin(a)*s,s*r(.8,1.5),s*.65,color,a)
  }
  oval(x,y,s*.6,s*.6,'#bc7052')
}
function sprig(x,y,X,Y,size,bloom){
  line(x,y,X,Y,'#303e3c',size*.22)
  for(let j=0;j<10;j++){
    const t=r(.1,1),u=x+(X-x)*t,v=y+(Y-y)*t
    const a=Math.atan2(Y-y,X-x)+(j%2?1:-1)*r(.38,1.13)
    const l=size*r(.65,1.52),dx=l*Math.cos(a),dy=l*Math.sin(a)
    oval(u+dx,v+dy,l*1.12,l*.37,pick(['#344543','#4c604f','#797e55','#A3a170','#566955']),a)
    line(u,v,u+dx*1.6,v+dy*1.6,'#c6b28188',1.4)
  }
  if(bloom)flower(X,Y,size*r(.35,.87))
}
function windowPane(x,y,w,h){
  g.save()
  g.translate(x,y)
  g.scale(w/140,h/330)
  const arch='M0 330L1 70C0 -22 139 -24 140 70L138 330Z'
  path(arch,wash(0,330,'#b56554','#f4b672','#ffda95','#c0795c'),ink,14)
  for(let j=0;j<38;j++){
    const X=r(10,130),Y=r(47,290)
    line(X,Y,X+r(-7,4),Y+r(12,55),pick(['#974c453b','#fff6b548']),r(3,25))
  }
  for(let j=1;j<=4;j++)line(5,j*66,137,j*66+r(-3,3),ink,11)
  line(71,4,69,330,ink,12)
  line(-15,336,157,334,'#635058',19)
  line(-15,331,157,329,'#edbb92',4)
  g.restore()
}
start(0,-250,2000,1500)
path('M0 -250H2000V1250H0Z',wash(-250,400,'#8c8395','#d39d99','#f5ba8a'))
for(let i=0;i<320;i++){
  const x=r(0,2000),y=r(-200,340)
  line(x,y,x+r(10,270),y+r(-6,9),'#ffe0b544',r(1,6))
}
const front='M152 816L150 378L1002 -202L1853 378V820Z'
path(front,wash(0,790,'#c49580','#d9b299','#b69283','#7c6869'),ink,8)
g.save()
g.clip(new Path2D(front))
for(let y=-160;y<834;y+=r(23,44)){
  for(let x=105;x<1860;){
    const w=r(42,146),h=r(6,29),c=pick(['#89565350','#ffdfa55e','#efd7b24f','#79505b56'])
    if(random()<.72)line(x,y,x+w-3,y+r(-4,4),c,h)
    line(x+3,y+h/2,x+w,y+h*.5+r(-3,3),'#67445160',r(1,4))
    if(random()<.53)line(x,y+8,x+r(-5,5),y-r(9,25),c,4)
    x+=w
  }
}
g.restore()
both(()=>{
  path('M85 405L1000 -226V-173L146 422Z',ink)
  line(92,403,1002,-224,'#c07962',11)
  line(125,396,1000,-204,'#765056',6)
  windowPane(310,323,137,342)
})
windowPane(932,-61,136,181)

// Stone surround, with the warm reception hall behind it.
const arch='M600 800V452C600 111 1400 111 1400 452V800Z'
path(arch,ink,'#ecc9a9',105)
path(arch,ink,'#57404a',67)
path(arch,ink,ink,51)
g.save()
g.clip(new Path2D(arch))
path('M590 184H1410V805H590Z',wash(200,785,'#8b4845','#e09255','#ffd48a','#ffe1a5','#fff2c4'))
both(()=>{
  g.save();g.translate(198,0);g.scale(.67,1)
  path('M600 320L735 394L757 664L602 792Z','#ae5943')
  path('M600 326L694 388L700 667L600 774Z','#713e3c')
  for(const x of [621,661,712]){
    line(x,374,x,772,'#ea9356',14)
    line(x+4,374,x+6,760,'#6a343c',6)
  }
  g.restore()
  for(const y of [229,279,328])line(601,y-145,921,y,'#69393ed4',19)
  line(617,296,1000,342,'#824539',12)
})
for(const x of [757,830,914,1001,1085,1167,1244]){
  const y=340-Math.abs(x-1000)*.19+r(-15,5)
  line(x,190,x,y,'#653943',3)
  oval(x,y,6,11,'#704040')
  oval(x,y+15,10,15,ivory)
}
path('M600 795L765 660L1241 659L1400 789V807H600Z',wash(660,800,'#ffc375','#fbe1a0','#fff3c8'))
for(let x=400;x<1630;x+=r(62,117))line(1000+(x-1000)*.26,664,x,806,'#b8664752',4)
both(()=>{
  // Linen-covered tables and tall candles flank the aisle.
  for(let j=0;j<4;j++){
    const x=805-j*58,y=681+j*26
    line(x-31,y,x-31,y-53,'#993f40',4)
    line(x-31,y-39,x-31,y-53,ivory,5)
    oval(x-31,y-58,3,7,ivory)
    for(let k=0;k<6;k++)sprig(x,y,x+r(-24,20),y-r(9,27),5,true)
    path(`M${x-92} ${y}h130l9 57h-152Z`,'#ffe2aa','#ae6049',2)
    line(x+24,y+6,x+26,y+57,'#e19761',6)
    line(x-90,y+8,x+32,y+7,'#cc75597a',4)
  }
})
g.restore()

// Dark banks of orchard leaves and the trailing stems on the arch.
both(side=>{
  for(let i=0;i<180;i++){
    const x=r(0,555),y=r(x<190?290:710,815)
    oval(x,y,r(15,66),r(15,53),pick(['#394946','#3f4948','#2e393d','#4c574a']))
  }
  for(let i=0;i<155;i++){
    const x=r(0,530),y=r(x<174?315:728,814)
    sprig(x,y,x+r(-64,60),y-r(15,95),r(7,20),random()<.19)
  }
  for(let j=0;j<(side===1?82:48);j++){
    const t=r(.17,side===1?1.35:1.04)
    const x=1000-446*Math.cos(t),y=452-292*Math.sin(t)
    sprig(x,y,x+r(-54,43),y+r(-36,66),r(7,17),random()<.39)
  }
  for(let j=0;j<12;j++)sprig(558,386,555+r(-28,21),r(418,542),10,false)
})
path('M0 773Q237 813 648 798L1400 798Q1670 817 2000 770V1250H0Z',wash(800,1080,'#646548','#3b4e42','#293938'))
for(let i=0;i<4800;i++){
  const x=r(0,2000),y=r(804,1250)
  line(x,y,x+r(-5,96),y-r(0,11),pick(['#1a33386b','#b5ab7449','#858a5444']),r(1,5))
}
both(()=>{
  for(let j=0;j<900;j++){
    const x=r(0,816),y=r(811+x*.18,1192),h=r(18,97)
    line(x,y,x+r(-21,33),y-h,pick(['#253538','#4c604b','#889059','#9a915d']),r(1,4))
    if(random()<.12)sprig(x,y,x+r(-42,57),y-h,r(5,13),true)
  }
})
path('M0 852H2000V1250H0Z',wash(852,1220,'#29393800','#2939389d','#293938'))
print('barn',64)

start(240,800,1520,450)
const pool='M600 800H1400L1760 1250H240Z'
path(pool,wash(800,1220,'#fff2b9','#ffc96bce','#eba95842','#efa55d00'))
g.clip(new Path2D(pool))
for(let i=0;i<2200;i++){
  const x=r(240,1760),y=800+random()**2*310
  g.globalAlpha=.8
  line(x,y,x+r(2,77),y-r(-2,10),pick(['#fff9c686','#a2614566','#ecab53']),r(.6,4))
}
g.globalAlpha=1
print('light',52)

for(const side of ['left','right']){
  start(590,190,410,610)
  const leaf='M593 800V450C594 284 777 190 1003 192L1005 801Z'
  path(leaf,ink)
  g.save()
  g.clip(new Path2D(leaf))
  for(let x=594;x<1000;x+=41){
    const color=pick(['#844b40','#985747','#985345','#8a4e44','#784440'])
    path(`M${x} 180h39v624h-38Z`,wash(190,800,'#663d40',color,'#593540'))
    line(x+3,200,x+6,800,'#d18d61',2.5)
    for(let j=0;j<48;j++){
      const X=x+r(0,40),Y=r(190,806)
      line(X,Y,X+r(-3,3),Y+r(8,146),pick(['#51293880','#e7a57164','#522a2f82']),r(.5,2.6))
    }
    const y=r(406,774)
    oval(x+18,y,5,13,'#44273185',r(-.16,.16))
    oval(x+18,y,3,8,'#b56a49a1')
  }
  for(const brace of ['M598 421L963 765','M608 757L978 415','M590 777L1001 776','M594 405L999 403','M614 387L613 804','M980 179L981 803']){
    path(brace,null,ink,44)
    path(brace,null,'#9c5945',36)
    path(brace,null,'#b574524f',26)
    g.save();g.translate(-6,-12);path(brace,null,'#edaf7870',3);g.restore()
  }
  path(leaf,null,ink,63)
  path(leaf,null,'#885042',56)
  path(leaf,null,'#b27a55',14)
  for(const y of [405,766]){
    path(`M590 ${y-15}l129 13 14 -7 15 10 -14 11 -15 -7 -129 11Z`,ink)
    for(const x of [604,641,680,732])oval(x,y,3,3,'#db9e69')
  }
  for(const y of [390,794])line(612,y,996,y-1,'#e7a270',3)
  // Backplate, drop ring and a small tied posy at the meeting stiles.
  path('M961 505l16 22 -5 66 -15 16 -15 -17 -1 -61Z',ink)
  oval(958,555,23,29,ink)
  oval(958,555,19,25,gold)
  oval(958,555,14,19,'#533039')
  oval(958,532,8,9,'#bc8054')
  path('M949 578Q904 602 906 664L916 654L920 665Q919 615 960 584M956 578Q942 615 949 691L958 677L968 686Q950 610 962 580','#d5947c')
  for(let i=0;i<9;i++)sprig(960,582,r(874,954),r(521,585),r(5,10),i%2===0)
  flower(943,569,9)
  g.restore()
  path(leaf,null,ink,9)
  line(997,192,998,800,ink,6)
  print(side,79)
}
