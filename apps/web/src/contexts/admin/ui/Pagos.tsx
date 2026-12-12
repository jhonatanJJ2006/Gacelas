import { useEffect, useState } from 'react'
import { useParamUrl } from './enlaces'
import { Boton, Cabecera, Chip, Dialogo, ErrorCarga, haceCuanto, Kpi, Vacio, useCarga } from './kit'
import { CargandoLista } from './crud'
import { Eventos } from './Eventos'
import { esPdf, type ComprobanteAdmin, type EstadoComprobante, type FuenteAdmin } from './fuente'

/*
 * Pagos de eventos: comprobantes que adjuntan los corredores en los eventos pagados. Se ve la
 * imagen o el PDF, y se aprueba o se rechaza con motivo. El servidor notifica al corredor
 * (admin_revisar_comprobante, migracion 058).
 */

type Filtro = EstadoComprobante | 'todos'
const FILTROS: { k: Filtro; t: string }[] = [
  { k: 'pendiente', t: 'Pendientes' },
  { k: 'aprobado', t: 'Aprobados' },
  { k: 'rechazado', t: 'Rechazados' },
  { k: 'todos', t: 'Todos' },
]
const TONO = { pendiente: 'warn', aprobado: 'ok', rechazado: 'bad' } as const
const ETIQUETA = { pendiente: 'Pendiente', aprobado: 'Aprobado', rechazado: 'Rechazado' } as const
export const MOTIVO_MIN = 5

export function dinero(n: number | null | undefined, moneda = 'USD'): string {
  if (n == null) return 'Sin monto'
  return new Intl.NumberFormat('es-EC', { style: 'currency', currency: moneda }).format(n)
}

/** Ruta /admin/eventos: la lista de eventos o, con ?vista=pagos, los comprobantes. */
export function EventosYPagos({ f }: { f: FuenteAdmin }) {
  const [vista] = useParamUrl('vista')
  return vista === 'pagos' ? <Pagos f={f} /> : <Eventos f={f} />
}

