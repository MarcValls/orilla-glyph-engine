"use strict";

const $ = id => document.getElementById(id);
const view = $("view");
const ctx = view.getContext("2d", { alpha: false });
const camera = { x: 0, z: 0, y: 1.65, yaw: 0, pitch: 0 };
const held = new Set();
const saveKey = "observatorio-senal-relatos-v2";
const reach = 3.2;
const records = new Set();
const planes = [];
const stationTargets = [];
let waypoint = null;
let relay = false;
let reflection = false;
let endingId = null;
let sealed = null;
let trial = null;
let lamp = { source:"direct", filter:"open", seenDirect:false, seenOpen:false, seenClosed:false };
let drag = null;
let pulseUntil = 0;
let started = false;
let audio;
let width = 1;
let height = 1;
let previous = 0;

function save() {
  try {
    localStorage.setItem(saveKey,JSON.stringify({ records:[...records], relay, reflection, endingId, sealed, camera }));
  } catch { /* The game can also run without storage. */ }
}

function restore() {
  try {
    const data = JSON.parse(localStorage.getItem(saveKey));
    if (!data || !Array.isArray(data.records)) return;
    for (const id of data.records) if (places.some(place=>place.id===id && id!=="mesa")) records.add(id);
    relay = data.relay===true && records.has("taller");
    reflection = data.reflection===true && records.has("faro");
    endingId = Object.hasOwn(endings,data.endingId) ? data.endingId : null;
    if (endingId) sealed = {reflection:data.sealed?.reflection===true, archive:data.sealed?.archive===true};
    const c = data.camera;
    if (c && Object.keys(camera).every(key=>Number.isFinite(c[key]))) {
      camera.x = Math.min(13,Math.max(-13,c.x));
      camera.z = Math.min(33,Math.max(-2,c.z));
      camera.y = Math.min(3.2,Math.max(1.05,c.y));
      camera.yaw = c.yaw % (2*Math.PI);
      camera.pitch = Math.min(.55,Math.max(-.55,c.pitch));
    }
  } catch { /* An incomplete save should not block a new game. */ }
}

function prepareLandscape() {
  const { advance, scene, palette } = window.OBSERVATORIO;
  const cellW = 1600 / scene.cols;
  const cellH = 1000 / scene.rows;
  for (const layer of [...scene.layers].sort((a,b) => a.index - b.index)) {
    const [x, y, cols, rows] = layer.bounds;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(cols * cellW) + 2;
    canvas.height = Math.ceil(rows * cellH) + 2;
    const brush = canvas.getContext("2d");
    brush.font = "700 " + (cellW / advance) + "px Observatorio,monospace";
    brush.textBaseline = "alphabetic";
    layer.data.split("\n").slice(0,rows).forEach((row, rowIndex) => {
      let col = 0;
      if (!row) return;
      for (const run of row.split("|")) {
        if (run.startsWith("-")) {
          col += parseInt(run.slice(1),36);
          continue;
        }
        const split = run.indexOf(":");
        const style = parseInt(run.slice(0,split),36);
        const chars = run.slice(split + 1);
        brush.fillStyle = palette[layer.id + "-" + Math.floor(style / 32).toString(36)] || "#eee4c9";
        brush.globalAlpha = (style % 32) / 31;
        for (const char of chars) {
          if (char !== " ") brush.fillText(char, col * cellW, (rowIndex + .84) * cellH);
          col++;
        }
      }
    });
    planes.push({ canvas, x: x * cellW, y: y * cellH, depth: layer.depth, id: layer.id });
  }
}

function paintTitle() {
  const brush = $("title").getContext("2d");
  brush.fillStyle = "#fff";
  brush.font = "700 101px Observatorio,monospace";
  brush.fillText("LA SEÑAL", 0, 92);
  brush.fillText("QUE QUEDA", 0, 200);
  brush.globalCompositeOperation = "source-in";
  brush.fillStyle = "#d5b987";
  brush.fillRect(0,0,950,230);
  brush.globalCompositeOperation = "source-atop";
  brush.fillStyle = "#fff0cd";
  brush.font = "700 16px Observatorio,monospace";
  let i = 0;
  for (let y = 12; y <= 228; y += 14) {
    for (let x = 0; x < 640; x += 10) {
      brush.fillText(".:+*#◇"[i++ % 6], x, y);
    }
    brush.fillStyle = y > 115 ? "#9cd5c9" : "#f9e7bc";
  }
  brush.globalCompositeOperation = "source-over";
}

