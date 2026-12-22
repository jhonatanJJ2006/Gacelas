/** Reglas de la pantalla de detalle de un grupo o comunidad (igual que Android). */

const DIAS_SEMANA = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']

export interface ProximaSalida {
  ms: number
  /** "MIÉ" */
  dia: string
  /** Día del mes. */
  numero: number
}

/**
 * Próxima salida de un grupo según sus días (1 = lunes … 7 = domingo) y su hora "HH:MM".
 * Sin hora cuenta el día de hoy si toca salir hoy. null si el grupo no tiene días.
 */
export function proximaSalida(
  dias: number[],
  hora: string | null,
  ahoraMs: number
): ProximaSalida | null {
  const validos = dias.filter((d) => d >= 1 && d <= 7)
  if (validos.length === 0) return null
  const [h, m] = (hora ?? '00:00').split(':').map(Number)
  const base = new Date(ahoraMs)
  for (let i = 0; i <= 7; i++) {
    const f = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i, h || 0, m || 0)
    const iso = f.getDay() === 0 ? 7 : f.getDay()
    if (!validos.includes(iso)) continue
    if (hora && f.getTime() <= ahoraMs) continue
    return { ms: f.getTime(), dia: DIAS_SEMANA[f.getDay()], numero: f.getDate() }
  }
  return null
}

/** "Diego Vera" -> "DV"; "ana" -> "A". */
export function iniciales(nombre: string) {
  return (
    nombre
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] ?? '')
      .join('')
      .toUpperCase() || '?'
  )
}

/** "Ana, Luis y 46 más corren aquí" con los primeros nombres de pila. */
export function textoCorrenAqui(nombres: string[], total: number) {
  const pila = nombres.map((n) => n.trim().split(/\s+/)[0]).filter(Boolean)
  if (total <= 0 || pila.length === 0) return ''
  if (total === 1) return `${pila[0]} corre aquí`
  if (total === 2 && pila.length >= 2) return `${pila[0]} y ${pila[1]} corren aquí`
  const nombrados = pila.slice(0, 2)
  return `${nombrados.join(', ')} y ${total - nombrados.length} más corren aquí`
}

/** Suma de los km de la semana del ranking del club. */
export const kmSemanaClub = (filas: { km: number }[]) =>
  Math.round(filas.reduce((s, f) => s + f.km, 0) * 10) / 10

/** Etiqueta del rol propio bajo el nombre del club. */
export function textoMiRol(rol: 'owner' | 'admin' | 'member', tipo: 'grupo' | 'comunidad') {
  if (rol === 'owner') return 'Eres fundador'
  if (rol === 'admin') return 'Eres admin'
  return tipo === 'comunidad' ? 'Eres parte' : 'Eres miembro'
}

/** "hace 2 h", "ayer", "12 dic" */
export function haceCuanto(ms: number, ahoraMs: number) {
  const min = Math.max(0, Math.round((ahoraMs - ms) / 60000))
  if (min < 1) return 'ahora'
  if (min < 60) return `hace ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `hace ${h} h`
  if (h < 48) return 'ayer'
  return new Date(ms).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })
}
