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
  avatar_url: string | null
  created_at: string
  suspended_at: string | null
  role: 'admin' | 'moderador' | null
  carreras: number
  km: number
}
export interface ActividadReciente {
  id: string
  usuario_id: string
  nombre: string
  usuario: string
  avatar_url: string | null
  titulo: string
  inicio: string
  km: number
  ritmo_seg: number | null
  desnivel: number
  puntos: PuntoGeo[]
}
export interface PublicacionAdmin {
  id: string
  usuario_id: string
  autor: string
  titulo: string
  inicio: string
  km: number
  ritmo_seg: number | null
  likes: number
  imagen: string | null
}
export interface RachaAdmin {
  id: string
  nombre: string
  usuario: string
  avatar_url: string | null
  actual: number
  mejor: number
  ultima: string | null
}
export interface RachasAdmin {
  vigentes: RachaAdmin[]
  en_riesgo: RachaAdmin[]
}
export interface CarreraFicha {
  id: string
  titulo: string
  inicio: string
  km: number
  ritmo_seg: number | null
  desnivel: number
  publica: boolean
  puntos: PuntoGeo[]
  duracion_seg?: number | null
}
export interface FichaUsuario {
  id: string
  username: string
  full_name: string | null
  avatar_url: string | null
  bio: string | null
  location: string | null
  created_at: string
  suspended_at: string | null
  role: UsuarioAdmin['role']
  carreras: number
  km: number
  seguidores: number
  siguiendo: number
  racha: {
    actual: number
    mejor: number
    semanal: number
    meta: number
    carreras_semana: number
    ultima: string | null
    en_riesgo: boolean
  } | null
  logros: { codigo: string; titulo: string; fecha: string }[]
  carreras_recientes: CarreraFicha[]
  rutas: { id: string; nombre: string; veces: number; ultima: string | null }[]
  eventos: { id: string; titulo: string; inicio: string | null; lugar: string | null }[]
}
export interface FichaRuta {
  id: string
  name: string
  distance_km: number
  elevation_m: number
  difficulty: string
  is_official: boolean
  rating_avg: number | null
  rating_count: number
  path: PuntoGeo[]
  elevation_profile: number[]
  fotos: { path: string }[]
  resenas: { nombre: string; rating: number; comment: string; fecha: string }[]
  corredores: { id: string; nombre: string; usuario: string; veces: number; ultima: string }[]
}
export interface FichaEvento {
  id: string
  title: string
  description: string
  starts_at: string | null
  location: string
  distance_km: number
  published: boolean
  cupo: number | null
  route_id: string | null
  inscritos: { id: string; nombre: string; usuario: string; estado: string; fecha: string }[]
  resultados: {
    nombre: string
    puesto: number | null
    segundos: number | null
    km: number | null
  }[]
}
export interface FichaClub {
  id: string
  name: string
  description: string
  location: string
  city: string
  members_count: number
  meeting_place: string
  training_days: number[]
  training_time: string | null
  level: string
  kind: string
  logo_path: string | null
  cover_path: string | null
  km_4sem: number
  miembros: { id: string; nombre: string; usuario: string; role: string }[]
  posts: { body: string; autor: string; fecha: string }[]
}
export interface EventoAdmin {
  id: string
  title: string
  description: string
  starts_at: string | null
  location: string
  distance_km: number
  published: boolean
  club_id?: string | null
  /** Portada del evento (flyer): URL publica de Storage. Opcional. */
  cover_url?: string | null
  /** Recorrido asociado (routes.id). */
  route_id?: string | null
  /** Cupo maximo de inscritos (1 a 5000); sin valor no hay limite. */
  max_participants?: number | null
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
  description?: string
  /** false: archivada (no se ve en la app). */
  is_public?: boolean
}
export interface CorredorVivo extends PuntoGeo {
  id?: string
  nombre?: string
  avatarUrl?: string | null
}
export interface IncidenteVivo extends PuntoGeo {
  id?: string
  tipo?: string
  estado?: string
  ocurridoMs?: number
  foto?: string | null
}
/** Lo que el escenario del Resumen dibuja: corredores visibles y incidentes sin verificar. */
export interface EscenarioVivo {
  corredores: CorredorVivo[]
  incidentes: IncidenteVivo[]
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
  location?: string
  city?: string
  meeting_place?: string
  /** Fecha en que se archivo (oculto en la app); null si esta activo. */
  hidden_at?: string | null
}
/** Datos del perfil que un admin puede corregir (RPC admin_editar_perfil, migracion 057). */
export interface PerfilEditable {
  username: string
  full_name: string | null
  bio: string | null
  location: string | null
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
  actividadReciente(): Promise<ActividadReciente[]>
  feed(): Promise<PublicacionAdmin[]>
  rachas(): Promise<RachasAdmin>
  usuarioFicha(id: string): Promise<FichaUsuario | null>
  rutaFicha(id: string): Promise<FichaRuta | null>
  eventoFicha(id: string): Promise<FichaEvento | null>
  clubFicha(id: string): Promise<FichaClub | null>
  // CRUD completo del panel (docs/ADMIN.md, seccion CRUD).
  borrarEvento(id: string): Promise<void>
  /** Sube la portada al bucket event-covers y devuelve su URL publica. */
  subirPortadaEvento(archivo: File): Promise<string>
  guardarRuta(r: Partial<RutaAdmin> & { name: string }): Promise<void>
  guardarClub(c: Partial<ClubAdmin> & { name: string }): Promise<void>
  archivarClub(id: string, archivar: boolean): Promise<void>
  /** Necesita la migracion 057 (admin_editar_perfil). */
  editarPerfil(id: string, p: PerfilEditable): Promise<void>
  borrarPublicacion(id: string): Promise<void>
}

