import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useEnlaces } from './enlaces'
import {
  Cabecera,
  ErrorCarga,
  FotoAvatar,
  Kpi,
  Seccion,
  SubNav,
  Vacio,
  decimal1,
  entero,
  haceCuanto,
  useCarga,
} from './kit'
import { FichaPanel, type Seleccion } from './Fichas'
import { Usuarios } from './Usuarios'
import { urlImagen } from './contenido'
import type { FuenteAdmin } from './fuente'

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
  const feed = useCarga(() => f.feed(), [f])
  const usuarios = useCarga(() => f.usuarios(), [f])
  const fotos = useMemo(
    () => new Map((usuarios.datos ?? []).map((u) => [u.id, u.avatar_url] as const)),
    [usuarios.datos]
  )
  const posts = feed.datos ?? []
  const likes = posts.reduce((a, p) => a + p.likes, 0)
  const km = posts.reduce((a, p) => a + p.km, 0)
  return (
    <div className="adm-dom">
      <Cabecera kicker="Comunidad Runcity">Usuarios</Cabecera>
      {subnav}
      <div className="adm-kpis">
        <Kpi
          etiqueta="Publicaciones"
          valor={feed.datos ? entero(posts.length) : '-'}
          nota="Carreras compartidas en el feed"
        />
        <Kpi
          etiqueta="Me gusta"
          valor={feed.datos ? entero(likes) : '-'}
          nota="En estas publicaciones"
          tono="pri"
        />
        <Kpi
          etiqueta="Km compartidos"
          valor={feed.datos ? decimal1(km) : '-'}
          unidad="km"
          tono="ok"
        />
      </div>
      <ErrorCarga mensaje={feed.error} />
      <Seccion titulo="Feed público" testId="feed">
        {posts.length === 0 ? (
          <Vacio
            titulo="Sin publicaciones"
            texto={feed.error ?? 'Nadie ha compartido una carrera.'}
          />
        ) : (
          <div className="adm-rejilla">
            {posts.map((p) => {
              const img = urlImagen(p.imagen)
              return (
                <button
                  key={p.id}
                  type="button"
                  className="adm-card adm-clic adm-tarjeta"
                  onClick={() => setSel({ tipo: 'publicacion', post: p })}
                  data-testid="publicacion"
                >
                  <span className="adm-tarjeta-media">
                    {img ? (
                      <img src={img} alt={'Foto de ' + p.autor} loading="lazy" />
                    ) : (
                      <span className="adm-tarjeta-km">
                        <b className="adm-num">{decimal1(p.km)}</b> km
                      </span>
                    )}
                  </span>
                  <span className="adm-tarjeta-cuerpo">
                    <span className="adm-fila" style={{ gap: 10 }}>
                      <FotoAvatar nombre={p.autor} url={fotos.get(p.usuario_id)} tam={30} />
                      <span style={{ minWidth: 0 }}>
                        <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                          {p.autor}
                        </b>
                        <span className="adm-t3" style={{ fontSize: 12 }}>
                          {haceCuanto(p.inicio)}
                        </span>
                      </span>
                    </span>
                    <span className="adm-ell">{p.titulo}</span>
                    <span className="adm-t2" style={{ fontSize: 12.5 }}>
                      {decimal1(p.km)} km · {ritmo(p.ritmo_seg)} /km · {entero(p.likes)} me gusta
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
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
