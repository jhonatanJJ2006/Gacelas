import type { Notificacion } from '../../../mocks/data'

/** Reglas de la bandeja de avisos, iguales en Android (BandejaAvisos). */

export type FiltroBandeja = 'Todas' | 'Sin leer' | 'Social' | 'Eventos' | 'En vivo'
export const FILTROS_BANDEJA: FiltroBandeja[] = [
  'Todas',
  'Sin leer',
  'Social',
  'Eventos',
  'En vivo',
]

export type GrupoDia = 'Hoy' | 'Ayer' | 'Esta semana' | 'Antes' | 'Recientes'

const DIA_MS = 86_400_000

export function categoria(tipo: Notificacion['tipo']): 'social' | 'eventos' | 'envivo' | 'otros' {
  if (tipo === 'like' || tipo === 'comment' || tipo === 'follow') return 'social'
  if (tipo === 'event' || tipo === 'club' || tipo === 'pago') return 'eventos'
  if (tipo === 'live') return 'envivo'
  return 'otros'
}

export function filtrarBandeja(lista: Notificacion[], filtro: FiltroBandeja): Notificacion[] {
  switch (filtro) {
    case 'Sin leer':
      return lista.filter((n) => !n.leida)
    case 'Social':
      return lista.filter((n) => categoria(n.tipo) === 'social')
    case 'Eventos':
      return lista.filter((n) => categoria(n.tipo) === 'eventos')
    case 'En vivo':
      return lista.filter((n) => n.tipo === 'live')
    default:
      return lista
  }
}

/** Grupo por dia; [inicioHoyMs] es la medianoche local de hoy. */
export function grupoDia(creadoMs: number | undefined, inicioHoyMs: number): GrupoDia {
  if (creadoMs == null) return 'Recientes'
  if (creadoMs >= inicioHoyMs) return 'Hoy'
  if (creadoMs >= inicioHoyMs - DIA_MS) return 'Ayer'
  if (creadoMs >= inicioHoyMs - 6 * DIA_MS) return 'Esta semana'
  return 'Antes'
}

export interface AvisoVista {
  ids: string[]
  principal: Notificacion
  nombres: string[]
  leida: boolean
}

export interface SeccionAvisos {
  grupo: GrupoDia
  avisos: AvisoVista[]
}

/** Por dia, juntando los aplausos de varias personas a la misma carrera en un solo aviso. */
export function agruparAvisos(lista: Notificacion[], inicioHoyMs: number): SeccionAvisos[] {
  const secciones: SeccionAvisos[] = []
  for (const n of lista) {
    const grupo = grupoDia(n.creadoMs, inicioHoyMs)
    let s = secciones.find((x) => x.grupo === grupo)
    if (!s) {
      s = { grupo, avisos: [] }
      secciones.push(s)
    }
    const clave = n.enlace ?? n.mensaje
    const previo =
      n.tipo === 'like'
        ? s.avisos.find(
            (a) =>
              a.principal.tipo === 'like' && (a.principal.enlace ?? a.principal.mensaje) === clave
          )
        : undefined
    if (previo) {
      previo.ids.push(n.id)
      if (!previo.nombres.includes(n.usuario)) previo.nombres.push(n.usuario)
      previo.leida = previo.leida && n.leida
    } else {
      s.avisos.push({ ids: [n.id], principal: n, nombres: [n.usuario], leida: n.leida })
    }
  }
  return secciones
}

const primerNombre = (n: string) => n.trim().split(/\s+/)[0] || n

/** "Ana", "Ana y Luis", "Ana, Luis y Eva" o "Diego, Ana y 4 más". */
export function textoNombres(nombres: string[]): string {
  if (nombres.length <= 1) return nombres[0] ?? ''
  const cortos = nombres.map(primerNombre)
  if (cortos.length === 2) return `${cortos[0]} y ${cortos[1]}`
  if (cortos.length === 3) return `${cortos[0]}, ${cortos[1]} y ${cortos[2]}`
  return `${cortos[0]}, ${cortos[1]} y ${cortos.length - 2} más`
}

/** El mensaje en plural cuando el aviso junta a varias personas. */
export function mensajeAviso(mensaje: string, personas: number): string {
  if (personas <= 1) return mensaje
  return mensaje
    .replace(/^le dio like a/, 'dieron like a')
    .replace(/^aplaudió/, 'aplaudieron')
    .replace(/^le gustó/, 'les gustó')
}

/** Avisos que se leen como una frase con el nombre delante (social y en vivo). */
export const esFrase = (tipo: Notificacion['tipo']) =>
  tipo === 'like' || tipo === 'comment' || tipo === 'follow' || tipo === 'live'

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  return (partes[0][0] + (partes[1]?.[0] ?? '')).toUpperCase()
}

/** Accion a un toque: Ver para lo que tiene pantalla propia, Seguir para un seguidor nuevo. */
export function accionAviso(tipo: Notificacion['tipo']): 'ver' | 'seguir' | null {
  if (tipo === 'follow') return 'seguir'
  if (tipo === 'live' || tipo === 'event' || tipo === 'club' || tipo === 'pago') return 'ver'
  return null
}

export function textoVacio(filtro: FiltroBandeja): { titulo: string; texto: string } {
  switch (filtro) {
    case 'Sin leer':
      return {
        titulo: 'Estás al día',
        texto:
          'No tienes avisos sin leer. Te avisamos cuando alguien te aplauda, te siga o salga a correr en vivo.',
      }
    case 'Social':
      return {
        titulo: 'Nada nuevo por aquí',
        texto: 'Aquí verás aplausos, comentarios y seguidores.',
      }
    case 'Eventos':
      return { titulo: 'Sin avisos de eventos', texto: 'Aquí verás tus eventos, clubes y pagos.' }
    case 'En vivo':
      return {
        titulo: 'Nadie corriendo ahora',
        texto: 'Te avisamos cuando alguien que sigues salga a correr en vivo.',
      }
    default:
      return {
        titulo: 'Sin avisos todavía',
        texto: 'Te avisamos cuando alguien te aplauda, te siga o salga a correr en vivo.',
      }
  }
}

const DIAS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']

/** Hoja de calendario del proximo evento: "SÁB" y "27" en hora local. */
export function hojaCalendario(inicioMs: number): { dia: string; numero: number } {
  const f = new Date(inicioMs)
  return { dia: DIAS[f.getDay()], numero: f.getDate() }
}

/** "Hoy", "Mañana" o null: el evento lleva recordatorio cuando falta poco. */
export function recordatorioEvento(inicioMs: number, inicioHoyMs: number): string | null {
  if (inicioMs < inicioHoyMs) return null
  if (inicioMs < inicioHoyMs + DIA_MS) return 'Es hoy'
  if (inicioMs < inicioHoyMs + 2 * DIA_MS) return 'Es mañana'
  return null
}

/** Proximo evento al que vas (inscrito o creado por ti), si lo hay. */
export function proximoEvento<
  T extends { id: string; inicioMs?: number; creadoPorUsuario: boolean },
>(eventos: T[], inscritos: string[], ahora: number): T | null {
  return (
    eventos
      .filter(
        (e) =>
          (inscritos.includes(e.id) || e.creadoPorUsuario) &&
          e.inicioMs != null &&
          e.inicioMs > ahora - 3 * 3_600_000
      )
      .sort((a, b) => (a.inicioMs ?? 0) - (b.inicioMs ?? 0))[0] ?? null
  )
}

export const inicioDelDia = (ms: number) => {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