/** Errores de Postgres que el panel traduce a un mensaje claro. */
export function mensajeError(e: { message: string; code?: string }): string {
  const m = e.message ?? ''
  if (e.code === '23505' || /duplicate key|unique/i.test(m))
    return 'Ya existe un registro con ese nombre.'
  if (e.code === 'PGRST202' || /admin_editar_perfil/.test(m))
    return 'Falta aplicar la migración 057 en el servidor.'
  if (e.code === '42501' || /row-level security|permission denied/i.test(m))
    return 'Tu cuenta no tiene permiso para este cambio.'
  if (e.code === '23514' || /check constraint/i.test(m)) return 'Algún dato no es válido.'
  return m || 'Error desconocido'
}

/** Solo copia las claves presentes (asi un update parcial no pisa columnas). */
function soloDefinidas<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>
}

function ok<T>(r: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (r.error) throw new Error(mensajeError(r.error))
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
          .select(
            'id,title,description,starts_at,location,distance_km,published,club_id,cover_url,route_id,max_participants'
          )
          .order('starts_at', { ascending: false })
      ) as EventoAdmin[]
    },
    async guardarEvento(e) {
      const fila = {
        title: e.title,
        description: e.description ?? '',
        starts_at: e.starts_at || null,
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
        ...soloDefinidas({
          club_id: e.club_id,
          route_id: e.route_id,
          max_participants: e.max_participants,
          cover_url: e.cover_url,
        }),
      }
      if (e.id) ok(await sb.from('events').update(fila).eq('id', e.id))
      else ok(await sb.from('events').insert(fila))
    },
    async rutas() {
      const filas = ok(
        await sb
          .from('routes')
          .select(
            'id,name,distance_km,difficulty,elevation_m,is_official,path,description,is_public'
          )
          .order('name')
      ) as (Omit<RutaAdmin, 'path'> & { path: unknown })[]
      return filas.map((f) => ({
        ...f,
        distance_km: Number(f.distance_km ?? 0),
        elevation_m: Number(f.elevation_m ?? 0),
        is_official: Boolean(f.is_official),
        is_public: f.is_public !== false,
        path: Array.isArray(f.path) ? (f.path as PuntoGeo[]) : [],
      }))
    },
    enVivo: () => (vivo ? vivo.escenario() : Promise.resolve(null)),
    importacionesEcu: () => importacionesEcuSupabase(sb),
    async borrarRuta(id) {
      ok(await sb.from('routes').delete().eq('id', id))
    },
    async clubes() {
      return ok(
        await sb
          .from('clubs')
          .select('id,name,description,location,city,meeting_place,hidden_at')
          .order('name')
      ) as ClubAdmin[]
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
    async actividadReciente() {
      return (ok(await sb.rpc('admin_actividad_reciente', { limite: 8 })) ??
        []) as ActividadReciente[]
    },
    async feed() {
      const filas = (ok(await sb.rpc('feed_comunidad', { p_limite: 20 })) ?? []) as {
        id: string
        user_id: string
        autor: string
        title: string
        start_time: string
        distance_meters: number
        duration_seconds: number
        likes_count: number
        images: string[] | null
      }[]
      return filas.map((p) => {
        const km = Number(p.distance_meters) / 1000
        const foto = p.images?.[0]
        return {
          id: p.id,
          usuario_id: p.user_id,
          autor: p.autor,
          titulo: p.title,
          inicio: p.start_time,
          km,
          ritmo_seg: km > 0 && p.duration_seconds ? Math.round(p.duration_seconds / km) : null,
          likes: p.likes_count ?? 0,
          imagen: foto
            ? foto.startsWith('http')
              ? foto
              : sb.storage.from('post-images').getPublicUrl(foto).data.publicUrl
            : null,
        }
      })
    },
    async rachas() {
      return (ok(await sb.rpc('admin_rachas')) ?? { vigentes: [], en_riesgo: [] }) as RachasAdmin
    },
    async usuarioFicha(id) {
      return ok(await sb.rpc('admin_usuario_ficha', { uid: id })) as FichaUsuario | null
    },
    async rutaFicha(id) {
      const f = ok(await sb.rpc('admin_ruta_ficha', { ruta: id })) as FichaRuta | null
      if (!f) return null
      return {
        ...f,
        fotos: (f.fotos ?? []).map((foto) => ({
          path: foto.path?.startsWith('http')
            ? foto.path
            : sb.storage.from('route-photos').getPublicUrl(foto.path).data.publicUrl,
        })),
      }
    },
    async eventoFicha(id) {
      return ok(await sb.rpc('admin_evento_ficha', { evento: id })) as FichaEvento | null
    },
    async clubFicha(id) {
      const c = ok(await sb.rpc('admin_club_ficha', { club: id })) as FichaClub | null
      if (!c) return null
      const publica = (path: string | null) =>
        !path || path.startsWith('http')
          ? path
          : sb.storage.from('route-photos').getPublicUrl(path).data.publicUrl
      return { ...c, cover_path: publica(c.cover_path), logo_path: publica(c.logo_path) }
    },
    async borrarEvento(id) {
      ok(await sb.from('events').delete().eq('id', id))
    },
    async subirPortadaEvento(archivo) {
      const error = errorPortada(archivo)
      if (error) throw new Error(error)
      const ext =
        archivo.type === 'image/png' ? 'png' : archivo.type === 'image/webp' ? 'webp' : 'jpg'
      const ruta = 'admin/' + crypto.randomUUID() + '.' + ext
      const r = await sb.storage
        .from('event-covers')
        .upload(ruta, archivo, { contentType: archivo.type, upsert: false })
      if (r.error) throw new Error(mensajeError(r.error))
      return sb.storage.from('event-covers').getPublicUrl(ruta).data.publicUrl
    },
    async guardarRuta(r) {
      const fila = soloDefinidas({
        name: r.name,
        distance_km: r.distance_km,
        difficulty: r.difficulty,
        elevation_m: r.elevation_m,
        description: r.description,
        is_public: r.is_public,
        is_official: r.is_official,
        // Solo las rutas sin autor pueden ser oficiales (routes_official_check, 022).
        ...(r.is_official ? { author_id: null, origin: 'oficial' } : {}),
      })
      if (r.id) ok(await sb.from('routes').update(fila).eq('id', r.id))
      else ok(await sb.from('routes').insert({ origin: 'dibujada', path: [], ...fila }))
    },
    async guardarClub(c) {
      const fila = soloDefinidas({
        name: c.name,
        description: c.description,
        location: c.location,
        city: c.city,
        meeting_place: c.meeting_place,
      })
      if (c.id) ok(await sb.from('clubs').update(fila).eq('id', c.id))
      else {
        const yo = (await sb.auth.getUser()).data.user?.id
        if (!yo) throw new Error('La sesión expiró. Vuelve a entrar.')
        ok(await sb.from('clubs').insert({ kind: 'grupo', owner_id: yo, ...fila }))
      }
    },
    async archivarClub(id, archivar) {
      ok(
        await sb
          .from('clubs')
          .update({ hidden_at: archivar ? new Date().toISOString() : null })
          .eq('id', id)
      )
    },
    async editarPerfil(id, p) {
      ok(
        await sb.rpc('admin_editar_perfil', {
          uid: id,
          p_username: p.username.trim(),
          p_full_name: p.full_name?.trim() || null,
          p_bio: p.bio?.trim() || null,
          p_location: p.location?.trim() || null,
        })
      )
    },
    async borrarPublicacion(id) {
      ok(await sb.from('activities').delete().eq('id', id))
    },
  }
}

