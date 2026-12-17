import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAviso } from '../../../hooks'
import type { Evento } from '../../../mocks/data'
import { Hoja } from '../../../shared/ui/Hoja'
import { Aviso } from '../../../shared/ui/ui'
import {
  filasDatosPago,
  montoCoincide,
  PASOS_PAGO,
  pasoInicial,
  textoDatosPago,
  textoPrecio,
  validarComprobante,
  type PagoEvento,
  type PasoPago,
} from '../domain/pagos'
import { enviarComprobante, misPagos } from '../infrastructure/pagos'
import { BotonPrincipal, FilaEventoMini, PaseEvento } from './Inscripcion'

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
  /** Abre el flujo de pago; con un comprobante en revision abre directo su pase. */
  onPagar: () => void
  grande?: boolean
  /** Para filas: "En revisión" e "Inscribirse" en pastilla pequeña. */
  corto?: boolean
  /** Texto del boton en lugar de "Inscribirme · $precio". */
  etiqueta?: string
}) {
  const tam = grande
    ? 'min-h-[52px] px-6 text-[15px] rounded-[18px] w-full sm:w-auto'
    : corto
      ? 'h-8 px-3 text-[12.5px] rounded-full'
      : 'h-9 px-4 text-[13px] rounded-md'
  if (pago?.estado === 'pendiente')
    return (
      <button
        type="button"
        onClick={onPagar}
        data-testid="pago-en-revision"
        className={`${tam} font-bold inline-flex items-center justify-center gap-1.5 bg-alerta/15 text-alerta border border-alerta/40 hover:bg-alerta/25`}
      >
        {!corto && (
          <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
            hourglass_top
          </span>
        )}
        {corto ? 'En revisión' : 'Pago en revisión · ver mi pase'}
      </button>
    )
  return (
    <button
      type="button"
      onClick={onPagar}
      data-testid="boton-pagar"
      className={`${tam} font-bold inline-flex items-center justify-center gap-1.5 text-white bg-[linear-gradient(90deg,#7B1FA2,#A855F7,#D946EF)] shadow-[0_10px_24px_-8px_rgb(168_85_247/0.7)] hover:brightness-110`}
    >
      {!corto && (
        <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
          {pago?.estado === 'rechazado' ? 'restart_alt' : 'receipt_long'}
        </span>
      )}
      {pago?.estado === 'rechazado'
        ? corto
          ? 'Reenviar'
          : 'Enviar otra captura'
        : corto
          ? 'Inscribirse'
          : (etiqueta ??
            `Inscribirme · ${textoPrecio(evento.esPagado, evento.precio, evento.moneda)}`)}
    </button>
  )
}

/** Indicador de los 3 pasos del pago. */
function Pasos({ actual }: { actual: PasoPago }) {
  const i = PASOS_PAGO.findIndex((p) => p.paso === actual)
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Pasos de la inscripción">
      {PASOS_PAGO.map((p, k) => (
        <li key={p.paso} aria-current={k === i ? 'step' : undefined}>
          <span className="block h-[5px] rounded-full bg-c2-s2 overflow-hidden">
            <span
              className="block h-full rounded-full bg-[linear-gradient(90deg,#A855F7,#D946EF)]"
              style={{ width: k < i || (k === i && k === 2) ? '100%' : k === i ? '50%' : '0%' }}
            />
          </span>
          <span
            className={`block mt-1.5 text-[11px] ${k === i ? 'font-bold text-text-primary' : k < i ? 'text-text-primary' : 'text-c2-muted'}`}
          >
            {k + 1} {p.nombre}
          </span>
        </li>
      ))}
    </ol>
  )
}

function Titulo({ children, sub }: { children: ReactNode; sub: string }) {
  return (
    <div>
      <p className="font-display uppercase text-[30px] leading-none text-text-primary">
        {children}
      </p>
      <p className="mt-1.5 text-[12.5px] text-c2-muted">{sub}</p>
    </div>
  )
}

const horaCorta = (ms: number) => {
  const f = new Date(ms)
  const hoy = new Date()
  const hora = f.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })
  return f.toDateString() === hoy.toDateString()
    ? `hoy ${hora}`
    : `${f.toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })} ${hora}`
}

async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}

