import { useEffect, useRef, type PointerEvent, type MouseEvent } from 'react'
import { MOVIMIENTO, movimientoReducido } from '../lib/movimiento'

/** Tiempo que hay que mantener el dedo para que cuente (ms). Igual que Android (MantenerC2.kt). */
export const MANTENER_MS = 1200

/**
 * Mantener presionado para confirmar (docs/MARCA.md, "Movimiento"). Mientras el dedo sigue abajo, un
 * relleno ([relleno], con la clase mantener-relleno) crece de izquierda a derecha; al llegar al final
 * vibra y llama a [onCompletar], y el click que llega despues de soltar se descarta. Si se suelta
 * antes, el relleno vuelve y el click normal sigue su curso (en Terminar abre el aviso de siempre).
 * El teclado no cambia: Enter o espacio hacen el click de siempre. Con "reducir movimiento" el
 * gesto funciona igual pero el relleno no se anima.
 */
export function useMantener(onCompletar: (() => void) | undefined, ms: number = MANTENER_MS) {
  const relleno = useRef<HTMLSpanElement>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const animacion = useRef<Animation | null>(null)
  const completado = useRef(false)
  const completar = useRef(onCompletar)
  completar.current = onCompletar

  const limpiar = () => {
    if (temporizador.current) clearTimeout(temporizador.current)
    temporizador.current = null
  }
  useEffect(() => limpiar, [])

  const soltar = () => {
    if (!temporizador.current) return
    limpiar()
    const el = relleno.current
    const anim = animacion.current
    animacion.current = null
    if (!el || !anim) return
    const avance = Math.min(1, Number(anim.currentTime ?? 0) / ms)
    anim.cancel()
    if (typeof el.animate === 'function' && avance > 0)
      el.animate([{ transform: `scaleX(${avance})` }, { transform: 'scaleX(0)' }], {
        duration: MOVIMIENTO.corto,
        easing: MOVIMIENTO.salir,
      })
  }

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (!completar.current || e.button > 0) return
    completado.current = false
    limpiar()
    const el = relleno.current
    if (el && typeof el.animate === 'function' && !movimientoReducido()) {
      animacion.current = el.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
        duration: ms,
        easing: 'linear',
        fill: 'forwards',
      })
    }
    temporizador.current = setTimeout(() => {
      temporizador.current = null
      completado.current = true
      try {
        navigator.vibrate?.(30)
      } catch {
        /* sin vibracion */
      }
      completar.current?.()
    }, ms)
  }

  const onClickCapture = (e: MouseEvent<HTMLElement>) => {
    if (!completado.current) return
    completado.current = false
    e.preventDefault()
    e.stopPropagation()
  }

  return {
    relleno,
    props: {
      onPointerDown,
      onPointerUp: soltar,
      onPointerLeave: soltar,
      onPointerCancel: soltar,
      onClickCapture,
      onContextMenu: (e: MouseEvent<HTMLElement>) => {
        if (completar.current) e.preventDefault()
      },
    },
  }
}
