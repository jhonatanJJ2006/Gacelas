# Panel de administración

El panel vive en la app web, en la ruta `/admin`. Usa la misma sesión de Supabase que la app y solo deja entrar a cuentas con rol `admin` en la tabla `user_roles` (migración 020). Las políticas RLS y las funciones `admin_*` vuelven a comprobar el rol en el servidor, así que ocultar el panel en el cliente no es la única protección.

Para entrar desde la web: Ajustes, sección Cuenta, fila "Panel de administración". La fila solo aparece si `is_admin()` devuelve verdadero para la sesión (`esAdminActual` en `contexts/admin/infrastructure/fuentes.ts`), igual que la fila de Ajustes en Android.

## Diseño Escenario y navegación

El panel usa la propuesta 1 "Escenario" (oscuro, con tokens de tema para el modo claro) y el navbar B colapsable.

Desde diciembre de 2026 el contenido de las secciones sigue el diseño "Espejo": la misma paleta C2 y la misma tipografía que la app del corredor (Anton en cursiva para títulos y cifras, Archivo en textos), cifras en formato es-EC como el panel móvil (2.418 y 6.120,4), tarjetas destacadas con degradado violeta y esquina inferior derecha cortada, y el rojo reservado para SOS y prioridad alta. Los estilos están al final de `escenario.css` y solo se aplican dentro de `.adm-main`, así que la navegación conserva sus tokens. Las reglas sin condición usan tokens y valen en los dos temas. Los colores fijos del diseño oscuro (degradados, fondo de campos, bordes blancos al 7 %) solo se aplican en tema oscuro; en tema claro la tarjeta destacada usa `--realce-primario` y la de SOS `--realce-peligro`. El Resumen es una vista ligera: aviso de SOS, casos por revisar, Loja ahora con el mapa real, cuatro cifras y tres tarjetas; el detalle vive en la sección de cada dominio.

- Web: riel de 96 px con globo de etiqueta que solo aparece con hover o foco de teclado en cada ítem (nunca fijo, tampoco en la sección activa) e insignias sobre el icono; se expande a 248 px con etiquetas, avatar y buscador (Ctrl K). El estado se guarda en `localStorage` (`runcity.admin.nav.colapsado`). Con menos de 1024 px pasa a una barra inferior con burbuja morada que salta a la sección activa; en el panel la barra muestra cuatro destinos y un botón "Más" que abre un diálogo con el resto (`principalesMovil` en `NavColapsable`; la app del corredor no lo usa y no cambia). Respeta "reducir movimiento".
- Móvil: la misma barra con burbuja; seis destinos (Resumen, Moderación, Usuarios, Rutas, Reportes, Ajustes). El moderador solo ve Moderación y no tiene barra.
- Componente genérico: `apps/web/src/shared/ui/navegacion/NavColapsable.tsx` y `apps/android/core/ui/.../navegacion/NavColapsable.kt`. Quien lo usa pasa sus items (ruta, etiqueta, icono, insignia opcional). La insignia solo se pinta con un conteo real mayor que cero; en el panel, Moderación muestra los casos abiertos (web, `admin_metricas`) o pendientes (móvil, `admin_cola_reportes`).
- Datos reales en ambos paneles (migración 050, ver "Operación del panel"): SOS en vivo, corredores en vivo, prioridad y plazos, respuestas rápidas, último acceso, versiones y registro de importación del ECU 911. Si una lectura falla, la sección lo dice ("SIN FUENTE", "Sin registro de acceso") en lugar de mostrar una cifra. Los valores de ejemplo solo aparecen con `?demo` en desarrollo (web), en la entrada "Panel de administración (demo)" de la build debug (móvil) o en las pruebas.
- "Asignarme el siguiente caso" toma el pendiente más antiguo con la acción `en_revision` de `moderar_reporte()` (el servidor registra al moderador); no hay cambios de esquema.

## Secciones (web)

