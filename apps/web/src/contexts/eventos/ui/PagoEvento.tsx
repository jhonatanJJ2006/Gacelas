import { useCallback, useEffect, useState } from 'react'
import type { Evento } from '../../../mocks/data'
import { BotonTexto, Dialogo } from '../../../shared/ui/ui'
import { textoPrecio, validarComprobante, type PagoEvento } from '../domain/pagos'
import { enviarComprobante, misPagos } from '../infrastructure/pagos'

/** Comprobantes del usuario por evento, con recarga manual. */
export function usePagos() {
  const [pagos, setPagos] = useState<Record<string, PagoEvento>>({})
  const recargar = useCallback(() => void misPagos().then(setPagos), [])
  useEffect(() => recargar(), [recargar])
  return { pagos, recargar }
}

/** Boton de inscripcion de un evento pagado segun el estado de su comprobante. */
export function BotonPago({
  evento,
  pago,
  onPagar,
  grande = false,
  corto = false,
  etiqueta,
}: {
  evento: Evento
  pago?: PagoEvento
  onPagar: () => void
  grande?: boolean
  /** Para filas: "En revisión" e "Inscribirse" en pastilla pequeña. */
  corto?: boolean
  /** Texto del boton en lugar de "Inscribirme · $precio". */
  etiqueta?: string
}) {
  const tam = grande
    ? 'h-12 px-6 text-[14px] rounded-xl w-full sm:w-auto'
    : corto
      ? 'h-8 px-3 text-[12.5px] rounded-full'
      : 'h-9 px-4 text-[13px] rounded-md'
  if (pago?.estado === 'pendiente')
    return (
      <span
        data-testid="pago-en-revision"
        className={`${tam} font-bold inline-flex items-center justify-center gap-1.5 bg-alerta/15 text-alerta border border-alerta/40`}
      >
        {!corto && <span className="material-symbols-outlined text-[18px]">hourglass_top</span>}
        {corto ? 'En revisión' : 'Pago en revisión'}
      </span>
    )
  return (
    <button
      type="button"
      onClick={onPagar}
      data-testid="boton-pagar"
      className={`${tam} font-bold inline-flex items-center justify-center gap-1.5 text-white bg-[linear-gradient(90deg,#7B1FA2,#A855F7,#EC4899)] shadow-[0_10px_24px_-8px_rgb(168_85_247/0.7)] hover:brightness-110`}
    >
      {!corto && (
        <span className="material-symbols-outlined text-[18px]">
          {pago?.estado === 'rechazado' ? 'restart_alt' : 'receipt_long'}
        </span>
      )}
      {pago?.estado === 'rechazado'
        ? corto
          ? 'Reenviar'
          : 'Enviar otro comprobante'
        : corto
          ? 'Inscribirse'
          : (etiqueta ??
            `Inscribirme · ${textoPrecio(evento.esPagado, evento.precio, evento.moneda)}`)}
    </button>
  )
}

/**
 * Hoja para adjuntar el comprobante de un evento pagado: precio, instrucciones del organizador,
 * foto o PDF con vista previa, monto y referencia. La inscripcion queda pendiente hasta que un
 * administrador apruebe el pago.
 */
export function ModalComprobante({
  evento,
  pago,
  onCerrar,
  onEnviado,
}: {
  evento: Evento | null
  pago?: PagoEvento
  onCerrar: () => void
  onEnviado: () => void
}) {
  const [archivo, setArchivo] = useState<File | null>(null)
  const [vista, setVista] = useState<string | null>(null)
  const [monto, setMonto] = useState('')
  const [referencia, setReferencia] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    setArchivo(null)
    setError(null)
    setReferencia('')
    setMonto(evento?.precio ? String(evento.precio) : '')
  }, [evento])
  useEffect(() => {
    if (!archivo || !archivo.type.startsWith('image/') || typeof URL.createObjectURL !== 'function')
      return setVista(null)
    const url = URL.createObjectURL(archivo)
    setVista(url)
    return () => URL.revokeObjectURL(url)
  }, [archivo])

  const enviar = async () => {
    if (!evento) return
    const err = validarComprobante(archivo)
    if (err) return setError(err)
    setEnviando(true)
    try {
      await enviarComprobante(evento.id, archivo!, monto ? Number(monto) : null, referencia)
      onEnviado()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar el comprobante')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialogo
      titulo={evento ? `Inscripción a ${evento.titulo}` : ''}
      abierto={evento != null}
      onCerrar={onCerrar}
      acciones={
        <>
          <BotonTexto onClick={onCerrar}>Cancelar</BotonTexto>
          <BotonTexto onClick={() => void enviar()} disabled={enviando}>
            {enviando ? 'Enviando...' : 'Enviar comprobante'}
          </BotonTexto>
        </>
      }
    >
      {evento && (
        <div className="space-y-3" data-testid="modal-comprobante">
          <div className="rounded-xl p-4 text-white bg-[radial-gradient(120%_90%_at_100%_0%,rgb(236_72_153/0.35),transparent_55%),linear-gradient(135deg,#3b0f5c,#1a0b2e)]">
            <p className="text-[11px] uppercase tracking-[.14em] opacity-80">
              Valor de la inscripción
            </p>
            <p className="font-display text-[34px] leading-none mt-1">
              {textoPrecio(evento.esPagado, evento.precio, evento.moneda)}
            </p>
          </div>
          {pago?.estado === 'rechazado' && (
            <p className="text-[13px] text-c2-peligro">
              Tu comprobante anterior fue rechazado{pago.motivo ? `: ${pago.motivo}` : ''}.
            </p>
          )}
          <div>
            <p className="text-[12px] font-bold text-text-primary mb-1">Cómo pagar</p>
            <p className="text-[13px] text-text-secondary whitespace-pre-line">
              {evento.pagoInstrucciones ||
                'Transfiere el valor al organizador y adjunta la foto o el PDF del comprobante.'}
            </p>
          </div>
          <label className="block rounded-xl border-2 border-dashed border-c2-linea hover:border-c2-morado p-4 text-center cursor-pointer">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="sr-only"
              aria-label="Comprobante de pago"
              onChange={(e) => {
                setError(null)
                setArchivo(e.target.files?.[0] ?? null)
              }}
            />
            {vista ? (
              <img
                src={vista}
                alt="Vista previa del comprobante"
                className="mx-auto max-h-40 rounded-lg"
              />
            ) : (
              <span className="material-symbols-outlined text-[36px] text-c2-violeta">
                upload_file
              </span>
            )}
            <span className="block mt-1 text-[13px] text-text-primary font-semibold">
              {archivo ? archivo.name : 'Adjuntar foto o PDF del comprobante'}
            </span>
            <span className="block text-[11px] text-c2-muted">JPG, PNG, WEBP o PDF hasta 5 MB</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
              aria-label="Monto pagado"
              type="number"
              min={0}
              step="0.01"
              placeholder="Monto"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              className="h-11 px-3 rounded-lg bg-surface-container border border-border-subtle text-text-primary"
            />
            <input
              aria-label="Número de referencia"
              placeholder="Referencia (opcional)"
              maxLength={120}
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              className="h-11 px-3 rounded-lg bg-surface-container border border-border-subtle text-text-primary"
            />
          </div>
          {error && (
            <p role="alert" className="text-[13px] text-c2-peligro">
              {error}
            </p>
          )}
          <p className="text-[11.5px] text-c2-muted">
            Tu inscripción queda pendiente hasta que el organizador revise el pago. Te avisaremos en
            notificaciones.
          </p>
        </div>
      )}
    </Dialogo>
  )
}