/** Paso 1: el valor y los datos del organizador para transferir. */
function PasoTransferir({ evento, onSeguir }: { evento: Evento; onSeguir: () => void }) {
  const [aviso, mostrarAviso] = useAviso()
  const precio = textoPrecio(evento.esPagado, evento.precio, evento.moneda)
  const filas = filasDatosPago(evento.pagoDatos)
  const copiarTexto = async (t: string, que: string) =>
    mostrarAviso((await copiar(t)) ? `${que} copiado` : 'No se pudo copiar')
  return (
    <>
      <Titulo sub="Paga al organizador y luego sube la captura">Transfiere {precio}</Titulo>
      <FilaEventoMini evento={evento} />
      <div className="relative overflow-hidden rounded-[20px] p-4 text-white bg-[linear-gradient(90deg,#3b0f5c,#781e78)]">
        <div
          className="absolute inset-y-0 right-0 w-3/5 opacity-[0.07] bg-[repeating-linear-gradient(-60deg,#fff_0_8px,transparent_8px_26px)]"
          aria-hidden="true"
        />
        <p className="text-[10.5px] font-bold uppercase tracking-wide text-[#e6d2fa]">
          Valor de la inscripción
        </p>
        <div className="flex items-end justify-between gap-3">
          <p className="font-display text-[46px] leading-none mt-1" data-testid="valor-pago">
            {precio}
          </p>
          <p className="text-right text-[11px] text-[#e6d2fa]">
            {evento.moneda ?? 'USD'} · un solo pago
            <br />
            Sin cobros extra de Gacelas
          </p>
        </div>
      </div>
      {filas.length > 0 ? (
        <section
          className="rounded-[18px] bg-c2-card border border-white/10 p-4"
          aria-labelledby="datos-transferir"
        >
          <div className="flex items-center justify-between mb-2">
            <h3
              id="datos-transferir"
              className="text-[11px] font-bold uppercase tracking-wide text-c2-muted"
            >
              Datos para transferir
            </h3>
            <button
              type="button"
              onClick={() => void copiarTexto(textoDatosPago(evento.pagoDatos, precio), 'Todo')}
              className="h-7 px-3 rounded-full text-[11.5px] font-bold text-c2-violeta bg-c2-morado/25 inline-flex items-center gap-1"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
                content_copy
              </span>
              Copiar todo
            </button>
          </div>
          <dl className="divide-y divide-white/10" data-testid="datos-transferir">
            {filas.map(([e, v]) => (
              <div key={e} className="flex items-center justify-between gap-3 py-2">
                <dt className="text-[12.5px] text-c2-muted">{e}</dt>
                <dd>
                  <button
                    type="button"
                    onClick={() => void copiarTexto(v, e)}
                    aria-label={`Copiar ${e}: ${v}`}
                    className="text-[13px] font-bold text-text-primary text-right hover:text-c2-violeta"
                  >
                    {v}
                  </button>
                </dd>
              </div>
            ))}
          </dl>
          {evento.pagoInstrucciones && (
            <p className="mt-2 text-[12px] text-c2-muted whitespace-pre-line">
              {evento.pagoInstrucciones}
            </p>
          )}
        </section>
      ) : (
        <section className="rounded-[18px] bg-c2-card border border-white/10 p-4">
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-c2-muted mb-2">
            Cómo pagar
          </h3>
          <p className="text-[13px] text-text-primary whitespace-pre-line">
            {evento.pagoInstrucciones ||
              'Transfiere el valor al organizador y luego sube la foto o el PDF del comprobante.'}
          </p>
        </section>
      )}
      <p className="rounded-2xl px-4 py-3 text-[12px] text-c2-cielo bg-c2-cielo/10 border border-c2-cielo/30">
        <strong className="font-semibold">
          Pon el nombre del evento y tu nombre en la descripción.
        </strong>{' '}
        Así el organizador encuentra tu pago más rápido.
      </p>
      <div className="mt-auto flex flex-col gap-2">
        <BotonPrincipal icono="check_circle" onClick={onSeguir} testId="ya-transferi">
          Ya transferí · subir captura
        </BotonPrincipal>
        <p className="text-center text-[11.5px] text-c2-muted">El pago va directo al organizador</p>
      </div>
      <Aviso mensaje={aviso} />
    </>
  )
}

const TIPOS = 'image/jpeg,image/png,image/webp,application/pdf'

