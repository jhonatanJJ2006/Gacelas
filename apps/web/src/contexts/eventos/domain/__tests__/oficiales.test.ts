import { describe, expect, it } from 'vitest'
import type { Evento } from '../../../../mocks/data'
import { enlaceFuente, esOficial, separarOficiales } from '../oficiales'

const ev = (id: string, extra: Partial<Evento> = {}): Evento => ({
  id,
  titulo: id,
  descripcion: '',
  fecha: '',
  hora: '',
  ubicacion: '',
  participantes: 0,
  distanciaKm: 5,
  pasado: false,
  creadoPorUsuario: false,
  ...extra,
})

describe('eventos oficiales de Gacelas', () => {
  it('separa oficiales y comunidad sin cambiar el orden', () => {
    const { oficiales, comunidad } = separarOficiales([
      ev('a', { oficial: true }),
      ev('b'),
      ev('c', { oficial: true }),
    ])
    expect(oficiales.map((e) => e.id)).toEqual(['a', 'c'])
    expect(comunidad.map((e) => e.id)).toEqual(['b'])
  })

  it('un evento sin la marca no es oficial', () => {
    expect(esOficial(ev('x'))).toBe(false)
  })

  it('solo da enlaces https a la publicacion', () => {
    expect(enlaceFuente(ev('a', { fuenteUrl: 'https://www.instagram.com/p/abc/' }))).toBe(
      'https://www.instagram.com/p/abc/'
    )
    expect(enlaceFuente(ev('b', { fuenteUrl: 'javascript:alert(1)' }))).toBeNull()
    expect(enlaceFuente(ev('c', { fuenteUrl: 'http://x.com' }))).toBeNull()
    expect(enlaceFuente(ev('d'))).toBeNull()
  })
})
