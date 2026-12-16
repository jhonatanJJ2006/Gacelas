import type { ReactNode } from 'react'
import type { Ruta } from '../../../mocks/data'
import { MiniMapa } from '../../../shared/ui/Visual'
import { fotoPortada } from '../domain/rutas'

/*
 * Piezas visuales de las tarjetas de rutas: portada con foto (o el mapa de la ruta si aun
 * nadie subio fotos), trazo sobre vidrio y chip de dificultad legible encima de una foto.
 */

const PUNTO_DIFICULTAD: Record<Ruta['dificultad'], string> = {
  Fácil: 'bg-c2-menta border-c2-menta',
  Moderado: 'bg-alerta border-alerta',
  Difícil: 'bg-rosa border-rosa',
}

/** Chip de dificultad oscuro con punto de color: se lee igual sobre foto o sobre el mapa. */
export function ChipDificultad({ d }: { d: Ruta['dificultad'] }) {
  return (
    <span
      data-testid="chip-dificultad"
      className="inline-flex items-center gap-1.5 h-[22px] px-2 rounded-full bg-black/60 border border-white/15 text-white text-[10.5px] font-bold uppercase tracking-wide backdrop-blur-sm"
    >
      <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${PUNTO_DIFICULTAD[d]}`} />
      {d}
    </span>
  )
}

/**
 * Portada de una ruta: su foto mas reciente cubriendo el recuadro, con degradados arriba y
 * abajo para que el texto blanco se lea. Sin fotos, el trazo de la ruta en grande.
 */
export function PortadaRuta({
  ruta,
  className = '',
  children,
  degradado = true,
}: {
  ruta: Ruta
  className?: string
  children?: ReactNode
  degradado?: boolean
}) {
  const foto = fotoPortada(ruta)
  return (
    <span
      className={`relative block overflow-hidden bg-c2-card ${className}`}
      data-testid={foto ? 'portada-foto' : 'portada-mapa'}
    >
      {foto ? (
        <img
          src={foto}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <MiniMapa
          puntos={ruta.puntos}
          ancho={320}
          alto={200}
          grosor={4}
          etiqueta={`Mapa de ${ruta.nombre}`}
          className="absolute inset-0 w-full h-full"
        />
      )}
      {degradado && (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,15,0.55)_0%,rgba(5,8,15,0)_32%,rgba(5,8,15,0)_45%,rgba(5,8,15,0.9)_100%)]"
        />
      )}
      {children}
    </span>
  )
}

/** Trazo de la ruta sobre un recuadro de vidrio oscuro (va encima de la foto). */
export function TrazoVidrio({ ruta, className = '' }: { ruta: Ruta; className?: string }) {
  if (!fotoPortada(ruta) || (ruta.puntos?.length ?? 0) < 2) return null
  return (
    <span
      aria-hidden="true"
      className={`block rounded-lg bg-black/45 border border-white/15 backdrop-blur-sm p-1 ${className}`}
    >
      <MiniMapa
        puntos={ruta.puntos}
        ancho={96}
        alto={72}
        grosor={3}
        className="w-full h-full !bg-transparent !bg-none"
      />
    </span>
  )
}

/** Insignia C2 de las rutas del catalogo oficial de Loja. */
export function InsigniaOficial() {
  return (
    <span
      data-testid="insignia-oficial"
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-c2-violeta/60 bg-c2-violeta/15 text-c2-violeta text-[11px] font-semibold uppercase tracking-wide"
    >
      <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
        verified
      </span>
      Ruta oficial
    </span>
  )
}
