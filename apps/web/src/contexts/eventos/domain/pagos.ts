/* Eventos pagados y comprobantes (migracion 058). Reglas puras, sin React ni Supabase. */

export type EstadoComprobante = 'pendiente' | 'aprobado' | 'rechazado'

export interface PagoEvento {
  id: string
  eventoId: string
  estado: EstadoComprobante
  motivo: string | null
  creadoMs: number
}

/** Tipos de archivo aceptados por el bucket comprobantes-pago. */
export const TIPOS_COMPROBANTE = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
export const MAX_COMPROBANTE_BYTES = 5 * 1024 * 1024

/** Devuelve un mensaje de error o null si el archivo sirve como comprobante. */
export function validarComprobante(archivo: { type: string; size: number } | null): string | null {
  if (!archivo) return 'Adjunta la foto o el PDF del comprobante'
  if (!TIPOS_COMPROBANTE.includes(archivo.type))
    return 'El comprobante debe ser una imagen o un PDF'
  if (archivo.size > MAX_COMPROBANTE_BYTES) return 'El comprobante pesa mas de 5 MB'
  return null
}

/** Precio legible: "Gratis" o "$12,50". */
export function textoPrecio(esPagado: boolean | undefined, precio?: number | null, moneda = 'USD') {
  if (!esPagado || !precio) return 'Gratis'
  const simbolo = moneda === 'USD' ? '$' : moneda + ' '
  return simbolo + precio.toFixed(2).replace('.', ',').replace(',00', '')
}

/** El ultimo comprobante de cada evento (el mas reciente manda). */
export function ultimoPorEvento(pagos: PagoEvento[]): Record<string, PagoEvento> {
  const r: Record<string, PagoEvento> = {}
  for (const p of pagos)
    if (!r[p.eventoId] || r[p.eventoId]!.creadoMs < p.creadoMs) r[p.eventoId] = p
  return r
}
