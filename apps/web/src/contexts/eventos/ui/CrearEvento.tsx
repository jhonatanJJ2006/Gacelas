import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Evento, Ruta } from '../../../mocks/data'
import { MiniMapa } from '../../../shared/ui/Visual'
import { decimal } from '../../../shared/lib/geo'
import { TIPOS_EVENTO, type TipoEvento } from '../domain/eventos'
import {
  ajustarCupo,
  ajustarDistancia,
  borradorVacio,
  diasProximos,
  DISTANCIAS_RAPIDAS,
  errorPaso,
  HORAS_RAPIDAS,
  inicioBorrador,
  type BorradorEvento,
  type PasoCrear,
} from '../domain/crearEvento'
import { BloqueFecha, FondoEvento } from './piezasEvento'

const BOTON_PRINCIPAL =
  'flex-1 h-[58px] rounded-[20px] bg-gradient-to-r from-c2-morado to-fuchsia-500 active:scale-[0.98] text-white flex items-center justify-center gap-2 text-[16px] font-semibold shadow-[0_8px_22px_rgba(168,85,247,0.45)] transition disabled:opacity-50 disabled:shadow-none'
const CAMPO =
  'w-full h-[50px] px-4 rounded-2xl bg-[#1e2536] border border-white/10 text-text-primary placeholder-c2-muted text-[15px]'
const ETIQUETA = 'block mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-c2-muted'

const ICONO_TIPO: Record<TipoEvento, string> = {
  grupal: 'groups',
  entrenamiento: 'bolt',
  carrera: 'emoji_events',
}
const NOMBRE_CORTO: Record<TipoEvento, string> = {
  grupal: 'Grupal',
  entrenamiento: 'Entreno',
  carrera: 'Competencia',
}

function Chip({
  activo,
  onClick,
  children,
  testId,
  etiqueta,
}: {
  activo: boolean
  onClick: () => void
  children: ReactNode
  testId?: string
  etiqueta?: string
}) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      aria-label={etiqueta}
      data-testid={testId}
      onClick={onClick}
      className={`shrink-0 h-[38px] px-3.5 rounded-full border text-[13px] font-semibold flex items-center gap-1.5 transition ${
        activo
          ? 'bg-c2-violeta/20 border-c2-violeta text-white'
          : 'bg-c2-s2 border-white/10 text-text-primary'
      }`}
    >
      {children}
    </button>
  )
}

function Paso({ children }: { children: ReactNode }) {
  return <div className="space-y-5">{children}</div>
}

function Stepper({
  valor,
  unidad,
  onMenos,
  onMas,
  nombre,
  testId,
}: {
  valor: string
  unidad: string
  onMenos: () => void
  onMas: () => void
  nombre: string
  testId: string
}) {
  return (
    <div className="h-14 rounded-[18px] bg-[#1e2536] border border-white/10 flex items-center justify-between px-2.5">
      <button
        type="button"
        onClick={onMenos}
        aria-label={`Menos ${nombre}`}
        className="w-9 h-9 rounded-full bg-c2-s2 text-white flex items-center justify-center"
      >
        <span className="material-symbols-outlined text-[20px]">remove</span>
      </button>
      <span className="flex items-baseline gap-1.5" data-testid={testId}>
        <span className="cifra-c2 text-[26px] text-white">{valor}</span>
        <span className="text-[12px] font-semibold text-c2-muted">{unidad}</span>
      </span>
      <button
        type="button"
        onClick={onMas}
        aria-label={`Más ${nombre}`}
        className="w-9 h-9 rounded-full bg-c2-s2 text-white flex items-center justify-center"
      >
        <span className="material-symbols-outlined text-[20px]">add</span>
      </button>
    </div>
  )
}

