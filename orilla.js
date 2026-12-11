/* Narrative layer for the two Atlas environments. Text is laid out by the
   original grid, just like field notes, doors, the map and the end screen. */
const Orilla = (() => {
  const sources = {
    huella: {
      date:'ARCHIVO / 03:11', title:'El hueco de la llave',
      text:'Vera calcaba las llaves antes de prestarlas. En la hoja del lunes hay una silueta y una mancha de pan con aceite. Abajo, con letra de niño: «La he dejado donde se oyen las cucharas». En el margen alguien añadió después: COMPUERTA ABIERTA POR DESCUIDO.',
      voice:'La hoja cruje al doblarla. Dentro del pliegue hay otra palabra escrita antes de que secara la grasa: ESPERA.',
    },
    contraste:{
      date:'CÁMARA DE ECOS / 03:17',title:'El sitio del aliento',
      text:'La máquina conserva dos cintas. En la limpia, Ivo dice «cerrad la tres». En la otra, después de «tres», toma aire durante tanto tiempo que parece haberse marchado. Entonces, muy cerca del micrófono, se oye «cuando suban».',
      voice:'Las bobinas terminan al mismo tiempo. Quien preparó la copia quitó una condición para que el aviso cupiera en una vuelta. Queda el ruido pequeño de sus tijeras.',
    },
    posibilidad:{
      date:'TALLER / SIN FECHA',title:'El bolsillo cosido',
      text:'En el telar cuelga un abrigo con un bolsillo mal cosido. Dentro hay una ficha de latón. Alguien grabó un círculo y tres rayas, el dibujo que Vera usaba para explicar la escalera de servicio a quienes llegaban de noche.',
      voice:'Al darle la vuelta se ve el daño: el último peldaño está tachado. Bajo las tres rayas alguien abrió a punzón una cuarta, torcida, que sale hacia el mar.',
    },
    testigo:{
      date:'GABINETE / MÁS TARDE',title:'La sopa de Vera',
      text:'Vera sirve dos cuencos. Cuando le preguntas a quién esperaba, cuenta que aprendió a oír los zapatos desde la cocina. «Los de mi hermano arrastraban un poco al subir. Aquella vez subieron otros detrás. No anoté cuántos».',
      voice:'«Puedes decir que esperamos. La gente que cruzó aquella puerta tiene derecho a contar el resto si quiere». Deja el segundo cuenco en el alféizar y vuelve al fuego.',
    },
    calco:{
      date:'CARTOTECA / MAREA BAJA',title:'La escalera del dorso',
      text:'En la carta oficial el agua llega lisa hasta la pared de la casa. Hay agujeros de chincheta en mitad del lago. Si levantas el papel, en la madera alguien ha dibujado un tramo de escalera con una horquilla.',
      voice:'Alguien cambió la carta la mañana siguiente sin tapar las marcas en la mesa. El paso existió antes de figurar en ningún plano.',
    },
    'mar-huella':{
      date:'ARCHIPIÉLAGO / EL UMBRAL',title:'Dos suelas y una raya',
      text:'La sal ha dejado una huella grande y una raya estrecha en el primer apoyo. Alguien bajó un bulto hasta aquí y volvió descalzo. Cuando caminas, la luz te permite distinguir tus propias pisadas de esas marcas antiguas.',
      voice:'Del cordón de amarre cuelga un trozo de paño. Conserva un hilo del mismo amarillo que los del taller.',
    },
    'mar-contraste':{
      date:'ARCHIPIÉLAGO / ARCHIVO',title:'La distancia de un salto',
      text:'Una bota pequeña cuelga de un poste. Debajo hay dos círculos de tiza: donde Ivo creyó que llegaría la barca y donde al fin tocó madera. El agua abrió entre ambos el ancho de un cuerpo.',
      voice:'Prueba tu propio salto. Verás por separado el anillo previsto y el punto de aterrizaje. Ivo tuvo que corregir la cuenta cuando ya había gente en el agua.',
    },
    'mar-posibilidad':{
      date:'ARCHIPIÉLAGO / TALLER',title:'Las cucharas del viento',
      text:'Las cucharas que se oyen desde el agua no vienen de una cocina. Hay cuatro colgadas de un cabo. Cuando baja la niebla, sus golpes marcan la entrada a la escalera. Dentro de la cuarta está la llave.',
      voice:'El cabo une las islas como una costura. Al seguirlo con la mirada se ve por qué mantuvieron abierta la tres hasta que volvió a sonar la última cuchara.',
    },
    alineacion:{
      date:'PERSPECTIVAS / TU POSICIÓN',title:'Desde la altura de un niño',
      text:'Al hacer coincidir las tres láminas, la estrella queda a la altura de una mano pequeña. Desde el centro se ve la salida que tapaba la barandilla. Quien trazó la cuarta raya conocía otro camino.',
      voice:'Das un paso a un lado y la figura vuelve a romperse. Apuntas dónde hay que ponerse para que el turno de mañana pueda comprobarlo.',
    },
  };
  const links=[
    ['huella','mar-posibilidad','La nota del niño era una dirección literal. La llave quedó colgada en la cuarta cuchara, al alcance de quien llegara desde el agua.'],
    ['contraste','mar-contraste','La pausa de Ivo duró lo que tardó la barca en corregir su deriva. La frase cortada y los círculos de tiza sitúan esa espera en el mismo cruce.'],
    ['calco','posibilidad','El trazo torcido del abrigo coincide con el dibujo bajo el mapa. Puedes indicar el desvío sin nombrar a quien lo utilizó.'],
    ['testigo','mar-huella','La raya junto al amarre podría ser del bulto que acompañaba a los rezagados. Las pisadas por sí solas no te dicen de quién eran.'],
  ];
  const has=(s,id)=>s.stationEntries.some(entry=>entry.id===id);
  function connections(s,id) {
    return links.filter(([a,b])=>(id===a||id===b)&&has(s,a)&&has(s,b)).map(link=>link[2]);
  }
  const ends = {
    archive:['Dejar el expediente abierto','El peso del papel','Ivo recibe dos bobinas y un plano que admite su propia laguna. En el parte nuevo tacha «descuido». Deja sitio debajo para quien quiera corregirlo.'],
    signal:['Enviar la advertencia al faro','La cuarta cuchara','Al otro lado del agua, una mujer escucha la orden entera. Espera. Del cabo llega el golpe de la cuarta cuchara. Solo entonces recoge la pasarela. La frase recuperada acaba de servirle a alguien.'],
    custody:['Devolver la decisión a Vera','Otra ración','Vera escucha el mensaje y deja la llave en la mesa. Sale a contar por sí misma. Cuando regresa, aparta el parte del turno y añade un puñado de arroz a la olla.'],
  };
  function allowed(s,id) {
    if(!s.aligned || s.sealCount!==3) return false;
    return id==='archive' || (id==='signal' && s.outdoorComplete) || (id==='custody' && s.sideNotes.testigo);
  }
  return {sources,connections,ends,allowed};
})();
