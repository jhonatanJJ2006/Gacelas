import {
  distanciaPuntos,
  formatearHms,
  type LecturaGps,
  type PosicionVivo,
  type PuntoGps,
} from '../../../shared/lib/geo'
import { FiltroGps } from '../../../shared/lib/filtroGps'
import type { CarreraGuardada, Parcial } from '../../../shared/kernel/tipos'

export type FaseCarrera = 'inactiva' | 'corriendo' | 'pausada' | 'terminada'

export interface EstadoCarrera {
  fase: FaseCarrera
  inicioMs: number
  segundos: number
  distanciaKm: number
  desnivelM: number
  puntos: PuntoGps[]
  parciales: Parcial[]
  ultimaPrecisionM: number | null
  ritmoActualSegKm: number | null
  /** Posicion filtrada para el punto y la camara del mapa; se mueve aunque el punto no cuente. */
  posicion: PosicionVivo | null
}

export const ESTADO_INICIAL: EstadoCarrera = {
  fase: 'inactiva',
  inicioMs: 0,
  segundos: 0,
  distanciaKm: 0,
  desnivelM: 0,
  puntos: [],
  parciales: [],
  ultimaPrecisionM: null,
  ritmoActualSegKm: null,
  posicion: null,
}

export const estaActiva = (e: EstadoCarrera) => e.fase === 'corriendo' || e.fase === 'pausada'
export const ritmoPromedio = (e: { segundos: number; distanciaKm: number }) =>
  e.distanciaKm > 0.01 ? Math.floor(e.segundos / e.distanciaKm) : null
export const tiempoTexto = (e: EstadoCarrera) => formatearHms(e.segundos)

/** Puntos con peor precision se descartan. */
export const PRECISION_MAX_M = 35
/** Saltos menores se consideran ruido del GPS. */
export const MOVIMIENTO_MIN_M = 2
/**
 * Con senal regular el ruido crece: el salto minimo es esta fraccion de la precision. Asi, quieto
 * con GPS de +-15 m, el temblor del punto no suma metros.
 */
export const FACTOR_RUIDO = 0.4
/** El primer punto de la carrera debe ser bueno: si no, se dibuja una cola falsa al inicio. */
export const PRECISION_INICIO_M = 20
/** Si en este tiempo no llega un primer punto tan bueno, se acepta uno dentro de PRECISION_MAX_M. */
export const ESPERA_INICIO_MS = 15_000
/** Lecturas peores no mueven ni el punto del mapa. */
export const PRECISION_VISTA_M = 60
/** Velocidad maxima creible para una persona corriendo (m/s). */
export const VELOCIDAD_MAX_MS = 12
const VENTANA_RITMO_MS = 30_000

/**
 * Estado de una carrera a partir de puntos GPS reales. No depende del navegador:
 * recibe el reloj por parametro para poder probarlo.
 */
export class RunTracker {
  private estadoActual: EstadoCarrera = ESTADO_INICIAL
  private acumuladoMs = 0
  private desdeMs: number | null = null
  private ultimoValido: PuntoGps | null = null
  private segundosUltimoParcial = 0
  private filtro = new FiltroGps()
  private oyentes = new Set<(e: EstadoCarrera) => void>()

  private reloj: () => number
  private ahora: () => number

  constructor(
    reloj: () => number = () => performance.now(),
    ahora: () => number = () => Date.now()
  ) {
    this.reloj = reloj
    this.ahora = ahora
  }

  get estado() {
    return this.estadoActual
  }

  suscribir(f: (e: EstadoCarrera) => void): () => void {
    this.oyentes.add(f)
    return () => this.oyentes.delete(f)
  }

  private set(cambios: Partial<EstadoCarrera>) {
    this.estadoActual = { ...this.estadoActual, ...cambios }
    this.oyentes.forEach((f) => f(this.estadoActual))
  }

  private ms() {
    return this.acumuladoMs + (this.desdeMs != null ? this.reloj() - this.desdeMs : 0)
  }

  iniciar() {
    this.acumuladoMs = 0
    this.ultimoValido = null
    this.segundosUltimoParcial = 0
    this.filtro.reiniciar()
    this.desdeMs = this.reloj()
    this.set({ ...ESTADO_INICIAL, fase: 'corriendo', inicioMs: this.ahora() })
  }

  pausar() {
    if (this.estadoActual.fase !== 'corriendo') return
    this.actualizarTiempo()
    this.acumuladoMs = this.ms()
    this.desdeMs = null
    this.set({ fase: 'pausada' })
  }

  reanudar() {
    if (this.estadoActual.fase !== 'pausada') return
    this.desdeMs = this.reloj()
    // Al reanudar no se suma la distancia recorrida durante la pausa.
    this.ultimoValido = null
    this.set({ fase: 'corriendo' })
  }

  alternarPausa() {
    if (this.estadoActual.fase === 'pausada') this.reanudar()
    else this.pausar()
  }

  /** Recalcula los segundos transcurridos; se llama cada segundo desde la UI. */
  actualizarTiempo() {
    if (!estaActiva(this.estadoActual)) return
    const seg = Math.floor(this.ms() / 1000)
    if (seg !== this.estadoActual.segundos) this.set({ segundos: seg })
  }

  /** Posicion filtrada para el mapa con la lectura nueva (o la anterior si la lectura es mala). */
  private posicionCon(l: LecturaGps): PosicionVivo | null {
    if (l.precisionM > PRECISION_VISTA_M) return this.estadoActual.posicion
    const f = this.filtro.procesar(l)
    return {
      lat: f.lat,
      lng: f.lng,
      tiempoMs: l.tiempoMs,
      precisionM: l.precisionM,
      velocidadMs: l.velocidadMs ?? null,
      rumboGps: l.rumboGps ?? null,
    }
  }