Desde diciembre de 2026 el panel web tiene una sección por dominio. Cada pantalla muestra como máximo cuatro cifras arriba, deja aire entre bloques y abre el detalle en un panel lateral: anclado a la derecha con 1200 px o más y como panel deslizable en pantallas angostas.

- Resumen: aviso de SOS activo, casos por revisar con "Atender siguiente caso", Loja ahora (mapa real y tres cifras que llevan a SOS y en vivo), Usuarios, Carreras 7 días, Eventos próximos y Clubes, y tres tarjetas: lo que requiere atención, kilómetros por día (`admin_estadisticas()`) y lo que pasa en la comunidad (próximo evento, ruta más corrida e importación del ECU 911).
- SOS y en vivo (`/admin/en-vivo`, antes Mapa en vivo): mapa grande inclinado con corredores, incidentes y SOS; tres cifras que cambian la capa del mapa (`?capa=`); panel con pestañas SOS, Corredores e Incidentes; `?sos=` abre el detalle del SOS con su punto en el mapa. La insignia del riel cuenta los SOS activos.
- Moderación (antes Guardia): la misma cola, filtros, insignia y acciones de `moderar_reporte()`; el detalle del caso queda anclado junto a la cola en pantallas anchas.
- Usuarios: subpestañas Cuentas, Rachas y Publicaciones (`?vista=`). Cuentas es la lista (en pantallas angostas cada fila se vuelve una tarjeta con sus datos etiquetados) y su ficha (suspender, reactivar, cambiar rol). Rachas muestra cifras, quién la pierde hoy si no corre y el ranking. Publicaciones es el feed público con formato de red social: una columna central de hasta 560 px con cada publicación (cabecera con avatar, nombre, @usuario y hace cuánto; imagen cuadrada o, sin foto, los kilómetros en grande; texto; fila con me gusta y reportes; menú de tres puntos con el detalle y el enlace a Moderación) y, en pantallas anchas, una columna lateral con el resumen del feed, las más gustadas y las carreras más largas. Los datos del feed no traen club ni número de comentarios, así que no se muestran.
- Rutas: lista con filtros por cifras (todas, oficiales, comunitarias, corridas en 90 días) y detalle con el trazo en el mapa real, seguridad y uso.
- Eventos: filtros por cifras (`?filtro=`), una fila de círculos tipo historias destacadas por club que filtra la lista, tarjetas verticales 4:5 con estilo de flyer (fondo ciruela oscuro, acento magenta, estelas de neón, título grande, fecha, hora, lugar y dos mini tarjetas con distancia e inscritos), portada opcional del evento (columna `cover_url` de `eventos.events`, migración 056, bucket público `event-covers` que solo escriben admins): sin portada se ve el fondo de neón desde el primer momento; con portada se ve un skeleton animado 4:5 mientras carga, luego la foto con fundido y un velo para leer el texto, y si falla vuelve al neón (el skeleton respeta `prefers-reduced-motion`), detalle con el recorrido y la salida en el mapa, inscritos con foto, club organizador, edición, publicación y "Crear evento".
- Clubes: tarjetas con portada y logo, y detalle con miembros, kilómetros y eventos.
- Estadísticas: gráficos por rango de fechas, exportables a CSV y PDF (ver `docs/REPORTES.md`), e importación del ECU 911.
- Ajustes: interruptores de `app_settings`, plazos de moderación, respuestas rápidas, versión vigente de los Términos (`legal_versions`), versión mínima de Android y equipo con rol.

Rutas anteriores que siguen funcionando: `/admin/mapa` lleva a `/admin/en-vivo`, `/admin/comunidad` a `/admin/usuarios?vista=publicaciones`, `/admin/rachas` a `/admin/usuarios?vista=rachas`, y `?tab=` en Rutas, Eventos o Clubes lleva a la sección indicada conservando el resto de la consulta (incluido `?demo`). Ver `Redirecciones.tsx`.

### Mapa

