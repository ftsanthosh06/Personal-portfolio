
(() => {
'use strict';
gsap.registerPlugin(ScrollTrigger);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const LERP=0.12;

/* smooth scrolling (Lenis + GSAP ScrollTrigger sync) */
let lenis=null;
if(window.Lenis&&!reduce){
  lenis=new Lenis({
    duration:1.2,
    easing:t=>Math.min(1,1.001-Math.pow(2,-10*t)),
    smoothWheel:true,
    wheelMultiplier:.95,
    touchMultiplier:1.35
  });
  lenis.on('scroll',ScrollTrigger.update);
  gsap.ticker.add(time=>lenis.raf(time*1000));
  gsap.ticker.lagSmoothing(0);
}
function smoothScrollTo(target,opts){
  const o=opts||{};
  if(lenis){lenis.scrollTo(target,o)}
  else if(typeof target==='number'){window.scrollTo({top:target,behavior:o.immediate||reduce?'auto':'smooth'})}
  else if(target){window.scrollTo({top:target.getBoundingClientRect().top+window.scrollY,behavior:o.immediate||reduce?'auto':'smooth'})}
}

/* split hero title */
const title=document.getElementById('title');
title.querySelectorAll('.ln').forEach(l=>{l.innerHTML=[...l.textContent].map(c=>`<span class="ch" aria-hidden="true"><span>${c===' '?'&nbsp;':c}</span></span>`).join('')});
const chars=title.querySelectorAll('.ch>span');

/* preloader → shutter → hero */
const pre=document.querySelector('.pre'),pct=document.getElementById('pct');
function intro(){
  if(reduce){pre.remove();msgEl.textContent=msgs[0];return}
  const n={v:0};
  gsap.set(chars,{yPercent:110});
  gsap.timeline()
   .to(n,{v:100,duration:2,ease:'power2.inOut',onUpdate:()=>pct.textContent=String(Math.round(n.v)).padStart(2,'0')+'%'})
   .to(pct,{opacity:0,duration:.25})
   .to('.pre .t',{yPercent:-101,duration:1,ease:'expo.inOut'},'>')
   .to('.pre .b',{yPercent:101,duration:1,ease:'expo.inOut'},'<')
   .to(chars,{yPercent:0,duration:1.1,ease:'expo.out',stagger:.06},'-=.45')
   .add(()=>pre.remove())
   .add(typeLoop);
}
const msgs=['Hello, I’m Santhosh Kumar C.','Full-stack developer in Trichy.','Built Movie-Mate & ResumeForge.','Scroll to step inside.'];
const msgEl=document.getElementById('msg');
function typeLoop(){let i=0,j=0,del=false;(function s(){const w=msgs[i];msgEl.textContent=w.slice(0,j);
  if(!del&&j===w.length){del=true;return setTimeout(s,1600)}
  if(del&&j===0){del=false;i=(i+1)%msgs.length}
  j+=del?-1:1;setTimeout(s,del?28:55)})()}
intro();

/* unified 0.12 lerp state for pointer, cursor, magnetic pills, satellites, 3D tilt & canvas */
const ptr={tx:innerWidth/2,ty:innerHeight/2,x:innerWidth/2,y:innerHeight/2,vx:0,vy:0,active:false};
function setPtrTarget(x,y){
  ptr.tx=x;ptr.ty=y;
  if(!ptr.active){ptr.x=x;ptr.y=y;ptr.active=true}
}
addEventListener('pointermove',e=>setPtrTarget(e.clientX,e.clientY),{passive:true});
addEventListener('pointerdown',e=>setPtrTarget(e.clientX,e.clientY),{passive:true});
addEventListener('touchmove',e=>{if(e.touches[0])setPtrTarget(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});

const lerpItems=[];
function regLerp(el,mode='move'){
  const item={el,mode,active:false,dirty:false,x:0,y:0,tx:0,ty:0,s:1,ts:1,r:0,tr:0,rx:0,trx:0,ry:0,try:0};
  lerpItems.push(item);
  return item;
}

/* cursor + badge + magnetic (driven by 0.12 lerp in RAF) */
const dotEl=document.querySelector('.dot'),bdEl=document.querySelector('.badge');
const curDot={x:innerWidth/2,y:innerHeight/2,s:1,ts:1};
const curBd={x:innerWidth/2,y:innerHeight/2,s:0,ts:0};
if(fine&&!reduce){
  document.querySelectorAll('[data-explore]').forEach(el=>{
    el.addEventListener('pointerenter',()=>{curBd.ts=1;curDot.ts=0});
    el.addEventListener('pointerleave',()=>{curBd.ts=0;curDot.ts=1});
  });
  document.querySelectorAll('.mag').forEach(el=>{
    const it=regLerp(el,'move');
    el.addEventListener('pointermove',e=>{
      const r=el.getBoundingClientRect();
      it.active=true;it.dirty=true;
      it.tx=(e.clientX-r.left-r.width/2)*.42;
      it.ty=(e.clientY-r.top-r.height/2)*.42;
    });
    el.addEventListener('pointerleave',()=>{it.active=false;it.tx=0;it.ty=0});
  });
}

/* hero canvas + unified 0.12 RAF lerp loop */
const cv=document.getElementById('fx'),cx=cv.getContext('2d'),lidEl=document.querySelector('.lid');
let W,H,dpr=Math.min(devicePixelRatio||1,2);
function size(){W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0)}
size();addEventListener('resize',size);
const blobs=[{hx:.28,hy:.38,r:.2,c:'#E85D2A'},{hx:.72,hy:.3,r:.15,c:'#4C7E84'},{hx:.55,hy:.62,r:.11,c:'#F5EFE2'}].map((b,i)=>({...b,x:0,y:0,vx:0,vy:0,ph:i*2.1}));
let scrollK=0,lidRx=0,lidRy=0;
ScrollTrigger.create({trigger:'.intro',start:'top top',end:'+=185%',onUpdate:s=>scrollK=s.progress});
function path(b,t,k){
  const R=Math.min(W,H)*b.r*(1+scrollK*.5)*k;
  cx.beginPath();
  for(let i=0;i<=64;i++){
    const a=i/64*Math.PI*2,sp=Math.min(Math.hypot(b.vx,b.vy)/30,.35);
    const r=R*(1+.12*Math.sin(a*3+t+b.ph)+.08*Math.sin(a*5-t*1.3)+sp*Math.sin(a*2+t*3));
    const x=b.x+Math.cos(a)*r,y=b.y+Math.sin(a)*r;i?cx.lineTo(x,y):cx.moveTo(x,y);
  }
  cx.closePath();
}
function poly(x,y,r,n,rot){cx.beginPath();for(let i=0;i<=n;i++){const a=rot+i/n*Math.PI*2;i?cx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):cx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}}

let renderPendulum=null;
function frame(ts){
  const px=ptr.x,py=ptr.y;
  ptr.x+=(ptr.tx-ptr.x)*LERP;
  ptr.y+=(ptr.ty-ptr.y)*LERP;
  ptr.vx=ptr.x-px;
  ptr.vy=ptr.y-py;

  if(fine&&!reduce){
    curDot.x+=(ptr.tx-curDot.x)*LERP;
    curDot.y+=(ptr.ty-curDot.y)*LERP;
    curDot.s+=(curDot.ts-curDot.s)*LERP;
    dotEl.style.transform=`translate3d(${curDot.x.toFixed(2)}px,${curDot.y.toFixed(2)}px,0) scale(${curDot.s.toFixed(3)})`;

    curBd.x+=(curDot.x-curBd.x)*LERP;
    curBd.y+=(curDot.y-curBd.y)*LERP;
    curBd.s+=(curBd.ts-curBd.s)*LERP;
    bdEl.style.transform=`translate3d(${curBd.x.toFixed(2)}px,${curBd.y.toFixed(2)}px,0) scale(${curBd.s.toFixed(3)})`;

    if(scrollK<.18){
      const tRx=ptr.active?((ptr.y/innerHeight-.5)*-5)*(1-scrollK/.18):0;
      const tRy=ptr.active?((ptr.x/innerWidth-.5)*6)*(1-scrollK/.18):0;
      lidRx+=(tRx-lidRx)*LERP;
      lidRy+=(tRy-lidRy)*LERP;
      lidEl.style.transform=`perspective(1200px) rotateX(${lidRx.toFixed(2)}deg) rotateY(${lidRy.toFixed(2)}deg)`;
    }else if(lidRx!==0||lidRy!==0){
      lidRx=0;lidRy=0;lidEl.style.transform='';
    }
  }

  for(const it of lerpItems){
    if(!it.dirty)continue;
    if(it.mode==='tilt'){
      it.rx+=(it.trx-it.rx)*LERP;
      it.ry+=(it.try-it.ry)*LERP;
      it.s+=(it.ts-it.s)*LERP;
      const moving=it.active||Math.abs(it.rx)>.02||Math.abs(it.ry)>.02||Math.abs(it.s-1)>.003;
      if(moving){
        it.el.style.transform=`perspective(900px) rotateX(${it.rx.toFixed(2)}deg) rotateY(${it.ry.toFixed(2)}deg) scale(${it.s.toFixed(3)})`;
      }else{
        it.rx=0;it.ry=0;it.s=1;it.dirty=false;
        it.el.style.transform='';
      }
    }else{
      it.x+=(it.tx-it.x)*LERP;
      it.y+=(it.ty-it.y)*LERP;
      if(it.mode==='sat'){
        it.s+=(it.ts-it.s)*LERP;
        it.r+=(it.tr-it.r)*LERP;
        const moving=it.active||Math.abs(it.x)>.02||Math.abs(it.y)>.02||Math.abs(it.s-1)>.003||Math.abs(it.r)>.02;
        if(moving){
          it.el.style.transform=`translate3d(${it.x.toFixed(2)}px,${it.y.toFixed(2)}px,0) scale(${it.s.toFixed(3)}) rotate(${it.r.toFixed(2)}deg)`;
        }else{
          it.x=0;it.y=0;it.s=1;it.r=0;it.dirty=false;
          it.el.style.transform='';
        }
      }else{
        const moving=it.active||Math.abs(it.x)>.02||Math.abs(it.y)>.02;
        if(moving){
          it.el.style.transform=`translate3d(${it.x.toFixed(2)}px,${it.y.toFixed(2)}px,0)`;
        }else{
          it.x=0;it.y=0;it.dirty=false;
          it.el.style.transform='';
        }
      }
    }
  }

  const t=ts/1000;
  if(scrollK<.98){
    cx.clearRect(0,0,W,H);
    const rect=cv.getBoundingClientRect();
    for(const b of blobs){
      const tx=b.hx*W+Math.sin(t*.4+b.ph)*W*.04,ty=b.hy*H+Math.cos(t*.5+b.ph)*H*.05;
      if(!b.x){b.x=tx;b.y=ty}
      const k=rect.width/W||1,dx=(ptr.x-rect.left)/k-b.x,dy=(ptr.y-rect.top)/k-b.y,d=Math.hypot(dx,dy);
      if(ptr.active&&d<Math.min(W,H)*.42){b.vx+=ptr.vx*.14;b.vy+=ptr.vy*.14}
      b.vx+=(tx-b.x)*.01;b.vy+=(ty-b.y)*.01;b.vx*=.9;b.vy*=.9;b.x+=b.vx;b.y+=b.vy;
      const g=cx.createRadialGradient(b.x-20,b.y-20,5,b.x,b.y,Math.min(W,H)*b.r*1.3);
      g.addColorStop(0,'#FAF6EC');g.addColorStop(.28,b.c);g.addColorStop(1,'rgba(8,36,40,.92)');
      path(b,t,1);cx.globalAlpha=.9;cx.fillStyle=g;cx.fill();
      cx.globalAlpha=.55;cx.lineWidth=1;cx.strokeStyle=b.c;path(b,t*.7,1.35);cx.stroke();
      cx.strokeStyle=b.c==='#E85D2A'?'#F5EFE2':'#FF7847';poly(b.x,b.y,Math.min(W,H)*b.r*1.7,6,t*.3+b.ph);cx.stroke();
    }
    cx.globalAlpha=1;
  }
  if(renderPendulum)renderPendulum(t);
  if(!reduce)requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if(reduce)setTimeout(()=>requestAnimationFrame(frame),0);

/* Ripple Wave tap helper */
function attachRipple(el){
  if(!el.querySelector(':scope > .ripple-layer')){
    const layer=document.createElement('span');
    layer.className='ripple-layer';
    layer.setAttribute('aria-hidden','true');
    el.prepend(layer);
  }
  el.addEventListener('pointerdown',e=>{
    if(el.disabled||reduce)return;
    const layer=el.querySelector(':scope > .ripple-layer'),r=el.getBoundingClientRect();
    const cx=e.clientX?e.clientX-r.left:r.width/2,cy=e.clientY?e.clientY-r.top:r.height/2;
    const size=Math.max(r.width,r.height)*2.25;
    const wave=document.createElement('span');
    wave.className='ripple-wave';
    wave.style.width=wave.style.height=size+'px';
    wave.style.left=(cx-size/2)+'px';
    wave.style.top=(cy-size/2)+'px';
    layer.appendChild(wave);
    wave.addEventListener('animationend',()=>wave.remove(),{once:true});
  });
}

/* Awwwards Detaching Arrow Satellite + Elastic Border-Radius Squish + Ripple Wave */
const ARROW_SVG='<svg viewBox="0 0 16 16"><path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function setBtnLabel(btn,txt){
  const lbl=btn.querySelector('.btn-lbl');
  if(lbl)lbl.textContent=txt;else btn.textContent=txt;
}
(function initAwButtons(){
  document.querySelectorAll('.btn,.g-btn,.hobby-btn,.rs-corner').forEach(btn=>{
    btn.classList.add('aw-btn');
    if(!btn.querySelector('.btn-lbl')){
      const lbl=document.createElement('span');
      lbl.className='btn-lbl';
      lbl.textContent=btn.textContent.trim();
      btn.textContent='';
      btn.appendChild(lbl);
    }
    attachRipple(btn);
    if(!btn.querySelector('.sat')){
      const sat=document.createElement('span');
      sat.className='sat';
      sat.setAttribute('aria-hidden','true');
      sat.innerHTML=ARROW_SVG;
      btn.appendChild(sat);
    }
    if(reduce)return;
    const sat=btn.querySelector('.sat'),satL=regLerp(sat,'sat'),isBig=btn.classList.contains('btn'),detach=isBig?14:8;
    btn.addEventListener('pointerenter',()=>{
      if(btn.disabled)return;
      gsap.fromTo(btn,{scaleX:1.07,scaleY:.92},{scaleX:1,scaleY:1,duration:.55,ease:'elastic.out(1.1,.38)',overwrite:'auto'});
      satL.active=true;satL.dirty=true;
      satL.tx=detach;satL.ty=-2;satL.ts=1.15;satL.tr=10;
    });
    if(fine){
      btn.addEventListener('pointermove',e=>{
        if(btn.disabled)return;
        const r=btn.getBoundingClientRect();
        satL.active=true;satL.dirty=true;
        satL.tx=detach+(e.clientX-r.left-r.width/2)*.22;
        satL.ty=-2+(e.clientY-r.top-r.height/2)*.22;
      });
    }
    btn.addEventListener('pointerleave',()=>{
      gsap.to(btn,{scaleX:1,scaleY:1,duration:.45,ease:'elastic.out(1,.45)',overwrite:'auto'});
      satL.active=false;
      satL.tx=0;satL.ty=0;satL.ts=1;satL.tr=0;
    });
  });
})();

/* Static boxes outside #work: 3D tilt (0.12 lerp) + Detaching Arrow Satellite + Elastic Border-Radius Squish */
(function initAwBoxes(){
  document.querySelectorAll('.skill,.hobby-card,.resume-glass').forEach(box=>{
    box.classList.add('aw-box');
    if(!box.querySelector(':scope > .box-sat')){
      const sat=document.createElement('span');
      sat.className='box-sat';
      sat.setAttribute('aria-hidden','true');
      sat.innerHTML=ARROW_SVG;
      box.appendChild(sat);
    }
    if(reduce)return;
    const sat=box.querySelector(':scope > .box-sat'),satL=regLerp(sat,'sat');
    const tiltL=box.classList.contains('resume-glass')?null:regLerp(box,'tilt');
    box.addEventListener('pointerenter',()=>{
      satL.active=true;satL.dirty=true;
      satL.tx=10;satL.ty=-10;satL.ts=1.18;satL.tr=14;
      if(tiltL){tiltL.active=true;tiltL.dirty=true;tiltL.ts=1.015;}
    });
    if(fine){
      box.addEventListener('pointermove',e=>{
        const r=box.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width-.5,ny=(e.clientY-r.top)/r.height-.5;
        satL.active=true;satL.dirty=true;
        satL.tx=10+nx*14;satL.ty=-10+ny*14;
        if(tiltL){tiltL.active=true;tiltL.dirty=true;tiltL.trx=ny*-5;tiltL.try=nx*6}
      });
    }
    box.addEventListener('pointerleave',()=>{
      satL.active=false;
      satL.tx=0;satL.ty=0;satL.ts=1;satL.tr=0;
      if(tiltL){tiltL.active=false;tiltL.trx=0;tiltL.try=0;tiltL.ts=1;}
    });
  });
})();

/* Three.js 3D Pendulum Landing Stage: swings across, shifts color palette & message each pass */
(function initPendulum3D(){
  const section=document.getElementById('pendulum'),canvas=document.getElementById('pendulum3d');
  const msgNode=document.getElementById('pendMsg'),subNode=document.getElementById('pendSub'),palNode=document.getElementById('pendPalette'),tagNode=section.querySelector('.pend-tag');
  const dots=document.querySelectorAll('.pend-dot'),nudgeBtn=document.getElementById('pendNudge');

  const states=[
    {name:'DEEP TEAL · ANTON',title:'CRAFTING FULL-STACK SYSTEMS',sub:'React JS, Python, MySQL & PostgreSQL engineered clearly.',bob:0xFF7847,ring:0xF5EFE2},
    {name:'WARM CREAM · INSTRUMENT SERIF',title:'Movie-Mate & ResumeForge',sub:'Movie discovery on Render/Vercel & tailored PDF matching.',bob:0xC24115,ring:0x082428},
    {name:'BURNT ORANGE · SYNE DISPLAY',title:'PRECISION IN EVERY MOTION',sub:'Weighted 0.12 lerp physics, 3D geometry & tactile ripples.',bob:0x082428,ring:0xFAF6EC},
    {name:'ABYSSAL TEAL · SPACE MONO',title:'READY TO BUILD WITH YOU',sub:'Open to Trichy, Chennai, Live, Remote & Hybrid roles.',bob:0xFF8856,ring:0xF5EFE2},
    {name:'MIDNIGHT INDIGO · SYNE DISPLAY',title:'SHIPPING REAL WEB APPS',sub:'Full-stack builds with React, Flask, MySQL & Neon PostgreSQL.',bob:0xFBBF24,ring:0xA5B4FC},
    {name:'EMERALD INK · SPACE MONO',title:'CLEAN CODE & SOLID SCHEMA',sub:'Relational data models, REST endpoints & secure hashing.',bob:0x34D399,ring:0xD1FAE5},
    {name:'ROYAL PLUM · ANTON',title:'MOVIE-MATE LIVE PLATFORM',sub:'Community ratings, search filters & tailored recommendations.',bob:0xF472B6,ring:0xE9D5FF},
    {name:'OCHRE GOLD · INSTRUMENT SERIF',title:'ResumeForge AI Workspace',sub:'Multiple tailored versions, ReportLab PDFs & TF-IDF matching.',bob:0x082428,ring:0xFFFBEB},
    {name:'CRIMSON VELVET · SYNE DISPLAY',title:'DEBUG · TEST · ITERATE',sub:'Sharpened through internship delivery & chess strategy.',bob:0xFB7185,ring:0xFFE4E6},
    {name:'SLATE COBALT · SPACE MONO',title:'CLOUD READY DEPLOYMENTS',sub:'Automated GitHub workflows live on Render and Vercel.',bob:0x38BDF8,ring:0xBAE6FD},
    {name:'SAGE PARCHMENT · ANTON',title:'B.SC. COMPUTER SCIENCE',sub:'St. Joseph’s College · 06/2024 – 05/2027 · CGPA 7.36 / 10.',bob:0xC24115,ring:0x0F383D}
  ];
  let idx=0,lastSign=1,swingBoost=0,manualHold=0,lastSwitch=0,scramRaf=0,glitchTimer=null;
  const GLYPHS='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·-';

  function scrambleGlitch(el,target,ms,withGlitch){
    if(withGlitch&&scramRaf)cancelAnimationFrame(scramRaf);
    if(reduce){
      el.textContent=target;
      if(withGlitch){el.setAttribute('data-text',target);el.classList.remove('is-glitching')}
      return;
    }
    if(withGlitch){
      el.classList.add('is-glitching');
      if(glitchTimer)clearTimeout(glitchTimer);
    }
    const start=performance.now();
    function tick(now){
      const p=Math.min((now-start)/ms,1);
      const locked=Math.floor(Math.pow(p,.7)*target.length);
      let out='';
      for(let i=0;i<target.length;i++){
        const ch=target[i];
        if(ch===' '||ch==='·'||ch==='-'){out+=ch;continue}
        out+=i<locked?ch:GLYPHS[(Math.random()*GLYPHS.length)|0];
      }
      el.textContent=out;
      if(withGlitch)el.setAttribute('data-text',out);
      if(p<1){
        const id=requestAnimationFrame(tick);
        if(withGlitch)scramRaf=id;
      }else{
        el.textContent=target;
        if(withGlitch){
          el.setAttribute('data-text',target);
          glitchTimer=setTimeout(()=>el.classList.remove('is-glitching'),55);
        }
      }
    }
    const id=requestAnimationFrame(tick);
    if(withGlitch)scramRaf=id;
  }

  function setPendulumState(nextIdx,animate=true){
    idx=((nextIdx%states.length)+states.length)%states.length;
    lastSwitch=performance.now();
    const st=states[idx];
    section.setAttribute('data-state',String(idx));
    tagNode.textContent=`${String(idx+1).padStart(2,'0')} / ${String(states.length).padStart(2,'0')} · 3D PENDULUM MOTION`;
    dots.forEach((d,i)=>d.classList.toggle('is-active',i===idx));
    if(animate&&!reduce){
      scrambleGlitch(msgNode,st.title,280,true);
      scrambleGlitch(palNode,st.name,220,false);
      gsap.fromTo(subNode,{y:10,opacity:0},{y:0,opacity:1,duration:.4,ease:'expo.out',overwrite:'auto'});
    }else{
      msgNode.textContent=st.title;
      msgNode.setAttribute('data-text',st.title);
      palNode.textContent=st.name;
    }
    subNode.textContent=st.sub;
    if(bobMat&&ringMat){
      bobMat.color.setHex(st.bob);
      bobMat.emissive.setHex(st.bob);
      ringMat.color.setHex(st.ring);
    }
  }

  dots.forEach(d=>d.addEventListener('click',()=>{manualHold=performance.now()+3500;setPendulumState(Number(d.dataset.pend),true)}));
  nudgeBtn.addEventListener('click',()=>{swingBoost=.48;manualHold=performance.now()+3500;setPendulumState(idx+1,true)});

  let renderer=null,scene=null,camera=null,pivot=null,bob=null,gimbal1=null,gimbal2=null,shards=[],bobMat=null,ringMat=null;
  if(window.THREE){
    try{
      renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
      scene=new THREE.Scene();
      camera=new THREE.PerspectiveCamera(46,1,.1,100);
      camera.position.set(0,.3,9.6);

      scene.add(new THREE.AmbientLight(0xFAF6EC,.75));
      const keyLight=new THREE.DirectionalLight(0xFF8856,1.45);keyLight.position.set(4,6,5);scene.add(keyLight);
      const rimLight=new THREE.PointLight(0xF5EFE2,1.25,28);rimLight.position.set(-5,-2,4);scene.add(rimLight);

      pivot=new THREE.Group();
      pivot.position.set(0,4.1,0);
      scene.add(pivot);

      const rodMat=new THREE.MeshStandardMaterial({color:0xF5EFE2,metalness:.55,roughness:.3,transparent:true,opacity:.65});
      const rod=new THREE.Mesh(new THREE.CylinderGeometry(.042,.042,5.6,12),rodMat);
      rod.position.y=-2.8;
      pivot.add(rod);

      bobMat=new THREE.MeshStandardMaterial({color:states[0].bob,emissive:states[0].bob,emissiveIntensity:.32,metalness:.35,roughness:.24,flatShading:true});
      bob=new THREE.Mesh(new THREE.IcosahedronGeometry(1.02,1),bobMat);
      bob.position.y=-5.6;
      pivot.add(bob);

      ringMat=new THREE.MeshBasicMaterial({color:states[0].ring,wireframe:true,transparent:true,opacity:.48});
      gimbal1=new THREE.Mesh(new THREE.TorusGeometry(1.58,.025,12,56),ringMat);
      gimbal1.position.y=-5.6;
      pivot.add(gimbal1);

      gimbal2=new THREE.Mesh(new THREE.TorusGeometry(2.12,.018,10,64),ringMat);
      gimbal2.position.y=-5.6;
      gimbal2.rotation.x=Math.PI/2.4;
      pivot.add(gimbal2);

      const shardGeo=new THREE.OctahedronGeometry(.24,0);
      for(let i=0;i<24;i++){
        const sh=new THREE.Mesh(shardGeo,ringMat);
        sh.position.set((Math.random()-.5)*16,(Math.random()-.5)*9,(Math.random()-.5)*5-1.2);
        sh.userData={sp:.4+Math.random()*.7,ph:Math.random()*6.28};
        scene.add(sh);shards.push(sh);
      }

      const resize3D=()=>{
        const w=section.clientWidth,h=section.clientHeight||640;
        renderer.setSize(w,h,false);
        camera.aspect=w/h;
        camera.updateProjectionMatrix();
      };
      resize3D();
      addEventListener('resize',resize3D);
    }catch(e){renderer=null}
  }

  let pendScroll=0,pendVisible=false;
  ScrollTrigger.create({trigger:section,start:'top bottom',end:'bottom top',onUpdate:s=>pendScroll=s.progress});
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>{pendVisible=entries[0].isIntersecting},{threshold:.02}).observe(section);
  }else{pendVisible=true}

  renderPendulum=t=>{
    if(!pendVisible)return;
    const amp=.82+swingBoost+pendScroll*.12;
    swingBoost*=.96;
    const angle=Math.sin(t*1.12)*amp;
    const sign=angle>=0?1:-1;
    if(sign!==lastSign){
      lastSign=sign;
      const now=performance.now();
      if(now>manualHold&&now-lastSwitch>1600)setPendulumState(idx+1,true);
    }
    if(renderer&&pivot){
      pivot.rotation.z=angle;
      bob.rotation.y=t*.7;
      bob.rotation.x=t*.4;
      gimbal1.rotation.y=t*1.1;
      gimbal1.rotation.x=Math.sin(t*.8)*.6;
      gimbal2.rotation.z=-t*.9;
      for(const sh of shards){
        sh.rotation.y=t*sh.userData.sp;
        sh.position.y+=Math.sin(t*sh.userData.sp+sh.userData.ph)*.003;
      }
      const nx=(ptr.x/innerWidth-.5),ny=(ptr.y/innerHeight-.5);
      camera.position.x+=(nx*1.5-camera.position.x)*LERP;
      camera.position.y+=(.3-ny*1.0-camera.position.y)*LERP;
      camera.lookAt(0,-.6,0);
      renderer.render(scene,camera);
    }
  };
  setPendulumState(0,false);
})();

