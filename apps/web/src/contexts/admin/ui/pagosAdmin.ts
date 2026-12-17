import type { ComprobanteAdmin, EventoAdmin } from './fuente'

/*
 * Reglas de la pantalla de pagos del admin, sin React: comparar lo que declaro el corredor con el
 * valor del evento, agrupar por evento, motivos rapidos de rechazo y lo recaudado en el mes.
 */

/** Monto corto como en la app: "$10" o "$12,50" en dolares; "10 EUR" en otras monedas. */
export function montoCorto(n: number | null | undefined, moneda = 'USD'): string | null {
  if (n == null) return null
  const t = Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')
  return moneda === 'USD' ? '$' + t : `${t} ${moneda}`
}

export type Comparacion =
  | { tipo: 'coincide' }
  | { tipo: 'falta'; diferencia: number }
  | { tipo: 'sobra'; diferencia: number }
  | { tipo: 'sin-monto' }

/** Lo que declaro el corredor frente al valor del evento (al centavo). */
export function comparar(c: Pick<ComprobanteAdmin, 'monto' | 'precio'>): Comparacion {
  if (c.monto == null || c.precio == null) return { tipo: 'sin-monto' }
  const d = Math.round((c.precio - c.monto) * 100) / 100
  if (d === 0) return { tipo: 'coincide' }
  return d > 0 ? { tipo: 'falta', diferencia: d } : { tipo: 'sobra', diferencia: -d }
}

export function textoComparacion(k: Comparacion, moneda = 'USD'): string {
  switch (k.tipo) {
    case 'coincide':
      return 'Coincide'
    case 'falta':
      return `Faltan ${montoCorto(k.diferencia, moneda)}`
    case 'sobra':
      return `Sobran ${montoCorto(k.diferencia, moneda)}`
    default:
      return 'Sin monto'
  }
}

export interface GrupoPagos {
  eventId: string
  titulo: string
  evento: EventoAdmin | null
  pagos: ComprobanteAdmin[]
  pendientes: number
}

const ms = (iso: string) => Date.parse(iso) || 0

/** Agrupa por evento: los pagos mas antiguos primero, y los grupos por su pago mas antiguo. */
export function agruparPorEvento(
  pagos: ComprobanteAdmin[],
  eventos: EventoAdmin[] = []
): GrupoPagos[] {
  const grupos = new Map<string, GrupoPagos>()
  for (const p of [...pagos].sort((a, b) => ms(a.created_at) - ms(b.created_at))) {
    let g = grupos.get(p.event_id)
    if (!g) {
      g = {
        eventId: p.event_id,
        titulo: p.evento,
        evento: eventos.find((e) => e.id === p.event_id) ?? null,
        pagos: [],
        pendientes: 0,
      }
      grupos.set(p.event_id, g)
    }
    g.pagos.push(p)
    if (p.estado === 'pendiente') g.pendientes++
  }
  return [...grupos.values()]
}

/** Orden en que se revisan: el mismo de la lista agrupada. */
export const ordenRevision = (grupos: GrupoPagos[]) => grupos.flatMap((g) => g.pagos)

export const MOTIVOS_RAPIDOS = [
  'El monto no coincide',
  'No se lee la captura',
  'No llegó a la cuenta',
  'Otro motivo',
] as const
export type MotivoRapido = (typeof MOTIVOS_RAPIDOS)[number]

/** Texto que se propone al tocar un motivo rapido; el admin lo puede editar antes de enviar. */
export function textoMotivo(m: MotivoRapido, c: ComprobanteAdmin): string {
  const vale = montoCorto(c.precio, c.moneda)
  const declaro = montoCorto(c.monto, c.moneda)
  switch (m) {
    case 'El monto no coincide':
      return declaro && vale
        ? `La captura muestra ${declaro} y la inscripción vale ${vale}. Envía el comprobante completo.`
        : `El monto de la captura no coincide con el valor de la inscripción${vale ? ` (${vale})` : ''}. Envía el comprobante completo.`
    case 'No se lee la captura':
      return 'No se lee bien la captura. Envía una foto más clara donde se vean el monto y la fecha.'
    case 'No llegó a la cuenta':
      return 'La transferencia todavía no aparece en la cuenta. Revisa con tu banco y envía otra captura.'
    default:
      return ''
  }
}

/** Lo recaudado y revisado en el mes de "ahora" (por fecha de revision). */
export function resumenMes(pagos: ComprobanteAdmin[], ahora = Date.now()) {
  const d = new Date(ahora)
  const delMes = (iso: string | null) => {
    if (!iso) return false
    const x = new Date(iso)
    return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth()
  }
  const aprobados = pagos.filter((p) => p.estado === 'aprobado' && delMes(p.revisado_at))
  const rechazados = pagos.filter((p) => p.estado === 'rechazado' && delMes(p.revisado_at))
  const total = aprobados.reduce((a, p) => a + (p.monto ?? p.precio ?? 0), 0)
  return { total, aprobados: aprobados.length, rechazados: rechazados.length }
}

/** Nombre del archivo del comprobante, sin las carpetas de Storage. */
export function nombreArchivo(path: string): string {
  if (path.startsWith('data:'))
    return path.startsWith('data:application/pdf') ? 'comprobante.pdf' : 'captura'
  return path.split('/').pop() || path
}

export const primerNombre = (nombre: string) => nombre.trim().split(/\s+/)[0] || nombre