export function Pagos({ f }: { f: FuenteAdmin }) {
  const todos = useCarga(() => f.comprobantes(null), [f])
  const [, setVista] = useParamUrl('vista')
  const [filtroUrl, setFiltroUrl] = useParamUrl('estado')
  const filtro: Filtro = FILTROS.some((x) => x.k === filtroUrl)
    ? (filtroUrl as Filtro)
    : 'pendiente'
  const [elegido, setElegido] = useParamUrl('comprobante')
  const [aviso, setAviso] = useState<string | null>(null)
  const lista = (todos.datos ?? []).filter((c) => filtro === 'todos' || c.estado === filtro)
  const cuenta = (k: EstadoComprobante) => (todos.datos ?? []).filter((c) => c.estado === k).length
  const recaudado = (todos.datos ?? [])
    .filter((c) => c.estado === 'aprobado')
    .reduce((a, c) => a + (c.monto ?? c.precio ?? 0), 0)
  const actual = (todos.datos ?? []).find((c) => c.id === elegido) ?? null

  return (
    <div className="adm-dom" data-testid="vista-pagos">
      <Cabecera
        kicker="Eventos pagados"
        extra={
          <Boton onClick={() => setVista(null)} testId="volver-eventos">
            Ver eventos
          </Boton>
        }
      >
        Pagos
      </Cabecera>
      <div className="adm-kpis">
        <Kpi
          etiqueta="Por revisar"
          valor={cuenta('pendiente')}
          tono="warn"
          activo={filtro === 'pendiente'}
          onClick={() => setFiltroUrl(null)}
          testId="kpi-pendientes"
        />
        <Kpi
          etiqueta="Aprobados"
          valor={cuenta('aprobado')}
          tono="ok"
          activo={filtro === 'aprobado'}
          onClick={() => setFiltroUrl('aprobado')}
        />
        <Kpi
          etiqueta="Rechazados"
          valor={cuenta('rechazado')}
          tono="bad"
          activo={filtro === 'rechazado'}
          onClick={() => setFiltroUrl('rechazado')}
        />
        <Kpi etiqueta="Recaudado" valor={dinero(recaudado)} nota="Comprobantes aprobados" />
      </div>
      {aviso && (
        <p role="status" className="adm-pagos-aviso" data-testid="aviso-pago">
          {aviso}
        </p>
      )}
      <div className="adm-campana-filtros" role="group" aria-label="Estado">
        {FILTROS.map((x) => (
          <button
            key={x.k}
            type="button"
            aria-pressed={filtro === x.k}
            onClick={() => setFiltroUrl(x.k === 'pendiente' ? null : x.k)}
          >
            {x.t}
          </button>
        ))}
      </div>
      <ErrorCarga mensaje={todos.error} />
      {!todos.datos && !todos.error ? (
        <CargandoLista etiqueta="Cargando comprobantes" />
      ) : lista.length === 0 ? (
        <Vacio
          titulo={filtro === 'pendiente' ? 'Todo revisado' : 'Sin comprobantes'}
          texto="Cuando un corredor adjunte su comprobante en un evento pagado aparecerá aquí."
        />
      ) : (
        <ul className="adm-pagos-lista">
          {lista.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="adm-pago"
                onClick={() => setElegido(c.id)}
                data-testid={`pago-${c.id}`}
              >
                <span className="adm-pago-ini" aria-hidden>
                  {c.nombre.slice(0, 1).toUpperCase()}
                </span>
                <span className="adm-pago-txt">
                  <b>{c.nombre}</b>
                  <span>
                    {c.evento} · {haceCuanto(c.created_at)}
                  </span>
                </span>
                <span className="adm-pago-monto">{dinero(c.monto ?? c.precio, c.moneda)}</span>
                <Chip tono={TONO[c.estado]}>{ETIQUETA[c.estado]}</Chip>
              </button>
            </li>
          ))}
        </ul>
      )}
      <VisorComprobante
        f={f}
        c={actual}
        onCerrar={() => setElegido(null)}
        onHecho={(texto) => {
          setAviso(texto)
          setElegido(null)
          todos.recargar()
        }}
      />
    </div>
  )
}

