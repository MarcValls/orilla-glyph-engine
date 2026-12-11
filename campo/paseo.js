(()=>{
  'use strict';
  let canvas=document.querySelector('#world');const $=s=>document.querySelector(s);
  const K=new Set(),held=new Map(),cells=[5.7,8.5,4.2],labels=['Grabado','Grueso','Fino'];
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let density=0,wind=!reducedMotion.matches,cameraDrag=null,previous=0,shown=0,readAt=0,walkPhase=0,lastPosition='';
  const spawn={x:-1.20,z:.5,yaw:.10,pitch:.09};
  const state={...spawn,y:0,windTime:1.75,motionTime:0,cell:cells[0]};state.y=Orilla3D.floor(state.x,state.z)+1.62;
  function reset(){Object.assign(state,spawn);state.y=Orilla3D.floor(state.x,state.z)+1.62;walkPhase=0}
  const keys=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'];
  const clear=()=>{K.clear();held.clear();cameraDrag=null};
  const padKeys=()=>new Set([...K,...held.values()]);
  window.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey||!keys.includes(e.code))return;e.preventDefault();K.add(e.code);});
  window.addEventListener('keyup',e=>K.delete(e.code));window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{clear();previous=0});
  document.querySelectorAll('[data-move]').forEach(b=>{
    b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.set(e.pointerId,b.dataset.move)});
    b.addEventListener('lostpointercapture',e=>held.delete(e.pointerId));
    b.addEventListener('click',e=>{if(e.detail===0)step(b.dataset.move,.18)});
  });
  const guide=$('#guide');$('#help').onclick=()=>{clear();guide.showModal()};
  $('#close').onclick=()=>guide.close();$('#origin').onclick=()=>{reset();guide.close()};guide.onclose=()=>canvas.focus({preventScroll:true});
  $('#wind').onclick=()=>{wind=!wind;$('#wind').setAttribute('aria-pressed',String(wind))};
  $('#wind').setAttribute('aria-pressed',String(wind));
  $('#density').onclick=()=>{density=(density+1)%cells.length;state.cell=cells[density];$('#density-name').textContent=labels[density]};
  function move(dx,dz){
    const x=state.x+dx,z=state.z+dz;if(Orilla3D.canWalk(x,state.z))state.x=x;if(Orilla3D.canWalk(state.x,z))state.z=z;
  }
  function step(code,n){const side=code==='KeyD'?1:code==='KeyA'?-1:0,f=code==='KeyW'?1:code==='KeyS'?-1:0;
    move(n*(Math.sin(state.yaw)*f+Math.cos(state.yaw)*side),n*(Math.cos(state.yaw)*f-Math.sin(state.yaw)*side));}
  function input(dt){
    const k=padKeys(),left=k.has('ArrowLeft'),right=k.has('ArrowRight');state.yaw+=(+right-+left)*1.40*dt;
    const f=+(k.has('KeyW')||k.has('ArrowUp'))-+(k.has('KeyS')||k.has('ArrowDown')),side=+k.has('KeyD')-+k.has('KeyA');
    const speed=(k.has('ShiftLeft')||k.has('ShiftRight')?5.0:2.9)*dt/Math.max(1,Math.hypot(f,side));
    if(f||side){const x=state.x,z=state.z;move(speed*(Math.sin(state.yaw)*f+Math.cos(state.yaw)*side),speed*(Math.cos(state.yaw)*f-Math.sin(state.yaw)*side));walkPhase+=Math.hypot(state.x-x,state.z-z)*2.8;}
    const bob=(f||side)?.032*Math.sin(walkPhase*2):0;
    state.y+=(Orilla3D.floor(state.x,state.z)+1.62+bob-state.y)*(1-Math.exp(-dt*13));
    if(wind)state.windTime+=dt;
    if(!reducedMotion.matches)state.motionTime+=dt;
  }
  function inputCanvas(){
    canvas.addEventListener('pointerdown',e=>{if(e.button!==0||cameraDrag)return;e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);cameraDrag={id:e.pointerId,x:e.clientX,y:e.clientY}});
    canvas.addEventListener('pointermove',e=>{if(!cameraDrag||e.pointerId!==cameraDrag.id)return;state.yaw+=(e.clientX-cameraDrag.x)*.0042;state.pitch=Math.min(.99,Math.max(-1.12,state.pitch-(e.clientY-cameraDrag.y)*.0037));cameraDrag.x=e.clientX;cameraDrag.y=e.clientY});
    canvas.addEventListener('lostpointercapture',()=>cameraDrag=null);
  }
  const supplied=c=>{const b=document.createElement('canvas');b.id=c.id;b.tabIndex=0;b.setAttribute('role','application');b.setAttribute('aria-label',c.getAttribute('aria-label'));c.replaceWith(b);return b};
  let draw;let rendering='WebGL';
  try{draw=Grabado.create(canvas)}catch(error){console.warn('Grabado WebGL:',error.message)}
  if(!draw){rendering='Canvas 2D';canvas=supplied(canvas);draw=GrabadoSoftware.create(canvas)}
  $('#engine').textContent=rendering+' · proyección en perspectiva';
  inputCanvas();
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas=supplied(canvas);draw=GrabadoSoftware.create(canvas);inputCanvas()});
  Historia.start({getState:()=>state,clear,focus:()=>canvas.focus({preventScroll:true})});
  const fmt=n=>n.toFixed(1).replace('.',',');
  function frame(t){
    requestAnimationFrame(frame);const dt=previous?Math.min(.80,(t-previous)/1000):0;previous=t;
    if(document.hidden||document.querySelector('dialog[open]'))return;
    const steps=Math.max(1,Math.ceil(dt/.05));for(let i=0;i<steps;i++)input(dt/steps);if(t-shown<32)return;shown=t;
    draw(state);$('#loading').hidden=true;
    if(t-readAt>160){readAt=t;const deg=(Math.round(state.yaw*180/Math.PI)%360+360)%360,labels=['N','NE','E','SE','S','SO','O','NO'];$('#bearing').textContent=labels[Math.round(deg/45)%8]+' · '+String(deg).padStart(3,'0')+'°';
      const text='X '+fmt(state.x)+' / Z '+fmt(state.z)+' m';if(text!==lastPosition){$('#position').value=text;lastPosition=text}
      Historia.update();
      $('#place').textContent=state.z>150?'Distrito del archivo':state.z>103?'Ciudad de la señal':state.z>66?'Camino de las montañas':state.z>32?'Pradera y bosque':Orilla3D.stair(state.x,state.z)>-90?'Terraza del astrolabio':Orilla3D.land(state.x,state.z)<-.14?'Borde del agua':Math.abs(state.x-Orilla3D.pathX(state.z))<1.6?'Sendero del observatorio':'Pradera de la orilla';
    }
  }
  requestAnimationFrame(frame);
})();
