# Supabase, Google y Maps en Gacelas

Este documento explica como estan conectadas la app web (`apps/web`) y la app Android (`apps/android`) a Supabase, como se aplican las migraciones y que hay que configurar en Google Cloud.

Proyecto: `yampnicdjlmimeoqmowb` (`https://yampnicdjlmimeoqmowb.supabase.co`, region us-east-1).

## Esquema

Las migraciones estan en `backend/migrations` y se aplican en orden:

| Archivo                  | Contenido                                                                                 |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| `001_initial_schema.sql` | PostGIS, `profiles`, `activities`, `track_points`, RLS basico y triggers de `updated_at`. |
| `002_app_data.sql`       | Datos que guardan las apps, RLS completo, trigger de alta e indices.                      |
| `003_seed_loja.sql`      | Rutas y eventos de ejemplo en Loja (mismos id que los datos de ejemplo de las apps).      |

Tablas del esquema `public`:

| Tabla                          | Para que sirve                                                                                                                      | Clave                              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `profiles`                     | Perfil (nombre, usuario, bio, ubicacion, edad, genero, foto). Se crea al registrarse.                                               | `id` = `auth.users.id`             |
| `user_settings`                | Ajustes. `visibility`, `hide_home`, `home_radius_m` y `precise_location` son columnas (las usa RLS); el resto va en `prefs` (JSON). | `user_id`                          |
| `follows`                      | Quien sigue a quien. Define la visibilidad "seguidores".                                                                            | `follower_id, following_id`        |
| `activities`                   | Carreras: titulo, nota, tiempos, distancia, ritmo, desnivel, `splits` (JSON) y `public_points`.                                     | `id`, unica `(user_id, client_id)` |
| `activity_tracks`              | Recorrido GPS completo (JSON). Solo lo ve el dueno.                                                                                 | `activity_id`                      |
| `track_points`                 | Puntos en PostGIS (de la migracion 001; reservado para consultas espaciales).                                                       | `id`                               |
| `routes`                       | Rutas publicas y propias, con su trazado (`path`).                                                                                  | `id` (texto)                       |
| `saved_routes`                 | Rutas guardadas por cada usuario.                                                                                                   | `user_id, route_id`                |
| `post_likes` y `post_comments` | Me gusta y comentarios del feed. `post_id` es texto (actividad o publicacion de ejemplo).                                           |                                    |
| `events` y `event_rsvps`       | Eventos (ejemplo y creados por usuarios) e inscripciones.                                                                           | `id` (texto)                       |
| `notifications`                | Avisos del usuario. Las crea el servidor (por ejemplo la bienvenida).                                                               | `id`                               |

`client_id` es el id que genera la app al guardar una carrera; asi la misma carrera subida dos veces (por ejemplo desde la cola sin conexion) no se duplica.

Funciones y triggers:

- `handle_new_user` (trigger `on_auth_user_created` sobre `auth.users`): crea el perfil, los ajustes por defecto (visibilidad "seguidores", ocultar casa con 300 m) y un aviso de bienvenida. Sirve para registro con correo y con Google.
- `fuzz_track` (trigger sobre `activity_tracks`): calcula `activities.public_points` quitando los puntos que estan dentro del radio de casa alrededor del punto de salida, si el usuario tiene activado "ocultar casa".
- `can_view_user(owner)`: dice si el usuario actual puede ver el contenido de `owner` segun su visibilidad (publico, seguidores o privado).
- `event_participants(eid)`: inscritos de un evento (base mas inscripciones), visible para todos.

## RLS

Todas las tablas tienen Row Level Security activo.

