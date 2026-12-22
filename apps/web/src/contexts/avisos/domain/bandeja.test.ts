import { describe, expect, it } from 'vitest'
import type { Notificacion } from '../../../mocks/data'
import {
  accionAviso,
  agruparAvisos,
  filtrarBandeja,
  grupoDia,
  iniciales,
  mensajeAviso,
  proximoEvento,
  recordatorioEvento,
  textoNombres,
} from './bandeja'

const HOY = Date.parse('2026-12-22T05:00:00Z')
const H = 3_600_000
const n = (
  id: string,
  tipo: Notificacion['tipo'],
  usuario: string,
  extra: Partial<Notificacion> = {}
) =>
  ({
    id,
    tipo,
    usuario,
    mensaje: 'aplaudió tu carrera de 6,4 km',
    tiempo: '',
    leida: false,
    ...extra,
  }) as Notificacion

describe('bandeja de avisos', () => {
  it('agrupa por dia', () => {
    expect(grupoDia(HOY + 2 * H, HOY)).toBe('Hoy')
    expect(grupoDia(HOY - 2 * H, HOY)).toBe('Ayer')
    expect(grupoDia(HOY - 4 * 24 * H, HOY)).toBe('Esta semana')
    expect(grupoDia(HOY - 9 * 24 * H, HOY)).toBe('Antes')
    expect(grupoDia(undefined, HOY)).toBe('Recientes')
  })

  it('junta los aplausos a la misma carrera y deja el resto aparte', () => {
    const lista = [
      n('1', 'like', 'Diego Vera', { creadoMs: HOY + H, enlace: '/c/1' }),
      n('2', 'follow', 'Pablo Mora', { creadoMs: HOY + H, mensaje: 'empezó a seguirte' }),
      n('3', 'like', 'Ana Torres', { creadoMs: HOY + H, enlace: '/c/1', leida: true }),
      n('4', 'like', 'Luis Ruiz', { creadoMs: HOY - H, enlace: '/c/1' }),
    ]
    const s = agruparAvisos(lista, HOY)
    expect(s.map((x) => x.grupo)).toEqual(['Hoy', 'Ayer'])
    expect(s[0].avisos).toHaveLength(2)
    expect(s[0].avisos[0]).toMatchObject({
      ids: ['1', '3'],
      nombres: ['Diego Vera', 'Ana Torres'],
      leida: false,
    })
    expect(textoNombres(['Diego Vera', 'Ana Torres', 'a', 'b', 'c', 'd'])).toBe(
      'Diego, Ana y 4 más'
    )
    expect(textoNombres(['Diego Vera', 'Ana Torres'])).toBe('Diego y Ana')
    expect(textoNombres(['Diego Vera'])).toBe('Diego Vera')
    expect(mensajeAviso('aplaudió tu carrera de 6,4 km', 2)).toBe(
      'aplaudieron tu carrera de 6,4 km'
    )
    expect(mensajeAviso('aplaudió tu carrera', 1)).toBe('aplaudió tu carrera')
  })

  it('filtra por tipo y elige la accion', () => {
    const lista = [
      n('1', 'like', 'A'),
      n('2', 'event', 'B', { leida: true }),
      n('3', 'live', 'C'),
      n('4', 'pago', 'D'),
    ]
    expect(filtrarBandeja(lista, 'Social').map((x) => x.id)).toEqual(['1'])
    expect(filtrarBandeja(lista, 'Eventos').map((x) => x.id)).toEqual(['2', '4'])
    expect(filtrarBandeja(lista, 'En vivo').map((x) => x.id)).toEqual(['3'])
    expect(filtrarBandeja(lista, 'Sin leer').map((x) => x.id)).toEqual(['1', '3', '4'])
    expect(accionAviso('follow')).toBe('seguir')
    expect(accionAviso('live')).toBe('ver')
    expect(accionAviso('comment')).toBeNull()
    expect(iniciales('Pablo Mora')).toBe('PM')
    expect(iniciales('')).toBe('?')
  })

  it('elige el proximo evento al que vas y su recordatorio', () => {
    const ev = [
      { id: 'a', inicioMs: HOY + 50 * H, creadoPorUsuario: false },
      { id: 'b', inicioMs: HOY + 30 * H, creadoPorUsuario: false },
      { id: 'c', inicioMs: HOY + 10 * H, creadoPorUsuario: false },
    ]
    expect(proximoEvento(ev, ['a', 'b'], HOY)?.id).toBe('b')
    expect(proximoEvento(ev, [], HOY)).toBeNull()
    expect(recordatorioEvento(HOY + 30 * H, HOY)).toBe('Es mañana')
    expect(recordatorioEvento(HOY + 3 * H, HOY)).toBe('Es hoy')
    expect(recordatorioEvento(HOY + 60 * H, HOY)).toBeNull()
  })
})