/* curtain wipe navigation transition */
const curtain=document.querySelector('.curtain'),cAcc=curtain.querySelector('.curtain-accent'),cBg=curtain.querySelector('.curtain-bg'),cLabel=curtain.querySelector('.curtain-label');
gsap.set([cAcc,cBg],{y:0,yPercent:101});
let wiping=false;
document.querySelectorAll('nav a[href^="#"]').forEach(link=>{
  link.addEventListener('click',e=>{
    const href=link.getAttribute('href'),target=document.querySelector(href);
    if(!target)return;
    e.preventDefault();
    const jump=()=>{
      const anchor=target.parentElement&&target.parentElement.classList.contains('pin-spacer')?target.parentElement:target;
      const y=href==='#top'?0:anchor.getBoundingClientRect().top+window.scrollY;
      smoothScrollTo(y,{immediate:true});
      ScrollTrigger.update();
    };
    if(reduce){jump();return}
    if(wiping)return;
    wiping=true;
    curtain.style.pointerEvents='auto';
    cLabel.textContent=href==='#top'?'Santhosh':link.textContent.trim();
    gsap.set([cAcc,cBg],{y:0,yPercent:101});
    gsap.set(cLabel,{yPercent:35,opacity:0});
    gsap.timeline({onComplete:()=>{wiping=false;curtain.style.pointerEvents='none';ScrollTrigger.refresh()}})
     .to(cAcc,{yPercent:0,duration:.36,ease:'expo.inOut'})
     .to(cBg,{yPercent:0,duration:.42,ease:'expo.inOut'},'-=.3')
     .to(cLabel,{yPercent:0,opacity:1,duration:.24,ease:'power2.out'},'-=.18')
     .add(jump)
     .to(cLabel,{yPercent:-25,opacity:0,duration:.2,ease:'power2.in'},'+=.08')
     .to(cBg,{yPercent:-101,duration:.46,ease:'expo.inOut'},'-=.08')
     .to(cAcc,{yPercent:-101,duration:.4,ease:'expo.inOut'},'-=.36');
  });
});

