import { useEffect, useRef } from 'react'

/** Colores de la celebracion: morados de Pulso, oro y menta sobre fondo oscuro. */
export const COLORES_LLUVIA = [
  '#A855F7',
  '#7B1FA2',
  '#E9D5FF',
  '#F5C451',
  '#FFE7A3',
  '#5EEAD4',
  '#FFFFFF',
]

export interface Pieza {
  x: number
  y: number
  vx: number
  vy: number
  giro: number
  vgiro: number
  vaiven: number
  ancho: number
  alto: number
  color: string
  forma: 'cinta' | 'disco' | 'tira'
}

/** Pseudoaleatorio reproducible (mismas piezas con la misma semilla). */
function azar(semilla: number) {
  let s = semilla >>> 0 || 1
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

/**
 * Piezas iniciales: dos cañones desde las esquinas de abajo hacia el centro y una lluvia desde
 * arriba. Coordenadas en pixeles CSS del lienzo.
 */
export function crearPiezas(ancho: number, alto: number, n = 170, semilla = 7): Pieza[] {
  const r = azar(semilla)
  return Array.from({ length: n }, (_, i) => {
    const grupo = i % 3
    const forma: Pieza['forma'] = i % 5 === 0 ? 'disco' : i % 4 === 0 ? 'tira' : 'cinta'
    const base = {
      giro: r() * Math.PI * 2,
      vgiro: (r() - 0.5) * 0.35,
      vaiven: r() * Math.PI * 2,
      ancho: forma === 'tira' ? 4 + r() * 2 : 7 + r() * 6,
      alto: forma === 'tira' ? 16 + r() * 10 : 4 + r() * 4,
      color: COLORES_LLUVIA[Math.floor(r() * COLORES_LLUVIA.length)]!,
      forma,
    }
    if (grupo === 2) {
      return {
        ...base,
        x: r() * ancho,
        y: -20 - r() * alto * 0.4,
        vx: (r() - 0.5) * 2,
        vy: 2 + r() * 3,
      }
    }
    const izq = grupo === 0
    // Angulo sobre la horizontal entre ~50 y ~80 grados, hacia el centro.
    const angulo = 0.9 + r() * 0.5
    const fuerza = 14 + r() * 10
    return {
      ...base,
      x: izq ? -10 : ancho + 10,
      y: alto + 10,
      vx: Math.cos(angulo) * fuerza * (izq ? 1 : -1),
      vy: -Math.sin(angulo) * fuerza,
    }
  })
}

/** Avanza la simulacion un paso: gravedad, rozamiento del aire y vaiven lateral. */
export function avanzar(p: Pieza, dt: number) {
  p.vy += 0.32 * dt
  p.vx *= Math.pow(0.985, dt)
  p.vy *= Math.pow(0.985, dt)
  p.vaiven += 0.09 * dt
  p.x += (p.vx + Math.sin(p.vaiven) * 0.8) * dt
  p.y += Math.min(p.vy, 6.5) * dt
  p.giro += p.vgiro * dt
}

function prefiereMenos() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  )
}

/**
 * Celebracion a pantalla completa: confeti con fisica sencilla (cintas que giran y brillan,
 * discos y tiras) que dura unos 3 s. No intercepta toques y respeta "reducir movimiento".
 * Cambia `clave` para volver a lanzarla.
 */
export function LluviaConfeti({
  activo = true,
  clave = 0,
  duracionMs = 3200,
}: {
  activo?: boolean
  clave?: string | number
  duracionMs?: number
}) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = lienzo.current
    if (!activo || !c || prefiereMenos()) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = window.innerWidth
    const h = window.innerHeight
    c.width = w * dpr
    c.height = h * dpr
    ctx.scale(dpr, dpr)
    const semilla =
      typeof clave === 'number'
        ? clave + 7
        : [...String(clave)].reduce((a, ch) => a + ch.charCodeAt(0), 7)
    const piezas = crearPiezas(w, h, w < 600 ? 140 : 200, semilla)
    const inicio = performance.now()
    let previo = inicio
    let id = 0
    const cuadro = (t: number) => {
      const dt = Math.min(3, (t - previo) / 16.67)
      previo = t
      const transcurrido = t - inicio
      const alfa =
        transcurrido > duracionMs - 700 ? Math.max(0, (duracionMs - transcurrido) / 700) : 1
      ctx.clearRect(0, 0, w, h)
      for (const p of piezas) {
        avanzar(p, dt)
        if (p.y > h + 40) continue
        const volteo = Math.cos(p.giro * 2.2)
        ctx.save()
        ctx.globalAlpha = alfa * (0.75 + 0.25 * Math.abs(volteo))
        ctx.translate(p.x, p.y)
        ctx.rotate(p.giro)
        ctx.fillStyle = p.color
        if (p.forma === 'disco') {
          ctx.beginPath()
          ctx.ellipse(0, 0, p.ancho / 2, (p.ancho / 2) * Math.abs(volteo) + 0.5, 0, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.scale(1, volteo)
          ctx.fillRect(-p.ancho / 2, -p.alto / 2, p.ancho, p.alto)
          // Brillo metalico al voltear
          if (volteo > 0.7) {
            ctx.fillStyle = 'rgba(255,255,255,0.55)'
            ctx.fillRect(-p.ancho / 2, -p.alto / 2, p.ancho, p.alto * 0.3)
          }
        }
        ctx.restore()
      }
      if (transcurrido < duracionMs) id = requestAnimationFrame(cuadro)
      else ctx.clearRect(0, 0, w, h)
    }
    id = requestAnimationFrame(cuadro)
    return () => cancelAnimationFrame(id)
  }, [activo, clave, duracionMs])
  if (!activo) return null
  return (
    <canvas
      ref={lienzo}
      aria-hidden="true"
      data-testid="lluvia-confeti"
      className="pointer-events-none fixed inset-0 z-[90] w-screen h-screen"
    />
  )
}
