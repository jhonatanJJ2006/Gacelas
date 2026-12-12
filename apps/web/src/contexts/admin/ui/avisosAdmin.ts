import type { Tono } from './kit'
import type { ParamsAdmin } from './enlaces'

/*
 * Avisos del panel: lo que pide atencion del equipo (SOS activos, reportes nuevos,
 * comprobantes por revisar y corredores nuevos). Se calculan con los datos que el panel ya
 * lee; el estado leido vive en este navegador.
 */

export type TipoAviso = 'sos' | 'caso' | 'comprobante' | 'usuario'

export interface AvisoAdmin {
  id: string
  tipo: TipoAviso
  titulo: string
  texto: string
  cuando: string
  tono: Tono
  icono: string
  destino: string
  params?: ParamsAdmin
}

export interface DatosAvisos {
  sos?: { id: string; nombre: string; activa: boolean; started_at: string }[]
  casos?: { id: string; reason: string; resumen: string; status: string; created_at: string }[]
  comprobantes?: { id: string; nombre: string; evento: string; created_at: string }[]
  usuarios?: { id: string; username: string; full_name: string | null; created_at: string }[]
}

const SEMANA = 7 * 24 * 3600 * 1000
const MAX_USUARIOS = 8

/** Lista ordenada (mas reciente primero) de avisos a partir de los datos del panel. */
export function construirAvisos(d: DatosAvisos, ahora = Date.now()): AvisoAdmin[] {
  const lista: AvisoAdmin[] = []
  for (const a of d.sos ?? []) {
    if (!a.activa) continue
    lista.push({
      id: `sos-${a.id}`,
      tipo: 'sos',
      titulo: 'SOS activo',
      texto: `${a.nombre} pidió ayuda`,
      cuando: a.started_at,
      tono: 'bad',
      icono: 'emergency',
      destino: 'en-vivo',
    })
  }
  for (const c of d.casos ?? []) {
    if (c.status !== 'pendiente') continue
    lista.push({
      id: `caso-${c.id}`,
      tipo: 'caso',
      titulo: 'Reporte por revisar',
      texto: [c.reason, c.resumen].filter(Boolean).join(' · '),
      cuando: c.created_at,
      tono: 'warn',
      icono: 'flag',
      destino: 'moderacion',
      params: { caso: c.id },
    })
  }
  for (const p of d.comprobantes ?? []) {
    lista.push({
      id: `comprobante-${p.id}`,
      tipo: 'comprobante',
      titulo: 'Comprobante de pago',
      texto: `${p.nombre} · ${p.evento}`,
      cuando: p.created_at,
      tono: 'info',
      icono: 'receipt_long',
      destino: 'eventos',
      params: { vista: 'pagos', comprobante: p.id },
    })
  }
  const nuevos = (d.usuarios ?? [])
    .filter((u) => ahora - Date.parse(u.created_at) < SEMANA)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, MAX_USUARIOS)
  for (const u of nuevos) {
    lista.push({
      id: `usuario-${u.id}`,
      tipo: 'usuario',
      titulo: 'Nuevo corredor',
      texto: `${u.full_name || u.username} se unió a Runcity`,
      cuando: u.created_at,
      tono: 'ok',
      icono: 'person_add',
      destino: 'usuarios',
      params: { usuario: u.id },
    })
  }
  return lista.sort((a, b) => (Date.parse(b.cuando) || 0) - (Date.parse(a.cuando) || 0))
}

const CLAVE = 'runcity.admin.avisos.leidos'
const MAX_LEIDOS = 400

export function leerLeidos(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? '[]') as unknown
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}

export function guardarLeidos(ids: Set<string>): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify([...ids].slice(-MAX_LEIDOS)))
  } catch {
    /* almacenamiento lleno o bloqueado: el estado solo dura la sesion */
  }
}
