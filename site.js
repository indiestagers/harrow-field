(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const compact = '(max-width: 767px), (max-height: 560px) and (orientation: landscape)';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const lowPower = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 3;
  const {gsap, ScrollTrigger, Lenis} = window;
  let lenis, scrollMotion;
  const tick = t => lenis?.raf(t * 1000);
  const motionOK = () => !reduce.matches && !lowPower && innerHeight <= 1600;
  // Each bulb hangs from the same quadratic curve as its wire. Keep the
  // fixtures on the barn plane so the sockets stay put during the push.
  function hangLights(){
    const wires=$('.wires');
    const make=(tag,attrs)=>{
      const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
      wires.append(node);
      return node;
    };
    let order=0;
    function strand(x,y,X,Y,sag,n,size){
      let path='M'+x+' '+y+' Q'+(x+X)/2+' '+((y+Y)/2+sag)+' '+X+' '+Y;
      const bulbs=[];
      for(let i=0;i<n;i++){
        const t=(i+.5+.08*Math.sin(i*7))/n;
        const u=x+t*(X-x),v=y+t*(Y-y)+2*t*(1-t)*sag;
        const drop=size*(2.1+.42*Math.cos(i*4));
        path+=' M'+u+' '+v+' l-1 '+drop;
        bulbs.push([u-1,v+drop+size,size*(1+.09*Math.sin(i*3.5))]);
      }
      make('path',{d:path});
      for(const [cx,cy,r] of bulbs){
        make('ellipse',{cx,cy,rx:r,ry:r*1.28}).style.setProperty('--order',order++);
      }
    }
    if(variant==='doors'){
      strand(124,390,680,18,135,12,9);
      strand(680,18,1320,19,152,14,9);
      strand(1320,19,1874,390,117,12,9);
      return;
    }
    strand(0,-62,1600,-96,540,43,4.5);
    make('path',{d:'M395 491L394 350M650 490L648 377M1340 488L1339 352'});
    strand(93,268,394,353,84,12,2.8);
    strand(394,353,648,379,64,10,2.8);
    strand(648,379,834,394,44,8,2.8);
    strand(1255,400,1339,355,26,4,2.8);
    strand(1339,355,1587,269,98,11,2.8);
  }
  function openBarn(){
    const hero=$('.hero');
    if(reduce.matches || scrollY>0 || location.hash)return;
    hero.classList.add('opening');
    // Hold the first pose until the artwork is ready on a cold load.
    const prints=Array.from(hero.querySelectorAll('img'));
    Promise.allSettled(prints.map(img=>img.decode())).then(()=>{
      hero.classList.add('lit');
    });
    reduce.addEventListener('change',()=>hero.classList.remove('opening'),{once:true});
  }
  // Only the three existing landscape prints go into the opaque frost.
  // The type and the sharp illustration remain live underneath the mask.
  function frostPrint(ctx,scene){
    const {width:w,height:h}=ctx.canvas;
    const small=document.createElement('canvas');
    small.width=Math.ceil(w/7);
    small.height=Math.ceil(h/7);
    const g=small.getContext('2d');
    g.fillStyle='#e9ccd0';
    g.fillRect(0,0,small.width,small.height);
    const sw=scene.offsetWidth;
    const x=scene.offsetLeft, y=scene.offsetTop;
    g.scale(small.width/scene.parentNode.clientWidth,small.height/scene.parentNode.clientHeight);
    for(const plane of scene.querySelectorAll('.plane')){
      const img=plane.querySelector('img:last-of-type');
      if(img.naturalWidth)g.drawImage(img,x,y+plane.offsetTop,sw,plane.offsetHeight);
    }
    // A small soft-focus print also works in browsers without canvas filters.
    ctx.drawImage(small,0,0,w,h);
    ctx.globalAlpha=.65;
    if('filter' in ctx)ctx.filter='blur(1.6px)';
    ctx.drawImage(small,0,0,w,h);
    ctx.filter='none';
    ctx.globalAlpha=1;
    const veil=ctx.createLinearGradient(0,0,0,h);
    veil.addColorStop(0,'#7092ba91');
    veil.addColorStop(.38,'#bad9ef73');
    veil.addColorStop(.72,'#81a9c75c');
    veil.addColorStop(1,'#203849b5');
    ctx.fillStyle=veil;
    ctx.fillRect(0,0,w,h);

    // Fixed seed keeps the beads on the glass when scrolling backwards.
    let seed=2401;
    const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
    for(let i=0;i<w*h/330;i++){
      const u=rand()*w,v=rand()*h,r=.48+rand()**6*3.8;
      const tall=1+rand()**3*.8;
      ctx.globalAlpha=.28+rand()*.65;
      ctx.beginPath();
      ctx.ellipse(u,v,r,r*tall,0,0,Math.PI*2);
      ctx.fillStyle='#48607242';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(u-.14*r,v+.3*r,r*.88,r*tall*.82,0,0,Math.PI*2);
      ctx.fillStyle='#edfbff70';
      ctx.fill();
      if(r>1.8){
        ctx.beginPath();
        ctx.arc(u-.26*r,v-.38*r,r*.24,0,Math.PI*2);
        ctx.fillStyle='#fff';
        ctx.fill();
      }
    }
    ctx.globalAlpha=1;
  }

  // Alternate the direction of the palm. Rebuild from the same print for
  // every scroll position, including jumps, reversals and history restores.
  function wipe(ctx,print,progress){
    const {width:w,height:h}=print;
    ctx.clearRect(0,0,w,h);
    if(progress>=.70)return;
    ctx.drawImage(print,0,0);
    if(progress<=0)return;
    ctx.save();
    ctx.globalCompositeOperation='destination-out';
    ctx.lineCap='round';
    ctx.lineJoin='round';
    // Keep the leading edge round even on a tall, narrow screen.
    const unit=Math.min(w*.84,h*1.12), span=w/unit;
    ctx.scale(unit,h);
    const finish=Math.max(0,(progress-.61)/.09);
    function sweep(start,end,fromRight,base,lift,radius){
      if(progress<=start)return;
      const t=Math.min(1,(progress-start)/(end-start));
      const reach=radius+.02;
      const tip=-reach+(span+2*reach)*t;
      function arc(offset=0){
        const path=new Path2D();
        for(let j=0;j<=48;j++){
          const u=-reach+(tip+reach)*j/48;
          const k=u/span;
          const y=base-4*k*(1-k)*lift+.018*k+.006*Math.sin(k*9+base*6);
          path.lineTo(fromRight?span-u:u,y+offset*(1+.05*Math.cos(k*7)));
        }
        return path;
      }
      const path=arc();
      const size=radius+finish*.16;
      for(const [width,alpha] of [[1.14,.09],[1.09,.17],[1.04,.28],[1,.48],[.955,.5],[.91,.68],[.83,1]]){
        ctx.lineWidth=size*2*width;
        ctx.globalAlpha=alpha;
        ctx.stroke(path);
      }
      // Slender traces inside the leading edge get picked up by the
      // return stroke. Taper them as the last pass widens.
      ctx.globalCompositeOperation='source-over';
      ctx.strokeStyle='#e6f6ff';
      for(const [offset,width] of [[-.78,.003],[-.745,.0015],[-.57,.005],[.7,.002]]){
        ctx.lineWidth=width*(1-finish);
        ctx.globalAlpha=.19*(1-finish);
        ctx.stroke(arc(radius*offset));
      }
      ctx.globalCompositeOperation='destination-out';
    }
    sweep(0,.23,true,.74,.18,.185);
    sweep(.22,.43,false,.96,.14,.202);
    sweep(.42,.67,true,.245,.107,.255);
    ctx.restore();
  }

  function fogOpening({hero,scene,timeline,phone,settle}){
    const canvas=document.createElement('canvas');
    const print=document.createElement('canvas');
    const ctx=canvas.getContext('2d'), glass=print.getContext('2d');
    if(!ctx || !glass)return;
    const rim=document.createElement('div');
    canvas.className='mist';
    rim.className='rim';
    canvas.setAttribute('aria-hidden','true');
    rim.setAttribute('aria-hidden','true');
    const nudge=$('.nudge'), original=nudge.textContent;
    nudge.textContent='Scroll to clear the glass';
    nudge.before(canvas,rim);
    const state={progress:0};
    let dirty=true, frame;
    function paint(){
      canvas.hidden=state.progress>=.70;
      if(canvas.hidden)return;
      if(dirty){
        const w=hero.clientWidth,h=hero.clientHeight;
        const scale=Math.min(1,(lowPower?640:phone?820:1360)/Math.max(w,h));
        canvas.width=print.width=Math.max(1,Math.round(w*scale));
        canvas.height=print.height=Math.max(1,Math.round(h*scale));
        frostPrint(glass,scene);
        dirty=false;
      }
      wipe(ctx,print,state.progress);
    }
    function schedule(){
      dirty=true;
      if(canvas.hidden)return;
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(paint);
    }
    // Don't repaint the glass during calendar use. Recapture a changed
    // season only if the visitor returns to the opening.
    const layers=new MutationObserver(schedule);
    layers.observe(scene,{childList:true,subtree:true});
    scene.addEventListener('load',schedule,true);
    const observer=new ResizeObserver(schedule);
    observer.observe(hero);
    paint();
    timeline.to(state,{progress:1,duration:1,onUpdate:paint},0)
      .to(nudge,{y:()=>hero.offsetHeight*.16,duration:.12},0)
      .to(rim,{width:()=>$('#dates').offsetWidth,
        y:()=>hero.offsetHeight-settle()+$('header').offsetHeight,
        borderRadius:phone?17:22,duration:.28},.72);
    return ()=>{
      observer.disconnect();
      layers.disconnect();
      scene.removeEventListener('load',schedule,true);
      cancelAnimationFrame(frame);
      canvas.remove();
      rim.remove();
      nudge.textContent=original;
    };
  }

  function doorPrint(){
    const scene=$('.scene');
    scene.replaceChildren($('#door-scene').content);
    scene.removeAttribute('role');
    scene.removeAttribute('aria-label');
    $('.facade').alt='Arched oak doors and garlands at the limestone barn at dusk';
    // The live heading sits physically behind the swinging leaves.
    $('.leaves').before($('.mast'));
    const prints=Array.from(scene.querySelectorAll('img'));
    Promise.allSettled(prints.map(img=>img.decode())).then(()=>$('.hero').classList.add('printed'));
  }

  function doorOpening({hero,scene,timeline}){
    const nudge=$('.nudge'), original=nudge.textContent;
    nudge.textContent='Scroll to open the doors';
    const leaves=$('.leaves'), pool=$('.pool'), card=$('#dates');
    const swing={angle:0};
    function turn(){
      const a=swing.angle*Math.PI/180;
      // Project the inner edge onto the grass. Hinge radius is 20.5%
      // of the print width, with perspective set to twice that width.
      const gap=Math.min(1,(1-Math.cos(a))/(1-.1025*Math.sin(a)));
      leaves.style.setProperty('--swing',swing.angle+'deg');
      pool.style.transform='scaleX('+gap+')';
    }
    turn();
    const zoom=()=>Math.max(1.1,card.offsetWidth/(scene.offsetWidth*.38));
    timeline.to(swing,{angle:110,duration:.86,onUpdate:turn},0)
      .fromTo('.eaves ellipse',{fill:'#756465',stroke:'#423741'},
        {fill:'#fff8d6',stroke:'#edab55',duration:.024,stagger:{amount:.61}},.045)
      .to(nudge,{autoAlpha:0,duration:.1},0)
      // Keep the calendar in normal flow. Its leading edge fits between
      // the jambs while the view moves in over the threshold.
      .to(scene,{scale:zoom,y:()=>-hero.offsetHeight*.22,duration:.28},.72)
      .fromTo(card,{scale:()=>1/zoom()},{scale:1,duration:.28,immediateRender:false},.72);
    return ()=>{
      leaves.style.removeProperty('--swing');
      pool.style.removeProperty('transform');
      nudge.textContent=original;
    };
  }

  const openings={
    fog:{start:.72, mobile:true, mount:fogOpening},
    doors:{mobile:true, intro:doorPrint, mount:doorOpening},
    lights:{start:0, intro:openBarn, mount:({timeline})=>{
      timeline.to('.nudge',{autoAlpha:0,duration:.09},0);
    }}
  };
  const mode=new URLSearchParams(location.search).get('opening');
  const variant=Object.hasOwn(openings,mode)?mode:'doors';
  const opening=openings[variant];
  function setupMotion() {
    scrollMotion?.revert();
    if (reduce.matches || !gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ignoreMobileResize:true});
    scrollMotion = gsap.matchMedia();
    scrollMotion.add({phone:compact, all:'all'}, context => {
      const {phone}=context.conditions;
      if (!opening.mobile && (phone || !motionOK())) return;
      if (!phone && Lenis && motionOK()) {
        lenis = new Lenis({lerp:0.14, smoothWheel:true});
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
      }
      const arrival=$('.arrival'), hero=$('.hero'), scene=$('.scene');
      arrival.classList.add('pinned',variant);
      const travel=()=>arrival.offsetHeight-hero.offsetHeight;
      const settle=()=>-parseFloat(getComputedStyle(arrival).marginBottom);
      const scale=()=>Math.min(1,Math.max(
        Math.max(innerWidth*(innerWidth<=innerHeight?1.22:1.02),innerHeight*1.52)/scene.offsetWidth,
        (hero.offsetHeight-settle()+2)/(scene.offsetHeight*(1-150/960))
      ));
      const timeline=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
        trigger:arrival,start:'top top',end:()=>'+='+travel(),
        scrub:phone?true:0.3,invalidateOnRefresh:true
      }});
      const dispose=opening.mount({hero,scene,timeline,phone,settle});
      const start=opening.start;
      if(start!==undefined)timeline.to(scene,{scale,y:()=>-settle()+scene.offsetHeight*scale()*150/960,duration:1-start},start)
        .to('.mast',{y:()=>-hero.offsetHeight*.45,duration:(1-start)*.72},start);
      return ()=>{
        dispose?.();
        arrival.classList.remove('pinned',variant);
        lenis?.destroy();
        lenis=null;
        gsap.ticker.remove(tick);
      };
    });
  }
  reduce.addEventListener('change',setupMotion);
  function moveTo(target, focus=target) {
    const offset = -parseFloat(getComputedStyle(target).scrollMarginTop || 0);
    if (lenis) lenis.scrollTo(target,{offset,duration:.9});
    else target.scrollIntoView({block:'start'});
    if (!focus.hasAttribute('tabindex') && !focus.matches('button,a,input')) focus.tabIndex=-1;
    focus.focus({preventScroll:true});
  }
  function menu(open) {
    $('#links').classList.toggle('open',open);
    $('#menu').setAttribute('aria-expanded',open);
  }
  $('#menu').onclick=()=>{
    const open=!$('#links').classList.contains('open');
    menu(open);
    if(open)$('#links a').focus();
  };
  document.addEventListener('keydown', e=>{
    if(e.key==='Escape' && $('#links').classList.contains('open')) {
      menu(false);
      $('#menu').focus();
    }
  });
  document.addEventListener('click', e=>{
    if (!e.target.closest('#menu')) menu(false);
    const link=e.target.closest('a[href^="#"]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    moveTo($(link.hash));
  });
  document.addEventListener('focusin',e=>{if(!e.target.closest('header'))menu(false)});
  document.querySelectorAll('details').forEach(d=>d.ontoggle=()=>ScrollTrigger?.refresh());

  // Use the venue's civil date. UTC arithmetic keeps daylight saving out of the grid.
  const parts = new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'numeric',day:'numeric'})
    .formatToParts(new Date());
  const part = type => Number(parts.find(p=>p.type===type).value);
  const year=part('year'), month=part('month')-1;
  const today=Date.UTC(year,month,part('day'));
  const dateText = opts => new Intl.DateTimeFormat('en-US',{...opts,timeZone:'UTC'}).format;
  const monthText=dateText({month:'long',year:'numeric'});
  const fullText=dateText({dateStyle:'full'});
  const titleText=dateText({weekday:'long',month:'long',day:'numeric'});
  const shortText=dateText({month:'short',day:'numeric',year:'numeric'});
  const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format;
  const peakMonths=[5,6,9,10];
  const seeds=[139,673,277,937,797,191,107,293,557,829,523,211];
  const months=[], days=[];
  for(let i=0;i<18;i++){
    const start=new Date(Date.UTC(year,month+i,1));
    const m=start.getUTCMonth()+1, y=start.getUTCFullYear();
    const peak=peakMonths.includes(m);
    const seed=seeds[m-1]+y*7;
    const monthDays=[];
    // One open Saturday in each peak month. Other dates use a fixed
    // calendar seed so advancing the 18-month window never rerolls a date.
    for(let d=1;d<=new Date(Date.UTC(y,m,0)).getUTCDate();d++){
      const time=Date.UTC(y,m-1,d), dow=new Date(time).getUTCDay();
      const sat=dow===6, weekend=dow===5 || dow===0;
      const n=((d*seed*37+d*d*31)%100);
      let state=n<(sat?44:weekend?35:12)?'Booked':n<(sat?60:weekend?53:24)?'Hold':'Available';
      if(sat && peak) state=Math.floor((d-1)/7)===seed%4?'Available':'Booked';
      const day={time,m,d,dow,i,state,peak,sat,weekend,idx:days.length};
      monthDays.push(day);
      if(time>=today) days.push(day);
    }
    months.push({start,days:monthDays});
  }
  const available = day=>day.state==='Available';
  const openSaturday = d => d.sat && available(d);
  const outdoors = day=>day.m>=4 && day.m<=11;
  const guests=$('#guests');
  const count=()=>Number(guests.value);
  const fits=day=>count()<=180 || outdoors(day);
  let chosen=days.find(d=>d.m===6 && openSaturday(d)) || days.find(openSaturday);
  function quote(day) {
    const base=day.sat?(day.peak?9800:7200):day.weekend?5900:3800;
    const tent=count()>180;
    const winter=!tent && (day.m>=11 || day.m<=3);
    const space=!fits(day)?'Barn only, up to 180 guests':tent?'Orchard lawn with tent':winter?'Limestone barn only':'Limestone barn & orchard lawn';
    const change=tent && fits(day)?2400:winter?-base*.3:0;
    const label=day.sat?(day.peak?'Peak Saturday':'Saturday'):day.weekend?(day.dow?'Friday':'Sunday'):'Weekday';
    return {space,base,change,label,total:fits(day)?base+change:null};
  }

  function paintMonth() {
    const {start,days:dates}=months[chosen.i];
    $('#month').textContent=monthText(start);
    $('#prev').disabled=chosen.i===0;
    $('#next').disabled=chosen.i===17;
    const grid=$('.days');
    grid.replaceChildren();
    for(const day of dates){
      const past=day.time<today;
      const el=document.createElement(past?'span':'button');
      if(day.d===1)el.style.gridColumnStart=day.dow+1;
      if(past){
        el.className='past';
        el.textContent=day.d;
        el.setAttribute('aria-hidden','true');
      } else {
        el.innerHTML='<span>'+day.d+'</span>';
        el.dataset.state=day.state;
        el.dataset.index=day.idx;
        el.setAttribute('aria-label',fullText(day.time)+', '+(day.state==='Hold'?'7-day hold':day.state));
        el.onclick=()=>{
          select(day,true);
          revealEstimate();
        };
        el.onkeydown=e=>{
          const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:7,ArrowUp:-7}[e.key];
          if(!step)return;
          e.preventDefault();
          const next=days[day.idx+step];
          if(next)select(next,true);
        };
      }
      grid.append(el);
    }
  }
  let season='summer', sceneVersion=0;
  async function landscape(m){
    const next=m===12 || m<=2?'winter':m<=5?'spring':m<=8?'summer':'fall';
    if(season===next)return;
    const version=++sceneVersion;
    season=next;
    if(variant==='doors'){
      $('.scene').dataset.season=next;
      return;
    }
    const layers=['hills','orchard','grass'].map(name=>{
      const print=new Image();
      print.alt='';
      print.src='assets/'+next+'-'+name+'.webp?v=20261222';
      return [$('.'+name),print];
    });
    // Commit one season at a time, even if someone pages rapidly.
    try{await Promise.all(layers.map(([,img])=>img.decode()))}
    catch{if(version===sceneVersion)season=null;return}
    if(version!==sceneVersion)return;
    for(const [plane,print] of layers){
      const old=plane.querySelector('img:last-of-type');
      old.after(print);
      if(motionOK() && print.animate){
        print.animate([{opacity:0},{opacity:1}],{duration:500,easing:'ease-in-out'}).onfinish=()=>old.remove();
      }else old.remove();
    }
  }
  function roll(el,price,prefix=''){
    const value=prefix+usd(price);
    if(el.textContent===value)return;
    const before=Number(el.dataset.amount);
    const previous=el.textContent;
    el.dataset.amount=price;
    el.textContent=value;
    if(motionOK() && Number.isFinite(before) && el.animate){
      const dir=price>before?1:-1;
      const reel=document.createElement('span');
      reel.className='reel';
      reel.dataset.previous=previous;
      reel.style.setProperty('--travel',dir*100+'%');
      reel.textContent=value;
      el.replaceChildren(reel);
      reel.animate([{transform:'translateY('+dir*100+'%)'},{transform:'translateY(0)'}],
        {duration:430,easing:'cubic-bezier(.19,.75,.19,1)'}).onfinish=()=>{
          if(reel.parentNode===el)el.textContent=value;
        };
    }
  }
  function select(day, focus=false){
    const changed=chosen.i!==day.i || !$('.days button');
    chosen=day;
    if(changed)paintMonth();
    for(const btn of document.querySelectorAll('.days button')){
      const selected=+btn.dataset.index===day.idx;
      btn.setAttribute('aria-pressed',selected);
      btn.tabIndex=selected?0:-1;
      if(selected && focus)btn.focus({preventScroll:true});
    }
    landscape(day.m);
    render();
  }
  function stepMonth(step){
    const options=months[chosen.i+step].days.filter(d=>d.time>=today);
    const target=options.find(d=>available(d)&&d.d>=chosen.d) || options.find(available) || options[0];
    select(target);
    if(target.i===0) $('#next').focus({preventScroll:true});
    if(target.i===17) $('#prev').focus({preventScroll:true});
  }
  // On a phone, bring the calendar and quote into view together after a pick.
  // Leave the scroll position alone while comparing dates or using arrow keys.
  function revealEstimate(){
    if(!matchMedia(compact).matches || $('#dates').getBoundingClientRect().top<40)return;
    const end=$('#cost').hidden?$('#alternatives'):$('#cost');
    if(end.getBoundingClientRect().bottom<=innerHeight)return;
    if(lenis)lenis.scrollTo($('#dates'),{offset:-6,duration:.55});
    else $('#dates').scrollIntoView({block:'start'});
  }
  $('#prev').onclick=()=>stepMonth(-1);
  $('#next').onclick=()=>stepMonth(1);
  $('#saturdays').onclick=()=>{
    const matches=days.filter(day=>openSaturday(day)&&fits(day));
    select(matches.find(day=>day.time>chosen.time) || matches[0]);
    revealEstimate();
  };
  function showForm(){
    $('#request').hidden=false;
    $('#confirmation').hidden=true;
  }
  // Keep the price in reach while the calendar is on screen, then let the
  // itemized quote take over when it clears the bottom bar.
  const bar=$('#date-bar');
  if(typeof IntersectionObserver!=='undefined'){
    const calendar=$('.calendar'), totalRow=$('.total'), alternatives=$('#alternatives');
    const visible=new Set();
    const barObserver=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting)visible.add(entry.target);
        else visible.delete(entry.target);
      }
      bar.hidden=!visible.has(calendar) || visible.has(totalRow) || visible.has(alternatives);
    },{rootMargin:'0px 0px -84px'});
    for(const element of [calendar,totalRow,alternatives])barObserver.observe(element);
  }
  let recap;
  function render(){
    showForm();
    const {base,change,label,total,space}=quote(chosen);
    const fit=total!==null, booked=chosen.state==='Booked', hold=chosen.state==='Hold';
    const state=hold?'7-day hold':chosen.state;
    $('#selected').textContent=titleText(chosen.time);
    $('#status').textContent=state;
    $('#status').dataset.state=chosen.state;
    $('#space').textContent=space;
    $('#count').textContent=count();
    guests.style.setProperty('--progress',(count()-50)/2+'%');
    guests.setAttribute('aria-valuetext',count()+' guests');
    $('#cost').hidden=!fit;
    $('#base-label').textContent=label+' rental';
    roll($('#base'),base);
    $('#change').hidden=!change;
    $('#change span').textContent=change>0?'Lawn tent':'Barn discount (30%)';
    roll($('#change span:last-child'),Math.abs(change),change>0?'+':'−');
    if(fit)roll($('#total'),total);
    $('#ask').hidden=!fit || booked;
    $('#ask').textContent=hold?'Ask about the waitlist':'Inquire about this date';
    $('#bar-date').textContent=shortText(chosen.time);
    $('#bar-status').textContent=state;
    $('#bar-label').textContent=!fit?'Capacity':booked?'Example rate':'Estimated total';
    if(fit)roll($('#bar-total'),total);
    else {
      delete $('#bar-total').dataset.amount;
      $('#bar-total').textContent='180 max';
    }
    $('#date-bar a').href=$('#ask').hidden?'#alternatives':'#inquiry';
    $('#date-bar a').textContent=$('#ask').hidden?'Other dates':hold?'Waitlist':'Inquire';
    $('#alternatives').hidden=fit && !booked && !hold;
    $('#explain').textContent=!fit?'This date doesn’t fit '+count()+' guests. The lawn is open April through November. Closest open dates':
      booked?'Already booked. Try a nearby open date':hold?'Another couple has a seven-day hold. Nearby open dates':'';
    $('#suggestions').replaceChildren();
    if(!$('#alternatives').hidden){
      const distance=d=>Math.abs(chosen.time-d.time);
      const options=days.filter(d=>fits(d)&&available(d)).sort((a,b)=>distance(a)-distance(b)).slice(0,3);
      for(const d of options){
        const btn=document.createElement('button');
        btn.textContent=shortText(d.time);
        btn.onclick=()=>{select(d);moveTo($('#dates'),$('.days [aria-pressed=true]'))};
        $('#suggestions').append(btn);
      }
    }
    recap=[fullText(chosen.time)+' ('+state+')',count()+' guests',space,
      !fit?'No space for this group':(booked?'Example rate ':hold?'Waitlist estimate ':'Estimated total ')+usd(total)];
    if(!fit || booked)recap.push('Choose another date to inquire.');
    $('#recap').replaceChildren(...recap.map(line=>{
      const span=document.createElement('span');
      span.textContent=line;
      return span;
    }));
    $('#announce').textContent=recap.join('. ');
    $('#request').hidden=!fit || booked;
    lenis?.resize();
  }
  guests.addEventListener('input',render);
  $('#request').onsubmit=e=>{
    e.preventDefault();
    if(!fits(chosen)||chosen.state==='Booked')return;
    const data=new FormData(e.currentTarget);
    const answers=['names','email','phone','notes'].map(key=>[key[0].toUpperCase()+key.slice(1),data.get(key).trim() || 'None']);
    $('#answers').replaceChildren();
    for(const [label,value] of answers){
      const row=document.createElement('div');
      row.innerHTML='<dt></dt><dd></dd>';
      row.firstChild.textContent=label;
      row.lastChild.textContent=value;
      $('#answers').append(row);
    }
    const body=[...recap,'',...answers.map(a=>a.join(' — '))].join('\n');
    $('#mail').href='mailto:hello@harrowfield.example?subject='+encodeURIComponent((chosen.state==='Hold'?'Waitlist for ':'Wedding inquiry for ')+fullText(chosen.time))+'&body='+encodeURIComponent(body);
    $('#request').hidden=true;
    $('#confirmation').hidden=false;
    lenis?.resize();
    moveTo($('#inquiry'),$('#confirmation h3'));
  };
  $('#edit').onclick=()=>{showForm();lenis?.resize();moveTo($('#inquiry'),$('#request input'))};
  opening.intro?.();
  hangLights();
  select(chosen);
  setupMotion();
  document.documentElement.classList.remove('frosting');
})();
