import { obtenerSupabase } from '../../../shared/supabase/client'

/*
 * Origen de datos del panel de administracion. Los casos de moderacion y las estadisticas
 * vienen de sus contextos; se reciben como parametros para no depender de su codigo.
 */

/** Casos de moderacion que el panel lista y resuelve. */
export interface CasosAdmin<R, A> {
  pendientes(): Promise<R[]>
  moderar(r: R, accion: A, nota: string): Promise<void>
  cambiarPrioridad(r: R, prioridad: 'alta' | 'media' | 'baja'): Promise<void>
}

/** Estadisticas de uso entre dos fechas. */
export interface AnaliticaAdmin<E> {
  estadisticas(desde: string, hasta: string): Promise<E>
}

export interface Metricas {
  usuarios: number
  usuarios_7d: number
  carreras_7d: number
  km_7d: number
  reportes_pendientes: number
  eventos_proximos: number
  clubes: number
  rutas: number
}
export interface UsuarioAdmin {
  id: string
  username: string
  full_name: string | null
  created_at: string
  suspended_at: string | null
  role: 'admin' | 'moderador' | null
  carreras: number
  km: number
}
export interface EventoAdmin {
  id: string
  title: string
  description: string
  starts_at: string | null
  location: string
  distance_km: number
  published: boolean
}
export interface PuntoGeo {
  lat: number
  lng: number
}
export interface RutaAdmin {
  id: string
  name: string
  distance_km: number
  difficulty: string
  elevation_m: number
  is_official: boolean
  /** Trazado de la ruta (puede venir vacio). */
  path: PuntoGeo[]
}
/** Lo que el escenario del Resumen dibuja: corredores visibles y incidentes sin verificar. */
export interface EscenarioVivo {
  corredores: PuntoGeo[]
  incidentes: PuntoGeo[]
}
/** Origen del escenario en vivo; lo aportan los contextos En vivo y Seguridad de rutas. */
export interface VivoAdmin {
  escenario(): Promise<EscenarioVivo>
}
/** Carga del ECU 911 de un mes: filas agregadas en incidentes_agregados. */
export interface ImportacionEcu {
  anio: number
  mes: number
  agrupaciones: number
}
/** Registro de una carga del ECU 911 (importaciones_ecu911): filas leidas y errores. */
export interface RegistroEcu {
  periodo: string
  archivo: string
  filas: number
  filas_loja: number
  estado: 'ok' | 'error'
  mensaje: string | null
  fecha: string
}
/** Alerta SOS vista por el panel (admin_sos_alertas, 050). Posicion solo si esta activa. */
export interface AlertaSos {
  id: string
  nombre: string
  activa: boolean
  started_at: string
  ended_at: string | null
  last_at: string | null
  lat: number | null
  lng: number | null
  puntos: number
}
/** Ultimo acceso de una cuenta (admin_ultimo_acceso, 050). */
export interface AccesoUsuario {
  id: string
  ultimo_acceso: string | null
  plataforma: string | null
  version_name: string | null
}
export interface VersionPublicada {
  plataforma: string
  version_name: string
  version_code: number
  canal: 'estable' | 'prerelease'
  publicada_en: string
  apk_bytes: number | null
}
export interface VersionEnUso {
  plataforma: string
  version_name: string
  version_code: number | null
  usuarios: number
}
export interface RespuestaRapida {
  id: string | null
  titulo: string
  texto: string
}
export interface ClubAdmin {
  id: string
  name: string
  description: string
}
export interface AjusteApp {
  key: string
  value: unknown
}

