/**
 * Modelo del editor estilo historias: capas de texto y stickers que se mueven, escalan y giran
 * sobre una foto o un fondo, con filtros. El mismo dibujo sirve para la vista previa y para
 * exportar la imagen de 1080x1920.
 */
import type { DatosCompartir } from './compartir'

export const ANCHO_HISTORIA = 1080
export const ALTO_HISTORIA = 1920

export type EstiloTexto = 'clasico' | 'neon' | 'caja' | 'maquina' | 'titular'
export type TipoSticker = 'distancia' | 'ritmo' | 'tiempo' | 'desnivel' | 'marca' | 'traza'

export interface Capa {
  id: string
  tipo: 'texto' | 'sticker'
  /** Centro en fraccion del lienzo (0..1). */
  x: number
  y: number
  escala: number
  /** Radianes. */
  giro: number
  texto: string
  estilo: EstiloTexto
  color: string
  sticker?: TipoSticker
}

export const ESTILOS_TEXTO: { id: EstiloTexto; etiqueta: string }[] = [
  { id: 'clasico', etiqueta: 'Clásico' },
  { id: 'titular', etiqueta: 'Titular' },
  { id: 'neon', etiqueta: 'Neón' },
  { id: 'caja', etiqueta: 'Caja' },
  { id: 'maquina', etiqueta: 'Máquina' },
]

export const COLORES_TEXTO = [
  '#FFFFFF',
  '#14061F',
  '#A855F7',
  '#E9D5FF',
  '#F5C451',
  '#5EEAD4',
  '#FB7185',
]

export const FILTROS: { id: string; etiqueta: string; css: string }[] = [
  { id: 'normal', etiqueta: 'Normal', css: 'none' },
  { id: 'vivido', etiqueta: 'Vívido', css: 'saturate(1.35) contrast(1.1)' },
  { id: 'pulso', etiqueta: 'Pulso', css: 'hue-rotate(20deg) saturate(1.3) contrast(1.05)' },
  { id: 'calido', etiqueta: 'Cálido', css: 'sepia(0.3) saturate(1.25) brightness(1.03)' },
  { id: 'frio', etiqueta: 'Frío', css: 'hue-rotate(-14deg) saturate(1.1) brightness(1.05)' },
  { id: 'noir', etiqueta: 'Noir', css: 'grayscale(1) contrast(1.2)' },
  { id: 'suave', etiqueta: 'Suave', css: 'contrast(0.88) brightness(1.08) saturate(0.85)' },
]

export const FONDOS: { id: string; etiqueta: string; colores: [string, string, string] }[] = [
  { id: 'pulso', etiqueta: 'Pulso', colores: ['#2b0f4d', '#7B1FA2', '#0d0418'] },
  { id: 'aurora', etiqueta: 'Aurora', colores: ['#0d0418', '#A855F7', '#5EEAD4'] },
  { id: 'atardecer', etiqueta: 'Atardecer', colores: ['#3b0764', '#FB7185', '#F5C451'] },
  { id: 'noche', etiqueta: 'Noche', colores: ['#000000', '#1a0830', '#000000'] },
]

let contador = 0
const nuevoId = () => `c${Date.now().toString(36)}${(contador++).toString(36)}`

export function capaTexto(texto = 'Toca para escribir', estilo: EstiloTexto = 'clasico'): Capa {
  return {
    id: nuevoId(),
    tipo: 'texto',
    x: 0.5,
    y: 0.42,
    escala: 1,
    giro: 0,
    texto,
    estilo,
    color: '#FFFFFF',
  }
}

export function capaSticker(sticker: TipoSticker): Capa {
  return {
    id: nuevoId(),
    tipo: 'sticker',
    x: 0.5,
    y: 0.62,
    escala: 1,
    giro: 0,
    texto: '',
    estilo: 'clasico',
    color: '#FFFFFF',
    sticker,
  }
}

const dos = (n: number) => String(Math.floor(n)).padStart(2, '0')
export function textoTiempo(seg?: number) {
  if (!seg) return '--:--'
  const h = Math.floor(seg / 3600)
  const m = Math.floor((seg % 3600) / 60)
  return h ? `${h}:${dos(m)}:${dos(seg % 60)}` : `${m}:${dos(seg % 60)}`
}
export function textoRitmo(seg?: number | null) {
  return seg ? `${Math.floor(seg / 60)}:${dos(seg % 60)} /km` : '--'
}

/** Etiqueta y valor que muestra cada sticker de datos. */
export function contenidoSticker(
  t: TipoSticker,
  d: DatosCompartir
): { etiqueta: string; valor: string } {
  switch (t) {
    case 'distancia':
      return { etiqueta: 'DISTANCIA', valor: `${d.distanciaKm.toFixed(2).replace('.', ',')} km` }
    case 'ritmo':
      return { etiqueta: 'RITMO', valor: textoRitmo(d.ritmoSegKm) }
    case 'tiempo':
      return { etiqueta: 'TIEMPO', valor: textoTiempo(d.segundos) }
    case 'desnivel':
      return { etiqueta: 'DESNIVEL', valor: `+${Math.round(d.desnivelM ?? 0)} m` }
    case 'marca':
      return { etiqueta: '', valor: 'RUNCITY' }
    case 'traza':
      return { etiqueta: '', valor: '' }
  }
}

