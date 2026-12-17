import { describe, expect, it } from 'vitest'
import {
  datosPagoDesdeFila,
  filasDatosPago,
  montoCoincide,
  pasoInicial,
  textoDatosPago,
  type PagoEvento,
} from '../pagos'

const pago = (estado: PagoEvento['estado']): PagoEvento => ({
  id: 'p1',
  eventoId: 'e1',
  estado,
  motivo: null,
  creadoMs: 1,
})

describe('inscripcion pagada', () => {
  it('abre en la revision si ya hay un comprobante pendiente o rechazado', () => {
    expect(pasoInicial()).toBe('transferir')
    expect(pasoInicial(pago('aprobado'))).toBe('transferir')
    expect(pasoInicial(pago('pendiente'))).toBe('revision')
    expect(pasoInicial(pago('rechazado'))).toBe('revision')
  })

  it('lee la cuenta de la fila y la deja en null si esta vacia', () => {
    expect(datosPagoDesdeFila({ pago_banco: '  ', pago_titular: null })).toBeNull()
    expect(
      datosPagoDesdeFila({
        pago_banco: ' Banco de Loja ',
        pago_tipo_cuenta: 'otra',
        pago_numero_cuenta: '2900123456',
      })
    ).toEqual({
      banco: 'Banco de Loja',
      tipoCuenta: null,
      numeroCuenta: '2900123456',
      titular: null,
      identificacion: null,
    })
  })

  it('arma las filas y el texto para copiar sin los datos vacios', () => {
    const d = {
      banco: 'Banco de Loja',
      tipoCuenta: 'ahorros' as const,
      numeroCuenta: '2900123456',
      titular: 'Runcity',
      identificacion: null,
    }
    expect(filasDatosPago(d)).toEqual([
      ['Banco', 'Banco de Loja'],
      ['Tipo', 'Cuenta de ahorros'],
      ['Número', '2900123456'],
      ['A nombre de', 'Runcity'],
    ])
    expect(filasDatosPago(null)).toEqual([])
    expect(textoDatosPago(d, '$12')).toBe(
      'Banco: Banco de Loja\nTipo: Cuenta de ahorros\nNúmero: 2900123456\nA nombre de: Runcity\nValor: $12'
    )
  })

  it('compara el monto pagado con el valor del evento', () => {
    expect(montoCoincide(12, 12)).toBe(true)
    expect(montoCoincide(12.004, 12)).toBe(true)
    expect(montoCoincide(10, 12)).toBe(false)
    expect(montoCoincide(null, 12)).toBe(false)
    expect(montoCoincide(Number.NaN, 12)).toBe(false)
  })
})
