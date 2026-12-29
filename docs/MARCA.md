# Marca: icono e intro animada

Logo actual: "R gacela", elegido por Jhona el 16 de diciembre de 2026 entre tres propuestas. La R de RUNCITY es la cabeza de una gacela: el asta sube y se vuelve cuerno, la panza de la letra es el hocico y el hueco es el ojo. Reemplaza al icono A "Gacela en ruta" y a la intro "Opcion E", ambos de octubre de 2026.

## Paleta y tipografia

| Uso                                         | Color                 |
| ------------------------------------------- | --------------------- |
| Morado principal                            | `#7B1FA2`             |
| Morado brillante (ruta, brillo)             | `#A855F7`             |
| Morado claro                                | `#C084FC`             |
| Lila                                        | `#E9D5FF` y `#F3E8FF` |
| Fondo de marca (splash, intro, theme-color) | `#0C1322`             |
| Fondo profundo                              | `#070E1D`             |
| Acento GPS                                  | `#10B981`             |

La palabra RUNCITY es un dibujo propio (trazado, no una fuente). Titulares en Anton cursiva y textos en Archivo. Desde la version 0.8.4 los titulares Anton llevan 0.04em mas de espaciado entre letras que el diseno original (por ejemplo 0.03em en lugar de -0.01em) y sin tracking negativo, para que se lean mejor. Se probo Saira Semi Condensed en la 0.8.3 y se descarto. Ver tambien docs/PALETA.md.

## Logo

Los maestros estan en `assets/marca/` y son lo unico que se edita a mano:

| Archivo                | Uso                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------- |
| `logotipo.svg`         | Simbolo y palabra, para fondos oscuros. Cada trazo lleva su id                        |
| `simbolo-chico.svg`    | El simbolo con el ojo y el hueco de los cuernos mas abiertos, para 16 a 48 px         |
| `logotipo-apilado.svg` | Simbolo encima de la palabra. No lo regenera el script: revisarlo si cambia el dibujo |

El script genera el resto: `logotipo-claro.svg` (fondos claros), `logotipo-mono.svg` (una tinta), `simbolo.svg`, `icono.svg`, `fondo.svg` y `primer_plano.svg` (capas del icono adaptativo, lienzo 108 x 108 con zona segura de 66).

| Fondo        | R                               | UNCITY    |
| ------------ | ------------------------------- | --------- |
| Oscuro       | `#A855F7` (`#C084FC` en la app) | `#FFFFFF` |
| Claro        | `#7B1FA2` (`#7A20B6` en la app) | `#0C1322` |
| Icono morado | `#FFFFFF`                       | no lleva  |

El icono es plano: simbolo blanco sobre `#7B1FA2`, sin degradados, halos ni sombras. El monocromo (iconos tematicos de Android 13) es el mismo simbolo en una tinta. Por debajo de unos 20 px de alto se usa el simbolo solo, sin la palabra.

![Icono adaptativo: circulo, squircle, monocromo y splash](capturas/marca/icono-adaptativo.png)

### Archivos generados

| Plataforma | Archivo                                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| Android    | `res/drawable/ic_launcher_background.xml`, `ic_launcher_foreground.xml`, `ic_launcher_monochrome.xml` (VectorDrawable) |
| Android    | `res/mipmap-anydpi-v26/ic_launcher.xml` y `ic_launcher_round.xml` (adaptativo)                                         |
| Android    | `res/mipmap-{mdpi..xxxhdpi}/ic_launcher.png` y `ic_launcher_round.png` (Android 7)                                     |
| Android    | `res/drawable/splash_icono.xml` (icono del SplashScreen)                                                               |
| Android    | `core/ui` `intro/TrazosMarca.kt` (trazos del logo para Compose)                                                        |
| Play Store | `assets/marca/play_store_512.png`                                                                                      |
| Web        | `public/favicon.svg`, `favicon.ico`, `favicon-32.png`, `apple-touch-icon.png`                                          |
| Web        | `src/shared/ui/trazosMarca.ts` (trazos del logo para React)                                                            |
| Web (PWA)  | `public/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (los usa `manifest.webmanifest`)                        |

La notificacion de la carrera usa `ic_launcher_monochrome` como icono pequeno.

### Regenerar

Desde la raiz del repo, con Python 3, Pillow y Playwright (chromium):

```
python3 tools/marca/generar.py
```

Si se cambia el dibujo, editar `logotipo.svg` (y `simbolo-chico.svg`) y volver a correr el script: iconos y componentes salen de ahi. La intro tiene ademas sus zonas de trazado en `escena_F` y `LineaTiempoIntroE` (ver abajo), que hay que ajustar a mano y volver a exportar los videos.

## Intro "R gacela" (3,0 s)

La R se traza desde el suelo, el asta sube hasta cerrar el cuerno, se abre el ojo, la R se coloca como inicial y UNCITY sale corriendo detras con el lema LOJA · ECUADOR. Todo sobre `#0C1322`. Referencia exacta de tiempos, curvas y geometria: `escena_F` en `tools/marca/render_intro_opciones.py`.