/** Paso 2: la captura con vista previa, el monto ya lleno y la referencia opcional. */
function PasoCaptura({
  evento,
  onEnviado,
}: {
  evento: Evento
  onEnviado: (p: PagoEvento) => void
}) {
  const [archivo, setArchivo] = useState<File | null>(null)
  const [vista, setVista] = useState<string | null>(null)
  const [monto, setMonto] = useState(evento.precio ? String(evento.precio) : '')
  const [referencia, setReferencia] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const camara = useRef<HTMLInputElement>(null)
  const galeria = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!archivo || !archivo.type.startsWith('image/') || typeof URL.createObjectURL !== 'function')
      return setVista(null)
    const url = URL.createObjectURL(archivo)
    setVista(url)
    return () => URL.revokeObjectURL(url)
  }, [archivo])

  const elegir = (f: File | null | undefined) => {
    setError(null)
    if (f) setArchivo(f)
  }
  const enviar = async () => {
    const err = validarComprobante(archivo)
    if (err) return setError(err)
    setEnviando(true)
    try {
      await enviarComprobante(evento.id, archivo!, monto ? Number(monto) : null, referencia)
      onEnviado({
        id: 'local',
        eventoId: evento.id,
        estado: 'pendiente',
        motivo: null,
        creadoMs: Date.now(),
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar el comprobante')
    } finally {
      setEnviando(false)
    }
  }
  const coincide = montoCoincide(monto ? Number(monto) : null, evento.precio)
  const kb = archivo ? archivo.size / 1024 : 0

  return (
    <>
      <Titulo sub="Foto o PDF del comprobante, hasta 5 MB">Sube la captura</Titulo>
      <input
        ref={galeria}
        type="file"
        accept={TIPOS}
        className="sr-only"
        aria-label="Comprobante de pago"
        onChange={(e) => elegir(e.target.files?.[0])}
      />
      <input
        ref={camara}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        aria-label="Tomar foto del comprobante"
        tabIndex={-1}
        onChange={(e) => elegir(e.target.files?.[0])}
      />
      {archivo ? (
        <div
          className="rounded-[20px] bg-c2-card border border-c2-menta/50 p-4 flex gap-4"
          data-testid="captura-lista"
        >
          {vista ? (
            <img
              src={vista}
              alt="Vista previa del comprobante"
              className="w-[118px] max-h-[214px] object-cover rounded-xl shrink-0"
            />
          ) : (
            <span
              aria-hidden="true"
              className="w-[118px] h-[150px] shrink-0 rounded-xl bg-c2-s2 flex items-center justify-center material-symbols-outlined text-[40px] text-c2-violeta"
            >
              picture_as_pdf
            </span>
          )}
          <div className="min-w-0 flex flex-col">
            <span className="self-start h-6 px-2.5 rounded-full text-[11px] font-bold bg-c2-menta text-c2-sobre-menta inline-flex items-center gap-1">
              <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
                check
              </span>
              Captura lista
            </span>
            <p className="mt-3 text-[13px] font-bold text-text-primary truncate">{archivo.name}</p>
            <p className="text-[11.5px] text-c2-muted">
              {archivo.type === 'application/pdf' ? 'PDF' : 'Imagen'} ·{' '}
              {kb > 1024
                ? `${(kb / 1024).toFixed(1).replace('.', ',')} MB`
                : `${Math.round(kb)} KB`}
            </p>
            <p className="mt-2 text-[11.5px] text-c2-menta">
              Revisa que se vean el monto y la fecha de la transferencia
            </p>
            <div className="mt-auto pt-3 flex gap-2">
              <button
                type="button"
                onClick={() => camara.current?.click()}
                aria-label="Cambiar por una foto"
                className="h-9 px-4 rounded-full bg-c2-s2 border border-white/15 material-symbols-outlined text-[20px] text-text-primary"
              >
                photo_camera
              </button>
              <button
                type="button"
                onClick={() => galeria.current?.click()}
                aria-label="Cambiar por un archivo"
                className="h-9 px-4 rounded-full bg-c2-s2 border border-white/15 material-symbols-outlined text-[20px] text-text-primary"
              >
                image
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-[20px] border-2 border-dashed border-c2-linea p-5 text-center">
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-[40px] text-c2-violeta"
          >
            add_photo_alternate
          </span>
          <p className="mt-1 text-[14px] font-bold text-text-primary">
            Agrega la captura de tu transferencia
          </p>
          <p className="text-[11.5px] text-c2-muted">JPG, PNG, WEBP o PDF hasta 5 MB</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => camara.current?.click()}
              className="min-h-[44px] rounded-full bg-c2-s2 border border-white/15 text-[13px] font-bold text-text-primary inline-flex items-center justify-center gap-1.5"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
                photo_camera
              </span>
              Tomar foto
            </button>
            <button
              type="button"
              onClick={() => galeria.current?.click()}
              className="min-h-[44px] rounded-full bg-c2-s2 border border-white/15 text-[13px] font-bold text-text-primary inline-flex items-center justify-center gap-1.5"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
                image
              </span>
              Galería o PDF
            </button>
          </div>
        </div>
      )}
      <label className="block">
        <span className="block text-[11px] font-bold uppercase tracking-wide text-c2-muted mb-1.5">
          Monto pagado
        </span>
        <span className="relative block">
          <input
            aria-label="Monto pagado"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            className="w-full h-[50px] pl-4 pr-36 rounded-[14px] bg-c2-s2 border border-c2-morado/60 text-[17px] font-semibold text-text-primary"
          />
          {monto && (
            <span
              data-testid="chip-monto"
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 h-6 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${coincide ? 'bg-c2-menta/15 text-c2-menta' : 'bg-alerta/15 text-alerta'}`}
            >
              {coincide ? 'Igual al valor' : 'Distinto al valor'}
            </span>
          )}
        </span>
      </label>
      <label className="block">
        <span className="block text-[11px] font-bold uppercase tracking-wide text-c2-muted mb-1.5">
          N.º de transferencia · opcional
        </span>
        <input
          aria-label="Número de referencia"
          placeholder="Ej. 0045 7781"
          maxLength={120}
          value={referencia}
          onChange={(e) => setReferencia(e.target.value)}
          className="w-full h-[50px] px-4 rounded-[14px] bg-c2-s2 border border-white/15 text-[15px] text-text-primary"
        />
      </label>
      {error && (
        <p role="alert" className="text-[13px] text-c2-peligro">
          {error}
        </p>
      )}
      <div className="mt-auto flex flex-col gap-2">
        <BotonPrincipal
          icono="check_circle"
          onClick={() => void enviar()}
          disabled={enviando}
          testId="enviar-comprobante"
        >
          {enviando ? 'Enviando...' : 'Enviar comprobante'}
        </BotonPrincipal>
        <p className="text-center text-[11.5px] text-c2-muted">Solo el organizador ve tu captura</p>
      </div>
    </>
  )
}

/** Paso 3: el pase en ambar y en que va el pago; si lo rechazaron, el motivo y reenviar. */
function PasoRevision({
  evento,
  pago,
  onReenviar,
  onCerrar,
}: {
  evento: Evento
  pago: PagoEvento
  onReenviar: () => void
  onCerrar: () => void
}) {
  const rechazado = pago.estado === 'rechazado'
  const precio = textoPrecio(evento.esPagado, evento.precio, evento.moneda)
  const pasos: { estado: 'ok' | 'ahora' | 'luego' | 'mal'; titulo: string; sub: string }[] = [
    { estado: 'ok', titulo: 'Comprobante enviado', sub: horaCorta(pago.creadoMs) },
    rechazado
      ? { estado: 'mal', titulo: 'El organizador lo rechazó', sub: 'Mira el motivo abajo' }
      : {
          estado: 'ahora',
          titulo: 'El organizador revisa el pago',
          sub: 'Te avisamos en notificaciones',
        },
    { estado: 'luego', titulo: 'Inscripción confirmada', sub: 'Tu pase se pone en verde' },
  ]
  return (
    <>
      <Titulo
        sub={
          rechazado
            ? 'Envía otra captura y lo revisan de nuevo'
            : 'Te avisamos apenas el organizador lo apruebe'
        }
      >
        {rechazado ? 'Pago rechazado' : 'Pago en revisión'}
      </Titulo>
      <PaseEvento
        evento={evento}
        estado={rechazado ? 'rechazado' : 'revision'}
        esquina={precio}
        linea1={`Comprobante de ${precio} enviado ${horaCorta(pago.creadoMs)}`}
        linea2={
          rechazado
            ? 'Envía otra captura para seguir en la lista'
            : 'Tu lugar queda apartado mientras lo revisan'
        }
      />
      <ol className="pl-1" aria-label="Estado del pago">
        {pasos.map((p, i) => (
          <li key={p.titulo} className="relative flex gap-3 pb-5 last:pb-0">
            {i < pasos.length - 1 && (
              <span
                className={`absolute left-[11px] top-6 bottom-0 w-[2px] ${p.estado === 'ok' ? 'bg-c2-menta' : 'bg-white/15'}`}
                aria-hidden="true"
              />
            )}
            <span
              aria-hidden="true"
              className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center material-symbols-outlined text-[16px] ${
                p.estado === 'ok'
                  ? 'bg-c2-menta text-c2-sobre-menta'
                  : p.estado === 'ahora'
                    ? 'bg-amber-300 text-black ring-4 ring-amber-300/30'
                    : p.estado === 'mal'
                      ? 'bg-c2-peligro text-white'
                      : 'border-2 border-white/25'
              }`}
            >
              {p.estado === 'ok'
                ? 'check'
                : p.estado === 'ahora'
                  ? 'schedule'
                  : p.estado === 'mal'
                    ? 'close'
                    : ''}
            </span>
            <div>
              <p
                className={`text-[13.5px] font-bold ${p.estado === 'luego' ? 'text-c2-muted' : 'text-text-primary'}`}
              >
                {p.titulo}
              </p>
              <p className="text-[11.5px] text-c2-muted">{p.sub}</p>
            </div>
          </li>
        ))}
      </ol>
      {rechazado && (
        <div className="rounded-2xl px-4 py-3 bg-c2-peligro/10 border border-c2-peligro/40">
          <p className="text-[13px] font-bold text-c2-peligro" data-testid="motivo-rechazo">
            {pago.motivo ? `Motivo: ${pago.motivo}` : 'El organizador no dejó un motivo'}
          </p>
          <p className="text-[12px] text-c2-muted">Revisa el monto y envía la captura completa</p>
        </div>
      )}
      <div className="mt-auto flex flex-col gap-3">
        {rechazado && (
          <BotonPrincipal icono="restart_alt" onClick={onReenviar} testId="reenviar-captura">
            Enviar otra captura
          </BotonPrincipal>
        )}
        <Link
          to={`/comunidad/eventos/${evento.id}`}
          onClick={onCerrar}
          className="w-full min-h-[48px] rounded-full font-bold text-[14px] text-text-primary bg-c2-s2 border border-white/15 hover:bg-c2-linea flex items-center justify-center"
        >
          Ver el evento
        </Link>
      </div>
    </>
  )
}