/** Formatos y peso que acepta el bucket event-covers (056): JPG, WEBP o PNG hasta 3 MB. */
export const PORTADA_TIPOS = ['image/jpeg', 'image/webp', 'image/png']
export const PORTADA_MAX_BYTES = 3 * 1024 * 1024

/** Motivo por el que una portada no se puede subir, o null si sirve. */
export function errorPortada(a: { type: string; size: number }): string | null {
  if (!PORTADA_TIPOS.includes(a.type)) return 'La portada debe ser JPG, WEBP o PNG.'
  if (a.size > PORTADA_MAX_BYTES) return 'La portada pesa más de 3 MB.'
  return null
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
    avatar_url: null,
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
      club_id: 'c1',
      distance_km: 5,
      published: true,
    },
    {
      id: 'e2',
      title: 'Trail Podocarpus',
      description: 'Salida grupal de montaña.',
      starts_at: fechaDemo(ahora, 6, 6, 30),
      location: 'Cajanuma',
      club_id: 'c3',
      distance_km: 18,
      published: false,
    },
    {
      id: 'e4',
      title: 'Media Maratón de Loja',
      description: 'Circuito por la ciudad con hidratación cada 5 km.',
      starts_at: fechaDemo(ahora, 20, 6),
      location: 'Estadio Reina del Cisne',
      club_id: 'c1',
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
      ['loja-orillas-zamora', 'Orillas del Zamora', 6.1, 'Moderado', 54, true, -3.9935, -79.2015],
      ['loja-villonaco', 'Subida al Villonaco', 9.4, 'Difícil', 512, true, -3.9985, -79.2635],
      ['loja-pucara', 'Parque Pucará Podocarpus', 5.3, 'Moderado', 140, true, -4.0105, -79.1945],
      ['r-pavas', 'Mirador Las Pavas', 7.8, 'Difícil', 186, false, -4.0005, -79.1905],
    ] as const
  ).map(([id, name, km, dif, desnivel, oficial, lat, lng], i) => ({
    id,
    name,
    distance_km: km,
    difficulty: dif,
    elevation_m: desnivel,
    is_official: oficial,
    is_public: true,
    description: '',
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
  const actividadDemo = (): ActividadReciente[] =>
    usuarios.slice(0, 5).map((u, i) => ({
      id: `act${i}`,
      usuario_id: u.id,
      nombre: u.full_name ?? u.username,
      usuario: u.username,
      avatar_url: null,
      titulo: rutas[i % rutas.length].name,
      inicio: fechaDemo(ahora, -i, 6 + i),
      km: Math.round((4 + i * 1.3) * 10) / 10,
      ritmo_seg: 300 + i * 15,
      desnivel: rutas[i % rutas.length].elevation_m,
      puntos: rutas[i % rutas.length].path,
    }))
  const rachaDe = (u: UsuarioAdmin, riesgo: boolean): RachaAdmin => ({
    id: u.id,
    nombre: u.full_name ?? u.username,
    usuario: u.username,
    avatar_url: null,
    actual: riesgo ? 12 : 8,
    mejor: riesgo ? 12 : 18,
    ultima: fechaDemo(ahora, riesgo ? -1 : 0, 7).slice(0, 10),
  })
  const perfiles = new Map<string, { bio: string | null; location: string | null }>()
  const usuarioFicha = (id: string): FichaUsuario | null => {
    const u = usuarios.find((x) => x.id === id)
    if (!u) return null
    const perfil = perfiles.get(id)
    const riesgo = id === 'u1' || id === 'u6'
    const propias = actividadDemo().filter((a) => a.usuario_id === id)
    return {
      id: u.id,
      username: u.username,
      full_name: u.full_name,
      avatar_url: null,
      bio: perfil ? perfil.bio : id === 'u0' ? 'Salgo de Jipiro entre semana, ritmo suave.' : null,
      location: perfil ? perfil.location : 'Loja',
      created_at: u.created_at,
      suspended_at: u.suspended_at,
      role: u.role,
      carreras: u.carreras,
      km: u.km,
      seguidores: 12 + u.carreras,
      siguiendo: 8,
      racha: {
        actual: riesgo ? 12 : 6,
        mejor: 18,
        semanal: 2,
        meta: 3,
        carreras_semana: riesgo ? 2 : 3,
        ultima: fechaDemo(ahora, riesgo ? -1 : 0, 6).slice(0, 10),
        en_riesgo: riesgo,
      },
      logros: [
        { codigo: 'km_5', titulo: '5 km', fecha: fechaDemo(ahora, -40, 8) },
        { codigo: 'racha_7', titulo: 'Racha de 7 días', fecha: fechaDemo(ahora, -12, 8) },
      ],
      carreras_recientes: (propias.length ? propias : [actividadDemo()[0]])
        .filter(Boolean)
        .slice(0, 5)
        .map((a) => ({
          id: a.id,
          titulo: a.titulo,
          inicio: a.inicio,
          km: a.km,
          ritmo_seg: a.ritmo_seg,
          desnivel: a.desnivel,
          publica: true,
          puntos: a.puntos,
          duracion_seg: a.ritmo_seg ? Math.round(a.ritmo_seg * a.km) : null,
        })),
      rutas:
        id === 'u0'
          ? [{ id: rutas[0].id, nombre: rutas[0].name, veces: 4, ultima: fechaDemo(ahora, 0, 7) }]
          : [],
      eventos:
        id === 'u0'
          ? [
              {
                id: 'e3',
                titulo: eventos[0].title,
                inicio: eventos[0].starts_at,
                lugar: eventos[0].location,
              },
            ]
          : [],
    }
  }
  const rutaFicha = (id: string): FichaRuta | null => {
    const r = rutas.find((x) => x.id === id)
    if (!r) return null
    return {
      id: r.id,
      name: r.name,
      distance_km: r.distance_km,
      elevation_m: r.elevation_m,
      difficulty: r.difficulty,
      is_official: r.is_official,
      rating_avg: r.is_official ? 4.6 : 4.1,
      rating_count: 12,
      path: r.path,
      elevation_profile: [
        r.elevation_m * 0.2,
        r.elevation_m * 0.5,
        r.elevation_m,
        r.elevation_m * 0.4,
      ],
      fotos: [],
      resenas: [
        {
          nombre: 'Daniela Cueva',
          rating: 5,
          comment: 'Plano y con gente a primera hora.',
          fecha: fechaDemo(ahora, -3, 8),
        },
      ],
      corredores: usuarios.slice(0, 3).map((u, i) => ({
        id: u.id,
        nombre: u.full_name ?? u.username,
        usuario: u.username,
        veces: 4 - i,
        ultima: fechaDemo(ahora, -i, 6),
      })),
    }
  }
  const eventoFicha = (id: string): FichaEvento | null => {
    const e = eventos.find((x) => x.id === id)
    if (!e) return null
    return {
      id: e.id,
      title: e.title,
      description: e.description,
      starts_at: e.starts_at,
      location: e.location,
      distance_km: e.distance_km,
      published: e.published,
      cupo: 200,
      route_id: id === 'e3' ? 'loja-jipiro' : null,
      inscritos: usuarios.slice(0, 4).map((u) => ({
        id: u.id,
        nombre: u.full_name ?? u.username,
        usuario: u.username,
        estado: 'going',
        fecha: fechaDemo(ahora, -2, 11),
      })),
      resultados: [],
    }
  }
  const clubBase = { location: 'Loja', city: 'Loja', hidden_at: null }
  const clubesDemo: (ClubAdmin & { meeting_place: string })[] = [
    { id: 'c1', name: 'Club Gacelas Loja', description: 'Club principal.' },
    { id: 'c2', name: 'Runners UNL', description: 'Universitarios.' },
    { id: 'c3', name: 'Trail Podocarpus', description: 'Salidas de montaña los domingos.' },
    { id: 'c4', name: 'Madrugadores Jipiro', description: 'Rodajes suaves a las 06:00.' },
  ].map((c) => ({
    ...clubBase,
    ...c,
    meeting_place: c.id === 'c4' ? 'Parque Jipiro' : 'Puerta de la Ciudad',
  }))
  const publicacionesBorradas = new Set<string>()
  /** Mismo control de nombre unico que clubs_nombre_unico (034). */
  const nombreUsado = (lista: { id: string; name: string }[], name: string, id?: string) =>
    lista.some((x) => x.id !== id && x.name.trim().toLowerCase() === name.trim().toLowerCase())
  const clubFicha = (id: string): FichaClub | null => {
    const c = clubesDemo.find((x) => x.id === id)
    if (!c) return null
    return {
      ...c,
      location: c.location ?? 'Loja',
      city: c.city ?? 'Loja',
      members_count: 18,
      meeting_place: c.meeting_place,
      training_days: [2, 4, 6],
      training_time: '06:00:00',
      level: 'todos',
      kind: 'grupo',
      logo_path: null,
      cover_path: null,
      km_4sem: 420,
      miembros: usuarios.slice(0, 4).map((u, i) => ({
        id: u.id,
        nombre: u.full_name ?? u.username,
        usuario: u.username,
        role: i === 0 ? 'owner' : 'member',
      })),
      posts: [
        {
          body: 'Salida del sábado, ritmo suave.',
          autor: 'Andrea Montaño',
          fecha: fechaDemo(ahora, -1, 18),
        },
      ],
    }
  }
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
    clubes: () => Promise.resolve(clubesDemo),
    async borrarClub(id) {
      const i = clubesDemo.findIndex((c) => c.id === id)
      if (i >= 0) clubesDemo.splice(i, 1)
    },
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
    actividadReciente: () => Promise.resolve(actividadDemo()),
    feed: () =>
      Promise.resolve(
        actividadDemo()
          .filter((a) => !publicacionesBorradas.has(a.id))
          .map((a, i) => ({
            id: a.id,
            usuario_id: a.usuario_id,
            autor: a.nombre,
            titulo: a.titulo,
            inicio: a.inicio,
            km: a.km,
            ritmo_seg: a.ritmo_seg,
            likes: 3 - (i % 3),
            imagen: null,
          }))
      ),
    rachas: () =>
      Promise.resolve({
        vigentes: usuarios.slice(0, 4).map((u, i) => rachaDe(u, i === 1)),
        en_riesgo: [usuarios[1], usuarios[6]].map((u) => rachaDe(u, true)),
      }),
    usuarioFicha: (id) => Promise.resolve(usuarioFicha(id)),
    rutaFicha: (id) => Promise.resolve(rutaFicha(id)),
    eventoFicha: (id) => Promise.resolve(eventoFicha(id)),
    clubFicha: (id) => Promise.resolve(clubFicha(id)),
    async borrarEvento(id) {
      const i = eventos.findIndex((e) => e.id === id)
      if (i >= 0) eventos.splice(i, 1)
    },
    async subirPortadaEvento(archivo) {
      const error = errorPortada(archivo)
      if (error) throw new Error(error)
      return typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(archivo)
        : '/images/landing-mapa-hero.webp'
    },
    async guardarRuta(r) {
      if (nombreUsado(rutas, r.name, r.id)) throw new Error('Ya existe una ruta con ese nombre.')
      const i = rutas.findIndex((x) => x.id === r.id)
      if (i >= 0) rutas[i] = { ...rutas[i], ...soloDefinidas(r) }
      else
        rutas.unshift({
          distance_km: 0,
          difficulty: 'Fácil',
          elevation_m: 0,
          is_official: false,
          is_public: true,
          description: '',
          path: [],
          ...soloDefinidas(r),
          name: r.name,
          id: 'r' + Date.now().toString(36),
        })
    },
    async guardarClub(c) {
      if (nombreUsado(clubesDemo, c.name, c.id))
        throw new Error('Ya existe un club con ese nombre.')
      const i = clubesDemo.findIndex((x) => x.id === c.id)
      if (i >= 0) clubesDemo[i] = { ...clubesDemo[i], ...soloDefinidas(c) }
      else
        clubesDemo.unshift({
          ...clubBase,
          description: '',
          meeting_place: '',
          ...soloDefinidas(c),
          name: c.name,
          id: 'c' + Date.now().toString(36),
        })
    },
    async archivarClub(id, archivar) {
      const c = clubesDemo.find((x) => x.id === id)
      if (c) c.hidden_at = archivar ? new Date().toISOString() : null
    },
    async editarPerfil(id, p) {
      const u = usuarios.find((x) => x.id === id)
      if (!u) return
      if (usuarios.some((x) => x.id !== id && x.username === p.username.trim()))
        throw new Error('Ese nombre de usuario ya está en uso.')
      u.username = p.username.trim()
      u.full_name = p.full_name?.trim() || null
      perfiles.set(id, { bio: p.bio?.trim() || null, location: p.location?.trim() || null })
    },
    async borrarPublicacion(id) {
      publicacionesBorradas.add(id)
    },
  }
}
