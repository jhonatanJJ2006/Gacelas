/* Eventos pagados y comprobantes (migraciones 058 y 060). Reglas puras, sin React ni Supabase. */

import type { DatosPago } from '../../../mocks/data'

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

/** Pasos de la inscripcion pagada: transferir, subir la captura y esperar la revision. */
export type PasoPago = 'transferir' | 'captura' | 'revision'
export const PASOS_PAGO: { paso: PasoPago; nombre: string }[] = [
  { paso: 'transferir', nombre: 'Transferir' },
  { paso: 'captura', nombre: 'Captura' },
  { paso: 'revision', nombre: 'Revisión' },
]

/** Donde abre el flujo: con un comprobante enviado (pendiente o rechazado) se ve su estado. */
export function pasoInicial(pago?: PagoEvento): PasoPago {
  return pago?.estado === 'pendiente' || pago?.estado === 'rechazado' ? 'revision' : 'transferir'
}

const limpio = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)

/** Datos de pago desde una fila de events; null si el organizador no lleno ninguno. */
export function datosPagoDesdeFila(f: Record<string, unknown>): DatosPago | null {
  const tipo = limpio(f.pago_tipo_cuenta)
  const d: DatosPago = {
    banco: limpio(f.pago_banco),
    tipoCuenta: tipo === 'ahorros' || tipo === 'corriente' ? tipo : null,
    numeroCuenta: limpio(f.pago_numero_cuenta),
    titular: limpio(f.pago_titular),
    identificacion: limpio(f.pago_identificacion),
  }
  return Object.values(d).some(Boolean) ? d : null
}

/** Filas "etiqueta: valor" de la tarjeta Datos para transferir, sin las vacias. */
export function filasDatosPago(d: DatosPago | null | undefined): [string, string][] {
  if (!d) return []
  const filas: [string, string | null][] = [
    ['Banco', d.banco],
    [
      'Tipo',
      d.tipoCuenta ? `Cuenta ${d.tipoCuenta === 'ahorros' ? 'de ahorros' : 'corriente'}` : null,
    ],
    ['Número', d.numeroCuenta],
    ['A nombre de', d.titular],
    ['Cédula o RUC', d.identificacion],
  ]
  return filas.filter((f): f is [string, string] => Boolean(f[1]))
}

/** Texto para "Copiar todo": una linea por dato, listo para pegar en la app del banco. */
export function textoDatosPago(d: DatosPago | null | undefined, monto?: string): string {
  const filas = filasDatosPago(d).map(([e, v]) => `${e}: ${v}`)
  if (monto) filas.push(`Valor: ${monto}`)
  return filas.join('\n')
}

/** El monto declarado coincide con el valor del evento (con tolerancia de un centavo). */
export function montoCoincide(monto: number | null | undefined, precio: number | null | undefined) {
  if (monto == null || precio == null || !Number.isFinite(monto)) return false
  return Math.abs(monto - precio) < 0.01
}
