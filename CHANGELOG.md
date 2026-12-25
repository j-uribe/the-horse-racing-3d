# Changelog — la noche del 24 de diciembre

Todo lo que cambió respecto del juego original (rama `carrera-3d`). Las capturas
son de la misma carrera para poder comparar. La interfaz se rediseñó después
([46](#46--interfaz-nueva-la-gráfica-de-la-transmisión)): las entradas 1 a 45
nombran botones y lugares como eran antes.

## ⭐ Si solo tienes dos minutos

Levanta el juego (`python3 -m http.server 8000` en esta carpeta y abre
http://localhost:8000). Para verlo todo de una vez, toca **🎲 Sorpréndeme**. Y
no te pierdas estas tres:

1. **Ocho mundos con todo cambiado.** Elige **🌋 Volcán** o **🍭 Dulcelandia** y
   toca **Largar**: la cámara sobrevuela el escenario antes de partir
   ([volcán](#24-séptimo-mundo-el-volcán), [dulces](#29-dulcelandia-el-octavo-mundo)).
2. **¡Montado!** Durante la carrera toca **Montado** bajo la pantalla y luego un
   nombre de la tabla: vas en primera persona, entre las orejas
   ([detalle](#26-montado-la-carrera-en-primera-persona)).
3. **Tus amigos, con su cara y sus excusas.** Abre **📷 Ponerles foto**, corre, y
   quédate en el podio: fotos en grande, pantalla gigante, portada del diario y
   las declaraciones del último ([fotos](#32-ponle-cara-a-cada-uno),
   [excusas](#30-zona-mixta-las-excusas-después-de-la-carrera)).

---

**Así era antes:**

![El juego original](docs/changelog/00-original.jpg)

---

## 1. Cordillera de verdad y un parque alrededor

Las montañas dejaron de ser conos de papel: ahora hay dos cordones con faldas
verdes, roca y nieve. Alrededor hay álamos, pinos y árboles de copa, macizos de
flores junto a la baranda y banderas flameando sobre la tribuna. La transmisión
encuadra más cerca (los caballos se ven más grandes) y la lluvia ya no oscurece
la pantalla.

**Pruébalo:** abre el juego y presiona **Largar**.

**Commit:** `2b83997`

![Paisaje nuevo](docs/changelog/01-paisaje.jpg)

---

## 2. 🌍 Seis mundos para correr

El hipódromo ya no es uno solo. En el panel **Mundo** (un clic) se elige dónde
correr, y cada lugar tiene su suelo, cielo, paisaje, partículas, objetos propios,
frases del relator y disfraz para caballos y jinetes:

- 🏔️ **Cordillera**: el de siempre, ahora con globos aerostáticos.
- 🎄 **Navidad**: nieve cayendo, pinos con luces, árbol gigante, monos de nieve,
  el Viejito Pascuero cruzando el cielo en trineo; caballos con astas de reno y
  nariz roja, jinetes con gorro.
- 🌵 **Atacama**: pista de arena, cactus, mesetas rojas, moái, cóndor, bolas
  del desierto y sombreros de vaquero.
- 🌕 **La Luna**: la Tierra en el cielo, cúpulas habitadas, un cohete que
  despega, un OVNI, gravedad baja (los caballos rebotan) y cascos de astronauta.
- 🌆 **Neón 1986**: grilla luminosa, cordillera de alambre, sol retro,
  palmeras de neón y caballos con luces.
- 🐙 **Fondo del mar**: corales, cardúmenes, medusas, una ballena, un cofre del
  tesoro, rayos de luz y escafandras.
- 🎲 **Sorpresa**: lo decide la semilla.

La lluvia cambia según el lugar: ventisca, tormenta de arena, lluvia de
meteoritos, lluvia ácida o corriente marina. Nada de esto cambia quién gana.

**Pruébalo:** toca un mundo y presiona **Largar**. El enlace compartido lleva el
mundo (`&w=moon`).

**Commit:** `c2ccdf5`

| | |
|---|---|
| ![Navidad](docs/changelog/02-navidad.jpg) | ![Atacama](docs/changelog/02-atacama.jpg) |
| ![La Luna](docs/changelog/02-luna.jpg) | ![Neón 1986](docs/changelog/02-neon.jpg) |
| ![Fondo del mar](docs/changelog/02-mar.jpg) | |

---

## 3. 🦖 Monturas: se acabó el monopolio de los caballos

Se puede correr en **unicornio** (con estela de arcoíris), **cebra**, **vaca**,
**chancho**, **llama**, **avestruz**, **T-Rex** (abre las fauces en la recta) o
**dragón** (aletea y echa fuego en los metros finales). Todo modelado por código,
con su propio galope. En el panel **Monturas**: *Caballos* (por defecto),
*Zoológico* (al azar, según la semilla) o *A elección* (cada participante la suya,
y se recuerda por nombre). El resultado muestra en qué corrió cada uno. Ninguna
montura es más rápida: el sorteo es el mismo.

De paso, duración, hora, repeticiones e imprevistos quedaron plegados en
**Opciones avanzadas**: abrir, poner nombres y largar sigue siendo inmediato.

**Pruébalo:** Monturas → **Zoológico** → **Largar**.

**Commit:** `dd798d6`

![Zoológico en carrera](docs/changelog/03-zoologico.jpg)
![Una cebra y un unicornio de cerca](docs/changelog/03-cerca.jpg)
![Podio con chancho, llama y dragón](docs/changelog/03-podio.jpg)

---

## 4. 📺 Presentación de los competidores

Antes de largar, la transmisión presenta uno por uno: cada montura posa en una
tarima con foco, la tribuna detrás y una ficha con número, nombre, especie y un
dato de color ("Brazos cortos, ambiciones largas"). Dura como mucho 11 segundos
y se salta con un toque, con **Saltar presentación** o con la barra espaciadora.
Se puede apagar en Opciones avanzadas.

**Pruébalo:** Monturas → **Zoológico** → **Largar**.

**Commit:** `29bb74e`

![Ficha de presentación de un T-Rex](docs/changelog/04-presentacion.jpg)

---

## 5. 🤪 Locuras en carrera

Durante la carrera pasan cosas que no están en ningún reglamento: un **cohete**
amarrado al lomo, un manojo de **globos** que se lleva volando a un caballo, un
**platillo volador** que lo abduce, una **cáscara de plátano** con trompo doble,
**voltereta**, un caballo **gigante** o **diminuto**, un **enjambre de abejas** y
un **perro** que invade la pista. El relator las anuncia y suena un resorte. Son
dos a cuatro por carrera, salen de la semilla (el enlace las repite), terminan
antes de la recta decisiva y **no cambian quién gana**. Vienen activadas; se
apagan con un clic bajo Monturas.

**Pruébalo:** **Largar** y mirar el relato.

**Commit:** `19235ac`

![Un cohete amarrado](docs/changelog/05-cohete.jpg)
![Perro invasor](docs/changelog/05-perro.jpg)

---

## 6. 🎬 Cámara "Director" y vista del jinete

La transmisión ahora se dirige sola: alterna el plano general con tomas
laterales, aéreas y **subjetivas desde el jinete**, y cuando pasa una locura
corta en seco al afectado. En los últimos 230 metros vuelve al plano general
para que la definición se vea limpia. Además se puede **tocar un nombre en la
tabla de posiciones** para que las cámaras sigan a ese competidor. Se agregó una
luz de relleno para que nada quede a contraluz.

Botones bajo la pantalla (o teclas 1 a 5): Director, Transmisión, Cerca, Aérea,
Jinete.

**Pruébalo:** **Largar** y, en plena carrera, tocar tu nombre en la tabla.

**Commit:** `1de6750`

![El director corta a los globos](docs/changelog/06-director.jpg)
![Desde la montura del jinete](docs/changelog/06-jinete.jpg)

---

## 7. 🎆 Pantalla gigante, fuegos artificiales y ovación

En el césped interior hay ahora una **pantalla gigante** que muestra en vivo los
metros que faltan y los cinco primeros, y al cruzar el disco anuncia al ganador
en grande. La llegada se celebra con **fuegos artificiales** (con su estallido)
y una **ovación** del público, y siguen en el podio. La repetición de frente usa
**teleobjetivo**: los caballos llenan la pantalla en vez de verse como hormigas.

**Pruébalo:** correr de noche (Opciones avanzadas → Hora del día) y esperar el disco.

**Commit:** `faf9790`

![La pantalla gigante en la recta final](docs/changelog/07-pantalla.jpg)
![Fuegos artificiales y repetición con teleobjetivo](docs/changelog/07-fuegos.jpg)

---

## 8. 🎺 Banda sonora y zoológico sonoro

Cada mundo tiene **su propia música de carrera**, sintetizada en el momento: la
*Obertura de Guillermo Tell* (la clásica de las carreras) en la Cordillera,
*Jingle Bells* con cascabeles en Navidad, galope del oeste en Atacama, arpegios
espaciales en la Luna, synthwave en Neón y marimba bajo el mar. Antes de largar
suena un **clarín**, y cada montura tiene **su voz**: relincho, mugido, gruñido,
rugido de T-Rex, dragón, campanitas de unicornio… La música tiene su propio
interruptor junto a Sonido.

**Pruébalo:** con sonido, Mundo → Navidad, Monturas → Zoológico → **Largar**.

**Commit:** `97c2e5c`

---

## 9. 📸 Fotofinish de verdad

La "fotografía" ya no es un filtro gris: el juego arma la **foto de llegada**
como en los hipódromos, con una rendija fija sobre el disco que se expone
columna por columna. Cuando la llegada es estrecha aparece en pantalla mientras
"se revisa", con la línea roja en el hocico del ganador y las diferencias en
cuerpos. Desde el resultado, el botón **📸 Fotofinish** la abre en grande y la
descarga como PNG, con las monturas que hayan corrido.

**Pruébalo:** al terminar cualquier carrera, botón **📸 Fotofinish**.

**Commit:** `c6c3845`

![Revisando la fotografía en plena transmisión](docs/changelog/09-fotofinish-vivo.jpg)
![La foto descargable](docs/changelog/09-fotofinish.jpg)

---

## 10. 🔧 Primera revisión a fondo

- Se corrigió una fuga de memoria (unas 15 geometrías por carrera que no se
  liberaban): tras 18 carreras seguidas el consumo queda estable.
- Con 12 competidores en cualquier mundo, dibujar un cuadro toma unos 3 ms en el
  computador donde se probó.
- En celular, el **resultado oficial** se abre a pantalla completa (antes se
  cortaba con muchos competidores) y la fotofinish parte mostrando al ganador.
- En todas partes, la tarjeta de resultados se puede **cerrar** (✕) para mirar
  el podio, y volver a abrir.
- Menos código repetido.

**Pruébalo:** al terminar una carrera, toca ✕ y luego **Ver resultados**.

**Commit:** `748b538`

## 11. Caballos esculpidos

**Qué se ve:** adiós a los caballos hechos de salchichas. Cuerpo, cuello, cabeza y
patas son ahora una sola silueta continua, con crin y cola de mechones. El jinete
va en cuclillas sobre los estribos, con botas, antiparras y chaquetilla entallada.
El T-Rex, el dragón, la llama y el avestruz también se redondearon.

| Antes | Ahora |
| --- | --- |
| ![Antes](docs/changelog/11-antes.jpg) | ![Ahora](docs/changelog/11-esculpidos.jpg) |

**Pruébalo:** toca **Largar** y mira la presentación de cada competidor.

**Commit:** `98fac71`

## 12. Gran Premio: una gira por los mundos

**Qué se puede hacer:** correr un campeonato de 3, 5 o 6 carreras. Cada una se
corre en el mundo siguiente, suma puntos y muestra la tabla. Al final suben al
podio los tres primeros de la tabla, bajo una copa dorada, con fuegos.

![Campeón del Gran Premio](docs/changelog/12-campeon.jpg)

**Pruébalo:** marca **🏆 Gran Premio** y toca **Largar**; al terminar cada
carrera, **Carrera 2 de 3 ▸**.

**Commit:** `45df00c`

## 13. Luces que encandilan

**Qué se ve:** resplandor de cine. El neón, los focos, los fuegos artificiales, la
nariz de reno y el fuego del dragón ahora desbordan su halo de luz. Se activa de
noche, al atardecer y en Neón, la Luna y el Fondo del mar; si el equipo va lento,
se apaga solo.

![Neón con resplandor](docs/changelog/13-resplandor.jpg)

**Pruébalo:** elige el mundo **Neón 1986** y toca **Largar**.

**Commit:** `6ec6e54`

## 14. Sobrevuelo de apertura

**Qué se ve:** antes de la presentación, un dron recorre el hipódromo desde lo
alto hasta la tribuna, con el rótulo del mundo (y el número de carrera del Gran
Premio). Se salta con un toque, igual que la presentación.

![Sobrevuelo de apertura](docs/changelog/14-sobrevuelo.jpg)

**Pruébalo:** toca **Largar** (con la presentación activada, que viene así).

**Commit:** `4109994`

## 15. Segunda revisión

**Qué cambia:** **Ver repetición** dentro de un Gran Premio ahora conserva la
tabla (sin volver a sumar puntos). Se repasaron cámaras, locuras, música,
fotofinish, celular y 18 carreras seguidas con 12 competidores: sin errores de
consola y con el consumo estable.

**Pruébalo:** con **🏆 Gran Premio** marcado, toca **Ver repetición** al terminar.

**Commit:** `0d85622`

## 16. Tu propia hinchada

**Qué se ve:** cada participante tiene barra: lienzos en la tribuna y vallas en la
recta final que dicen **¡DALE, ANA!** o **¡AGUANTE CONSTANZA!** con sus colores.
La del puntero crece y salta; si alguien abandona, su lienzo se cae.

![La hinchada en la recta final](docs/changelog/16-hinchada.jpg)

**Pruébalo:** escribe los nombres, toca **Largar** y mira la recta final.

**Commit:** `038b69c`

## 17. La Gaceta del Hipódromo

**Qué se puede hacer:** sacar la **edición extra** de cada carrera: una portada de
diario con titular según lo que pasó (foto, paliza, temporal, campeón…), retrato
del ganador, foto de llegada, resultado completo y noticias como *«Peritos
investigan quién le amarró un cohete a Niebla»*. Se descarga como imagen, lista
para mandar al grupo.

![La Gaceta del Hipódromo](docs/changelog/17-diario.jpg)

**Pruébalo:** termina una carrera y toca **📰 El diario**.

**Commit:** `b998db0`

## 18. Modo cine

**Qué se puede hacer:** llenar toda la pantalla con la transmisión, para
proyectar el sorteo a un grupo o verlo grande en el celular.

![Modo cine](docs/changelog/18-cine.jpg)

**Pruébalo:** toca **⛶** (abajo a la derecha de la pantalla) o la tecla **F**.
Se sale con **Escape**.

**Commit:** `a33d9d1`

## 19. Sala VAR

**Qué se puede hacer:** revisar la carrera como quieras. Una barra permite ir a
cualquier instante, pausar y poner cámara lenta; arrastrando giras la cámara
alrededor del pelotón (o de tu caballo) y con la rueda o el pellizco te acercas.
Ideal para zanjar discusiones sobre quién iba adelante en la curva.

![Sala VAR](docs/changelog/19-var.jpg)

**Pruébalo:** termina una carrera y toca **🎥 Sala VAR**.

**Commit:** `cbfb4d6`

## 20. Corona, capa y lentes: viste a tu corredor

**Qué se puede hacer:** en **Monturas → A elección**, cada participante elige
además un accesorio: 👑 corona, 🕶️ lentes, 🥳 gorro de fiesta, 🦸 capa que flamea
al galope, 🥸 bigote, ⛓️ cadena de oro o 🎀 moño. Sirven en cualquier montura
(sí, un T-Rex con lentes) y viajan en el enlace compartido.

![Accesorios en distintas monturas](docs/changelog/20-accesorios.jpg)

**Pruébalo:** toca **✏️ A elección** y usa los dos selectores junto a cada nombre.

**Commit:** `6e4358d`

También: se arregló un parpadeo de la laguna vista desde muy arriba (commit de esta entrada).

## 21. Tercera revisión

**Qué cambia:** se repasaron 17 escenarios en el navegador (mundos, cámaras,
Gran Premio, Sala VAR, diario, celular, rendimiento con 12 competidores) y se
ordenó el README para que se entienda de un vistazo cómo largar y qué trae.

**Pruébalo:** abre el [README](README.md).

**Commit:** `d2f0c0f`

## 22. Un relator que ve lo que pasa

**Qué se oye:** el relato ahora habla de tu corredor: *«Retumba la pista con el
T-Rex de Ana»*, *«Benjamín corre con porte de realeza»*, *«La llama de Diego
amenaza con escupir al que se acerque»*.

**Pruébalo:** elige **🎪 Zoológico**, marca **Relato por voz** y toca **Largar**.

**Commit:** `f91b781`

## 23. Libro de registros

**Qué se puede hacer:** si usas la carrera para sortear turnos seguido, ahora
queda anotado cada sorteo (fecha y orden completo), quién lleva más triunfos y un
enlace para volver a ver cualquiera. Se guarda solo en tu navegador y se puede borrar.

![Libro de registros](docs/changelog/23-registros.jpg)

**Pruébalo:** corre un par de carreras y abre **Libro de registros** en el panel.

**Commit:** `06d66e0`

## 24. Séptimo mundo: el Volcán

**Qué se ve:** se corre a las faldas de un volcán en erupción, con ríos de lava,
columna de humo, bombas incandescentes, laguna de magma, brasas en el aire,
jinetes con casco de bombero, lluvia de ceniza como imprevisto y música propia.
La apertura parte mirando el cráter.

![Apertura en el Volcán](docs/changelog/24-volcan-apertura.jpg)
![Recta final bajo el volcán](docs/changelog/24-volcan.jpg)

**Pruébalo:** elige el mundo **🌋 Volcán** y toca **Largar**.

**Commit:** `2aea34a`

## 25. Después de la lluvia, arcoíris

Si la carrera se corre con pista pesada, en la premiación escampa: la lluvia se
va apagando, vuelve el sol y sale un **arcoíris doble** detrás del podio (de
noche, apenas un arco de luna). De paso, el hipódromo de la Cordillera ganó
**árboles frondosos** de varias copas y **pasto en matas** junto a las barandas.

![El arcoíris sobre el podio](docs/changelog/25-arcoiris.jpg)

**Pruébalo:** abre `?p=Ana|Beto|Caro&s=abc123&e=100-0-0-0`, larga y espera el podio.

**Commit:** `4143b57`

## 26. ¡Montado! La carrera en primera persona

Nueva cámara **Montado**: te subes a la montura de quien quieras y ves la carrera
entre sus orejas, con la crin saltando, las riendas, los rivales delante y el
barro volando. Funciona con caballos, dragones, chanchos o lo que te toque, y el
Director automático también corta a ella de vez en cuando.

![Montado en Dani](docs/changelog/26-montado.jpg)

**Pruébalo:** larga, toca **Montado** bajo la pantalla (o la tecla 6) y luego toca
cualquier nombre de la tabla de posiciones para cambiarte de montura.

**Commit:** `9fe768d`

## 27. Elige relator: documental, telenovela, gol eufórico o la abuelita

La misma carrera, contada de cinco maneras. «Dani ha visto algo. O nada. Con
esta especie nunca se sabe.» · «¡No puede ser! ¡Beto, el heredero perdido,
ahora manda!» · «¡Gooool! ¡Digo, ganoooó!» · «Abríguense, mis niños, que
después refresca.» Con **Relato por voz** activado, cada uno cambia además el
tono y la velocidad.

![Relato de telenovela](docs/changelog/27-relatores.jpg)

**Pruébalo:** junto a los interruptores bajo la pantalla, elige **Relator** y
larga. Queda recordado para la próxima.

**Commit:** `062e3c5`

## 28. La misma carrera en cine mudo, 8 bits o cinta VHS

Un selector **Imagen** cambia la transmisión entera, incluso a media carrera:
**Cine mudo 1920** (sepia, grano, rayas y el parpadeo del proyector),
**Videojuego 8 bits** (pixelones y colores a todo dar) o **Cinta VHS** (líneas,
banda de desajuste y «▶ PLAY · 24 DIC 1986»). Se ve también en el video
descargado; las fotos de llegada salen siempre nítidas.

![Cine mudo](docs/changelog/28-cine-mudo.jpg)
![Videojuego 8 bits](docs/changelog/28-ocho-bits.jpg)
![Cinta VHS](docs/changelog/28-vhs.jpg)

**Pruébalo:** bajo la pantalla, elige **Imagen**. Combínalo con el relator de
la abuelita en la cinta VHS.

**Commit:** `6588b0d`

## 29. Dulcelandia: el octavo mundo

Pista de caramelo, laguna de chocolate, cerros de helado, bosques de paletas y
algodón de azúcar, bastones de dulce junto a la baranda, donas gigantes en el
cielo y una torta de tres pisos con velas encendidas. Los jinetes corren con
crema y guinda, los cascos levantan chispitas de colores, si «llueve» caen
chispitas, y tiene su propia música.

![La torta, en la vista de apertura](docs/changelog/29-dulcelandia-apertura.jpg)
![Carrera en Dulcelandia](docs/changelog/29-dulcelandia.jpg)

**Pruébalo:** elige **🍭 Dulcelandia** en «Mundo» y larga.

**Commit:** `d3169bc`

## 30. Zona mixta: las excusas después de la carrera

En la premiación, el ganador, el segundo y **el último** declaran ante el
micrófono, y la excusa cuenta lo que de verdad les pasó: «Me abdujeron, me
hicieron preguntas y me devolvieron», «Me tropecé con una hormiga. Una hormiga
grande.», «Me distrajo una mariposa preciosa». Salen por el relato (con voz, si
está activada) y quedan en la tarjeta de resultados, en **🎙️ Zona mixta**. El diario
cita al ganador con las mismas palabras.

![El ganador declara](docs/changelog/30-zona-mixta.jpg)

**Pruébalo:** corre una carrera y quédate en el podio unos segundos.

**Commit:** `ac181b0`

## 31. La tribuna eres tú: aplausos, zanahorias y tomatazos

Mientras corren aparecen cuatro botones: **👏 aplaudir**, **🎉 celebrar**,
**🥕 tirar zanahorias** y **🍅 tirar tomates**, que vuelan hacia la cámara y se
revientan en la pantalla. Para que quien mira también participe (y para
desquitarse cuando va perdiendo).

![Tomatazos en plena carrera](docs/changelog/31-tribuna.jpg)

**Pruébalo:** larga y toca 🍅.

**Commit:** `abf0206`

## 32. Ponle cara a cada uno

Cada participante puede tener **su foto**: aparece en un medallón sobre su
caballo, en grande en el podio y en la tabla de resultados. La foto se recorta y
se queda en el navegador (no se sube a ninguna parte ni viaja en el enlace), y
se recuerda por nombre para la próxima carrera.

![El podio y la pantalla gigante con fotos (de prueba)](docs/changelog/32-fotos.jpg)
![La foto del ganador en la portada](docs/changelog/32-fotos-diario.jpg)

La foto del ganador sale además en la **pantalla gigante** y en la portada del
diario.

**Pruébalo:** bajo los nombres, abre **📷 Ponerles foto** y elige una imagen
para quien quieras.

**Commit:** `b1184fc`

## 33. Postales desde la Sala VAR

Congela cualquier instante, gira la cámara hasta el ángulo que quieras y saca
una **postal** con marco, leyenda y estampilla, lista para descargar y mandar al
grupo. Sale con el estilo de imagen que tengas puesto, y si sigues a alguien la
leyenda lo alienta por su nombre.

![Una postal de Dulcelandia](docs/changelog/33-postal.jpg)

**Pruébalo:** al terminar, **🎥 Sala VAR** → **📷 Postal** (o la tecla P).

**Commit:** `cc96ac6`

## 34. 🎲 Sorpréndeme

Un botón bajo **Largar** que arma la función completa al azar: mundo, zoológico
de monturas, hora del día y relator, y larga. Es solo por esa vez (no cambia tus
preferencias guardadas) y el orden se sortea igual de justo que siempre.

![El botón, bajo Largar](docs/changelog/34-sorprendeme.jpg)

**Pruébalo:** abre el juego y tócalo un par de veces.

**Commit:** `294b02d`

---

# Segunda tanda (mañana del 24)

## 35. El relator habla sin pisarse

Con **Relato por voz** activado, las frases ahora se dicen **enteras**: antes
casi todas quedaban cortadas por la siguiente. Solo la largada, una caída o el
ganador interrumpen. Y ya no lee los emojis («micrófono de estudio»).

**Pruébalo:** activa **Relato por voz** bajo la pantalla y larga.

**Commit:** `8c13613`


## 36. 🎢 Pista loca

La pista se vuelve un parque de diversiones: **vallas**, un **tirabuzón gigante**
(los caballos pasan de cabeza) y un **aro en llamas** que atraviesan en fila. La
cámara tiene planos propios para el rizo y el aro, y **Montado** sale de la
montura para seguirte de atrás mientras el mundo da vueltas. Funciona en todos
los mundos. Es solo imagen: el orden, los tiempos y la llegada son los mismos.

![El tirabuzón](docs/changelog/36-pista-loca.jpg)

![A través del aro de fuego](docs/changelog/36-aro-de-fuego.jpg)

**Pruébalo:** marca **🎢 Pista loca** (o toca **🎲 Sorpréndeme**) y larga.

**Commit:** `5fe7e91`

## 37. ⚙️ Menos botones a la vista

Nombres, sonido, música, relato, relator e imagen se guardan ahora en
**⚙️ Ajustes**: bajo la pantalla quedan solo **Largar**, las cámaras y ese botón.
En el panel, Pista loca, Locuras y Gran Premio van juntas en **Espectáculo**.

**Pruébalo:** toca **⚙️ Ajustes**.

**Commit:** `abeeb05`

## 38. ⚔️ Duelo final, estilo anime

Si a unos cien metros de la meta los punteros vienen pegados, **el tiempo casi
se detiene** y entran sus primeros planos en franjas diagonales, con líneas de
velocidad, su número y su nombre: «¡DUELO FINAL!», o «¡TODOS POR TODO!» si son
tres. Toque de clarín y a correr. Sale con la cámara **Director** (la de fábrica).

![Tres punteros en el duelo final](docs/changelog/38-duelo.jpg)

**Pruébalo:** larga con la cámara Director; no pasa en todas las carreras, solo
en las apretadas.

**Commit:** `d18101d`

## 39. 🦖 Un T-Rex suelto

Con **Pista loca**, en la curva final brota un **T-Rex de trece metros** que
persigue al pelotón: ruge, cada pisada levanta tierra y la cámara del director
tiembla mirando hacia atrás. No alcanza a nadie ni cambia nada: al llegar a la
recta final se planta y se queda mirando.

![El T-Rex persiguiendo al pelotón](docs/changelog/39-trex.jpg)

**Pruébalo:** marca **🎢 Pista loca**, deja la cámara **Director** y espera la
curva final.

**Commit:** `8f23e30`

## 40. ✨ Show de drones

Al premiar se atenúan las luces y **más de mil drones** despegan del césped:
escriben en el cielo el **nombre del ganador** y después se reagrupan en la
figura de su montura. Sale siempre, sin tocar nada.

![El nombre del ganador en el cielo](docs/changelog/40-drones.jpg)

![Y la figura de su montura](docs/changelog/40-drones-montura.jpg)

**Pruébalo:** corre una carrera y mira arriba del podio (en el teléfono, cierra
los resultados con ✕).

**Commit:** `1762986`

## 41. ⏱️ Tiempo bala en la meta

Apenas el ganador cruza el disco, **todo se congela**: entran las franjas de
cine y la cámara gira a su alrededor, con la pata en el aire y los terrones
suspendidos. Después la carrera sigue (y si fue por poco, viene la fotografía).
Sale con la cámara **Director**.

![El ganador, congelado en la meta](docs/changelog/41-tiempo-bala.jpg)

**Pruébalo:** larga con la cámara Director y espera la llegada.

**Commit:** `c53d4ac` (las franjas de cine se completaron en la revisión siguiente)

## 42. 👆 Mira alrededor con el dedo

**Arrastra la pantalla** (mouse o dedo) y la cámara gira alrededor de la
carrera en cualquier momento: para ver a los caballos de frente, mirar el podio
por detrás o, **Montado**, voltear la cabeza hacia la tribuna y los que vienen
atrás. Al soltar vuelve sola; doble clic la devuelve al instante.

![La carrera vista desde donde quieras](docs/changelog/42-mirar.jpg)

**Pruébalo:** durante la carrera, arrastra de lado sobre la pantalla.

**Commit:** `4119bab`

## 43. 🎯 ¿Qué está en juego?

Escribe lo que se sortea («paga el café», «presenta primero») y elige si le
toca al **ganador** o al **último**. Se anuncia al abrir la función, sale en
grande en los resultados y en «Copiar orden», viaja en el enlace y **los drones
lo escriben en el cielo** con el nombre de quien le tocó. En un Gran Premio se
define con la tabla final.

![Los drones: ELENA PAGA EL CAFÉ](docs/changelog/43-en-juego.jpg)

**Pruébalo:** bajo los participantes, abre **🎯 ¿Qué está en juego?** y larga.

**Commit:** `b9da0cf`

## 44. 🔧 Revisión: la Sala VAR en la pista loca

En la repetición de la **Sala VAR**, la cámara ahora sube con los caballos en
vallas y tirabuzón (antes se quedaba mirando el suelo), y arrastrar ya no gira
dos veces. También se corrigió que la cámara pudiera quedar recortada si se
interrumpía el tiempo bala.

**Pruébalo:** corre con **🎢 Pista loca**, entra a **🎥 Sala VAR** y lleva la
barra a los primeros segundos.

**Commit:** `8c2aac8`

## 45. 💀 Eliminación: el último se va

En **Gran Premio** hay una modalidad nueva: en cada carrera **el último queda
fuera** (los drones lo escriben en el cielo), la siguiente la corren solo los
que siguen, y así hasta que queda **un campeón**, con copa. Todos tienen la
misma probabilidad de ser el último en pie. Los números de mandil se reparten
de nuevo en cada carrera.

![Queda fuera](docs/changelog/45-eliminacion.jpg)

**Pruébalo:** marca **🏆 Gran Premio**, elige **💀 Eliminación** y larga.

**Commit:** `f64d8d0`

## 46. 🎨 Interfaz nueva: la gráfica de la transmisión

Mismo juego y mismo sorteo, con otra cara. Solo cambia la interfaz: no hay
mecánicas, mundos ni eventos nuevos.

**Qué cambia**

- **La escena gana espacio.** En el computador, el programa cabe sin desplazar
  (probado desde 1024×768); en carrera la pantalla ocupa toda la ventana.
- **Un sistema visual:** placas con esquinas cortadas, los colores de los
  mandiles, dos tipografías incluidas en el repositorio (Chakra Petch y Barlow),
  iconos SVG propios en vez de emojis y un tema distinto por cada mundo.
- **Mundos y monturas con miniaturas** hechas con el propio juego.
- **Participantes** con su número y color de mandil; pegar una lista sigue
  funcionando.
- **Un solo Largar**, con **Sorpréndeme** al lado.
- **Relator a la vista:** voz y estilo se eligen antes de largar y se recuerdan.
- **Lo avanzado** pasa a **Ajustes** y los sorteos anteriores a **Registros**.
- **Nombres en la pista** como mandiles que no se enciman; minimapa, pantalla
  gigante, video, postal y fotofinish con la misma gráfica.
- **Teclado y celular:** foco visible, zonas táctiles de 44 px, menos
  movimiento si el sistema lo pide, y **Largar** fijo abajo en el celular.

| Computador (1440×900) | Antes | Después |
| --- | --- | --- |
| Inicio | <img src="docs/changelog/46-antes-inicio-pc.jpg" width="420" alt="Inicio, antes"> | <img src="docs/changelog/46-despues-inicio-pc.jpg" width="420" alt="Inicio, después"> |
| Carrera | <img src="docs/changelog/46-antes-carrera-pc.jpg" width="420" alt="Carrera, antes"> | <img src="docs/changelog/46-despues-carrera-pc.jpg" width="420" alt="Carrera, después"> |
| Resultados | <img src="docs/changelog/46-antes-resultados-pc.jpg" width="420" alt="Resultados, antes"> | <img src="docs/changelog/46-despues-resultados-pc.jpg" width="420" alt="Resultados, después"> |

| Celular (390×844) | Antes | Después |
| --- | --- | --- |
| Inicio | <img src="docs/changelog/46-antes-inicio-cel.jpg" width="200" alt="Inicio, antes"> | <img src="docs/changelog/46-despues-inicio-cel.jpg" width="200" alt="Inicio, después"> |
| Carrera | <img src="docs/changelog/46-antes-carrera-cel.jpg" width="200" alt="Carrera, antes"> | <img src="docs/changelog/46-despues-carrera-cel.jpg" width="200" alt="Carrera, después"> |
| Resultados | <img src="docs/changelog/46-antes-resultados-cel.jpg" width="200" alt="Resultados, antes"> | <img src="docs/changelog/46-despues-resultados-cel.jpg" width="200" alt="Resultados, después"> |

![Cuatro mundos, cuatro ambientes](docs/changelog/46-mundos.jpg)

**Pruébalo:** abre el juego, cambia de mundo y toca **Largar**.

**Commits:** los que empiezan con `UI:` (`git log --grep '^UI'`).

---

## 47. 🎙️ El narrador, de nuevo

- **Voz neuronal en tu equipo** (Supertonic 2), opcional: se baja una sola vez
  con un botón que dice cuánto pesa, nunca sola; se puede cancelar y sigue donde
  quedó; largar no la espera. Ningún nombre sale del navegador. Cómo se eligió y sus licencias están en el
  [README](README.md#la-voz).
- **Cinco duplas** con voces distintas: un relator y un comentarista que le
  responde, cada uno con guion propio.
- **Relato según lo que se ve:** el guion sale de la semilla, se sintetiza por
  adelantado, sube de intensidad hacia la meta, corta el relleno cuando pasa algo
  importante y deja silencios. La música y el ambiente bajan mientras habla.
- **La cabina:** el personaje en la misma geometría facetada del juego, con la
  boca según el audio. También sale en el video descargado. Se puede ocultar.
- **La carrera no depende de nada de esto:** si la voz, la cabina, el audio o el
  video fallan, se llega igual al podio.

| Elegir relator | En carrera |
| --- | --- |
| <img src="docs/changelog/47-relator-pc.jpg" width="420" alt="El relator elegido en su cabina, junto a las opciones"> | <img src="docs/changelog/47-cabina-pc.jpg" width="420" alt="La cabina en la esquina durante la carrera"> |

<img src="docs/changelog/47-cabina-cel.jpg" width="220" alt="La cabina en un celular">

**Pruébalo:** elige un relator, toca **Escuchar muestra**, enciende **Relato por
voz** y **Largar**.

**Commits:** los que empiezan con `Relato` y `Cabina` (`git log --grep '^Relato\|^Cabina'`).

---

## 48. 🗣️ Cada voz en su lugar, desde la largada

- **Hombres con voz de hombre.** La voz del sistema elegía la mejor voz en
  español sin mirar el género: en Chrome, todos los relatores sonaban como mujer.
  Ahora cada personaje tiene género y se respeta en los dos motores.
- **Voces más claras:** otros estilos para Don Evaristo, el Profe Méndez, la
  Abuelita Norma y la doctora Ibis, sin bajar ni subir el tono al reproducir y
  con menos apuro al gritar.
- **Sin silencios al partir:** si la voz neuronal no alcanza a tener una frase,
  la dice la del sistema, y las primeras se preparan antes de largar.
- **Barra de preparación** junto a **Largar**, por etapas, hasta **Voz lista**;
  si falla, muestra la causa y **Reintentar**. Largar no espera.

---

## 49. 🔇 Fuera la voz neuronal

- El relato habla con la **voz del sistema**, del género de cada personaje y
  desde la largada. Se conservan la cabina, las cinco duplas y sus guiones.
- Ya no hay descarga, barra de preparación ni botones del modelo.
- Quien la había descargado recupera unos **289 MB**: al abrir el juego se borra
  su caché (solo esa). En memoria eran cerca de **1 GB** con la voz encendida.


---

## 50. ⚡ El mismo juego pidiendo menos al computador

Se ve y se juega igual. En un Mac M4 Pro, a 1280×800 y con 12 competidores:

- **La mitad de órdenes de dibujo** (2.000 → 1.000 en carrera): las piezas
  rígidas de monturas y escenografía se juntan, y en carrera el navegador
  ejecuta cerca de un 30 % menos de instrucciones.
- **30 cuadros por segundo cuando casi nada se mueve** (inicio y podio ya
  celebrado). La carrera sigue a 60, y en pantallas de 120 Hz no pasa de ahí.
- **Nada se dibuja** con la escena fuera de la vista, y con la pestaña oculta se
  pausan el sonido y la grabación.
