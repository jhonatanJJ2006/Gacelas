import { obtenerSupabase } from '../../../shared/supabase/client'
import { traducirError } from '../../../shared/supabase/errores'
import { ultimoPorEvento, type EstadoComprobante, type PagoEvento } from '../domain/pagos'

/* Comprobantes de pago sobre Supabase: bucket privado comprobantes-pago y RPC enviar_comprobante. */

/** Comprobantes del usuario actual, el mas reciente por evento. Vacio sin sesion. */
export async function misPagos(): Promise<Record<string, PagoEvento>> {
  const sb = obtenerSupabase()
  if (!sb) return {}
  const { data: u } = await sb.auth.getUser()
  if (!u.user) return {}
  const { data, error } = await sb
    .from('event_payments')
    .select('id,event_id,estado,motivo_rechazo,created_at')
    .eq('user_id', u.user.id)
  if (error || !data) return {}
  return ultimoPorEvento(
    (data as Record<string, unknown>[]).map((f) => ({
      id: String(f.id),
      eventoId: String(f.event_id),
      estado: f.estado as EstadoComprobante,
      motivo: (f.motivo_rechazo as string) ?? null,
      creadoMs: Date.parse(String(f.created_at)),
    }))
  )
}

/** Sube el archivo a comprobantes-pago/<uid>/<evento>/ y registra el comprobante pendiente. */
export async function enviarComprobante(
  eventoId: string,
  archivo: File,
  monto?: number | null,
  referencia?: string
): Promise<void> {
  const sb = obtenerSupabase()
  if (!sb) throw new Error('Necesitas conexión para enviar el comprobante')
  const { data: u } = await sb.auth.getUser()
  if (!u.user) throw new Error('Inicia sesión para inscribirte')
  const ext = archivo.type === 'application/pdf' ? 'pdf' : (archivo.type.split('/')[1] ?? 'jpg')
  const ruta = `${u.user.id}/${eventoId}/${Date.now()}.${ext}`
  const subida = await sb.storage
    .from('comprobantes-pago')
    .upload(ruta, archivo, { contentType: archivo.type, upsert: false })
  if (subida.error) throw new Error(traducirError(subida.error.message))
  const { error } = await sb.rpc('enviar_comprobante', {
    p_event_id: eventoId,
    p_path: ruta,
    p_monto: monto ?? null,
    p_referencia: referencia?.trim() || null,
  })
  if (error) throw new Error(traducirError(error.message))
}
