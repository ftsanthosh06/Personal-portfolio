
gsap.registerPlugin(ScrollTrigger);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const LERP=0.12;

/* micro-sound effects: mechanical ticks + soft water pops */
const soundBtn=document.getElementById('soundBtn'),soundTxt=soundBtn.querySelector('.sound-txt');
let soundOn=true,sfxCtx=null,lastTick=0;
try{if(localStorage.getItem('sfx')==='off')soundOn=false}catch(e){}
function getAudioCtx(){
  if(!sfxCtx){const Ctx=window.AudioContext||window.webkitAudioContext;if(Ctx)sfxCtx=new Ctx()}
  if(sfxCtx&&sfxCtx.state==='suspended')sfxCtx.resume().catch(()=>{});
  return sfxCtx;
}
function updateSoundUi(){
  soundBtn.classList.toggle('is-muted',!soundOn);
  soundBtn.setAttribute('aria-pressed',String(soundOn));
  soundTxt.textContent=soundOn?'Sound: On':'Sound: Off';
}
updateSoundUi();

function playTick(){
  const now=performance.now();
  if(!soundOn||now-lastTick<95)return;
  lastTick=now;
  try{
    const c=getAudioCtx();if(!c)return;
    const t=c.currentTime,osc=c.createOscillator(),g=c.createGain();
    osc.type='triangle';
    osc.frequency.setValueAtTime(1120,t);
    osc.frequency.exponentialRampToValueAtTime(320,t+.025);
    g.gain.setValueAtTime(.02,t);
    g.gain.exponentialRampToValueAtTime(.0001,t+.028);
    osc.connect(g);g.connect(c.destination);
    osc.start(t);osc.stop(t+.03);
  }catch(e){}
}
function playPop(up=true){
  if(!soundOn)return;
  try{
    const c=getAudioCtx();if(!c)return;
    const t=c.currentTime,osc=c.createOscillator(),g=c.createGain();
    osc.type='sine';
    osc.frequency.setValueAtTime(up?360:520,t);
    osc.frequency.exponentialRampToValueAtTime(up?760:260,t+.062);
    g.gain.setValueAtTime(.001,t);
    g.gain.linearRampToValueAtTime(.036,t+.012);
    g.gain.exponentialRampToValueAtTime(.0001,t+.068);
    osc.connect(g);g.connect(c.destination);
    osc.start(t);osc.stop(t+.072);
  }catch(e){}
}
soundBtn.addEventListener('click',()=>{
  soundOn=!soundOn;
  try{localStorage.setItem('sfx',soundOn?'on':'off')}catch(e){}
  updateSoundUi();
  if(soundOn)playPop(true);
});

/* dark & light theme toggle */
const root=document.documentElement,themeBtn=document.getElementById('themeBtn');
function applyTheme(t,save){
  root.setAttribute('data-theme',t);
  const dark=t==='dark';
  themeBtn.setAttribute('aria-pressed',String(dark));
  themeBtn.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
  if(save){try{localStorage.setItem('theme',t)}catch(e){}}
}
applyTheme(root.getAttribute('data-theme')==='dark'?'dark':'light',false);
themeBtn.addEventListener('click',()=>{
  playPop(true);
  applyTheme(root.getAttribute('data-theme')==='dark'?'light':'dark',true);
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',e=>{
  try{if(!localStorage.getItem('theme'))applyTheme(e.matches?'dark':'light',false)}catch(err){}
});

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
const msgs=['Hello, I’m Santhosh Kumar C.','Full-stack developer in Trichy.','I built and deployed Movie-Mate.','Scroll to step inside.'];
const msgEl=document.getElementById('msg');
function typeLoop(){let i=0,j=0,del=false;(function s(){const w=msgs[i];msgEl.textContent=w.slice(0,j);
  if(!del&&j===w.length){del=true;return setTimeout(s,1600)}
  if(del&&j===0){del=false;i=(i+1)%msgs.length}
  j+=del?-1:1;setTimeout(s,del?28:55)})()}
intro();

