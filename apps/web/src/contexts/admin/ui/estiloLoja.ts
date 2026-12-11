import type { StyleSpecification } from 'maplibre-gl'
import { estiloPulso } from './pulso/estiloPulso'

/*
 * Estilo del mapa del panel: el mismo del login (Pulso, OpenFreeMap sin clave). En el tema claro
 * se cambian los colores de fondo, agua, vias y edificios por equivalentes claros; las capas y
 * la fuente de teselas son las mismas.
 */
const CLARO: Record<string, string> = {
  '#080F20': '#EEF0F7',
  '#0B1428': '#E6E9F2',
  '#0B2422': '#DCEFE6',
  '#0C2826': '#D6EDE2',
  '#0A1E22': '#E1EFE8',
  '#0F3A35': '#CDEBDD',
  '#1E7A62': '#8CCBAF',
  '#0B2F58': '#B9D7F5',
  '#2F8CFF': '#7DB6FF',
  '#2F7FD8': '#5B9BE6',
  '#222C4B': '#FFFFFF',
  '#34416E': '#DCDFEE',
  '#4A5A99': '#CBC3F0',
  '#5568C8': '#D3D6EA',
  '#3B4DA0': '#DADCEE',
  '#2B3A7A': '#E0E2F0',
  '#8A93E6': '#C9CCE6',
  '#8E9BD0': '#5A6385',
  '#071A33': '#FFFFFF',
  '#6FB1FF': '#2F6FC0',
  '#6C78A8': '#6B7394',
}

export function estiloLoja(claro: boolean): StyleSpecification {
  const texto = JSON.stringify(estiloPulso)
  const final = claro
    ? texto.replace(/#[0-9A-Fa-f]{6}/g, (c) => CLARO[c.toUpperCase()] ?? c)
    : texto
  return JSON.parse(final) as StyleSpecification
}
