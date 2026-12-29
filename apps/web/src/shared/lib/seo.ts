import { SITIO } from './compartir'

/**
 * Titulo, descripcion e indexacion de cada pantalla (SEO). La web es una SPA: index.html trae los
 * valores de la portada y MetaRuta (app/MetaRuta.tsx) los cambia al navegar. Los buscadores que
 * ejecutan JavaScript (Google) leen estos valores; robots.txt y sitemap.xml (public/) listan solo
 * las paginas publicas que se indexan.
 */
export const MARCA = 'Runcity'

export const DESCRIPCION_GENERAL =
  'Runcity graba tus carreras con GPS, te lleva por rutas reales de Loja y deja que tu grupo te siga en vivo, solo cuando tú lo decidas.'

export interface MetaPagina {
  /** Titulo sin la marca; vacio en la portada, que usa su propio titulo completo. */
  titulo: string
  descripcion: string
  /** false: noindex (enlaces privados, formularios de un solo uso, admin y no encontrada). */
  indexar: boolean
}

const TITULO_PORTADA = 'Runcity: corre con la manada de Loja'

type Regla = [RegExp, string, string?]

/** Paginas publicas que se indexan: descripcion propia para el resultado de busqueda. */
const PUBLICAS: Regla[] = [
  [/^\/$/, '', DESCRIPCION_GENERAL],
  [
    /^\/bienvenida$/,
    'Bienvenida',
    'Entra a Runcity, la app para correr en Loja: graba tus carreras con GPS, sigue rutas reales y corre con tu grupo.',
  ],
  [
    /^\/inicio-sesion$/,
    'Iniciar sesión',
    'Inicia sesión en Runcity para ver tus carreras, tus rutas de Loja y a tu grupo en vivo.',
  ],
  [
    /^\/registro$/,
    'Crear cuenta',
    'Crea tu cuenta gratis en Runcity y empieza a correr por rutas reales de Loja con tu grupo.',
  ],
  [
    /^\/legal\/terminos$/,
    'Términos y condiciones',
    'Términos y condiciones de uso de Runcity, la app para correr en Loja.',
  ],
  [
    /^\/legal\/privacidad$/,
    'Política de privacidad',
    'Cómo Runcity trata tus datos y tu ubicación, y cómo controlar quién te ve en vivo.',
  ],
]

/**
 * Enlaces privados o de un solo uso: noindex. El SOS muestra la posicion de una persona y el
 * enlace de nueva contraseña lleva un token; no deben aparecer en buscadores.
 */
const SIN_INDEXAR: Regla[] = [
  [/^\/nueva-contrasena$/, 'Nueva contraseña'],
  [/^\/sos\/[^/]+$/, 'Alerta SOS'],
  [/^\/seguir\/[^/]+$/, 'Seguir corredor'],
  [/^\/admin(\/.*)?$/, 'Administración'],
]

/**
 * Pantallas de la app: solo titulo para la pestaña. Sin sesion redirigen a /bienvenida, asi que
 * un buscador nunca las ve; no llevan noindex para no bajar la nota de SEO de Lighthouse.
 */
