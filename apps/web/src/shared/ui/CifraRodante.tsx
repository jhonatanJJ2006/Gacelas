import { useEffect, useRef, useState } from 'react'
import { movimientoReducido } from '../lib/movimiento'

/**
 * Cifra cuyos digitos ruedan al cambiar (docs/MARCA.md, "Movimiento"): solo se mueven los digitos
 * que cambian, hacia arriba, y al pasar de 9 a 0 siguen rodando hacia delante. Pensada para la
 * distancia de la carrera en curso; el tiempo y el ritmo no se animan para leerlos de un vistazo.
 *
 * El texto real queda en un span para lectores de pantalla y pruebas (textContent igual a [texto]);
 * las columnas de digitos y los separadores se dibujan con CSS (.rueda-col::before, .rueda-txt::before),
 * fuera del arbol accesible y del textContent. Con
 * "reducir movimiento" se muestra el texto tal cual.
 */
export function CifraRodante({ texto }: { texto: string }) {
  const [reducido] = useState(movimientoReducido)
  if (reducido) return <>{texto}</>
  const chars = [...texto]
  return (
    <span className="relative inline-flex items-baseline">
      <span className="sr-only">{texto}</span>
      <span aria-hidden="true" className="inline-flex">
        {chars.map((c, i) => {
          // Clave desde la derecha: si la cifra gana un digito, las unidades siguen siendo las mismas.
          const clave = chars.length - i
          return /\d/.test(c) ? (
            <Digito key={clave} d={Number(c)} />
          ) : (
            <span key={clave + c} className="rueda-txt" data-c={c} />
          )
        })}
      </span>
    </span>
  )
}

const ALTO = 1.1 // em, igual que .rueda y .rueda-col en index.css

function Digito({ d }: { d: number }) {
  const col = useRef<HTMLSpanElement>(null)
  const previo = useRef(d)
  useEffect(() => {
    const el = col.current
    if (!el) return
    const antes = previo.current
    previo.current = d
    const fijar = (n: number) => {
      el.style.transition = 'none'
      el.style.transform = `translateY(-${n * ALTO}em)`
      void el.offsetHeight
      el.style.transition = ''
    }
    if (d === antes) {
      fijar(d)
      return
    }
    if (d < antes) {
      // 9 -> 0: rueda hasta el 0 repetido al final de la columna y luego salta al 0 de arriba.
      el.style.transform = `translateY(-${10 * ALTO}em)`
      const t = setTimeout(() => fijar(d), 460)
      return () => clearTimeout(t)
    }
    el.style.transform = `translateY(-${d * ALTO}em)`
  }, [d])
  return (
    <span className="rueda">
      <span ref={col} className="rueda-col" />
    </span>
  )
}
