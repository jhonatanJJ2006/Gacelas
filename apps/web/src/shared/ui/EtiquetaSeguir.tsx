import { useEffect, useRef, useState } from 'react'
import { movimientoReducido } from '../lib/movimiento'

/**
 * Contenido del boton Seguir (docs/MARCA.md, "Movimiento"): al pasar a Siguiendo el + se vuelve un
 * visto con un pequeno rebote y el texto entra con un fundido corto. El boton conserva su estilo y
 * su ancho (darle un ancho minimo para que nada salte al cambiar el texto). Solo anima cuando cambia
 * el estado, no al montar, y nada con "reducir movimiento". El icono no forma parte del nombre
 * accesible del boton.
 */
export function EtiquetaSeguir({
  sigo,
  iconoClase = 'text-[18px]',
}: {
  sigo: boolean
  iconoClase?: string
}) {
  const previo = useRef(sigo)
  const [animar, setAnimar] = useState(false)
  useEffect(() => {
    if (previo.current === sigo) return
    previo.current = sigo
    setAnimar(!movimientoReducido())
  }, [sigo])
  return (
    <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
      <span
        key={sigo ? 'icono-si' : 'icono-no'}
        aria-hidden="true"
        className={`material-symbols-outlined leading-none ${iconoClase} ${animar ? 'mov-seguir-icono' : ''}`}
      >
        {sigo ? 'check' : 'add'}
      </span>
      <span key={sigo ? 'texto-si' : 'texto-no'} className={animar ? 'mov-seguir-texto' : ''}>
        {sigo ? 'Siguiendo' : 'Seguir'}
      </span>
    </span>
  )
}
