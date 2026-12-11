import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './cuentaRegresiva.css'

/** Duracion de cada numero y del "YA" final, en ms. */
export const PASO_CUENTA_MS = 1000
export const YA_MS = 650

const RADIO = 108
const CIRCUNFERENCIA = 2 * Math.PI * RADIO

/** Texto que se muestra en cada paso: los numeros y, al llegar a cero, "¡YA!". */
export function textoCuenta(n: number): string {
  return n > 0 ? String(n) : '¡YA!'
}

/**
 * Cuenta regresiva previa a la carrera (3, 2, 1, ¡YA!). Cada numero entra con escala y fundido
 * mientras el anterior sale, sobre un anillo que se vacia en un segundo. Los tiempos se miden
 * desde el inicio (sin acumular desfase entre pasos) y la capa va en un portal sobre el body para
 * que ningun contenedor la recorte. Con "reducir movimiento" los numeros cambian sin animar.
 */
export function CuentaRegresiva({
  total,
  onTerminar,
}: {
  total: number
  onTerminar: () => void
}) {
  const [n, setN] = useState(total)
  const [previo, setPrevio] = useState<number | null>(null)
  const terminar = useRef(onTerminar)
  terminar.current = onTerminar

  useEffect(() => {
    const inicio = Date.now()
    let paso = total
    let t: ReturnType<typeof setTimeout>
    const siguiente = () => {
      const transcurrido = Date.now() - inicio
      if (paso > 0) {
        const objetivo = (total - paso + 1) * PASO_CUENTA_MS
        t = setTimeout(
          () => {
            setPrevio(paso)
            paso -= 1
            setN(paso)
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function')
              navigator.vibrate(paso > 0 ? 25 : 60)
            siguiente()
          },
          Math.max(0, objetivo - transcurrido)
        )
      } else {
        t = setTimeout(() => terminar.current(), YA_MS)
      }
    }
    siguiente()
    return () => clearTimeout(t)
  }, [total])

  const ya = n <= 0
  const capa = (
    <div className="cr-capa" role="timer" aria-label="Cuenta regresiva" aria-live="assertive">
      <span className="cr-aviso">Prepárate, arrancamos en</span>
      <div className={ya ? 'cr-escena cr-escena-ya' : 'cr-escena'}>
        <svg className="cr-anillo" viewBox="0 0 240 240" aria-hidden="true">
          <circle className="cr-anillo-fondo" cx="120" cy="120" r={RADIO} />
          <circle
            key={n}
            className={ya ? 'cr-anillo-arco cr-anillo-lleno' : 'cr-anillo-arco'}
            cx="120"
            cy="120"
            r={RADIO}
            style={{ strokeDasharray: CIRCUNFERENCIA, ['--cr-c' as string]: CIRCUNFERENCIA }}
          />
        </svg>
        {previo !== null && (
          <span key={'p' + previo} className="cr-numero cr-salir" aria-hidden="true">
            {textoCuenta(previo)}
          </span>
        )}
        <span
          key={'n' + n}
          className={ya ? 'cr-numero cr-ya cr-entrar' : 'cr-numero cr-entrar'}
          data-testid="cuenta-regresiva"
        >
          {textoCuenta(n)}
        </span>
      </div>
      <div className="cr-puntos" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < total - n ? 'cr-punto cr-punto-hecho' : 'cr-punto'} />
        ))}
      </div>
      <button type="button" onClick={() => terminar.current()} className="cr-boton">
        Empezar ya
      </button>
    </div>
  )
  return typeof document === 'undefined' ? capa : createPortal(capa, document.body)
}
