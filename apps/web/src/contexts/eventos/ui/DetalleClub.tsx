import { abrirEnlace, GaleriaClub } from './GaleriaClub'
import { destinoEnlace } from '../domain/clubes'
import {
  haceCuanto,
  iniciales,
  kmSemanaClub,
  proximaSalida,
  textoCorrenAqui,
  textoMiRol,
} from '../domain/detalleClub'
import { Portada } from '../../../shared/ui/Portada'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAviso } from '../../../hooks'
import { LogoClub } from './Clubes'
import type { Evento } from '../../../mocks/data'
import { Aviso, BotonTexto, Dialogo } from '../../../shared/ui/ui'
import { ModalReporte } from '../../comunidad'
import { useIdentidad } from '../../identidad/api'
import { yaReportado } from '../../moderacion/api'
import {
  accionClub,
  clubes,
  ETIQUETA_NIVEL,
  ETIQUETA_ROL,
  ETIQUETA_TIPO,
  estaLleno,
  eventoDesdeFila,
  puedeGestionar,
  textoHorario,
  textoRitmo,
  urlPublica,
  type Club,
  type MiembroClub,
  type PostClub,
} from '../api'
import { Unidades } from '../../../shared/lib/geo'
import { EsqueletoPantalla } from '../../../shared/ui/Esqueletos'
import { useActividad } from '../../actividad/api'
import { posicionSemanal, rankingClub, useComunidad } from '../../comunidad/api'

type Pestana = 'muro' | 'ranking' | 'eventos' | 'grupos' | 'miembros'

const BOTON_PRINCIPAL =
  'w-full h-[58px] rounded-[20px] bg-gradient-to-r from-c2-morado to-fuchsia-500 active:scale-[0.98] text-white flex items-center justify-center gap-2 text-[16px] font-semibold shadow-[0_8px_22px_rgba(168,85,247,0.45)] transition disabled:opacity-60 disabled:shadow-none'
const BOTON_SECUNDARIO =
  'h-11 px-4 rounded-full bg-c2-s2 border border-white/10 text-[14px] font-semibold text-text-primary disabled:opacity-60'
const TARJETA = 'rounded-[22px] bg-c2-card border border-white/10'
const COLORES_AVATAR = [
  'border-c2-violeta text-c2-violeta',
  'border-c2-menta text-c2-menta',
  'border-c2-cielo text-c2-cielo',
  'border-amber-400 text-amber-300',
  'border-rose-400 text-rose-300',
]

function Avatar({ nombre, i = 0, tam = 'w-9 h-9' }: { nombre: string; i?: number; tam?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`${tam} shrink-0 rounded-full border-2 bg-c2-bg flex items-center justify-center text-[11px] font-bold ${COLORES_AVATAR[i % COLORES_AVATAR.length]}`}
    >
      {iniciales(nombre)}
    </span>
  )
}

function Rotulo({ children }: { children: ReactNode }) {
  return (
    <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-c2-violeta">
      {children}
    </span>
  )
}

/**
 * Detalle de un grupo o comunidad (igual en Android). Quien no es miembro ve la presentación, la
 * próxima salida y el botón para unirse; quien es miembro ve las pestañas Muro, Ranking, Eventos y
 * Miembros (y Grupos en una comunidad).
 */
