import { describe, expect, it } from 'vitest'
import { destinoEnlace, normalizarEnlace } from '../contexts/eventos/domain/clubes'

describe('enlaces de clubes', () => {
  it('normaliza el enlace agregando https cuando falta', () => {
    expect(normalizarEnlace('instagram.com/gacelasloja')).toBe('https://instagram.com/gacelasloja')
    expect(normalizarEnlace('  ')).toBeNull()
    expect(normalizarEnlace('http://club.ec')).toBe('http://club.ec/')
  })
  it('rechaza textos que no son enlaces', () => {
    expect(() => normalizarEnlace('hola')).toThrow(/no es válido/)
  })
  it('nombra el destino del enlace', () => {
    expect(destinoEnlace('https://www.instagram.com/x')).toBe('Instagram')
    expect(destinoEnlace('https://wa.me/593')).toBe('WhatsApp')
    expect(destinoEnlace('https://club.ec/a')).toBe('club.ec')
    expect(destinoEnlace(null)).toBeNull()
  })
})
