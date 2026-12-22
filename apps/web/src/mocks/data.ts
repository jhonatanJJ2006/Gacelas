/** Datos de demostracion compartidos con la app Android (data/mock/MockData.kt). */

/** Identificador del usuario local para rutas propias. */
export const ID_USUARIO = '0'

export interface Usuario {
  id: string
  nombre: string
  username: string
}

export interface Actividad {
  id: string
  usuarioId: string
  titulo: string
  distanciaKm: number
  duracionSegundos: number
  ritmo: string
  fecha: string
  likes: number
  comentarios: number
}

export type Dificultad = 'Fácil' | 'Moderado' | 'Difícil'

export interface Ruta {
  id: string
  nombre: string
  distanciaKm: number
  dificultad: Dificultad
  elevacionM: number
  descripcion: string
  autorId: string
  /** Etiquetas (ver ETIQUETAS_RUTA). */
  etiquetas?: string[]
  /** Trazo de la ruta. */
  puntos?: { lat: number; lng: number }[]
  meGusta?: number
  /** Promedio de estrellas (1-5) o null sin reseñas. */
  valoracion?: number | null
  resenas?: number
  autorNombre?: string
  /** La creo la cuenta actual. */
  propia?: boolean
  /** Alturas (m) a lo largo del trazo. */
  perfilElevacion?: number[]
  origen?: 'actividad' | 'dibujada' | 'oficial'
  /** Ruta oficial de Runcity (catalogo de Loja, migracion 022). */
  oficial?: boolean
  categoria?: CategoriaRuta
  superficie?: 'pavimento' | 'tierra' | 'mixta' | 'tartan'
  /** Fuente y licencia del trazado. */
  fuente?: string
  /** URLs de fotos de la ruta (route_photos), mas recientes primero. */
  fotos?: string[]
}

export type CategoriaRuta = 'parque' | 'sendero' | 'montana' | 'urbana' | 'pista'

export interface Evento {
  id: string
  titulo: string
  descripcion: string
  fecha: string
  hora: string
  ubicacion: string
  participantes: number
  distanciaKm: number
  pasado: boolean
  creadoPorUsuario: boolean
  /** Inicio (ms) para el calendario. */
  inicioMs?: number
  cupo?: number | null
  tipo?: 'grupal' | 'carrera' | 'entrenamiento'
  clubId?: string | null
  rutaId?: string | null
  /** Portada o flyer (cover_url); sin ella se muestra el fondo neon. */
  portada?: string | null
  /** Evento pagado (migracion 058): precio, moneda e instrucciones de pago. */
  esPagado?: boolean
  precio?: number | null
  moneda?: string
  pagoInstrucciones?: string | null
  /** Evento oficial de Gacelas Running Team (migracion 061); solo el admin lo marca. */
  oficial?: boolean
  /** Publicacion de origen del evento (por ejemplo, el post de Instagram). */
  fuenteUrl?: string | null
  /** Datos para transferir en campos separados (migracion 060); null si el organizador no los lleno. */
  pagoDatos?: DatosPago | null
}

/** Cuenta del organizador para pagar un evento por transferencia (migracion 060). */
export interface DatosPago {
  banco: string | null
  tipoCuenta: 'ahorros' | 'corriente' | null
  numeroCuenta: string | null
  titular: string | null
  /** Cedula o RUC del titular. */
  identificacion: string | null
}

export interface RutaSugerida {
  id: string
  nombre: string
  distanciaKm: number
  minutos: number
  elevacionM: number
  principal: boolean
}

export type TipoNotificacion =
  | 'like'
  | 'comment'
  | 'follow'
  | 'event'
  | 'live'
  | 'streak'
  | 'club'
  | 'reporte'
  | 'logro'
  | 'pago'

export interface Notificacion {
  id: string
  tipo: TipoNotificacion
  usuario: string
  mensaje: string
  tiempo: string
  leida: boolean
  /** Ruta de la app a la que lleva (migracion 058). */
  enlace?: string
  /** Momento del aviso (created_at), para agruparlo por dia. */
  creadoMs?: number
  /** Quien lo genero (actor_id), por ejemplo para seguir de vuelta. */
  actorId?: string
}

