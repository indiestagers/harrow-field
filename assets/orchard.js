// Original canvas landscape for Harrow Field. Run from the site root with
// Node and @napi-rs/canvas to regenerate the seasonal WebP layers.
// Coordinates in the original drawing run from 0 to 600. Overscan above
// the sky and below the path lets the same drawing fill portrait screens.
const fs = require('node:fs')
const {createCanvas, Path2D} = require('@napi-rs/canvas')
function paint(season, scale) {
  let canvas,g
  function start(top,bottom) {
    canvas=createCanvas(1600*scale,(bottom-top)*scale)
    g=canvas.getContext('2d')
    g.scale(scale,scale)
    g.translate(0,-top)
  }
  start(-260,700)
  let seed = 241545
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const r=(a,b)=>a+(b-a)*rand(), pick=a=>a[Math.floor(r(0,a.length))]
  const {PI,sin,cos}=Math
  const spring=season==='spring', winter=season==='winter'
  const ink='#423741', straw='#f5dfb3', paper='#f4e4d6'
  const [sky,far,hill,hedge,field,shade,leaf,tips,flowers]={
    spring:['#f3e3dd','#d9afaa','#b28f91','#817975','#c6bd8c','#414947','#717d66','#a3a270','#e4a99c'],
    summer:['#f4e4dc','#d6aba0','#ac8581','#787769','#c4a673','#354846','#60725d','#9d9c67','#e0a186'],
    fall:  ['#f3dfd4','#d1a099','#ae7872','#8e645a','#d29f6b','#563c3f','#a35742','#cd8650','#e5b26b'],
    winter:['#e4e2e4','#c2acb1','#9b8a96','#727582','#d9d0c6','#42414f','#6c707b','#9b9393','#b77963']
  }[season]
  function shape(d,fill,stroke,w=1) {
    const p=typeof d==='string'?new Path2D(d):d
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
  }
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  // A slightly bowed, tapering pen stroke, with the weight biased to one end.
  function line(x,y,X,Y,c,w=1){
    const dx=X-x,dy=Y-y,len=Math.hypot(dx,dy)||1
    const u=dy/len,v=-dx/len,bend=r(-.018,.018)*Math.min(len,110)
    const a=.6*w,b=r(.08,.48)*w
    const path=new Path2D()
    path.moveTo(x-u*a,y-v*a)
    path.quadraticCurveTo(x+dx*.46+u*(bend-a),y+dy*.46+v*(bend-a),X-u*b,Y-v*b)
    path.lineTo(X+u*b,Y+v*b)
    path.quadraticCurveTo(x+dx*.46+u*(bend+a),y+dy*.46+v*(bend+a),x+u*a,y+v*a)
    shape(path,c)
  }
  // Two washes on warm stock. Leave the centre quiet for the title.
  const wash=g.createLinearGradient(0,-260,0,385)
  wash.addColorStop(0,winter?'#c6c6d9':'#d9b4b9');wash.addColorStop(.45,sky);wash.addColorStop(.72,winter?'#f2dbd4':'#f2d4c3')
  wash.addColorStop(1,winter?'#e7bfb3':'#efa479')
  rect(0,-260,1600,960,wash)
  for(const [x,y,w,h] of [[-30,118,356,14],[233,210,247,11],[1228,149,439,19],
    [1070,248,233,8],[323,316,358,16],[584,338,252,6],[64,289,228,13]]){
    for(let i=0;i<63;i++){
      const t=rand(),X=x+t*w,Y=y-r(0,h)*sin(t*PI)+t*5
      line(X,Y,X+r(.04,.38)*w,Y+r(-4,1),pick(['#ffefd98a','#f9ebdb70','#dc89742a']),r(.4,3))
    }
  }
  for(const [x,y,s,a] of [[426,239,.86,.2],[457,257,.53,-.31],[395,253,.48,.09],[1155,274,.63,-.22],[1192,258,.9,.12]]){
    g.save();g.translate(x,y);g.scale(s,s);g.rotate(a)
    shape('M-16 -7 Q-4 -6 0 0 Q5 -9 13 -9 Q5 -6 0 4 Q-6 -4 -16 -7',ink);g.restore()
  }
  // Long slopes cut from separate inks, with a few dry marks on the contours.
  shape('M0 329 Q178 313 362 356 T646 351 Q742 324 864 349 T1199 349 Q1420 278 1600 306V600H0Z',far)
  shape('M0 355 C230 344 359 413 532 397 S786 342 934 393 Q1166 414 1290 368 T1600 349V600H0Z',hill)
  for(let x=0;x<1600;x+=r(2,7)){
    const y=421+sin(x*.006)*15+sin(x*.021)*5
    const h=r(3,21)
    line(x,y+45,x+r(-9,1),y-h,hedge,r(14,33))
  }
  shape('M0 428 Q339 439 625 447 T1137 441 L1600 410V600H0Z',field)
  shape('M0 460 Q315 453 553 478 T1020 474 L1600 443V600H0Z',tips)
  shape('M964 480 C911 503 742 498 719 528 Q705 551 880 572 L537 585 C481 488 871 511 910 476Z',winter?paper:'#e4bd90')
  for(let i=0;i<700;i++){
    const x=r(0,1600),y=r(449,561)
    line(x,y,x+r(3,117),y+r(-6,2),pick([straw+'86',shade+'63',field]),r(.4,2.5))
  }
  // Uneven masses of foliage. Cut short slashes back into the ink.
  function tuft(x,y,w,h,col){
    const path=new Path2D()
    for(let j=0;j<24;j++){
      const a=j*PI/12,d=r(.73,1.18)
      path.lineTo(x+w*d*cos(a),y+h*d*sin(a))
    }
    shape(path,col)
  }
  function tree(x,y,size,dir){
    g.save();g.translate(x,y);g.scale(size*dir,size)
    const clusters=[[-87,-140,48],[-53,-179,59],[1,-194,54],[41,-167,53],[85,-141,44],[8,-122,51],[-41,-114,34]]
    if(!winter)for(const [X,Y,w] of clusters){
      tuft(X,Y,w*1.25,w,shade)
      for(let i=0;i<36;i++){
        const a=r(0,2*PI),d=r(.45,1.22)
        const u=X+w*d*cos(a),v=Y+w*d*sin(a)*.79
        const col=v<Y-w*.35 && rand()<.79?leaf:shade
        tuft(u,v,r(6,24),r(6,22),col)
        for(let j=0;j<8;j++){
          const xx=u+r(-18,20),yy=v+r(-19,15)
          line(xx,yy,xx+r(-3,11),yy-r(3,12),col,r(1,5))
        }
      }
    }
    shape('M-14 1 Q-4 -22 -9 -78 L-19 -122 L-4 -99 5 -58 Q4 -20 13 0Z',ink)
    line(-1,-68,5,0,tips,3)
    function limb(x,y,len,a,w,depth){
      const X=x+len*sin(a),Y=y-len*cos(a)
      line(x,y,X,Y,ink,w)
      if(w>5)line(x+w*.34,y,X+w*.22,Y,tips,1.3)
      if(depth){
        limb(X,Y,len*r(.62,.91),a+r(-.52,.28),w*.69,depth-1)
        limb(X,Y,len*r(.46,.82),a+r(.28,.92),w*.52,depth-1)
      }
    }
    limb(-2,-51,64,1.16,10,5);limb(-5,-72,50,-1.1,8,5);limb(-6,-81,53,-.23,9,5)
    for(const [X,Y,w] of clusters){
      for(let j=0;j<(winter?0:26);j++){
        const u=X+r(-.97,.93)*w,v=Y+r(-.86,.52)*w
        const color=pick([leaf,shade,shade,tips,spring?flowers:leaf])
        tuft(u,v,r(4,20),r(5,13),color)
        for(let t=0;t<8;t++){
          const xx=u+r(-14,13),yy=v+r(-11,10)
          line(xx,yy,xx+r(.4,7),yy-r(2,9),pick([color,color,shade,spring?paper:tips]),r(.7,3.7))
        }
      }
    }
    g.restore()
  }
  exportLayer('hills',62)
  start(0,600)
  for(const [x,y,s] of [[628,454,.21],[575,454,.25],[503,460,.32],[413,466,.43],[321,475,.56],
    [738,461,.31],[792,464,.42],[1248,469,.51],[1320,471,.75]])tree(x,y,s,x>900?-1:1)
  seed=9135
  // Limestone gable, in two blocks of colour with broken courses of stone.
  shape('M818 477L1300 456L1474 492L1032 501Z',shade+'cf')
  const front='M831 480L829 385L932 300L1033 384L1035 488Z'
  const side='M1033 488V382L1256 395L1258 460Z'
  shape(side,'#96685e',ink,2)
  shape(front,'#efd1a5',ink,2)
  for(const face of [front,side]){
    g.save();g.clip(new Path2D(face))
    for(let y=300;y<495;y+=r(6,10)){
      for(let x=820;x<1260;){
        const w=r(7,31)
        const c=pick(face===side?['#e5b08c67','#53374473','#623b4155']:['#c3866aaa','#fff4d999','#af705c77'])
        if(rand()<.47)line(x,y,x+w,y+r(-1,1),c,r(1,7))
        if(rand()<.2)line(x,y,x+r(-2,2),y-6,c,1.4)
        x+=w
      }
    }
    g.restore()
  }
  shape('M1032 386L1260 393V406L1032 401Z',ink)
  // Standing seam roof and cupola.
  shape('M929 290L1152 323L1273 399L1028 391Z','#55434a',ink,3)
  for(let t=.02;t<.99;t+=r(.036,.059)){
    const x=934+t*219,y=294+t*29
    line(x,y,1030+t*241,389+t*10,ink,r(1,4))
    line(x+3,y,1033+t*241,389+t*10,'#d994788c',r(.6,2))
    for(let i=0;i<6;i++){
      const j=rand()*.8,X=x+(96+t*22)*j,Y=y+(95-t*19)*j
      line(X,Y,X+12,Y+10,'#d994785e',r(.5,1.6))
    }
  }
  line(929,290,1152,323,ink,4)
  shape('M808 398L930 288L1048 393L1031 393L930 305L825 398Z',ink)
  line(811,395,930,288,'#b66a52',5)
  line(930,290,1045,392,'#c57f61',3)
  g.save();g.translate(27,5)
  shape('M1032 305L1062 290L1092 310V330L1063 340L1032 312Z',ink)
  shape('M1032 305L1062 291V338L1032 311Z',straw)
  shape('M1022 307L1041 289L1056 269L1070 290L1101 310L1061 304Z',ink)
  line(1022,307,1056,269,'#b66a52',3);line(1056,269,1055,242,ink,2)
  shape('M1042 256L1050 252V255H1063L1069 251V259L1063 256Z',ink)
  for(let i=0;i<3;i++){line(1037+i*8,305,1037+i*8,315+i*4,ink,5);line(1066+i*8,308+i,1066+i*8,324,'#c58b6a',3)}
  g.restore()
  function windowPane(x,y,w,h){
    g.save();g.translate(x,y);g.scale(w/40,h/80)
    const arch='M0 80V19C0 -6 40 -6 40 19V80Z'
    shape(arch,pick([straw,'#e4ad76','#e5bf92']),ink,6)
    g.clip(new Path2D(arch))
    for(let i=0;i<4;i++){
      const a=r(0,42)
      line(a,0,a+r(-9,5),r(12,80),'#aa604b93',r(3,16))
    }
    line(20,0,21,80,ink,3.5)
    for(let i=1;i<4;i++)line(0,20*i,40,20*i+1,ink,3)
    g.restore()
  }
  for(let t=0;t<6;t++){
    const u=1-t*.067
    windowPane(1050+40*t-t*t*1.3,411+1.3*t,20*u,58*u)
  }
  windowPane(849,416,20,44);windowPane(998,419,19,43)
  windowPane(918,340,27,37)
  shape('M890 482V424C890 375 973 375 973 424V486Z',ink,paper,4)
  windowPane(903,395,58,89)
  // Light through the open doors, below the arched transom.
  const room=g.createLinearGradient(0,422,0,486)
  room.addColorStop(0,'#d47845');room.addColorStop(.52,'#ffc367');room.addColorStop(1,'#fff4c5')
  shape('M900 485L901 424H962V486Z',room,ink,3)
  shape('M903 427L911 437V474L903 483ZM960 427L952 437V474L960 483Z','#aa5440')
  for(const x of [913,920,931,942,949]){
    const y=446-Math.abs(931-x)*.5
    line(x,427,x,y,ink,1)
    line(x,y,x,y+4,'#fff3c1',3.8)
  }
  for(let x of [823,864,990,1022,1166,1234,1265,1300]){
    for(let i=0;i<17;i++)tuft(x+r(-22,20),478-(x>1040?(x-1040)*.09:0)-r(0,16),r(5,12),r(3,9),pick([shade,shade,leaf]))
  }
  for(let i=0;i<12;i++){
    const x=86+54*i,y=523-3.4*i
    line(x,y,x+r(-4,3),y-r(32,40),ink,6)
    for(let j of [13,25])line(x,y-j,x+55,y-j-3.4,ink,3.6)
  }
  tree(245,511,1.02,1);tree(1480,514,1.45,-1)
  tree(61,523,1.73,1);tree(1624,529,1.12,-1)
  // Overhead wires and lamps live on the barn plane in the page.
  exportLayer('orchard',75)
  start(300,700)
  seed=34567
  // A bank of grasses, with gaps between drifts of yarrow.
  shape('M0 463 Q350 555 550 545 T1010 541 Q1320 532 1600 465V700H0Z',shade)
  for(let i=0;i<1620;i++){
    const x=r(0,1600),edge=Math.pow(Math.abs(800-x)/800,3)
    const y=r(534,630)-edge*72, h=r(6,42)+edge*r(0,58), dx=r(-.24,.54)*h
    const stem=pick([shade,ink,leaf,leaf,tips])
    line(x,y,x+dx,y-h,stem,r(.9,3))
    line(x+dx*.4,y-h*.4,x+dx*.5-r(3,13),y-h*.85,stem,r(1,4))
    if(rand()<.12+.11*sin(x*.043)){
      const c=pick([flowers,straw,paper,field])
      for(let j=0;j<7;j++)line(x+dx,y-h,x+dx+r(-7,7),y-h-r(1,9),c,r(1,3))
    }
  }
  const dusk=g.createLinearGradient(0,545,0,650)
  dusk.addColorStop(0,'#29393800');dusk.addColorStop(.88,'#293938');dusk.addColorStop(1,'#293938')
  rect(0,545,1600,155,dusk)
  exportLayer('grass',68)

  function exportLayer(layer,quality) {
    // Fibrous stock. Displace the ink edges at two scales before adding tooth.
    seed=8123
    const {width,height}=canvas, print=g.getImageData(0,0,width,height)
    const src=print.data.slice(),out=print.data
    const noise=Float32Array.from({length:width*height},()=>r(-1,1))
    function texture(x,y,size){
      const u=x/size,v=y/size,i=Math.floor(u),j=Math.floor(v)
      const a=u-i,b=v-j,k=i+j*width
      return (1-b)*((1-a)*noise[k]+a*noise[k+1])+b*((1-a)*noise[k+width]+a*noise[k+width+1])
    }
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=y*width+x
      const X=x+Math.round(texture(x,y,15)*2+noise[i]*.85)
      const Y=y+Math.round(texture(x+151,y,11)*2+texture(x,y,3)*1.2)
      const j=4*Math.max(0,Math.min(width*height-1,Math.max(0,Math.min(width-1,X))+Y*width))
      out[4*i+3]=src[j+3]
      if(!src[j+3])continue
      const grain=noise[i]*9+texture(x,y,4)*7+texture(x,y,42)*3
      const fleck=rand()<.017?r(.08,.42):0
      for(let c=0;c<3;c++)out[4*i+c]=src[j+c]*(1-fleck)+fleck*237+grain
    }
    g.resetTransform()
    g.putImageData(print,0,0)
    fs.writeFileSync('assets/'+season+'-'+layer+'.webp',canvas.toBuffer('image/webp',quality))
  }
}
for(const season of process.argv.slice(2))paint(season,1.75)