![Cuadros clave de la intro R gacela](capturas/marca/intro-f.jpg)

| Plataforma | Implementacion                                                                                          | Peso   |
| ---------- | ------------------------------------------------------------------------------------------------------- | ------ |
| Android    | `app/src/main/res/raw/intro.mp4` (H.264 High 4.2, CRF 18, 1080 x 1920, 60 fps)                          | 151 KB |
| Android    | Compose Canvas en `core/ui` commonMain (`LineaTiempoIntroE`, `IntroMarcaE`), respaldo si falla el video | codigo |
| Web        | `apps/web/public/marca/intro.mp4` (H.264 Main 3.2, CRF 17, 720 x 1280, 60 fps)                          | 111 KB |
| Web        | `apps/web/public/marca/intro.webm` (VP9, CRF 30, 720 x 1280, respaldo)                                  | 101 KB |

Los nombres en codigo conservan la E de la intro anterior. `LineaTiempoIntroE` copia los tiempos de `escena_F`: se cambian las dos a la vez. El video cubre la pantalla y se recorta por los lados, por eso el logotipo mide 720 de los 1080 px: asi entra completo en telefonos 21:9.

Para volver a exportar los videos (requiere ademas `skia-python`, `numpy` y `ffmpeg`):

```
python3 tools/marca/render_intro_opciones.py F <carpeta>
```

Eso deja los cuadros PNG. Los MP4 se codifican con `-preset veryslow -g 60 -bf 0 -movflags +faststart -pix_fmt yuv420p`, color bt709, y el perfil y CRF de la tabla.

### Reproduccion fluida en web (0.9.12)

Como en las apps de streaming, el video se decodifica por hardware y nada compite con el mientras corre:

- El MP4 H.264 va primero en `index.html` (los moviles lo decodifican en la GPU; VP9 queda de respaldo). Se renderiza desde `escena_F` (skia, 1080 x 1920) y se codifica con `-profile:v main -level 3.2 -crf 17 -g 60 -bf 0 -movflags +faststart`: un cuadro clave por segundo, sin B-frames y el indice al principio, asi empieza en cuanto llegan los primeros bytes.
- `src/app/main.tsx` monta React enseguida, debajo de la intro, igual que Android (hasta el 29 de diciembre de 2026 esperaba al evento `runcity:intro-fin`; Lighthouse no veia contenido y no podia calcular el LCP). El service worker se registra 5 s despues del fin de la intro (`esperarFinIntro`), para que su descarga del modelo 3D y de los chunks no compita con la primera carga.
- La espera del primer cuadro sube de 1 s a 2,5 s (`ESPERA_PRIMER_CUADRO_MS`); antes en redes lentas la intro se cortaba antes de empezar. El tope de seguridad cuenta desde que empieza el video.
- Si el controlador no llegara a cargar, `esperarFinIntro` resuelve igual a los 7,5 s.

El primer y el ultimo cuadro son el fondo de marca `#0C1322`, igual que el SplashScreen, `windowBackground` y el theme-color de la web.

### Por que se cambio la intro A

