/** Reglas que la pantalla de contraseña nueva marca mientras la persona escribe. */
export interface ReglaContrasena {
  texto: string
  cumple: boolean
}

/** Las mismas que exige ValidacionAuth.password, más evitar el propio correo. */
export function reglasContrasena(password: string, email = ''): ReglaContrasena[] {
  const usuario = email.split('@')[0]?.trim().toLowerCase() ?? ''
  const contieneCorreo = usuario.length >= 3 && password.toLowerCase().includes(usuario)
  return [
    { texto: 'Al menos 8 caracteres', cumple: password.length >= 8 },
    { texto: 'Letras y números', cumple: /[A-Za-z]/.test(password) && /\d/.test(password) },
    { texto: 'No incluye tu correo', cumple: password.length > 0 && !contieneCorreo },
  ]
}

export type NivelContrasena = 0 | 1 | 2 | 3 | 4

/** De 0 (vacía) a 4 (muy buena): largo, variedad de caracteres y sin el correo. */
export function nivelContrasena(password: string, email = ''): NivelContrasena {
  if (!password) return 0
  const reglas = reglasContrasena(password, email)
  if (!reglas.every((r) => r.cumple)) return 1
  const variedad = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length
  if (password.length >= 12 && variedad >= 3) return 4
  if (password.length >= 10 || variedad >= 3) return 3
  return 2
}

export const TEXTO_NIVEL: Record<NivelContrasena, string> = {
  0: '',
  1: 'Débil',
  2: 'Aceptable',
  3: 'Buena',
  4: 'Muy buena',
}