/* interactive toolkit list: press eye to inspect project work (+ ripple wave) */
document.querySelectorAll('.skill-btn').forEach(btn=>{
  const li=btn.closest('li'),desc=li.querySelector('.skill-desc-inner p');
  attachRipple(btn);
  btn.addEventListener('click',()=>{
    const open=li.classList.toggle('is-open');
    btn.setAttribute('aria-expanded',String(open));
    if(open&&!reduce){
      gsap.fromTo(desc,{y:-8,opacity:0},{y:0,opacity:1,duration:.32,ease:'power2.out',clearProps:'transform,opacity'});
    }
    setTimeout(()=>ScrollTrigger.refresh(),340);
  });
});

/* hobbies: interactive AirPods music vibe + soft Web Audio ambient chord */
const musicCard=document.querySelector('.hobby-music'),musicBtn=musicCard.querySelector('.music-toggle'),musicStatus=document.getElementById('musicStatus');
let audioCtx=null,beatTimer=null;
function playSoftChord(){
  if(!audioCtx)return;
  const now=audioCtx.currentTime,freqs=[220,277.18,329.63,415.3];
  freqs.forEach((f,idx)=>{
    const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(f,now);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(.018,now+.25+idx*.04);
    gain.gain.exponentialRampToValueAtTime(.0001,now+1.8);
    osc.connect(gain);gain.connect(audioCtx.destination);
    osc.start(now+idx*.04);osc.stop(now+1.85);
  });
}
function stopAudio(){if(beatTimer){clearInterval(beatTimer);beatTimer=null}}
musicBtn.addEventListener('click',()=>{
  const playing=musicCard.classList.toggle('is-playing');
  musicBtn.setAttribute('aria-pressed',String(playing));
  setBtnLabel(musicBtn,playing?'Pause focus beat':'Play focus beat');
  musicStatus.textContent=playing?'Playing · AirPods connected':'Paused · Tap to tune in';
  if(playing){
    try{
      const Ctx=window.AudioContext||window.webkitAudioContext;
      if(Ctx){
        if(!audioCtx)audioCtx=new Ctx();
        if(audioCtx.state==='suspended')audioCtx.resume();
        playSoftChord();
        beatTimer=setInterval(playSoftChord,2200);
      }
    }catch(e){}
  }else{stopAudio()}
});

