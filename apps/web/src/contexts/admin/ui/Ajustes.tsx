import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useEnlaces } from './enlaces'
import { VERSIONES_LEGALES } from '../../legal/api'
import { Confirmar, FotoAvatar, Icono, useCarga } from './kit'
import { clicTeclado } from './teclado'
import { BOTON_BORDE, BOTON_VIOLETA } from './estiloApp'
import { ChipApp } from './ChipApp'
import {
  CLAVE_SLA,
  PRIORIDADES,
  errorSla,
  slaDesde,
  type AjusteApp,
  type FuenteAdmin,
  type RespuestaRapida,
  type SlaHoras,
} from './fuente'

/*
 * Ajustes con el estilo de la app de usuario: los interruptores de la app en tarjetas grandes con
 * su icono, los plazos de moderacion en cajitas de color, las respuestas rapidas en tarjetas con
 * Editar y Borrar, la version vigente de los Terminos en grande y el equipo con su rol, que abre
 * la ficha de cada persona. Todo en Tailwind.
 */

/** Que hace cada interruptor conocido (los demas solo muestran su nombre). */
const AYUDA_AJUSTE: Record<string, string> = {
  mantenimiento: 'Muestra un aviso de mantenimiento y pausa el uso de la app.',
  registro_abierto: 'Permite que personas nuevas creen su cuenta.',
}

/** Icono y degradado de cada interruptor conocido. */
const ESTILO_AJUSTE: Record<string, { icono: string; fondo: string }> = {
  mantenimiento: { icono: 'build', fondo: 'from-amber-400 to-orange-500' },
  registro_abierto: { icono: 'person_add', fondo: 'from-c2-morado to-fuchsia-500' },
}

const COLOR_PRIORIDAD: Record<string, string> = {
  alta: 'bg-rose-500',
  media: 'bg-amber-300',
  baja: 'bg-c2-menta',
}

