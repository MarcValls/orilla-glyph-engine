"use strict";

const places = [
  {
    id:"faro", name:"Faro de cal", x:-8.5, z:9, mark:"◇", color:"#ead391",
    type:"LUZ · 03:17 / 03:19", title:"La lámpara en la ventana",
    scene:"Vera dejó una taza contra el cristal para tapar una rendija. Desde el embarcadero, cada vez que la apartaba parecía que la lámpara del faro volvía a encenderse. En la pared hay dos anotaciones hechas con la misma tiza.",
    excerpt:"03:17 · «Lo vi parpadear». 03:19 · «Lo vi otra vez». La segunda línea está escrita al revés. Se lee bien desde el espejo que daba al lago.",
    question:"Puedes comparar la emisión directa con el reflejo. Una copia convincente puede parecer otro aviso.",
  },
  {
    id:"radio", name:"Caseta de radio", x:8, z:8, mark:"≋", color:"#a5c9e6",
    type:"RADIO · 03:17", title:"La voz que quedó a medias",
    scene:"Hay una arañadura donde Ivo apoyaba el pulgar al grabar. La cinta conserva la instrucción y tres separaciones. Al fondo se oye una segunda voz, demasiado baja para identificarla.",
    excerpt:"«Compuerta tres. Cerrar…» [dos, una y dos unidades de silencio]. Después, apenas audible: «…cuando suban». El borrador mecanografiado termina tras la palabra CERRAR.",
    question:"La radio permite recuperar la secuencia completa. La identidad de la segunda voz queda abierta.",
  },
  {
    id:"refugio", name:"Refugio de Vera", x:-10, z:22, mark:"⌂", color:"#f2ac91",
    type:"TESTIMONIO · 03:26", title:"Todavía faltaba una persona",
    scene:"Cuando llamas, Vera retira un cerrojo. Hay dos platos en la mesa y una llave que sujeta el mantel. Ella rodea la llave con los dedos mientras habla.",
    excerpt:"«A las 03:17 todavía faltaba mi hermano. Cuando llegó lo primero que hizo fue preguntar quién nos había dejado abierta la escalera. Diles eso si hace falta. Su nombre se queda aquí».",
    question:"Vera permite comunicar la espera sin identificar a su hermano. Conserva la llave y se reserva la decisión del cierre.",
  },
  {
    id:"taller", name:"Taller del relé", x:10, z:22, mark:"╬", color:"#aee0c3",
    type:"RELÉ · 04:01", title:"Lo que el reloj igualó",
    scene:"Ivo había preparado tres canales para sustituir la radio mientras dormía. En un sobre hay una ficha de mantenimiento: «Programa de noche: hacer regulares todos los intervalos». El receptor se puede probar con una copia aislada.",
    excerpt:"«Si lees esto, la cinta sigue siendo la referencia. El relé solo sabe repetir lo que consigue medir».",
    question:"Cada ajuste transmite algo distinto. Prueba los canales y compara la lectura con la señal de origen.",
  },
  {
    id:"archivo", name:"Archivo de guardia", x:0, z:13, mark:"▤", color:"#dedbb2",
    type:"ACTA · 04:10", title:"Una orden que nadie firmó",
    scene:"Las páginas todavía están húmedas. La tinta de la última firma no ha tocado el papel. El sello que el sistema imprimía al recibir cualquier aviso figura en la columna de autorizaciones.",
    excerpt:"03:17 · Aviso recibido. 03:19 · Recepción duplicada. Autorización del custodio · casilla vacía. Nota al margen: «El timbre del acuse se parece demasiado al de confirmación».",
    question:"La hoja acredita dos recepciones. La segunda pudo ser un reflejo. Las dos dejan abierta la misma pregunta: quién podía decidir.",
  },
  {
    id:"mesa", name:"Mesa del alba", x:0, z:30, mark:"✳", color:"#f7cf8e",
    type:"RELEVO · AL AMANECER", title:"El observatorio cierra",
    scene:"La luz de la escalera se apaga de abajo arriba. Al otro lado del lago aparecen dos siluetas. En la mesa quedan tres bandejas y el teléfono del custodio. Puedes decidir qué recibe mañana el nuevo turno.",
  },
];

const signal = { message:"COMPUERTA 3 · CERRAR CUANDO SUBAN", interval:[2,1,2], parent:"OBS-0 / cinta de las 03:17" };
const tests = { message:"Advertencia completa", interval:"Intervalos 2–1–2", parent:"Referencia a la cinta de origen" };
const adapters = [
  ["Regularizar", "Envía el texto y su referencia con un reloj constante.", s=>({...s,interval:s.interval.map(()=>1)})],
  ["Copiar el borrador", "Usa la ficha mecanografiada como texto y la cinta como reloj.", s=>({...s,message:s.message.split(" CUANDO")[0]})],
  ["Separar los tres canales", "Codifica por separado las palabras, los intervalos y la referencia.", s=>{
    const packet = [s.message,s.interval.join("/"),s.parent];
    return {message:packet[0],interval:packet[1].split("/").map(Number),parent:packet[2]};
  }],
];

const endings = {
  custody:{
    title:"La llave sigue caliente",
    text:"El siguiente turno recibe la advertencia y sabe que hubo una espera. Vera oye su teléfono vibrar, deja el plato de su hermano en el escurridor y se guarda la llave en el bolsillo. El relevo le devuelve la decisión.",
  },
  relay:{
    title:"La primera luz del otro lado",
    text:"Al otro lado alguien recibe el aviso completo y detiene el automatismo de guardia. Cuando le preguntan por qué esperaban, encuentra la frase recuperada de la cinta. La identidad de aquella segunda voz queda abierta.",
  },
  archive:{
    title:"El sobre bajo la taza",
    text:"El nuevo turno recoge un sobre con las piezas que encontraste y las que faltaban. Ivo lo abre junto a la radio. Antes de emitir una versión, vuelve a escuchar el tramo que nadie había querido dejar en blanco.",
  },
};