/** Portada del evento como quedará en la lista: el mapa de la ruta o el degradado de siempre. */
function VistaPrevia({ b, ruta, alto }: { b: BorradorEvento; ruta?: Ruta; alto: string }) {
  const inicio = inicioBorrador(b) ?? undefined
  const evento: Evento = {
    id: 'vista-previa',
    titulo: b.titulo || 'Tu evento',
    descripcion: b.descripcion,
    fecha: '',
    hora: b.hora,
    ubicacion: b.ubicacion,
    participantes: 0,
    distanciaKm: b.distanciaKm,
    pasado: false,
    creadoPorUsuario: true,
    inicioMs: inicio,
    tipo: b.tipo,
  }
  return (
    <div
      className={`relative overflow-hidden rounded-[22px] border border-white/10 ${alto}`}
      data-testid="vista-previa-evento"
    >
      <FondoEvento evento={evento} ruta={ruta} className="absolute inset-0 w-full h-full" />
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgb(6_4_12/0.92)_100%)]"
      />
      <span className="absolute top-3 left-3 flex gap-1.5">
        <span className="h-5 px-2 rounded-full bg-black/55 border border-white/20 text-[9.5px] font-bold tracking-wider text-white flex items-center">
          VISTA PREVIA
        </span>
        <span className="h-5 px-2 rounded-full bg-black/60 border border-c2-menta/60 text-[9.5px] font-bold tracking-wider text-c2-menta flex items-center">
          {NOMBRE_CORTO[b.tipo].toUpperCase()}
        </span>
      </span>
      <span className="absolute left-3.5 right-3.5 bottom-3 flex items-end gap-3">
        <BloqueFecha ms={inicio} grande />
        <span className="min-w-0">
          <span className="block font-display italic uppercase text-[24px] leading-none text-white truncate">
            {b.titulo || 'Tu evento'}
          </span>
          <span className="block mt-1 text-[12px] text-white/85 truncate">
            {[b.hora, b.ubicacion].filter(Boolean).join(' · ') || 'Elige día, hora y lugar'}
          </span>
        </span>
      </span>
    </div>
  )
}

function TarjetaRuta({
  ruta,
  elegida,
  onElegir,
}: {
  ruta: Ruta
  elegida: boolean
  onElegir: () => void
}) {
  return (
    <button
      type="button"
      onClick={onElegir}
      aria-pressed={elegida}
      data-testid={`ruta-evento-${ruta.id}`}
      className={`shrink-0 w-[150px] text-left rounded-[18px] border p-2 transition ${
        elegida ? 'bg-c2-violeta/15 border-c2-violeta' : 'bg-c2-card border-white/10'
      }`}
    >
      <span className="block h-[82px] rounded-xl overflow-hidden mapa-c2">
        {ruta.puntos && ruta.puntos.length > 1 ? (
          <MiniMapa
            puntos={ruta.puntos}
            ancho={150}
            alto={82}
            grosor={3}
            className="w-full h-full"
            etiqueta={`Mapa de ${ruta.nombre}`}
          />
        ) : null}
      </span>
      <span className="block mt-2 px-1 text-[12px] font-bold text-white truncate">
        {ruta.nombre}
      </span>
      <span className="block px-1 text-[11px] text-c2-muted">
        {decimal(ruta.distanciaKm, 1)} km · +{Math.round(ruta.elevacionM)} m
      </span>
    </button>
  )
}

/**
 * Crear evento en tres pasos (igual en Android): qué y cuándo con la portada armándose,
 * dónde y cuánto, y revisar antes de publicar.
 */