El panel usa el mismo mapa que el inicio de sesión del panel: MapLibre GL con el estilo `estiloPulso` (OpenFreeMap, sin clave). `estiloLoja.ts` lo adapta al tema claro y `MapaLoja.tsx` dibuja marcas (corredor, incidente, SOS, salida, meta) y trazos. Si no hay WebGL, el estilo falla o no carga en 15 segundos, cada pantalla muestra una alternativa dibujada sin red (`MapaEscenario` o el trazo simple), así que nunca queda un recuadro vacío. En la alternativa del trazo, la salida es el punto verde; si el recorrido es cerrado no se dibuja el punto de llegada encima. La atribución de OpenStreetMap y OpenFreeMap se muestra siempre.

### Imágenes

Las fotos de perfil, las portadas y logos de clubes y las imágenes de publicaciones salen de los datos reales (`avatar_url`, portada y logo del club, imagen de la publicación). Mientras una imagen carga se muestra un skeleton y, si no hay imagen o falla, iniciales o un degradado con los kilómetros. En el modo demo, `conImagenesDemo` (en `fuente.ts`) usa imágenes que ya están en `apps/web/public/images`; ese código no llega a la build de producción.

## Dar rol de administrador al primer usuario

Ningún usuario puede darse el rol a sí mismo: la política solo permite escribir en `user_roles` a quien ya es administrador. El primero se crea con permisos de servicio:

1. Aplica las migraciones 019 y 020 en el proyecto de Supabase (y 022 y 023 para rutas oficiales, estadísticas y reportes ampliados).
2. Crea la cuenta desde la app (registro normal) y anota el correo.
3. En el panel de Supabase, abre SQL Editor y ejecuta:

```sql
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE email = 'correo@ejemplo.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
```

4. Cierra sesión y vuelve a entrar en `/admin`.

Desde ahí, ese administrador puede dar o quitar roles a otras personas en Usuarios.

## Panel en la app móvil (Android e iOS)

El mismo panel existe en la app móvil, con código compartido en el contexto `contextos/administracion` (dominio, casos de uso, repositorio Supabase y pantallas Compose Multiplatform), así que Android e iOS usan las mismas pantallas.

- Entrada: en Ajustes aparece la sección "Administración" con la fila "Panel de administración" solo si la cuenta tiene rol. El rol se consulta en el servidor (`is_admin()` y después `es_moderador()`) cada vez que se abre Ajustes, sin caché; si la consulta falla, la entrada no aparece.
- Ruta: `ajustes/admin` en Android y la pantalla `Admin` en iOS. El panel vuelve a consultar el rol al abrirse; sin rol muestra "Acceso denegado".
- Roles: el administrador ve todas las secciones; el moderador solo ve Moderación, igual que en el servidor.
- Secciones: Resumen (mapa en vivo de Loja con corredores, incidentes por revisar y SOS activos, refresco cada 30 s, acción rápida para atender el siguiente caso), Usuarios (filtros Todos y Suspendidos, último acceso con plataforma y versión), Moderación (prioridad, plazo y respuestas rápidas), Reportes (rango de fechas, exportación CSV compartida con el menú de Android, versiones publicadas y en uso, registro del ECU 911), Rutas y eventos (pestañas Rutas, Eventos y Clubes; los eventos se crean, editan, publican y despublican con fecha y hora como texto `aaaa-mm-ddThh:mm`) y Ajustes (versión mínima de Android, plazos de moderación y respuestas rápidas editables; el resto de `app_settings` en solo lectura).
- Estados: cada sección tiene carga, vacío y error con botón Reintentar.
- Usa las mismas RPC y tablas que la web, y la seguridad real sigue en RLS y en las funciones `admin_*`.
- No incluye: notificaciones, versión de los Términos ni gestión del equipo con rol (siguen en la web).
- Sin Supabase la entrada real no aparece. En la build debug existe además la fila "Panel de administración (demo)" (ver "Revisar el panel en desarrollo").
- Fechas: las de servidor (UTC) se muestran en hora de Loja, igual que en la web. El campo "Inicio" del formulario de evento también se llena en hora de Loja; antes se cortaba el texto UTC y al guardar el evento quedaba cinco horas corrido.

