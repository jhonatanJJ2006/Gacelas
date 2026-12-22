import { validarClub, type BorradorClub, type Club, type TipoClub } from './clubes'

/** Horas que se eligen con un toque; "Otra" abre el reloj (igual en Android). */
export const HORAS_CLUB = ['05:30', '06:00', '06:30', '18:00']
/** Ritmo con el que arranca el control al activarlo (5:30 /km). */
export const RITMO_INICIAL = 330
/** Cupo con el que arranca el interruptor al activarlo. */
export const CUPO_INICIAL = 20

export type PasoClub = 'quienes' | 'entrenamientos' | 'imagen'

/** Pasos del formulario: los grupos tienen entrenamientos; las comunidades no. */
export const pasosClub = (tipo: TipoClub): PasoClub[] =>
  tipo === 'grupo' ? ['quienes', 'entrenamientos', 'imagen'] : ['quienes', 'imagen']

export const TITULO_PASO: Record<PasoClub, string> = {
  quienes: 'Quiénes son',
  entrenamientos: 'Entrenamientos',
  imagen: 'Imagen y privacidad',
}

/** Sube o baja el ritmo de a 15 s, entre 2:30 y 15:00 /km. */
export const ajustarRitmoClub = (seg: number, delta: number) =>
  Math.min(900, Math.max(150, seg + delta))

/** Sube o baja el cupo de a 5, entre 2 y 1000 personas. */
export const ajustarCupoClub = (n: number, delta: number) => Math.min(1000, Math.max(2, n + delta))

/** 330 -> "5:30" */
export const ritmoCorto = (seg: number) =>
  `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`

/**
 * Primer error de lo que se llena en ese paso (null si se puede seguir). Cada paso revisa también
 * los anteriores, para que un salto entre pasos al editar no deje pasar un dato malo.
 */
export function errorPasoClub(
  paso: PasoClub,
  b: BorradorClub,
  existentes: Pick<Club, 'id' | 'tipo' | 'nombre'>[] = [],
  editandoId?: string
): string | null {
  if (paso === 'quienes')
    return validarClub(
      {
        ...b,
        contacto: '',
        lugarEncuentro: '',
        hora: null,
        dias: [],
        cupo: null,
        ritmoSegKm: null,
      },
      existentes,
      editandoId
    )
  if (paso === 'entrenamientos') return validarClub({ ...b, contacto: '' }, existentes, editandoId)
  return validarClub(b, existentes, editandoId)
}