function project(x,y,z) {
  const rx = x-camera.x;
  const rz = z-camera.z;
  const c = Math.cos(camera.yaw), s = Math.sin(camera.yaw);
  const a = rx*c-rz*s;
  const b = rx*s+rz*c;
  const vertical = y-camera.y;
  const cp = Math.cos(camera.pitch), sp = Math.sin(camera.pitch);
  const depth = b*cp + vertical*sp;
  if (depth < .28) return null;
  const f = Math.max(width*.38,height*.65);
  return {x: width/2+a*f/depth, y: height*.56-(vertical*cp-b*sp)*f/depth, depth, unit: f/depth };
}

function paintLandscape() {
  ctx.fillStyle = "#07141e";
  ctx.fillRect(0, 0, width, height);
  const fit = Math.max((width + 170)/1600, (height + 120)/1000);
  for (const plane of planes) {
    const proximity = (plane.depth + 1600) / 1650;
    const scale = fit * (1 + proximity * Math.min(.13, camera.z * .004));
    const dx = (width-1600*scale)/2 - Math.sin(camera.yaw) * (18 + 85*proximity) - camera.x*proximity*5;
    const dy = (height-1000*scale)/2 + Math.sin(camera.pitch)*height*.52 + (camera.y-1.65)*16*proximity;
    ctx.drawImage(plane.canvas, dx+plane.x*scale,dy+plane.y*scale, plane.canvas.width*scale,plane.canvas.height*scale);
  }
  const shade = ctx.createLinearGradient(0,height*.4,0,height);
  shade.addColorStop(0,"#030e1200");
  shade.addColorStop(1,"#050d13d9");
  ctx.fillStyle = shade;
  ctx.fillRect(0,height*.4,width,height*.6);
}

