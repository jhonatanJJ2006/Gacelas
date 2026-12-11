import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import './hoja.css'

const ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Modal accesible con el lenguaje de Pulso. En escritorio es una tarjeta centrada; en movil sube
 * como hoja inferior ("hoja") o cubre la pantalla ("completa"). Lleva el foco adentro, lo mantiene
 * con Tab, cierra con Esc o al tocar fuera y devuelve el foco al elemento que lo abrio.
 */
export function Hoja({
  abierta,
  onCerrar,
  titulo,
  ocultarTitulo = false,
  children,
  variante = 'hoja',
  className = '',
  testId = 'hoja',
}: {
  abierta: boolean
  onCerrar: () => void
  titulo: string
  ocultarTitulo?: boolean
  children: ReactNode
  variante?: 'hoja' | 'completa'
  className?: string
  testId?: string
}) {
  const caja = useRef<HTMLDivElement>(null)
  const cerrar = useRef(onCerrar)
  cerrar.current = onCerrar
  const idTitulo = useId()

  useEffect(() => {
    if (!abierta) return
    const previo = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const primero = caja.current?.querySelector<HTMLElement>(ENFOCABLES)
    ;(primero ?? caja.current)?.focus()
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        cerrar.current()
        return
      }
      if (e.key !== 'Tab' || !caja.current) return
      const lista = Array.from(caja.current.querySelectorAll<HTMLElement>(ENFOCABLES))
      if (lista.length === 0) return e.preventDefault()
      const a = lista[0]
      const z = lista[lista.length - 1]
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault()
        z.focus()
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault()
        a.focus()
      }
    }
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('keydown', tecla)
      document.body.style.overflow = overflow
      previo?.focus?.()
    }
  }, [abierta])

  if (!abierta || typeof document === 'undefined') return null
  return createPortal(
    <div
      className={'hoja-fondo hoja-' + variante}
      data-testid={testId + '-fondo'}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) cerrar.current()
      }}
    >
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        data-testid={testId}
        className={'hoja-caja ' + className}
      >
        <span className="hoja-asa" aria-hidden="true" />
        <h2 id={idTitulo} className={ocultarTitulo ? 'sr-only' : 'hoja-titulo'}>
          {titulo}
        </h2>
        <button type="button" className="hoja-cerrar" aria-label="Cerrar" onClick={onCerrar}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </button>
        {children}
      </div>
    </div>,
    document.body
  )
}