export const usuariosMock: Usuario[] = [
  { id: '1', nombre: 'María López', username: 'maria_runs' },
  { id: '2', nombre: 'Carlos Ruiz', username: 'carlos_runner' },
  { id: '3', nombre: 'Ana Martínez', username: 'ana_trails' },
]

export const usuarioActualMock: Usuario = {
  id: ID_USUARIO,
  nombre: 'Jhonatan Runner',
  username: 'jhonatan_runs',
}

export const actividadesMock: Actividad[] = [
  {
    id: '1',
    usuarioId: '1',
    titulo: 'Carrera matutina',
    distanciaKm: 5.2,
    duracionSegundos: 1714,
    ritmo: '5:30',
    fecha: 'hace 2h',
    likes: 23,
    comentarios: 5,
  },
  {
    id: '2',
    usuarioId: '2',
    titulo: 'Entrenamiento de intervalos',
    distanciaKm: 8.5,
    duracionSegundos: 2720,
    ritmo: '5:20',
    fecha: 'hace 4h',
    likes: 18,
    comentarios: 3,
  },
]

export const rutasMock: Ruta[] = [
  {
    id: '1',
    nombre: 'Parque Jipiro',
    distanciaKm: 1.8,
    dificultad: 'Fácil',
    elevacionM: 45,
    descripcion: 'Ruta panorámica alrededor del Parque Jipiro, ideal para principiantes.',
    autorId: 'gacelas',
    etiquetas: ['parque', 'plana', 'urbana'],
  },
  {
    id: '2',
    nombre: 'Río Zamora',
    distanciaKm: 2.2,
    dificultad: 'Moderado',
    elevacionM: 120,
    descripcion: 'Ruta junto al río con algunas subidas moderadas.',
    autorId: 'gacelas',
  },
  {
    id: '3',
    nombre: 'Cerro Villonaco',
    distanciaKm: 4.4,
    dificultad: 'Difícil',
    elevacionM: 380,
    descripcion: 'Ruta de montaña desafiante con vistas espectaculares de Loja.',
    autorId: 'gacelas',
  },
  {
    id: '4',
    nombre: 'Campus UTPL - San Cayetano',
    distanciaKm: 6.1,
    dificultad: 'Moderado',
    elevacionM: 150,
    descripcion: 'Mi ruta de entrenamiento entre el campus y San Cayetano.',
    autorId: ID_USUARIO,
  },
]

/**
 * Fecha de un evento de ejemplo relativa a hoy (zona de Loja): el proximo `dia` (0 = domingo) a la
 * hora dada, `semanas` despues. Asi los eventos de ejemplo nunca quedan en el pasado.
 */
export function fechaEventoEjemplo(
  dia: number,
  hora: number,
  minuto: number,
  semanas = 0,
  ahora = Date.now()
) {
  // Loja es UTC-5 todo el año.
  const local = new Date(ahora - 5 * 3_600_000)
  const base = Date.UTC(
    local.getUTCFullYear(),
    local.getUTCMonth(),
    local.getUTCDate(),
    hora + 5,
    minuto
  )
  let dias = (dia - local.getUTCDay() + 7) % 7
  if (dias === 0 && base <= ahora) dias = 7
  const ms = base + (dias + semanas * 7) * 86_400_000
  const l = new Date(ms - 5 * 3_600_000)
  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  const MESES = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ]
  return {
    inicioMs: ms,
    fecha: `${DIAS[l.getUTCDay()]} ${l.getUTCDate()} de ${MESES[l.getUTCMonth()]}`,
  }
}

/** Flyer publico de la Carrera Gacelas 5K (bucket event-covers) para el modo de ejemplo. */
export const PORTADA_EJEMPLO =
  'https://yampnicdjlmimeoqmowb.supabase.co/storage/v1/object/public/event-covers/gacelas-5k-2026.webp'

/** Portadas generadas (paisajes de Loja) subidas al bucket publico event-covers. */
export const portadaRonda2 = (nombre: string) =>
  'https://yampnicdjlmimeoqmowb.supabase.co/storage/v1/object/public/event-covers/ronda2/' +
  nombre +
  '.webp'