  registrarPunto(l: LecturaGps) {
    if (!estaActiva(this.estadoActual)) return
    const posicion = this.posicionCon(l)
    // En pausa el punto del mapa sigue al corredor, pero no se suma nada.
    if (this.estadoActual.fase !== 'corriendo') {
      if (posicion !== this.estadoActual.posicion) this.set({ posicion })
      return
    }
    // Solo los campos del punto se guardan en la carrera.
    const p: PuntoGps = {
      lat: l.lat,
      lng: l.lng,
      tiempoMs: l.tiempoMs,
      precisionM: l.precisionM,
      altitudM: l.altitudM,
    }
    this.actualizarTiempo()
    if (p.precisionM > PRECISION_MAX_M) {
      this.set({ ultimaPrecisionM: p.precisionM, posicion })
      return
    }
    const previo = this.ultimoValido
    if (!previo) {
      if (p.precisionM > PRECISION_INICIO_M && this.ms() < ESPERA_INICIO_MS) {
        this.set({ ultimaPrecisionM: p.precisionM, posicion })
        return
      }
      this.ultimoValido = p
      this.set({
        puntos: [...this.estadoActual.puntos, p],
        ultimaPrecisionM: p.precisionM,
        posicion,
      })
      return
    }
    const d = distanciaPuntos(previo, p)
    const dt = Math.max(1, p.tiempoMs - previo.tiempoMs) / 1000
    const minimo = Math.max(MOVIMIENTO_MIN_M, p.precisionM * FACTOR_RUIDO)
    if (d < minimo || d / dt > VELOCIDAD_MAX_MS) {
      this.set({ ultimaPrecisionM: p.precisionM, posicion })
      return
    }
    this.ultimoValido = p
    const subida =
      previo.altitudM != null && p.altitudM != null ? Math.max(0, p.altitudM - previo.altitudM) : 0
    const actual = this.estadoActual
    const distanciaKm = actual.distanciaKm + d / 1000
    const puntos = [...actual.puntos, p]
    let parciales = actual.parciales
    const automaticos = parciales.filter((x) => !x.manual).length
    if (Math.floor(distanciaKm) > automaticos) {
      parciales = [
        ...parciales,
        {
          numero: automaticos + 1,
          distanciaKm: 1,
          segundos: actual.segundos - this.segundosUltimoParcial,
          manual: false,
        },
      ]
      this.segundosUltimoParcial = actual.segundos
    }
    this.set({
      distanciaKm,
      desnivelM: actual.desnivelM + subida,
      puntos,
      parciales,
      ultimaPrecisionM: p.precisionM,
      ritmoActualSegKm: ritmoVentana(puntos),
      posicion,
    })
  }

  /** Vuelta manual: registra el tramo desde la ultima vuelta manual. */
  vuelta() {
    const e = this.estadoActual
    if (!estaActiva(e)) return
    const manuales = e.parciales.filter((x) => x.manual)
    const distPrev = manuales.reduce((s, x) => s + x.distanciaKm, 0)
    const segPrev = manuales.reduce((s, x) => s + x.segundos, 0)
    this.set({
      parciales: [
        ...e.parciales,
        {
          numero: manuales.length + 1,
          distanciaKm: e.distanciaKm - distPrev,
          segundos: e.segundos - segPrev,
          manual: true,
        },
      ],
    })
  }

  finalizar(): EstadoCarrera {
    this.actualizarTiempo()
    this.acumuladoMs = this.ms()
    this.desdeMs = null
    this.set({ fase: 'terminada' })
    return this.estadoActual
  }

  reiniciar() {
    this.acumuladoMs = 0
    this.desdeMs = null
    this.ultimoValido = null
    this.segundosUltimoParcial = 0
    this.filtro.reiniciar()
    this.set(ESTADO_INICIAL)
  }

  aCarreraGuardada(
    titulo: string,
    nota: string,
    publica: boolean,
    id: string = crearId()
  ): CarreraGuardada {
    const e = this.estadoActual
    return {
      id,
      titulo: titulo.trim() || tituloPorHora(e.inicioMs || this.ahora()),
      nota: nota.trim(),
      publica,
      inicioMs: e.inicioMs || this.ahora(),
      segundos: e.segundos,
      distanciaKm: e.distanciaKm,
      desnivelM: Math.round(e.desnivelM),
      parciales: e.parciales,
      puntos: e.puntos,
    }
  }
}

function ritmoVentana(puntos: PuntoGps[]): number | null {
  const fin = puntos[puntos.length - 1]
  if (!fin) return null
  const ventana = puntos.filter((p) => fin.tiempoMs - p.tiempoMs <= VENTANA_RITMO_MS)
  if (ventana.length < 2) return null
  let metros = 0
  for (let i = 1; i < ventana.length; i++) metros += distanciaPuntos(ventana[i - 1], ventana[i])
  const seg = (fin.tiempoMs - ventana[0].tiempoMs) / 1000
  if (metros < 5 || seg <= 0) return null
  return Math.floor(seg / (metros / 1000))
}

export function crearId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function tituloPorHora(ms: number): string {
  const h = new Date(ms).getHours()
  if (h < 12) return 'Carrera matutina'
  if (h < 19) return 'Carrera de la tarde'
  return 'Carrera nocturna'
}