- Corte entre splash e intro: el splash mostraba la gacela sobre `#0C1322` plano y la intro empezaba con un degradado violeta sin gacela; la gacela volvia recien a los 1,35 s.
- Tirones: la palabra se volvia a medir en cada cuadro de su entrada, el destello creaba un pincel nuevo por cuadro y la app se montaba durante la animacion en el hilo principal.
- Fuente: la intro dependia de la familia de titulares en Compose y, en web, de que la fuente del canvas ya estuviera cargada (si no, se dibujaba con Impact y saltaba a mitad).
- Web: `shadowBlur` en canvas es caro en moviles y la intro solo aparecia cuando ya habia cargado el bundle de React.

Un video se decodifica por hardware y se compone fuera del hilo principal, asi que lo que se ve es exactamente lo aprobado, en cualquier telefono.

### Cuando se muestra (regla comun Android y web)

La intro se ve cada vez que se abre la app:

- arranque en frio (proceso nuevo);
- volver a abrirla despues de salir con atras o de cerrarla desde recientes, aunque el proceso siga vivo y hayan pasado solo unos segundos (la actividad se crea de nuevo, sin estado guardado: siempre intro);
- traerla de segundo plano (inicio, recientes, notificacion) con la actividad todavia viva, si estuvo fuera al menos 30 s (`UMBRAL_AUSENCIA_MS`).

Si solo se trae de segundo plano tras menos de 30 s, o se rota la pantalla, no se repite: es un cambio rapido de app, no una apertura. (Hasta la v0.9.x la regla de 30 s se aplicaba tambien a las aperturas nuevas con el proceso vivo, y por eso al cerrar y reabrir rapido solo se veia el icono del splash.) Nunca se muestra con las animaciones del sistema desactivadas (Android: escala 0; web: `prefers-reduced-motion`).

### Android

En Android la intro no es un video: se dibuja en Compose Canvas (`IntroMarcaEAnimada`, en `core/ui` commonMain, reutilizable en iOS) con un solo reloj (`withFrameNanos`) guardado en un estado de punto flotante que solo lee la fase de dibujo, asi que no hay recomposicion por cuadro. La geometria (rutas, `PathMeasure.getSegment`, degradados, medicion de texto) se prepara una vez en `drawWithCache`; los halos son trazos concentricos en vez de `blur`. Las curvas de easing y los canales de tiempo son funciones puras en `LineaTiempoIntroE` (probadas en `LineaTiempoIntroETest`). Cada cuadro suma el delta real con tope de 100 ms, asi que un tiron no se come la animacion. Antes (v0.8.10 a v0.9.x) era un `AnimatedVectorDrawable` (`intro_marca.xml`), y antes un MP4.

1. `Theme.Gacelas.Arranque` (SplashScreen API) muestra el fondo `#0C1322` con el simbolo. El splash no se retiene: en el primer cuadro de la actividad ya corre la intro sobre el mismo `#0C1322` y `setOnExitAnimationListener` desvanece el simbolo del splash encima en 180 ms.
2. `MainActivity` decide en `onCreate` (y en cada `onStart` posterior) con `IntroArranque.alEntrar(ahora, escalaAnimaciones, aperturaNueva = savedInstanceState == null)`, y registra la salida en `onStop` con `IntroArranque.alSalir(ahora)`. El reloj es `SystemClock.elapsedRealtime()`. La regla pura es `IntroArranque.debeMostrar(ahora, ultimaSalida, escala)`.
3. `IntroAnimada` (`app/.../intro/IntroAnimada.kt`) pone una `ComposeView` a pantalla completa encima del contenido (`addContentView`, fondo `#0C1322`) con `IntroMarcaEAnimada`. El reloj de la animacion y el tope de seguridad arrancan en su primer dibujo real, no al crearla.

#### Causa del splash fijo de 5 s de la v0.8.9 (corregido en la v0.9.0)

