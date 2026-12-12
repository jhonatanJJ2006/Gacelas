import { obtenerSupabase } from '../../../shared/supabase/client'
import type { PerfilQR } from '../domain/qr'

type Fila = Record<string, unknown>

/** Perfil de ejemplo para el modo local (sin proyecto Supabase), p. ej. en las pruebas e2e. */
const PERFIL_DEMO: PerfilQR = {
  id: 'demo-maria',
  username: 'maria.lopez',
  nombre: 'María López',
  foto: null,
  frase: 'Cada amanecer es una nueva meta',
  ubicacion: 'Loja, Ecuador',
}

/** Perfil publico de un codigo QR (RPC perfil_por_qr, migracion 058). */
export async function perfilPorQr(codigo: string): Promise<PerfilQR | null> {
  const c = obtenerSupabase()
  if (!c) return codigo.toLowerCase().startsWith('demo') ? PERFIL_DEMO : null
  const { data, error } = await c.rpc('perfil_por_qr', { p_codigo: codigo })
  if (error) throw new Error('No se pudo leer el código')
  const f = (Array.isArray(data) ? data[0] : data) as Fila | undefined
  if (!f) return null
  return {
    id: String(f.id),
    username: (f.username as string) ?? '',
    nombre: (f.full_name as string) || (f.username as string) || 'Corredor',
    foto: (f.avatar_url as string) || null,
    frase: (f.frase as string) ?? '',
    ubicacion: (f.location as string) ?? '',
  }
}

/** Sigue al dueno del codigo (RPC seguir_por_qr). Devuelve el id seguido. */
export async function seguirPorQr(codigo: string): Promise<string> {
  const c = obtenerSupabase()
  if (!c) return PERFIL_DEMO.id
  const { data, error } = await c.rpc('seguir_por_qr', { p_codigo: codigo })
  if (error) {
    if (/propio|mismo|yourself/i.test(error.message))
      throw new Error('No puedes seguirte a ti mismo')
    throw new Error('No se pudo seguir a este corredor')
  }
  return String(data)
}

/** Genera un codigo nuevo; el enlace anterior deja de funcionar (RPC regenerar_qr). */
export async function regenerarQr(): Promise<string | null> {
  const c = obtenerSupabase()
  if (!c) return null
  const { data, error } = await c.rpc('regenerar_qr')
  if (error) throw new Error('No se pudo generar un código nuevo')
  return String(data)
}
