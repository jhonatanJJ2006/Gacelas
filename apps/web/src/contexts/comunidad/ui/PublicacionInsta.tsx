import { useRef, useState, type ReactNode } from 'react'
import type { PuntoGps } from '../../../shared/lib/geo'
import { TrazadoRuta } from '../../../shared/ui/TrazadoRuta'
import { AvatarLetra } from './PostSocial'
import './publicacionInsta.css'

/** Diapositivas del carrusel: las fotos primero y la ruta al final (o sola si no hay fotos). */
export function diapositivas(imagenes: string[], puntos: PuntoGps[]): ('ruta' | string)[] {
  const lista: ('ruta' | string)[] = [...imagenes.slice(0, 10)]
  if (puntos.length > 1 || lista.length === 0) lista.push('ruta')
  return lista
}

/** Ventana del doble toque, en ms. */
export const DOBLE_TOQUE_MS = 300

/**
 * Media estilo Instagram: carrusel 4:5 con desplazamiento por pasos, puntos de posicion, contador
 * "1/3" y doble toque para dar me gusta con un corazon que estalla en el centro.
 */
export function MediaInsta({
  imagenes,
  puntos,
  meGusta,
  onMeGusta,
  superpuesto,
}: {
  imagenes: string[]
  puntos: PuntoGps[]
  meGusta: boolean
  onMeGusta: () => void
  superpuesto?: ReactNode
}) {
  const slides = diapositivas(imagenes, puntos)
  const [actual, setActual] = useState(0)
  const [corazon, setCorazon] = useState(0)
  const ultimo = useRef(0)
  const pista = useRef<HTMLDivElement>(null)

  const toque = () => {
    const ahora = Date.now()
    if (ahora - ultimo.current < DOBLE_TOQUE_MS) {
      ultimo.current = 0
      setCorazon((c) => c + 1)
      if (!meGusta) onMeGusta()
    } else ultimo.current = ahora
  }

  return (
    <div className="pi-media" data-testid="carrusel" onClick={toque}>
      <div
        ref={pista}
        className="pi-pista"
        onScroll={(e) => {
          const el = e.currentTarget
          setActual(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
        }}
      >
        {slides.map((s, k) =>
          s === 'ruta' ? (
            <div key="ruta" className="pi-slide pi-slide-ruta">
              {puntos.length > 1 ? (
                <TrazadoRuta puntos={puntos} className="w-full h-full p-8" />
              ) : (
                <span className="material-symbols-outlined text-[64px] text-c2-violeta/70">
                  route
                </span>
              )}
              <span className="pi-rotulo">Ruta</span>
            </div>
          ) : (
            <img
              key={s}
              src={s}
              alt={`Foto ${k + 1}`}
              loading="lazy"
              draggable={false}
              className="pi-slide object-cover"
            />
          )
        )}
      </div>
      {superpuesto}
      {slides.length > 1 && (
        <>
          <span className="pi-contador">
            {actual + 1}/{slides.length}
          </span>
          <div className="pi-puntos" aria-hidden="true">
            {slides.map((_, k) => (
              <span key={k} className={k === actual ? 'pi-punto pi-punto-activo' : 'pi-punto'} />
            ))}
          </div>
        </>
      )}
      {corazon > 0 && (
        <span
          key={corazon}
          className="pi-corazon"
          aria-hidden="true"
          data-testid="corazon-doble-toque"
        >
          <svg viewBox="0 0 24 24" width="96" height="96">
            <defs>
              <linearGradient id="pi-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#c084fc" />
                <stop offset="1" stopColor="#ec4899" />
              </linearGradient>
            </defs>
            <path
              fill="url(#pi-grad)"
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            />
          </svg>
        </span>
      )}
    </div>
  )
}

/** Avatar con aro de historia (degradado violeta a magenta). */
export function AvatarAro({
  nombre,
  foto,
  tam = 36,
  vivo = false,
}: {
  nombre: string
  foto?: string | null
  tam?: number
  vivo?: boolean
}) {
  return (
    <span
      className={vivo ? 'pi-aro pi-aro-vivo' : 'pi-aro'}
      style={{ width: tam + 6, height: tam + 6 }}
    >
      <span className="pi-aro-interior">
        {foto ? (
          <img
            src={foto}
            alt=""
            className="rounded-full object-cover"
            style={{ width: tam, height: tam }}
          />
        ) : (
          <span style={{ width: tam, height: tam }} className="grid place-items-center">
            <AvatarLetra nombre={nombre} />
          </span>
        )}
      </span>
    </span>
  )
}

export interface Historia {
  id: string
  nombre: string
  foto?: string | null
  vivo?: boolean
  onAbrir: () => void
}

/** Fila de historias: corredores en vivo primero y luego quienes publicaron hace poco. */
export function FilaHistorias({ historias }: { historias: Historia[] }) {
  if (historias.length === 0) return null
  return (
    <div className="pi-historias" data-testid="historias" aria-label="Historias">
      {historias.map((h) => (
        <button key={h.id} type="button" onClick={h.onAbrir} className="pi-historia">
          <AvatarAro nombre={h.nombre} foto={h.foto} tam={58} vivo={h.vivo} />
          {h.vivo && <span className="pi-en-vivo">EN VIVO</span>}
          <span className="pi-historia-nombre">{h.nombre.split(' ')[0]}</span>
        </button>
      ))}
    </div>
  )
}
