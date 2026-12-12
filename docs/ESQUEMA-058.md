# Esquema de la migracion 058: social, pagos y QR

Migracion: `supabase/migrations/058_social_pagos_qr.sql`. Reversion: `supabase/rollback/058_social_pagos_qr.down.sql`. Respaldo previo a aplicarla en produccion: `/workspace/respaldos/058-antes/` (en el box de trabajo, fuera del repositorio).

Es aditiva: columnas nuevas nullable o con valor por defecto, tablas nuevas y vistas publicas recreadas con las columnas nuevas al final (ADR 005). No borra datos.

## 1. Frase y codigo QR del corredor

Tabla `identidad.profiles`, vista `public.profiles`:

| Columna   | Tipo | Notas                                                                                                                           |
| --------- | ---- | ------------------------------------------------------------------------------------------------------------------------------- |
| `frase`   | text | Opcional, hasta 120 caracteres. Se muestra en la tarjeta del corredor. Editable por el dueno con un update a `public.profiles`. |
| `qr_code` | text | Unico, 10 caracteres, se genera solo. Es el codigo del QR. Solo lectura.                                                        |

Enlace del QR: `https://gacelas.vercel.app/seguir/<qr_code>`.

RPC:

- `perfil_por_qr(p_codigo text)` devuelve `id, username, full_name, avatar_url, frase, location` para previsualizar la tarjeta. Disponible para anon y authenticated.
- `seguir_por_qr(p_codigo text) returns uuid` sigue al dueno del codigo (idempotente) y devuelve su id. Error si el codigo no existe o es el propio.
- `regenerar_qr() returns text` cambia el codigo del usuario actual e invalida el anterior.

## 2. Clubes y comunidades: frase, enlace e imagenes

Tabla `eventos.clubs`, vista `public.clubs`:

| Columna    | Tipo | Notas                                          |
| ---------- | ---- | ---------------------------------------------- |
| `frase`    | text | Opcional, hasta 120 caracteres.                |
| `link_url` | text | Opcional, debe empezar con http:// o https://. |

Tabla nueva `eventos.club_images`, vista `public.club_images`:

| Columna                    | Tipo        | Notas                                                                             |
| -------------------------- | ----------- | --------------------------------------------------------------------------------- |
| `id`                       | uuid        | Clave primaria.                                                                   |
| `club_id`                  | uuid        | Club o comunidad. Se borra en cascada con el club.                                |
| `path`                     | text        | Ruta en el bucket `club-images` (o en `event-covers` para las portadas migradas). |
| `link_url`                 | text        | Opcional. Al tocar la imagen se abre este enlace (pagina, Instagram, etc.).       |
| `caption`                  | text        | Opcional, hasta 140 caracteres.                                                   |
| `position`                 | integer     | Orden de la galeria.                                                              |
| `created_by`               | uuid        | Usuario que la agrego.                                                            |
| `created_at`, `updated_at` | timestamptz |                                                                                   |

Politicas: lectura publica si el club es visible; escritura solo para dueno o admin del club y para administradores de la app (`puede_editar_club(club uuid)`). La migracion copio la portada actual de cada club como su primera imagen.

Bucket `club-images` (publico, 3 MB, jpeg, webp, png). Ruta: `<club_id>/<archivo>`.

## 3. Eventos gratis y pagados

Tabla `eventos.events`, vista `public.events`:

| Columna              | Tipo          | Notas                                                          |
| -------------------- | ------------- | -------------------------------------------------------------- |
| `es_pagado`          | boolean       | Por defecto false.                                             |
| `precio`             | numeric(10,2) | Obligatorio y mayor a 0 si `es_pagado`; nulo o 0 si es gratis. |
| `moneda`             | text          | Codigo de 3 letras, por defecto USD.                           |
| `pago_instrucciones` | text          | Opcional, hasta 1000 caracteres (cuenta bancaria, etc.).       |

