# 🏇 The Horse Racing

Sortea turnos y órdenes con una carrera de caballos con estilo de transmisión hípica.

**▶ Jugar:** https://j-uribe.github.io/the-horse-racing-3d/ (es el fork publicado; lo que está en una rama sin subir se ve [en local](#probar-en-local))

**Para largar en segundos:** abre, escribe los nombres (de 2 a 12) y toca **Largar** (o **Sorpréndeme**, que elige mundo, monturas, hora y relator al azar). Todo lo demás es opcional. El detalle de lo nuevo, con capturas, está en el [CHANGELOG](CHANGELOG.md).

## La pantalla

- **La escena manda.** La interfaz es la gráfica de una transmisión: placas facetadas, los colores de los mandiles e iconos propios. Toma el ambiente y el acento del mundo elegido.
- **El programa** (antes de largar): participantes con su número y mandil, mundo y monturas con miniaturas, el relator (estilo, voz y una muestra para escucharlo; se recuerda) y el espectáculo (pista loca, locuras, Gran Premio). En un computador cabe sin desplazar.
- **En vivo:** la pantalla ocupa toda la ventana, con la tabla, la distancia, las cámaras y los interruptores de nombres, sonido, música, voz y cabina. **Volver al programa** aparece al terminar.
- **Ajustes** (arriba) guarda lo avanzado: distancia, duración, hora, estilo de imagen e imprevistos. **Registros** abre los últimos sorteos.
- En el celular, **Largar** queda fijo abajo.

## Sorteo justo

El orden de llegada se sortea antes de largar (Fisher–Yates con una semilla del generador criptográfico del navegador). **Cada orden posible tiene la misma probabilidad.** La carrera solo lo escenifica: mundos, monturas, locuras, remontadas, imprevistos y llegadas apretadas no cambian quién gana.

## Qué trae

**Tu carrera**

- **Ocho mundos:** Cordillera, Navidad, Atacama, la Luna, Neón 1986, Fondo del mar, Volcán y Dulcelandia (o sorpresa), cada uno con su paisaje, clima, disfraces y música.
- **Nueve monturas:** caballo, unicornio, cebra, vaca, chancho, llama, avestruz, T-Rex y dragón, al azar (Zoológico) o a elección.
- **Accesorios** (en *A elección*): corona, lentes, gorro de fiesta, capa, bigote, cadena de oro o moño.
- **Fotos:** opcionalmente, cada participante lleva su foto en un medallón (se queda en el navegador).
- **🎯 ¿Qué está en juego?** (opcional): «paga el café», para el ganador o el último; sale en los resultados, viaja en el enlace y lo escriben los drones.
- **🎢 Pista loca** (opcional): un tirabuzón gigante, vallas, un aro en llamas y un T-Rex que persigue al pelotón. Es solo imagen: no cambia quién gana.
- **Locuras en carrera** (OVNI, cohete, globos, plátano, perro invasor…). Se pueden apagar.
- **Gran Premio:** 3, 5 u 8 carreras, cada una en un mundo distinto, con puntos (10, 8, 6, 5, 4, 3, 2, 1), desempate por mejores puestos y copa. Todos tienen la misma probabilidad de ganarla. La tabla se pierde al recargar la página. También hay **💀 Eliminación:** el último de cada carrera queda fuera hasta que queda un campeón.
- **Imprevistos opcionales:** lluvia, trastabillones, salida lenta, caballo desbocado y colapso (el que colapsa ya estaba sorteado último). Después de una carrera con lluvia sale el arcoíris sobre el podio.

**La transmisión**