En la v0.8.9 `GacelasRaiz` se componia en el primer cuadro y leia el contenedor de dependencias (Supabase, repositorios), que es `lazy` y se construye en segundo plano: el hilo principal quedaba esperando unos 5 s, el primer cuadro no salia y el splash seguia fijo. Mientras tanto vencia el tope de 3,7 s, que se contaba desde `onCreate`, asi que la intro se retiraba antes de verse. Ahora el primer cuadro es solo el fondo de marca con la intro, la app se monta cuando `GacelasApp.esperarContenedor()` termina, y el tope cuenta desde que la intro se dibuja. `MainActivity` y `GacelasApp` marcan `Trace` y registran en el log `Arranque` los tiempos (onCreate, inicio de la intro y app lista, en ms desde el inicio del proceso). 4. `IntroECuadrosTest` (Roborazzi) dibuja los cuadros t = 0,2, 0,7, 1,1, 1,5, 2,0, 2,5 y 3,0 s para revisarla sin telefono. 5. La intro no se corta porque la app este lista: termina cuando el reloj llega a 3,0 s o con un toque, y siempre sale con un fundido de 160 ms (`FUNDIDO_SALIDA_MS`). Hay un tope de seguridad de 4,2 s (`IntroArranque.TOPE_MS`). `ControlIntro` garantiza que el fin ocurra una sola vez. 6. La app (`GacelasRaiz`) se monta enseguida, debajo de la intro: el trabajo del hilo principal no frena la animacion. La preparacion del mapa sin conexion se aplaza 3 s. No hay nada que precargar: es codigo dentro del APK. 7. `app/src/main/baseline-prof.txt` con `androidx.profileinstaller` sigue compilando AOT el arranque y la primera pantalla.

iOS todavia no muestra la intro. Para hacerlo, `MainViewController` puede reproducir `public/marca/intro.mp4` con `AVPlayerLayer` y la misma regla de `IntroArranque` (codigo comun en `core/ui`).

#### Reproduccion fluida en Android (0.9.12 y 0.9.13)

Desde la 0.9.12 la intro de Android vuelve a ser un video, reproducido como lo hacen las apps de streaming: decodificacion por hardware y nada pesado en el hilo principal mientras corre.

- `app/src/main/res/raw/intro.mp4`: renderizado desde `escena_F` (skia, 1080 x 1920) y codificado en H.264 High 4.2, 60 fps, CRF 18, sin B-frames, un cuadro clave por segundo y `faststart` (151 KB; el de la intro anterior pesaba 396 KB).
- `IntroVideo` (en `IntroAnimada.kt`) usa el `MediaPlayer` del sistema (MediaCodec) sobre un `SurfaceView`: el video se compone en una capa propia del sistema, no en el arbol de Compose. Se prepara al crear la intro y arranca en el primer dibujo, cuando la superficie ya existe; una tapa del color de marca se retira con `MEDIA_INFO_VIDEO_RENDERING_START`, asi no hay cuadro negro.
- En la 0.9.12 se uso ExoPlayer (media3): el APK paso de 51,8 MB a 55,1 MB y supero el limite de 50 MiB (52.428.800 bytes) del bucket `app-releases`, asi que la 0.9.12 no se pudo publicar en `latest.json`. La 0.9.13 vuelve al reproductor del sistema y a un video mas liviano (APK de 52,28 MB, unos 150 KB por debajo del limite). Antes de agregar dependencias o recursos grandes hay que liberar espacio en el APK.
- `MainActivity` no monta la app hasta que la intro termina (`snapshotFlow { intro.value }.first { !it }`, despues de `esperarContenedor`): durante los 3 s no hay composicion de la app, mapa ni escena 3D.
- Si el reproductor da error o no se puede crear, la intro cae al dibujo Compose Canvas (`IntroMarcaEAnimada`) con las mismas reglas de tope y toque para saltar.

`core/ui/.../ui/intro/Marca.kt` guarda la paleta y convierte los trazos de `TrazosMarca.kt` en `Path`.

#### Causa del fallo de la v0.8.1 (corregido en la v0.8.2)

- Solo salia la primera vez: la regla usaba una bandera por proceso (`mostradaEnProceso`). Al salir con atras Android conserva el proceso, asi que al reabrir la bandera seguia activa.
- Pantalla oscura un buen rato: la intro se componia en el mismo cuadro que toda la app. Ademas `windowBackground` (`#111827`) no coincidia con el splash (`#0C1322`).

