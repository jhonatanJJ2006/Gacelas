import { describe, expect, it } from 'vitest'
import {
  ajustarObjetivoRitmo,
  ajustarPasos,
  faltanEntreno,
  indiceTramo,
  inicioTramoSiguiente,
  lecturaRitmo,
  resumenEntreno,
  textoDiferencia,
  textoTramoSiguiente,
  tramoEnCurso,
  tramosEntreno,
  vueltasComparadas,
} from './cronometro'

const p = (numero: number, segundos: number, manual: boolean) => ({
  numero,
  distanciaKm: 1,
  segundos,
  manual,
})
const cfg = { trabajoSeg: 90, descansoSeg: 60, rondas: 3, vibracion: true, sonido: true }

describe('cronometro', () => {
  it('compara cada vuelta con la anterior y marca la mejor', () => {
    const v = vueltasComparadas(
      [p(1, 328, true), p(1, 400, false), p(2, 322, true), p(3, 331, true)],
      true
    )
    expect(v.map((x) => x.diferencia)).toEqual([null, -6, 9])
    expect(v.map((x) => x.mejor)).toEqual([false, true, false])
    expect(vueltasComparadas([p(1, 300, true)], true)[0].mejor).toBe(false)
  })

  it('el anillo sigue la vuelta en curso frente a la anterior', () => {
    expect(tramoEnCurso(30, [])).toEqual({ tipo: 'km', numero: 1, segundos: 30, progreso: 0.5 })
    const t = tramoEnCurso(500, [p(1, 300, false), p(1, 200, true)])
    expect(t).toEqual({ tipo: 'vuelta', numero: 2, segundos: 300, progreso: 1 })
    expect(tramoEnCurso(400, [p(1, 300, false)]).progreso).toBeCloseTo(1 / 3)
  })

  it('escribe la diferencia con signo', () => {
    expect(textoDiferencia(9)).toBe('+0:09')
    expect(textoDiferencia(-66)).toBe('-1:06')
    expect(textoDiferencia(0)).toBe('0:00')
  })

  it('arma los tramos del entreno y salta al siguiente', () => {
    expect(tramosEntreno(cfg).map((t) => t.fase)).toEqual([
      'trabajo',
      'descanso',
      'trabajo',
      'descanso',
      'trabajo',
    ])
    expect(indiceTramo(cfg, 0)).toBe(0)
    expect(indiceTramo(cfg, 100)).toBe(1)
    expect(indiceTramo(cfg, 9999)).toBe(5)
    expect(inicioTramoSiguiente(cfg, 10)).toBe(90)
    expect(inicioTramoSiguiente(cfg, 100)).toBe(150)
    expect(textoTramoSiguiente(cfg, 0)).toBe('Luego: descanso 1:00 trotando')
    expect(textoTramoSiguiente(cfg, 100)).toBe('Luego: trabajo 1:30 fuerte')
    expect(textoTramoSiguiente(cfg, 320)).toBe('Último tramo: a darlo todo')
    expect(faltanEntreno(cfg, 50)).toBe(340)
    expect(resumenEntreno(cfg)).toBe('3 × 1:30 fuerte + 1:00 suave')
    expect(resumenEntreno({ ...cfg, descansoSeg: 0 })).toBe('3 × 1:30 fuerte sin descanso')
  })

  it('lee el ritmo frente al objetivo', () => {
    expect(lecturaRitmo(null, 330).estado).toBe('sin-dato')
    expect(lecturaRitmo(338, 330)).toMatchObject({
      estado: 'dentro',
      texto: 'Vas 8 s más lento: dentro del margen',
    })
    expect(lecturaRitmo(350, 330).texto).toBe('Vas 20 s más lento: sube un poco')
    expect(lecturaRitmo(300, 330)).toMatchObject({ estado: 'rapido', aguja: 1 })
    expect(ajustarObjetivoRitmo(152, -5)).toBe(150)
    expect(ajustarPasos(219, 2)).toBe(220)
  })
})