/* unified 0.12 lerp state for pointer, cursor, magnetic pills, satellites, laptop tilt & canvas */
const ptr={tx:innerWidth/2,ty:innerHeight/2,x:innerWidth/2,y:innerHeight/2,vx:0,vy:0,active:false};
function setPtrTarget(x,y){
  ptr.tx=x;ptr.ty=y;
  if(!ptr.active){ptr.x=x;ptr.y=y;ptr.active=true}
}
addEventListener('pointermove',e=>setPtrTarget(e.clientX,e.clientY),{passive:true});
addEventListener('pointerdown',e=>setPtrTarget(e.clientX,e.clientY),{passive:true});
addEventListener('touchmove',e=>{if(e.touches[0])setPtrTarget(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});

const lerpItems=[];
function regLerp(el,useScale=false){
  const item={el,x:0,y:0,tx:0,ty:0,s:1,ts:1,r:0,tr:0,useScale};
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
    const it=regLerp(el,false);
    el.addEventListener('pointermove',e=>{
      const r=el.getBoundingClientRect();
      it.tx=(e.clientX-r.left-r.width/2)*.42;
      it.ty=(e.clientY-r.top-r.height/2)*.42;
    });
    el.addEventListener('pointerleave',()=>{it.tx=0;it.ty=0});
  });
}

/* hero canvas + unified RAF lerp loop */
const cv=document.getElementById('fx'),cx=cv.getContext('2d'),lidEl=document.querySelector('.lid');
let W,H,dpr=Math.min(devicePixelRatio||1,2);
function size(){W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0)}
size();addEventListener('resize',size);
const blobs=[{hx:.28,hy:.38,r:.2,c:'#BA9B5F'},{hx:.72,hy:.3,r:.15,c:'#5E775E'},{hx:.55,hy:.62,r:.11,c:'#8FA68F'}].map((b,i)=>({...b,x:0,y:0,vx:0,vy:0,ph:i*2.1}));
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

    const tRx=scrollK<.18&&ptr.active?((ptr.y/innerHeight-.5)*-5)*(1-scrollK/.18):0;
    const tRy=scrollK<.18&&ptr.active?((ptr.x/innerWidth-.5)*6)*(1-scrollK/.18):0;
    lidRx+=(tRx-lidRx)*LERP;
    lidRy+=(tRy-lidRy)*LERP;
    lidEl.style.transform=`perspective(1200px) rotateX(${lidRx.toFixed(2)}deg) rotateY(${lidRy.toFixed(2)}deg)`;
  }

  for(const it of lerpItems){
    it.x+=(it.tx-it.x)*LERP;
    it.y+=(it.ty-it.y)*LERP;
    if(it.useScale){
      it.s+=(it.ts-it.s)*LERP;
      it.r+=(it.tr-it.r)*LERP;
      it.el.style.transform=`translate3d(${it.x.toFixed(2)}px,${it.y.toFixed(2)}px,0) scale(${it.s.toFixed(3)}) rotate(${it.r.toFixed(2)}deg)`;
    }else{
      it.el.style.transform=`translate3d(${it.x.toFixed(2)}px,${it.y.toFixed(2)}px,0)`;
    }
  }

  const t=ts/1000;cx.clearRect(0,0,W,H);
  const rect=cv.getBoundingClientRect();
  for(const b of blobs){
    const tx=b.hx*W+Math.sin(t*.4+b.ph)*W*.04,ty=b.hy*H+Math.cos(t*.5+b.ph)*H*.05;
    if(!b.x){b.x=tx;b.y=ty}
    const k=rect.width/W||1,dx=(ptr.x-rect.left)/k-b.x,dy=(ptr.y-rect.top)/k-b.y,d=Math.hypot(dx,dy);
    if(ptr.active&&d<Math.min(W,H)*.42){b.vx+=ptr.vx*.14;b.vy+=ptr.vy*.14}
    b.vx+=(tx-b.x)*.01;b.vy+=(ty-b.y)*.01;b.vx*=.9;b.vy*=.9;b.x+=b.vx;b.y+=b.vy;
    const g=cx.createRadialGradient(b.x-20,b.y-20,5,b.x,b.y,Math.min(W,H)*b.r*1.3);
    g.addColorStop(0,'#E9E0CF');g.addColorStop(.25,b.c);g.addColorStop(1,'rgba(13,31,25,.9)');
    path(b,t,1);cx.globalAlpha=.9;cx.fillStyle=g;cx.fill();
    cx.globalAlpha=.55;cx.lineWidth=1;cx.strokeStyle=b.c;path(b,t*.7,1.35);cx.stroke();
    cx.strokeStyle=b.c==='#BA9B5F'?'#E9E0CF':'#BA9B5F';poly(b.x,b.y,Math.min(W,H)*b.r*1.7,6,t*.3+b.ph);cx.stroke();
  }
  cx.globalAlpha=1;
  if(!reduce)requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if(reduce)setTimeout(()=>requestAnimationFrame(frame),0);