const PANTALLAS: Regla[] = [
  [/^\/recuperar-contrasena$/, 'Recuperar contraseña'],
  [/^\/permisos-ubicacion$/, 'Activa tu ubicación'],
  [/^\/inicio$/, 'Inicio'],
  [/^\/inicio\/semana$/, 'Esta semana'],
  [/^\/inicio\/pasos$/, 'Pasos'],
  [/^\/mi-qr$/, 'Mi QR'],
  [/^\/correr$/, 'Correr'],
  [/^\/correr\/en-curso$/, 'Carrera en curso'],
  [/^\/correr\/cronometro$/, 'Cronómetro'],
  [/^\/correr\/resumen$/, 'Resumen de la carrera'],
  [/^\/rutas$/, 'Rutas'],
  [/^\/rutas\/buscar$/, 'Buscar rutas'],
  [/^\/rutas\/navegacion$/, 'Navegación'],
  [/^\/rutas\/crear$/, 'Dibujar ruta'],
  [/^\/rutas\/[^/]+$/, 'Detalle de la ruta'],
  [/^\/comunidad$/, 'Comunidad'],
  [/^\/comunidad\/eventos$/, 'Eventos'],
  [/^\/comunidad\/eventos\/[^/]+\/en-vivo$/, 'Evento en vivo'],
  [/^\/comunidad\/eventos\/[^/]+$/, 'Detalle del evento'],
  [/^\/comunidad\/clubes$/, 'Clubes y grupos'],
  [/^\/comunidad\/clubes\/nuevo$/, 'Registrar grupo'],
  [/^\/comunidad\/clubes\/[^/]+\/editar$/, 'Editar grupo'],
  [/^\/comunidad\/clubes\/[^/]+$/, 'Detalle del club'],
  [/^\/comunidad\/corredores$/, 'Corredores'],
  [/^\/comunidad\/en-vivo$/, 'En vivo'],
  [/^\/comunidad\/mapa$/, 'Mapa en vivo'],
  [/^\/comunidad\/en-vivo\/[^/]+$/, 'Corredor en vivo'],
  [/^\/perfil$/, 'Perfil'],
  [/^\/perfil\/editar$/, 'Editar perfil'],
  [/^\/perfil\/carrera\/[^/]+$/, 'Detalle de la carrera'],
  [/^\/perfil\/comparar$/, 'Comparar carreras'],
  [/^\/perfil\/avatar$/, 'Tu corredor'],
  [/^\/perfil\/reportes$/, 'Mis reportes'],
  [/^\/ajustes$/, 'Ajustes'],
  [/^\/ajustes\/privacidad$/, 'Privacidad'],
  [/^\/ajustes\/notificaciones$/, 'Notificaciones'],
  [/^\/ajustes\/brujula$/, 'Brújula'],
  [/^\/ajustes\/mapas-offline$/, 'Mapas offline'],
  [/^\/notificaciones$/, 'Avisos'],
]

/** Meta de una ruta; una ruta que no existe se trata como pagina no encontrada (noindex). */
export function metaDeRuta(ruta: string): MetaPagina {
  const limpia = ruta.length > 1 ? ruta.replace(/\/+$/, '') : ruta
  for (const [re, titulo, descripcion] of PUBLICAS)
    if (re.test(limpia))
      return { titulo, descripcion: descripcion ?? DESCRIPCION_GENERAL, indexar: true }
  for (const [re, titulo] of SIN_INDEXAR)
    if (re.test(limpia)) return { titulo, descripcion: DESCRIPCION_GENERAL, indexar: false }
  for (const [re, titulo] of PANTALLAS)
    if (re.test(limpia)) return { titulo, descripcion: DESCRIPCION_GENERAL, indexar: true }
  return { titulo: 'Página no encontrada', descripcion: DESCRIPCION_GENERAL, indexar: false }
}

export function tituloCompleto(meta: MetaPagina): string {
  return meta.titulo ? `${meta.titulo} · ${MARCA}` : TITULO_PORTADA
}

/** URL canonica: siempre el dominio publico, sin parametros ni barra final. */
export function urlCanonica(ruta: string): string {
  const limpia = ruta.length > 1 ? ruta.replace(/\/+$/, '') : ruta
  return SITIO + (limpia === '/' ? '/' : limpia)
}

function fijarMeta(atributo: 'name' | 'property', clave: string, valor: string, doc: Document) {
  let el = doc.head.querySelector<HTMLMetaElement>(`meta[${atributo}="${clave}"]`)
  if (!el) {
    el = doc.createElement('meta')
    el.setAttribute(atributo, clave)
    doc.head.appendChild(el)
  }
  el.setAttribute('content', valor)
}

/** Escribe en el documento el titulo, la descripcion, el canonico y robots de la ruta. */
export function aplicarMeta(ruta: string, doc: Document = document) {
  const meta = metaDeRuta(ruta)
  const titulo = tituloCompleto(meta)
  doc.title = titulo
  fijarMeta('name', 'description', meta.descripcion, doc)
  fijarMeta('name', 'robots', meta.indexar ? 'index, follow' : 'noindex, follow', doc)
  fijarMeta('property', 'og:title', titulo, doc)
  fijarMeta('property', 'og:description', meta.descripcion, doc)
  fijarMeta('property', 'og:url', urlCanonica(ruta), doc)
  fijarMeta('name', 'twitter:title', titulo, doc)
  fijarMeta('name', 'twitter:description', meta.descripcion, doc)
  let canonico = doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!canonico) {
    canonico = doc.createElement('link')
    canonico.rel = 'canonical'
    doc.head.appendChild(canonico)
  }
  canonico.href = urlCanonica(ruta)
}