### Web

La intro es un `<video autoplay muted playsinline preload="auto">` en `index.html`, fuera de React, dentro de `#intro` (fondo `#0C1322`, `object-fit: cover`, `data-testid="intro-animada"`), con WebM VP9 y MP4 de respaldo (`preload="auto"`). Se ve antes de que cargue el bundle de la app.

- Un script en linea en `index.html` aplica la misma regla que `debeMostrarIntro` (`src/shared/lib/intro.ts`): se muestra al abrir salvo si se salio hace menos de 30 s, y nunca con `prefers-reduced-motion: reduce`. `localStorage`, clave `gacelas.intro.vista`, guarda el instante de la ultima salida.
- `src/shared/lib/introVideo.ts` (`iniciarIntroVideo`, cargado por su propia entrada diminuta `src/app/introArranque.ts`, antes y sin esperar a `main.tsx`) la oculta al terminar (`ended`), con clic, toque o cualquier tecla, si el video falla, si no hay primer cuadro en 1 s (fallback, por ejemplo autoplay bloqueado) o por un tope de 4,5 s (duracion + 1,5 s); y la repite al volver a la pestana tras 30 s o mas fuera (`visibilitychange`, `pagehide`).
- La app carga debajo mientras tanto.

## Logo dentro de la app

Todas las pantallas dibujan el logotipo como vector, con los trazos generados, y ninguna escribe RUNCITY con una fuente al lado del icono:

- Android: `LogotipoRuncity(alto)` y `MarcaGacelasA` (logotipo y subtitulo), en core/ui `components/LogotipoRuncity.kt`. Se usan en la barra superior, `MarcaGacelas`, la cabecera de acceso (`MarcaC4`), el modal de actualizacion, el dialogo Acerca de e `InicioComun` (iOS).
- Web: `LogotipoRuncity` y `LogoGacelas` (logotipo y subtitulo), en `src/shared/ui/LogoGacelas.tsx`. Se usan en la portada, bienvenida, inicio de sesion, registro, documentos legales y acceso del panel.
- El logotipo sigue el modo claro u oscuro. `sobreOscuro` fija los colores claros donde el fondo es siempre oscuro: el mapa de bienvenida e inicio de sesion, y el acceso del panel.
- Imagenes de compartir: `compartir_logo.png` (Android) y `public/marca/logo-compartir.png` (web), con el icono. Estas imagenes si escriben RUNCITY con la fuente de titulares.
- Tarjeta Open Graph `public/og-default.png` (1200 x 630): logotipo sobre el fondo de marca.
- Las plantillas de correo (`supabase/templates`) no llevan logo grafico.

Todo sale de `python3 tools/marca/generar.py`.

## Movimiento

Fuente unica: `core/ui/.../movimiento/MovimientoC2.kt` (Android e iOS) y
`apps/web/src/shared/lib/movimiento.ts` + variables `--mov-*` de `index.css` (web).

| Token          | Valor          | Uso                                                                      |
| -------------- | -------------- | ------------------------------------------------------------------------ |
| CORTO          | 150 ms         | pulsacion, salida de hojas y avisos, cambio de color de chips y pestanas |
| MEDIO          | 250 ms         | entrada de pantallas, hojas, dialogos y avisos; escalonados              |
| LARGO          | 350 ms         | latido de la cuenta regresiva                                            |
| ESCALON        | 45 ms (tope 6) | retraso entre elementos de una lista o secciones de Inicio               |
| CONTEO         | 900 ms         | cifras que cuentan y barras que se llenan                                |
| ESCALA_PULSADO | 0,96           | botones, FAB, pestanas, chips y tarjetas pulsables                       |

- Curvas: Entrar `cubic-bezier(0.2, 0, 0, 1)`, Salir `cubic-bezier(0.3, 0, 1, 1)`.
- Navegacion: avanzar entra desde la derecha un 8 % con fundido; volver es el espejo; entre
  pestanas solo fundido (la barra inferior no se mueve). Web: fundido de 250 ms sin desmontar.