/** Origen de datos del panel. En produccion es Supabase; en desarrollo hay datos de ejemplo. */
export interface FuenteAdmin<R, A, E> {
  demo: boolean
  esAdmin(): Promise<boolean>
  metricas(): Promise<Metricas>
  usuarios(): Promise<UsuarioAdmin[]>
  suspender(id: string, si: boolean): Promise<void>
  cambiarRol(id: string, rol: UsuarioAdmin['role']): Promise<void>
  reportes(): Promise<R[]>
  moderar(r: R, accion: A, nota: string): Promise<void>
  estadisticas(desde: string, hasta: string): Promise<E>
  eventos(): Promise<EventoAdmin[]>
  guardarEvento(e: Partial<EventoAdmin> & { title: string }): Promise<void>
  rutas(): Promise<RutaAdmin[]>
  /**
   * Solo en datos de ejemplo: peor nivel de seguridad de la semana para una ruta. Sin este
   * metodo el panel consulta el contexto de seguridad (servidor).
   */
  seguridadRuta?(id: string): Promise<'bajo' | 'medio' | 'alto' | null>
  enVivo(): Promise<EscenarioVivo | null>
  importacionesEcu(): Promise<ImportacionEcu[]>
  borrarRuta(id: string): Promise<void>
  clubes(): Promise<ClubAdmin[]>
  borrarClub(id: string): Promise<void>
  ajustes(): Promise<AjusteApp[]>
  guardarAjuste(key: string, value: unknown): Promise<void>
  versionTerminos(): Promise<string | null>
  publicarTerminos(version: string): Promise<void>
  // Migracion 050 (docs/ADMIN.md).
  cambiarPrioridad(r: R, prioridad: 'alta' | 'media' | 'baja'): Promise<void>
  sos(): Promise<AlertaSos[]>
  accesos(): Promise<AccesoUsuario[]>
  registroEcu(): Promise<RegistroEcu[]>
  versionesPublicadas(): Promise<VersionPublicada[]>
  versionesEnUso(): Promise<VersionEnUso[]>
  respuestasRapidas(): Promise<RespuestaRapida[]>
  guardarRespuestaRapida(r: RespuestaRapida): Promise<void>
  borrarRespuestaRapida(id: string): Promise<void>
}

function ok<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message)
  return r.data as T
}

/** Meses con datos del ECU 911, del mas reciente hacia atras (maximo cuatro). */
async function importacionesEcuSupabase(
  sb: NonNullable<ReturnType<typeof obtenerSupabase>>
): Promise<ImportacionEcu[]> {
  const ult = ok(
    await sb
      .from('incidentes_agregados')
      .select('anio,mes')
      .order('anio', { ascending: false })
      .order('mes', { ascending: false })
      .limit(1)
  ) as { anio: number; mes: number }[]
  if (!ult[0]) return []
  const meses: { anio: number; mes: number }[] = []
  let { anio, mes } = ult[0]
  for (let i = 0; i < 4; i++) {
    meses.push({ anio, mes })
    mes -= 1
    if (mes === 0) {
      mes = 12
      anio -= 1
    }
  }
  return Promise.all(
    meses.map(async (m) => {
      const r = await sb
        .from('incidentes_agregados')
        .select('id', { count: 'exact', head: true })
        .eq('anio', m.anio)
        .eq('mes', m.mes)
      if (r.error) throw new Error(r.error.message)
      return { ...m, agrupaciones: r.count ?? 0 }
    })
  )
}

/** Rol admin de la sesion actual (RPC is_admin, user_roles). Sin Supabase o sin sesion: false. */
export async function esAdminActual(): Promise<boolean> {
  const sb = obtenerSupabase()
  if (!sb) return false
  const r = await sb.rpc('is_admin')
  return !r.error && r.data === true
}