/**
 * Inscripcion a un evento pagado en 3 pasos: transferir (valor y datos del organizador), subir la
 * captura y ver el pase en revision. La inscripcion queda pendiente hasta que un administrador
 * apruebe el pago; si lo rechaza, el pase muestra el motivo y deja enviar otra captura.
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
  /** Se llama al enviar la captura; el flujo sigue abierto en el paso de revision. */
  onEnviado: () => void
}) {
  const [paso, setPaso] = useState<PasoPago>(pasoInicial(pago))
  const [enviado, setEnviado] = useState<PagoEvento | null>(null)
  const abierto = evento != null
  useEffect(() => {
    if (!abierto) return
    setEnviado(null)
    setPaso(pasoInicial(pago))
    // Solo al abrir: con el flujo abierto manda el estado local (el pago recargado llega despues).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, evento?.id])
  if (!evento) return null
  const actual = enviado ?? pago
  const atras =
    paso === 'captura'
      ? () => setPaso(actual?.estado === 'rechazado' ? 'revision' : 'transferir')
      : null

  return (
    <Hoja
      abierta
      onCerrar={onCerrar}
      titulo={`Inscripción a ${evento.titulo}`}
      ocultarTitulo
      variante="completa"
      testId="modal-comprobante"
    >
      <div className="px-5 pt-4 pb-6 flex flex-col gap-4 min-h-full">
        <div className="h-11 flex items-center justify-center relative">
          {atras && (
            <button
              type="button"
              onClick={atras}
              aria-label="Paso anterior"
              className="absolute left-0 w-10 h-10 rounded-full bg-c2-s2 flex items-center justify-center material-symbols-outlined text-[20px] text-text-primary"
            >
              arrow_back
            </button>
          )}
          <span className="text-[14px] font-bold text-text-primary" aria-hidden="true">
            Inscripción
          </span>
        </div>
        <Pasos actual={paso} />
        {paso === 'transferir' && (
          <PasoTransferir evento={evento} onSeguir={() => setPaso('captura')} />
        )}
        {paso === 'captura' && (
          <PasoCaptura
            evento={evento}
            onEnviado={(p) => {
              setEnviado(p)
              setPaso('revision')
              onEnviado()
            }}
          />
        )}
        {paso === 'revision' && actual && (
          <PasoRevision
            evento={evento}
            pago={actual}
            onReenviar={() => setPaso('captura')}
            onCerrar={onCerrar}
          />
        )}
      </div>
    </Hoja>
  )
}