- Cada usuario lee y escribe solo sus filas en `user_settings`, `activity_tracks`, `saved_routes`, `event_rsvps`, `notifications`, y crea o borra solo sus `post_likes`, `post_comments`, `routes` y `events`.
- `activities`: el dueno ve todas las suyas. Los demas solo ven las marcadas como publicas y solo si `can_view_user` lo permite (perfil publico, o seguidores que lo siguen). El recorrido completo nunca es publico: los demas ven `public_points`, sin la zona de casa.
- `profiles`: lectura publica (nombre y usuario para el feed); cada uno edita solo el suyo.
- `routes` publicas y `events`: lectura publica (sin sesion tambien).
- `post_likes` y `post_comments`: lectura para usuarios con sesion.
- `incidentes_publicos`: desde la migracion 063 es `security_invoker` y lee de `seguridad.incidentes_publicos_filas()`, una funcion SECURITY DEFINER con la proyeccion anonima. Asi cualquiera puede leer los incidentes recientes sin datos personales, pero nadie puede cambiarlos ni borrarlos por la vista. Antes la vista corria con los permisos de `postgres` y era actualizable.
- `spatial_ref_sys` (la crea PostGIS en `public`): desde la migracion 062 tiene RLS con una sola politica de lectura y anon y authenticated no pueden escribir en ella. PostGIS la lee con el rol de quien consulta, por eso la lectura sigue abierta. En la imagen `supabase/postgres` del CI la tabla es de `supabase_admin` y `postgres` no puede cambiarla, asi que 062 solo deja un WARNING; en el proyecto real puede pasar lo mismo. Si aparece ese WARNING, el aviso `rls_disabled_in_public` del asesor de seguridad sigue abierto: hay que pedir a soporte de Supabase que activen RLS en esa tabla y quiten la escritura a anon y authenticated.

## Esquemas por contexto (F7)

Desde la migración `033_mover_tablas_contexto.sql` cada tabla vive en el esquema de su contexto acotado: `identidad`, `legal`, `actividad`, `rutas`, `envivo`, `seguridad`, `comunidad`, `eventos`, `logros`, `moderacion`, `avisos` y `admin`. `kernel.propiedad_tablas` dice a qué contexto pertenece cada tabla y dónde está (`esquema_actual`).

- En `public` queda una vista con el mismo nombre y columnas (`security_invoker = true`). Las apps y PostgREST siguen usando `public.<tabla>` para leer y escribir. RLS se aplica en la tabla con el rol de quien consulta.
- Las tablas de la publicación `supabase_realtime` (`activities`, `follows`, `post_likes`, `post_comments`, `post_reposts`, `live_sessions`, `club_posts` y `runner_positions`) siguen en `public`, porque Realtime no emite cambios sobre vistas. Están en `kernel.tablas_en_public` con su motivo.
- Una migración que agregue columnas a una tabla movida debe recrear su vista en `public`. `TRUNCATE`, `ALTER TABLE` y `DISABLE TRIGGER` van contra `<contexto>.<tabla>`.
- Reversión: `supabase/rollback/033_mover_tablas_contexto.down.sql`. Decisión completa en [ADR 005](adr/005-tablas-por-contexto.md).

## Aplicar migraciones

Desde esta maquina los puertos de Postgres (5432 y 6543) pueden estar bloqueados, asi que se usa la Management API por HTTPS con un token personal (`SUPABASE_ACCESS_TOKEN` en `backend/.env`):

```bash
scripts/sb-query.sh backend/migrations/002_app_data.sql
echo "select tablename from pg_tables where schemaname = 'public'" | scripts/sb-query.sh -
```

Tambien se puede pegar cada archivo en el SQL Editor del panel de Supabase, en orden. Las migraciones no son idempotentes: aplica cada una una sola vez.

Prueba de humo contra el proyecto real (crea un usuario de prueba, prueba RLS y lo borra):

```bash
cd apps/web && pnpm smoke:supabase
```

## Contenido de demostracion (038)

`supabase/migrations/038_contenido_demo_loja.sql` deja informacion visible en Rutas, Comunidad, Grupos y Eventos de web y Android:

- 8 corredores de demostracion (`*@demo.runcity.app`, `raw_app_meta_data.demo = true`). No pueden iniciar sesion: no tienen contrasena y estan bloqueados hasta 2999.
- 3 comunidades (Loja Runners, Trail Podocarpus, Corredores UTPL) y 5 grupos con punto de encuentro, dias, hora, nivel y ritmo, sus miembros y 10 publicaciones.
- 6 eventos futuros enlazados a grupos y rutas oficiales. Las fechas se calculan al aplicar la migracion (proximo sabado, domingo, martes y las semanas siguientes).
- 16 carreras publicas con el trazado real de las rutas de Loja (feed), me gusta y comentarios.
- Resenas, me gusta y corridas de rutas para las metricas de uso, y seguimientos entre los corredores de demostracion. No toca cuentas reales.

