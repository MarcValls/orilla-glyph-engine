# La orilla de caracteres

**[Jugar en el navegador](https://marcvalls.github.io/orilla-glyph-engine/)** · [Cómo funciona](#cómo-funciona) · [English](#english)

### Qué representa La orilla

Vera espera junto al agua con una llave en la mano. Recuerda una orden de cierre y a su hermano al otro lado de una compuerta. Más adelante, Ivo conserva el ritmo de la grabación. Cada uno puede contar lo que vivió desde su puesto. Puedes buscarlos en distinto orden y volver al cuaderno para contrastar sus versiones.

El observatorio propone la misma pregunta con una imagen. Desde el comienzo del camino, la luna parece prendida de un aro de latón. Da unos pasos hacia un lado y verás separarse ambos contornos. El dibujo cambia porque tú has cambiado de sitio. La orden también cambia de sentido cuando descubres quién la oyó, dónde estaba y qué parte llegó a escuchar.

### Tres momentos del paseo

![La luna asoma detrás del aro izquierdo del astrolabio. Los árboles y la hierba enmarcan el sendero.](media/orilla-luna.jpg)

*La orilla.* El cielo, la luna y el astrolabio ocupan profundidades distintas. Fíjate en el borde del disco lunar al desplazarte.

![Vera sostiene la llave junto al camino. Su capa está impresa con letras ocres.](media/orilla-vera.jpg)

*Vera.* De cerca se reconocen la llave y las letras que forman los pliegues de la capa. Acércate y pulsa **E** para escuchar su recuerdo.

![Un corzo entre la hierba, varias garzas en vuelo e Ivo con su grabadora al borde del camino.](media/orilla-fauna.jpg)

*La pradera.* Puedes rodear al corzo y caminar por debajo de las garzas. Las tres imágenes son capturas del juego en el navegador con el renderizador Canvas 2D.

Sigue el sendero de la orilla hasta la terraza del astrolabio. Antes de llegar, detente entre las briznas, apaga **Viento** y vuelve a encenderlo sin mover la cámara. Verás pasar la ráfaga de un grupo de caracteres al siguiente.

[![La hierba se balancea ante el astrolabio con la cámara quieta. Abrir la demo jugable.](media/orilla-viento.gif)](https://marcvalls.github.io/orilla-glyph-engine/)

### Prueba el zoom del navegador

Acércate a la hierba y pulsa **Ctrl y +** dos veces. Fíjate en cómo una brizna se dibuja con barras, letras y espacios. Pulsa **Ctrl y −** para alejarte y ver la misma ráfaga cruzar la pradera. **Ctrl y 0** devuelve el navegador al 100 %. En Mac usa **⌘**. En móvil puedes ampliar con dos dedos.

| Acción | Control |
|---|---|
| Caminar y dar pasos laterales | W, A, S, D |
| Girar la mirada | Arrastrar con el ratón o con un dedo |
| Caminar y girar solo con teclado | Flechas |
| Caminar en pantalla táctil | Mantener pulsadas las flechas de la esquina |
| Cambiar el tamaño de los caracteres dentro del motor | Botón **Aa** |
| Hablar con alguien cercano y volver a leer sus pistas | **E** o **Hablar**, después **Cuaderno** |
| Volver al punto de partida | **?** y **Volver al sendero inicial** |

El zoom del navegador amplía también la interfaz. **Aa** cambia la cuadrícula que dibuja el paisaje y mantiene los controles a su tamaño.

### Cómo funciona

El terreno, los peldaños y los aros tienen coordenadas tridimensionales. Cada brizna está anclada al suelo. Su posición desplaza la fase del viento y la punta se dobla más que la base. Así la ráfaga tarda en atravesar la pradera y el movimiento conserva la perspectiva al caminar.

| Archivo | Qué puedes estudiar |
|---|---|
| [terreno.js](campo/terreno.js) | Altura del suelo, límites del paseo, malla del astrolabio y geometría de la hierba. |
| [grabado.js](campo/grabado.js) | Ruta WebGL. Proyecta la escena y elige glifos según luminosidad y dirección de los bordes. Los aros conservan trazos finos. |
| [software.js](campo/software.js) | Ruta Canvas 2D. Proyecta la geometría por software y compone la imagen con un atlas de caracteres. |
| [paseo.js](campo/paseo.js) | Cámara, desplazamiento, viento, densidad y controles. |

Los cinco testigos, los corzos y las garzas se imprimen antes de ejecutar el juego. Cada figura tiene dos tintas sobre transparencia. Una sostiene el contorno y la otra dibuja letras que siguen los pliegues, el pelo o las plumas. Sus letras siguen siendo las mismas aunque cambies la densidad del paisaje con **Aa**. Las personas y los corzos tienen una pequeña zona de colisión a sus pies. Las alas, los huecos del dibujo y el cielo quedan libres.

La luna recupera 1.067 caracteres de la capa lunar del atlas original. Se proyecta a distancia finita sobre el cielo. El terreno, las ramas y los aros pueden ocultarla. El cristal entre los aros y la luna del fondo son dos dibujos independientes.

Las posiciones y las colisiones están en [laminas.js](campo/laminas.js). El [generador de láminas](herramientas/figuras/componer.py) permite rehacer el atlas a partir de las ilustraciones con Python, Pillow, NumPy y DejaVu Sans Mono. La [mesa óptica](estacion.html) y el [atlas original](atlas.html) permiten examinar de dónde viene el paisaje.

La escena procede de *El observatorio*, de **Atlas del eco**. La animación de esta página son 38 fotogramas del renderizador Canvas 2D, con cámara fija y el reloj del viento en marcha.

### Ejecutar en local

Descarga el repositorio y abre una terminal en su carpeta. Con Python 3 instalado, ejecuta:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

En Windows también puedes usar `py -m http.server 8000 --bind 127.0.0.1`. Abre [localhost:8000](http://127.0.0.1:8000/). La demo incluye las texturas y se sirve como archivos estáticos. Puedes ver qué renderizador está activo en **?**.

### English

**[Play La Orilla](https://marcvalls.github.io/orilla-glyph-engine/)**. Walk to the brass astrolabe with **WASD** and drag to look around. Stop in the grass and toggle **Viento** to see how a gust travels through individual glyphs. Try your browser’s zoom in and out with **Ctrl +** and **Ctrl −** (**⌘** on Mac). Reset with **Ctrl 0**. The **Aa** button changes the renderer’s cell size independently.

This standalone JavaScript experiment draws a walkable 3D shore using WebGL or a Canvas 2D software renderer. Its scenery, lettering and character plates are served as local assets. The animation above comes from the Canvas 2D renderer of the playable demo.

