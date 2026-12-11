import { useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useEnlaces } from './enlaces'
import {
  Cabecera,
  ErrorCarga,
  FotoAvatar,
  Icono,
  ImagenCarga,
  Kpi,
  Seccion,
  SubNav,
  Vacio,
  decimal1,
  entero,
  haceCuanto,
  useCarga,
  Confirmar,
} from './kit'
import { CargandoLista, useDeshacer } from './crud'
import { FichaPanel, type Seleccion } from './Fichas'
import { Usuarios } from './Usuarios'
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

function Rachas({ f, subnav }: { f: FuenteAdmin; subnav: ReactNode }) {
  const [sel, setSel] = useState<Seleccion>(null)
  const rachas = useCarga(() => f.rachas(), [f])
  const riesgo = rachas.datos?.en_riesgo ?? []
  const vigentes = [...(rachas.datos?.vigentes ?? [])].sort((a, b) => b.actual - a.actual)
  const mejor = vigentes[0]
  const max = Math.max(1, ...vigentes.map((r) => r.actual))
  return (
    <div className="adm-dom">
      <Cabecera kicker="Comunidad Runcity">Usuarios</Cabecera>
      {subnav}
      <div className="adm-kpis" data-testid="rachas-kpis">
        <Kpi
          etiqueta="Rachas vigentes"
          valor={rachas.datos ? entero(vigentes.length) : '-'}
          nota="Corren al menos una vez por semana"
        />
        <Kpi
          etiqueta="Se cortan hoy"
          valor={rachas.datos ? entero(riesgo.length) : '-'}
          nota="Si hoy no corren"
          tono={riesgo.length > 0 ? 'warn' : undefined}
        />
        <Kpi
          etiqueta="Racha más larga"
          valor={mejor ? entero(mejor.actual) : '-'}
          unidad="días"
          nota={mejor?.nombre}
          tono="pri"
        />
      </div>
      <ErrorCarga mensaje={rachas.error} />
      <Seccion titulo="Se cortan hoy si no corren" testId="rachas-riesgo">
        {riesgo.length === 0 ? (
          <Vacio titulo="Nadie en riesgo" texto="Todas las rachas están al día." />
        ) : (
          <div className="adm-rejilla">
            {riesgo.map((r) => (
              <button
                key={r.id}
                type="button"
                className="adm-card adm-clic adm-persona"
                onClick={() => setSel({ tipo: 'usuario', id: r.id })}
              >
                <FotoAvatar nombre={r.nombre} url={r.avatar_url} tam={48} tono="warn" />
                <span className="adm-grow" style={{ minWidth: 0 }}>
                  <b className="adm-ell" style={{ display: 'block' }}>
                    {r.nombre}
                  </b>
                  <span className="adm-t2" style={{ fontSize: 13 }}>
                    {entero(r.actual)} días · mejor {entero(r.mejor)}
                  </span>
                  <span className="adm-t3" style={{ display: 'block', fontSize: 12 }}>
                    {r.ultima ? 'Última carrera ' + r.ultima : 'Sin fecha'}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </Seccion>
      <Seccion titulo="Ranking de rachas" testId="rachas-ranking">
        {vigentes.length === 0 ? (
          <Vacio titulo="Sin rachas" texto="Nadie tiene una racha vigente." />
        ) : (
          <ul className="adm-card adm-pad adm-lista">
            {vigentes.map((r, i) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="adm-fila-btn adm-fila adm-grow"
                  style={{ gap: 14 }}
                  onClick={() => setSel({ tipo: 'usuario', id: r.id })}
                >
                  <b className="adm-num" style={{ width: 22 }}>
                    {i + 1}
                  </b>
                  <FotoAvatar nombre={r.nombre} url={r.avatar_url} tam={34} />
                  <span style={{ width: 170, minWidth: 0 }} className="adm-ell">
                    {r.nombre}
                  </span>
                  <span className="adm-barra c-pri adm-grow" style={{ height: 8 }}>
                    <i style={{ width: (r.actual / max) * 100 + '%' }} />
                  </span>
                  <span className="adm-t2" style={{ width: 70, textAlign: 'right' }}>
                    {entero(r.actual)} días
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Seccion>
      <FichaPanel
        f={f}
        seleccion={sel}
        onCerrar={() => setSel(null)}
        onPersona={(id) => setSel({ tipo: 'usuario', id })}
      />
    </div>
  )
}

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

  return (
    <div className="adm-dom">
      <Cabecera kicker="Comunidad Runcity">Usuarios</Cabecera>
      {subnav}
      <ErrorCarga mensaje={feed.error} />
      <div className="adm-feed-layout">
        <section className="adm-feed-col" aria-label="Feed público" data-testid="feed">
          {!feed.datos && !feed.error ? (
            <CargandoLista etiqueta="Cargando publicaciones" />
          ) : posts.length === 0 ? (
            <Vacio
              titulo="Sin publicaciones"
              texto={feed.error ?? 'Nadie ha compartido una carrera.'}
            />
          ) : (
            posts.map((p) => {
              const img = urlImagen(p.imagen)
              const u = personas.get(p.usuario_id)
              const casos = casosPorPost.get(p.id) ?? []
              const nReportes = casos.reduce((a, r) => a + r.total_reportes, 0)
              return (
                <article key={p.id} className="adm-post" data-testid="publicacion">
                  <header className="adm-post-cab">
                    <button
                      type="button"
                      className="adm-post-autor"
                      onClick={() => setSel({ tipo: 'usuario', id: p.usuario_id })}
                      aria-label={'Ver a ' + p.autor}
                    >
                      <FotoAvatar nombre={p.autor} url={u?.avatar_url} tam={42} />
                      <span style={{ minWidth: 0 }}>
                        <b className="adm-ell" style={{ display: 'block', fontSize: 14.5 }}>
                          {p.autor}
                        </b>
                        <span
                          className="adm-t3 adm-ell"
                          style={{ display: 'block', fontSize: 12.5 }}
                        >
                          {u ? '@' + u.username + ' · ' : ''}
                          {haceCuanto(p.inicio)}
                        </span>
                      </span>
                    </button>
                    <div className="adm-post-menu">
                      <button
                        type="button"
                        className="adm-post-mas"
                        aria-label="Opciones de la publicación"
                        aria-expanded={menu === p.id}
                        onClick={() => setMenu(menu === p.id ? null : p.id)}
                      >
                        <Icono nombre="more_horiz" tam={22} />
                      </button>
                      {menu === p.id && (
                        <div className="adm-post-menu-lista" role="menu">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setSel({ tipo: 'publicacion', post: p })
                              setMenu(null)
                            }}
                          >
                            Ver detalle
                          </button>
                          {casos[0] && (
                            <Link
                              role="menuitem"
                              to={href('moderacion', { caso: casos[0].id })}
                              onClick={() => setMenu(null)}
                            >
                              Ver en Moderación
                            </Link>
                          )}
                          <button
                            type="button"
                            role="menuitem"
                            className="adm-menu-peligro"
                            onClick={() => {
                              setBorrar({ id: p.id, titulo: p.titulo })
                              setMenu(null)
                            }}
                          >
                            Eliminar publicación
                          </button>
                        </div>
                      )}
                    </div>
                  </header>

                  <button
                    type="button"
                    className={img ? 'adm-post-media' : 'adm-post-media sin-foto'}
                    onClick={() => setSel({ tipo: 'publicacion', post: p })}
                    aria-label={'Ver detalle de ' + p.titulo}
                  >
                    <ImagenCarga
                      src={img}
                      alt={'Foto de ' + p.autor}
                      className="adm-post-img"
                      respaldo={
                        <span className="adm-post-trazo">
                          <b className="adm-disp">{decimal1(p.km)}</b>
                          <small>km</small>
                        </span>
                      }
                    />
                  </button>

                  <div className="adm-post-cuerpo">
                    <p className="adm-post-texto">
                      <b>{p.autor}</b> {p.titulo}
                    </p>
                    <p className="adm-t2 adm-post-metricas">
                      {decimal1(p.km)} km · {ritmo(p.ritmo_seg)} /km
                    </p>
                  </div>

                  <footer className="adm-post-pie">
                    <span className="adm-post-dato">
                      <Icono nombre="favorite" tam={19} />
                      {entero(p.likes)} me gusta
                    </span>
                    {nReportes > 0 && (
                      <Link
                        className="adm-post-dato rep"
                        to={href('moderacion', { caso: casos[0].id })}
                      >
                        <Icono nombre="flag" tam={19} />
                        {entero(nReportes)} {nReportes === 1 ? 'reporte' : 'reportes'}
                      </Link>
                    )}
                  </footer>
                </article>
              )
            })
          )}
        </section>

        <aside className="adm-feed-lado" aria-label="Resumen del feed">
          <section className="adm-card adm-pad adm-feed-resumen">
            <h2 className="adm-seccion-t">Resumen del feed</h2>
            <dl className="adm-feed-cifras">
              <div>
                <dt>Publicaciones</dt>
                <dd className="adm-num">{feed.datos ? entero(posts.length) : '-'}</dd>
              </div>
              <div>
                <dt>Me gusta</dt>
                <dd className="adm-num">{feed.datos ? entero(likes) : '-'}</dd>
              </div>
              <div>
                <dt>Km compartidos</dt>
                <dd className="adm-num">{feed.datos ? decimal1(km) : '-'}</dd>
              </div>
              <div>
                <dt>Personas</dt>
                <dd className="adm-num">{feed.datos ? entero(autores) : '-'}</dd>
              </div>
            </dl>
          </section>
          {topLikes.length > 0 && (
            <section className="adm-card adm-pad">
              <h2 className="adm-seccion-t">Más gustadas</h2>
              <ol className="adm-feed-top">
                {topLikes.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setSel({ tipo: 'publicacion', post: p })}>
                      <FotoAvatar
                        nombre={p.autor}
                        url={personas.get(p.usuario_id)?.avatar_url}
                        tam={32}
                      />
                      <span className="adm-grow" style={{ minWidth: 0 }}>
                        <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                          {p.titulo}
                        </b>
                        <span className="adm-t3 adm-ell" style={{ display: 'block', fontSize: 12 }}>
                          {p.autor}
                        </span>
                      </span>
                      <span className="adm-t2 adm-num" style={{ fontSize: 12.5 }}>
                        {entero(p.likes)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {topKm.length > 0 && (
            <section className="adm-card adm-pad">
              <h2 className="adm-seccion-t">Carreras más largas</h2>
              <ol className="adm-feed-top">
                {topKm.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setSel({ tipo: 'publicacion', post: p })}>
                      <span className="adm-grow" style={{ minWidth: 0 }}>
                        <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                          {p.titulo}
                        </b>
                        <span className="adm-t3 adm-ell" style={{ display: 'block', fontSize: 12 }}>
                          {p.autor}
                        </span>
                      </span>
                      <span className="adm-t2 adm-num" style={{ fontSize: 12.5 }}>
                        {decimal1(p.km)} km
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {reportes.datos && (
            <section className="adm-card adm-pad">
              <h2 className="adm-seccion-t">Moderación</h2>
              <p className="adm-t2" style={{ fontSize: 13.5 }}>
                {reportadas === 0
                  ? 'Ninguna publicación del feed tiene reportes.'
                  : entero(reportadas) +
                    (reportadas === 1
                      ? ' publicación tiene reportes.'
                      : ' publicaciones tienen reportes.')}
              </p>
              <Link to={href('moderacion')} className="adm-link" style={{ fontSize: 13 }}>
                Ir a Moderación
              </Link>
            </section>
          )}
        </aside>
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