Es idempotente. Para quitarlo: `scripts/sb-query.sh supabase/rollback/038_contenido_demo_loja.down.sql`. Si los eventos quedan en el pasado, se borran con `delete from eventos.events where id like 'demo-ev-%'` y se vuelve a aplicar la migracion.

## Boton SOS (039)

`supabase/migrations/039_sos.sql` crea `seguridad.sos_alertas` y cuatro funciones:

| Funcion                        | Quien         | Que hace                                                                                  |
| ------------------------------ | ------------- | ----------------------------------------------------------------------------------------- |
| `sos_iniciar(lat, lng)`        | authenticated | Cierra alertas abiertas del usuario y crea una nueva; devuelve su id (el enlace privado). |
| `sos_enviar(alerta, lat, lng)` | authenticated | Guarda la ultima posicion (maximo 720 puntos).                                            |
| `sos_terminar(alerta)`         | authenticated | Cierra la alerta: el enlace deja de mostrar la ubicacion.                                 |
| `sos_ver(alerta)`              | anon          | Nombre, estado y ultima posicion para la pagina publica `/sos/:id`.                       |

Durante un SOS la zona de casa no se oculta (es una emergencia). Las alertas sin posiciones en 2 h se cierran solas (`sos_cerrar_inactivas`, cada 15 min con pg_cron). La tabla no tiene politicas de escritura: solo escriben las funciones.

## Rediseno web (040)

`supabase/migrations/040_rediseno_web.sql` agrega lo que la web redisenada necesita para no mostrar cifras inventadas. Es aditiva e idempotente.

| Objeto                                   | Para que                                                                                                                                 |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `identidad.user_settings.weekly_goal_km` | La unica meta semanal de Inicio, en km (1 a 500, por defecto 25). La vista `public.user_settings` la expone.                             |
| `eventos.reprogramar_eventos_demo()`     | Mueve semanas hacia adelante los eventos de ejemplo (`demo-ev-*` y los del seed sin autor) que quedaron en el pasado. pg_cron diario.    |
| `public.seguridad_rutas()`               | Nivel de seguridad de cada ruta publica para la hora actual y reportes de 7 y 30 dias. `puntaje` es null mientras no haya datos ECU 911. |
| `public.km_grupos(p_semanas)`            | Km por club y semana, solo agregados (sin datos de cada miembro).                                                                        |
| `eventos.event_results`                  | Resultados de un evento (posicion, tiempo, distancia). Lectura si el evento esta publicado; escribe solo el organizador.                 |
| `public.resumen_seguridad_zona()`        | Mes y conteos ECU 911 por servicio y reportes de corredores de los ultimos 7 dias, para "Seguridad en tu zona".                          |

Mientras `seguridad.incidentes_agregados` siga vacia, la web muestra el nivel y los reportes reales y nunca un puntaje de 0 a 100.

## Metricas de carrera (046)

`supabase/migrations/046_metricas_carrera.sql` deja de fiarse de la distancia, la duracion, el ritmo y el desnivel que manda el cliente. No cambia el orden de la subida (primero `activities`, despues `activity_tracks`) y no rechaza el INSERT.

| Que                       | Regla                                                                                                                                                                                                                                        |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Distancia y duracion      | Se recalculan con PostGIS a partir de `activity_tracks.points` (`lat`/`lng` y `tiempoMs` o `t` en milisegundos). Un tramo a mas de 12 m/s no suma.                                                                                           |
| Verificada                | Al menos 100 m filtrados, media de hasta 8 m/s si hay 200 m o mas (12 m/s por debajo) y duracion entre 1 s y 36 h. El tope es el mismo para bici y para el resto: el tipo lo elige el cliente.                                               |
| Si no hay track           | La fila se guarda con las cifras del cliente y `verificada` en false. `reporte_personal` las sigue viendo. Las apps, al bajar la fila, las leen como 0 km para que no sumen en retos ni rankings. Lo enviado queda en `metricas_cliente`.    |
| Si el track no es creible | Distancia, duracion y desnivel quedan en 0 y `verificada` en false.                                                                                                                                                                          |
| Quien filtra              | El feed (cifras y `autor_km`), `km_grupos`, las rachas y los logros (`user_achievements`). Las apps, al leer la fila, no suman una carrera con `verificada` en false.                                                                        |
| Historicas                | Las que ya tienen track se recalculan. Las de demostracion (`demo-%` / `da000000-%`) reconstruyen el track desde `public_points`. El resto queda no verificado y no entra en rankings ni en logros; la cifra original se conserva.           |
| Logros                    | Catalogo unico de 26 logros (`logros.catalogo_logros`, migracion 049, ver `docs/LOGROS-UNIFICADOS.md`). El servidor concede y valida los 26 solo con carreras verificadas; las rachas usan la racha calculada solo con carreras verificadas. |