export const eventosMock: Evento[] = [
  {
    id: '1',
    ...fechaEventoEjemplo(6, 6, 0),
    titulo: 'Carrera Parque Jipiro',
    descripcion: 'Carrera grupal de 10km por el Parque Jipiro. Todos los niveles bienvenidos.',
    hora: '6:00 AM',
    ubicacion: 'Parque Jipiro, Loja',
    participantes: 15,
    distanciaKm: 10,
    pasado: false,
    creadoPorUsuario: false,
    cupo: 40,
    tipo: 'grupal',
    rutaId: 'loja-jipiro',
    portada: PORTADA_EJEMPLO,
    oficial: true,
  },
  {
    id: '2',
    ...fechaEventoEjemplo(0, 7, 0, 1),
    titulo: 'Trail Running Podocarpus',
    descripcion: 'Aventura de trail running en el Parque Nacional Podocarpus.',
    hora: '7:00 AM',
    ubicacion: 'Entrada Cajanuma',
    participantes: 8,
    distanciaKm: 15,
    pasado: false,
    creadoPorUsuario: false,
    cupo: 20,
    tipo: 'carrera',
    portada: portadaRonda2('cajanuma'),
  },
  {
    id: '3',
    ...fechaEventoEjemplo(3, 6, 30),
    titulo: 'Entrenamiento Intervalos Villonaco',
    descripcion: 'Series en la base del Cerro Villonaco.',
    hora: '6:30 AM',
    ubicacion: 'Base Cerro Villonaco',
    participantes: 12,
    distanciaKm: 8,
    pasado: false,
    creadoPorUsuario: false,
    cupo: 25,
    tipo: 'entrenamiento',
    portada: portadaRonda2('villonaco-series'),
    oficial: true,
  },
  {
    id: '4',
    // El unico de ejemplo ya realizado: el domingo pasado.
    ...(() => {
      const f = fechaEventoEjemplo(0, 6, 30, -1)
      return f.inicioMs > Date.now() ? fechaEventoEjemplo(0, 6, 30, -2) : f
    })(),
    titulo: 'Fondo dominical Zamora',
    descripcion: 'Fondo suave de 12 km junto al río Zamora.',
    hora: '6:30 AM',
    ubicacion: 'Parque Lineal La Tebaida',
    participantes: 21,
    distanciaKm: 12,
    pasado: true,
    creadoPorUsuario: false,
    tipo: 'entrenamiento',
    portada: portadaRonda2('zamora-huayco'),
  },
]

export const rutasSugeridasMock: RutaSugerida[] = [
  {
    id: 'primary',
    nombre: 'Jipiro → Puerta → Zamora Huayco',
    distanciaKm: 8.5,
    minutos: 45,
    elevacionM: 120,
    principal: true,
  },
  {
    id: 'alt',
    nombre: 'Ruta Universitaria Directa',
    distanciaKm: 6.8,
    minutos: 36,
    elevacionM: 85,
    principal: false,
  },
]

export const notificacionesMock: Notificacion[] = [
  {
    id: '1',
    tipo: 'live',
    usuario: 'María López',
    mensaje: 'está corriendo ahora',
    tiempo: 'hace 5 min',
    creadoMs: Date.now() - 5 * 60_000,
    leida: false,
  },
  {
    id: '2',
    tipo: 'like',
    usuario: 'Carlos Ruiz',
    mensaje: 'le dio like a tu carrera matutina',
    tiempo: 'hace 1h',
    creadoMs: Date.now() - 60 * 60_000,
    leida: false,
  },
  {
    id: '3',
    tipo: 'comment',
    usuario: 'Ana Martínez',
    mensaje: 'comentó en tu actividad: "Excelente ritmo"',
    tiempo: 'hace 2h',
    creadoMs: Date.now() - 2 * 60 * 60_000,
    leida: true,
  },
  {
    id: '4',
    tipo: 'follow',
    usuario: 'Pedro Sánchez',
    mensaje: 'comenzó a seguirte',
    tiempo: 'hace 3h',
    creadoMs: Date.now() - 3 * 60 * 60_000,
    leida: true,
  },
  {
    id: '5',
    tipo: 'event',
    usuario: 'Runcity',
    mensaje: 'Nuevo evento: Carrera Parque Jipiro',
    tiempo: 'hace 1d',
    creadoMs: Date.now() - 26 * 60 * 60_000,
    leida: true,
  },
]

export const usuarioPorId = (id: string) => usuariosMock.find((u) => u.id === id)
export const eventoPorId = (id: string) => eventosMock.find((e) => e.id === id)
