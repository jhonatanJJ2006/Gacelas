import { useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useEnlaces } from './enlaces'
import {
  ErrorCarga,
  FotoAvatar,
  Icono,
  ImagenCarga,
  SubNav,
  decimal1,
  entero,
  haceCuanto,
  useCarga,
  Confirmar,
} from './kit'
import { CargandoLista, useDeshacer } from './crud'
import { FichaPanel, type Seleccion } from './Fichas'
import { Usuarios } from './Usuarios'
import { ChipApp } from './ChipApp'
import { urlImagen } from './contenido'
import type { FuenteAdmin } from './fuente'
import type { ReporteAdmin } from './fuente'

type Vista = 'cuentas' | 'rachas' | 'publicaciones'

const ritmo = (seg: number | null) => {
  if (!seg) return '-'
  const s = Math.round(seg)
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}

/**
 * Dominio Usuarios: cuentas (tabla y ficha), rachas y publicaciones del feed (antes Rachas y
 * Comunidad en #266), cada una en su sub-pestana con su URL (?vista=).
 */
export function UsuariosDominio({ f }: { f: FuenteAdmin }) {
  const [params] = useSearchParams()
  const { href } = useEnlaces()
  const v = params.get('vista')
  const vista: Vista = v === 'rachas' || v === 'publicaciones' ? v : 'cuentas'
  const subnav = (
    <SubNav
      etiqueta="Secciones de usuarios"
      activo={vista}
      items={[
        { id: 'cuentas', etiqueta: 'Cuentas', a: href('usuarios') },
        { id: 'rachas', etiqueta: 'Rachas', a: href('usuarios', { vista: 'rachas' }) },
        {
          id: 'publicaciones',
          etiqueta: 'Publicaciones',
          a: href('usuarios', { vista: 'publicaciones' }),
        },
      ]}
    />
  )
  if (vista === 'rachas') return <Rachas f={f} subnav={subnav} />
  if (vista === 'publicaciones') return <Publicaciones f={f} subnav={subnav} />
  return <Usuarios f={f} subnav={subnav} />
}

const TARJETA = 'min-w-0 rounded-[22px] bg-c2-card border border-c2-linea/70 p-4 lg:p-5'

/** Tarjeta con titulo, como en Ajustes y Estadisticas. */
function Bloque({
  titulo,
  accion,
  children,
  testid,
  className = '',
}: {
  titulo: string
  accion?: ReactNode
  children: ReactNode
  testid?: string
  className?: string
}) {
  return (
    <section aria-label={titulo} className={`${TARJETA} ${className}`} data-testid={testid}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="text-[15px] font-bold text-text-primary">{titulo}</h2>
        {accion}
      </div>
      {children}
    </section>
  )
}

function SinNada({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="py-6 text-center">
      <p className="text-[15px] font-bold text-text-primary">{titulo}</p>
      <p className="mt-1 text-[13px] text-text-secondary">{texto}</p>
    </div>
  )
}

/** Resumen en una linea y las pestanas, como en Cuentas. */
function Encabezado({ resumen, subnav }: { resumen: ReactNode; subnav: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-[14px] text-text-secondary">{resumen}</p>
      {subnav}
    </div>
  )
}

const MEDALLA = [
  'bg-gradient-to-br from-amber-200 to-amber-500 text-[#3b2600]',
  'bg-gradient-to-br from-slate-100 to-slate-400 text-[#1f2430]',
  'bg-gradient-to-br from-orange-300 to-orange-700 text-white',
]