Las calorias no estan en la tabla: la app las estima con los km ya corregidos. Los parciales (`splits`) se guardan como los mando el cliente.

Aplicar una sola vez, con el token de `backend/.env`:

```bash
scripts/sb-query.sh supabase/migrations/046_metricas_carrera.sql
```

Para revertir: `scripts/sb-query.sh supabase/rollback/046_metricas_carrera.down.sql`.

## Variables de entorno

| Archivo                         | Variable                                                                                        | Uso                                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `apps/web/.env.local`           | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`                                                   | Cliente supabase-js. Sin ellas la web guarda todo en el navegador.                        |
| `apps/web/.env.local`           | `VITE_GOOGLE_MAPS_API_KEY`                                                                      | Google Maps en buscador de rutas, navegacion y carrera. Sin ella se usa el mapa dibujado. |
| `apps/web/.env.local`           | `VITE_GOOGLE_OAUTH_CLIENT_ID`                                                                   | Referencia; el login con Google va por Supabase.                                          |
| `apps/android/local.properties` | `SUPABASE_URL`, `SUPABASE_ANON_KEY`                                                             | Cliente supabase-kt (BuildConfig). Sin ellas la app funciona solo en el telefono.         |
| `apps/android/local.properties` | `GOOGLE_WEB_CLIENT_ID`                                                                          | Credential Manager pide el ID token para este cliente web.                                |
| `apps/android/local.properties` | (ninguna)                                                                                       | Android usa MapLibre con OpenStreetMap, sin clave.                                        |
| `backend/.env`                  | `SUPABASE_ACCESS_TOKEN`, `DATABASE_URL`, `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` | Migraciones y configuracion; nunca van en las apps.                                       |

Ninguno de estos archivos se sube al repositorio. Las plantillas sin valores son `apps/web/.env.example`, `apps/android/local.properties.example` y `backend/.env.example`. Las pruebas e2e usan `apps/web/.env.e2e`, que apunta a un Supabase falso.

## Como funcionan las apps

- Web: `src/data/supabaseRepos.ts` implementa las mismas interfaces que los repositorios locales. Las carreras se guardan primero en el navegador y entran a una cola (`gacelas:carreras-pendientes`) que se sube cuando hay conexion. Las rutas protegidas usan la sesion de Supabase (supabase-js la guarda y la renueva).
- Android: `data/remoto` tiene `SupabaseBackend` (supabase-kt: auth y postgrest) y los repositorios remotos. DataStore es la cache: se escribe primero en el telefono y luego en el servidor; al abrir sesion se descarga todo. Las carreras sin conexion quedan en `carreras_pendientes`.
- Realtime no se usa todavia.

## Login con Google

### 1. Pantalla de consentimiento

En Google Cloud (proyecto `active-landing-511100-c8`), Google Auth Platform: tipo Externa, nombre "Gacelas" y tu correo. Mientras este en modo de prueba, solo pueden entrar los usuarios de prueba que agregues ahi.

### 2. Cliente web (ya creado)

Tipo "Aplicacion web":

- URI de redireccionamiento autorizado: `https://yampnicdjlmimeoqmowb.supabase.co/auth/v1/callback`
- Origenes de JavaScript: `http://localhost:5173` y la URL donde publiques la web.

### 3. Activar Google en Supabase