- Hojas C2: velo que se funde al 60 % y hoja que sube 96 dp; al cerrar baja en 150 ms sin
  semantica y con un escudo que evita una segunda pulsacion.
- Resumen de carrera: cifras que cuentan desde 0, tarjetas escalonadas y destello de confeti
  morado y menta (1,2 s, no bloquea toques).
- Cifras de estadisticas (Inicio, Perfil, resumen, panel de administracion): cuentan desde 0 con
  `CifraTextoAnimada` / `textoContado` (Android) y `Contador` / `CifraTexto` (web). Conservan el
  formato ya calculado (unidades, decimales, coma) y no animan tiempos ni ritmos (`5:30`) ni millares.
- Distancia de la carrera en curso: los digitos que cambian ruedan hacia arriba (`CifraRodanteC2` en
  Android, `CifraRodante` en web); el tiempo y el ritmo no se animan.
- Cuenta regresiva a cronometro: al cerrar desde el "¡YA!", el morado sigue un instante sobre la
  carrera y el tiempo vuela desde el centro hasta su sitio en la hoja en 450 ms
  (`PuenteCronometroC2`, `shared/lib/puenteCronometro.ts`).
- Seguir / Siguiendo: el + se vuelve visto con un rebote y el texto cambia con un fundido corto
  (`EtiquetaSeguirC2`, `EtiquetaSeguir`). El boton no cambia de ancho en web (ancho minimo).
- Terminar carrera: mantener presionado 1,2 s termina y guarda sin el aviso, con un relleno que
  crece y vibracion al completar; el toque corto sigue abriendo el aviso (`mantenerParaConfirmar`,
  `useMantener`).
- Listas (rutas, feed, eventos, clubes, notificaciones, actividades, ranking, logros): entrada
  escalonada. En Android, `entradaLista` anima solo los primeros elementos para que un scroll no
  los haga reaparecer; en web, clase `mov-escalon` con `style="--i: n"` (`estiloEscalon`).
- Anillos y barras de progreso se llenan al aparecer y animan sus cambios; las barras verticales
  de los graficos web crecen desde la base (`mov-barra-v`).
- Pestana activa: el icono rebota (`reboteActivo` / `mov-icono-activo`). El punto de notificaciones
  sin leer late (`HaloLatido` / `mov-latido`) y la llama de racha parpadea (`llamaC2` / `mov-llama`).
- Celebraciones: confeti al batir un record, al subir la racha y al abrir un logro conseguido
  (`DestelloEncima` en Android, `Confeti` en web); la medalla rebota (`mov-pop`).
- Dialogos web: salida animada de 150 ms (`useSalidaAnimada`); hojas de compartir y de reportar
  incidente suben 96 px al abrir. Tarjetas pulsables web se elevan 2 px con el puntero.
- "Quitar animaciones" (Android) y `prefers-reduced-motion` (web): todo aparece en su estado final.
- Videos de referencia: `docs/capturas/animaciones/` (fotogramas Robolectric cada 16 ms, a
  media velocidad).

## Pruebas

| Prueba                             | Que verifica                                                                                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/ui` `IntroArranqueTest`      | arranque en frio, regla de 30 s, ciclo salir y volver, animaciones desactivadas, saltar, duracion, tope de 4,2 s                                   |
| `app` `IntroMarcaTest` (Roborazzi) | `ControlIntro` (un solo fin), duracion de 3,0 s y tope, cuadros de la intro, no se corta a mitad, salto con toque y fundido, fondo igual al splash |
| web `introVideo.test.ts`           | regla de 30 s, fin por `ended`, salto con clic y tecla, fallback sin primer cuadro y por error, tope de seguridad                                  |
| web `e2e/intro.spec.ts`            | aparece sobre `#0C1322`, se salta, no reaparece al recargar enseguida, termina sola, fallback sin video, movimiento reducido, manifest e iconos    |

Los demas e2e dan la intro por vista (`e2e/ayuda.ts`). Capturas de Roborazzi: `./gradlew :app:testDebugUnitTest --tests '*IntroMarca*' -Proborazzi.test.record=true -Pgacelas.shots=<carpeta>`.