export function fuenteSupabase<R, A, E>(
  casos: CasosAdmin<R, A> | null,
  analitica: AnaliticaAdmin<E> | null,
  vivo: VivoAdmin | null = null
): FuenteAdmin<R, A, E> | null {
  const sb = obtenerSupabase()
  if (!sb || !casos || !analitica) return null
  return {
    demo: false,
    esAdmin: esAdminActual,
    async metricas() {
      return ok(await sb.rpc('admin_metricas')) as Metricas
    },
    async usuarios() {
      return ok(await sb.rpc('admin_usuarios')) as UsuarioAdmin[]
    },
    async suspender(id, si) {
      ok(await sb.rpc('admin_suspender', { uid: id, suspender: si }))
    },
    async cambiarRol(id, rol) {
      if (rol) ok(await sb.from('user_roles').upsert({ user_id: id, role: rol }))
      else ok(await sb.from('user_roles').delete().eq('user_id', id))
    },
    reportes: () => casos.pendientes(),
    moderar: (r, accion, nota) => casos.moderar(r, accion, nota),
    estadisticas: (desde, hasta) => analitica.estadisticas(desde, hasta),
    async eventos() {
      return ok(
        await sb
          .from('events')
          .select('id,title,description,starts_at,location,distance_km,published')
          .order('starts_at', { ascending: false })
      ) as EventoAdmin[]
    },
    async guardarEvento(e) {
      const fila = {
        title: e.title,
        description: e.description ?? '',
        starts_at: e.starts_at,
        location: e.location ?? '',
        distance_km: e.distance_km ?? 0,
        published: e.published ?? false,
        date_label: e.starts_at ? new Date(e.starts_at).toLocaleDateString('es-EC') : '',
        time_label: e.starts_at
          ? new Date(e.starts_at).toLocaleTimeString('es-EC', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : '',
      }
      if (e.id) ok(await sb.from('events').update(fila).eq('id', e.id))
      else ok(await sb.from('events').insert(fila))
    },
    async rutas() {
      const filas = ok(
        await sb
          .from('routes')
          .select('id,name,distance_km,difficulty,elevation_m,is_official,path')
          .order('name')
      ) as (Omit<RutaAdmin, 'path'> & { path: unknown })[]
      return filas.map((f) => ({
        ...f,
        distance_km: Number(f.distance_km ?? 0),
        elevation_m: Number(f.elevation_m ?? 0),
        is_official: Boolean(f.is_official),
        path: Array.isArray(f.path) ? (f.path as PuntoGeo[]) : [],
      }))
    },
    enVivo: () => (vivo ? vivo.escenario() : Promise.resolve(null)),
    importacionesEcu: () => importacionesEcuSupabase(sb),
    async borrarRuta(id) {
      ok(await sb.from('routes').delete().eq('id', id))
    },
    async clubes() {
      return ok(await sb.from('clubs').select('id,name,description').order('name')) as ClubAdmin[]
    },
    async borrarClub(id) {
      ok(await sb.from('clubs').delete().eq('id', id))
    },
    async ajustes() {
      return ok(await sb.from('app_settings').select('key,value').order('key')) as AjusteApp[]
    },
    async guardarAjuste(key, value) {
      ok(await sb.from('app_settings').upsert({ key, value, updated_at: new Date().toISOString() }))
    },
    async versionTerminos() {
      const r = await sb
        .from('legal_versions')
        .select('version')
        .eq('kind', 'terminos')
        .order('published_at', { ascending: false })
        .limit(1)
      return (ok(r) as { version: string }[])[0]?.version ?? null
    },
    async publicarTerminos(version) {
      ok(await sb.from('legal_versions').insert({ kind: 'terminos', version }))
    },
    cambiarPrioridad: (r, p) => casos.cambiarPrioridad(r, p),
    async sos() {
      return ok(await sb.rpc('admin_sos_alertas', { horas: 24 })) as AlertaSos[]
    },
    async accesos() {
      return ok(await sb.rpc('admin_ultimo_acceso')) as AccesoUsuario[]
    },
    async registroEcu() {
      return ok(
        await sb
          .from('importaciones_ecu911')
          .select('periodo,archivo,filas,filas_loja,estado,mensaje,fecha')
          .order('fecha', { ascending: false })
          .limit(12)
      ) as RegistroEcu[]
    },
    async versionesPublicadas() {
      return ok(await sb.rpc('admin_versiones_publicadas')) as VersionPublicada[]
    },
    async versionesEnUso() {
      return ok(await sb.rpc('admin_versiones_en_uso', { dias: 30 })) as VersionEnUso[]
    },
    async respuestasRapidas() {
      return ok(await sb.rpc('admin_respuestas_rapidas')) as RespuestaRapida[]
    },
    async guardarRespuestaRapida(r) {
      ok(
        await sb.rpc('admin_guardar_respuesta_rapida', {
          p_id: r.id,
          p_titulo: r.titulo.trim(),
          p_texto: r.texto.trim(),
        })
      )
    },
    async borrarRespuestaRapida(id) {
      ok(await sb.rpc('admin_borrar_respuesta_rapida', { p_id: id }))
    },
  }
}

/** Trazo de ejemplo (solo para ?demo) alrededor de un punto. */
/** Trazado de ejemplo: un lazo cerrado alrededor de un punto de Loja (no es una ruta real). */
function trazoEjemplo(lat: number, lng: number, variante: number): PuntoGeo[] {
  const n = 18
  const radio = 0.0035 + variante * 0.0012
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const r = radio * (1 + 0.25 * Math.sin(a * (2 + variante)))
    return { lat: lat + Math.sin(a) * r, lng: lng + Math.cos(a) * r * 1.4 }
  })
}

