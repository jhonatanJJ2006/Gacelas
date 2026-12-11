import { useEffect, useRef, useState, type ReactNode } from 'react'
import './portada.css'

export type EstadoPortada = 'cargando' | 'lista' | 'sin-foto'

/**
 * Portada de un evento (flyer de cover_url). Mientras la imagen carga se ve un esqueleto con
 * brillo; cuando llega entra con un fundido. Si no hay foto o falla, queda el fondo neon violeta
 * y magenta de Runcity. Los hijos van encima (insignias, botones, degradados).
 */
export function Portada({
  src,
  alt = '',
  className = '',
  icono = 'event',
  children,
  testId = 'portada',
  ajuste = 'cubrir',
}: {
  src?: string | null
  alt?: string
  className?: string
  /** Icono de Material Symbols del fondo sin foto; null para no mostrar ninguno. */
  icono?: string | null
  children?: ReactNode
  testId?: string
  /** cubrir: la foto llena el cuadro. flyer: el flyer entero al centro sobre una copia difuminada. */
  ajuste?: 'cubrir' | 'flyer'
}) {
  const [estado, setEstado] = useState<EstadoPortada>(src ? 'cargando' : 'sin-foto')
  const img = useRef<HTMLImageElement>(null)
  useEffect(() => {
    if (!src) return setEstado('sin-foto')
    // Si la imagen ya estaba en cache, onLoad puede haber pasado antes de montar.
    const el = img.current
    setEstado(el?.complete && el.naturalWidth > 0 ? 'lista' : 'cargando')
  }, [src])
  const conFoto = estado !== 'sin-foto'
  return (
    <div
      className={'portada ' + (conFoto ? '' : 'portada-neon ') + className}
      data-testid={testId}
      data-estado={estado}
      aria-busy={estado === 'cargando' || undefined}
    >
      {!conFoto && (
        <div className="portada-neon-fondo" aria-hidden="true">
          {icono && (
            <span className="material-symbols-outlined fill portada-neon-icono">{icono}</span>
          )}
        </div>
      )}
      {estado === 'cargando' && <div className="portada-esqueleto" aria-hidden="true" />}
      {src && conFoto && ajuste === 'flyer' && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          className={
            'portada-img portada-img-fondo' + (estado === 'lista' ? ' portada-img-lista' : '')
          }
        />
      )}
      {src && conFoto && (
        <img
          ref={img}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setEstado('lista')}
          onError={() => setEstado('sin-foto')}
          className={
            'portada-img' +
            (ajuste === 'flyer' ? ' portada-img-flyer' : '') +
            (estado === 'lista' ? ' portada-img-lista' : '')
          }
        />
      )}
      {children}
    </div>
  )
}

/** Ilustracion de estado vacio: una ruta de neon que se dibuja con un pin y un texto. */
export function EstadoVacio({
  titulo,
  texto,
  icono = 'directions_run',
  accion,
  className = '',
  testId = 'estado-vacio',
}: {
  titulo: string
  texto?: string
  icono?: string
  accion?: ReactNode
  className?: string
  testId?: string
}) {
  return (
    <div className={'estado-vacio ' + className} data-testid={testId}>
      <div className="estado-vacio-dibujo" aria-hidden="true">
        <svg viewBox="0 0 160 96" className="estado-vacio-svg">
          <defs>
            <linearGradient id="ev-trazo" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="rgb(var(--c-c2-violeta))" />
              <stop offset="1" stopColor="rgb(236 72 153)" />
            </linearGradient>
          </defs>
          <path className="estado-vacio-base" d="M8 78 C 40 78, 34 30, 70 34 S 110 74, 152 18" />
          <path
            className="estado-vacio-trazo"
            pathLength={1}
            d="M8 78 C 40 78, 34 30, 70 34 S 110 74, 152 18"
            stroke="url(#ev-trazo)"
          />
          <circle className="estado-vacio-pin" cx="152" cy="18" r="5" />
        </svg>
        <span className="material-symbols-outlined fill estado-vacio-icono">{icono}</span>
      </div>
      <p className="estado-vacio-titulo">{titulo}</p>
      {texto && <p className="estado-vacio-texto">{texto}</p>}
      {accion}
    </div>
  )
}
