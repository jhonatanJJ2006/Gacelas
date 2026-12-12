/** Tarjeta QR del corredor: enlaces /seguir/:codigo y lectura de codigos escaneados. */

export interface PerfilQR {
  id: string
  username: string
  nombre: string
  foto: string | null
  frase: string
  ubicacion: string
}

/** Datos que se dibujan en la tarjeta (gafete) del corredor. */
export interface DatosTarjeta {
  nombre: string
  username: string
  frase: string
  url: string
}

const PATRON_CODIGO = /^[A-Za-z0-9_-]{4,32}$/

/** Enlace publico para seguir a un corredor con su codigo. */
export function urlSeguir(origen: string, codigo: string): string {
  return `${origen.replace(/\/+$/, '')}/seguir/${encodeURIComponent(codigo)}`
}

/** Saca el codigo de un texto escaneado: un enlace /seguir/:codigo o el codigo solo. */
export function codigoDesdeTexto(texto: string): string | null {
  const t = texto.trim()
  const m = /\/seguir\/([A-Za-z0-9_-]{4,32})(?:[/?#]|$)/.exec(t)
  if (m) return m[1]
  return PATRON_CODIGO.test(t) ? t : null
}

/** Codigo estable para usar sin conexion al proyecto (modo local y pruebas). */
export function codigoLocal(semilla: string): string {
  let h = 2166136261
  for (const ch of semilla) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0
  let h2 = h ^ 0x9e3779b9
  h2 = Math.imul(h2 ^ (h2 >>> 15), 2246822507) >>> 0
  return (h.toString(36) + h2.toString(36)).padEnd(10, '0').slice(0, 10)
}

/** Parte un texto en lineas de hasta `max` caracteres sin cortar palabras (maximo `lineas`). */
export function partirTexto(texto: string, max: number, lineas = 3): string[] {
  const salida: string[] = []
  let actual = ''
  for (const palabra of texto.trim().split(/\s+/).filter(Boolean)) {
    const prueba = actual ? `${actual} ${palabra}` : palabra
    if (prueba.length > max && actual) {
      salida.push(actual)
      actual = palabra
    } else actual = prueba
  }
  if (actual) salida.push(actual)
  if (salida.length > lineas) {
    const recorte = salida.slice(0, lineas)
    recorte[lineas - 1] = recorte[lineas - 1].replace(/.{0,1}$/, '') + '...'
    return recorte
  }
  return salida
}