/* hobbies: interactive mini chessboard move sequence */
const chessMoves=[
  {label:'Start · White to play',wp:[1,3],bp:[1,0],wn:[3,3]},
  {label:'1. e4 · King’s Pawn',wp:[1,2],bp:[1,0],wn:[3,3]},
  {label:'1... e5 · Classical reply',wp:[1,2],bp:[1,1],wn:[3,3]},
  {label:'2. Nf3 · Knight develops',wp:[1,2],bp:[1,1],wn:[2,1]}
];
let moveIdx=0;
const chessBtn=document.getElementById('chessBtn'),chessBoard=document.getElementById('chessBoard'),chessStatus=document.getElementById('chessStatus');
const pWp=document.getElementById('pieceWp'),pBp=document.getElementById('pieceBp'),pWn=document.getElementById('pieceWn');
function stepChess(){
  moveIdx=(moveIdx+1)%chessMoves.length;
  const st=chessMoves[moveIdx];
  pWp.style.setProperty('--cx',st.wp[0]);pWp.style.setProperty('--cy',st.wp[1]);
  pBp.style.setProperty('--cx',st.bp[0]);pBp.style.setProperty('--cy',st.bp[1]);
  pWn.style.setProperty('--cx',st.wn[0]);pWn.style.setProperty('--cy',st.wn[1]);
  chessStatus.textContent=st.label;
}
chessBtn.addEventListener('click',stepChess);
chessBoard.addEventListener('click',stepChess);