Capturas en `docs/capturas/admin-movil/`, generadas con Roborazzi:

```
./gradlew :app:testDebugUnitTest --tests '*AdminMovil*' -Proborazzi.test.record=true -Pgacelas.shots=<ruta absoluta a docs/capturas>
```

## Operación del panel (migración 050)

`supabase/migrations/050_admin_faltantes.sql` solo agrega objetos; para quitarlo está `supabase/rollback/050_admin_faltantes.down.sql`. Las funciones viejas (`admin_cola_reportes`, etc.) no cambian, así que las apps instaladas siguen funcionando.

- Prioridad y plazos: columna `content_reports.priority` (alta, media, baja). Al crear el reporte la decide el motivo (acoso, peligroso y suplantación: alta; spam: baja; el resto: media). `admin_cola_reportes_sla()` devuelve la cola con `prioridad` y `vence_en`; `admin_prioridad_reporte()` la cambia. Las horas por prioridad están en `app_settings.sla_horas_moderacion` (por defecto 4, 24 y 72 h) y se editan en Ajustes; deben ir de 1 a 720 h y la alta debe ser la más corta. La cola ordena los casos abiertos por vencimiento; un caso está "por vencer" cuando le queda menos de una cuarta parte del plazo (mínimo una hora).
- Respuestas rápidas: tabla `moderacion.respuestas_rapidas` (sin acceso directo). Los moderadores las leen con `admin_respuestas_rapidas()` y las usan como nota; los administradores las crean, editan y borran (`admin_guardar_respuesta_rapida`, `admin_borrar_respuesta_rapida`).
- SOS en vivo: `admin_sos_alertas(horas)`, solo administradores. Lista las alertas de las últimas horas; la posición solo se devuelve mientras la alerta está activa (sin cerrar y con señal en las últimas 2 horas).
- Último acceso y versiones en uso: la app Android (desde 1.0.2) y la web llaman a `registrar_uso_app()` al abrir sesión. `admin_ultimo_acceso()` toma el mayor entre ese registro y el último inicio de sesión; `admin_versiones_en_uso(dias)` cuenta personas por versión.
- Versiones publicadas: tabla `admin.versiones_app`, cargada con los releases de GitHub hasta v1.0.1; `registrar_version_app()` agrega las nuevas. `admin_versiones_publicadas()` las lista.
- ECU 911: el registro de cargas sale de `importaciones_ecu911` (filas leídas, filas de Loja, estado y mensaje), además de los meses de `incidentes_agregados`.

## Estado en producción

El 25 de octubre de 2026 se aplicaron en el proyecto las migraciones 019 a 023, 030, 031 y 032, con respaldo previo, y quedaron registradas en `supabase_migrations.schema_migrations`. El 28 de noviembre de 2026 se aplicaron la 050 a la 053 con respaldo previo y quedaron registradas igual. La 052 agrega en public las vistas de las tablas nuevas (sin permisos para anon ni authenticated), como pide la convención de la 033. La 053 agrega a esas tablas el trigger de suspensión de la 043. La 051 agrega `priority` a la vista `public.content_reports`: sin ella, `moderar_reporte()` fallaba porque la vista y la tabla ya no tenían las mismas columnas. La cuenta 2jhonatanjara2@gmail.com tiene rol `admin`.

## Revisar el panel en desarrollo

Los dos paneles tienen un modo demo con datos de ejemplo en memoria. No consulta ni escribe en Supabase y ninguna cuenta real lo ve: en la web depende de `import.meta.env.DEV` y en Android de `BuildConfig.DEBUG`.

Las fechas del modo demo se calculan desde el momento en que se abre, así que el panel siempre se ve con datos vigentes:

- un SOS activo (último punto hace un minuto) y otro cerrado hace unas horas,
- casos de moderación de la última hora a las últimas ocho horas, con prioridad y plazo,
- eventos próximos (en 2, 6 y 20 días) y uno pasado hace 14 días, marcado como "Finalizado",
- último acceso de los usuarios durante el último día,
- importaciones del ECU 911 de los dos meses anteriores,
- versión estable publicada ayer y la anterior hace una semana.

