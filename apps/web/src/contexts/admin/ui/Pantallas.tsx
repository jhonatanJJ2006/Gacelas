import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapaEscenario } from './MapaEscenario'
import { FichaPanel, type Seleccion } from './Fichas'
import { Cabecera, Chip, ErrorCarga, Icono, Vacio, decimal1, entero, haceCuanto, useCarga } from './kit'
import type { FuenteAdmin } from './fuente'

const ritmo = (seg: number | null) => {
  if (!seg) return '-'
  const s = Math.round(seg)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/** Mapa en vivo a todo el alto. Los nombres salen solo de quien comparte ubicación. */
export function MapaVivo({ f, sufijo }: { f: FuenteAdmin; sufijo: string }) {
  const [sel, setSel] = useState<Seleccion>(null)
  const vivo = useCarga(() => f.enVivo(), [f])
  const sos = useCarga(() => f.sos(), [f])
  const rachas = useCarga(() => f.rachas(), [f])
  const clubes = useCarga(() => f.clubes(), [f])
  const eventos = useCarga(() => f.eventos(), [f])
  const activas = (sos.datos ?? []).filter((a) => a.activa)
  const sosMapa = activas.flatMap((a) => (a.lat != null && a.lng != null ? [{ ...a, lat: a.lat, lng: a.lng }] : []))
  const corredores = vivo.datos?.corredores ?? []
  const nombrados = corredores.filter((c) => c.id && c.nombre && c.nombre !== 'Corredor')
  return (
    <div className="adm-pantalla">
      <Cabecera
        kicker="Loja"
        extra={<Chip tono={vivo.datos ? 'ok' : 'neu'}>{vivo.datos ? 'En vivo' : 'Sin fuente'}</Chip>}
      >
        Mapa en vivo
      </Cabecera>
      <div className="adm-mapa-lleno">
        <MapaEscenario
          corredores={corredores}
          incidentes={vivo.datos?.incidentes ?? []}
          sos={sosMapa}
          onCorredor={(p) => {
            const c = corredores.find((x) => x.lat === p.lat && x.lng === p.lng)
            if (c?.id) setSel({ tipo: 'usuario', id: c.id })
          }}
          onIncidente={(p) => {
            const inc = (vivo.datos?.incidentes ?? []).find((x) => x.lat === p.lat && x.lng === p.lng)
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
            <button type="button" className="adm-fila-btn" onClick={() => setSel({ tipo: 'sos', alerta: activas[0] })}>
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
            <p className="adm-t2" style={{ fontSize: 13 }}>Nadie con nombre está compartiendo.</p>
          ) : (
            nombrados.slice(0, 6).map((c) => (
              <button key={c.id} type="button" className="adm-chip c-ok" onClick={() => c.id && setSel({ tipo: 'usuario', id: c.id })}>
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
          <button key={c.id} type="button" className="adm-card adm-pad adm-fila-btn" onClick={() => setSel({ tipo: 'club', id: c.id })}>
            <b>{c.name}</b>
          </button>
        ))}
        {(eventos.datos ?? []).slice(0, 2).map((e) => (
          <Link key={e.id} to={`/admin/eventos${sufijo}`} className="adm-card adm-pad">
            {e.title}
          </Link>
        ))}
      </div>
      <FichaPanel f={f} seleccion={sel} onCerrar={() => setSel(null)} onPersona={(id) => setSel({ tipo: 'usuario', id })} />
    </div>
  )
}

/** Clubes y la actividad reciente. El mapa queda chico. */
export function Comunidad({ f, sufijo }: { f: FuenteAdmin; sufijo: string }) {
  const [sel, setSel] = useState<Seleccion>(null)
  const clubes = useCarga(() => f.clubes(), [f])
  const reciente = useCarga(() => f.actividadReciente(), [f])
  const vivo = useCarga(() => f.enVivo(), [f])
  const met = useCarga(() => f.metricas(), [f])
  return (
    <>
      <Cabecera kicker="Comunidad" extra={<Link to={`/admin/clubes${sufijo}`}>Clubes y eventos</Link>}>
        Comunidad
      </Cabecera>
      <ErrorCarga mensaje={clubes.error} />
      <div className="adm-g2 adm-g-rut">
        <div className="adm-clubes">
          {(clubes.datos ?? []).length === 0 ? (
            <Vacio titulo="Sin clubes" texto={clubes.error ?? 'La fuente no devolvió clubes.'} />
          ) : (
            clubes.datos!.map((c) => (
              <button key={c.id} type="button" className="adm-card adm-pad adm-fila-btn" onClick={() => setSel({ tipo: 'club', id: c.id })}>
                <b style={{ fontSize: 16 }}>{c.name}</b>
                <span className="adm-t2" style={{ display: 'block', fontSize: 13, marginTop: 6 }}>
                  {c.description || 'Sin descripción'}
                </span>
              </button>
            ))
          )}
        </div>
        <div style={{ display: 'grid', gap: 16 }}>
          <section className="adm-card adm-pad">
            <p className="adm-lbl">Altas en 7 días</p>
            <p className="adm-num" style={{ fontSize: 32 }}>
              {met.datos ? `+${entero(met.datos.usuarios_7d)}` : '-'}
            </p>
            <h2 className="adm-h2" style={{ marginTop: 12 }}>
              Actividad
            </h2>
            <ErrorCarga mensaje={reciente.error} />
            <ul className="adm-lista">
              {(reciente.datos ?? []).slice(0, 5).map((a) => (
                <li key={a.id}>
                  <button type="button" className="adm-fila-btn adm-grow" onClick={() => setSel({ tipo: 'usuario', id: a.usuario_id })}>
                    <b>{a.nombre}</b>
                    <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                      {a.titulo} · {decimal1(a.km)} km · {ritmo(a.ritmo_seg)} /km
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="adm-card adm-pad">
            <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
              <h2 className="adm-h2">En el mapa</h2>
              <Chip tono="ok">{vivo.datos ? entero(vivo.datos.corredores.length) : '-'}</Chip>
            </div>
            <div className="adm-mapa" style={{ height: 160, marginTop: 8 }}>
              <MapaEscenario
                corredores={vivo.datos?.corredores ?? []}
                incidentes={vivo.datos?.incidentes ?? []}
                sos={[]}
                etiqueta="Mapa reducido de la comunidad"
              />
            </div>
          </section>
        </div>
      </div>
      <FichaPanel f={f} seleccion={sel} onCerrar={() => setSel(null)} onPersona={(id) => setSel({ tipo: 'usuario', id })} />
    </>
  )
}

/** Rachas vigentes y en riesgo. Los puntos son la racha actual, no un calendario de asistencia. */
export function Rachas({ f }: { f: FuenteAdmin }) {
  const [sel, setSel] = useState<Seleccion>(null)
  const rachas = useCarga(() => f.rachas(), [f])
  const reciente = useCarga(() => f.actividadReciente(), [f])
  const serie = useCarga(() => {
    const hoy = new Date()
    const desde = new Date(hoy)
    desde.setDate(hoy.getDate() - 13)
    const iso = (d: Date) => d.toLocaleDateString('en-CA')
    return f.estadisticas(iso(desde), iso(hoy))
  }, [f])
  const riesgo = rachas.datos?.en_riesgo ?? []
  const vigentes = rachas.datos?.vigentes ?? []
  const ret = serie.datos?.retencion
  return (
    <>
      <Cabecera kicker="Logros">Rachas</Cabecera>
      <ErrorCarga mensaje={rachas.error} />
      <div className="adm-g2 adm-g-rut">
        <section className="adm-card adm-pad">
          <h2 className="adm-h2">En riesgo</h2>
          {riesgo.length === 0 ? (
            <p className="adm-t2" style={{ marginTop: 8 }}>
              {rachas.datos ? 'Nadie pierde la racha mañana.' : 'Sin lectura de rachas.'}
            </p>
          ) : (
            <ul className="adm-lista">
              {riesgo.map((r) => (
                <li key={r.id}>
                  <button type="button" className="adm-fila-btn adm-grow" onClick={() => setSel({ tipo: 'usuario', id: r.id })}>
                    <b>{r.nombre}</b>
                    <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                      {entero(r.actual)} días · última carrera ayer
                    </span>
                    <span className="adm-dias" aria-hidden>
                      {DIAS.map((d, i) => (
                        <i key={d} className={i < Math.min(7, r.actual) ? 'on' : ''}>
                          {d}
                        </i>
                      ))}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <h2 className="adm-h2" style={{ marginTop: 16 }}>
            Vigentes
          </h2>
          <ul className="adm-lista">
            {vigentes.map((r) => (
              <li key={r.id}>
                <button type="button" className="adm-fila-btn adm-grow" onClick={() => setSel({ tipo: 'usuario', id: r.id })}>
                  <b>{r.nombre}</b>
                  <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                    {entero(r.actual)} días · mejor {entero(r.mejor)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <div style={{ display: 'grid', gap: 16 }}>
          <section className="adm-card adm-pad">
            <h2 className="adm-h2">Últimas carreras</h2>
            <ul className="adm-lista">
              {(reciente.datos ?? []).slice(0, 5).map((a) => (
                <li key={a.id}>
                  <button type="button" className="adm-fila-btn adm-grow" onClick={() => setSel({ tipo: 'usuario', id: a.usuario_id })}>
                    <b>{a.titulo}</b>
                    <span className="adm-t2" style={{ display: 'block', fontSize: 12 }}>
                      {a.nombre} · {decimal1(a.km)} km · {ritmo(a.ritmo_seg)} /km
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="adm-card adm-pad">
            <p className="adm-lbl">Retención</p>
            <p className="adm-num" style={{ fontSize: 36, color: 'hsl(var(--primario-texto))' }}>
              {ret ? `${decimal1(ret.porcentaje)}%` : '-'}
            </p>
            {ret && (
              <p className="adm-t2" style={{ fontSize: 13 }}>
                {entero(ret.vuelven)} de {entero(ret.previos)} volvieron a correr.
              </p>
            )}
            <p className="adm-t3" style={{ fontSize: 12, marginTop: 8 }}>
              <Icono nombre="info" tam={14} /> Los puntos son la racha actual, no los días exactos que corrió.
            </p>
          </section>
        </div>
      </div>
      <FichaPanel f={f} seleccion={sel} onCerrar={() => setSel(null)} onPersona={(id) => setSel({ tipo: 'usuario', id })} />
    </>
  )
}
