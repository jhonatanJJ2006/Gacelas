import { useState } from 'react'
import { Link } from 'react-router-dom'
import { estiloEscalon } from '../../../shared/lib/movimiento'
import { MapaAdmin } from './MapaAdmin'
import { FichaPanel, type Seleccion } from './Fichas'
import { Cabecera, Chip, ErrorCarga, Vacio, decimal1, entero, haceCuanto, useCarga } from './kit'
import type { FuenteAdmin } from './fuente'

const ritmo = (seg: number | null) => {
  if (!seg) return '-'
  const s = Math.round(seg)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Mapa en vivo a todo el alto. Los nombres salen solo de quien comparte ubicación. */
export function MapaVivo({ f, sufijo }: { f: FuenteAdmin; sufijo: string }) {
  const [sel, setSel] = useState<Seleccion>(null)
  const vivo = useCarga(() => f.enVivo(), [f])
  const sos = useCarga(() => f.sos(), [f])
  const rachas = useCarga(() => f.rachas(), [f])
  const clubes = useCarga(() => f.clubes(), [f])
  const eventos = useCarga(() => f.eventos(), [f])
  const activas = (sos.datos ?? []).filter((a) => a.activa)
  const sosMapa = activas.flatMap((a) =>
    a.lat != null && a.lng != null ? [{ ...a, lat: a.lat, lng: a.lng }] : []
  )
  const corredores = vivo.datos?.corredores ?? []
  const nombrados = corredores.filter((c) => c.id && c.nombre && c.nombre !== 'Corredor')
  return (
    <div className="adm-pantalla">
      <Cabecera
        kicker="Loja"
        extra={
          <Chip tono={vivo.datos ? 'ok' : 'neu'}>{vivo.datos ? 'En vivo' : 'Sin fuente'}</Chip>
        }
      >
        Mapa en vivo
      </Cabecera>
      <div className="adm-mapa-lleno">
        <MapaAdmin
          corredores={corredores}
          incidentes={vivo.datos?.incidentes ?? []}
          sos={sosMapa}
          onCorredor={(p) => {
            const c = corredores.find((x) => x.lat === p.lat && x.lng === p.lng)
            if (c?.id) setSel({ tipo: 'usuario', id: c.id })
          }}
          onIncidente={(p) => {
            const inc = (vivo.datos?.incidentes ?? []).find(
              (x) => x.lat === p.lat && x.lng === p.lng
            )
            if (!inc) return
            setSel({
              tipo: 'incidente',
              id: inc.id ?? `${p.lat},${p.lng}`,
              tipoId: inc.tipo,
              estado: inc.estado,
              ocurridoMs: inc.ocurridoMs,
              foto: inc.foto,
            })
          }}
          onSos={(id) => {
            const a = sosMapa.find((x) => x.id === id)
            if (a) setSel({ tipo: 'sos', alerta: a })
          }}
          etiqueta="Mapa de Loja con quien comparte en vivo"
        />
        <aside className="adm-mapa-flota">
          <p className="adm-lbl">SOS</p>
          {activas[0] ? (
            <button
              type="button"
              className="adm-fila-btn"
              onClick={() => setSel({ tipo: 'sos', alerta: activas[0] })}
            >
              <b>{activas[0].nombre}</b>
              <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                Activa · {haceCuanto(activas[0].started_at)}
              </span>
            </button>
          ) : (
            <p className="adm-t2" style={{ fontSize: 13 }}>
              {sos.datos ? 'Sin SOS activo.' : 'Sin lectura.'}
            </p>
          )}
          <p className="adm-lbl" style={{ marginTop: 10 }}>
            En el mapa
          </p>
          {nombrados.length === 0 ? (
            <p className="adm-t2" style={{ fontSize: 13 }}>
              Nadie con nombre está compartiendo.
            </p>
          ) : (
            nombrados.slice(0, 6).map((c) => (
              <button
                key={c.id}
                type="button"
                className="adm-chip c-ok"
                onClick={() => c.id && setSel({ tipo: 'usuario', id: c.id })}
              >
                {c.nombre}
              </button>
            ))
          )}
          <p className="adm-t3" style={{ fontSize: 12, marginTop: 8 }}>
            {vivo.datos ? `${entero(vivo.datos.incidentes.length)} incidentes` : ''}
          </p>
          {(rachas.datos?.en_riesgo.length ?? 0) > 0 && (
            <p className="adm-t2" style={{ fontSize: 12 }}>
              Racha en riesgo: {rachas.datos!.en_riesgo.map((r) => r.nombre).join(', ')}
            </p>
          )}
        </aside>
      </div>
      <div className="adm-tira">
        {(clubes.datos ?? []).slice(0, 4).map((c) => (
          <button
            key={c.id}
            type="button"
            className="adm-card adm-pad adm-fila-btn"
            onClick={() => setSel({ tipo: 'club', id: c.id })}
          >
            <b>{c.name}</b>
          </button>
        ))}
        {(eventos.datos ?? []).slice(0, 2).map((e) => (
          <Link key={e.id} to={`/admin/eventos${sufijo}`} className="adm-card adm-pad">
            {e.title}
          </Link>
        ))}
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

/** Feed publico, como en la app, y las comunidades debajo. */
export function Comunidad({ f, sufijo }: { f: FuenteAdmin; sufijo: string }) {
  const [sel, setSel] = useState<Seleccion>(null)
  const feed = useCarga(() => f.feed(), [f])
  const clubes = useCarga(() => f.clubes(), [f])
  const vivo = useCarga(() => f.enVivo(), [f])
  const posts = feed.datos ?? []
  return (
    <>
      <Cabecera
        kicker="Comunidad"
        extra={<Link to={`/admin/clubes${sufijo}`}>Clubes y eventos</Link>}
      >
        Comunidad
      </Cabecera>
      <ErrorCarga mensaje={feed.error} />
      <div style={{ display: 'grid', gap: 10, maxWidth: 640 }}>
        {posts.length === 0 ? (
          <Vacio
            titulo="Sin publicaciones"
            texto={feed.error ?? 'Nadie ha compartido una carrera.'}
          />
        ) : (
          posts.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className="adm-card adm-pad adm-fila-btn mov-escalon"
              style={{ ...estiloEscalon(i), textAlign: 'left' }}
              onClick={() => setSel({ tipo: 'publicacion', post: p })}
            >
              <b>{p.autor}</b>
              <span style={{ display: 'block', marginTop: 4 }}>{p.titulo}</span>
              <span className="adm-t2" style={{ display: 'block', fontSize: 13, marginTop: 6 }}>
                {decimal1(p.km)} km · {ritmo(p.ritmo_seg)} /km · {entero(p.likes)} me gusta
              </span>
              {p.imagen && (
                <img
                  src={p.imagen}
                  alt=""
                  style={{ width: '100%', borderRadius: 10, marginTop: 8 }}
                />
              )}
            </button>
          ))
        )}
      </div>
      <h2 className="adm-h2" style={{ marginTop: 22 }}>
        Comunidades
      </h2>
      <ErrorCarga mensaje={clubes.error} />
      {(clubes.datos ?? []).length === 0 ? (
        <Vacio titulo="Sin comunidades" texto={clubes.error ?? 'No hay clubes en la fuente.'} />
      ) : (
        <div className="adm-clubes" style={{ marginTop: 10 }}>
          {clubes.datos!.map((c) => (
            <button
              key={c.id}
              type="button"
              className="adm-card adm-pad adm-fila-btn"
              onClick={() => setSel({ tipo: 'club', id: c.id })}
            >
              <b style={{ fontSize: 16 }}>{c.name}</b>
              <span className="adm-t2" style={{ display: 'block', fontSize: 13, marginTop: 6 }}>
                {c.description || 'Sin descripción'}
              </span>
            </button>
          ))}
        </div>
      )}
      <section className="adm-card adm-pad" style={{ marginTop: 16 }}>
        <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
          <h2 className="adm-h2">En el mapa</h2>
          <Chip tono={vivo.datos ? 'ok' : 'neu'}>{vivo.datos ? 'En vivo' : 'Sin fuente'}</Chip>
        </div>
        <div className="adm-mapa" style={{ height: 220, marginTop: 8 }}>
          <MapaAdmin
            corredores={vivo.datos?.corredores ?? []}
            incidentes={vivo.datos?.incidentes ?? []}
            sos={[]}
            etiqueta="Mapa en vivo de la comunidad"
          />
        </div>
      </section>
      <FichaPanel
        f={f}
        seleccion={sel}
        onCerrar={() => setSel(null)}
        onPersona={(id) => setSel({ tipo: 'usuario', id })}
      />
    </>
  )
}

/** Rachas en riesgo primero, luego las vigentes. */
export function Rachas({ f }: { f: FuenteAdmin }) {
  const [sel, setSel] = useState<Seleccion>(null)
  const rachas = useCarga(() => f.rachas(), [f])
  const riesgo = rachas.datos?.en_riesgo ?? []
  const vigentes = (rachas.datos?.vigentes ?? []).filter((v) => !riesgo.some((r) => r.id === v.id))
  const filas = [
    ...riesgo.map((r) => ({ ...r, riesgo: true })),
    ...vigentes.map((r) => ({ ...r, riesgo: false })),
  ]
  return (
    <>
      <Cabecera kicker="Logros">Rachas</Cabecera>
      <ErrorCarga mensaje={rachas.error} />
      {filas.length === 0 ? (
        <Vacio titulo="Sin rachas" texto={rachas.error ?? 'Nadie tiene una racha vigente.'} />
      ) : (
        <ul className="adm-lista">
          {filas.map((r) => (
            <li key={`${r.riesgo}-${r.id}`}>
              <button
                type="button"
                className="adm-fila-btn adm-grow"
                onClick={() => setSel({ tipo: 'usuario', id: r.id })}
              >
                <b>{r.nombre}</b>
                <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                  {r.riesgo ? 'En riesgo · ' : ''}
                  {entero(r.actual)} días · mejor {entero(r.mejor)}
                  {r.ultima ? ` · última ${r.ultima}` : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <FichaPanel
        f={f}
        seleccion={sel}
        onCerrar={() => setSel(null)}
        onPersona={(id) => setSel({ tipo: 'usuario', id })}
      />
    </>
  )
}