function VisorComprobante({
  f,
  c,
  onCerrar,
  onHecho,
}: {
  f: FuenteAdmin
  c: ComprobanteAdmin | null
  onCerrar: () => void
  onHecho: (texto: string) => void
}) {
  const [url, setUrl] = useState<string | null>(null)
  const [errorUrl, setErrorUrl] = useState<string | null>(null)
  const [rechazando, setRechazando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const path = c?.comprobante_path

  useEffect(() => {
    setUrl(null)
    setErrorUrl(null)
    setRechazando(false)
    setMotivo('')
    setError(null)
    if (!path) return
    let vivo = true
    let blob: string | null = null
    f.urlComprobante(path).then(
      (u) => {
        if (!vivo) return
        // Chrome no abre PDF en data: dentro de un iframe (modo demo): se pasa a blob:.
        if (
          u.startsWith('data:application/pdf;base64,') &&
          typeof URL.createObjectURL === 'function'
        ) {
          const bytes = Uint8Array.from(atob(u.split(',')[1]), (ch) => ch.charCodeAt(0))
          blob = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
          return setUrl(blob)
        }
        setUrl(u)
      },
      (e: Error) => vivo && setErrorUrl(e.message)
    )
    return () => {
      vivo = false
      if (blob) URL.revokeObjectURL(blob)
    }
  }, [f, path])

  const revisar = async (aprobar: boolean) => {
    if (!c) return
    if (!aprobar && motivo.trim().length < MOTIVO_MIN)
      return setError(`Escribe el motivo (al menos ${MOTIVO_MIN} caracteres); el corredor lo verá.`)
    setEnviando(true)
    setError(null)
    try {
      const r = await f.revisarComprobante(c.id, aprobar, aprobar ? undefined : motivo)
      onHecho(
        aprobar
          ? `Pago de ${c.nombre} aprobado${r === 'waitlist' ? ' (evento lleno: lista de espera)' : ''}. Se le notificó.`
          : `Comprobante de ${c.nombre} rechazado. Se le notificó el motivo.`
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setEnviando(false)
    }
  }

  const pendiente = c?.estado === 'pendiente'
  return (
    <Dialogo
      abierto={c != null}
      titulo="Comprobante de pago"
      onCerrar={onCerrar}
      ancho={820}
      testId="visor-comprobante"
      acciones={
        pendiente ? (
          rechazando ? (
            <>
              <Boton onClick={() => setRechazando(false)} deshabilitado={enviando}>
                Volver
              </Boton>
              <Boton
                tipo="bad"
                onClick={() => void revisar(false)}
                deshabilitado={enviando}
                testId="confirmar-rechazo"
              >
                {enviando ? 'Enviando...' : 'Rechazar y notificar'}
              </Boton>
            </>
          ) : (
            <>
              <Boton
                tipo="bad"
                onClick={() => setRechazando(true)}
                deshabilitado={enviando}
                testId="rechazar-pago"
              >
                Rechazar
              </Boton>
              <Boton
                tipo="ok"
                onClick={() => void revisar(true)}
                deshabilitado={enviando}
                testId="aprobar-pago"
              >
                {enviando ? 'Aprobando...' : 'Aprobar'}
              </Boton>
            </>
          )
        ) : (
          <Boton onClick={onCerrar}>Cerrar</Boton>
        )
      }
    >
      {c && (
        <div className="adm-visor">
          <div className="adm-visor-doc">
            {errorUrl ? (
              <p role="alert" className="adm-t2">
                No se pudo abrir el archivo: {errorUrl}
              </p>
            ) : !url ? (
              <p className="adm-t3">Cargando comprobante...</p>
            ) : esPdf(c.comprobante_path) ? (
              <iframe src={url} title={`Comprobante PDF de ${c.nombre}`} data-testid="visor-pdf" />
            ) : (
              <img src={url} alt={`Comprobante de ${c.nombre}`} data-testid="visor-imagen" />
            )}
            {url && (
              <a href={url} target="_blank" rel="noreferrer" className="adm-link">
                Abrir en otra pestaña
              </a>
            )}
          </div>
          <dl className="adm-visor-datos">
            <div>
              <dt>Corredor</dt>
              <dd>
                {c.nombre} {c.username && <span className="adm-t3">@{c.username}</span>}
              </dd>
            </div>
            <div>
              <dt>Evento</dt>
              <dd>{c.evento}</dd>
            </div>
            <div>
              <dt>Precio</dt>
              <dd>{dinero(c.precio, c.moneda)}</dd>
            </div>
            <div>
              <dt>Monto declarado</dt>
              <dd>{dinero(c.monto, c.moneda)}</dd>
            </div>
            <div>
              <dt>Referencia</dt>
              <dd>{c.referencia ?? 'Sin referencia'}</dd>
            </div>
            <div>
              <dt>Enviado</dt>
              <dd>{new Date(c.created_at).toLocaleString('es-EC')}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <Chip tono={TONO[c.estado]}>{ETIQUETA[c.estado]}</Chip>
              </dd>
            </div>
            {c.motivo_rechazo && (
              <div>
                <dt>Motivo del rechazo</dt>
                <dd>{c.motivo_rechazo}</dd>
              </div>
            )}
          </dl>
          {rechazando && (
            <div className="adm-visor-motivo">
              <label className="adm-lbl" htmlFor="motivo-rechazo">
                Motivo del rechazo
              </label>
              <textarea
                id="motivo-rechazo"
                rows={3}
                maxLength={300}
                className="adm-input adm-area"
                placeholder="Ej.: el monto no coincide con el precio del evento"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
              />
            </div>
          )}
          {error && (
            <p role="alert" className="adm-visor-error">
              {error}
            </p>
          )}
        </div>
      )}
    </Dialogo>
  )
}