/* Awwwards Detaching Arrow Satellite + Elastic Border-Radius Squish (buttons + static boxes) */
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
    if(!btn.querySelector('.sat')){
      const sat=document.createElement('span');
      sat.className='sat';
      sat.setAttribute('aria-hidden','true');
      sat.innerHTML=ARROW_SVG;
      btn.appendChild(sat);
    }
    btn.addEventListener('click',()=>{if(!btn.disabled)playPop(true)});
    if(reduce)return;
    const sat=btn.querySelector('.sat'),satL=regLerp(sat,true),isBig=btn.classList.contains('btn'),detach=isBig?14:8;
    btn.addEventListener('pointerenter',()=>{
      if(btn.disabled)return;
      if(fine)playTick();
      gsap.fromTo(btn,{scaleX:1.08,scaleY:.9},{scaleX:1,scaleY:1,duration:.58,ease:'elastic.out(1.15,.36)',overwrite:'auto'});
      satL.tx=detach;satL.ty=-2;satL.ts=1.15;satL.tr=10;
    });
    if(fine){
      btn.addEventListener('pointermove',e=>{
        if(btn.disabled)return;
        const r=btn.getBoundingClientRect();
        satL.tx=detach+(e.clientX-r.left-r.width/2)*.22;
        satL.ty=-2+(e.clientY-r.top-r.height/2)*.22;
      });
    }
    btn.addEventListener('pointerleave',()=>{
      gsap.to(btn,{scaleX:1,scaleY:1,duration:.45,ease:'elastic.out(1,.45)',overwrite:'auto'});
      satL.tx=0;satL.ty=0;satL.ts=1;satL.tr=0;
    });
    btn.addEventListener('pointerdown',()=>{
      if(btn.disabled)return;
      gsap.fromTo(btn,{scaleX:1.12,scaleY:.84},{scaleX:1,scaleY:1,duration:.6,ease:'elastic.out(1.2,.32)',overwrite:'auto'});
    });
  });
})();

(function initAwBoxes(){
  document.querySelectorAll('.feat > div,.skill,.hobby-card,.resume-glass').forEach(box=>{
    box.classList.add('aw-box');
    if(!box.querySelector(':scope > .box-sat')){
      const sat=document.createElement('span');
      sat.className='box-sat';
      sat.setAttribute('aria-hidden','true');
      sat.innerHTML=ARROW_SVG;
      box.appendChild(sat);
    }
    if(reduce)return;
    const sat=box.querySelector(':scope > .box-sat'),satL=regLerp(sat,true);
    box.addEventListener('pointerenter',()=>{
      gsap.fromTo(box,{scaleX:1.022,scaleY:.978},{scaleX:1,scaleY:1,duration:.65,ease:'elastic.out(1.1,.38)',overwrite:'auto'});
      satL.tx=10;satL.ty=-10;satL.ts=1.18;satL.tr=14;
    });
    if(fine){
      box.addEventListener('pointermove',e=>{
        const r=box.getBoundingClientRect();
        satL.tx=10+(e.clientX-r.left-r.width/2)*.05;
        satL.ty=-10+(e.clientY-r.top-r.height/2)*.05;
      });
    }
    box.addEventListener('pointerleave',()=>{
      gsap.to(box,{scaleX:1,scaleY:1,duration:.45,ease:'elastic.out(1,.45)',overwrite:'auto'});
      satL.tx=0;satL.ty=0;satL.ts=1;satL.tr=0;
    });
    box.addEventListener('pointerdown',e=>{
      if(e.target.closest('button,a'))return;
      playPop(true);
      gsap.fromTo(box,{scaleX:1.03,scaleY:.968},{scaleX:1,scaleY:1,duration:.62,ease:'elastic.out(1.15,.35)',overwrite:'auto'});
    });
  });
})();

