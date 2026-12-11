/* La señal incompleta. El cuaderno registra las conversaciones en este navegador. */
const Historia=(()=>{
  const people=[
    {id:'vera',name:'Vera',role:'GUARDIANA · LA ORILLA',
      text:'La cinta decía «cerrar», pero faltaba el final. Mi hermano aún estaba al otro lado. Alguien decidió esperar y nos dejó abierta la escalera. No sé quién fue.',
      clue:'Vera recuerda una espera y conserva la llave. Busca a Ivo más allá del astrolabio.'},
    {id:'ivo',name:'Ivo',role:'TÉCNICO · PRADERA',
      text:'La grabación completa tenía tres silencios, dos, uno y dos. El relé los hizo iguales y una parte del aviso desapareció. He encontrado una copia que apunta al paso de montaña.',
      clue:'El ritmo de la cinta es 2–1–2. En la montaña, busca a Lira.'},
    {id:'lira',name:'Lira',role:'CARTÓGRAFA · PASO DE MONTAÑA',
      text:'Escucho la señal desde aquí. A veces rebota en la roca y parece que alguien responde. Esta marca es distinta, llega desde la ciudad y conserva los tres silencios.',
      clue:'La señal de la montaña puede ser un reflejo. Una transmisión distinta llega desde la ciudad.'},
    {id:'noa',name:'Noa',role:'OPERADORA · CIUDAD DE LA SEÑAL',
      text:'El sistema archivó el acuse como si fuera una autorización. Yo puedo abrir el registro, pero hay un problema. La copia de la cinta está al otro lado del distrito y falta el último tramo.',
      clue:'El acuse quedó registrado como autorización. Noa indica que la copia está en el distrito del archivo.'},
    {id:'elio',name:'Elio',role:'ARCHIVERO · DISTRITO DEL ARCHIVO',
      text:'La copia termina con «cuando suban». No hay firma de cierre en este fragmento. En el reverso alguien dibujó una escalera y anotó «esperar». Lleva la frase completa a quienes esperan. Aún debemos averiguar quién dejó esa marca.',
      clue:'La frase recuperada es «compuerta tres, cerrar cuando suban». La identidad de quien esperó sigue abierta.'}
  ];
  for(const person of people){const figure=Orilla3D.figures.find(f=>f.id===person.id);person.x=figure.x;person.z=figure.z;}
  const storageKey='orilla-cuaderno-v1';let seen={};
  try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))seen=saved}catch{}
  let nearest=null,getState,clear,focus;
  const $=selector=>document.querySelector(selector);
  function persist(){try{localStorage.setItem(storageKey,JSON.stringify(seen))}catch{}}
  function goal(state){
    const next=people.find(person=>!seen[person.id]);
    if(!next)return 'Has reunido las voces. La historia continúa en el cuaderno.';
    const x=next.x-state.x,z=next.z-state.z;
    const side=x*Math.cos(state.yaw)-z*Math.sin(state.yaw),forward=x*Math.sin(state.yaw)+z*Math.cos(state.yaw);
    const direction=forward<0?'detrás':Math.abs(side)>Math.abs(forward)*.45?(side>0?'a la derecha':'a la izquierda'):'delante';
    return 'Busca a '+next.name+' · '+Math.round(Math.hypot(x,z))+' m · '+direction;
  }
  function update(){
    const state=getState();let best=3.4;nearest=null;
    for(const person of people){const d=Math.hypot(state.x-person.x,state.z-person.z);if(d<best){best=d;nearest=person}}
    $('#story-goal').textContent=nearest?'Estás junto a '+nearest.name+'.':goal(state);
    const button=$('#talk');button.hidden=!nearest;if(nearest)button.textContent='Hablar con '+nearest.name+' · E';
  }
  function openConversation(){
    if(!nearest||document.querySelector('dialog[open]'))return;
    clear();const person=nearest;seen[person.id]=true;persist();
    $('#story-role').textContent=person.role;$('#story-name').textContent=person.name;
    $('#story-text').textContent=person.text;$('#story-clue').textContent=person.clue;
    $('#story-dialog').showModal();
  }
  function openJournal(){
    if(document.querySelector('dialog[open]'))return;clear();const list=$('#journal-entries');list.replaceChildren();
    for(const person of people){const item=document.createElement('li');item.textContent=seen[person.id]?person.name+' · '+person.clue:'Por descubrir · '+person.role.toLowerCase();list.appendChild(item)}
    $('#journal').showModal();
  }
  function start(controls){
    ({getState,clear,focus}=controls);
    $('#talk').addEventListener('click',openConversation);$('#journal-open').addEventListener('click',openJournal);
    $('#story-close').addEventListener('click',()=>$('#story-dialog').close());$('#story-done').addEventListener('click',()=>$('#story-dialog').close());$('#journal-close').addEventListener('click',()=>$('#journal').close());
    for(const dialog of [$('#story-dialog'),$('#journal')])dialog.addEventListener('close',()=>{update();focus()});
    window.addEventListener('keydown',event=>{if(event.code==='KeyE'&&!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!document.querySelector('dialog[open]')){event.preventDefault();openConversation()}});
    update();
  }
  return{start,update};
})();
