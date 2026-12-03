# Don't Forget UPN

Juego de terror en primera persona que corre en el navegador. Recorres un pasillo de la universidad **de noche** y, en cada vuelta,
debes decidir si todo está normal o si algo cambió. Está inspirado en la mecánica de *The Exit 8*.

> Proyecto académico de la **Universidad Privada del Norte (UPN)**. La ambientación en la universidad se realizó con la aprobación del docente.

- **Tecnología:** JavaScript (módulos ES nativos) + [three.js](https://threejs.org/) r160. Sin compilador y sin `npm install`.
- **Plataforma:** navegador de escritorio (Chrome o Edge recomendados), con mouse y teclado.
- **Punto de entrada:** `index.html`

## Historia

Es el último día del ciclo. Tu amigo de grupo desapareció hace unas semanas y supones que se retiró. De pronto te llega un mensaje suyo: te pide que
vengas a la universidad esa noche, porque consiguió a alguien que hará el proyecto del curso y así no tendrán que repetirlo. Decides ir. ¿Qué puede salir mal?

---

## 1. Cómo ejecutarlo

### Opción A: versión publicada

> **URL:** `https://for2007.github.io/DON-T-FORGET-UPN/` 

Abrir la URL y pulsar **JUGAR**.

### Opción B: servidor HTTP local

El juego **no se puede abrir con doble clic** sobre `index.html` (protocolo `file://`): los navegadores bloquean los módulos ES y la carga de modelos 3D
y audios desde archivos locales. Hay que servir la carpeta por HTTP. Cualquiera de estas formas sirve:

**Con Visual Studio Code (la usada durante el desarrollo):** instalar la extensión *Live Server*, clic derecho sobre `index.html` → **Open with Live Server**. 
El repositorio incluye `.vscode/settings.json`, que fija el puerto **5501**, así que la dirección es <http://127.0.0.1:5501/index.html>. 
Si ese puerto estuviera ocupado, usar la dirección que muestre el navegador.

**Con Python 3:**

```bash
cd DON-T-FORGET-UPN
python -m http.server 8000
```

Luego abrir <http://localhost:8000/index.html>. El número de puerto (8000) es solo un ejemplo: puede usarse cualquiera libre, por ejemplo `python -m http.server 5501`.

**Con Node.js:**

```bash
cd DON-T-FORGET-UPN
npx serve .
```

### Requisitos

| Requisito | Detalle |
|---|---|
| Navegador | Chrome, Edge o Firefox recientes, con WebGL activado |
| Internet | **Sí**: three.js se descarga desde el CDN jsDelivr (ver `index.html`, bloque `importmap`) |
| Mouse y teclado | Se usa la captura del puntero (*pointer lock*) |
| Audio | Los navegadores solo dejan sonar tras el primer clic: el audio se activa al pulsar **JUGAR** |

### Si algo no funciona

| Síntoma | Causa probable y solución |
|---|---|
| Pantalla negra o no pasa nada | Se abrió con doble clic. Usar la Opción B. |
| El juego abre pero no aparece la estudiante ni las figuras | Faltan archivos en `models/`. Abrir la consola (F12): el juego indica cuáles no pudo cargar. |
| No se oye nada | Los sonidos están en `audio/`; revisar el volumen en **Opciones → Sonido** y el volumen del equipo. |
| La estudiante "no aparece" | Empieza lejos, al fondo del pasillo, y camina hacia ti: se ve pequeña al inicio. |
| El mouse no gira la cámara | Hacer clic en la pantalla (la captura del mouse necesita un clic). **Esc** pausa. |
| Cambios de código que no se reflejan | Recargar forzando caché: **Ctrl + F5**. |
| Error al cargar three.js | Sin conexión a internet (CDN). |

---

## 2. Cómo se juega

### Menú principal

| Botón | Qué hace |
|---|---|
| **JUGAR** | Muestra la introducción (4 textos) y empieza la partida |
| **OPCIONES** | Pestañas *Sonido* (volumen general), *Controles* y *Pantalla* (pantalla completa) |
| **CRÉDITOS** | Integrantes del equipo |
| **SALIR** | Mensaje de despedida (el navegador no permite cerrar la pestaña desde la página) |

En el menú se elige también la **iluminación: DÍA o NOCHE** (el modo noche añade niebla y un foco que titila). Se puede cambiar con las teclas **1** (día) y **2** (noche), incluso durante la partida. La elección se guarda en el navegador. Desde las pantallas de pausa y de final, **VOLVER AL MENÚ** recarga la página.

### Controles

| Acción | Tecla |
|---|---|
| Caminar | **W A S D** o flechas |
| Mirar | Mouse |
| Pausar / soltar el mouse | **Esc** |
| Avanzar la introducción | Clic, **Espacio** o **Enter** |
| Cambiar iluminación | **1** (día) · **2** (noche) |

### Reglas

1. Empiezas en un extremo del pasillo, mirando hacia el fondo. Una estudiante camina por él en todas las rondas.
2. **Si todo está normal**, camina hasta el fondo (la terraza con la salida).
3. **Si notas algo distinto**, regresa al inicio. (Hay que alejarse al menos 5 m del inicio antes de poder regresar.)
4. Cada acierto suma 1 al contador *Ronda n de 8*. **Un error lo vuelve a 0.**
5. Con **8 aciertos seguidos** empieza la **ronda final** (sin anomalías).

Cerca de la mitad de las rondas traen una anomalía; nunca hay más de 3 rondas normales seguidas, y una anomalía no se repite hasta pasadas 3 anomalías distintas. 
Entre una ronda y otra la pantalla se funde a negro, y suena un aviso de acierto o de error.

### La ronda final *(spoiler)*

El jugador vuelve al inicio, la estudiante ya no está y el cartel del baño de mujeres dice "MIRA ATRAS TUYO". Una figura (el fantasma) se coloca 2,6 m detrás del jugador y lo sigue mientras este mira hacia adelante. Hay dos finales, según una sola decisión:

| Si el jugador… | Final |
|---|---|
| se da la vuelta y **mira la figura de frente** unos 1,3 s | **«Miraste atrás»**: la figura desaparece y el texto sugiere que no hay salida. |
| llega a la salida **sin haber mirado atrás** | **«Vigila tu espalda, siempre»**: la cámara gira sola, aparece la figura a un metro, hay un susto y el texto termina con el protagonista despertando en su cama. |

Cada final se presenta primero como una escena de texto sobre fondo negro (un párrafo por clic) y luego como una tarjeta final con las opciones *Jugar de nuevo* y *Volver al menú*.

---

## 3. Modo de pruebas (para la demostración)

Abrir con `?debug` al final de la URL: `http://127.0.0.1:5501/index.html?debug`

| Tecla | Efecto |
|---|---|
| **N** | Cicla entre *azar* → *ronda normal* → cada una de las 21 anomalías (muestra cuál está activa abajo a la izquierda) |
| **F** | Salta directo a la ronda final |

Con `?debug` se omite la introducción. Para probar todo el recorrido sin jugar 8 rondas, poner temporalmente `META: 2` en `jss/gameManager.js`.

---

## 4. Estructura del repositorio

```
DON-T-FORGET-UPN/
├── index.html              ← ENTRADA DEL JUEGO: menú, pantallas y bloque importmap (three.js)
├── main.js                 ← arranque, bucle de juego, introducción y conexión con el audio
├── menu-ui.js              ← lógica del menú (vistas, opciones, créditos, día/noche, pantalla completa)
├── styles.css              ← HUD, pantallas de pausa y final, introducción
├── menu.css                ← estilos del menú principal
├── .vscode/
│   └── settings.json       ← fija el puerto 5501 de Live Server
├── jss/
│   ├── scene.js            ← arma el mundo y el "contexto" compartido por los módulos
│   ├── renderer.js         ← renderer de three.js y ajuste a la ventana
│   ├── player.js           ← movimiento en primera persona y colisiones
│   ├── gameManager.js      ← estados, reglas, rondas y finales
│   ├── anomalias.js        ← las 21 anomalías (cada una: activar / desactivar)
│   ├── audio.js            ← sonido: efectos, bucles con fundidos, pausa y volumen
│   ├── ui.js               ← HUD, pantallas, introducción y fundidos (único módulo del juego que toca el DOM)
│   ├── gente.js            ← la estudiante, el maniquí y el fantasma
│   ├── recursos.js         ← carga y escalado de modelos GLB
│   ├── sombras.js          ← sombras suaves bajo la banca y el tacho
│   ├── pasillo.js          ← escenario: paredes, piso, ventanas, lámparas
│   ├── detalles.js         ← puertas, carteles, bancas, tacho, baños
│   ├── nicho_baños.js      ← nicho de los baños
│   ├── extremos.js         ← terrazas del fondo y del inicio, ascensor, máquinas
│   └── iluminacion.js      ← luces y modos día/noche
├── assets/                 ← imágenes
│   ├── *.jpg, *.jpeg       ← texturas del escenario (carteles, puertas, máquinas, piso…)
│   ├── *_anomalia.png      ← versiones alteradas de carteles y máquinas
│   └── logo-menu.png, pasillo-real-dia.jpg   ← logo y fondo del menú
├── audio/                  ← 9 sonidos (.mp3)
│   ├── ambiente.mp3        ← zumbido del pasillo (bucle)
│   ├── pasos.mp3           ← pasos (bucle, solo al caminar)
│   ├── parpadeo.mp3        ← foco que titila (modo noche)
│   ├── acierto.mp3, error.mp3   ← resultado de cada ronda
│   ├── notificacion.mp3    ← el celular de la introducción
│   ├── susto.mp3           ← aparición de la figura
│   └── final_bueno.mp3, final_malo.mp3   ← música de las escenas finales
└── models/                 ← modelos 3D (.glb)
    ├── estudiante.glb      ← la estudiante animada
    ├── maniqui.glb         ← la figura de la anomalía "figura misteriosa"
    ├── fantasma.glb        ← la figura de la ronda final
    └── ojos.glb            ← cargado por recursos.js; ninguna anomalía de la lista lo usa actualmente
```

El proyecto pesa unos 28 MB (11 MB de modelos, 8 MB de audio y 9 MB de imágenes) y tiene unas 3.000 líneas de código propio.

---

## 5. Las 21 anomalías

| Tipo | Anomalía |
|---|---|
| Fáciles (9) | Desaparece una banca · Aparece una puerta adicional · El pasillo está lleno de puertas · Dos carteles cambian de posición · Sombra humana en el suelo · Una puerta aparece entreabierta · Una puerta desaparece al acercarte · La señal de salida apunta al lado contrario · Un cartel aparece reflejado |
| Intermedias (3) | Una sección de la pared respira · Un cartel se mueve sin viento · Una sombra se mueve hacia la luz |
| Con modelos 3D (4) | La persona que transita es más pequeña · …no tiene rostro · …aparece repetida varias veces · Una figura misteriosa al fondo |
| Con imágenes alteradas (4) | Las máquinas expendedoras muestran productos extraños · El cartel de salida muestra un ojo · El cartel de capacidad del ascensor cambia · El cartel del baño dice "MIRA ATRAS TUYO" |
| Sutiles (1) | El tacho de basura está movido de lugar |

---

## 6. Decisiones técnicas

**Sin compilador ni dependencias que instalar.** El juego usa módulos ES nativos y un `importmap` para cargar three.js. Cualquier servidor estático lo ejecuta. A cambio, requiere servidor HTTP e internet para el CDN.

**Arquitectura modular con responsabilidades separadas.** `main.js` solo orquesta el bucle; `gameManager.js` contiene las reglas y la máquina de estados (`menu`, `jugando`, `transicion`, `pausa`, `fin`); `ui.js` es el único módulo del juego que toca el DOM; `player.js` se ocupa solo del movimiento; `audio.js` encapsula todo el sonido. Los módulos comparten un objeto `ctx` (escena, cámara, pasillo, gente…) en lugar de variables globales.

**El menú es independiente del motor.** `menu-ui.js` es un script clásico que solo maneja la interfaz del menú y se comunica con el juego mediante `window.juego`. Las preferencias (volumen, modo día/noche) se guardan en `localStorage`.

**Cada anomalía es un módulo con la misma interfaz.** Un objeto `{ id, nombre, activar(ctx) }` donde `activar` devuelve `{ desactivar(), actualizar?() }`. Reglas de diseño:
- `desactivar()` debe dejar el pasillo **exactamente** como estaba. Se verificó con scripts automatizados que comparan la escena antes y después de cada anomalía, en modo día y en modo noche.
- Si una anomalía no puede aplicarse (falta un modelo o una imagen), devuelve `null` y la ronda queda normal: el juego **degrada sin romperse**.
- Para añadir una anomalía basta crear el objeto y agregarlo a la lista `ANOMALIAS`.

**Los objetos del escenario se encuentran por etiqueta.** Los objetos llevan `userData.tipo` (`banco`, `cartel`, `puerta`, `tacho`…), así las anomalías no dependen de la posición ni del orden de creación. Las anomalías con imágenes localizan los materiales por el nombre del archivo de su textura, sin modificar el código del escenario.

**Selección de anomalías controlada.** No se elige puramente al azar: probabilidad del 45 %, máximo 3 rondas normales seguidas y sin repetir las últimas 3 anomalías, para que la partida se sienta justa. Se ajusta en `CONFIG` (`jss/gameManager.js`).

**Los cambios entre rondas ocurren con la pantalla en negro.** El jugador solo ve el pasillo ya preparado; no hay "saltos" visibles al cambiar de anomalía.

**Modelos GLB.**
- Se clonan con `SkeletonUtils` para tener varias copias animadas (la anomalía de la persona repetida).
- Se **normalizan por código** (altura en metros, pies en y = 0) porque cada GLB viene en una escala distinta.
- La estudiante se convirtió de *specular-glossiness* a *metal-roughness* con `gltf-transform`, porque three.js r160 ya no soporta esa extensión.

**Audio declarativo.** Todos los sonidos se describen en un único objeto `SONIDOS` (archivo, volumen, si va en bucle). Los bucles entran y salen con fundidos, los pasos solo suenan al caminar y todo se pausa junto con el juego. Si un archivo falta, ese sonido simplemente no suena, sin error.

**Sombras falsas en vez de *shadow maps*.** Hay 10 luces puntuales; proyectar sombras reales de todas sería muy costoso. Se usan óvalos suaves bajo la banca y el tacho, que además permiten la anomalía de "sombra hacia la luz".

**Colisiones simples.** Zonas caminables rectangulares más cajas `Box3` para los objetos sólidos; si un objeto desaparece, su caja se desactiva también.

**Finales basados en la mirada.** Se mide el ángulo de la cámara respecto al eje del pasillo y el tiempo sostenido, no un botón: la mecánica enseña al jugador (el cartel "MIRA ATRAS TUYO") y luego lo pone a prueba.

---

## 7. Ajustes rápidos

| Qué cambiar | Dónde |
|---|---|
| Rondas para llegar al final, probabilidad de anomalía | `CONFIG` en `jss/gameManager.js` |
| Textos de los dos finales | `FINALES` en `jss/gameManager.js` |
| Distancia, ángulo y tiempo de mirada de la ronda final | `FINAL` en `jss/gameManager.js` |
| Archivo y volumen de cada sonido | `SONIDOS` en `jss/audio.js` |
| Tamaño del fantasma | `crearFantasma()` en `jss/gente.js` |
| Textos de la introducción | `INTRO` en `main.js` |

---

## 8. Limitaciones conocidas

- Requiere internet para cargar three.js desde el CDN.
- El cartel de capacidad del ascensor está en el extremo del inicio, a espaldas del jugador al empezar: es la anomalía más difícil de notar.
- El tacho de basura no tiene colisión (se puede atravesar).
- Verificado de forma automatizada en Chromium sin pantalla (modos día y noche) y probado manualmente por el equipo; no se midió el rendimiento en distintas tarjetas gráficas.
- El archivo `jss/nicho_baños.js` tiene una "ñ" en el nombre; funciona, pero puede dar problemas al comprimir o copiar entre sistemas operativos.

---

## 9. Créditos

**Integrantes:**

- Natsumi Alexandra Núñez García
- Fabricio Nicolas Oblitas Rengifo
- Jose Smyth Picon Miñano
- Gustavo Gabriel Quiroz Saguma
- Lizjheycka Sharick Yanniisz Torrealva La Rosa

**Curso / docente:** *[completar]*

**Librerías:** [three.js](https://threejs.org/) (licencia MIT).

**Modelos 3D** *(completar autor, fuente y licencia de cada uno; muchas licencias, como CC-BY, exigen atribución)*:

| Archivo | Autor / fuente | Licencia |
|---|---|---|
| `models/estudiante.glb` | *Sketchfab:* | *https://skfb.ly/oztDQ* |
| `models/fantasma.glb` | *Sketchfab:* | *https://skfb.ly/pDXso* |
| `models/maniqui.glb` | *Sketchfab:* | *https://skfb.ly/6sWAJ* |
| `models/ojos.glb` | *Sketchfab:* | *https://skfb.ly/6RRNq* |

**Audio** (`audio/`): *Autor: Google Gemini ( acierto.mp3, error.mp3, final_bueno.mp3)
Autor:David Szymanski ( IRON LUNG OST - Track 1 - "Ghostlight" - final_malo.mp3 -https://youtu.be/54PIzpfTfL8?si=GDvcyQU8Yuk-ISLN )
Autor: Youtube (ambiente.mp3 - https://youtu.be/pK4p5oHo79Q?si=Ou1oevtNgpobngdw , notificacion.mp3 - https://youtu.be/p2rBHjShJjw?si=NCB0_oqPs8dyOIgC ,
parpadeo.mp3 - https://youtu.be/ZU2LeZ1HR4M?si=6k9rElTBSrMnMsIs , pasos.mp3 - https://youtu.be/RequDzMRLXM?si=ndcLhtx8iF39JNwH
y susto.mp3 - https://youtu.be/qIEfecwYiUA?si=epsBUgR1kYnH1y-r)* 


**Imágenes y texturas** (`assets/`): *Propias, tomadas en la universidad*
