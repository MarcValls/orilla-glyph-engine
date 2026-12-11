(() => {
  'use strict';
  const $=s=>document.querySelector(s), list=s=>Array.from(document.querySelectorAll(s));
  const svgNS='http://www.w3.org/2000/svg';
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const items=[
    {name:'El astrolabio',kind:'Instrumento orbital',file:'astrolabio',code:'01',layer:'aro_frente',pin:[1210,370,1275,311],yaw:-.34,pitch:.20,
     text:'Los aros de latón rodean la esfera. Desde la escalinata, la luna parece prendida de uno de ellos.',
     finding:'Al girar el instrumento se abre un hueco entre los aros. La coincidencia con la luna depende del lugar desde el que miras.'},
    {name:'La escalinata',kind:'Relieve de la orilla',file:'escalinata',code:'02',layer:'escalinata',pin:[808,799,701,741],yaw:-.22,pitch:.40,
     text:'Los peldaños bajan en curva hasta el agua. La luz del borde deja ver dónde cambia la pendiente.',
     finding:'Al mirar de costado se distinguen los peldaños que el reflejo del lago funde en una sola línea.'},
    {name:'La bóveda',kind:'Carta celeste',file:'boveda',code:'03',layer:'cartografia',pin:[597,289,515,241],yaw:-.53,pitch:.35,
     text:'La carta reúne estrellas que parecen vecinas desde la orilla. Sus arcos se leen sobre una media esfera.',
     finding:'Los meridianos se reúnen en la parte alta de la carta. Una misma estrella cambia de posición aparente al girar la bóveda.'}
  ];
  const viewer=$('#viewer'),dialog=$('#dialog'),modal=$('#modal-content'),planes=list('#landscape > .plane');
  const storageKey='observatorio.cartografia.cuaderno.v1';
  let active=0,mode='mixta',spread=28,lookX=0,lookY=0,frame=0,inspector=null,modalKind='',lastFocus=null,locked=false,notes=[];
  try{const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(saved))notes=[...new Set(saved.filter(i=>Number.isInteger(i)&&i>=0&&i<items.length))];}catch{}
  let prior={};
  try{prior=JSON.parse(sessionStorage.getItem('obs.campo.v1')||'{}')||{}}catch{}
  const hidden=new Set(Array.isArray(prior.hidden)?prior.hidden.filter(id=>planes.some(g=>g.dataset.id===id)):[]);
  const saveField=()=>{try{sessionStorage.setItem('obs.campo.v1',JSON.stringify({mode,spread,hidden:[...hidden]}))}catch{}};
  if(Number.isFinite(prior.spread))spread=Math.max(0,Math.min(100,prior.spread));
  $('#depth').value=spread;$('#depth-val').value=spread+'%';
  const svg=(tag,attrs,parent)=>{const node=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);parent.append(node);return node};
  items.forEach((obj,i)=>{
    const [x,y,px,py]=obj.pin,g=svg('g',{class:'pin',role:'button',tabindex:'0','aria-label':'Seleccionar '+obj.name},$('#pins'));
    svg('path',{class:'leader',d:'M'+x+' '+y+' L'+px+' '+py},g);svg('circle',{cx:px,cy:py,r:25},g);
    const text=svg('text',{x:px,y:py},g);text.textContent=obj.code;
    svg('circle',{class:'hit',cx:px,cy:py,r:38},g);g.addEventListener('click',()=>select(i));
    g.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();select(i)}});
    const b=document.createElement('button');b.className='index-item';
    b.innerHTML='<img src="campo/'+obj.file+'.webp" alt=""><span><span class="eyebrow">'+obj.code+' / '+obj.kind.toUpperCase()+'</span><strong>'+obj.name+'</strong></span><svg class="index-target"><use href="#field"/></svg>';
    b.onclick=()=>select(i);$('#index-grid').append(b);
  });
  function repaint(){
    const a=items[active];Piezas.paint($('#sample'),active,a.yaw,a.pitch,false);
    if(inspector&&$('#object'))Piezas.paint($('#object'),active,inspector.yaw,inspector.pitch,inspector.wire);
  }
  function position(){
    frame=0;
    for(const g of planes){
      const f=(Number(g.dataset.depth)+1600)/1650;
      const dx=((f-.55)*lookX*65+(f-.58)*63)*spread/100,dy=((f-.5)*lookY*45+(f-.58)*39)*spread/100;
      g.setAttribute('transform','translate('+dx.toFixed(2)+' '+dy.toFixed(2)+')');
      const i=items.findIndex(o=>o.layer===g.dataset.id);
      if(i>=0)$('#pins').children[i].setAttribute('transform',g.getAttribute('transform'));
    }
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(position)};
  function select(index){
    active=(index+items.length)%items.length;const o=items[active];
    $('#spec-kind').textContent=o.kind.toUpperCase();$('#spec-name').textContent=o.name;$('#spec-copy').textContent=o.text;$('#spec-id').textContent='OBS / '+o.code;
    list('#pins .pin').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===active)));
    list('.index-item').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===active)));repaint();
  }
  function chooseTech(m){
    mode=m;viewer.dataset.mode=m;list('#tech button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  }
  list('#tech button').forEach(b=>b.onclick=()=>{chooseTech(b.dataset.mode);saveField()});
  $('#depth').oninput=e=>{spread=Number(e.target.value);$('#depth-val').value=spread+'%';saveField();schedule()};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  $('#stage').onpointermove=e=>{if(reduced.matches||e.pointerType==='touch'||modalKind)return;const b=e.currentTarget.getBoundingClientRect();lookX=(e.clientX-b.left)/b.width-.5;lookY=(e.clientY-b.top)/b.height-.5;schedule()};
  $('#stage').onpointerleave=()=>{lookX=lookY=0;schedule()};
  $('#prev-spec').onclick=()=>select(active-1);$('#next-spec').onclick=()=>select(active+1);
  function expand(on){
    locked=on;viewer.classList.toggle('large-view',on);document.body.classList.toggle('lock',on);
    if(on){$('#enlarge').setAttribute('aria-label','Reducir paisaje');$('#image').setAttribute('preserveAspectRatio','xMidYMid meet');}
    else{$('#enlarge').setAttribute('aria-label','Ampliar paisaje');$('#image').setAttribute('preserveAspectRatio','xMidYMid slice');}
    $('#enlarge').title=$('#enlarge').getAttribute('aria-label');
    for(const node of [$('header'),$('.mast'),$('.card'),$('.field-index')])node.inert=on;
  }
  $('#enlarge').onclick=()=>expand(!locked);
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&locked&&!dialog.open)expand(false)});
  function startModal(kind,title,sub){
    if(!dialog.open)lastFocus=document.activeElement;
    modalKind=kind;inspector=null;
    modal.innerHTML='<div class="modal-title"><div><div class="eyebrow">'+sub+'</div><h2 id="modal-heading">'+title+'</h2></div><button class="icon-btn" id="close" aria-label="Cerrar">'+icon('cross')+'</button></div><div id="body"></div>';
    dialog.setAttribute('aria-labelledby','modal-heading');
    $('#close').onclick=()=>dialog.close();if(!dialog.open)dialog.showModal();
  }
  dialog.addEventListener('close',()=>{modalKind='';inspector=null;lastFocus?.focus()});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
  function refreshNotes(){
    $('#note-count').hidden=!notes.length;$('#note-count').textContent=String(notes.length);
  }
  function openNotes(){
    startModal('notes','Cuaderno de campo','ATLAS DEL ECO');
    let body=notes.length?'<ul class="notes-list">'+notes.map(i=>'<li><span class="eyebrow">OBS / '+items[i].code+'</span><strong>'+items[i].name+'</strong><p>'+items[i].finding+'</p></li>').join('')+'</ul>':'<p class="empty">Tu cuaderno está en blanco. Examina una pieza en la mesa óptica y anota lo que has visto.</p>';
    $('#body').innerHTML=body+'<div class="modal-actions"><span class="instruction">'+notes.length+' de 3 piezas anotadas</span><button class="quiet" id="back-field">Volver a la estación</button></div>';
    $('#back-field').onclick=()=>dialog.close();
  }
  $('#open-notes').onclick=openNotes;
  function openObject(){
    const o=items[active];startModal('object',o.name,'MESA ÓPTICA / '+o.code);
    $('#body').innerHTML='<div class="model-large"><canvas id="object" tabindex="0" role="img" aria-label="Estudio giratorio de '+o.name+'. Usa las flechas para girar."></canvas><span class="tile-cross tl">+</span><span class="axis">x · y · z</span></div><div class="model-tools"><div class="seg" role="group" aria-label="Acabado del modelo"><button id="solid" aria-pressed="true">Materia</button><button id="wire" aria-pressed="false">Malla</button></div><button class="quiet" id="reset-view">Centrar pieza</button></div><p class="instruction">Arrastra para girar. También puedes enfocar la pieza y usar las flechas.</p><p class="modal-desc">'+o.finding+'</p><div class="modal-actions"><button class="primary" id="take-note"></button><button class="quiet" id="see-notes">'+icon('book')+'Ver cuaderno</button></div>';
    inspector={yaw:o.yaw,pitch:o.pitch,wire:false};const obj=$('#object');
    function style(w){inspector.wire=w;$('#solid').setAttribute('aria-pressed',String(!w));$('#wire').setAttribute('aria-pressed',String(w));repaint()}
    $('#solid').onclick=()=>style(false);$('#wire').onclick=()=>style(true);
    function rot(dx,dy){if(!inspector)return;inspector.yaw+=dx;inspector.pitch=Math.max(-1.3,Math.min(1.3,inspector.pitch+dy));repaint()}
    let drag=null;
    obj.onpointerdown=e=>{drag=[e.clientX,e.clientY];obj.setPointerCapture(e.pointerId)};
    obj.onpointermove=e=>{if(drag){rot((e.clientX-drag[0])*.012,(e.clientY-drag[1])*.009);drag=[e.clientX,e.clientY]}};
    obj.onlostpointercapture=()=>drag=null;
    obj.onkeydown=e=>{const movement={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.10],ArrowDown:[0,-.10]}[e.key];if(movement){e.preventDefault();rot(...movement)}};
    $('#reset-view').onclick=()=>{inspector.yaw=o.yaw;inspector.pitch=o.pitch;repaint()};
    const note=$('#take-note');
    function noteState(){const done=notes.includes(active);note.innerHTML=icon(done?'check':'note')+(done?'Hallazgo anotado':'Anotar hallazgo');note.disabled=done}
    note.onclick=()=>{if(!notes.includes(active))notes.push(active);refreshNotes();try{localStorage.setItem(storageKey,JSON.stringify(notes))}catch{const msg=document.createElement('p');msg.textContent='El navegador conservará esta anotación durante la sesión.';note.after(msg)}noteState()};
    $('#see-notes').onclick=openNotes;noteState();repaint();
  }
  $('#examine').onclick=openObject;
  function layerState(){
    for(const g of planes)g.style.display=hidden.has(g.dataset.id)?'none':'';
    items.forEach((o,i)=>$('#pins').children[i].style.display=hidden.has(o.layer)?'none':'');
    saveField();const on=planes.length-hidden.size;$('#layer-count').textContent=on===18?'18 capas':on+' / 18 capas';
    if($('#layer-state'))$('#layer-state').textContent=on+' de 18 visibles';
  }
  $('#layers').onclick=()=>{
    startModal('layers','Capas del paisaje','VISOR DE CAMPO');
    $('#body').innerHTML='<p class="instruction">Activa o apaga cada plano del dibujo original.</p><div class="layer-list"></div><div class="modal-actions"><span id="layer-state" aria-live="polite" class="instruction"></span><button id="restore" class="quiet">Mostrar todas</button></div>';
    for(const g of planes){const cb=document.createElement('input'),label=document.createElement('label');cb.type='checkbox';cb.checked=!hidden.has(g.dataset.id);cb.onchange=()=>{if(cb.checked)hidden.delete(g.dataset.id);else hidden.add(g.dataset.id);layerState()};label.append(cb,document.createTextNode(g.dataset.name));$('.layer-list').append(label)}
    $('#restore').onclick=()=>{hidden.clear();list('.layer-list input').forEach(c=>c.checked=true);layerState()};layerState();
  };
  new ResizeObserver(repaint).observe($('.model-tile'));window.addEventListener('resize',repaint);
  chooseTech(['mixta','vector','texto'].includes(prior.mode)?prior.mode:'mixta');select(0);position();refreshNotes();layerState();
})();