/* laptop zoom intro */
const lap=document.querySelector('.lap'),disp=lap.querySelector('.disp'),l2=document.querySelector('.l2');
const oy=()=>(disp.offsetTop+disp.offsetHeight/2)/lap.offsetHeight*100;
const place=()=>gsap.set(lap,{xPercent:-50,yPercent:-oy(),transformOrigin:'50% '+oy()+'%'});
place();ScrollTrigger.addEventListener('refreshInit',place);
gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:'.intro',start:'top top',end:'+=185%',pin:true,scrub:.12,invalidateOnRefresh:true,
  onUpdate:s=>{l2.style.pointerEvents=s.progress>.55?'auto':'none'}}})
 .to(lap,{scale:()=>Math.max(innerWidth/disp.offsetWidth,innerHeight/disp.offsetHeight)*1.04,ease:'power1.out',duration:1},0)
 .to('.deco-intro',{scale:1.35,rotation:90,opacity:0,ease:'power1.out',duration:.65},0)
 .to('.base',{y:24,opacity:0,duration:.25},0)
 .to('.hint',{y:18,opacity:0,duration:.22},0)
 .to('.l1',{y:-18,opacity:0,duration:.24},.46)
 .to('#fx',{opacity:.18,duration:.28},.5)
 .to(l2,{opacity:1,duration:.28},.62)
 .from('.l2-inner > *',{y:26,opacity:0,stagger:.06,duration:.26},.65)
 .to({},{duration:.12});