export function CrearEvento({
  abierto,
  rutas,
  deClub,
  onCerrar,
  onCrear,
}: {
  abierto: boolean
  rutas: Ruta[]
  deClub: boolean
  onCerrar: () => void
  onCrear: (b: BorradorEvento) => Promise<void>
}) {
  const [paso, setPaso] = useState<PasoCrear>(1)
  const [b, setB] = useState<BorradorEvento>(borradorVacio)
  const [error, setError] = useState<string | null>(null)
  const [otraHora, setOtraHora] = useState(false)
  const [otraFecha, setOtraFecha] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const dias = useMemo(() => diasProximos(Date.now()), [abierto]) // eslint-disable-line react-hooks/exhaustive-deps
  const ruta = rutas.find((r) => r.id === b.rutaId)

  useEffect(() => {
    if (!abierto) return
    setPaso(1)
    setB(borradorVacio())
    setError(null)
    setOtraHora(false)
    setOtraFecha(false)
    setGuardando(false)
  }, [abierto])

  useEffect(() => {
    if (!abierto) return
    const alTeclear = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierto, onCerrar])

  if (!abierto) return null
  const cambiar = (c: Partial<BorradorEvento>) => {
    setB((x) => ({ ...x, ...c }))
    setError(null)
  }
  const siguiente = async () => {
    const e = errorPaso(paso, b)
    if (e) return setError(e)
    if (paso < 3) return setPaso((paso + 1) as PasoCrear)
    setGuardando(true)
    try {
      await onCrear(b)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el evento')
      setGuardando(false)
    }
  }
  const atras = () => (paso === 1 ? onCerrar() : setPaso((paso - 1) as PasoCrear))
  const fechaTexto = (() => {
    const ms = inicioBorrador(b)
    if (ms == null) return ''
    const t = new Date(ms).toLocaleDateString('es-EC', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    })
    return `${t.charAt(0).toUpperCase()}${t.slice(1)}, ${b.hora}`
  })()

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black/70 flex items-stretch sm:items-center justify-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Crear evento"
        className="mov-hoja relative w-full sm:max-w-lg h-full sm:h-auto sm:max-h-[calc(100dvh-32px)] bg-c2-bg sm:rounded-[28px] sm:border sm:border-c2-linea flex flex-col"
      >
        <header className="px-4 pt-[max(env(safe-area-inset-top),14px)] pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={atras}
              aria-label={paso === 1 ? 'Cerrar' : 'Volver'}
              className="w-[42px] h-[42px] rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-white"
            >
              <span className="material-symbols-outlined">
                {paso === 1 ? 'close' : 'arrow_back'}
              </span>
            </button>
            <h2 className="flex-1 font-display text-[20px] text-white">
              {paso === 3 ? 'Revisa y publica' : 'Nuevo evento'}
            </h2>
            <span className="text-[12px] text-c2-muted" data-testid="paso-crear">
              Paso {paso} de 3
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((i) => (
              <span
                key={i}
                className={`h-1 rounded-full ${i <= paso ? 'bg-c2-violeta' : 'bg-white/15'}`}
              />
            ))}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 pb-6">
          {paso === 1 && (
            <Paso>
              <VistaPrevia b={b} ruta={ruta} alto="h-44" />
              <label className="block">
                <span className={ETIQUETA}>Nombre</span>
                <input
                  aria-label="Título del evento"
                  placeholder="Fondo del sábado"
                  maxLength={80}
                  className={CAMPO}
                  value={b.titulo}
                  onChange={(e) => cambiar({ titulo: e.target.value })}
                />
              </label>
              <div>
                <span className={ETIQUETA}>Tipo</span>
                <div className="flex gap-2 flex-wrap" role="group" aria-label="Tipo de evento">
                  {(Object.keys(TIPOS_EVENTO) as TipoEvento[]).map((t) => (
                    <Chip key={t} activo={b.tipo === t} onClick={() => cambiar({ tipo: t })}>
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {ICONO_TIPO[t]}
                      </span>
                      {NOMBRE_CORTO[t]}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <span className={ETIQUETA}>Día</span>
                <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Día">
                  {dias.map((d) => {
                    const activo = b.fecha === d.fecha && !otraFecha
                    return (
                      <button
                        key={d.fecha}
                        type="button"
                        aria-pressed={activo}
                        aria-label={`${d.dia} ${d.numero}`}
                        data-testid="dia-evento"
                        onClick={() => {
                          setOtraFecha(false)
                          cambiar({ fecha: d.fecha })
                        }}
                        className={`h-[62px] rounded-2xl flex flex-col items-center justify-center border transition ${
                          activo
                            ? 'bg-c2-violeta border-c2-violeta text-c2-bg'
                            : 'bg-c2-s2 border-white/10 text-white'
                        }`}
                      >
                        <span className="text-[9.5px] font-bold tracking-wider opacity-80">
                          {d.dia}
                        </span>
                        <span className="font-display text-[19px] leading-tight">{d.numero}</span>
                      </button>
                    )
                  })}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Chip activo={otraFecha} onClick={() => setOtraFecha(!otraFecha)}>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      calendar_month
                    </span>
                    Otra fecha
                  </Chip>
                  {otraFecha && (
                    <input
                      aria-label="Fecha"
                      type="date"
                      className={`${CAMPO} h-[38px] rounded-full`}
                      value={b.fecha}
                      onChange={(e) => cambiar({ fecha: e.target.value })}
                    />
                  )}
                </div>
              </div>
              <div>
                <span className={ETIQUETA}>Hora</span>
                <div className="flex gap-2 flex-wrap" role="group" aria-label="Hora rápida">
                  {HORAS_RAPIDAS.map((h) => (
                    <Chip
                      key={h}
                      activo={b.hora === h && !otraHora}
                      onClick={() => {
                        setOtraHora(false)
                        cambiar({ hora: h })
                      }}
                    >
                      {h}
                    </Chip>
                  ))}
                  <Chip activo={otraHora} onClick={() => setOtraHora(!otraHora)}>
                    Otra
                  </Chip>
                </div>
                {otraHora && (
                  <input
                    aria-label="Hora"
                    type="time"
                    className={`${CAMPO} mt-2`}
                    value={b.hora}
                    onChange={(e) => cambiar({ hora: e.target.value })}
                  />
                )}
              </div>
            </Paso>
          )}

          {paso === 2 && (
            <Paso>
              <label className="block">
                <span className={ETIQUETA}>Punto de encuentro</span>
                <input
                  aria-label="Punto de encuentro"
                  placeholder="Parque Jipiro, entrada principal"
                  className={CAMPO}
                  value={b.ubicacion}
                  onChange={(e) => cambiar({ ubicacion: e.target.value })}
                />
              </label>
              {rutas.length > 0 && (
                <div>
                  <span className={ETIQUETA}>Ruta (opcional)</span>
                  <div
                    className="flex gap-2.5 overflow-x-auto -mx-4 px-4 pb-1"
                    role="group"
                    aria-label="Ruta planificada (opcional)"
                  >
                    {rutas.map((r) => (
                      <TarjetaRuta
                        key={r.id}
                        ruta={r}
                        elegida={b.rutaId === r.id}
                        onElegir={() =>
                          b.rutaId === r.id
                            ? cambiar({ rutaId: null })
                            : cambiar({
                                rutaId: r.id,
                                distanciaKm: Math.max(1, Math.round(r.distanciaKm)),
                              })
                        }
                      />
                    ))}
                  </div>
                  {ruta && (
                    <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-c2-menta/10 px-3 py-2 text-[12px] font-semibold text-c2-menta">
                      <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                        check
                      </span>
                      La distancia y el mapa salen de la ruta elegida
                    </p>
                  )}
                </div>
              )}
              <div>
                <span className={ETIQUETA}>Distancia</span>
                <Stepper
                  valor={String(b.distanciaKm)}
                  unidad="km"
                  nombre="distancia"
                  testId="distancia-evento"
                  onMenos={() => cambiar({ distanciaKm: ajustarDistancia(b.distanciaKm, -1) })}
                  onMas={() => cambiar({ distanciaKm: ajustarDistancia(b.distanciaKm, 1) })}
                />
                <div className="mt-2 flex gap-2 flex-wrap">
                  {DISTANCIAS_RAPIDAS.map((k) => (
                    <Chip
                      key={k}
                      activo={b.distanciaKm === k}
                      onClick={() => cambiar({ distanciaKm: k })}
                    >
                      {k} km
                    </Chip>
                  ))}
                </div>
              </div>
              <div className="rounded-[20px] bg-c2-card border border-white/10 p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="flex-1">
                    <span className="block text-[14px] font-bold text-white">Poner cupo</span>
                    <span className="block text-[12px] text-c2-muted">
                      Al llenarse, los demás van a lista de espera
                    </span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={b.conCupo}
                    aria-label="Poner cupo"
                    onClick={() => cambiar({ conCupo: !b.conCupo })}
                    className={`w-[46px] h-[26px] rounded-full relative transition ${b.conCupo ? 'bg-c2-violeta' : 'bg-white/20'}`}
                  >
                    <span
                      className={`absolute top-[3px] w-5 h-5 rounded-full bg-white transition-all ${b.conCupo ? 'left-[23px]' : 'left-[3px]'}`}
                    />
                  </button>
                </div>
                {b.conCupo && (
                  <Stepper
                    valor={String(b.cupo)}
                    unidad="personas"
                    nombre="cupo"
                    testId="cupo-evento"
                    onMenos={() => cambiar({ cupo: ajustarCupo(b.cupo, -5) })}
                    onMas={() => cambiar({ cupo: ajustarCupo(b.cupo, 5) })}
                  />
                )}
              </div>
            </Paso>
          )}

          {paso === 3 && (
            <Paso>
              <VistaPrevia b={b} ruta={ruta} alto="h-56" />
              <ul className="rounded-[20px] bg-c2-card border border-white/10 px-4 divide-y divide-white/10">
                {(
                  [
                    ['Cuándo', fechaTexto, 1],
                    ['Dónde', b.ubicacion, 2],
                    [
                      'Ruta',
                      ruta
                        ? `${ruta.nombre} · ${decimal(ruta.distanciaKm, 1)} km · +${Math.round(ruta.elevacionM)} m`
                        : `Sin ruta · ${b.distanciaKm} km`,
                      2,
                    ],
                    [
                      'Cupo',
                      b.conCupo ? `${b.cupo} personas, luego lista de espera` : 'Sin límite',
                      2,
                    ],
                  ] as const
                ).map(([k, v, p]) => (
                  <li key={k} className="flex items-center gap-3 py-3">
                    <span className="flex-1 min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-c2-muted">
                        {k}
                      </span>
                      <span className="block text-[14px] font-semibold text-white truncate">
                        {v}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPaso(p)}
                      aria-label={`Cambiar ${k.toLowerCase()}`}
                      className="text-[13px] font-semibold text-c2-violeta"
                    >
                      Cambiar
                    </button>
                  </li>
                ))}
              </ul>
              <label className="block">
                <span className={ETIQUETA}>Descripción (opcional)</span>
                <textarea
                  aria-label="Descripción del evento"
                  placeholder="Ritmo, qué llevar, si hay café al final…"
                  rows={3}
                  maxLength={1000}
                  className={`${CAMPO} h-auto py-3`}
                  value={b.descripcion}
                  onChange={(e) => cambiar({ descripcion: e.target.value })}
                />
              </label>
              {deClub && (
                <p className="text-[13px] text-c2-muted">Se publicará como evento del club.</p>
              )}
            </Paso>
          )}
        </div>

        <footer className="shrink-0 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] border-t border-white/10 bg-c2-bg/95 sm:rounded-b-[28px]">
          {error && (
            <p role="alert" className="mb-2 text-[13px] text-peligro-texto">
              {error}
            </p>
          )}
          <div className="flex">
            <button
              type="button"
              onClick={() => void siguiente()}
              disabled={guardando}
              data-testid="crear-siguiente"
              className={BOTON_PRINCIPAL}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {paso === 3 ? 'check_circle' : 'arrow_forward'}
              </span>
              {paso === 1
                ? 'Siguiente: dónde'
                : paso === 2
                  ? 'Siguiente: revisar'
                  : guardando
                    ? 'Publicando…'
                    : 'Publicar evento'}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  )
}