const HORA = 3_600_000
const DIA = 24 * HORA

/**
 * Fecha de ejemplo relativa a [ahora]: [dias] adelante (o atras si es negativo) y, si se indica,
 * a esa hora local. Asi el panel de ejemplo siempre tiene eventos proximos y accesos recientes.
 */
export function fechaDemo(ahora: number, dias: number, hora?: number, minuto = 0): string {
  const d = new Date(ahora + dias * DIA)
  if (hora != null) d.setHours(hora, minuto, 0, 0)
  return d.toISOString()
}

/** Mes cerrado [atras] meses antes del actual (1 = el mes pasado), como { anio, mes } (1-12). */
function mesDemo(ahora: number, atras: number) {
  const d = new Date(ahora)
  d.setDate(1)
  d.setMonth(d.getMonth() - atras)
  return { anio: d.getFullYear(), mes: d.getMonth() + 1 }
}

const NOMBRES_MES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

/**
 * Datos de ejemplo para revisar el panel en desarrollo sin servidor ni rol. Las fechas se calculan
 * desde [ahora] (por defecto, el momento de abrir el panel). Todo vive en memoria: nada se envia
 * al servidor.
 */
export function fuenteDemo<R extends { status: string }, A, E>(
  casos: CasosAdmin<R, A>,
  estadisticas: (desde: string, hasta: string) => E,
  vivo: VivoAdmin | null = null,
  ahora: number = Date.now()
): FuenteAdmin<R, A, E> {
  const usuarios: UsuarioAdmin[] = (
    [
      ['Andrea Montaño', 'andre.mont', 214, null, false],
      ['Kevin Jaramillo', 'kevin.jaramillo', 66, null, false],
      ['Daniela Cueva', 'dani.cueva', 412, 'moderador', false],
      ['Luis Ordóñez', 'luiso.trail', 1020, null, false],
      ['Jhonatan Jara', 'jhonatan', 880, 'admin', false],
      ['Sofía Paredes', 'sofi.paredes', 138, null, false],
      ['Mateo Castillo', 'mateo.cas', 47, null, true],
      ['Valeria Guamán', 'vale.guaman', 305, null, false],
    ] as const
  ).map(([n, u, km, role, suspendido], i) => ({
    id: `u${i}`,
    username: u,
    full_name: n,
    created_at: fechaDemo(ahora, -(9 + i * 6), 10),
    suspended_at: suspendido ? fechaDemo(ahora, -2, 9) : null,
    role: role as UsuarioAdmin['role'],
    carreras: Math.round(km / 6),
    km,
  }))
  // Mismos ids y fechas que eventos_top de estadisticasDemo (inscritos).
  const eventos: EventoAdmin[] = [
    {
      id: 'e3',
      title: 'Nocturna Puerta de la Ciudad',
      description: 'Recorrido urbano de 5 km con luces, para todos los niveles.',
      starts_at: fechaDemo(ahora, 2, 19),
      location: 'Puerta de la Ciudad',
      distance_km: 5,
      published: true,
    },
    {
      id: 'e2',
      title: 'Trail Podocarpus',
      description: 'Salida grupal de montaña.',
      starts_at: fechaDemo(ahora, 6, 6, 30),
      location: 'Cajanuma',
      distance_km: 18,
      published: false,
    },
    {
      id: 'e4',
      title: 'Media Maratón de Loja',
      description: 'Circuito por la ciudad con hidratación cada 5 km.',
      starts_at: fechaDemo(ahora, 20, 6),
      location: 'Estadio Reina del Cisne',
      distance_km: 21.1,
      published: true,
    },
    {
      id: 'e1',
      title: '10K Ciudad de Loja',
      description: 'Carrera urbana por el centro histórico.',
      starts_at: fechaDemo(ahora, -14, 7),
      location: 'Parque Central',
      distance_km: 10,
      published: true,
    },
  ]
  // Los ids coinciden con rutas_top de estadisticasDemo para que se vean los recorridos.
  const rutas: RutaAdmin[] = (
    [
      ['loja-jipiro', 'Parque Recreacional Jipiro', 3.2, 'Fácil', 12, true, -3.9725, -79.2005],
      ['loja-la-tebaida', 'Parque Lineal La Tebaida', 4.6, 'Fácil', 28, true, -4.0185, -79.2065],
      ['loja-orillas-zamora', 'Orillas del Zamora', 6.1, 'Moderada', 54, true, -3.9935, -79.2015],
      ['loja-villonaco', 'Subida al Villonaco', 9.4, 'Difícil', 512, true, -3.9985, -79.2635],
      ['loja-pucara', 'Parque Pucará Podocarpus', 5.3, 'Moderada', 140, true, -4.0105, -79.1945],
      ['r-pavas', 'Mirador Las Pavas', 7.8, 'Difícil', 186, false, -4.0005, -79.1905],
    ] as const
  ).map(([id, name, km, dif, desnivel, oficial, lat, lng], i) => ({
    id,
    name,
    distance_km: km,
    difficulty: dif,
    elevation_m: desnivel,
    is_official: oficial,
    path: trazoEjemplo(lat, lng, i % 3),
  }))
  const seguridad: Record<string, 'bajo' | 'medio' | 'alto'> = {
    'loja-jipiro': 'bajo',
    'loja-la-tebaida': 'bajo',
    'loja-orillas-zamora': 'medio',
    'loja-villonaco': 'medio',
    'r-pavas': 'alto',
  }
  const proximos = () =>
    eventos.filter((e) => e.published && e.starts_at && new Date(e.starts_at).getTime() > ahora)
      .length
  const ajustes: AjusteApp[] = [
    { key: 'mantenimiento', value: false },
    { key: 'registro_abierto', value: true },
    { key: 'version_minima_android', value: '1.0.0' },
    { key: 'sla_horas_moderacion', value: { alta: 4, media: 24, baja: 72 } },
  ]
  // Version legal vigente (no es una fecha de actividad): coincide con la incluida en la build.
  let terminos = '2026-10-25'
  const respuestas: RespuestaRapida[] = [
    {
      id: 'q1',
      titulo: 'Contenido retirado',
      texto:
        'Revisamos tu reporte y retiramos el contenido porque incumple las normas de la comunidad. Gracias por avisarnos.',
    },
    {
      id: 'q2',
      titulo: 'Sin infracción',
      texto:
        'Revisamos tu reporte y no encontramos una infracción de las normas de la comunidad. Gracias por ayudarnos a cuidar Runcity.',
    },
  ]
  const nada = () => Promise.resolve()
  return {
    demo: true,
    esAdmin: () => Promise.resolve(true),
    metricas: async () => ({
      usuarios: 2418,
      usuarios_7d: 126,
      carreras_7d: 1094,
      km_7d: 6120.4,
      reportes_pendientes: (await casos.pendientes()).filter((r) => r.status === 'pendiente')
        .length,
      eventos_proximos: proximos(),
      clubes: 14,
      rutas: 52,
    }),
    usuarios: () => Promise.resolve(usuarios),
    async suspender(id, si) {
      const u = usuarios.find((x) => x.id === id)
      if (u) u.suspended_at = si ? new Date().toISOString() : null
    },
    async cambiarRol(id, rol) {
      const u = usuarios.find((x) => x.id === id)
      if (u) u.role = rol
    },
    reportes: () => casos.pendientes(),
    moderar: (r, accion, nota) => casos.moderar(r, accion, nota),
    estadisticas: (desde, hasta) => Promise.resolve(estadisticas(desde, hasta)),
    eventos: () => Promise.resolve(eventos),
    async guardarEvento(e) {
      const i = eventos.findIndex((x) => x.id === e.id)
      const nuevo = {
        id: e.id ?? `e${eventos.length + 1}`,
        description: '',
        starts_at: null,
        location: '',
        distance_km: 0,
        published: false,
        ...e,
      }
      if (i >= 0) eventos[i] = nuevo
      else eventos.unshift(nuevo)
    },
    rutas: () => Promise.resolve(rutas),
    seguridadRuta: (id) => Promise.resolve(seguridad[id] ?? null),
    enVivo: () => (vivo ? vivo.escenario() : Promise.resolve(null)),
    importacionesEcu: () =>
      Promise.resolve(
        [843, 816, 0, 861].map((agrupaciones, i) => ({ ...mesDemo(ahora, i + 1), agrupaciones }))
      ),
    async borrarRuta(id) {
      const i = rutas.findIndex((r) => r.id === id)
      if (i >= 0) rutas.splice(i, 1)
    },
    clubes: () =>
      Promise.resolve([
        { id: 'c1', name: 'Club Gacelas Loja', description: 'Club principal.' },
        { id: 'c2', name: 'Runners UNL', description: 'Universitarios.' },
        { id: 'c3', name: 'Trail Podocarpus', description: 'Salidas de montaña los domingos.' },
        { id: 'c4', name: 'Madrugadores Jipiro', description: 'Rodajes suaves a las 06:00.' },
      ]),
    borrarClub: nada,
    ajustes: () => Promise.resolve(ajustes),
    async guardarAjuste(key, value) {
      const a = ajustes.find((x) => x.key === key)
      if (a) a.value = value
      else ajustes.push({ key, value })
    },
    versionTerminos: () => Promise.resolve(terminos),
    async publicarTerminos(v) {
      terminos = v
    },
    cambiarPrioridad: (r, p) => casos.cambiarPrioridad(r, p),
    sos: () =>
      Promise.resolve([
        {
          id: 's1',
          nombre: 'Andrea Montaño',
          activa: true,
          started_at: new Date(ahora - 12 * 60_000).toISOString(),
          ended_at: null,
          last_at: new Date(ahora - 3 * 60_000).toISOString(),
          lat: -3.9931,
          lng: -79.2042,
          puntos: 14,
        },
        {
          id: 's2',
          nombre: 'Kevin Jaramillo',
          activa: false,
          started_at: new Date(ahora - 5 * HORA).toISOString(),
          ended_at: new Date(ahora - 4.6 * HORA).toISOString(),
          last_at: null,
          lat: null,
          lng: null,
          puntos: 21,
        },
      ]),
    accesos: () =>
      Promise.resolve(
        usuarios.slice(0, 7).map((u, i) => ({
          id: u.id,
          ultimo_acceso: new Date(ahora - (i + 1) * 2.5 * HORA).toISOString(),
          plataforma: i % 3 === 1 ? 'web' : 'android',
          version_name: i % 3 === 1 ? '' : i === 5 ? '1.0.1' : '1.0.2',
        }))
      ),
    registroEcu: () => {
      const m = mesDemo(ahora, 1)
      const periodo = `${m.anio}-${String(m.mes).padStart(2, '0')}`
      return Promise.resolve([
        {
          periodo,
          archivo: `incidentes_${NOMBRES_MES[m.mes - 1]}_${m.anio}.csv`,
          filas: 454099,
          filas_loja: 9997,
          estado: 'ok' as const,
          mensaje: `Periodos: ${periodo}; agregados: 843`,
          fecha: fechaDemo(ahora, -9, 9, 22),
        },
      ])
    },
    versionesPublicadas: () =>
      Promise.resolve([
        {
          plataforma: 'android',
          version_name: '1.0.2',
          version_code: 10002,
          canal: 'estable' as const,
          publicada_en: fechaDemo(ahora, -1, 14, 5),
          apk_bytes: 47215360,
        },
        {
          plataforma: 'android',
          version_name: '1.0.1',
          version_code: 10001,
          canal: 'prerelease' as const,
          publicada_en: fechaDemo(ahora, -7, 19, 17),
          apk_bytes: 39876927,
        },
      ]),
    versionesEnUso: () =>
      Promise.resolve([
        { plataforma: 'android', version_name: '1.0.2', version_code: 10002, usuarios: 4 },
        { plataforma: 'android', version_name: '1.0.1', version_code: 10001, usuarios: 1 },
        { plataforma: 'web', version_name: '', version_code: null, usuarios: 2 },
      ]),
    respuestasRapidas: () =>
      Promise.resolve([...respuestas].sort((a, b) => a.titulo.localeCompare(b.titulo))),
    async guardarRespuestaRapida(r) {
      const i = respuestas.findIndex((x) => x.id === r.id && r.id)
      if (i >= 0) respuestas[i] = r
      else respuestas.push({ ...r, id: `q${respuestas.length + 1}` })
    },
    async borrarRespuestaRapida(id) {
      const i = respuestas.findIndex((x) => x.id === id)
      if (i >= 0) respuestas.splice(i, 1)
    },
  }
}