/** Mueve, escala y gira una capa. La escala queda entre 0.3 y 5. */
export function transformar(
  c: Capa,
  cambio: { dx?: number; dy?: number; factor?: number; giro?: number }
): Capa {
  return {
    ...c,
    x: Math.min(1.1, Math.max(-0.1, c.x + (cambio.dx ?? 0))),
    y: Math.min(1.1, Math.max(-0.1, c.y + (cambio.dy ?? 0))),
    escala: Math.min(5, Math.max(0.3, c.escala * (cambio.factor ?? 1))),
    giro: c.giro + (cambio.giro ?? 0),
  }
}

/** Lleva un punto del lienzo (px de 1080x1920) a coordenadas locales de la capa sin escala. */
export function aLocal(c: Capa, px: number, py: number, W = ANCHO_HISTORIA, H = ALTO_HISTORIA) {
  const dx = px - c.x * W
  const dy = py - c.y * H
  const cos = Math.cos(-c.giro)
  const sin = Math.sin(-c.giro)
  return { x: (dx * cos - dy * sin) / c.escala, y: (dx * sin + dy * cos) / c.escala }
}

const FUENTE: Record<EstiloTexto, string> = {
  clasico: '700 72px system-ui, sans-serif',
  titular: 'italic 900 96px "Space Grotesk", system-ui, sans-serif',
  neon: '800 80px "Space Grotesk", system-ui, sans-serif',
  caja: '800 64px system-ui, sans-serif',
  maquina: '500 60px "Courier New", ui-monospace, monospace',
}

/** Tamano sin escala de una capa (ancho y alto en px del lienzo). */
export function medirCapa(
  ctx: CanvasRenderingContext2D,
  c: Capa,
  d: DatosCompartir
): { w: number; h: number } {
  if (c.tipo === 'texto') {
    ctx.font = FUENTE[c.estilo]
    const lineas = (c.texto || ' ').split('\n')
    const w = Math.max(...lineas.map((l) => ctx.measureText(l).width)) + 48
    const alto = parseInt(FUENTE[c.estilo].match(/(\d+)px/)![1]!, 10) * 1.25
    return { w, h: lineas.length * alto + 28 }
  }
  if (c.sticker === 'traza') return { w: 420, h: 420 }
  if (c.sticker === 'marca') return { w: 420, h: 110 }
  ctx.font = '800 76px "Space Grotesk", system-ui, sans-serif'
  const { valor } = contenidoSticker(c.sticker!, d)
  return { w: Math.max(300, ctx.measureText(valor).width + 80), h: 190 }
}

export function capaEnPunto(
  ctx: CanvasRenderingContext2D,
  capas: Capa[],
  px: number,
  py: number,
  d: DatosCompartir
): Capa | null {
  for (let i = capas.length - 1; i >= 0; i--) {
    const c = capas[i]!
    const { w, h } = medirCapa(ctx, c, d)
    const l = aLocal(c, px, py)
    if (Math.abs(l.x) <= w / 2 + 20 && Math.abs(l.y) <= h / 2 + 20) return c
  }
  return null
}

function redondeado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function dibujarTexto(ctx: CanvasRenderingContext2D, c: Capa) {
  ctx.font = FUENTE[c.estilo]
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const lineas = (c.texto || ' ').split('\n')
  const alto = parseInt(FUENTE[c.estilo].match(/(\d+)px/)![1]!, 10) * 1.25
  const y0 = -((lineas.length - 1) * alto) / 2
  if (c.estilo === 'caja') {
    const w = Math.max(...lineas.map((l) => ctx.measureText(l).width)) + 56
    ctx.fillStyle = c.color
    redondeado(ctx, -w / 2, y0 - alto / 2 - 10, w, lineas.length * alto + 20, 22)
    ctx.fill()
  }
  lineas.forEach((l, i) => {
    const y = y0 + i * alto
    if (c.estilo === 'neon') {
      ctx.shadowColor = c.color
      ctx.shadowBlur = 36
      ctx.fillStyle = c.color
      ctx.fillText(l, 0, y)
      ctx.shadowBlur = 12
      ctx.fillStyle = '#ffffff'
      ctx.fillText(l, 0, y)
      ctx.shadowBlur = 0
    } else if (c.estilo === 'caja') {
      ctx.fillStyle =
        c.color === '#FFFFFF' ||
        c.color === '#E9D5FF' ||
        c.color === '#F5C451' ||
        c.color === '#5EEAD4'
          ? '#14061F'
          : '#FFFFFF'
      ctx.fillText(l, 0, y)
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.45)'
      ctx.shadowBlur = 14
      ctx.fillStyle = c.color
      ctx.fillText(l, 0, y)
      ctx.shadowBlur = 0
    }
  })
}