/* curtain wipe navigation transition */
const curtain=document.querySelector('.curtain'),cGold=curtain.querySelector('.curtain-gold'),cBg=curtain.querySelector('.curtain-bg'),cLabel=curtain.querySelector('.curtain-label');
gsap.set([cGold,cBg],{y:0,yPercent:101});
let wiping=false;
document.querySelectorAll('nav a[href^="#"]').forEach(link=>{
  if(fine)link.addEventListener('pointerenter',playTick);
  link.addEventListener('click',e=>{
    const href=link.getAttribute('href'),target=document.querySelector(href);
    if(!target)return;
    e.preventDefault();
    playPop(true);
    const jump=()=>{
      const anchor=target.parentElement&&target.parentElement.classList.contains('pin-spacer')?target.parentElement:target;
      const y=href==='#top'?0:anchor.getBoundingClientRect().top+window.scrollY;
      window.scrollTo(0,y);
      ScrollTrigger.update();
    };
    if(reduce){jump();return}
    if(wiping)return;
    wiping=true;
    curtain.style.pointerEvents='auto';
    cLabel.textContent=href==='#top'?'Santhosh':link.textContent.trim();
    gsap.set([cGold,cBg],{y:0,yPercent:101});
    gsap.set(cLabel,{yPercent:35,opacity:0});
    gsap.timeline({onComplete:()=>{wiping=false;curtain.style.pointerEvents='none';ScrollTrigger.refresh()}})
     .to(cGold,{yPercent:0,duration:.36,ease:'expo.inOut'})
     .to(cBg,{yPercent:0,duration:.42,ease:'expo.inOut'},'-=.3')
     .to(cLabel,{yPercent:0,opacity:1,duration:.24,ease:'power2.out'},'-=.18')
     .add(jump)
     .to(cLabel,{yPercent:-25,opacity:0,duration:.2,ease:'power2.in'},'+=.08')
     .to(cBg,{yPercent:-101,duration:.46,ease:'expo.inOut'},'-=.08')
     .to(cGold,{yPercent:-101,duration:.4,ease:'expo.inOut'},'-=.36');
  });
});

/* interactive toolkit list: press each skill to view project work */
document.querySelectorAll('.skill-btn').forEach(btn=>{
  const li=btn.closest('li'),desc=li.querySelector('.skill-desc-inner p');
  if(fine)btn.addEventListener('pointerenter',playTick);
  btn.addEventListener('click',()=>{
    const open=li.classList.toggle('is-open');
    btn.setAttribute('aria-expanded',String(open));
    playPop(open);
    if(open&&!reduce){
      gsap.fromTo(desc,{y:-8,opacity:0},{y:0,opacity:1,duration:.32,ease:'power2.out',clearProps:'transform,opacity'});
    }
    setTimeout(()=>ScrollTrigger.refresh(),340);
  });
});