function structure(place) {
  const layouts = {
    faro:[1.4,1.3,4], radio:[2.3,1.3,1.85], refugio:[2.4,1.8,2.1],
    taller:[2.9,1.8,1.5], archivo:[2.25,1.5,2.6], mesa:[2.2,1.25,.84],
  };
  const [radius,depth,elevation] = layouts[place.id];
  const base = [
    [place.x-radius,0,place.z-depth],[place.x+radius,0,place.z-depth],
    [place.x+radius,0,place.z+depth],[place.x-radius,0,place.z+depth],
  ];
  const narrow = place.id==="faro" ? .46 : 1;
  const top = base.map(([x,,z])=>[place.x+(x-place.x)*narrow,elevation,place.z+(z-place.z)*narrow]);
  const faces = base.map((corner,index)=>{
    const next = (index+1)%base.length;
    return [corner,base[next],top[next],top[index]];
  });
  const point = [place.x,elevation+.76,place.z];
  for (let i=0;i<top.length;i++) faces.push([top[i],top[(i+1)%top.length],point]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = place.color+"95";
  const projected = faces.map(face=>face.map(coords=>project(...coords))).filter(face=>face.every(Boolean));
  projected.sort((a,b)=>meanDepth(b)-meanDepth(a));
  for (const face of projected) {
    ctx.beginPath();
    for (const p of face) ctx.lineTo(p.x,p.y);
    ctx.closePath();
    ctx.fillStyle = face.length===3 ? "#253237e6" : "#101c22d9";
    ctx.fill();
    ctx.stroke();
  }
}

function meanDepth(points) {
  return points.reduce((sum,p)=>sum+p.depth,0)/points.length;
}

function paintRoute(time) {
  stationTargets.length = 0;
  for (const lane of [places[0],places[1],places[2],places[3],places[5]]) {
    for (let t=.94;t>.12;t-=.095) {
      const p = project(lane.x*t,-.17,lane.z*t);
      if (!p) continue;
      ctx.fillStyle = lane.color+"96";
      ctx.font = "700 "+Math.min(16,Math.max(7,p.unit*.09))+"px Observatorio,monospace";
      ctx.fillText("·",p.x,p.y);
    }
  }
  places.map(place=>({place,point:project(place.x,2.4,place.z)}))
    .filter(item=>item.point).sort((a,b)=>b.point.depth-a.point.depth).forEach(({place,point:p})=>{
      structure(place);
      const size = Math.min(57,Math.max(22,p.unit*.29));
      const found = records.has(place.id) || (place.id==="mesa" && endingId);
      ctx.strokeStyle = found ? "#92ddc6" : place.color;
      ctx.lineWidth = 1;
      ctx.fillStyle = "#0b151ce8";
      ctx.fillRect(p.x-size/2,p.y-size/2,size,size);
      ctx.strokeRect(p.x-size/2,p.y-size/2,size,size);
      ctx.font = "700 "+size*.58+"px Observatorio,monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = place.color;
      ctx.fillText(found ? "✓" : place.mark,p.x,p.y);
      ctx.font = "700 "+Math.max(11,Math.min(16,size*.29))+"px Observatorio,monospace";
      const label = place.name.toUpperCase();
      const labelW = ctx.measureText(label).width+14;
      ctx.fillStyle = "#0b151ce8";
      ctx.fillRect(p.x-labelW/2,p.y-size*.75-8,labelW,17);
      ctx.fillStyle = place.color;
      ctx.fillText(label,p.x,p.y-size*.75);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      if (waypoint===place.id && time<pulseUntil) {
        const radius = size*.65+(1-(pulseUntil-time)/1250)*70;
        ctx.beginPath();
        ctx.arc(p.x,p.y,radius,0,Math.PI*2);
        ctx.stroke();
      }
      stationTargets.push({ id:place.id,x:p.x,y:p.y,size });
    });
}

function distance(place) {
  return Math.hypot(place.x-camera.x,place.z-camera.z);
}

function nearest() {
  return places.reduce((best,place)=>distance(place)<distance(best)?place:best);
}

function updateMission() {
  const nearby = nearest();
  const target = places.find(place=>place.id===waypoint);
  const message = distance(nearby)<reach ? "Enter · "+nearby.name :
    target ? target.name+" · "+Math.ceil(distance(target))+" m" :
    "Explora la orilla · Ñ abre el plano";
  if ($("mission").textContent!==message) $("mission").textContent=message;
  $("enter").disabled = distance(nearby)>=reach;
  $("route").textContent = records.size+" / "+(places.length-1)+" hallazgos";
}

function tick(time) {
  const dt = Math.min(.05,(time-(previous || time))/1000);
  previous = time;
  if (started && !$("panel").open) {
    const turn = Number(held.has("KeyL") || held.has("ArrowRight"))-Number(held.has("KeyJ") || held.has("ArrowLeft"));
    const tilt = Number(held.has("KeyI") || held.has("ArrowUp"))-Number(held.has("KeyK") || held.has("ArrowDown"));
    const f = Number(held.has("KeyW"))-Number(held.has("KeyS"));
    const r = Number(held.has("KeyD"))-Number(held.has("KeyA"));
    const lift = Number(held.has("KeyE") || held.has("KeyP"))-Number(held.has("KeyQ") || held.has("KeyU"));
    camera.yaw += turn*dt*1.35;
    camera.pitch = Math.max(-.55,Math.min(.55,camera.pitch+tilt*dt*.9));
    camera.y = Math.max(1.05,Math.min(3.2,camera.y+lift*dt*2));
    const stride = 4.5*dt/(Math.hypot(f,r)||1);
    camera.x = Math.max(-13,Math.min(13,camera.x+(f*Math.sin(camera.yaw)+r*Math.cos(camera.yaw))*stride));
    camera.z = Math.max(-2,Math.min(33,camera.z+(f*Math.cos(camera.yaw)-r*Math.sin(camera.yaw))*stride));
    updateMission();
  }
  paintLandscape();
  if (started) paintRoute(time);
  requestAnimationFrame(tick);
}

function resize() {
  width = view.clientWidth;
  height = view.clientHeight;
  const density = Math.min(2,window.devicePixelRatio || 1);
  view.width = width*density;
  view.height = height*density;
  ctx.setTransform(density,0,0,density,0,0);
}

function tone(notes, duration=.17) {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(()=>{});
    for (const [index,note] of notes.entries()) {
      if (note===null) continue;
      const t = audio.currentTime+index*duration;
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = "sine"; osc.frequency.value = note;
      gain.gain.setValueAtTime(.001,t);
      gain.gain.exponentialRampToValueAtTime(.055,t+.025);
      gain.gain.exponentialRampToValueAtTime(.001,t+duration*.9);
      osc.connect(gain); gain.connect(audio.destination);
      osc.start(t); osc.stop(t+duration);
    }
  } catch { /* Audio is optional. */ }
}

