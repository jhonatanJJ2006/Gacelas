import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Evento } from '../../../mocks/data'
import { Portada } from '../../../shared/ui/Portada'
import { textoPrecio } from '../domain/pagos'
import './flyerEvento.css'

/** Primera palabra como antetitulo si es un tipo de carrera ("Carrera", "Trail", ...). */
export function partirTituloEvento(titulo: string): { arriba: string; nombre: string } {
  const palabras = titulo.trim().split(/\s+/)
  if (palabras.length > 1 && /^(carrera|trail|reto|nocturna|media|marat[oó]n)$/i.test(palabras[0]!))
    return { arriba: palabras[0]!, nombre: palabras.slice(1).join(' ') }
  return { arriba: 'Evento', nombre: titulo }
}

const fechaCorta = (ms?: number) =>
  ms == null
    ? 'Por definir'
    : new Date(ms)
        .toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric', month: 'short' })
        .replace('.', '')
        .toUpperCase()

/**
 * Flyer de evento con las mismas capas que el panel admin: portada, velo para leer, estelas de
 * luz, marca, chip de estado y precio, titulo con brillo, fecha y hora, lugar y mini cifras.
 */
export function FlyerEvento({
  evento,
  participantes,
  inscrito,
  pendiente,
  accion,
  indice = 0,
}: {
  evento: Evento
  participantes: number
  inscrito: boolean
  pendiente?: boolean
  accion: ReactNode
  indice?: number
}) {
  const { arriba, nombre } = partirTituloEvento(evento.titulo)
  const lleno = evento.cupo != null && participantes >= evento.cupo
  return (
    <article
      data-testid="evento"
      className="fe-tarjeta mov-escalon"
      style={{ animationDelay: `${Math.min(indice, 8) * 50}ms` }}
    >
      <Link
        to={`/comunidad/eventos/${evento.id}`}
        aria-label={`Ver ${evento.titulo}`}
        className={evento.portada ? 'fe-flyer con-foto' : 'fe-flyer'}
        data-testid="flyer-evento"
      >
        {evento.portada && (
          <>
            <Portada
              src={evento.portada}
              alt=""
              icono={null}
              className="fe-portada"
              testId="portada-fila"
            />
            <span className="fe-velo" aria-hidden="true" />
          </>
        )}
        <span className="fe-estela a" aria-hidden="true" />
        <span className="fe-estela b" aria-hidden="true" />
        <span className="fe-marca">Runcity</span>
        <span className="fe-chips">
          <span
            className={evento.esPagado ? 'fe-chip fe-chip-precio' : 'fe-chip fe-chip-gratis'}
            data-testid="precio-evento"
          >
            {textoPrecio(evento.esPagado, evento.precio, evento.moneda)}
          </span>
          {inscrito ? (
            <span className="fe-chip fe-chip-ok">Inscrito</span>
          ) : pendiente ? (
            <span className="fe-chip fe-chip-espera">Pago en revisión</span>
          ) : evento.pasado ? (
            <span className="fe-chip">Finalizado</span>
          ) : lleno ? (
            <span className="fe-chip fe-chip-espera">Lista de espera</span>
          ) : null}
          {evento.creadoPorUsuario && <span className="fe-chip fe-chip-org">Organizas tú</span>}
        </span>
        <span className="fe-cuerpo">
          <span className="fe-arriba">{arriba}</span>
          <span className="fe-titulo">{nombre}</span>
          <span className="fe-cuando">
            <span className="fe-fecha">
              <span className="material-symbols-outlined text-[18px]">calendar_month</span>
              {fechaCorta(evento.inicioMs)}
            </span>
            <span className="fe-hora">{evento.hora}</span>
          </span>
          <span className="fe-lugar">
            <span className="material-symbols-outlined text-[17px]">location_on</span>
            <span className="truncate">{evento.ubicacion || 'Lugar por confirmar'}</span>
          </span>
          <span className="fe-mini">
            <span>
              <small>Distancia</small>
              <b>{evento.distanciaKm} km</b>
            </span>
            <span>
              <small>Inscritos</small>
              <b>{evento.cupo != null ? `${participantes}/${evento.cupo}` : participantes}</b>
            </span>
          </span>
        </span>
      </Link>
      <div className="fe-accion">{accion}</div>
    </article>
  )
}
