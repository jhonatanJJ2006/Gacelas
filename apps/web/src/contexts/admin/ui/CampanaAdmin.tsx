import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { construirAvisos, guardarLeidos, leerLeidos, type AvisoAdmin } from './avisosAdmin'
import { useEnlaces } from './enlaces'
import { haceCuanto, Icono, PanelLateral, useCarga } from './kit'
import type { FuenteAdmin } from './fuente'

/* Campana del panel: desplegable con los avisos, "Marcar como leídas" y "Ver todas". */

const VISIBLES = 6
const REFRESCO_MS = 60_000

export function useAvisosAdmin(f: FuenteAdmin) {
  const sos = useCarga(() => f.sos(), [f])
  const casos = useCarga(() => f.reportes(), [f])
  const usuarios = useCarga(() => f.usuarios(), [f])
  const comprobantes = useCarga(
    () => (f.comprobantesPendientes ? f.comprobantesPendientes() : Promise.resolve([])),
    [f]
  )
  const recargas = [sos.recargar, casos.recargar, usuarios.recargar, comprobantes.recargar]
  useEffect(() => {
    const t = window.setInterval(() => recargas.forEach((r) => r()), REFRESCO_MS)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f])
  const avisos = useMemo(
    () =>
      construirAvisos({
        sos: sos.datos ?? [],
        casos: casos.datos ?? [],
        usuarios: usuarios.datos ?? [],
        comprobantes: (comprobantes.datos ?? []).map((c) => ({
          id: c.id,
          nombre: c.nombre,
          evento: c.evento,
          created_at: c.created_at,
        })),
      }),
    [sos.datos, casos.datos, usuarios.datos, comprobantes.datos]
  )
  const [leidos, setLeidos] = useState<Set<string>>(leerLeidos)
  const marcar = useCallback((ids: string[]) => {
    setLeidos((prev) => {
      const n = new Set(prev)
      ids.forEach((id) => n.add(id))
      guardarLeidos(n)
      return n
    })
  }, [])
  const cargando = !sos.datos && !casos.datos && !usuarios.datos
  return { avisos, leidos, marcar, cargando }
}

function FilaAviso({
  a,
  leido,
  onIr,
}: {
  a: AvisoAdmin
  leido: boolean
  onIr: (a: AvisoAdmin) => void
}) {
  const { href } = useEnlaces()
  return (
    <li>
      <Link
        to={href(a.destino, a.params)}
        onClick={() => onIr(a)}
        className={`adm-notif t-${a.tono}${leido ? '' : ' es-nuevo'}`}
        data-testid={`aviso-${a.id}`}
      >
        <span className="adm-notif-ico" aria-hidden>
          <Icono nombre={a.icono} tam={18} />
        </span>
        <span className="adm-notif-txt">
          <b>{a.titulo}</b>
          <span>{a.texto}</span>
        </span>
        <span className="adm-notif-t">{haceCuanto(a.cuando)}</span>
        {!leido && <span className="adm-notif-punto" aria-label="Sin leer" />}
      </Link>
    </li>
  )
}

export function CampanaAdmin({ f }: { f: FuenteAdmin }) {
  const { avisos, leidos, marcar, cargando } = useAvisosAdmin(f)
  const [abierto, setAbierto] = useState(false)
  const [todas, setTodas] = useState(false)
  const [soloNuevas, setSoloNuevas] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const id = useId()
  const sinLeer = avisos.filter((a) => !leidos.has(a.id)).length

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false)
    }
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    document.addEventListener('pointerdown', fuera)
    window.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      window.removeEventListener('keydown', tecla)
    }
  }, [abierto])

  const ir = (a: AvisoAdmin) => {
    marcar([a.id])
    setAbierto(false)
    setTodas(false)
  }
  const marcarTodas = () => marcar(avisos.map((a) => a.id))
  const lista = soloNuevas ? avisos.filter((a) => !leidos.has(a.id)) : avisos

  return (
    <div className="adm-campana" ref={caja}>
      <button
        type="button"
        className="adm-campana-btn"
        aria-label={sinLeer ? `Notificaciones (${sinLeer} sin leer)` : 'Notificaciones'}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-controls={abierto ? id : undefined}
        onClick={() => setAbierto((v) => !v)}
        data-testid="campana-admin"
      >
        <Icono nombre="notifications" tam={21} />
        {sinLeer > 0 && (
          <span className="adm-campana-ins" data-testid="campana-sin-leer">
            {sinLeer > 9 ? '9+' : sinLeer}
          </span>
        )}
      </button>
      {abierto && (
        <div
          id={id}
          role="dialog"
          aria-label="Notificaciones"
          className="adm-campana-menu"
          data-testid="menu-notificaciones"
        >
          <header className="adm-campana-cab">
            <div>
              <b>Notificaciones</b>
              <span className="adm-t3">{sinLeer ? `${sinLeer} sin leer` : 'Todo al día'}</span>
            </div>
            <button
              type="button"
              className="adm-link"
              onClick={marcarTodas}
              disabled={sinLeer === 0}
              data-testid="marcar-leidas"
            >
              Marcar como leídas
            </button>
          </header>
          {cargando ? (
            <p className="adm-campana-vacio adm-t3">Cargando avisos...</p>
          ) : avisos.length === 0 ? (
            <p className="adm-campana-vacio adm-t3">Sin avisos por ahora.</p>
          ) : (
            <ul className="adm-notifs">
              {avisos.slice(0, VISIBLES).map((a) => (
                <FilaAviso key={a.id} a={a} leido={leidos.has(a.id)} onIr={ir} />
              ))}
            </ul>
          )}
          <footer className="adm-campana-pie">
            <button
              type="button"
              onClick={() => {
                setAbierto(false)
                setTodas(true)
              }}
              data-testid="ver-todas"
            >
              Ver todas{avisos.length > VISIBLES ? ` (${avisos.length})` : ''}
              <Icono nombre="arrow_forward" tam={16} />
            </button>
          </footer>
        </div>
      )}
      {todas &&
        portalPanel(
          caja.current,
          <PanelLateral
            abierto={todas}
            titulo="Notificaciones"
            onCerrar={() => setTodas(false)}
            testId="todas-notificaciones"
          >
            <div className="adm-campana-filtros" role="group" aria-label="Filtrar">
              <button type="button" aria-pressed={!soloNuevas} onClick={() => setSoloNuevas(false)}>
                Todas · {avisos.length}
              </button>
              <button type="button" aria-pressed={soloNuevas} onClick={() => setSoloNuevas(true)}>
                Sin leer · {sinLeer}
              </button>
              <button
                type="button"
                className="adm-link"
                onClick={marcarTodas}
                disabled={sinLeer === 0}
              >
                Marcar como leídas
              </button>
            </div>
            {lista.length === 0 ? (
              <p className="adm-campana-vacio adm-t3">
                {soloNuevas ? 'No hay avisos sin leer.' : 'Sin avisos por ahora.'}
              </p>
            ) : (
              <ul className="adm-notifs">
                {lista.map((a) => (
                  <FilaAviso key={a.id} a={a} leido={leidos.has(a.id)} onIr={ir} />
                ))}
              </ul>
            )}
          </PanelLateral>
        )}
    </div>
  )
}

/** "Ver todas" se monta en .adm-main (fuera de la barra fija) para cubrir la pantalla. */
function portalPanel(desde: HTMLElement | null, hijo: ReactNode) {
  const destino = desde?.closest('.adm-main') ?? null
  return destino ? createPortal(hijo, destino) : hijo
}