Inscripciones (`eventos.event_rsvps`): nuevo estado `pending`. Toda inscripcion a un evento pagado nace en `pending` y no ocupa cupo. El cliente no puede cambiar el estado; solo los disparadores y funciones del servidor.

Tabla nueva `eventos.event_payments`, vista `public.event_payments` (solo lectura para el dueno y los administradores):

| Columna                       | Tipo              | Notas                                          |
| ----------------------------- | ----------------- | ---------------------------------------------- |
| `id`                          | uuid              | Clave primaria.                                |
| `event_id`                    | text              | Evento.                                        |
| `user_id`                     | uuid              | Corredor que paga.                             |
| `comprobante_path`            | text              | Ruta en el bucket privado `comprobantes-pago`. |
| `monto`                       | numeric(10,2)     | Opcional, lo declara el corredor.              |
| `referencia`                  | text              | Opcional, numero de transferencia.             |
| `estado`                      | text              | `pendiente`, `aprobado` o `rechazado`.         |
| `motivo_rechazo`              | text              | Opcional, lo escribe el administrador.         |
| `revisado_por`, `revisado_at` | uuid, timestamptz | Quien y cuando lo reviso.                      |
| `created_at`, `updated_at`    | timestamptz       |                                                |

Solo puede haber un comprobante `pendiente` o `aprobado` por evento y corredor; tras un rechazo se puede enviar otro.

Bucket `comprobantes-pago` (privado, 5 MB, jpeg, webp, png, pdf). Ruta: `<user_id>/<event_id>/<archivo>`. Lo suben y leen el dueno; los administradores leen todo con URL firmada.

RPC:

- `enviar_comprobante(p_event_id text, p_path text, p_monto numeric default null, p_referencia text default null) returns uuid`: el corredor, despues de subir el archivo, crea o reemplaza su comprobante pendiente y su inscripcion `pending`. Avisa a los administradores con una notificacion tipo `pago`.
- `admin_comprobantes(p_estado text default 'pendiente', p_event_id text default null)`: lista para el panel con evento, precio, moneda, datos del corredor, ruta del comprobante, monto, referencia y estado. `p_estado` nulo devuelve todos. Solo administradores.
- `admin_revisar_comprobante(p_pago uuid, p_aprobar boolean, p_motivo text default null) returns text`: al aprobar, la inscripcion pasa a `going` (o `waitlist` si no hay cupo) y devuelve ese estado; al rechazar, borra la inscripcion pendiente y devuelve `rechazado`. En ambos casos notifica al corredor.

## 4. Notificaciones

Tabla `avisos.notifications`, vista `public.notifications`:

| Columna    | Tipo  | Notas                                                               |
| ---------- | ----- | ------------------------------------------------------------------- |
| `actor_id` | uuid  | Usuario que origina la notificacion, si aplica.                     |
| `link`     | text  | Ruta de la app a la que lleva (por ejemplo `/comunidad/eventos/1`). |
| `data`     | jsonb | Datos extra (`username`, `code`, `pago_id`, `estado`).              |

Tipos permitidos: `like`, `comment`, `follow`, `event`, `live`, `streak`, `club`, `reporte`, `logro`, `pago`.

Realtime: por la regla de la migracion 033 las tablas publicadas en Realtime siguen en `public`, asi que `avisos.notifications` no se publica. Los clientes consultan la vista `public.notifications` al abrir el desplegable y cada 60 segundos mientras la app esta visible.

Disparadores:

- Nuevo seguidor (`public.follows`): tipo `follow`, como maximo uno por par al dia.
- Logro desbloqueado (`logros.user_achievements`): tipo `logro` con el titulo del catalogo.
- Comprobante enviado, aprobado o rechazado: tipo `pago` (desde las RPC anteriores).
- Las rachas ya notificaban con tipo `streak` (migracion 036).

RPC: `marcar_notificaciones_leidas(p_ids uuid[] default null) returns integer` marca como leidas las indicadas, o todas si es nulo.