export function DetalleClub() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const sesion = useIdentidad((s) => s.sesion)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const carreras = useActividad((s) => s.carreras)
  const remotas = useComunidad((s) => s.publicaciones)
  const [club, setClub] = useState<Club | null | undefined>(undefined)
  const [miembros, setMiembros] = useState<MiembroClub[]>([])
  const [posts, setPosts] = useState<PostClub[]>([])
  const [eventos, setEventos] = useState<Evento[]>([])
  const [yoId, setYoId] = useState<string | null>(null)
  const [texto, setTexto] = useState('')
  const [aviso, mostrarAviso] = useAviso()
  const [comunidad, setComunidad] = useState<Club | null>(null)
  const [gruposComunidad, setGruposComunidad] = useState<Club[]>([])
  const [reportando, setReportando] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [pestana, setPestana] = useState<Pestana>('muro')
  const [ahora] = useState(() => Date.now())

  const cargar = useCallback(async () => {
    const c = await clubes.detalle(id).catch(() => null)
    setClub(c)
    if (!c) return
    const [m, p, e, yo] = await Promise.all([
      clubes.miembros(id),
      clubes.posts(id).catch(() => []),
      clubes.eventos(id).catch(() => []),
      clubes.uid(),
    ])
    setMiembros(m)
    setPosts(p)
    setEventos(e.map((f) => eventoDesdeFila(f, yo ?? undefined)))
    setYoId(yo)
    setComunidad(c.comunidadId ? await clubes.detalle(c.comunidadId).catch(() => null) : null)
    setGruposComunidad(c.tipo === 'comunidad' ? await clubes.grupos(c.id).catch(() => []) : [])
  }, [id])
  useEffect(() => {
    void cargar()
  }, [cargar, sesion])
  useEffect(() => {
    if (!id || !sesion) return
    return clubes.escucharPosts(id, () => void cargar())
  }, [id, sesion, cargar])

  if (club === undefined) return <EsqueletoPantalla testId="cargando-club" />
  if (club === null)
    return (
      <main className="p-6 text-text-secondary">
        No encontramos este grupo o comunidad.{' '}
        <Link to="/comunidad/clubes" className="text-primary-400 underline">
          Ver grupos
        </Link>
      </main>
    )

  const yo = miembros.find((m) => m.usuarioId === yoId) ?? null
  const activo = yo?.estado === 'active'
  const gestiono = activo && puedeGestionar(yo?.rol)
  const lleno = estaLleno(club)
  const accion = sesion ? accionClub(yo, club.conAprobacion, club.tipo, lleno) : null
  const esGrupo = club.tipo === 'grupo'
  const portada = urlPublica(club.portada)
  const horario = textoHorario(club.dias, club.hora)
  const intentar = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn()
      mostrarAviso(ok)
      await cargar()
    } catch (e) {
      mostrarAviso(e instanceof Error ? e.message : 'Algo salió mal')
    }
  }
  const activos = miembros.filter((m) => m.estado === 'active')
  const pendientes = miembros.filter((m) => m.estado === 'pending')
  const filas = rankingClub(carreras, sesion?.nombre ?? 'Tú', yoId, remotas, activos, ahora)
  const km = kmSemanaClub(filas)
  const salida = esGrupo ? proximaSalida(club.dias, club.hora, ahora) : null
  const textoMiembros = `${club.miembros}${club.cupo != null ? `/${club.cupo}` : ''}`
  const etiquetaMiembros = club.miembros === 1 && club.cupo == null ? 'miembro' : 'miembros'

  const unirseOSalir = () =>
    void (yo
      ? intentar(() => clubes.salir(id), 'Saliste')
      : intentar(() => clubes.unirse(id), club.conAprobacion ? 'Solicitud enviada' : 'Te uniste'))

  const compartir = async () => {
    const url = `${location.origin}/comunidad/clubes/${id}`
    try {
      if (navigator.share) await navigator.share({ title: club.nombre, url })
      else {
        await navigator.clipboard.writeText(url)
        mostrarAviso('Enlace copiado')
      }
    } catch {
      // La persona cerró el menú de compartir.
    }
  }

  const tarjetaSalida = esGrupo && (
    <section className={`${TARJETA} p-4 space-y-3`} data-testid="proxima-salida">
      <Rotulo>{salida ? 'Próxima salida' : 'Cuándo salen'}</Rotulo>
      <div className="flex gap-3">
        {salida && (
          <div className="w-[64px] h-[72px] shrink-0 rounded-2xl bg-white text-[#0b0813] flex flex-col items-center justify-center">
            <span className="text-[11px] font-bold text-c2-morado">{salida.dia}</span>
            <span className="cifra-c2 text-[30px] leading-none">{salida.numero}</span>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold text-text-primary">
            {[club.hora, club.lugarEncuentro || null].filter(Boolean).join(' · ') ||
              'Lugar y hora por definir'}
          </p>
          {club.ciudad && <p className="text-[13px] text-c2-muted">{club.ciudad}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5" data-testid="datos-grupo">
            {[
              ETIQUETA_NIVEL[club.nivel],
              textoRitmo(club.ritmoSegKm) || 'Ritmo libre',
              horario || 'Días por definir',
            ].map((t) => (
              <span
                key={t}
                className="h-7 px-2.5 rounded-full bg-c2-s2 border border-white/10 text-[12px] font-semibold text-text-primary flex items-center"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
      {(club.punto || club.enlace) && (
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
          {club.punto ? (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${club.punto.lat},${club.punto.lng}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-c2-violeta"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                location_on
              </span>
              Cómo llegar
            </a>
          ) : (
            <span />
          )}
          {club.enlace && (
            <button
              type="button"
              onClick={() => abrirEnlace(club.enlace!)}
              data-testid="enlace-club"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-c2-muted"
            >
              {destinoEnlace(club.enlace) ?? 'Visitar'}
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                chevron_right
              </span>
            </button>
          )}
        </div>
      )}
    </section>
  )

  const listaPosts = (
    <ul className="space-y-3" data-testid="posts-club">
      {posts.map((p, i) => (
        <li key={p.id} className={`${TARJETA} p-4`}>
          <div className="flex items-center gap-3">
            <Avatar nombre={p.nombre} i={i + 3} />
            <div className="flex-1 min-w-0">
              <span className="block font-semibold text-text-primary truncate">{p.nombre}</span>
              <span className="block text-[12px] text-c2-muted">
                {haceCuanto(p.creadoMs, ahora)}
              </span>
            </div>
            {(p.usuarioId === yoId || gestiono) && (
              <button
                onClick={() => void intentar(() => clubes.borrarPost(p.id), 'Publicación borrada')}
                aria-label={`Borrar publicación de ${p.nombre}`}
                className="w-9 h-9 rounded-full flex items-center justify-center text-c2-muted hover:text-peligro-texto"
              >
                <span className="material-symbols-outlined text-[19px]">delete</span>
              </button>
            )}
          </div>
          <p className="mt-2 text-[15px] text-text-primary whitespace-pre-wrap break-words">
            {p.texto}
          </p>
        </li>
      ))}
    </ul>
  )

  const pieAcciones = (
    <div className="flex flex-wrap items-center gap-4 pt-2">
      {sesion && club.ownerId !== yoId && (
        <button
          type="button"
          data-testid="reportar-club"
          onClick={() =>
            yaReportado(club.tipo, club.id) ? mostrarAviso('Ya lo reportaste') : setReportando(true)
          }
          className="inline-flex items-center gap-1 text-[13px] text-c2-muted hover:text-c2-peligro"
        >
          <span className="material-symbols-outlined text-[16px]">flag</span>
          {esGrupo ? 'Reportar grupo' : 'Reportar comunidad'}
        </button>
      )}
      {yo?.rol === 'owner' && (
        <button
          type="button"
          data-testid="eliminar-club"
          onClick={() => setBorrando(true)}
          className="inline-flex items-center gap-1 text-[13px] text-peligro-texto"
        >
          <span className="material-symbols-outlined text-[16px]">delete</span>
          {esGrupo ? 'Eliminar grupo' : 'Eliminar comunidad'}
        </button>
      )}
    </div>
  )

  const listaGrupos = (
    <section aria-labelledby="titulo-grupos" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 id="titulo-grupos" className="text-[17px] font-bold text-text-primary">
          Grupos ({gruposComunidad.length})
        </h2>
        {sesion && (
          <Link
            to={`/comunidad/clubes/nuevo?tipo=grupo&comunidad=${id}`}
            className="text-[14px] font-semibold text-c2-violeta"
          >
            + Registrar grupo
          </Link>
        )}
      </div>
      {gruposComunidad.length === 0 ? (
        <p className="text-sm text-c2-muted">Aún no hay grupos en esta comunidad.</p>
      ) : (
        <ul className="space-y-2">
          {gruposComunidad.map((g) => (
            <li key={g.id}>
              <Link
                to={`/comunidad/clubes/${g.id}`}
                className={`${TARJETA} flex items-center gap-3 p-3`}
              >
                <LogoClub club={g} />
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-text-primary truncate">{g.nombre}</span>
                  <span className="block text-xs text-c2-muted truncate">
                    {g.miembros} miembros · {textoHorario(g.dias, g.hora) || g.lugarEncuentro}
                  </span>
                </span>
                <span className="material-symbols-outlined text-c2-muted" aria-hidden="true">
                  chevron_right
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )

  const dialogos = (
    <>
      <ModalReporte
        tipo={club.tipo}
        postId={reportando ? club.id : null}
        onCerrar={() => setReportando(false)}
        onEnviado={(ok) => {
          setReportando(false)
          mostrarAviso(ok ? 'Reporte enviado' : 'No se pudo enviar el reporte. Revisa tu conexión')
        }}
      />
      <Dialogo
        titulo={esGrupo ? 'Eliminar grupo' : 'Eliminar comunidad'}
        abierto={borrando}
        peligro
        onCerrar={() => setBorrando(false)}
        acciones={
          <>
            <BotonTexto onClick={() => setBorrando(false)}>Cancelar</BotonTexto>
            <BotonTexto
              peligro
              onClick={() =>
                void clubes
                  .eliminar(id)
                  .then(() => navigate(`/comunidad/clubes${esGrupo ? '' : '?tipo=comunidad'}`))
                  .catch(() => mostrarAviso('No se pudo eliminar'))
              }
            >
              Eliminar
            </BotonTexto>
          </>
        }
      >
        <p className="text-text-secondary text-sm">
          Se borran sus miembros, publicaciones y eventos. No se puede deshacer.
          {!esGrupo && ' Los grupos de la comunidad siguen existiendo sin comunidad.'}
        </p>
      </Dialogo>
      <Aviso mensaje={aviso} />
    </>
  )

  // ---------- Quien todavía no es miembro: presentación y unirse ----------
  if (!activo) {
    const conBarra = Boolean(accion) || !sesion
    return (
      <main
        className={`w-full min-h-screen bg-c2-bg lg:max-w-2xl lg:mx-auto ${conBarra ? 'pb-40' : 'pb-12'}`}
      >
        <div className="relative">
          <Portada
            src={portada}
            alt={`Portada de ${club.nombre}`}
            icono={club.tipo === 'comunidad' ? 'diversity_3' : 'directions_run'}
            className="h-[300px] lg:rounded-b-[28px]"
            testId="portada-detalle-club"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-c2-bg pointer-events-none" />
          <div className="absolute top-0 inset-x-0 flex justify-between p-4 pt-[max(env(safe-area-inset-top),16px)]">
            <button
              onClick={() => navigate('/comunidad/clubes')}
              aria-label="Volver"
              className="w-11 h-11 rounded-full bg-black/45 border border-white/15 backdrop-blur flex items-center justify-center text-white"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <button
              onClick={() => void compartir()}
              aria-label="Compartir"
              className="w-11 h-11 rounded-full bg-black/45 border border-white/15 backdrop-blur flex items-center justify-center text-white"
            >
              <span className="material-symbols-outlined">ios_share</span>
            </button>
          </div>
          <div className="absolute -bottom-6 left-5 right-5 flex items-end gap-3">
            <div className="rounded-2xl ring-4 ring-c2-bg">
              <LogoClub club={club} grande />
            </div>
            <div className="min-w-0 pb-1">
              <span className="inline-block h-6 px-2.5 rounded-full bg-c2-menta/15 border border-c2-menta/40 text-[11px] font-bold uppercase tracking-wide text-c2-menta leading-6">
                {ETIQUETA_TIPO[club.tipo]}
                {club.oculto && ' · Oculto por moderación'}
              </span>
              {comunidad && (
                <Link
                  to={`/comunidad/clubes/${comunidad.id}`}
                  className="block mt-1 text-[13px] font-semibold text-c2-violeta truncate"
                >
                  Parte de {comunidad.nombre} ›
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="px-5 pt-10 space-y-5">
          <div className="space-y-2">
            <h1 className="font-display italic uppercase text-[38px] leading-[0.95] text-text-primary">
              {club.nombre}
            </h1>
            {club.frase && (
              <p className="text-[17px] italic text-c2-violeta" data-testid="frase-club">
                “{club.frase}”
              </p>
            )}
            <p className="text-[15px] text-c2-muted">{club.descripcion || 'Sin descripción.'}</p>
          </div>

          <dl className="grid grid-cols-3 gap-3">
            <div>
              <dd data-testid="miembros-club">
                <span className="block cifra-c2 text-[30px] leading-none text-text-primary">
                  {textoMiembros}
                </span>{' '}
                <span className="text-[12px] text-c2-muted">{etiquetaMiembros}</span>
              </dd>
              <dt className="text-[12px] text-c2-muted">
                {club.conAprobacion ? 'Privado' : 'Público'}
                {lleno && ' · Cupo lleno'}
              </dt>
            </div>
            <div>
              <dd className="cifra-c2 text-[30px] leading-none text-c2-menta">
                {Unidades.texto(km, m, 0)}
              </dd>
              <dt className="mt-1 text-[12px] text-c2-muted">
                {Unidades.etiquetaDistancia(m)} esta semana
              </dt>
            </div>
            {esGrupo ? (
              <div>
                <dd className="cifra-c2 text-[30px] leading-none text-c2-cielo">
                  {club.dias.length}
                </dd>
                <dt className="mt-1 text-[12px] text-c2-muted">salidas por semana</dt>
              </div>
            ) : (
              <div>
                <dd className="cifra-c2 text-[30px] leading-none text-c2-cielo">
                  {gruposComunidad.length}
                </dd>
                <dt className="mt-1 text-[12px] text-c2-muted">grupos</dt>
              </div>
            )}
          </dl>

          {tarjetaSalida}

          {activos.length > 0 && (
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                {activos.slice(0, 5).map((x, i) => (
                  <Avatar key={x.usuarioId} nombre={x.nombre} i={i} />
                ))}
              </div>
              <p className="text-[14px] font-semibold text-text-primary">
                {textoCorrenAqui(
                  activos.map((x) => x.nombre),
                  club.miembros
                )}
              </p>
            </div>
          )}

          {club.contacto && <p className="text-sm text-c2-muted">Contacto: {club.contacto}</p>}

          {!esGrupo && listaGrupos}

          <GaleriaClub clubId={club.id} gestiono={false} onAviso={mostrarAviso} />

          {!club.conAprobacion && posts.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-[17px] font-bold text-text-primary">Del muro</h2>
              {listaPosts}
            </section>
          )}

          {pieAcciones}
        </div>

        {conBarra && (
          <footer className="fixed bottom-0 inset-x-0 z-20 bg-c2-bg/95 backdrop-blur border-t border-white/10 px-5 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">
            <div className="max-w-2xl mx-auto space-y-2">
              {!sesion ? (
                <p className="text-sm text-c2-muted text-center">Inicia sesión para unirte.</p>
              ) : (
                <>
                  {club.conAprobacion && !yo && (
                    <p className="flex items-center gap-1.5 text-[13px] text-c2-muted">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        lock
                      </span>
                      {esGrupo ? 'Grupo privado' : 'Comunidad privada'}: un admin aprueba tu
                      solicitud
                    </p>
                  )}
                  <button
                    data-testid="accion-club"
                    disabled={yo?.estado === 'pending'}
                    onClick={unirseOSalir}
                    className={BOTON_PRINCIPAL}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {yo?.estado === 'pending' ? 'hourglass_top' : 'check_circle'}
                    </span>
                    {accion}
                  </button>
                </>
              )}
            </div>
          </footer>
        )}
        {sesion && !yo && lleno && (
          <p className="px-5 pt-4 text-sm text-c2-muted">El grupo está lleno.</p>
        )}
        {dialogos}
      </main>
    )
  }

  // ---------- Miembro: pestañas ----------
  const pestanas: { id: Pestana; nombre: string }[] = [
    { id: 'muro', nombre: 'Muro' },
    { id: 'ranking', nombre: 'Ranking' },
    { id: 'eventos', nombre: 'Eventos' },
    ...(esGrupo ? [] : [{ id: 'grupos' as const, nombre: 'Grupos' }]),
    { id: 'miembros', nombre: 'Miembros' },
  ]
  const posicion = posicionSemanal(filas)
  const maxKm = Math.max(1, ...filas.map((f) => f.km))
  const podio = filas.slice(0, 3)

  return (
    <main className="w-full min-h-screen bg-c2-bg pb-16 lg:max-w-2xl lg:mx-auto">
      <header className="relative">
        <Portada
          src={portada}
          alt={`Portada de ${club.nombre}`}
          icono={club.tipo === 'comunidad' ? 'diversity_3' : 'directions_run'}
          className="h-[168px] lg:rounded-b-[28px]"
          testId="portada-detalle-club"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-c2-bg pointer-events-none" />
        <div className="absolute inset-x-0 top-0 flex items-center gap-3 px-4 pt-[max(env(safe-area-inset-top),16px)]">
          <button
            onClick={() => navigate('/comunidad/clubes')}
            aria-label="Volver"
            className="w-11 h-11 shrink-0 rounded-full bg-black/45 border border-white/15 backdrop-blur flex items-center justify-center text-white"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <LogoClub club={club} />
          <div className="flex-1 min-w-0">
            <h1 className="font-display italic uppercase text-[24px] leading-none text-white truncate">
              {club.nombre}
            </h1>
            <p className="mt-1 text-[13px] text-white/80 truncate">
              <span data-testid="miembros-club">
                {textoMiembros} {etiquetaMiembros}
              </span>{' '}
              · {yo ? textoMiRol(yo.rol, club.tipo) : ''}
            </p>
          </div>
          {gestiono && (
            <button
              onClick={() => navigate(`/comunidad/clubes/${id}/editar`)}
              aria-label="Editar"
              data-testid="editar-club"
              className="w-11 h-11 shrink-0 rounded-full bg-black/45 border border-white/15 backdrop-blur flex items-center justify-center text-white"
            >
              <span className="material-symbols-outlined">edit</span>
            </button>
          )}
        </div>
        <div
          role="tablist"
          aria-label="Secciones del grupo"
          className="absolute -bottom-6 left-4 right-4 flex gap-1 p-1 rounded-full bg-c2-card/95 border border-white/10 backdrop-blur overflow-x-auto"
        >
          {pestanas.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={pestana === p.id}
              onClick={() => setPestana(p.id)}
              className={`flex-1 min-w-[72px] h-10 rounded-full text-[14px] font-semibold ${
                pestana === p.id
                  ? 'bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white'
                  : 'text-c2-muted'
              }`}
            >
              {p.nombre}
              {p.id === 'muro' && gestiono && pendientes.length > 0 && (
                <span className="ml-1 inline-block w-2 h-2 rounded-full bg-amber-400 align-middle" />
              )}
            </button>
          ))}
        </div>
      </header>

      <div className="px-4 pt-11 space-y-4">
        {pestana === 'muro' && (
          <>
            {gestiono && pendientes.length > 0 && (
              <section
                className="rounded-[22px] bg-amber-400/[0.06] border border-amber-400/40 p-4 space-y-3"
                aria-labelledby="titulo-solicitudes"
              >
                <h2
                  id="titulo-solicitudes"
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-amber-300"
                >
                  {pendientes.length}{' '}
                  {pendientes.length === 1 ? 'solicitud para unirse' : 'solicitudes para unirse'}
                </h2>
                <ul className="space-y-2" data-testid="solicitudes">
                  {pendientes.map((x, i) => (
                    <li key={x.usuarioId} className="flex items-center gap-2">
                      <Avatar nombre={x.nombre} i={i + 2} tam="w-8 h-8" />
                      <span className="flex-1 min-w-0 font-semibold text-text-primary truncate">
                        {x.nombre}
                      </span>
                      <button
                        onClick={() =>
                          void intentar(() => clubes.salir(id, x.usuarioId), 'Solicitud rechazada')
                        }
                        className="h-9 px-3 rounded-full bg-c2-s2 border border-white/10 text-text-primary text-[13px] font-semibold"
                      >
                        Rechazar
                      </button>
                      <button
                        onClick={() =>
                          void intentar(() => clubes.aprobar(id, x.usuarioId), 'Solicitud aprobada')
                        }
                        className="h-9 px-3 rounded-full bg-c2-menta text-[#0b0813] text-[13px] font-bold"
                      >
                        Aprobar
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {tarjetaSalida}
            <form
              className="flex items-center gap-2 rounded-full bg-c2-card border border-white/10 p-1.5 pl-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (!texto.trim()) return
                void intentar(() => clubes.publicar(id, texto), 'Publicado').then(() =>
                  setTexto('')
                )
              }}
            >
              <Avatar nombre={sesion?.nombre ?? 'Tú'} tam="w-8 h-8" />
              <input
                aria-label="Escribe al grupo"
                placeholder={esGrupo ? 'Escribe algo al grupo…' : 'Escribe algo a la comunidad…'}
                value={texto}
                maxLength={1000}
                onChange={(e) => setTexto(e.target.value)}
                className="flex-1 min-w-0 h-10 bg-transparent text-text-primary placeholder-c2-muted text-[15px] outline-none"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-full bg-c2-violeta text-[#0b0813] text-[14px] font-bold"
                data-testid="publicar-club"
              >
                Publicar
              </button>
            </form>
            {posts.length === 0 ? (
              <p className="text-sm text-c2-muted text-center py-6">
                Aún no hay publicaciones. Escribe la primera.
              </p>
            ) : (
              listaPosts
            )}
            <GaleriaClub clubId={club.id} gestiono={Boolean(gestiono)} onAviso={mostrarAviso} />
          </>
        )}

        {pestana === 'ranking' && (
          <section data-testid="ranking-club" className="space-y-4">
            <div className="flex items-end justify-between">
              <h2 className="font-display italic uppercase text-[26px] leading-none text-text-primary">
                Esta semana
              </h2>
              <span className="text-[12px] text-c2-muted">
                {Unidades.texto(km, m, 1)} {Unidades.etiquetaDistancia(m)} entre todos
              </span>
            </div>
            {filas.length === 0 ? (
              <p className="text-sm text-c2-muted py-6 text-center">
                Nadie ha registrado carreras esta semana. Sal a correr y abre la tabla.
              </p>
            ) : (
              <>
                <ol className="grid grid-cols-3 items-end gap-2" aria-label="Podio">
                  {[podio[1], podio[0], podio[2]].map((f, k) => {
                    if (!f) return <li key={k} />
                    const puesto = filas.indexOf(f) + 1
                    const alto =
                      puesto === 1 ? 'h-[148px]' : puesto === 2 ? 'h-[124px]' : 'h-[104px]'
                    const color =
                      puesto === 1
                        ? 'border-amber-400/60 bg-amber-400/[0.08] text-amber-300'
                        : puesto === 2
                          ? 'border-white/20 bg-c2-s2 text-text-primary'
                          : 'border-orange-400/50 bg-orange-400/[0.08] text-orange-300'
                    return (
                      <li key={f.nombre + puesto} className="flex flex-col items-center gap-2">
                        <Avatar nombre={f.nombre} i={puesto} tam="w-11 h-11" />
                        <div
                          className={`w-full ${alto} rounded-2xl border flex flex-col items-center justify-start pt-3 ${color}`}
                        >
                          <span className="cifra-c2 text-[30px] leading-none">{puesto}</span>
                          <span className="mt-1 text-[13px] font-bold text-text-primary truncate max-w-full px-1">
                            {f.propio ? 'Tú' : f.nombre.split(' ')[0]}
                          </span>
                          <span className="text-[12px] text-c2-muted">
                            {Unidades.texto(f.km, m, 1)} {Unidades.etiquetaDistancia(m)}
                          </span>
                        </div>
                      </li>
                    )
                  })}
                </ol>
                <ol className="space-y-2" start={4}>
                  {filas.slice(3).map((f, i) => (
                    <li
                      key={`${f.nombre}-${i}`}
                      className={`flex items-center gap-3 rounded-2xl p-3 border ${
                        f.propio
                          ? 'bg-c2-morado/15 border-c2-violeta/60'
                          : 'bg-c2-card border-white/10'
                      }`}
                    >
                      <span className="cifra-c2 w-6 text-[22px] text-c2-muted">{i + 4}</span>
                      <Avatar nombre={f.nombre} i={i} />
                      <div className="flex-1 min-w-0">
                        <span className="block font-semibold text-text-primary truncate">
                          {f.propio ? 'Tú' : f.nombre}
                        </span>
                        <span className="mt-1 block h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <span
                            className={`block h-full rounded-full ${f.propio ? 'bg-c2-menta' : 'bg-c2-violeta'}`}
                            style={{ width: `${(f.km / maxKm) * 100}%` }}
                          />
                        </span>
                      </div>
                      <span className="shrink-0 font-bold text-text-primary">
                        {Unidades.texto(f.km, m, 1)} {Unidades.etiquetaDistancia(m)}
                      </span>
                    </li>
                  ))}
                </ol>
                {posicion?.siguiente && (
                  <div
                    className="rounded-2xl bg-c2-menta/10 border border-c2-menta/30 p-4"
                    data-testid="te-faltan"
                  >
                    <p className="font-bold text-c2-menta">
                      Te faltan {Unidades.texto(posicion.siguiente.faltaKm, m, 1)}{' '}
                      {Unidades.etiquetaDistancia(m)} para pasar a{' '}
                      {posicion.siguiente.nombre.split(' ')[0]}
                    </p>
                    <p className="text-[13px] text-c2-muted">
                      Si lo logras antes del domingo, subes al {posicion.puesto - 1}.º puesto
                    </p>
                  </div>
                )}
              </>
            )}
            <p className="text-[12px] text-c2-muted">
              Cuenta los km que cada miembro registra en Gacelas.
            </p>
          </section>
        )}

        {pestana === 'eventos' && (
          <section aria-labelledby="titulo-eventos-club" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 id="titulo-eventos-club" className="text-[17px] font-bold text-text-primary">
                Próximos eventos
              </h2>
              {gestiono && (
                <Link
                  to={`/comunidad/eventos?club=${id}`}
                  className="text-[14px] font-semibold text-c2-violeta"
                  data-testid="crear-evento-club"
                >
                  + Crear
                </Link>
              )}
            </div>
            {eventos.length === 0 ? (
              <p className="text-sm text-c2-muted py-6 text-center">Sin eventos programados.</p>
            ) : (
              <ul className="space-y-2">
                {eventos.map((e) => (
                  <li key={e.id}>
                    <Link
                      to={`/comunidad/eventos/${e.id}`}
                      className={`${TARJETA} flex items-center gap-3 p-3`}
                    >
                      <span
                        className="w-11 h-11 rounded-xl bg-c2-morado/20 text-c2-violeta flex items-center justify-center"
                        aria-hidden="true"
                      >
                        <span className="material-symbols-outlined">event</span>
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-semibold text-text-primary truncate">
                          {e.titulo}
                        </span>
                        <span className="block text-sm text-c2-muted capitalize">
                          {e.fecha} · {e.hora}
                        </span>
                      </span>
                      <span className="material-symbols-outlined text-c2-muted" aria-hidden="true">
                        chevron_right
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {pestana === 'grupos' && listaGrupos}

        {pestana === 'miembros' && (
          <section aria-labelledby="titulo-miembros" className="space-y-3">
            <h2 id="titulo-miembros" className="text-[17px] font-bold text-text-primary">
              {activos.length} {activos.length === 1 ? 'miembro' : 'miembros'}
            </h2>
            <ul className="space-y-2" data-testid="lista-miembros">
              {activos.map((x, i) => (
                <li key={x.usuarioId} className={`${TARJETA} flex items-center gap-3 p-3`}>
                  <Avatar nombre={x.nombre} i={i} />
                  <span className="flex-1 min-w-0 font-semibold text-text-primary truncate">
                    {x.usuarioId === yoId ? `${x.nombre} (tú)` : x.nombre}
                  </span>
                  <span className="text-[12px] px-2 py-1 rounded-full bg-c2-s2 text-c2-muted">
                    {ETIQUETA_ROL[x.rol]}
                  </span>
                  {yo?.rol === 'owner' && x.rol !== 'owner' && (
                    <button
                      onClick={() =>
                        void intentar(
                          () =>
                            clubes.cambiarRol(
                              id,
                              x.usuarioId,
                              x.rol === 'admin' ? 'member' : 'admin'
                            ),
                          'Rol actualizado'
                        )
                      }
                      className="text-[12px] font-semibold text-c2-violeta"
                    >
                      {x.rol === 'admin' ? 'Quitar admin' : 'Hacer admin'}
                    </button>
                  )}
                  {gestiono && x.rol === 'member' && x.usuarioId !== yoId && (
                    <button
                      onClick={() =>
                        void intentar(() => clubes.salir(id, x.usuarioId), 'Miembro expulsado')
                      }
                      className="text-[12px] font-semibold text-peligro-texto"
                    >
                      Expulsar
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {club.contacto && <p className="text-sm text-c2-muted">Contacto: {club.contacto}</p>}
            {accion && (
              <button data-testid="accion-club" onClick={unirseOSalir} className={BOTON_SECUNDARIO}>
                {accion}
              </button>
            )}
            {pieAcciones}
          </section>
        )}
      </div>
      {dialogos}
    </main>
  )
}
