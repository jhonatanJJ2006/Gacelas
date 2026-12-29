/**
 * Paso de la cuenta regresiva al cronometro de la carrera (docs/MARCA.md, "Movimiento"). Al terminar
 * la cuenta, la capa morada del "¡YA!" sigue un instante sobre la pantalla nueva y un 0:00 grande
 * vuela desde el centro hasta el tiempo de la carrera ([data-testid="tiempo"]), con su misma letra.
 * Vive fuera de React (nodos fijos sobre el body) para sobrevivir al cambio de ruta. Solo opacidad y
 * transform. Con "reducir movimiento" no hace nada; si el tiempo no aparece en 1,5 s, la capa solo
 * se desvanece.
 */
import { MOVIMIENTO, movimientoReducido } from './movimiento'

const ESPERA_MAX_MS = 1500
const VUELO_MS = 450
const FONDO = 'linear-gradient(180deg,#C478FF 0%,#A855F7 45%,#7B1FA2 100%)'

export function iniciarPuenteCronometro(selector = '[data-testid="tiempo"]'): void {
  if (typeof document === 'undefined' || movimientoReducido()) return
  if (typeof document.body.animate !== 'function') return
  const velo = document.createElement('div')
  velo.setAttribute('aria-hidden', 'true')
  velo.dataset.testid = 'puente-cronometro'
  Object.assign(velo.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '9998',
    pointerEvents: 'none',
    background: FONDO,
  })
  document.body.appendChild(velo)
  const quitar = (nodos: HTMLElement[]) => nodos.forEach((n) => n.remove())
  const desvanecer = () =>
    velo
      .animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: MOVIMIENTO.medio,
        easing: MOVIMIENTO.salir,
        fill: 'forwards',
      })
      .finished.catch(() => undefined)
      .then(() => quitar([velo]))

  const inicio = performance.now()
  const buscar = () => {
    const destino = document.querySelector<HTMLElement>(selector)
    const r = destino?.getBoundingClientRect()
    if (destino && r && r.width > 0 && r.height > 0) return volar(destino, r)
    if (performance.now() - inicio > ESPERA_MAX_MS) return void desvanecer()
    requestAnimationFrame(buscar)
  }

  const volar = (destino: HTMLElement, r: DOMRect) => {
    const estilo = getComputedStyle(destino)
    const cifra = document.createElement('div')
    cifra.setAttribute('aria-hidden', 'true')
    cifra.textContent = destino.textContent
    Object.assign(cifra.style, {
      position: 'fixed',
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      zIndex: '9999',
      pointerEvents: 'none',
      display: 'flex',
      alignItems: 'center',
      justifyContent: estilo.textAlign === 'center' ? 'center' : 'flex-start',
      whiteSpace: 'nowrap',
      font: estilo.font,
      letterSpacing: estilo.letterSpacing,
      fontVariantNumeric: estilo.fontVariantNumeric,
      color: '#0B0813',
      transformOrigin: 'center center',
    })
    document.body.appendChild(cifra)
    // Desde el centro de la pantalla, a unos 2/3 del ancho, hasta su sitio en la hoja.
    const escala = Math.max(1, Math.min(5, (window.innerWidth * 0.66) / r.width))
    const dx = window.innerWidth / 2 - (r.left + r.width / 2)
    const dy = window.innerHeight * 0.46 - (r.top + r.height / 2)
    destino.style.visibility = 'hidden'
    const vuelo = cifra.animate(
      [
        {
          transform: `translate(${dx}px,${dy}px) scale(${escala * 1.15})`,
          opacity: 0,
          color: '#0B0813',
        },
        {
          transform: `translate(${dx}px,${dy}px) scale(${escala})`,
          opacity: 1,
          color: '#0B0813',
          offset: 0.25,
        },
        { transform: 'none', opacity: 1, color: estilo.color },
      ],
      { duration: VUELO_MS, easing: MOVIMIENTO.entrar, fill: 'forwards' }
    )
    velo.animate([{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], {
      duration: VUELO_MS,
      easing: MOVIMIENTO.salir,
      fill: 'forwards',
    })
    void vuelo.finished
      .catch(() => undefined)
      .then(() => {
        destino.style.visibility = ''
        quitar([cifra, velo])
      })
  }
  requestAnimationFrame(buscar)
}