Authentication, Sign In / Providers, Google: activar, pegar el Client ID y el Client Secret del cliente web y guardar. En "Authorized Client IDs" deja tambien el Client ID web (Android lo usa para el ID token).

Authentication, URL Configuration:

- Site URL: la URL publica de la web (por ahora `http://localhost:5173`).
- Redirect URLs: `http://localhost:5173/**` y `https://TU-DOMINIO/**`. La web vuelve a `/inicio` despues de Google y a `/nueva-contrasena` desde el correo de recuperacion.

### 4. Cliente Android

En el mismo proyecto de Google Cloud crea un cliente OAuth de tipo Android:

- Nombre del paquete: `com.gacelas`
- Huella SHA-1 del certificado de firma.

La huella del keystore de depuracion se obtiene asi:

```bash
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android
```

Solo una huella puede publicar una actualizacion:

```text
Publicacion (v0.9.18 en adelante):
SHA-1: 19:85:26:6B:79:BB:75:61:1C:AB:96:19:F7:E4:65:08:1C:CC:C2:7F

Anteriores, ya no se publican con ellas:
v0.9.12 a v0.9.17: F1:A2:7B:EE:15:19:B9:5D:DB:88:AD:77:4F:5E:0E:08:5F:9F:45:D1 (keystore perdido)
v0.9.8 a v0.9.11:  23:CF:7D:D7:5A:19:B1:54:13:99:38:AD:62:61:DE:AA:BE:DC:23:F9
```

El keystore de publicacion no esta en el repositorio. En la computadora de Jhona esta en
`C:\Users\ASUS\Documents\Gacelas-firma-android\runcity-publicacion.keystore`, con un `LEEME.md` al lado
(alias, contrasenas y huellas). `scripts/publicar-android.sh` firma el APK release con ese archivo.
No se copia encima de `~/.android/debug.keystore`. La SHA-1 debe estar registrada en Google Cloud
(cliente OAuth Android, paquete `com.gacelas`) para que funcione el inicio de sesion con Google.

Android no instala un APK encima de otro si el certificado cambia. Publicar con `23:CF` encima de una app firmada con `F1:A2` (o al reves) falla con `INSTALL_FAILED_UPDATE_INCOMPATIBLE`. En el telefono el mensaje suele ser solo que la app no se instalo. El detalle esta en `docs/REGRESIONES.md` (2026-11-13).

Antes de publicar un APK, `local.properties` debe tener `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `GOOGLE_WEB_CLIENT_ID`; Gradle avisa si faltan y `-Pgacelas.release=true` hace fallar la compilacion.

Las SHA-1 de Google se listan en `apps/android/gradle.properties` (`gacelas.firmasGoogle`). La de publicacion va aparte (`gacelas.firmaPublicacion`) y `-Pgacelas.release=true` falla si el `debug.keystore` no es exactamente esa. La regresion de v0.8.0 por una firma no registrada en Google esta en `docs/REGRESIONES.md`.

Cada computadora tiene su propio keystore de depuracion. Publica solo con el keystore cuya huella es `19:85:...:7F`. Si compilas en otra PC, no subas ese APK como actualizacion: o no se instala, o deja a los demas telefonos sin poder actualizar.

El cliente Android no lleva secreto ni se configura en Supabase: la app pide el ID token con `GOOGLE_WEB_CLIENT_ID` (el cliente web) y Google lo emite solo si el paquete y la SHA-1 coinciden con un cliente Android del mismo proyecto.

## Google Maps

La clave "Gacelas Maps" solo la usa la web (`VITE_GOOGLE_MAPS_API_KEY`), y va dentro del JavaScript que descarga el navegador: cualquiera puede verla, asi que lo que la protege son sus restricciones. Android usa MapLibre y no necesita clave; la direccion aproximada sale de Nominatim en la web y del Geocoder del telefono en Android. En Google Cloud la clave debe quedar con restriccion de aplicacion "Sitios web" (los dominios publicados de la web y `http://localhost:5173/*` para desarrollo) y restriccion de API solo a Maps JavaScript API. El estilo oscuro sigue `docs/DESIGN.md` (carreteras #374151, parques #064E3B, agua #1E3A8A y trazado naranja #F59E0B).