function add(tag, text, parent=$("content"), cls) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (cls) element.className = cls;
  parent.append(element);
  return element;
}
function action(text, run, cls="") {
  const button = add("button",text,$("content"),cls);
  button.type = "button";
  button.addEventListener("click",run);
  return button;
}
function panel(tag,title,story) {
  $("tag").textContent = tag;
  $("heading").textContent = title;
  $("story").textContent = story;
  $("content").replaceChildren();
  if (!$("panel").open) {
    held.clear();
    $("panel").showModal();
  }
}

function results(output) {
  const list = add("ul","",$("content"),"results");
  for (const [field,label] of Object.entries(tests)) {
    const item = add("li",label,list);
    const pass = JSON.stringify(output[field])===JSON.stringify(signal[field]);
    add("strong",pass?"Conservado":"Pérdida",item,pass?"ok":"loss");
  }
}

function faro() {
  const box = add("fieldset","");
  add("legend","Mesa óptica",box);
  for (const [key,label,options] of [
    ["source","Punto de observación",[["direct","Junto a la lámpara"],["mirror","Reflejo del lago"]]],
    ["filter","Visera",[["open","Abierta"],["closed","Cerrada"]]],
  ]) {
    const field = add("label",label,box);
    const select = add("select","",field);
    for (const [id,name] of options) {
      const option = add("option",name,select);
      option.value = id;
    }
    select.value = lamp[key];
    select.addEventListener("change",()=>{lamp[key]=select.value;});
  }
  const reading = add("p",reflection?"Contraste anotado. La emisión directa y el reflejo muestran la misma señal.":"", $("content"),"pending");
  reading.setAttribute("role","status");
  action("Comprobar el destello",()=>{
    if (lamp.source==="direct") {
      lamp.seenDirect = true;
      reading.textContent = lamp.filter==="open" ? "03:17 · La lámpara marca 2–1–2. El cristal devuelve un segundo destello con retraso." : "Con la visera cerrada, la lámpara sigue marcando 2–1–2 desde cerca.";
    } else if (lamp.filter==="open") {
      lamp.seenOpen = true;
      reading.textContent = "03:19 · El reflejo hace visible un segundo destello. Prueba a cerrar la visera sin cambiar de posición.";
    } else {
      lamp.seenClosed = true;
      reading.textContent = "Con la visera cerrada el segundo aviso desaparece del reflejo.";
    }
    if (lamp.seenDirect && lamp.seenOpen && lamp.seenClosed) {
      reading.textContent = "Contraste anotado: la lámpara y el reflejo muestran la misma señal. Cerrando la visera desaparece la segunda lectura.";
      reflection = true;
      save();
    }
    tone([370,494]);
  });
}

function taller() {
  adapters.forEach(([name,description,convert],index)=>{
    const button = action(name,()=>{
      trial = { index, output:convert(signal) };
      showPlace("taller");
      $("content").querySelector(".choice.active")?.focus({preventScroll:true});
    },"choice"+(trial?.index===index?" active":""));
    add("small",description,button);
  });
  if (relay) add("p","El ajuste comprobado ya viaja en el cuaderno.",$("content"),"ok");
  if (!trial) return;
  results(trial.output);
  if (Object.keys(tests).every(key=>JSON.stringify(trial.output[key])===JSON.stringify(signal[key]))) {
    if (!relay) action("Anotar el ajuste comprobado",()=>{relay=true;save();showPlace("taller");},"accent");
  } else {
    add("p","El receptor perdió parte del aviso. Puedes volver a probar con otro ajuste.");
  }
}

function canFinish(id) {
  if (id==="archive") return records.size>0;
  if (id==="custody") return relay && records.has("radio") && records.has("refugio");
  return relay && records.has("radio");
}

function finish(id) {
  if (!canFinish(id) || endingId) return;
  endingId = id;
  sealed = {reflection, archive:records.has("archivo")};
  save();
  tone([294,392,523]);
  showEnding();
}

