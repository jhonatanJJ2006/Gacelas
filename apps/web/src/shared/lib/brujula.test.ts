import { describe, expect, it } from 'vitest'
import {
  desviado,
  giroHacia,
  pideCalibrar,
  precisionPorError,
  puntoCardinal,
  textoAltitud,
  textoGiro,
  textoPosicion,
} from './brujula'

describe('brujula', () => {
  it('nombra el punto cardinal', () => {
    expect(puntoCardinal(248)).toBe('O')
    expect(puntoCardinal(359)).toBe('N')
    expect(puntoCardinal(-45)).toBe('NO')
  })

  it('dice cuanto girar para volver al rumbo fijado', () => {
    expect(giroHacia(270, 248)).toBe(-22)
    expect(textoGiro(giroHacia(270, 248))).toBe('Gira 22° a la izquierda')
    expect(textoGiro(giroHacia(350, 10))).toBe('Gira 20° a la derecha')
    expect(textoGiro(3)).toBe('Vas en el rumbo')
    expect(desviado(-22)).toBe(true)
    expect(desviado(20)).toBe(false)
  })

  it('lee la precision del sensor y solo pide calibrar si es baja', () => {
    expect(precisionPorError(10)).toBe('alta')
    expect(precisionPorError(25)).toBe('media')
    expect(precisionPorError(50)).toBe('baja')
    expect(precisionPorError(-1)).toBeNull()
    expect(precisionPorError(undefined)).toBeNull()
    expect(pideCalibrar('baja')).toBe(true)
    expect(pideCalibrar(null)).toBe(false)
  })

  it('escribe altitud y posicion', () => {
    expect(textoAltitud(2071.4)).toBe('2.071 m')
    expect(textoAltitud(null)).toBe('--')
    expect(textoPosicion(-3.9961, -79.2044)).toBe('-4,00 -79,20')
  })
})