function dibujarTraza(ctx: CanvasRenderingContext2D, d: DatosCompartir, color: string) {
  const pts = d.puntos
  if (pts.length < 2) {
    ctx.strokeStyle = color
    ctx.lineWidth = 14
    ctx.beginPath()
    ctx.arc(0, 0, 150, 0.3, Math.PI * 1.7)
    ctx.stroke()
    return
  }
  const lats = pts.map((p) => p.lat)
  const lngs = pts.map((p) => p.lng)
  const [minLat, maxLat, minLng, maxLng] = [
    Math.min(...lats),
    Math.max(...lats),
    Math.min(...lngs),
    Math.max(...lngs),
  ]
  const esc = 380 / Math.max(maxLat - minLat, maxLng - minLng, 1e-6)
  const cx = (minLng + maxLng) / 2
  const cy = (minLat + maxLat) / 2
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.shadowColor = '#A855F7'
  ctx.shadowBlur = 24
  ctx.strokeStyle = color
  ctx.lineWidth = 14
  ctx.beginPath()
  pts.forEach((p, i) => {
    const x = (p.lng - cx) * esc
    const y = -(p.lat - cy) * esc
    if (i) ctx.lineTo(x, y)
    else ctx.moveTo(x, y)
  })
  ctx.stroke()
  ctx.shadowBlur = 0
}

function dibujarSticker(ctx: CanvasRenderingContext2D, c: Capa, d: DatosCompartir) {
  const { w, h } = medirCapa(ctx, c, d)
  if (c.sticker === 'traza') return dibujarTraza(ctx, d, c.color)
  if (c.sticker === 'marca') {
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0)
    g.addColorStop(0, '#7B1FA2')
    g.addColorStop(1, '#A855F7')
    ctx.fillStyle = g
    redondeado(ctx, -w / 2, -h / 2, w, h, h / 2)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.font = '900 64px "Space Grotesk", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('RUNCITY', 0, 4)
    return
  }
  const { etiqueta, valor } = contenidoSticker(c.sticker!, d)
  ctx.fillStyle = 'rgba(13,4,24,0.62)'
  redondeado(ctx, -w / 2, -h / 2, w, h, 40)
  ctx.fill()
  ctx.strokeStyle = 'rgba(168,85,247,0.7)'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#C084FC'
  ctx.font = '700 34px system-ui, sans-serif'
  ctx.fillText(etiqueta, 0, -44)
  ctx.fillStyle = c.color
  ctx.font = '800 76px "Space Grotesk", system-ui, sans-serif'
  ctx.fillText(valor, 0, 28)
}

export interface EstadoHistoria {
  fondo: string
  filtro: string
  capas: Capa[]
  seleccion: string | null
}

/** Dibuja la historia completa: fondo o foto (con filtro), capas y marco de seleccion. */
export function dibujarHistoria(
  ctx: CanvasRenderingContext2D,
  estado: EstadoHistoria,
  foto: (CanvasImageSource & { width: number; height: number }) | null,
  d: DatosCompartir,
  conSeleccion = true
) {
  const W = ANCHO_HISTORIA
  const H = ALTO_HISTORIA
  ctx.save()
  ctx.clearRect(0, 0, W, H)
  const filtro = FILTROS.find((f) => f.id === estado.filtro)?.css ?? 'none'
  if ('filter' in ctx) ctx.filter = filtro
  if (foto) {
    const esc = Math.max(W / foto.width, H / foto.height)
    const fw = foto.width * esc
    const fh = foto.height * esc
    ctx.drawImage(foto, (W - fw) / 2, (H - fh) / 2, fw, fh)
  } else {
    const f = FONDOS.find((x) => x.id === estado.fondo) ?? FONDOS[0]!
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, f.colores[0])
    g.addColorStop(0.55, f.colores[1])
    g.addColorStop(1, f.colores[2])
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  if ('filter' in ctx) ctx.filter = 'none'
  for (const c of estado.capas) {
    ctx.save()
    ctx.translate(c.x * W, c.y * H)
    ctx.rotate(c.giro)
    ctx.scale(c.escala, c.escala)
    if (c.tipo === 'texto') dibujarTexto(ctx, c)
    else dibujarSticker(ctx, c, d)
    if (conSeleccion && estado.seleccion === c.id) {
      const { w, h } = medirCapa(ctx, c, d)
      ctx.setLineDash([18, 12])
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'
      ctx.lineWidth = 4 / c.escala
      ctx.strokeRect(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24)
      ctx.setLineDash([])
    }
    ctx.restore()
  }
  ctx.restore()
}