- **Sobrevuelo de apertura** y **presentación** de cada competidor con ficha de televisión (se saltan con un toque).
- **Cámaras** Director (automática), Transmisión, Cerca, Aérea, Jinete y **Montado** (primera persona, entre las orejas; teclas 1 a 6); tocar un nombre de la tabla hace que lo sigan.
- **👆 Mira alrededor:** arrastra la pantalla para girar la cámara; al soltar vuelve sola.
- **⚔️ Duelo final:** si llegan pegados a la meta, el tiempo se frena y entran los primeros planos al estilo anime (cámara Director).
- **⏱️ Tiempo bala:** el ganador cruza, todo se congela y la cámara gira a su alrededor (cámara Director).
- **Relato en vivo** en pantalla y, si quieres, por voz: cuenta lo que se ve (adelantamientos, duelos, remontadas, rezagados, locuras), sube de intensidad hacia la meta, corta un relleno cuando pasa algo importante y deja silencios. Nunca adelanta el resultado.
- **Cinco duplas de relatores:** clásico, documental de naturaleza, telenovela, gol eufórico y la abuelita, cada una con un comentarista, guion propio y voces distintas.
- **La cabina:** el personaje que relata aparece en una esquina, mueve la boca con el audio y gesticula según la jugada. Se oculta con ✕ o con el botón **Cabina**, y se recuerda.
- **Voz neuronal en el navegador** (opcional): ver [La voz](#la-voz).
- **Estilos de imagen:** normal, cine mudo 1920, videojuego 8 bits o cinta VHS, cambiables a media carrera.
- **La tribuna:** durante la carrera se puede aplaudir, celebrar o tirar zanahorias y tomates a la pantalla.
- **Hinchada** con nombre propio, público que salta, pantalla gigante, fuegos artificiales y resplandor de luces.
- **Modo cine** (botón de pantalla completa o tecla F) a pantalla completa; Escape para salir.
- **Hora del día:** tarde, atardecer, noche con focos o al azar.
- **Sonido** sintetizado: música propia de cada mundo, clarín y la voz de cada montura (las melodías ajenas, *Obertura de Guillermo Tell* y *Jingle Bells*, son de dominio público).
- **Repetición de la llegada** de frente y en cámara lenta, y **zoom al último lugar** (opcional).

**Después de la llegada**

- **Podio** y **resultado oficial** con márgenes (nariz, cabeza, cuerpos), botón para copiar el orden y enlace que reproduce la misma carrera.
- **✨ Show de drones:** al premiar, el nombre del ganador se escribe en el cielo y después la figura de su montura.
- **Libro de registros:** los últimos 30 sorteos hechos en el navegador, con la cuenta de triunfos y un enlace para volver a ver cada uno.
- **Zona mixta:** en el podio declaran el ganador, el segundo y el último, con excusas según lo que les pasó.
- **Postales:** desde la Sala VAR, una foto enmarcada de cualquier instante y ángulo (tecla P).
- **Sala VAR:** recorre la carrera adelante y atrás, sigue a quien quieras y gira la cámara con el dedo o el mouse (espacio y flechas en el teclado).
- **La Gaceta del Hipódromo:** la portada de diario de la carrera, descargable como imagen.
- **Fotofinish** hecha como la real (rendija sobre el disco), descargable.
- **Video de la llegada** grabado solo (MP4 o WebM según el navegador).

Sin frameworks y sin compilar: HTML, CSS y JavaScript (módulos ES). La escena 3D usa [Three.js](https://threejs.org) 0.160, importado como módulo desde jsDelivr. Caballos, jinetes y escenarios se arman por código (sin modelos externos) y el sonido está sintetizado con Web Audio.

## La voz

**Relato por voz** usa de entrada la mejor voz en español del sistema que sea del género del personaje (el navegador no lo informa: se reconoce por el nombre). La voz neuronal [Supertonic 2](https://huggingface.co/Supertone/supertonic-2) es opcional: se baja solo con su botón, que dice cuánto pesa, y nunca sola (tampoco con datos móviles o ahorro de datos, donde además lo avisa). Se ejecuta **en el equipo de quien juega**, en un worker: los nombres no salen del navegador. Largar no espera la descarga; se puede cancelar y después sigue donde quedó. Una vez guardada, se carga sola desde el equipo. No se ofrece en iPhone/iPad ni con menos de 4 GB de memoria, y se descarta si sintetiza demasiado lento.

La descarga va por trozos (Range) y acepta el archivo completo cuando un nodo de la CDN ignora el pedido, como pasa a veces en jsDelivr. Ante un corte breve se reintenta solo; si no, se explica la causa, con un detalle para copiar (archivo, error, cuánto bajó y motor), y se ofrece **Reintentar**. Los modelos se comprueban con SHA-256 y un archivo dañado se borra.

Mientras la neuronal se prepara, una barra junto a **Largar** muestra la etapa y habla la voz del sistema; lo mismo si una frase no alcanza a sintetizarse a tiempo.

Si la voz, la cabina, el sonido o el video fallan, la carrera sigue y queda un aviso en la consola.

- **Descarga:** unos 289 MB con WebGPU (unos 278 MB sin WebGPU), guardados en la caché del navegador. Desde caché, la voz queda lista en 1,2 s.
- **Consumo:** como máximo 2 hilos de CPU.
- **Medido dentro del juego** (mismo equipo, 2 hilos): sintetizar toma entre 0,04 y 0,08 veces lo que dura el audio con WebGPU y 0,18 sin él; con 12 caballos la carrera va a 59,8 fps sin voz ni cabina y a 59,5 con ambas.
- **Qué se probó antes de elegir** (MacBook con M4 Pro, Chrome; duración del audio de la frase entre paréntesis; palabras mal reconocidas por Whisper sobre 4 frases):

| Voz | Descarga aprox. | Síntesis por frase | Palabras mal reconocidas |
|---|---|---|---|
| **Supertonic 2** (elegida), WebGPU | 263 MB + 22 MB | 0,09–0,10 s (4–7 s) | 0 % |
| Supertonic 2, solo CPU | igual | 0,8–1,4 s (4–7 s) | 0 % |
| Supertonic 3, WebGPU | 398 MB | 0,15–0,20 s (4–8 s) | 3–7 % |
| Piper (es_MX, es_ES, es_AR) | 63–114 MB + 18 MB | 0,4–2,4 s (2–3 s) | 3–38 % |
| Kokoro q8, solo CPU | ~92 MB | 3,7 s (3 s) | 3 % (la versión WebGPU salió ininteligible) |

Las cifras de la tabla se tomaron sin el límite de 2 hilos. Con 12 frases y diez voces, Supertonic 2 quedó entre 2 % y 12 %; a veces se come una palabra. Pronuncia con seseo. **La naturalidad no está medida: hay que juzgarla de oído.**

### Licencias de la voz

| Qué | Licencia | Cómo se usa |
|---|---|---|
| Modelo y voces Supertonic 2 (Supertone) | [BigScience OpenRAIL-M](https://huggingface.co/Supertone/supertonic-2/blob/main/LICENSE): permite usar y publicar, con restricciones de uso (nada dañino, engañoso o de suplantación) que también obligan a quien lo use | Se descarga desde Hugging Face en una revisión fija; no está en este repositorio |
| Código de ejemplo de Supertonic | MIT (Supertone) | Base de `js/voice/supertonic.js` |
| [onnxruntime-web](https://github.com/microsoft/onnxruntime) 1.22.0 | MIT | Desde jsDelivr |

Las voces son las que trae el modelo; no se clonó a ninguna persona.

## Publicación

El sitio se publica con GitHub Pages desde la rama `master`, carpeta raíz (**Settings → Pages → Deploy from a branch**). Cada cambio en `master` del fork se refleja en https://j-uribe.github.io/the-horse-racing-3d/ en uno o dos minutos.

Una carrera compartida es un enlace con los participantes y la semilla; quien lo abre ve exactamente la misma carrera:

```
https://j-uribe.github.io/the-horse-racing-3d/?p=Ana|Benjamín|Constanza&s=<semilla>&d=30&e=20-35-25-0
```

El botón **Compartir carrera** del resultado lo genera solo.

GitHub Pages deja los archivos 10 minutos en la caché del navegador: justo después de publicar puede mezclar archivos viejos y nuevos. Si algo se ve raro, recarga forzando (Cmd/Ctrl + Mayús + R) o espera esos minutos.

## Probar en local

Los módulos ES no cargan si abres `index.html` con doble clic (`file://`). Levanta un servidor simple en la carpeta:

```bash
python3 -m http.server 8000
# y abre http://localhost:8000
```

## Estructura

```
index.html       la página y los iconos (SVG)
styles.css       sistema visual: variables, un tema por mundo y adaptación a pantallas
assets/          tipografías (Chakra Petch y Barlow, licencia OFL), favicon y miniaturas
js/
  app.js         interfaz, bucle principal, resultados y enlaces
  championship.js puntos y tabla del Gran Premio
  history.js     libro de registros (últimos sorteos y triunfos)
  fans.js        lienzos y vallas de la hinchada
  gazette.js     la portada de diario de la carrera
  review.js      Sala VAR: controles y gestos de cámara
  glow.js        resplandor de luces y neón (se apaga solo si el equipo no da abasto)
  race.js        sorteo del orden y coreografía de la carrera (determinista por semilla)
  rng.js         generador con semilla y barajado uniforme
  worlds/        un archivo por mundo (paisaje, suelo, cielo, objetos propios)
  scenery.js     cordillera, árboles, flores y banderas
  outfits.js     disfraces de cada mundo
  accessories.js accesorios a elección
  share.js       enlaces compartidos y lo que se decide con la semilla
  interviews.js  declaraciones después de la carrera
  stands.js      botones de la tribuna: lo que se le tira a la pantalla
  faces.js       fotos de los participantes (solo en el navegador)
  postcard.js    el marco de las postales
  looks.js       estilos de imagen de la transmisión
  narrators/     un archivo por dupla: nombres, voces y guion
  guard.js       que una falla de la voz, la cabina o el audio no frene la carrera
  announcer.js   decide qué se dice y cuándo (prioridades, cortes, silencios)
  voice/         voz neuronal (descarga, worker, inferencia), voz del sistema y panel
  booth/         la cabina y sus diez personajes
  rainbow.js     arcoíris de la premiación
  render.js      escena 3D: óvalo, partidor, tribuna con público, cámaras, hora del día, lluvia, podio, nombres y minimapa
  track.js       geometría del óvalo (metros recorridos y distancia a la baranda → mundo)
  lanes.js       trayectoria lateral de cada caballo: cerrarse, abrirse para adelantar, no montarse
  recorder.js    grabación de la llegada en video
  photofinish.js la foto de llegada
  horse3d.js     jinete, riendas y animación del galope
  mounts.js      el cuerpo de cada montura
  primitives.js  piezas y materiales básicos
  canvas-texture.js, math.js  utilidades compartidas
  pickers.js     selectores de mundo y monturas
  lineup.js      la lista de participantes con sus mandiles
  controls.js    iconos y selectores segmentados
  theme.js       los colores de cada mundo para la escena y sus lienzos
  intro.js       fichas de la presentación
  antics-plan.js qué locuras pasan y cuándo (sale de la semilla)
  antics.js      su puesta en escena
  director.js    cámara automática
  spectacle.js   pantalla gigante y fuegos artificiales
  commentary.js  escribe el guion de la carrera a partir de la semilla
  audio.js       sonido (Web Audio) y mezcla de la voz
  music.js       la música de cada mundo
```

## Comprobar antes de publicar

```bash
node test/check.mjs   # sorteo uniforme, carreras reproducibles y enlaces compartidos
```

## Licencia

MIT — ver [LICENSE](LICENSE).
