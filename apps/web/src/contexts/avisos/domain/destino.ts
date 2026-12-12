import { type Notificacion } from '../../../mocks/data'

/** Pantalla a la que lleva cada tipo de notificacion. */
export function destinoNotificacion(n: Notificacion): string {
  if (n.enlace) return n.enlace
  switch (n.tipo) {
    case 'event':
      return '/comunidad/eventos/1'
    case 'follow':
      return '/perfil'
    case 'live':
      return '/comunidad/en-vivo'
    case 'club':
      return '/comunidad/clubes'
    case 'logro':
      return '/perfil'
    case 'pago':
      return '/comunidad/eventos'
    default:
      return '/comunidad'
  }
}