Web:

1. `cd apps/web && pnpm dev`
2. Abrir `http://localhost:5173/admin?demo` (también `/admin/estadisticas?demo`, `/admin/moderacion?demo`, etc.). Al pie del Resumen se lee "Datos de ejemplo (solo desarrollo)".

Esa opción no existe en la build de producción (`pnpm build` la elimina).

Android (build debug):

1. `./gradlew :app:installDebug`
2. Abrir Perfil, Configuración y, en la sección "Administración", la fila "Panel de administración (demo)". No hace falta cuenta con rol ni servidor.
3. Atajo para pruebas: `adb shell am start -n com.gacelas/.MainActivity --es com.gacelas.DESTINO ajustes/admin-demo`.

El panel muestra al pie "Datos de ejemplo · solo build de desarrollo". En la build release la fila no existe y la ruta `ajustes/admin-demo` vuelve atrás sin abrir nada. Los datos salen de `AdminRepositorioDemo` (contexto `administracion/infrastructure`); `AdminRepositorioMemoria` conserva sus fechas fijas para las pruebas.

## Tablero Pulso y animaciones (propuesta)

Propuesta de diciembre de 2026, inspirada en un tablero deportivo oscuro y adaptada a la paleta de Runcity (violeta, magenta de Eventos y lila). Vive en `tablero.tsx` y `tablero.css`, que se carga despues de `escenario.css`.

- Resumen como tablero de 12 columnas: tarjeta principal "Pulso de Loja" con tres cifras, anillos de la semana frente a una meta (semana anterior mas un 10 %), dona de la cola por prioridad, cuatro cifras, kilometros por dia en barras, carreras por dia en linea, comunidad con miniaturas, el mapa real de Loja, el banner de casos y Requiere atencion.
- Tema oscuro en negro ciruela con tarjetas de vidrio; el tema claro conserva sus tokens.
- Animaciones: tarjetas que entran escalonadas con fundido y desenfoque, cifras que cuentan, barras que crecen, arcos y linea que se trazan, puntos que aparecen, guia al pasar el cursor, cambio de seccion con fundido, navegacion lateral escalonada con pildora activa y marca magenta, flyers que se elevan con estelas al pasar y aros de historias que giran.
- Con "reducir movimiento" no se anima nada y las cifras muestran su valor final.

## Navegación móvil y CRUD del panel (propuesta)

### Navegación en móvil y pantallas angostas

Por debajo de 1024 px el panel ya no usa la hoja "Más". Pinta su propia barra inferior (`BarraSecciones` en `NavegacionAdmin.tsx`) con las 9 secciones en una sola fila desplazable:

- un degradado y una flecha en el borde indican que hay más secciones;
- una pista de posición arriba de la barra muestra qué parte de la fila se ve;
- la sección activa queda centrada al entrar;
- las insignias (SOS activos y casos pendientes) se ven sobre cada icono.

En el Resumen, solo en móvil, el lanzador (`LanzadorSecciones`) muestra las 9 secciones en una rejilla de 3 x 3 para ver todo el panel de un vistazo. La barra móvil de `NavColapsable` se apaga con `barraMovil={false}`; la prop vale `true` por defecto, así que la app de usuario no cambia. Los estilos están en `secciones.css`, con alcance `.adm`.

### CRUD por entidad

| Entidad       | Operaciones                                                                                                             |
| ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Eventos       | Crear, editar, publicar o despublicar, eliminar con deshacer, subir portada a `event-covers`, buscar, filtrar y paginar |
| Rutas         | Crear, editar, archivar o restaurar (`is_public`), eliminar con deshacer, buscar, filtrar y paginar                     |
| Clubes        | Crear, editar, archivar o reactivar (`hidden_at`), eliminar con deshacer, buscar y paginar                              |
| Usuarios      | Listar, buscar, filtrar, paginar, editar perfil, suspender o reactivar y cambiar rol                                    |
| Publicaciones | Ver y eliminar con deshacer                                                                                             |