function showEnding() {
  const narrative = endings[endingId];
  panel("AL AMANECER · RELEVO",narrative.title,narrative.text);
  if (sealed?.reflection) add("p","La nota del faro viaja en el sobre. El aviso de las 03:19 queda registrado como reflejo.");
  if (sealed?.archive) add("p","El acta conserva el acuse como recepción. La casilla de autorización sigue vacía.");
  if (endingId==="custody") add("p","Demanda OBS-01 · Vera debe confirmar que la escalera está libre y decidir el cierre. La identidad de la persona que esperaba queda reservada.",$("content"),"pending");
  if (endingId==="relay") add("p","Demanda OBS-02 · Identificar al custodio de guardia y obtener su decisión. El receptor solo puede detener el automatismo de entrada.",$("content"),"pending");
  if (endingId==="archive") add("p","Demanda OBS-03 · El siguiente turno debe recuperar las pruebas que faltan antes de recomendar una acción.",$("content"),"pending");
  action("Abrir el cuaderno",showLog,"accent");
  action("Seguir explorando",()=>$("panel").close());
  action("Volver a la mesa y redactar otro relevo",()=>{endingId=null;sealed=null;save();showPlace("mesa");});
}

function showDesk() {
  if (endingId) { showEnding(); return; }
  add("p","La compuerta solo responde a la llave del custodio. Puedes entregar un aviso, pedir una decisión o dejar el caso abierto.");
  const options = [
    ["custody","Entregar el aviso a Vera","Necesitas recuperar la cinta, comprobar el relé y escuchar a Vera."],
    ["relay","Transmitir al siguiente turno","Necesitas recuperar la cinta y comprobar el relé."],
    ["archive","Archivar el caso abierto","Recoge al menos un hallazgo para adjuntarlo al sobre."],
  ];
  for (const [id,name,requires] of options) {
    const button = action(name,()=>finish(id),"choice");
    if (!canFinish(id)) {
      button.disabled = true;
      add("small",requires,button);
    }
  }
}

function showPlace(id) {
  const place = places.find(item=>item.id===id);
  if (!place) return;
  if (id!=="mesa") {
    records.add(id);
    save();
  }
  panel(place.type,place.title,place.scene);
  if (place.excerpt) add("blockquote",place.excerpt,$("content"),"scene");
  if (place.question) add("p",place.question);
  if (id==="faro") faro();
  if (id==="taller") taller();
  if (id==="radio") action("Escuchar los intervalos 2–1–2",()=>{
    tone([392,null,392,392,null,494],.155);
  });
  if (id==="archivo") {
    const status = add("p","",$("content"),"loss");
    status.setAttribute("role","status");
    action("Probar si el sello autoriza el cierre",()=>{
      status.textContent = "Cierre bloqueado. El sello solo demuestra recepción. La llave del custodio sigue siendo válida.";
      tone([294,220]);
    });
  }
  if (id==="mesa") showDesk();
}

function showLog() {
  panel("ARCHIVO LOCAL","Cuaderno de la orilla",records.size ?
    "Lo que encontraste queda aquí en orden de descubrimiento. Las horas pertenecen a los documentos." :
    "El cuaderno se irá llenando según explores la orilla.");
  for (const id of records) {
    const place = places.find(item=>item.id===id);
    const note = add("details","");
    add("summary",place.title,note);
    add("p",place.type,note,"type compact-note");
    add("blockquote",place.excerpt,note,"scene");
    if (id==="faro" && reflection) add("p","Prueba: al cerrar la visera el segundo aviso desaparece del reflejo.",note);
    if (id==="taller" && relay) add("p","Prueba: el receptor conservó advertencia, ritmo y origen.",note);
  }
  if (endingId) action("Leer el relevo",showEnding,"accent");
}

function showMap() {
  panel("PLANO DE LA ORILLA","Las seis luces","Elige un lugar para orientar la cámara. Puedes visitar las escenas en cualquier orden.");
  const board = add("div","",$("content"),"mapfield");
  const mapPosition = (element,place)=>{
    element.style.left = (50+place.x*3.65)+"%";
    element.style.top = (92-place.z*2.7)+"%";
  };
  for (const place of places) {
    const button = add("button",(records.has(place.id)?"✓ ":"")+place.name,board,"pin");
    button.type = "button";
    button.setAttribute("aria-pressed",String(waypoint===place.id));
    mapPosition(button,place);
    button.addEventListener("click",()=>{
      waypoint = place.id;
      $("panel").close();
      scan(place);
    });
  }
  const marker = add("span","",board,"map-player");
  marker.setAttribute("aria-label","Tu posición");
  marker.setAttribute("role","img");
  mapPosition(marker,camera);
  add("p","El punto claro marca tu posición.",$("content"),"compact-note");
}