function Rachas({ f, subnav }: { f: FuenteAdmin; subnav: ReactNode }) {
  const [sel, setSel] = useState<Seleccion>(null)
  const rachas = useCarga(() => f.rachas(), [f])
  const riesgo = rachas.datos?.en_riesgo ?? []
  const vigentes = [...(rachas.datos?.vigentes ?? [])].sort((a, b) => b.actual - a.actual)
  const mejor = vigentes[0]
  const max = Math.max(1, ...vigentes.map((r) => r.actual))
  const cargado = rachas.datos != null
  return (
    <div className="flex flex-col gap-5" data-testid="pantalla-rachas">
      <Encabezado
        subnav={subnav}
        resumen={
          cargado ? (
            <>
              {entero(vigentes.length)}{' '}
              {vigentes.length === 1 ? 'racha vigente' : 'rachas vigentes'}
              {riesgo.length > 0 && (
                <>
                  {' · '}
                  <span className="text-amber-300 font-semibold">
                    {entero(riesgo.length)} {riesgo.length === 1 ? 'se corta' : 'se cortan'} hoy
                  </span>
                </>
              )}
            </>
          ) : (
            'Cargando rachas…'
          )
        }
      />
      <dl className="grid grid-cols-3 gap-2.5 sm:gap-4" data-testid="rachas-kpis">
        <div className={TARJETA}>
          <dt className="text-[12px] sm:text-[13px] text-text-secondary">Rachas vigentes</dt>
          <dd className="mt-1.5 font-display text-[30px] sm:text-[38px] leading-none text-text-primary">
            {cargado ? entero(vigentes.length) : '-'}
          </dd>
          <dd className="mt-1.5 hidden sm:block text-[12px] text-c2-muted">
            Corren al menos una vez por semana
          </dd>
        </div>
        <div
          className={`${TARJETA} ${riesgo.length > 0 ? '!border-amber-400/70 bg-amber-400/[0.06]' : ''}`}
        >
          <dt className="text-[12px] sm:text-[13px] text-text-secondary">Se cortan hoy</dt>
          <dd
            className={`mt-1.5 font-display text-[30px] sm:text-[38px] leading-none ${
              riesgo.length > 0 ? 'text-amber-300' : 'text-text-primary'
            }`}
          >
            {cargado ? entero(riesgo.length) : '-'}
          </dd>
          <dd className="mt-1.5 hidden sm:block text-[12px] text-c2-muted">Si hoy no corren</dd>
        </div>
        <div className={TARJETA}>
          <dt className="flex items-center gap-1 text-[12px] sm:text-[13px] text-text-secondary">
            Racha más larga
            <span className="text-orange-400">
              <Icono nombre="local_fire_department" tam={16} />
            </span>
          </dt>
          <dd className="mt-1.5 font-display text-[30px] sm:text-[38px] leading-none text-text-primary">
            {mejor ? entero(mejor.actual) : '-'}
            {mejor && <span className="ml-1 text-[14px] font-sans text-text-secondary">días</span>}
          </dd>
          {mejor && <dd className="mt-1.5 truncate text-[12px] text-c2-muted">{mejor.nombre}</dd>}
        </div>
      </dl>
      <ErrorCarga mensaje={rachas.error} />
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Bloque titulo="Se cortan hoy si no corren" testid="rachas-riesgo">
          {riesgo.length === 0 ? (
            <SinNada titulo="Nadie en riesgo" texto="Todas las rachas están al día." />
          ) : (
            <ul className="flex flex-col gap-2.5">
              {riesgo.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setSel({ tipo: 'usuario', id: r.id })}
                    className="w-full flex items-center gap-3 p-3 rounded-[18px] text-left border border-amber-400/50 bg-amber-400/[0.07] transition-colors hover:bg-amber-400/[0.12]"
                  >
                    <FotoAvatar nombre={r.nombre} url={r.avatar_url} tam={46} tono="warn" />
                    <span className="flex-1 min-w-0">
                      <b className="block truncate text-[15px] text-text-primary">{r.nombre}</b>
                      <span className="block text-[13px] text-text-secondary">
                        {entero(r.actual)} días · mejor {entero(r.mejor)}
                      </span>
                      <span className="block text-[12px] text-c2-muted">
                        {r.ultima ? 'Última carrera ' + r.ultima : 'Sin fecha'}
                      </span>
                    </span>
                    <span className="grid place-items-center w-10 h-10 rounded-full bg-amber-400/15 text-amber-300">
                      <Icono nombre="local_fire_department" tam={22} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Bloque>
        <Bloque titulo="Ranking de rachas" testid="rachas-ranking">
          {vigentes.length === 0 ? (
            <SinNada titulo="Sin rachas" texto="Nadie tiene una racha vigente." />
          ) : (
            <ol className="flex flex-col gap-1">
              {vigentes.map((r, i) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setSel({ tipo: 'usuario', id: r.id })}
                    className="w-full flex items-center gap-3 px-2 py-2 rounded-2xl text-left transition-colors hover:bg-c2-s2"
                  >
                    <span
                      className={`grid place-items-center shrink-0 w-7 h-7 rounded-full text-[13px] font-bold ${
                        MEDALLA[i] ?? 'bg-c2-s2 text-text-secondary'
                      }`}
                    >
                      {i + 1}
                    </span>
                    <FotoAvatar nombre={r.nombre} url={r.avatar_url} tam={34} />
                    <span className="flex-1 min-w-0">
                      <span className="block truncate text-[14px] font-semibold text-text-primary">
                        {r.nombre}
                      </span>
                      <span className="mt-1.5 block h-2 rounded-full bg-c2-s2 overflow-hidden">
                        <span
                          className="block h-full rounded-full bg-gradient-to-r from-orange-400 to-rose-500"
                          style={{ width: (r.actual / max) * 100 + '%' }}
                        />
                      </span>
                    </span>
                    <span className="shrink-0 w-16 text-right text-[13px] font-semibold text-text-secondary">
                      {entero(r.actual)} días
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </Bloque>
      </div>
      <FichaPanel
        f={f}
        seleccion={sel}
        onCerrar={() => setSel(null)}
        onPersona={(id) => setSel({ tipo: 'usuario', id })}
      />
    </div>
  )
}

const OPCION_MENU =
  'w-full flex items-center gap-2.5 px-3 h-10 rounded-xl text-left text-[14px] font-semibold text-text-primary hover:bg-c2-s2'

function Publicaciones({ f, subnav }: { f: FuenteAdmin; subnav: ReactNode }) {
  const [sel, setSel] = useState<Seleccion>(null)
  const [menu, setMenu] = useState<string | null>(null)
  const { href } = useEnlaces()
  const feed = useCarga(() => f.feed(), [f])
  const [borrar, setBorrar] = useState<{ id: string; titulo: string } | null>(null)
  const borrado = useDeshacer(feed.recargar)
  const usuarios = useCarga(() => f.usuarios(), [f])
  const reportes = useCarga(() => f.reportes(), [f])
  const personas = useMemo(
    () => new Map((usuarios.datos ?? []).map((u) => [u.id, u] as const)),
    [usuarios.datos]
  )
  const casosPorPost = useMemo(() => {
    const m = new Map<string, ReporteAdmin[]>()
    for (const r of reportes.datos ?? []) {
      if (r.target_type !== 'post') continue
      const id = r.post_id ?? r.target_id
      m.set(id, [...(m.get(id) ?? []), r])
    }
    return m
  }, [reportes.datos])
  const posts = (feed.datos ?? []).filter((p) => p.id !== borrado.oculto)
  const likes = posts.reduce((a, p) => a + p.likes, 0)
  const km = posts.reduce((a, p) => a + p.km, 0)
  const topLikes = [...posts].sort((a, b) => b.likes - a.likes).slice(0, 3)
  const topKm = [...posts].sort((a, b) => b.km - a.km).slice(0, 3)
  const autores = new Set(posts.map((p) => p.usuario_id)).size
  const reportadas = posts.filter((p) => (casosPorPost.get(p.id) ?? []).length > 0).length
  const cifras: [string, string, string][] = [
    ['Publicaciones', entero(posts.length), 'text-text-primary'],
    ['Me gusta', entero(likes), 'text-pink-400'],
    ['Km compartidos', decimal1(km), 'text-c2-violeta'],
    ['Personas', entero(autores), 'text-c2-menta'],
  ]

  return (
    <div className="flex flex-col gap-5" data-testid="pantalla-publicaciones">
      <Encabezado
        subnav={subnav}
        resumen={
          feed.datos ? (
            <>
              {entero(posts.length)} {posts.length === 1 ? 'publicación' : 'publicaciones'} ·{' '}
              {entero(likes)} me gusta
              {reportadas > 0 && (
                <>
                  {' · '}
                  <span className="text-rose-300 font-semibold">
                    {entero(reportadas)} con reportes
                  </span>
                </>
              )}
            </>
          ) : (
            'Cargando publicaciones…'
          )
        }
      />
      <ErrorCarga mensaje={feed.error} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:items-start">
        <aside
          aria-label="Resumen del feed"
          className="order-first lg:order-last flex flex-col gap-4 lg:sticky lg:top-4"
        >
          <section className={TARJETA}>
            <h2 className="hidden lg:block mb-3 text-[15px] font-bold text-text-primary">
              Resumen del feed
            </h2>
            <dl className="grid grid-cols-4 lg:grid-cols-2 gap-2 lg:gap-3">
              {cifras.map(([t, v, color]) => (
                <div key={t} className="min-w-0 rounded-2xl bg-c2-s2 px-2.5 py-2 lg:px-3.5 lg:py-3">
                  <dt className="truncate text-[11px] lg:text-[12px] text-text-secondary">{t}</dt>
                  <dd
                    className={`mt-1 font-display text-[22px] lg:text-[28px] leading-none ${color}`}
                  >
                    {feed.datos ? v : '-'}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          {topLikes.length > 0 && (
            <Bloque titulo="Más gustadas" className="hidden lg:block">
              <ol className="flex flex-col gap-1">
                {topLikes.map((p, i) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setSel({ tipo: 'publicacion', post: p })}
                      className="w-full flex items-center gap-3 px-2 py-2 rounded-2xl text-left hover:bg-c2-s2"
                    >
                      <span className="w-4 text-[13px] font-bold text-c2-muted">{i + 1}</span>
                      <FotoAvatar
                        nombre={p.autor}
                        url={personas.get(p.usuario_id)?.avatar_url}
                        tam={32}
                      />
                      <span className="flex-1 min-w-0">
                        <b className="block truncate text-[13.5px] text-text-primary">{p.titulo}</b>
                        <span className="block truncate text-[12px] text-text-secondary">
                          {p.autor}
                        </span>
                      </span>
                      <span className="flex items-center gap-1 text-[13px] font-semibold text-pink-400">
                        <Icono nombre="favorite" tam={16} />
                        {entero(p.likes)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </Bloque>
          )}
          {topKm.length > 0 && (
            <Bloque titulo="Carreras más largas" className="hidden lg:block">
              <ol className="flex flex-col gap-1">
                {topKm.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setSel({ tipo: 'publicacion', post: p })}
                      className="w-full flex items-center gap-3 px-2 py-2 rounded-2xl text-left hover:bg-c2-s2"
                    >
                      <span className="flex-1 min-w-0">
                        <b className="block truncate text-[13.5px] text-text-primary">{p.titulo}</b>
                        <span className="block truncate text-[12px] text-text-secondary">
                          {p.autor}
                        </span>
                      </span>
                      <ChipApp color="violeta">{decimal1(p.km)} km</ChipApp>
                    </button>
                  </li>
                ))}
              </ol>
            </Bloque>
          )}
          {reportes.datos && (
            <Bloque titulo="Moderación" className="hidden lg:block">
              <div className="flex items-start gap-3">
                <span className="grid place-items-center shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 to-orange-400 text-white">
                  <Icono nombre="flag" tam={20} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] text-text-secondary">
                    {reportadas === 0
                      ? 'Ninguna publicación del feed tiene reportes.'
                      : entero(reportadas) +
                        (reportadas === 1
                          ? ' publicación del feed tiene reportes.'
                          : ' publicaciones del feed tienen reportes.')}
                  </p>
                  <Link
                    to={href('moderacion')}
                    className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-bold text-c2-violeta hover:underline"
                  >
                    Ir a Moderación
                    <Icono nombre="arrow_forward" tam={15} />
                  </Link>
                </div>
              </div>
            </Bloque>
          )}
        </aside>

        <section
          aria-label="Feed público"
          data-testid="feed"
          className="flex flex-col gap-4 min-w-0"
        >
          {!feed.datos && !feed.error ? (
            <CargandoLista etiqueta="Cargando publicaciones" />
          ) : posts.length === 0 ? (
            <div className={TARJETA}>
              <SinNada
                titulo="Sin publicaciones"
                texto={feed.error ?? 'Nadie ha compartido una carrera.'}
              />
            </div>
          ) : (
            posts.map((p) => {
              const img = urlImagen(p.imagen)
              const u = personas.get(p.usuario_id)
              const casos = casosPorPost.get(p.id) ?? []
              const nReportes = casos.reduce((a, r) => a + r.total_reportes, 0)
              const textoReportes = entero(nReportes) + (nReportes === 1 ? ' reporte' : ' reportes')
              return (
                <article
                  key={p.id}
                  data-testid="publicacion"
                  className="min-w-0 rounded-[24px] bg-c2-card border border-c2-linea/70 overflow-hidden"
                >
                  <header className="flex items-center gap-3 px-4 pt-4 pb-3">
                    <button
                      type="button"
                      className="flex-1 min-w-0 flex items-center gap-3 text-left"
                      onClick={() => setSel({ tipo: 'usuario', id: p.usuario_id })}
                      aria-label={'Ver a ' + p.autor}
                    >
                      <FotoAvatar nombre={p.autor} url={u?.avatar_url} tam={42} />
                      <span className="min-w-0">
                        <b className="block truncate text-[14.5px] text-text-primary">{p.autor}</b>
                        <span className="block truncate text-[12.5px] text-c2-muted">
                          {u ? '@' + u.username + ' · ' : ''}
                          {haceCuanto(p.inicio)}
                        </span>
                      </span>
                    </button>
                    <div className="relative">
                      <button
                        type="button"
                        className="grid place-items-center w-9 h-9 rounded-full bg-c2-s2 text-text-primary hover:bg-c2-linea/60"
                        aria-label="Opciones de la publicación"
                        aria-expanded={menu === p.id}
                        onClick={() => setMenu(menu === p.id ? null : p.id)}
                      >
                        <Icono nombre="more_horiz" tam={20} />
                      </button>
                      {menu === p.id && (
                        <div
                          role="menu"
                          className="absolute right-0 top-11 z-20 w-56 p-1.5 rounded-2xl bg-c2-s2 border border-c2-linea shadow-[0_20px_50px_rgb(0_0_0/0.45)]"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            className={OPCION_MENU}
                            onClick={() => {
                              setSel({ tipo: 'publicacion', post: p })
                              setMenu(null)
                            }}
                          >
                            <Icono nombre="visibility" tam={18} />
                            Ver detalle
                          </button>
                          {casos[0] && (
                            <Link
                              role="menuitem"
                              className={OPCION_MENU}
                              to={href('moderacion', { caso: casos[0].id })}
                              onClick={() => setMenu(null)}
                            >
                              <Icono nombre="flag" tam={18} />
                              Ver en Moderación
                            </Link>
                          )}
                          <button
                            type="button"
                            role="menuitem"
                            className={`${OPCION_MENU} !text-rose-400 hover:!bg-rose-500/10`}
                            onClick={() => {
                              setBorrar({ id: p.id, titulo: p.titulo })
                              setMenu(null)
                            }}
                          >
                            <Icono nombre="delete" tam={18} />
                            Eliminar publicación
                          </button>
                        </div>
                      )}
                    </div>
                  </header>

                  <button
                    type="button"
                    className="relative block w-full aspect-[16/10] overflow-hidden bg-gradient-to-br from-[#2a1458] via-c2-s2 to-[#123a3a]"
                    onClick={() => setSel({ tipo: 'publicacion', post: p })}
                    aria-label={'Ver detalle de ' + p.titulo}
                  >
                    <span className="absolute inset-0">
                      <ImagenCarga
                        src={img}
                        alt={'Foto de ' + p.autor}
                        respaldo={
                          <span className="grid w-full h-full place-items-center text-white/15">
                            <Icono nombre="route" tam={96} />
                          </span>
                        }
                      />
                    </span>
                    <span
                      aria-hidden
                      className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"
                    />
                    {nReportes > 0 && (
                      <span className="absolute left-3 top-3">
                        <ChipApp color="peligro" sobreFoto>
                          {textoReportes}
                        </ChipApp>
                      </span>
                    )}
                    <span className="absolute left-4 bottom-3 right-4 flex items-end justify-between gap-3 text-left">
                      <span className="font-display text-[44px] leading-none text-white">
                        {decimal1(p.km)}
                        <span className="ml-1 font-sans text-[15px] font-bold">km</span>
                      </span>
                      <ChipApp color="menta" sobreFoto>
                        {ritmo(p.ritmo_seg)} /km
                      </ChipApp>
                    </span>
                  </button>

                  <p className="px-4 pt-3 text-[14px] text-text-primary">
                    <b>{p.autor}</b> {p.titulo}
                  </p>

                  <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-2 pb-4">
                    <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-text-secondary">
                      <span className="text-pink-400">
                        <Icono nombre="favorite" tam={19} />
                      </span>
                      {entero(p.likes)} me gusta
                    </span>
                    {nReportes > 0 && (
                      <Link
                        className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-rose-400 hover:underline"
                        to={href('moderacion', { caso: casos[0].id })}
                        aria-label={textoReportes + ', ver en Moderación'}
                      >
                        <Icono nombre="flag" tam={19} />
                        Ver en Moderación
                      </Link>
                    )}
                  </footer>
                </article>
              )
            })
          )}
        </section>
      </div>
      <FichaPanel
        f={f}
        seleccion={sel}
        onCerrar={() => setSel(null)}
        onPersona={(id) => setSel({ tipo: 'usuario', id })}
      />
      <Confirmar
        abierto={borrar != null}
        titulo="¿Eliminar la publicación?"
        texto={
          'Se elimina ' +
          (borrar?.titulo ?? '') +
          ' del feed y del perfil de su autor. Tendrás unos segundos para deshacerlo.'
        }
        confirmar="Eliminar"
        onCerrar={() => setBorrar(null)}
        onConfirmar={() => {
          if (borrar) {
            const x = borrar
            borrado.programar(x.id, 'Publicación eliminada', () => f.borrarPublicacion(x.id))
          }
          setBorrar(null)
        }}
      />
      {borrado.aviso}
    </div>
  )
}