/* project work cards: Lift & Shadow reveals + Shared-Element FLIP Morph modal */
const workCards=document.querySelectorAll('.work-card');
if(!reduce){
  workCards.forEach((card,i)=>{
    gsap.from(card,{y:36,opacity:0,duration:.78,delay:i*.1,ease:'expo.out',clearProps:'transform',
      scrollTrigger:{trigger:card,start:'top 86%'}});
  });
}

(function initWorkMorph(){
  const PROJECTS={
    moviemate:{
      num:'01',
      status:'Deployed · Internship',
      title:'Movie-Mate',
      stack:'React · Flask · MySQL',
      objective:'To develop a user-friendly platform where users can explore movies, submit ratings and reviews, and discover movies based on community feedback.',
      bullets:[
        'Enables users to write reviews, and provide ratings based on their viewing experience.',
        'Calculates average movie ratings and supports search and filtering for easier movie discovery.',
        'Provides recommendations based on ratings and user preferences to help users discover relevant movies.'
      ],
      tags:['React JS','Flask','MySQL','REST APIs','Render','Vercel']
    },
    resumeforge:{
      num:'02',
      status:'Ongoing · Full-Stack',
      title:'ResumeForge',
      stack:'Flask · PostgreSQL (Neon) · JavaScript · ReportLab · TF-IDF',
      objective:'ResumeForge is a full-stack web application that helps students and freshers build professional resumes and tailor them to specific job descriptions. It generates a clean PDF and gives a transparent match score showing which skills align with a role and which are missing.',
      bullets:[
        'Creates and saves multiple resume versions, so users can tailor each one for a different role.',
        'Provides a live preview and downloadable PDF of the resume.',
        'Compares a resume with a pasted job description, showing a match score, matched and missing skills, and improvement suggestions.',
        'Stores user accounts and resume data in a relational database, with secure password hashing.'
      ],
      tags:['Flask','PostgreSQL (Neon)','JavaScript','ReportLab','TF-IDF','Render']
    }
  };
  const modal=document.getElementById('workModal'),shell=document.getElementById('workMorphShell'),closeBtn=document.getElementById('wmClose');
  const numEl=document.getElementById('wmNum'),statusEl=document.getElementById('wmStatus'),titleEl=document.getElementById('wmTitle'),stackEl=document.getElementById('wmStack'),objEl=document.getElementById('wmObj'),listEl=document.getElementById('wmList'),tagsEl=document.getElementById('wmTags');
  if(!modal||!shell)return;
  attachRipple(closeBtn);

  let activeCard=null,animating=false;

  function renderProject(key){
    const data=PROJECTS[key];
    if(!data)return false;
    modal.dataset.project=key;
    numEl.textContent=data.num;
    statusEl.textContent=data.status;
    titleEl.textContent=data.title;
    stackEl.textContent=data.stack;
    objEl.textContent=data.objective;
    listEl.innerHTML='';
    data.bullets.forEach(txt=>{const li=document.createElement('li');li.textContent=txt;listEl.appendChild(li);});
    tagsEl.innerHTML='';
    data.tags.forEach(tag=>{const sp=document.createElement('span');sp.textContent=tag;tagsEl.appendChild(sp);});
    return true;
  }

  function openProject(card){
    const key=card.dataset.project;
    if(animating||!modal.hidden||!renderProject(key))return;
    activeCard=card;
    curBd.ts=0;curDot.ts=1;
    const sourceEl=card.querySelector('.folder-pocket')||card;
    const first=sourceEl.getBoundingClientRect();
    modal.hidden=false;
    modal.setAttribute('aria-hidden','false');
    document.documentElement.style.overflow='hidden';
    document.body.style.overflow='hidden';
    if(lenis)lenis.stop();
    gsap.set(shell,{clearProps:'transform,opacity'});
    gsap.set('.wm-extra',{clearProps:'transform,opacity'});
    const last=shell.getBoundingClientRect();
    card.classList.add('is-morph-source');

    if(reduce){closeBtn.focus();return;}
    animating=true;
    const dx=first.left+first.width/2-(last.left+last.width/2);
    const dy=first.top+first.height/2-(last.top+last.height/2);
    const sx=Math.max(.2,first.width/last.width);
    const sy=Math.max(.2,first.height/last.height);
    gsap.fromTo(modal,{opacity:0},{opacity:1,duration:.26,ease:'power2.out'});
    gsap.fromTo(shell,{x:dx,y:dy,scaleX:sx,scaleY:sy},{x:0,y:0,scaleX:1,scaleY:1,duration:.46,ease:'expo.out',clearProps:'transform',onComplete:()=>{animating=false;closeBtn.focus();}});
    gsap.fromTo('.wm-extra',{y:12,opacity:0},{y:0,opacity:1,duration:.3,delay:.16,stagger:.05,ease:'power2.out',clearProps:'transform,opacity'});
  }

  function finishClose(){
    modal.hidden=true;
    modal.setAttribute('aria-hidden','true');
    gsap.set(modal,{clearProps:'opacity'});
    gsap.set(shell,{clearProps:'transform,opacity'});
    gsap.set('.wm-extra',{clearProps:'transform,opacity'});
    if(activeCard){activeCard.classList.remove('is-morph-source');activeCard.focus({preventScroll:true});}
    activeCard=null;
    animating=false;
    const rModal=document.getElementById('resumeModal'),rPrompt=document.getElementById('resumePrompt');
    if((!rModal||rModal.hidden)&&(!rPrompt||rPrompt.hidden)){
      document.documentElement.style.overflow='';
      document.body.style.overflow='';
      if(lenis)lenis.start();
    }
  }

  function closeProject(){
    if(modal.hidden||animating)return;
    if(reduce||!activeCard){finishClose();return;}
    animating=true;
    const target=(activeCard.querySelector('.folder-pocket')||activeCard).getBoundingClientRect();
    const cur=shell.getBoundingClientRect();
    const dx=target.left+target.width/2-(cur.left+cur.width/2);
    const dy=target.top+target.height/2-(cur.top+cur.height/2);
    const sx=Math.max(.2,target.width/cur.width);
    const sy=Math.max(.2,target.height/cur.height);
    gsap.to('.wm-extra',{opacity:0,duration:.14,ease:'power1.in'});
    gsap.to(shell,{x:dx,y:dy,scaleX:sx,scaleY:sy,duration:.38,ease:'expo.inOut'});
    gsap.to(modal,{opacity:0,duration:.34,delay:.06,ease:'power2.in',onComplete:finishClose});
  }

  workCards.forEach(card=>{
    card.addEventListener('click',()=>openProject(card));
    card.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();openProject(card);}
    });
  });
  closeBtn.addEventListener('click',closeProject);
  modal.addEventListener('click',e=>{if(e.target===modal)closeProject();});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)closeProject();});
})();

/* scroll progress + pour scroll features + hanging/falling boxes + contact graphic motions */
gsap.to('.prog',{scaleX:1,ease:'none',scrollTrigger:{trigger:document.body,start:'top top',end:'bottom bottom',scrub:.2}});