function interact(id) {
  if (!started || $("panel").open) return;
  const place = id ? places.find(item=>item.id===id) : nearest();
  if (!place) return;
  if (distance(place)>=reach) {
    scan(place);
    return;
  }
  showPlace(place.id);
}

function scan(chosen) {
  const place = chosen || places.find(item=>item.id===waypoint) || nearest();
  waypoint = place.id;
  camera.yaw = Math.atan2(place.x-camera.x,place.z-camera.z);
  camera.pitch = 0;
  pulseUntil = performance.now() + 1250;
  tone([330,495]);
  updateMission();
}

function start() {
  started = true;
  $("cover").hidden = true; $("hud").hidden = false; $("bottom").hidden = false;
  $("log").hidden = false; $("map").hidden = false;
  $("map").focus();
  updateMission();
}

restore();
if (records.size || endingId) $("start").firstChild.textContent = "Continuar exploración ";
window.addEventListener("pagehide",save);
$("log").hidden = true;
$("map").hidden = true;
$("map").addEventListener("click",showMap);
$("log").addEventListener("click",showLog);
$("close").addEventListener("click",()=>$("panel").close());
$("start").addEventListener("click",start);
$("enter").addEventListener("click",()=>interact());
window.addEventListener("resize",resize);
window.addEventListener("blur",()=>{ held.clear();drag=null; });
const movement = new Set(["KeyW","KeyA","KeyS","KeyD","KeyQ","KeyE","KeyI","KeyJ","KeyK","KeyL","KeyU","KeyP","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"]);
window.addEventListener("keydown",event=>{
  if (event.altKey || event.ctrlKey || event.metaKey || $("panel").open) return;
  if (!started && event.code==="Enter" && event.target!==$("start")) {
    event.preventDefault(); start(); return;
  }
  if (!started) return;
  if (movement.has(event.code)) {
    event.preventDefault();
    held.add(event.code);
  } else if (event.key.toLowerCase()==="ñ" && !event.repeat) {
    event.preventDefault();
    showMap();
  } else if (event.code==="KeyO" && !event.repeat) {
    event.preventDefault();
    showLog();
  } else if (event.code==="Space" && !event.repeat) {
    event.preventDefault();
    scan();
  } else if (event.code==="Enter" && !event.repeat && event.target.tagName!=="BUTTON") {
    event.preventDefault();
    interact();
  }
});
window.addEventListener("keyup",event=>held.delete(event.code));
view.addEventListener("pointerdown",event=>{
  if (!started) return;
  drag = {x:event.clientX,y:event.clientY,travel:0};
  view.setPointerCapture(event.pointerId);
});
view.addEventListener("pointermove",event=>{
  if (!drag) return;
  const dx = event.clientX-drag.x, dy = event.clientY-drag.y;
  drag.travel += Math.hypot(dx,dy);
  camera.yaw += dx*.005;
  camera.pitch = Math.max(-.55,Math.min(.55,camera.pitch+dy*.004));
  drag.x = event.clientX; drag.y=event.clientY;
});
view.addEventListener("pointerup",event=>{
  if (drag?.travel<6) {
    const box = view.getBoundingClientRect();
    const target = [...stationTargets].reverse().find(p=>Math.abs(p.x+box.left-event.clientX)<p.size/2 && Math.abs(p.y+box.top-event.clientY)<p.size/2);
    if (target) interact(target.id);
  }
  drag = null;
});
view.addEventListener("pointercancel",()=>{ drag=null; });
for (const [id,key] of [["left","KeyJ"],["forward","KeyW"],["back","KeyS"],["right","KeyL"]]) {
  const button = $(id);
  button.addEventListener("pointerdown",event=>{button.setPointerCapture(event.pointerId);held.add(key);});
  for (const name of ["pointerup","pointercancel","lostpointercapture"]) button.addEventListener(name,()=>held.delete(key));
  button.addEventListener("click",event=>{
    if (event.detail!==0) return;
    if (id==="left" || id==="right") camera.yaw += id==="left"?-.18:.18;
    else {
      const step = id==="forward" ? .75 : -.75;
      camera.x = Math.max(-13,Math.min(13,camera.x+Math.sin(camera.yaw)*step));
      camera.z = Math.max(-2,Math.min(33,camera.z+Math.cos(camera.yaw)*step));
    }
  });
}

resize();
paintTitle();
document.fonts.load("700 16px Observatorio").catch(()=>{}).then(()=>{
  paintTitle();
  prepareLandscape();
});
requestAnimationFrame(tick);
