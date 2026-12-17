/** Distancia corta para indicaciones: "250 m" o "1,2 km". */
export function metrosTexto(m: number): string {
  if (m < 1000) return `${Math.max(0, Math.round(m / 10) * 10)} m`
  return `${(m / 1000).toLocaleString('es-EC', { maximumFractionDigits: 1 })} km`
}