(function initPourScroll(){
  const seamSvg='<svg class="pour-seam" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0,0 L1440,0 L1440,22 C1100,72 820,4 520,48 C240,86 110,18 0,36 Z" fill="currentColor"/></svg>';
  document.querySelectorAll('.exp,.skills,.hobbies,.resume,.contact').forEach(sec=>{
    if(!sec.querySelector(':scope > .pour-seam'))sec.insertAdjacentHTML('afterbegin',seamSvg);
  });
  if(reduce)return;
  gsap.to('.pour-fill',{scaleY:1,ease:'none',scrollTrigger:{trigger:document.body,start:'top top',end:'bottom bottom',scrub:.2}});
  gsap.to('.pour-drop',{top:'100%',ease:'none',scrollTrigger:{trigger:document.body,start:'top top',end:'bottom bottom',scrub:.2}});
  gsap.utils.toArray('.pour-seam').forEach(seam=>{
    gsap.fromTo(seam,{scaleY:1.85},{scaleY:.45,ease:'none',scrollTrigger:{trigger:seam.parentElement,start:'top bottom',end:'top 25%',scrub:.35}});
  });
  gsap.utils.toArray('.exp .sec,.sec-head,.soft').forEach(el=>{
    gsap.fromTo(el,{clipPath:'inset(0 0 100% 0)',y:-26,opacity:0},{clipPath:'inset(0 0 0% 0)',y:0,opacity:1,duration:.95,ease:'power3.out',clearProps:'clipPath,transform',scrollTrigger:{trigger:el,start:'top 88%'}});
  });
})();

if(!reduce){
  gsap.to('.orb-slow',{rotation:360,duration:36,repeat:-1,ease:'none'});
  gsap.to('.orb-rev',{rotation:-360,duration:26,repeat:-1,ease:'none'});
  gsap.to('.contact-star',{rotation:180,scale:1.08,duration:9,repeat:-1,yoyo:true,ease:'sine.inOut'});
  gsap.to('.geo-float',{y:18,rotation:10,duration:5,repeat:-1,yoyo:true,ease:'sine.inOut'});
  gsap.to('.pulse-ring',{scale:1.2,opacity:.32,duration:3.2,repeat:-1,yoyo:true,ease:'sine.inOut'});
  gsap.to('.pulse-ring-2',{scale:1.35,opacity:.2,duration:2.6,delay:.8,repeat:-1,yoyo:true,ease:'sine.inOut'});

  gsap.to('.deco-exp',{rotation:65,y:50,ease:'none',scrollTrigger:{trigger:'.exp',start:'top bottom',end:'bottom top',scrub:1}});
  gsap.to('.deco-skills',{rotation:-50,y:-40,ease:'none',scrollTrigger:{trigger:'.skills',start:'top bottom',end:'bottom top',scrub:1}});
  gsap.to('.deco-hobbies',{rotation:45,y:40,ease:'none',scrollTrigger:{trigger:'.hobbies',start:'top bottom',end:'bottom top',scrub:1}});
  gsap.to('.deco-resume',{rotation:-40,y:-35,ease:'none',scrollTrigger:{trigger:'.resume',start:'top bottom',end:'bottom top',scrub:1}});
  gsap.to('.contact-ticker',{yPercent:-12,ease:'none',scrollTrigger:{trigger:'.contact',start:'top bottom',end:'bottom top',scrub:1}});

  const contactSec=document.getElementById('contact'),contactDeco=document.getElementById('contactDeco');
  if(contactSec&&contactDeco&&fine){
    const cL=regLerp(contactDeco,'move');
    contactSec.addEventListener('pointermove',e=>{
      const r=contactSec.getBoundingClientRect();
      cL.active=true;cL.dirty=true;
      cL.tx=(e.clientX-r.left-r.width/2)*.05;
      cL.ty=(e.clientY-r.top-r.height/2)*.05;
    });
    contactSec.addEventListener('pointerleave',()=>{cL.active=false;cL.tx=0;cL.ty=0});
  }

  gsap.utils.toArray('.row').forEach(row=>{
    gsap.fromTo(row,{'--line':0},{'--line':1,duration:.9,ease:'expo.out',scrollTrigger:{trigger:row,start:'top 88%'}});
    gsap.from(row,{y:44,opacity:0,duration:.85,ease:'expo.out',scrollTrigger:{trigger:row,start:'top 90%'}});
  });
  gsap.utils.toArray('.skill').forEach((card,i)=>{
    gsap.from(card,{y:-135,rotation:i%2?-6:6,opacity:0,duration:1.15,delay:i*.1,ease:'elastic.out(1,.55)',transformOrigin:'50% -34px',clearProps:'transform',scrollTrigger:{trigger:'.skills .grid',start:'top 86%'}});
  });
  gsap.utils.toArray('.hobby-card').forEach((card,i)=>{
    gsap.from(card,{y:-155,rotation:i%2?7:-7,opacity:0,duration:1.25,delay:i*.16,ease:'elastic.out(1,.52)',transformOrigin:'50% -34px',clearProps:'transform',scrollTrigger:{trigger:'.hobby-grid',start:'top 86%'}});
  });
  gsap.from('.resume-glass',{y:-110,rotation:-2.5,opacity:0,duration:1.1,ease:'elastic.out(1,.6)',transformOrigin:'50% top',clearProps:'transform',scrollTrigger:{trigger:'.resume-glass',start:'top 86%'}});
  gsap.from('.contact h2,.contact .pref,.contact .links',{y:46,scale:.96,opacity:0,stagger:.12,duration:.95,ease:'expo.out',clearProps:'transform',scrollTrigger:{trigger:'.contact',start:'top 82%'}});
}

