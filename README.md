# 🏇 The Horse Racing

Sortea turnos y órdenes con una carrera de caballos con estilo de transmisión hípica.

La carrera se transmite en 3D:

- **Óvalo completo**: largada en la recta opuesta, curva y recta final frente a la tribuna, con laguna en el césped interior y cordillera alrededor.
- **Caballos y jinetes 3D** armados por código (sin modelos externos). Se cierran hacia la baranda y abren por fuera para adelantar; es solo escenificación, el orden de llegada sigue siendo el sorteado.
- **Modo cine** (botón ⛶ o tecla F): la carrera ocupa toda la ventana y, si el navegador lo permite, toda la pantalla. Escape para salir.
- **Cámaras** Director (automática), Transmisión, Cerca, Aérea y Jinete (teclas 1 a 5); tocar un nombre de la tabla hace que lo sigan.
- **Repetición de la llegada** vista de frente y en cámara lenta (opcional).
- **Podio** con los tres primeros, el ganador celebrando y papel picado.
- **Pantalla gigante** con las posiciones en vivo, **fuegos artificiales** y ovación en la llegada.
- **Público animado** que se levanta y salta en la recta final.
- **Hinchada** con nombre propio: lienzos en la tribuna y vallas en la recta con cada participante; el del puntero salta más y el de quien abandona se desinfla.
- **Hora del día**: tarde, atardecer, noche con focos o al azar (el azar sale de la semilla, así que un enlace compartido se ve igual).
- **Música** propia de cada mundo, clarín de largada y la voz de cada montura, todo sintetizado (las melodías ajenas, *Obertura de Guillermo Tell* y *Jingle Bells*, son de dominio público).
- **Fotofinish** hecha como la real (rendija sobre el disco), en pantalla cuando la llegada es estrecha y descargable desde el resultado.
- **Video de la llegada**: se graba solo desde unos segundos antes del disco hasta el podio y se descarga desde el resultado (MP4 o WebM según el navegador).

**▶ Jugar:** https://rinorambuena.github.io/the-horse-racing/

- **Sorteo justo:** el orden de llegada se sortea antes de largar (Fisher–Yates con una semilla del generador criptográfico del navegador). **Cada orden posible tiene la misma probabilidad.** La carrera solo lo escenifica: remontadas, imprevistos y llegadas apretadas no cambian quién gana.
- **Transmisión:** cámara que sigue al grupo de punta, zoom y cámara lenta en los últimos metros, y fotografía en blanco y negro cuando la llegada es estrecha.
- **Relato en vivo** en pantalla y, si quieres, por voz (Web Speech API).
- **Seis mundos:** Cordillera, Navidad, Atacama, la Luna, Neón 1986 y Fondo del mar (o sorpresa), cada uno con su paisaje, clima y disfraces.
- **Monturas:** caballos, o unicornio, cebra, vaca, chancho, llama, avestruz, T-Rex y dragón, al azar (Zoológico) o elegidas por cada participante.
- **Sobrevuelo de apertura** por el paisaje del mundo elegido, con rótulo de televisión.
- **Accesorios** para cada participante (en *A elección*): corona, lentes, gorro de fiesta, capa que flamea, bigote, cadena de oro o moño. Viajan en el enlace compartido.
- **Presentación** de cada competidor antes de largar, con ficha de televisión (se salta con un toque).
- **Locuras en carrera** (OVNI, cohete, globos, plátano, perro invasor…): puro espectáculo, no cambian el resultado. Se pueden apagar.
- **Gran Premio (opcional):** 3, 5 o 6 carreras seguidas, cada una en un mundo distinto, con puntos (10, 8, 6, 5, 4, 3, 2, 1), tabla general, desempate por mejores puestos y copa para el campeón. Cada carrera se sortea por separado y todos tienen la misma probabilidad de ganar la copa. La tabla se pierde al recargar la página.
- **Imprevistos opcionales:** lluvia (pista pesada), trastabillones, salida lenta, caballo desbocado y colapso. El caballo que colapsa ya estaba sorteado último.
- **Zoom al último lugar (opcional):** tras anunciar al ganador, repetición en cámara lenta de la lucha por el último puesto, con fotografía si llegan juntos.
- **Sala VAR:** después de la carrera, recórrela adelante y atrás, en cámara lenta, siguiendo a quien quieras y girando la cámara con el dedo o el mouse (espacio y flechas en el teclado).
- **La Gaceta del Hipódromo:** la portada de diario de cada carrera, con titular según lo que pasó, retrato del ganador, foto de llegada, resultado y notas, descargable como imagen.
- **Resultado oficial** con márgenes (nariz, cabeza, cuerpos), botón para copiar el orden y un enlace que reproduce la misma carrera.
- De 2 a 12 participantes, con mandiles numerados en los colores estándar.

Sin frameworks y sin compilar: HTML, CSS y JavaScript (módulos ES). La escena 3D usa [Three.js](https://threejs.org) 0.160, importado como módulo desde jsDelivr. El sonido está sintetizado con Web Audio.

## Publicación

El sitio se publica con GitHub Pages desde la rama `master`, carpeta raíz (**Settings → Pages → Deploy from a branch**). Cada cambio en `master` se refleja en https://rinorambuena.github.io/the-horse-racing/ en uno o dos minutos.

Una carrera compartida es un enlace con los participantes y la semilla; quien lo abre ve exactamente la misma carrera:

```
https://rinorambuena.github.io/the-horse-racing/?p=Ana|Benjamín|Constanza&s=<semilla>&d=30&e=20-35-25-0
```

El botón **Compartir carrera** del resultado lo genera solo.

## Probar en local

Los módulos ES no cargan si abres `index.html` con doble clic (`file://`). Levanta un servidor simple en la carpeta:

```bash
python3 -m http.server 8000
# y abre http://localhost:8000
```

## Estructura

```
index.html
styles.css
js/
  app.js         interfaz, bucle principal, resultados y enlaces
  championship.js puntos y tabla del Gran Premio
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
  intro.js       fichas de la presentación
  antics-plan.js qué locuras pasan y cuándo (sale de la semilla)
  antics.js      su puesta en escena
  director.js    cámara automática
  spectacle.js   pantalla gigante y fuegos artificiales
  commentary.js  relator
  audio.js       sonido (Web Audio) y voz
  music.js       la música de cada mundo
```

## Comprobar antes de publicar

```bash
node test/check.mjs   # sorteo uniforme, carreras reproducibles y enlaces compartidos
```

## Licencia

MIT — ver [LICENSE](LICENSE).