/* hobbies: interactive AirPods music vibe + soft Web Audio ambient chord */
const musicCard=document.querySelector('.hobby-music'),musicBtn=musicCard.querySelector('.music-toggle'),musicStatus=document.getElementById('musicStatus');
let beatTimer=null;
function playSoftChord(){
  const c=getAudioCtx();
  if(!c)return;
  const now=c.currentTime,freqs=[220,277.18,329.63,415.3];
  freqs.forEach((f,idx)=>{
    const osc=c.createOscillator(),gain=c.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(f,now);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(.018,now+.25+idx*.04);
    gain.gain.exponentialRampToValueAtTime(.0001,now+1.8);
    osc.connect(gain);gain.connect(c.destination);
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
      playSoftChord();
      beatTimer=setInterval(playSoftChord,2200);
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
chessBoard.addEventListener('click',()=>{playPop(true);stepChess()});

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

/* pinned horizontal gallery with gold mask wipes */
const mm=gsap.matchMedia();
mm.add('(min-width: 801px)',()=>{
  const track=document.querySelector('.track'),dist=()=>track.scrollWidth-innerWidth;
  const tw=gsap.to(track,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:'.work',pin:true,scrub:1,end:()=>'+='+dist(),invalidateOnRefresh:true}});
  document.querySelectorAll('.panel').forEach(p=>{
    const mask=p.querySelector('.mask');
    if(mask)gsap.to(mask,{scaleX:0,transformOrigin:'right center',duration:1.1,ease:'expo.inOut',
      scrollTrigger:{trigger:p,containerAnimation:tw,start:'left 70%',toggleActions:'play none none reverse'}});
  });
  if(!reduce){
    gsap.from('.w3 .feat > div',{y:28,opacity:0,stagger:.12,duration:.7,ease:'expo.out',clearProps:'transform',
      scrollTrigger:{trigger:'.w3',containerAnimation:tw,start:'left 65%'}});
  }
});
mm.add('(max-width: 800px)',()=>{
  document.querySelectorAll('.panel').forEach(p=>{
    const mask=p.querySelector('.mask');
    if(mask)gsap.to(mask,{scaleX:0,transformOrigin:'right center',duration:1.1,ease:'expo.inOut',
      scrollTrigger:{trigger:p,start:'top 70%',toggleActions:'play none none reverse'}});
  });
  if(!reduce){
    gsap.from('.w3 .feat > div',{y:24,opacity:0,stagger:.12,duration:.7,ease:'expo.out',clearProps:'transform',
      scrollTrigger:{trigger:'.w3',start:'top 82%'}});
  }
});

/* scroll progress + additional graphic motions */
gsap.to('.prog',{scaleX:1,ease:'none',scrollTrigger:{trigger:document.body,start:'top top',end:'bottom bottom',scrub:.2}});

if(!reduce){
  gsap.to('.orb-slow',{rotation:360,duration:36,repeat:-1,ease:'none'});
  gsap.to('.orb-rev',{rotation:-360,duration:26,repeat:-1,ease:'none'});
  gsap.to('.geo-float',{y:18,rotation:10,duration:5,repeat:-1,yoyo:true,ease:'sine.inOut'});
  gsap.to('.pulse-ring',{scale:1.18,opacity:.35,duration:3.2,repeat:-1,yoyo:true,ease:'sine.inOut'});

  gsap.to('.deco-exp',{rotation:65,y:50,ease:'none',scrollTrigger:{trigger:'.exp',start:'top bottom',end:'bottom top',scrub:1}});
  gsap.to('.deco-skills',{rotation:-50,y:-40,ease:'none',scrollTrigger:{trigger:'.skills',start:'top bottom',end:'bottom top',scrub:1}});
  gsap.to('.deco-hobbies',{rotation:45,y:40,ease:'none',scrollTrigger:{trigger:'.hobbies',start:'top bottom',end:'bottom top',scrub:1}});
  gsap.to('.deco-resume',{rotation:-40,y:-35,ease:'none',scrollTrigger:{trigger:'.resume',start:'top bottom',end:'bottom top',scrub:1}});
  gsap.to('.deco-contact',{scale:1.12,ease:'none',scrollTrigger:{trigger:'.contact',start:'top bottom',end:'bottom top',scrub:1}});

  gsap.utils.toArray('.row').forEach(row=>{
    gsap.fromTo(row,{'--line':0},{'--line':1,duration:.9,ease:'expo.out',scrollTrigger:{trigger:row,start:'top 88%'}});
    gsap.from(row,{y:44,opacity:0,duration:.85,ease:'expo.out',scrollTrigger:{trigger:row,start:'top 90%'}});
  });
  gsap.utils.toArray('.skill').forEach((card,i)=>{
    gsap.from(card,{y:48,opacity:0,duration:.85,delay:i*.08,ease:'expo.out',clearProps:'transform',scrollTrigger:{trigger:'.skills .grid',start:'top 86%'}});
  });
  gsap.utils.toArray('.hobby-card').forEach((card,i)=>{
    gsap.from(card,{y:48,opacity:0,duration:.85,delay:i*.12,ease:'expo.out',clearProps:'transform',scrollTrigger:{trigger:'.hobby-grid',start:'top 86%'}});
  });
  gsap.from('.resume-glass',{y:50,opacity:0,duration:.9,ease:'expo.out',clearProps:'transform',scrollTrigger:{trigger:'.resume-glass',start:'top 86%'}});
  gsap.from('.contact h2,.contact .pref,.contact .links',{y:40,opacity:0,stagger:.12,duration:.9,ease:'expo.out',scrollTrigger:{trigger:'.contact',start:'top 82%'}});
}

/* resume showcase: flip page, PDF toggle, full screen modal, options prompt, print, copy link */
(function(){
  const book=document.getElementById('resumeBook'),stage=document.getElementById('resumeStage'),pdfWrap=document.getElementById('resumePdfWrap'),frame=document.getElementById('resumeFrame');
  const flipBtn=document.getElementById('resumeFlipBtn'),modeBtn=document.getElementById('resumeModeBtn'),fsBtn=document.getElementById('resumeFsBtn'),printBtn=document.getElementById('resumePrintBtn'),copyBtn=document.getElementById('resumeCopyBtn');
  const pageBadge=document.getElementById('resumePageBadge'),feedback=document.getElementById('resumeFeedback');
  const modal=document.getElementById('resumeModal'),modalStage=document.getElementById('modalStage'),modalFrame=document.getElementById('resumeModalFrame');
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
    setTimeout(()=>ScrollTrigger.refresh(),420);
  }
  function togglePdfMode(force){
    pdfMode=typeof force==='boolean'?force:!pdfMode;
    const inModal=!modal.hidden;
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
  function openModal(){
    closePrompt();
    modalStage.appendChild(book);
    if(pdfMode){
      if(!modalFrame.src)modalFrame.src='assets/Santhosh_Resume.pdf#view=FitH';
      modalStage.hidden=true;modalFrame.hidden=false;
    }else{
      book.hidden=false;modalStage.hidden=false;modalFrame.hidden=true;
    }
    modal.hidden=false;modal.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
    if(!reduce)gsap.fromTo('.g-modal-shell',{scale:.95,opacity:0},{scale:1,opacity:1,duration:.28,ease:'power2.out'});
  }
  function closeModal(){
    if(modal.hidden)return;
    stage.insertBefore(book,pdfWrap);
    if(pdfMode){book.hidden=true;pdfWrap.hidden=false;}else{book.hidden=false;pdfWrap.hidden=true;}
    modal.hidden=true;modal.setAttribute('aria-hidden','true');
    document.body.style.overflow='';
    ScrollTrigger.refresh();
  }
  function openPrompt(){
    promptEl.hidden=false;promptEl.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
    if(!reduce)gsap.fromTo('.g-prompt-card',{y:18,scale:.96,opacity:0},{y:0,scale:1,opacity:1,duration:.26,ease:'power2.out'});
  }
  function closePrompt(){
    if(promptEl.hidden)return;
    promptEl.hidden=true;promptEl.setAttribute('aria-hidden','true');
    if(modal.hidden)document.body.style.overflow='';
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
    if(el)window.scrollTo({top:el.getBoundingClientRect().top+window.scrollY,behavior:reduce?'auto':'smooth'});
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
  promptEl.addEventListener('click',e=>{if(e.target===promptEl)closePrompt()});
  addEventListener('keydown',e=>{
    if(e.key==='Escape'){closeModal();closePrompt()}
  });
})();
