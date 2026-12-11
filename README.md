# La orilla de caracteres

**[Jugar en el navegador](https://marcvalls.github.io/orilla-glyph-engine/)** · [Cómo funciona](#cómo-funciona) · [English](#english)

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

La escena procede de *El observatorio*, de **Atlas del eco**. La animación de esta página son 38 fotogramas del renderizador Canvas 2D, con cámara fija y el reloj del viento en marcha.

### Ejecutar en local

Descarga el repositorio y abre una terminal en su carpeta. Con Python 3 instalado, ejecuta:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

En Windows también puedes usar `py -m http.server 8000 --bind 127.0.0.1`. Abre [localhost:8000](http://127.0.0.1:8000/). La demo incluye las texturas y se sirve como archivos estáticos. Puedes ver qué renderizador está activo en **?**.

### English

**[Play La Orilla](https://marcvalls.github.io/orilla-glyph-engine/)**. Walk to the brass astrolabe with **WASD** and drag to look around. Stop in the grass and toggle **Viento** to see how a gust travels through individual glyphs. Try your browser’s zoom in and out with **Ctrl +** and **Ctrl −** (**⌘** on Mac). Reset with **Ctrl 0**. The **Aa** button changes the renderer’s cell size independently.

This standalone JavaScript experiment draws a walkable 3D shore using WebGL or a Canvas 2D software renderer. Its four local textures and system fonts are enough to run the scene. The animation above comes from the same software renderer as the playable demo.