/* resume showcase: flip page, PDF toggle, full screen modal, options prompt, print, copy link */
(function(){
  const book=document.getElementById('resumeBook'),stage=document.getElementById('resumeStage'),pdfWrap=document.getElementById('resumePdfWrap'),frame=document.getElementById('resumeFrame');
  const flipBtn=document.getElementById('resumeFlipBtn'),modeBtn=document.getElementById('resumeModeBtn'),fsBtn=document.getElementById('resumeFsBtn'),printBtn=document.getElementById('resumePrintBtn'),copyBtn=document.getElementById('resumeCopyBtn');
  const pageBadge=document.getElementById('resumePageBadge'),feedback=document.getElementById('resumeFeedback');
  const modal=document.getElementById('resumeModal'),modalBody=document.getElementById('modalBody'),modalStage=document.getElementById('modalStage'),modalFrame=document.getElementById('resumeModalFrame');
  const modalFlipBtn=document.getElementById('modalFlipBtn'),modalModeBtn=document.getElementById('modalModeBtn'),modalPageBadge=document.getElementById('modalPageBadge'),modalPrintBtn=document.getElementById('modalPrintBtn'),modalClose=document.getElementById('resumeModalClose');
  const promptEl=document.getElementById('resumePrompt'),askBtn=document.getElementById('resumeAskBtn'),promptClose=document.getElementById('promptClose');
  const promptDownload=document.getElementById('promptDownload'),promptFs=document.getElementById('promptFullscreen'),promptFlip=document.getElementById('promptFlip'),promptCopy=document.getElementById('promptCopy'),promptJump=document.getElementById('promptJump');

  let flipped=false,pdfMode=false,fbTimer=null;
  function showMsg(txt){
    feedback.textContent=txt;
    if(fbTimer)clearTimeout(fbTimer);
    fbTimer=setTimeout(()=>feedback.textContent='',2400);
  }
  function syncFlip(){
    book.classList.toggle('is-flipped',flipped);
    const label=flipped?'Page 2 / 2':'Page 1 / 2';
    pageBadge.textContent=label;
    modalPageBadge.textContent=label;
    setBtnLabel(flipBtn,flipped?'Flip page (2/2)':'Flip page (1/2)');
    setBtnLabel(modalFlipBtn,flipped?'Flip to page 1':'Flip to page 2');
  }
  function flipPage(){
    if(pdfMode)togglePdfMode(false);
    flipped=!flipped;
    syncFlip();
    if(!modal.hidden&&modalBody)modalBody.scrollTop=0;
    setTimeout(()=>ScrollTrigger.refresh(),420);
  }
  function togglePdfMode(force){
    pdfMode=typeof force==='boolean'?force:!pdfMode;
    const inModal=!modal.hidden;
    if(modalBody){
      modalBody.classList.toggle('is-pdf-mode',pdfMode);
      modalBody.scrollTop=0;
    }
    if(pdfMode){
      if(inModal){
        if(!modalFrame.src)modalFrame.src='assets/Santhosh_Resume.pdf#view=FitH';
        modalStage.hidden=true;modalFrame.hidden=false;
      }else{
        if(!frame.src)frame.src=frame.dataset.src;
        book.hidden=true;pdfWrap.hidden=false;
      }
      setBtnLabel(modeBtn,'Flip sheet view');
      setBtnLabel(modalModeBtn,'Flip sheet view');
      flipBtn.disabled=true;modalFlipBtn.disabled=true;
    }else{
      book.hidden=false;pdfWrap.hidden=true;
      modalStage.hidden=false;modalFrame.hidden=true;
      setBtnLabel(modeBtn,'PDF view');
      setBtnLabel(modalModeBtn,'PDF view');
      flipBtn.disabled=false;modalFlipBtn.disabled=false;
    }
    setTimeout(()=>ScrollTrigger.refresh(),150);
  }
  function unlockScrollIfIdle(){
    const wModal=document.getElementById('workModal');
    if(modal.hidden&&promptEl.hidden&&(!wModal||wModal.hidden)){
      document.documentElement.style.overflow='';
      document.body.style.overflow='';
      if(lenis)lenis.start();
    }
  }
  function openModal(){
    closePrompt();
    modalStage.appendChild(book);
    if(modalBody){
      modalBody.classList.toggle('is-pdf-mode',pdfMode);
      modalBody.scrollTop=0;
    }
    if(pdfMode){
      if(!modalFrame.src)modalFrame.src='assets/Santhosh_Resume.pdf#view=FitH';
      modalStage.hidden=true;modalFrame.hidden=false;
    }else{
      book.hidden=false;modalStage.hidden=false;modalFrame.hidden=true;
    }
    modal.hidden=false;modal.setAttribute('aria-hidden','false');
    document.documentElement.style.overflow='hidden';
    document.body.style.overflow='hidden';
    if(lenis)lenis.stop();
    if(!reduce){
      gsap.fromTo('.g-modal-shell',{scale:.95,opacity:0},{scale:1,opacity:1,duration:.28,ease:'power2.out',clearProps:'transform',onComplete:()=>{if(modalBody){modalBody.scrollTop=0;modalBody.focus({preventScroll:true});}}});
    }else if(modalBody){
      modalBody.focus({preventScroll:true});
    }
  }
  function closeModal(){
    if(modal.hidden)return;
    stage.insertBefore(book,pdfWrap);
    if(pdfMode){book.hidden=true;pdfWrap.hidden=false;}else{book.hidden=false;pdfWrap.hidden=true;}
    modal.hidden=true;modal.setAttribute('aria-hidden','true');
    unlockScrollIfIdle();
    ScrollTrigger.refresh();
  }
  function openPrompt(){
    promptEl.hidden=false;promptEl.setAttribute('aria-hidden','false');
    document.documentElement.style.overflow='hidden';
    document.body.style.overflow='hidden';
    if(lenis)lenis.stop();
    if(!reduce)gsap.fromTo('.g-prompt-card',{y:18,scale:.96,opacity:0},{y:0,scale:1,opacity:1,duration:.26,ease:'power2.out',clearProps:'transform'});
  }
  function closePrompt(){
    if(promptEl.hidden)return;
    promptEl.hidden=true;promptEl.setAttribute('aria-hidden','true');
    unlockScrollIfIdle();
  }
  function printResume(){
    try{
      const w=window.open('assets/Santhosh_Resume.pdf','_blank','noopener');
      if(w)w.addEventListener('load',()=>{try{w.print()}catch(e){}});
    }catch(e){}
    showMsg('Opened résumé for printing');
  }
  function copyResumeLink(){
    const url=new URL('assets/Santhosh_Resume.pdf',window.location.href).href;
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(url).then(()=>showMsg('Résumé link copied!')).catch(()=>showMsg('Link: '+url));
    }else{showMsg('Link: '+url)}
  }
  function downloadResume(){
    const a=document.createElement('a');
    a.href='assets/Santhosh_Resume.pdf';a.download='Santhosh_Resume.pdf';
    document.body.appendChild(a);a.click();a.remove();
    showMsg('Downloading Santhosh_Resume.pdf…');
  }
  function scrollToResume(){
    const el=document.getElementById('resume');
    if(el)smoothScrollTo(el,{duration:1.05});
  }

  flipBtn.addEventListener('click',flipPage);
  modalFlipBtn.addEventListener('click',flipPage);
  document.querySelectorAll('[data-flip]').forEach(b=>b.addEventListener('click',flipPage));
  modeBtn.addEventListener('click',()=>togglePdfMode());
  modalModeBtn.addEventListener('click',()=>togglePdfMode());
  fsBtn.addEventListener('click',openModal);
  modalClose.addEventListener('click',closeModal);
  printBtn.addEventListener('click',printResume);
  modalPrintBtn.addEventListener('click',printResume);
  copyBtn.addEventListener('click',copyResumeLink);
  askBtn.addEventListener('click',openPrompt);
  promptClose.addEventListener('click',closePrompt);
  promptDownload.addEventListener('click',()=>{downloadResume();closePrompt()});
  promptFs.addEventListener('click',openModal);
  promptFlip.addEventListener('click',()=>{closePrompt();scrollToResume();setTimeout(flipPage,350)});
  promptCopy.addEventListener('click',()=>{copyResumeLink();closePrompt()});
  promptJump.addEventListener('click',()=>{closePrompt();scrollToResume()});

  modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
  modal.addEventListener('wheel',e=>{if(!modal.hidden&&!pdfMode&&modalBody&&!modalBody.contains(e.target))modalBody.scrollTop+=e.deltaY},{passive:true});
  promptEl.addEventListener('click',e=>{if(e.target===promptEl)closePrompt()});
  addEventListener('keydown',e=>{
    if(e.key==='Escape'){closeModal();closePrompt()}
  });
})();
})();
