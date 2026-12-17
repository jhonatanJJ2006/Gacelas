import { describe, expect, it } from 'vitest'
import type { ComprobanteAdmin } from '../contexts/admin/ui/fuente'
import {
  agruparPorEvento,
  comparar,
  montoCorto,
  nombreArchivo,
  ordenRevision,
  primerNombre,
  resumenMes,
  textoComparacion,
  textoMotivo,
} from '../contexts/admin/ui/pagosAdmin'

const pago = (p: Partial<ComprobanteAdmin>): ComprobanteAdmin => ({
  id: 'p',
  event_id: 'e1',
  evento: 'Nocturna',
  precio: 10,
  moneda: 'USD',
  user_id: 'u',
  username: 'ana',
  nombre: 'Ana Pérez',
  avatar_url: null,
  comprobante_path: 'u/e1/captura.jpg',
  monto: 10,
  referencia: null,
  estado: 'pendiente',
  motivo_rechazo: null,
  revisado_at: null,
  created_at: '2026-12-10T10:00:00Z',
  ...p,
})

describe('Reglas de la pantalla de pagos del admin', () => {
  it('escribe montos cortos como en la app', () => {
    expect(montoCorto(10)).toBe('$10')
    expect(montoCorto(12.5)).toBe('$12,50')
    expect(montoCorto(10, 'EUR')).toBe('10 EUR')
    expect(montoCorto(null)).toBeNull()
  })

  it('compara lo declarado con el valor del evento', () => {
    expect(textoComparacion(comparar({ monto: 10, precio: 10 }))).toBe('Coincide')
    expect(textoComparacion(comparar({ monto: 8, precio: 10 }))).toBe('Faltan $2')
    expect(textoComparacion(comparar({ monto: 12.5, precio: 10 }))).toBe('Sobran $2,50')
    expect(textoComparacion(comparar({ monto: null, precio: 10 }))).toBe('Sin monto')
    expect(comparar({ monto: 10.1 - 0.1, precio: 10 }).tipo).toBe('coincide')
  })

  it('agrupa por evento con los pagos mas antiguos primero', () => {
    const grupos = agruparPorEvento([
      pago({ id: 'b', event_id: 'e2', evento: 'Trail', created_at: '2026-12-10T12:00:00Z' }),
      pago({ id: 'a', created_at: '2026-12-10T09:00:00Z' }),
      pago({ id: 'c', estado: 'aprobado', created_at: '2026-12-10T11:00:00Z' }),
    ])
    expect(grupos.map((g) => g.eventId)).toEqual(['e1', 'e2'])
    expect(grupos[0].pendientes).toBe(1)
    expect(ordenRevision(grupos).map((p) => p.id)).toEqual(['a', 'c', 'b'])
  })

  it('propone el motivo del rechazo con los montos', () => {
    expect(textoMotivo('El monto no coincide', pago({ monto: 8 }))).toBe(
      'La captura muestra $8 y la inscripción vale $10. Envía el comprobante completo.'
    )
    expect(textoMotivo('Otro motivo', pago({}))).toBe('')
  })

  it('suma lo recaudado del mes por fecha de revision', () => {
    const ahora = Date.parse('2026-12-17T12:00:00Z')
    const r = resumenMes(
      [
        pago({ estado: 'aprobado', monto: 10, revisado_at: '2026-12-05T10:00:00Z' }),
        pago({ estado: 'aprobado', monto: null, precio: 12, revisado_at: '2026-12-06T10:00:00Z' }),
        pago({ estado: 'aprobado', monto: 99, revisado_at: '2026-11-30T10:00:00Z' }),
        pago({ estado: 'rechazado', revisado_at: '2026-12-07T10:00:00Z' }),
        pago({ estado: 'pendiente' }),
      ],
      ahora
    )
    expect(r).toEqual({ total: 22, aprobados: 2, rechazados: 1 })
  })

  it('muestra el nombre del archivo y el primer nombre', () => {
    expect(nombreArchivo('u/e1/captura.jpg')).toBe('captura.jpg')
    expect(nombreArchivo('data:application/pdf;base64,AA')).toBe('comprobante.pdf')
    expect(primerNombre('  Ana Pérez ')).toBe('Ana')
  })
})