const etiquetaAjuste = (k: string) => {
  const t = k.replace(/_/g, ' ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

const TARJETA = 'min-w-0 rounded-[22px] bg-c2-card border border-c2-linea/70 p-4 lg:p-5'
const CAMPO =
  'w-full min-w-0 h-11 px-4 rounded-full bg-c2-s2 border border-c2-linea text-sm text-text-primary placeholder:text-c2-muted outline-none focus:border-c2-violeta'
const BOTON_CHICO =
  'inline-flex items-center h-8 px-3.5 rounded-full border text-xs font-bold transition-colors'
const ALERTA = 'text-[13px] text-rose-400'

function Tarjeta({
  titulo,
  accion,
  children,
  className = '',
  testid,
}: {
  titulo: string
  accion?: ReactNode
  children: ReactNode
  className?: string
  testid?: string
}) {
  return (
    <section aria-label={titulo} className={`${TARJETA} ${className}`} data-testid={testid}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="text-[15px] font-bold text-text-primary">{titulo}</h2>
        {accion &&
          (typeof accion === 'string' ? (
            <span className="text-xs text-text-secondary">{accion}</span>
          ) : (
            accion
          ))}
      </div>
      {children}
    </section>
  )
}

function Ver({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="shrink-0 inline-flex items-center gap-1 text-[13px] font-bold text-c2-violeta hover:underline"
    >
      {children}
      <Icono nombre="arrow_forward" tam={15} />
    </Link>
  )
}

/** Interruptor grande con el degradado violeta de la app cuando esta activo. */
function Interruptor({
  activo,
  etiqueta,
  onCambio,
}: {
  activo: boolean
  etiqueta: string
  onCambio: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      onClick={(e) => {
        // La tarjeta entera tambien cambia el valor: se evita el doble cambio.
        e.stopPropagation()
        onCambio()
      }}
      className={`relative shrink-0 w-[52px] h-[30px] rounded-full transition-colors ${
        activo
          ? 'bg-gradient-to-r from-c2-morado to-fuchsia-500 shadow-[0_6px_18px_rgb(168_85_247/0.35)]'
          : 'bg-c2-s2 border border-c2-linea'
      }`}
    >
      <span
        className={`absolute top-[3px] size-6 rounded-full transition-all ${
          activo ? 'left-[25px] bg-white' : 'left-[3px] bg-c2-muted'
        }`}
      />
    </button>
  )
}

function Ajuste({ a, cambiar }: { a: AjusteApp; cambiar: () => void }) {
  const activo = a.value === true
  const estilo = ESTILO_AJUSTE[a.key] ?? { icono: 'tune', fondo: 'from-sky-400 to-c2-morado' }
  return (
    <li
      data-testid={`fila-ajuste-${a.key}`}
      className={`flex items-center gap-3.5 rounded-[22px] bg-c2-card border p-4 cursor-pointer transition-colors ${
        activo
          ? 'border-c2-violeta/60 shadow-[0_10px_30px_rgb(168_85_247/0.12)]'
          : 'border-c2-linea/70 hover:border-c2-linea'
      }`}
      onClick={cambiar}
    >
      <span
        className={`grid place-items-center shrink-0 size-11 rounded-[14px] bg-gradient-to-br ${estilo.fondo} text-white`}
      >
        <Icono nombre={estilo.icono} tam={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold text-text-primary">
          {etiquetaAjuste(a.key)}
        </span>
        {AYUDA_AJUSTE[a.key] && (
          <span className="block text-xs text-text-secondary mt-0.5">{AYUDA_AJUSTE[a.key]}</span>
        )}
      </span>
      <span className="flex flex-col items-end gap-2 shrink-0">
        <span className={`text-[11px] font-bold ${activo ? 'text-c2-menta' : 'text-c2-muted'}`}>
          {activo ? 'Activado' : 'Desactivado'}
        </span>
        <Interruptor activo={activo} etiqueta={a.key} onCambio={cambiar} />
      </span>
    </li>
  )
}

/** Ajustes: interruptores de la app, plazos, respuestas, terminos y equipo. Las notificaciones van en la campana. */
export function Ajustes({ f }: { f: FuenteAdmin }) {
  const aj = useCarga<AjusteApp[]>(() => f.ajustes(), [f])
  const ter = useCarga<string | null>(() => f.versionTerminos(), [f])
  const us = useCarga(() => f.usuarios(), [f])
  const [nueva, setNueva] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const equipo = (us.datos ?? []).filter((u) => u.role)
  const { href } = useEnlaces()
  const interruptores = (aj.datos ?? []).filter((a) => typeof a.value === 'boolean')
  const cambiar = (a: AjusteApp) => () => void f.guardarAjuste(a.key, !a.value).then(aj.recargar)
  const igual = ter.datos != null && ter.datos === VERSIONES_LEGALES.terminos

  return (
    <div className="flex flex-col gap-4" data-testid="pantalla-ajustes">
      <p className="text-sm text-text-secondary">Lo que cambies aquí llega a la app al momento.</p>

      <ul aria-label="Ajustes de la app" className="grid gap-3.5 md:grid-cols-2">
        {interruptores.map((a) => (
          <Ajuste key={a.key} a={a} cambiar={cambiar(a)} />
        ))}
      </ul>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
        <div className="flex flex-col gap-4 min-w-0">
          <PlazosSla
            f={f}
            actual={slaDesde((aj.datos ?? []).find((a) => a.key === CLAVE_SLA)?.value)}
            recargar={aj.recargar}
            moderacion={href('moderacion')}
          />

          <Tarjeta titulo="Términos y consentimientos">
            <p className="text-[10px] font-bold tracking-wider text-c2-muted uppercase">
              Versión vigente
            </p>
            {ter.datos == null ? (
              <p className="font-display text-[30px] leading-tight text-c2-muted mt-1">
                {ter.error ? 'Sin datos' : '...'}
              </p>
            ) : (
              <div
                className="flex flex-wrap items-center gap-2.5 mt-1"
                data-testid="version-terminos"
              >
                <span className="sr-only">Versión vigente de los Términos:</span>
                <span className="font-display text-[30px] leading-tight text-text-primary">
                  {ter.datos}
                </span>
                <ChipApp color={igual ? 'menta' : 'ambar'}>
                  {igual
                    ? 'Igual que esta versión de la app'
                    : `Esta versión de la app trae ${VERSIONES_LEGALES.terminos}`}
                </ChipApp>
              </div>
            )}
            <div className="flex gap-2.5 mt-4">
              <input
                aria-label="Nueva versión de los Términos"
                value={nueva}
                onChange={(e) => setNueva(e.target.value)}
                placeholder="Nueva versión: AAAA-MM-DD"
                className={CAMPO}
              />
              <button
                type="button"
                className={BOTON_VIOLETA}
                onClick={() => nueva.trim() && setConfirmar(true)}
              >
                Publicar
              </button>
            </div>
            <p className="text-xs text-text-secondary mt-3">
              Al publicar una versión nueva, la app vuelve a pedir que acepten los Términos.
            </p>
          </Tarjeta>
        </div>

        <Respuestas f={f} />
      </div>

      <Tarjeta titulo="Equipo" accion={<Ver to={href('usuarios')}>Usuarios</Ver>}>
        {equipo.length === 0 ? (
          <p className="text-sm text-text-secondary py-2">Nadie tiene rol de admin o moderador.</p>
        ) : (
          <ul className="grid gap-2.5 md:grid-cols-2" data-testid="equipo">
            {equipo.map((u) => {
              const nombre = u.full_name ?? u.username
              const admin = u.role === 'admin'
              return (
                <li key={u.id}>
                  <Link
                    to={href('usuarios', { usuario: u.id })}
                    data-testid={`miembro-${u.id}`}
                    className="flex items-center gap-3 rounded-2xl bg-c2-s2/80 border border-c2-linea/60 px-3.5 py-3 transition-colors hover:border-c2-violeta/60"
                  >
                    <span
                      className={`shrink-0 rounded-full ${admin ? 'p-[2px] bg-gradient-to-br from-c2-morado to-fuchsia-500' : ''}`}
                    >
                      <FotoAvatar nombre={nombre} url={u.avatar_url} tam={38} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-text-primary truncate">
                        {nombre}
                      </span>
                      <span className="block text-xs text-text-secondary truncate">
                        @{u.username}
                      </span>
                    </span>
                    {admin ? (
                      <span className="shrink-0 h-6 px-3 inline-flex items-center rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 text-[11px] font-bold text-white">
                        Administrador
                      </span>
                    ) : (
                      <ChipApp color="ambar">Moderador</ChipApp>
                    )}
                    <span className="text-c2-muted">
                      <Icono nombre="arrow_forward" tam={15} />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
        <p className="text-xs text-text-secondary mt-3">
          Los roles se asignan en Usuarios, desde la ficha de cada persona.
        </p>
      </Tarjeta>

      <Confirmar
        abierto={confirmar}
        peligro={false}
        titulo="Publicar nueva versión de los Términos"
        texto={`Todos los usuarios deberán aceptar la versión ${nueva} al abrir la app. Actualiza antes los textos en la app.`}
        confirmar="Publicar"
        onCerrar={() => setConfirmar(false)}
        onConfirmar={() => {
          void f.publicarTerminos(nueva.trim()).then(() => {
            setConfirmar(false)
            ter.recargar()
          })
        }}
      />
    </div>
  )
}

/** Horas para atender un caso segun su prioridad (app_settings.sla_horas_moderacion, 050). */
function PlazosSla({
  f,
  actual,
  recargar,
  moderacion,
}: {
  f: FuenteAdmin
  actual: SlaHoras
  recargar: () => void
  moderacion: string
}) {
  const [borrador, setBorrador] = useState<Record<string, string> | null>(null)
  const [fallo, setFallo] = useState<string | null>(null)
  const valores = borrador ?? Object.fromEntries(PRIORIDADES.map(([p]) => [p, String(actual[p])]))
  const guardar = () => {
    const sla = Object.fromEntries(PRIORIDADES.map(([p]) => [p, Number(valores[p])])) as SlaHoras
    const error = errorSla(sla)
    setFallo(error)
    if (error) return
    void f.guardarAjuste(CLAVE_SLA, sla).then(
      () => {
        setBorrador(null)
        recargar()
      },
      (e: Error) => setFallo(e.message)
    )
  }
  return (
    <Tarjeta titulo="Plazos de moderación" accion={<Ver to={moderacion}>Moderación</Ver>}>
      <p className="text-[13px] text-text-secondary -mt-1 mb-3">
        Horas para atender un caso según su prioridad. La prioridad sale del motivo del reporte y se
        puede cambiar en cada caso.
      </p>
      <div className="grid grid-cols-3 gap-2.5" data-testid="plazos-sla">
        {PRIORIDADES.map(([p, etiqueta]) => (
          <label
            key={p}
            className="min-w-0 rounded-2xl bg-c2-s2 border border-c2-linea/60 px-3 py-2.5 focus-within:border-c2-violeta"
          >
            <span className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
              <span className={`size-2 rounded-full ${COLOR_PRIORIDAD[p] ?? 'bg-c2-muted'}`} />
              {etiqueta}
            </span>
            <span className="flex items-baseline gap-1 mt-1">
              <input
                aria-label={`Horas prioridad ${p}`}
                inputMode="numeric"
                value={valores[p]}
                onChange={(e) => setBorrador({ ...valores, [p]: e.target.value })}
                className="w-full min-w-0 bg-transparent font-display text-[30px] leading-tight text-text-primary outline-none"
              />
              <span className="text-xs font-bold text-text-secondary">horas</span>
            </span>
          </label>
        ))}
      </div>
      {fallo && (
        <p role="alert" className={`${ALERTA} mt-2`}>
          {fallo}
        </p>
      )}
      <div className="flex items-center justify-between gap-3 mt-3">
        <span className="text-xs text-amber-300">
          {borrador !== null && 'Tienes cambios sin guardar'}
        </span>
        <button
          type="button"
          className={`${BOTON_VIOLETA} h-10`}
          onClick={guardar}
          disabled={borrador === null}
        >
          Guardar plazos
        </button>
      </div>
    </Tarjeta>
  )
}

/** Plantillas de respuesta para la nota de moderacion (respuestas_rapidas, 050). */
function Respuestas({ f }: { f: FuenteAdmin }) {
  const lista = useCarga<RespuestaRapida[]>(() => f.respuestasRapidas(), [f])
  const [edicion, setEdicion] = useState<RespuestaRapida | null>(null)
  const [fallo, setFallo] = useState<string | null>(null)
  const datos = lista.datos ?? []
  const hecho = () => {
    setEdicion(null)
    setFallo(null)
    lista.recargar()
  }
  const guardar = () => {
    if (!edicion) return
    if (!edicion.titulo.trim() || !edicion.texto.trim()) {
      setFallo('Escribe un título y un texto')
      return
    }
    void f.guardarRespuestaRapida(edicion).then(hecho, (e: Error) => setFallo(e.message))
  }
  return (
    <Tarjeta
      titulo="Respuestas rápidas"
      accion={`${datos.length} ${datos.length === 1 ? 'respuesta' : 'respuestas'}`}
    >
      <ul className="grid gap-2.5" data-testid="respuestas-rapidas">
        {datos.map((q) => {
          const elegida = edicion?.id === q.id && q.id != null
          return (
            <li
              key={q.id ?? q.titulo}
              aria-current={elegida}
              title="Editar la respuesta"
              className={`rounded-2xl bg-c2-s2/80 border px-3.5 py-3 cursor-pointer transition-colors ${
                elegida ? 'border-c2-violeta' : 'border-c2-linea/60 hover:border-c2-linea'
              }`}
              {...clicTeclado(() => setEdicion(q))}
            >
              <div className="flex items-center justify-between gap-2">
                <b className="min-w-0 truncate text-sm text-text-primary">{q.titulo}</b>
                <span
                  className="flex gap-1.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className={`${BOTON_CHICO} border-c2-linea text-text-primary hover:bg-c2-card`}
                    onClick={() => setEdicion(q)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className={`${BOTON_CHICO} border-rose-500/60 text-rose-400 hover:bg-rose-500/10`}
                    onClick={() =>
                      q.id &&
                      void f
                        .borrarRespuestaRapida(q.id)
                        .then(hecho, (e: Error) => setFallo(e.message))
                    }
                  >
                    Borrar
                  </button>
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-1.5 line-clamp-2">{q.texto}</p>
            </li>
          )
        })}
      </ul>
      {lista.error && <p className="text-xs text-text-secondary mt-2">{lista.error}</p>}
      {edicion ? (
        <div className="grid gap-2.5 mt-4" data-testid="editor-respuesta">
          <p className="text-[10px] font-bold tracking-wider text-c2-violeta uppercase">
            {edicion.id ? 'Editando' : 'Nueva respuesta'}
          </p>
          <input
            aria-label="Título de la respuesta"
            value={edicion.titulo}
            onChange={(e) => setEdicion({ ...edicion, titulo: e.target.value })}
            placeholder="Título"
            className={CAMPO}
          />
          <textarea
            aria-label="Texto de la respuesta"
            value={edicion.texto}
            onChange={(e) => setEdicion({ ...edicion, texto: e.target.value })}
            rows={3}
            className="w-full min-w-0 px-4 py-3 rounded-[18px] bg-c2-s2 border border-c2-linea text-sm text-text-primary placeholder:text-c2-muted outline-none focus:border-c2-violeta resize-y"
          />
          {fallo && (
            <p role="alert" className={ALERTA}>
              {fallo}
            </p>
          )}
          <div className="flex flex-wrap gap-2.5">
            <button type="button" className={`${BOTON_VIOLETA} h-10`} onClick={guardar}>
              Guardar respuesta
            </button>
            <button
              type="button"
              className={`${BOTON_BORDE} h-10`}
              onClick={() => setEdicion(null)}
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <>
          {fallo && (
            <p role="alert" className={`${ALERTA} mt-2`}>
              {fallo}
            </p>
          )}
          <button
            type="button"
            className={`${BOTON_BORDE} h-10 w-full mt-3`}
            onClick={() => setEdicion({ id: null, titulo: '', texto: '' })}
          >
            <Icono nombre="add" tam={18} />
            Nueva respuesta
          </button>
        </>
      )}
    </Tarjeta>
  )
}
