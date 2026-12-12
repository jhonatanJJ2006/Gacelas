import { partirTexto, type DatosTarjeta } from '../../domain/qr'
import { matrizQR } from './matrizQR'

/** Proporcion de la tarjeta del gafete (ancho / alto), igual que en 3D. */
export const PROPORCION_TARJETA = 1.6 / 2.25

function redondeado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/**
 * Dibuja el frente de la tarjeta del corredor: fondo morado Pulso con brillo, marca, QR blanco,
 * nombre, usuario y frase. Se usa como textura del gafete 3D y para descargar la tarjeta en PNG.
 */
export function dibujarTarjeta(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  datos: DatosTarjeta
) {
  const fondo = ctx.createLinearGradient(0, 0, w, h)
  fondo.addColorStop(0, '#1a0830')
  fondo.addColorStop(0.55, '#2b0f4d')
  fondo.addColorStop(1, '#0d0418')
  ctx.fillStyle = fondo
  ctx.fillRect(0, 0, w, h)
  const brillo = ctx.createRadialGradient(w * 0.85, h * 0.08, 0, w * 0.85, h * 0.08, w * 0.9)
  brillo.addColorStop(0, 'rgba(168,85,247,0.55)')
  brillo.addColorStop(1, 'rgba(168,85,247,0)')
  ctx.fillStyle = brillo
  ctx.fillRect(0, 0, w, h)
  const brillo2 = ctx.createRadialGradient(0, h, 0, 0, h, w * 0.8)
  brillo2.addColorStop(0, 'rgba(123,31,162,0.5)')
  brillo2.addColorStop(1, 'rgba(123,31,162,0)')
  ctx.fillStyle = brillo2
  ctx.fillRect(0, 0, w, h)

  const u = w / 100
  // Ranura del clip
  ctx.fillStyle = 'rgba(0,0,0,0.45)'
  redondeado(ctx, w / 2 - 9 * u, 4 * u, 18 * u, 3.2 * u, 1.6 * u)
  ctx.fill()

  ctx.fillStyle = '#E9D5FF'
  ctx.font = `800 ${4.4 * u}px "Space Grotesk", system-ui, sans-serif`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('RUNCITY', 8 * u, 16 * u)
  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgba(233,213,255,0.65)'
  ctx.font = `600 ${3.2 * u}px system-ui, sans-serif`
  ctx.fillText('CORREDOR', w - 8 * u, 16 * u)

  // QR sobre placa blanca
  const lado = 62 * u
  const qx = (w - lado) / 2
  const qy = 22 * u
  ctx.shadowColor = 'rgba(168,85,247,0.6)'
  ctx.shadowBlur = 6 * u
  ctx.fillStyle = '#ffffff'
  redondeado(ctx, qx, qy, lado, lado, 4 * u)
  ctx.fill()
  ctx.shadowBlur = 0
  const m = matrizQR(datos.url)
  const celda = (lado - 4 * u) / m.length
  ctx.fillStyle = '#14061f'
  m.forEach((fila, y) =>
    fila.forEach((on, x) => {
      if (on) ctx.fillRect(qx + 2 * u + x * celda, qy + 2 * u + y * celda, celda + 0.6, celda + 0.6)
    })
  )

  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffffff'
  let tam = 8 * u
  ctx.font = `800 ${tam}px "Space Grotesk", system-ui, sans-serif`
  while (ctx.measureText(datos.nombre).width > w - 14 * u && tam > 4 * u) {
    tam -= 0.4 * u
    ctx.font = `800 ${tam}px "Space Grotesk", system-ui, sans-serif`
  }
  const yNombre = qy + lado + 13 * u
  ctx.fillText(datos.nombre, w / 2, yNombre)
  ctx.fillStyle = '#C084FC'
  ctx.font = `600 ${4.2 * u}px system-ui, sans-serif`
  ctx.fillText(`@${datos.username}`, w / 2, yNombre + 6.5 * u)
  if (datos.frase) {
    ctx.fillStyle = 'rgba(255,255,255,0.82)'
    ctx.font = `italic 500 ${4 * u}px Georgia, serif`
    partirTexto(`“${datos.frase}”`, 34, 3).forEach((l, i) =>
      ctx.fillText(l, w / 2, yNombre + 14 * u + i * 5.4 * u)
    )
  }
  ctx.fillStyle = 'rgba(233,213,255,0.55)'
  ctx.font = `600 ${3 * u}px system-ui, sans-serif`
  ctx.fillText('Escanéame para seguirme', w / 2, h - 5 * u)
}

/** Canvas con la tarjeta dibujada a la resolucion indicada (ancho en pixeles). */
export function canvasTarjeta(datos: DatosTarjeta, ancho = 800): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = ancho
  c.height = Math.round(ancho / PROPORCION_TARJETA)
  const ctx = c.getContext('2d')
  if (ctx) dibujarTarjeta(ctx, c.width, c.height, datos)
  return c
}

/** Textura de la cinta: el nombre de la marca repetido sobre morado. */
export function canvasCinta(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 64
  const ctx = c.getContext('2d')
  if (!ctx) return c
  const g = ctx.createLinearGradient(0, 0, 0, 64)
  g.addColorStop(0, '#7B1FA2')
  g.addColorStop(1, '#A855F7')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 64)
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.font = '800 30px "Space Grotesk", system-ui, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText('RUNCITY', 24, 33)
  ctx.fillText('RUNCITY', 280, 33)
  return c
}