Los formularios validan con las mismas reglas que la base (`crud.tsx`). Muestran el error del servidor sin cerrar el diálogo y deshabilitan Guardar mientras envían. Eliminar pide confirmación; el elemento desaparece al instante y el borrado se envía a los 6 segundos, salvo que se pulse Deshacer. El modo demo implementa todas las operaciones en memoria.

Editar perfil usa la RPC `admin_editar_perfil` de la migración 057 (`supabase/migrations/057_admin_editar_perfil.sql`, rollback en `supabase/rollback/057_admin_editar_perfil.down.sql`). Mientras no esté aplicada, el panel muestra "Falta aplicar la migración 057 en el servidor".

## Notificaciones, pagos de eventos y frases (GAC-37)

### Campana de notificaciones

Las notificaciones del panel ya no son una sección ni una pestaña. Una barra superior fina en
todas las vistas lleva la fecha, la sección actual y una campana con el número de avisos sin leer.

- El desplegable muestra los 6 avisos más recientes: SOS activos, reportes pendientes, comprobantes
  de pago por revisar y corredores nuevos de los últimos 7 días.
- "Marcar como leídas" guarda el estado en este navegador (clave `runcity.admin.avisos.leidos`).
- "Ver todas" abre un panel lateral con el filtro Todas o Sin leer.
- Tocar un aviso lleva a su vista (por ejemplo, el comprobante en Pagos) y lo marca como leído.
- Se refresca cada 60 segundos. Se cierra con Escape o al tocar fuera.
- Se quitó la sección "Notificaciones push" de Ajustes y el alias `/admin/push`.

Código: `ui/CampanaAdmin.tsx` y `ui/avisosAdmin.ts` (lógica pura, con pruebas).

### Eventos gratis y pagados

El formulario de evento tiene el selector Gratis o Pagado. Un evento pagado pide precio en USD
(mayor que 0, hasta dos decimales) y, opcionalmente, las instrucciones de pago que verá el corredor.
Columnas `es_pagado`, `precio`, `moneda` y `pago_instrucciones` de la migración 058.

### Eventos oficiales de Gacelas

La casilla "Evento oficial de Gacelas" marca el evento como del equipo. En la app sale primero, en
el carrusel "De Gacelas Running Team", con el sello del equipo y el filtro Gacelas. Al marcarla se
puede pegar el enlace de la publicación de Instagram (solo `https://`, hasta 500 caracteres), que
abre la tarjeta "Organiza" del detalle. Columnas `is_official` y `source_url` de la migración 061.
Un disparador de la base deja estas dos columnas en manos del admin: si otra cuenta crea o edita
un evento, se guardan sin marca.

### Pagos (comprobantes)

Vista `/admin/eventos?vista=pagos`, con acceso desde el botón Pagos de Eventos y desde la campana.

- Cifras: por revisar, aprobados, rechazados y recaudado.
- Filtro por estado y lista de comprobantes.
- El visor muestra la imagen o el PDF con una URL firmada de 10 minutos (bucket privado
  `comprobantes-pago`).
- Aprobar o Rechazar. Rechazar exige un motivo de al menos 5 caracteres.
- `admin_revisar_comprobante` (058) cambia la inscripción a inscrito o lista de espera, o la elimina
  si se rechaza, y crea la notificación del corredor con el resultado y el motivo.

### Clubes y corredores

- Club: frase (hasta 120 caracteres) y enlace principal (web o Instagram, http o https).
- Galería del club en su formulario: subir imágenes al bucket `club-images` (`<club_id>/archivo`),
  enlace por imagen y quitar. Las imágenes que la 058 copió desde la portada se leen de
  `route-photos`.
- Corredor: frase en Editar perfil. Se guarda en `profiles.frase` después de `admin_editar_perfil`.

### Estilo

`ui/limpio.css` se aplica después de `tablero.css`: negro más puro, tarjetas planas con brillo
violeta en una esquina, tarjeta principal con degradado vivo y títulos de tarjeta en sans limpia.
