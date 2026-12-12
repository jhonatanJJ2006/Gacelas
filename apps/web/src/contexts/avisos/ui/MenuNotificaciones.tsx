import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Notificacion } from '../../../mocks/data'
import { useIdentidad } from '../../identidad/api'
import { useAvisos } from '../application/estado'
import { destinoNotificacion } from '../domain/destino'
import { notificacionesVisibles } from '../domain/filtros'
import './menuNotificaciones.css'

const ICONOS: Record<Notificacion['tipo'], [string, string]> = {
  like: ['favorite', 'mn-ico-rosa'],
  comment: ['chat_bubble', 'mn-ico-violeta'],
  follow: ['person_add', 'mn-ico-cielo'],
  event: ['event', 'mn-ico-violeta'],
  live: ['sensors', 'mn-ico-verde'],
  streak: ['local_fire_department', 'mn-ico-fuego'],
  club: ['groups', 'mn-ico-violeta'],
  reporte: ['flag', 'mn-ico-violeta'],
  logro: ['military_tech', 'mn-ico-oro'],
  pago: ['receipt_long', 'mn-ico-verde'],
}

/** Cada cuanto se vuelven a leer las notificaciones con la app visible. */
export const RECARGA_NOTIF_MS = 60_000

/**
 * Campana con desplegable de notificaciones (web de usuario). Reemplaza la pestaña: al tocarla se
 * abre un menu con las ultimas 8, "Marcar todas leidas" y un enlace a la lista completa. Se cierra
 * con Escape, al tocar fuera o al elegir una. Recarga del servidor al abrir y cada minuto.
 */
export function MenuNotificaciones({ variante = 'tarjeta' }: { variante?: 'tarjeta' | 'redonda' }) {
  const navegar = useNavigate()
  const ajustes = useIdentidad((s) => s.ajustes)
  const lista = useAvisos((s) => s.notificaciones)
  const marcar = useAvisos((s) => s.marcarNotificacionesLeidas)
  const recargar = useAvisos((s) => s.recargarNotificaciones)
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const visibles = notificacionesVisibles(ajustes, lista)
  const sinLeer = visibles.filter((n) => !n.leida).length

  useEffect(() => {
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') void recargar()
    }, RECARGA_NOTIF_MS)
    return () => window.clearInterval(t)
  }, [recargar])

  useEffect(() => {
    if (!abierto) return
    void recargar()
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto, recargar])

  const abrir = (n: Notificacion) => {
    setAbierto(false)
    void marcar([n.id])
    navegar(destinoNotificacion(n))
  }
  const marcarTodas = () => void marcar(visibles.filter((n) => !n.leida).map((n) => n.id))

  return (
    <div className="mn-raiz" ref={caja}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="true"
        aria-expanded={abierto}
        aria-label={sinLeer ? `Notificaciones (${sinLeer} sin leer)` : 'Notificaciones'}
        data-testid="abrir-notificaciones"
        className={variante === 'redonda' ? 'mn-boton mn-boton-redondo' : 'mn-boton'}
      >
        <span
          aria-hidden="true"
          className="material-symbols-outlined text-[21px]"
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          notifications
        </span>
        {sinLeer > 0 && (
          <span data-testid="punto-notificaciones" className="mn-contador">
            {sinLeer > 9 ? '9+' : sinLeer}
          </span>
        )}
      </button>
      {abierto && (
        <div
          className="mn-panel"
          role="dialog"
          aria-label="Notificaciones"
          data-testid="menu-notificaciones"
        >
          <div className="mn-cabecera">
            <div>
              <p className="mn-titulo">Notificaciones</p>
              <p className="mn-sub">{sinLeer ? `${sinLeer} sin leer` : 'Estás al día'}</p>
            </div>
            {sinLeer > 0 && (
              <button type="button" onClick={marcarTodas} className="mn-marcar">
                Marcar todas leídas
              </button>
            )}
          </div>
          <ul className="mn-lista">
            {visibles.length === 0 && <li className="mn-vacio">No tienes notificaciones.</li>}
            {visibles.slice(0, 8).map((n, i) => {
              const [icono, color] = ICONOS[n.tipo] ?? ICONOS.event
              return (
                <li key={n.id} style={{ animationDelay: `${i * 35}ms` }} className="mn-item">
                  <button
                    type="button"
                    onClick={() => abrir(n)}
                    className={n.leida ? 'mn-fila' : 'mn-fila mn-fila-nueva'}
                    data-testid="notificacion-menu"
                  >
                    <span className={`mn-ico ${color}`} aria-hidden="true">
                      <span
                        className="material-symbols-outlined text-[19px]"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        {icono}
                      </span>
                    </span>
                    <span className="mn-texto">
                      <span className="mn-mensaje">
                        <strong>{n.usuario}</strong> {n.mensaje}
                      </span>
                      <span className="mn-tiempo">{n.tiempo}</span>
                    </span>
                    {!n.leida && <span className="mn-punto" aria-label="Sin leer" />}
                  </button>
                </li>
              )
            })}
          </ul>
          <Link to="/notificaciones" onClick={() => setAbierto(false)} className="mn-todas">
            Ver todas las notificaciones
          </Link>
        </div>
      )}
    </div>
  )
}
