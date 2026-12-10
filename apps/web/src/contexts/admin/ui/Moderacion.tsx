import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useEnlaces, useParamUrl } from './enlaces'
import {
  ESTADOS,
  motivoDe,
  estaAbierto,
  idCorto,
  nombreEstado,
  siguienteCaso,
  tonoEstado,
} from './casos'
import {
  Avatar,
  Boton,
  Cabecera,
  Chip,
  Confirmar,
  ErrorCarga,
  Flecha,
  PanelLateral,
  useAncho,
  Vacio,
  Icono,
  entero,
  haceCuanto,
  useCarga,
} from './kit'
import { MapaPunto } from './MapaAdmin'
import { clicTeclado } from './teclado'
import {
  PRIORIDADES,
  definicionTipo,
  estadoSla,
  ordenarPorSla,
  textoSla,
  tiposRegistrados,
  type Prioridad,
  type RespuestaRapida,
  type AccionModeracion,
  type EstadoReporte,
  type FuenteAdmin,
  type ReporteAdmin,
  type TipoReporte,
} from './fuente'

const HISTORIAL: Record<AccionModeracion, string> = {
  en_revision: 'Tomó el caso',
  resuelto: 'Resolvió',
  descartado: 'Descartó',
  reabierto: 'Reabrió',
  ocultar_contenido: 'Ocultó el contenido',
  suspender_usuario: 'Suspendió al autor',
  nota: 'Nota',
}

const etiquetaTipo = (t: TipoReporte) => definicionTipo(t).etiqueta

type Pendiente = { accion: AccionModeracion; titulo: string; texto: string; boton: string }

/** Moderacion: cola, caso seleccionado y acciones (tres columnas en escritorio). */
export function Moderacion({ f }: { f: FuenteAdmin }) {
  const { datos, error, recargar } = useCarga<ReporteAdmin[]>(
    () => f.reportes().then(ordenarPorSla),
    [f]
  )
  // Respuestas rapidas (050); si no cargan, la nota sigue siendo libre.
  const respuestas = useCarga<RespuestaRapida[]>(() => f.respuestasRapidas(), [f])
  const { state } = useLocation() as { state: { caso?: string } | null }
  const [params] = useSearchParams()
  const [casoUrl, setCasoUrl] = useParamUrl('caso')
  const ancho = useAncho()
  const casoInicial = casoUrl ?? state?.caso ?? null
  const estadoUrl = params.get('estado') as EstadoReporte | null
  const [filtro, setFiltro] = useState<EstadoReporte>(
    estadoUrl && ESTADOS.some(([s]) => s === estadoUrl) ? estadoUrl : 'pendiente'
  )
  const [tipo, setTipo] = useState<TipoReporte | null>(
    (params.get('tipo') as TipoReporte | null) ?? null
  )
  const prioridadUrl = params.get('prioridad') as Prioridad | null
  const [prio, setPrio] = useState<Prioridad | null>(
    prioridadUrl && PRIORIDADES.some(([p]) => p === prioridadUrl) ? prioridadUrl : null
  )
  const [elegido, setElegidoLocal] = useState<string | null>(casoInicial)
  const [nota, setNota] = useState('')
  const [porPrioridad, setPorPrioridad] = useState(false)
  const [oculto, setOculto] = useState(!ancho && !casoUrl)
  const [fallo, setFallo] = useState<string | null>(null)
  const [confirmar, setConfirmar] = useState<Pendiente | null>(null)
  const setElegido = (id: string | null) => {
    setElegidoLocal(id)
    setCasoUrl(id)
  }

  const todos = useMemo(() => datos ?? [], [datos])
  const enEstado = todos.filter((r) => r.status === filtro)
  const lista = enEstado.filter(
    (r) => (!tipo || r.target_type === tipo) && (!prio || r.prioridad === prio)
  )
  const tipos = [...new Set([...tiposRegistrados(), ...todos.map((r) => r.target_type)])]
  const cuenta = (s: EstadoReporte) => todos.filter((r) => r.status === s).length
  const cuentaTipo = (t: TipoReporte | null) =>
    enEstado.filter((r) => (!t || r.target_type === t) && (!prio || r.prioridad === prio)).length
  const cuentaPrio = (p: Prioridad) =>
    enEstado.filter((r) => r.prioridad === p && (!tipo || r.target_type === tipo)).length

  // Si el caso llegado desde otra pantalla esta en otro estado o fuera del filtro, se abre en
  // su lista.
  useEffect(() => {
    const llegado = casoInicial && todos.find((r) => r.id === casoInicial)
    if (!llegado) return
    setFiltro(llegado.status)
    if (tipo && llegado.target_type !== tipo) setTipo(null)
    if (prio && llegado.prioridad !== prio) setPrio(null)
    // Solo al cargar los datos por primera vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datos === null])

  /** Abre un caso aunque este en otro estado o fuera de los filtros actuales. */
  const abrir = (x: ReporteAdmin) => {
    setFiltro(x.status)
    if (tipo && x.target_type !== tipo) setTipo(null)
    if (prio && x.prioridad !== prio) setPrio(null)
    setElegido(x.id)
  }

  /** Filtra la cola desde las pastillas del detalle (tipo, estado o prioridad). */
  const filtrar = (cambio: {
    estado?: EstadoReporte
    tipo?: TipoReporte
    prioridad?: Prioridad
  }) => {
    if (cambio.estado) setFiltro(cambio.estado)
    if (cambio.tipo) setTipo(cambio.tipo)
    if (cambio.prioridad) setPrio(cambio.prioridad)
  }

  const actual = lista.find((r) => r.id === elegido) ?? lista[0] ?? null
  const siguiente = useMemo(() => siguienteCaso(todos), [todos])

  const hacer = (r: ReporteAdmin, a: AccionModeracion, texto = nota.trim()) => {
    setFallo(null)
    return f.moderar(r, a, texto).then(
      () => {
        setNota('')
        recargar()
      },
      (e: Error) => setFallo(e.message)
    )
  }

  const asignarme = async () => {
    if (!siguiente) return
    await hacer(siguiente, 'en_revision', '')
    setFiltro('en_revision')
    setElegido(siguiente.id)
  }

  const pedir = (r: ReporteAdmin, accion: AccionModeracion) => {
    const def = definicionTipo(r.target_type)
    const usuario = accion === 'suspender_usuario'
    setConfirmar({
      accion,
      titulo: usuario ? 'Suspender al autor' : (def.accionOcultar ?? 'Ocultar contenido'),
      texto: usuario
        ? 'La cuenta del autor queda suspendida y se avisa a quien reportó. Solo un administrador puede hacerlo.'
        : 'El contenido deja de verse para los demás y el caso se marca como resuelto.',
      boton: usuario ? 'Suspender cuenta' : (def.accionOcultar ?? 'Ocultar'),
    })
  }

  return (
    <>
      <Cabecera
        kicker="Cola de reportes"
        extra={ESTADOS.map(([s, t]) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={filtro === s}
            className={`adm-chip c-${filtro === s ? 'pri' : tonoEstado(s)}`}
            style={{
              cursor: 'pointer',
              border: filtro === s ? '1px solid hsl(var(--primario) / 0.5)' : 0,
            }}
            onClick={() => {
              setFiltro(s)
              setElegido(null)
            }}
          >
            {t} {cuenta(s)}
          </button>
        ))}
      >
        Moderación
      </Cabecera>
      <ErrorCarga mensaje={error} />
      <div
        className="adm-fila adm-envuelve"
        role="group"
        aria-label="Tipo de contenido"
        style={{ marginBottom: 14, gap: 6 }}
      >
        {[null, ...tipos].map((t) => (
          <button
            key={t ?? 'todos'}
            type="button"
            className="adm-chip c-neu"
            aria-pressed={tipo === t}
            title={`${cuentaTipo(t)} en esta lista`}
            onClick={() => {
              setTipo(t)
              setElegido(null)
            }}
          >
            {t ? etiquetaTipo(t) : 'Todo'}
          </button>
        ))}
        <span
          aria-hidden
          style={{ width: 1, height: 18, background: 'hsl(var(--borde-fuerte))', margin: '0 4px' }}
        />
        <span role="group" aria-label="Prioridad" className="adm-fila" style={{ gap: 6 }}>
          {PRIORIDADES.map(([p, etiqueta]) => (
            <button
              key={p}
              type="button"
              className={`adm-chip c-${prio === p ? 'pri' : TONO_PRIORIDAD[p]}`}
              aria-pressed={prio === p}
              data-testid={`filtro-prioridad-${p}`}
              onClick={() => {
                setPrio((x) => (x === p ? null : p))
                setElegido(null)
              }}
            >
              {etiqueta} {cuentaPrio(p)}
            </button>
          ))}
        </span>
      </div>

      <div className="adm-g2 adm-g-mod">
        <section className="adm-card adm-pad" aria-label="Cola" style={{ alignSelf: 'start' }}>
          <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <h2 className="adm-h2">Cola · {lista.length}</h2>
            <button
              type="button"
              className="adm-chip c-neu"
              aria-pressed={porPrioridad}
              onClick={() => setPorPrioridad((x) => !x)}
            >
              Por prioridad
            </button>
          </div>
          {lista.length === 0 ? (
            <Vacio
              titulo="No hay reportes en esta lista"
              texto="Cambia el estado, el tipo o la prioridad para ver otros casos."
            />
          ) : (
            <ul
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr)',
                gap: 8,
                listStyle: 'none',
              }}
            >
              {(porPrioridad
                ? [...lista].sort(
                    (a, b) => prioridadOrden(a.prioridad) - prioridadOrden(b.prioridad)
                  )
                : lista
              ).map((r, i, arr) => (
                <li key={r.id}>
                  {porPrioridad && arr[i - 1]?.prioridad !== r.prioridad && (
                    <p className="adm-lbl" style={{ marginTop: i ? 10 : 0 }}>
                      {r.prioridad === 'alta' ? 'Alta' : r.prioridad === 'media' ? 'Media' : 'Baja'}
                    </p>
                  )}
                  <button
                    type="button"
                    className={`adm-caso c-${tonoEstado(r.status)}`}
                    aria-current={actual?.id === r.id}
                    onClick={() => {
                      setOculto(false)
                      setElegido(r.id)
                    }}
                    data-testid={`reporte-${r.id}`}
                  >
                    <span
                      className="adm-fila"
                      style={{ justifyContent: 'space-between', fontSize: 12 }}
                    >
                      <span className="adm-fila" style={{ gap: 8 }}>
                        <span className="adm-t3 adm-caso-id" style={{ fontWeight: 700 }}>
                          {idCorto(r)}
                        </span>
                        <Chip>{etiquetaTipo(r.target_type)}</Chip>
                        <ChipSla r={r} />
                      </span>
                      <span className="adm-t3">{haceCuanto(r.created_at)}</span>
                    </span>
                    <span
                      className="adm-ell"
                      style={{ display: 'block', fontWeight: 700, marginTop: 6 }}
                    >
                      {r.resumen}
                    </span>
                    <span className="adm-t3" style={{ display: 'block', fontSize: 12 }}>
                      {motivoDe(r)} · {r.total_reportes}{' '}
                      {r.total_reportes === 1 ? 'reporte' : 'reportes'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {actual ? (
          <PanelLateral
            abierto={!oculto}
            anclado={ancho}
            titulo={actual.resumen}
            onCerrar={() => setOculto(true)}
            testId="detalle-caso"
          >
            <Detalle r={actual} cola={todos} filtrar={filtrar} elegir={abrir} f={f} />
            <Acciones
              r={actual}
              nota={nota}
              setNota={setNota}
              respuestas={respuestas.datos ?? []}
              prioridad={(p) =>
                f.cambiarPrioridad(actual, p).then(recargar, (e: Error) => setFallo(e.message))
              }
              fallo={fallo}
              hacer={hacer}
              pedir={pedir}
              siguiente={siguiente}
              asignarme={asignarme}
            />
          </PanelLateral>
        ) : (
          <section className="adm-card adm-pad">
            <Vacio
              titulo="Sin caso seleccionado"
              texto="Elige un reporte de la cola para ver su detalle y las acciones."
            />
            {siguiente && (
              <div style={{ marginTop: 12 }}>
                <Boton tipo="pri" onClick={() => void asignarme()}>
                  Asignarme el siguiente caso
                </Boton>
              </div>
            )}
          </section>
        )}
      </div>

      <Confirmar
        abierto={confirmar != null && actual != null}
        titulo={confirmar?.titulo ?? ''}
        texto={confirmar?.texto ?? ''}
        confirmar={confirmar?.boton ?? ''}
        onCerrar={() => setConfirmar(null)}
        onConfirmar={() => {
          if (confirmar && actual) void hacer(actual, confirmar.accion)
          setConfirmar(null)
        }}
      />
    </>
  )
}

const prioridadOrden = (p: string | null | undefined) => (p === 'alta' ? 0 : p === 'media' ? 1 : 2)

function Detalle({
  r,
  cola,
  filtrar,
  elegir,
  f,
}: {
  r: ReporteAdmin
  cola: ReporteAdmin[]
  filtrar: (c: { estado?: EstadoReporte; tipo?: TipoReporte; prioridad?: Prioridad }) => void
  elegir: (x: ReporteAdmin) => void
  f: FuenteAdmin
}) {
  const [abierto, setAbierto] = useState(true)
  const { href } = useEnlaces()
  // Otros casos abiertos del mismo tipo, para saltar entre ellos sin volver a la cola.
  const relacionados = cola
    .filter((x) => x.id !== r.id && x.target_type === r.target_type && estaAbierto(x))
    .slice(0, 3)
  const sla = estadoSla(r)
  return (
    <section aria-label="Detalle del caso">
      <div className="adm-fila adm-envuelve" style={{ marginBottom: 10 }}>
        <button
          type="button"
          className="adm-chip c-pri adm-clic"
          title="Filtrar la cola por este tipo"
          aria-label={`Filtrar la cola por tipo ${etiquetaTipo(r.target_type)}`}
          onClick={() => filtrar({ tipo: r.target_type })}
        >
          {etiquetaTipo(r.target_type)}
        </button>
        <Chip tono="bad">{motivoDe(r)}</Chip>
        <button
          type="button"
          className={`adm-chip c-${tonoEstado(r.status)} adm-clic`}
          title="Ver los casos en este estado"
          aria-label={`Ver los casos en estado ${nombreEstado(r.status)}`}
          onClick={() => filtrar({ estado: r.status })}
        >
          {nombreEstado(r.status)}
        </button>
        {r.total_reportes > 1 && <Chip tono="ok">{r.total_reportes} reportes</Chip>}
        {r.prioridad && (
          <button
            type="button"
            className={`adm-chip c-${TONO_PRIORIDAD[r.prioridad]} adm-clic`}
            title="Filtrar la cola por esta prioridad"
            aria-label={`Filtrar la cola por prioridad ${r.prioridad}`}
            onClick={() => r.prioridad && filtrar({ prioridad: r.prioridad })}
          >
            Prioridad {r.prioridad}
          </button>
        )}
        <ChipSla r={r} />
      </div>
      <h2 className="adm-disp" style={{ fontSize: 30 }}>
        {r.resumen}
      </h2>
      <div className="adm-cita" style={{ margin: '16px 0' }}>
        <p className="adm-lbl" style={{ color: 'hsl(var(--primario-texto))' }}>
          Reporte
        </p>
        <p style={{ fontSize: 15, marginTop: 4 }}>
          {r.detail ? `\u201C${r.detail}\u201D` : 'Sin detalle'}
        </p>
      </div>
      <div className="adm-ficha-datos" style={{ marginBottom: 14 }} data-testid="ficha-caso">
        <div>
          <p className="adm-lbl">Caso</p>
          <p>{idCorto(r)}</p>
        </div>
        <div>
          <p className="adm-lbl">Recibido</p>
          <p>
            {new Date(r.created_at).toLocaleString('es-EC', {
              dateStyle: 'short',
              timeStyle: 'short',
            })}
          </p>
        </div>
        <div>
          <p className="adm-lbl">Plazo</p>
          <p>
            {sla
              ? textoSla(sla)
              : r.vence_en
                ? new Date(r.vence_en).toLocaleString('es-EC', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })
                : 'Sin plazo'}
          </p>
        </div>
        <div>
          <p className="adm-lbl">Reportes</p>
          <p>
            {entero(r.total_reportes)} {r.total_reportes === 1 ? 'persona' : 'personas'}
          </p>
        </div>
      </div>
      <div className="adm-fila" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Link
          to={href('usuarios', { buscar: r.reportante || undefined })}
          className="adm-fila adm-li-clic"
          style={{ color: 'inherit', textDecoration: 'none', padding: '6px 0' }}
          title="Buscar a quien reportó en Usuarios"
          data-testid="enlace-reportante"
        >
          <Avatar nombre={r.reportante || 'Anónimo'} />
          <span>
            <span style={{ display: 'block', fontWeight: 700, fontSize: 14 }}>
              {r.reportante || 'Sin nombre'}
            </span>
            <span className="adm-t3" style={{ display: 'block', fontSize: 12 }}>
              Reportó {haceCuanto(r.created_at)}
            </span>
          </span>
        </Link>
        {r.target_type === 'usuario' && (
          <Link
            to={href('usuarios', { usuario: r.target_id })}
            className="adm-btn adm-b-sec sm"
            style={{ textDecoration: 'none' }}
            data-testid="enlace-usuario-reportado"
          >
            <Icono nombre="person" tam={16} />
            Ver ficha del usuario
          </Link>
        )}
      </div>
      {r.acciones.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <button
            type="button"
            onClick={() => setAbierto((x) => !x)}
            aria-expanded={abierto}
            className="adm-fila"
            style={{
              background: 'none',
              border: 0,
              color: 'hsl(var(--primario-texto))',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
              padding: 0,
            }}
          >
            <Icono nombre={abierto ? 'expand_less' : 'expand_more'} tam={18} />
            Historial ({r.acciones.length})
          </button>
          {abierto && (
            <ol
              data-testid="historial"
              style={{
                marginTop: 8,
                paddingLeft: 12,
                borderLeft: '2px solid hsl(var(--borde))',
                listStyle: 'none',
                display: 'grid',
                gap: 6,
              }}
            >
              {r.acciones.map((h, i) => (
                <li key={i} className="adm-t2" style={{ fontSize: 13 }}>
                  <strong style={{ color: 'hsl(var(--texto))' }}>
                    {h.moderador || 'Moderación'}
                  </strong>{' '}
                  {HISTORIAL[h.accion] ?? h.accion}
                  {h.nota ? `: ${h.nota}` : ''}{' '}
                  <span className="adm-t3">({new Date(h.fecha).toLocaleString('es-EC')})</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      {relacionados.length > 0 && (
        <div style={{ marginTop: 18 }} data-testid="casos-relacionados">
          <p className="adm-lbl" style={{ marginBottom: 6 }}>
            Otros casos abiertos de {etiquetaTipo(r.target_type).toLowerCase()}
          </p>
          <ul className="adm-lista">
            {relacionados.map((x) => (
              <li key={x.id} className="adm-li-clic" {...clicTeclado(() => elegir(x))}>
                <span className="adm-t3" style={{ fontWeight: 700, fontSize: 12 }}>
                  {idCorto(x)}
                </span>
                <span className="adm-grow adm-ell" style={{ fontSize: 13.5, fontWeight: 600 }}>
                  {x.resumen}
                </span>
                <span className="adm-t3" style={{ fontSize: 12 }}>
                  {haceCuanto(x.created_at)}
                </span>
                <Flecha tam={14} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <LugarReporte f={f} r={r} />
    </section>
  )
}

function LugarReporte({ f, r }: { f: FuenteAdmin; r: ReporteAdmin }) {
  const vivo = useCarga(() => f.enVivo(), [f])
  if (r.target_type !== 'incidente')
    return <Vacio titulo="Sin lugar" texto="Este reporte no trae coordenadas." />
  const inc = vivo.datos?.incidentes.find((i) => i.id === r.target_id)
  if (!inc)
    return <Vacio titulo="Sin lugar en el mapa" texto="No hay una posición para este incidente." />
  return (
    <div style={{ marginTop: 14, display: 'grid', gap: 8 }}>
      {inc.foto ? (
        <img src={inc.foto} alt="Foto del reporte" style={{ width: '100%', borderRadius: 10 }} />
      ) : (
        <Vacio titulo="Sin fotos" texto="El reporte no incluye fotos." />
      )}
      <MapaPunto lat={inc.lat} lng={inc.lng} etiqueta="Lugar del reporte" />
    </div>
  )
}

function Acciones({
  r,
  nota,
  setNota,
  respuestas,
  prioridad,
  fallo,
  hacer,
  pedir,
  siguiente,
  asignarme,
}: {
  r: ReporteAdmin
  nota: string
  setNota: (n: string) => void
  respuestas: RespuestaRapida[]
  prioridad: (p: Prioridad) => Promise<void>
  fallo: string | null
  hacer: (r: ReporteAdmin, a: AccionModeracion) => Promise<void>
  pedir: (r: ReporteAdmin, a: AccionModeracion) => void
  siguiente: ReporteAdmin | null
  asignarme: () => Promise<void>
}) {
  const def = definicionTipo(r.target_type)
  const incidente = r.target_type === 'incidente'
  const abierto = estaAbierto(r)
  return (
    <aside
      className="adm-card adm-pad adm-hero adm-cut"
      aria-label="Acciones"
      style={{ alignSelf: 'start', display: 'flex', flexDirection: 'column', gap: 10 }}
    >
      <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
        <h2 className="adm-h2">Decidir</h2>
        <span className="adm-t2" style={{ fontSize: 11.5 }}>
          Se avisa a quien reportó
        </span>
      </div>
      {abierto && r.prioridad && (
        <div className="adm-fila adm-envuelve" role="group" aria-label="Prioridad del caso">
          <span className="adm-lbl">Prioridad</span>
          {PRIORIDADES.map(([p, etiqueta]) => (
            <button
              key={p}
              type="button"
              className="adm-chip c-neu"
              aria-pressed={r.prioridad === p}
              onClick={() => r.prioridad !== p && void prioridad(p)}
              data-testid={`prioridad-${p}`}
            >
              {etiqueta}
            </button>
          ))}
        </div>
      )}
      {respuestas.length > 0 && (
        <div className="adm-fila adm-envuelve" role="group" aria-label="Respuestas rápidas">
          {respuestas.map((q) => (
            <button
              key={q.id ?? q.titulo}
              type="button"
              className="adm-chip c-neu"
              title={q.texto}
              onClick={() => setNota(q.texto)}
              data-testid="respuesta-rapida"
            >
              {q.titulo}
            </button>
          ))}
        </div>
      )}
      <input
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        placeholder="Nota para el historial y el reportante"
        aria-label="Nota de moderación"
        className="adm-input"
      />
      {abierto ? (
        <>
          {r.status === 'pendiente' && (
            <Boton completo onClick={() => void hacer(r, 'en_revision')}>
              Revisar
            </Boton>
          )}
          {incidente ? (
            <Boton tipo="ok" completo onClick={() => void hacer(r, 'descartado')}>
              Verificar incidente
            </Boton>
          ) : (
            <Boton completo onClick={() => void hacer(r, 'descartado')}>
              Descartar
            </Boton>
          )}
          {def.accionOcultar && (
            <Boton
              tipo="bad"
              completo
              onClick={() =>
                pedir(r, r.target_type === 'usuario' ? 'suspender_usuario' : 'ocultar_contenido')
              }
            >
              {def.accionOcultar}
            </Boton>
          )}
          {r.target_type !== 'usuario' && (
            <Boton completo onClick={() => pedir(r, 'suspender_usuario')}>
              Suspender autor
            </Boton>
          )}
        </>
      ) : (
        <Boton completo onClick={() => void hacer(r, 'reabierto')}>
          Reabrir
        </Boton>
      )}
      {nota.trim() && (
        <Boton tipo="gho" completo onClick={() => void hacer(r, 'nota')}>
          Solo nota
        </Boton>
      )}
      {incidente && abierto && (
        <p className="adm-t3" style={{ fontSize: 12 }}>
          Verificar deja el incidente visible en el mapa; rechazarlo lo quita del índice de
          seguridad.
        </p>
      )}
      {fallo && (
        <p role="alert" style={{ fontSize: 13, color: 'hsl(var(--peligro-texto))' }}>
          {fallo}
        </p>
      )}
      <div className="adm-card-el" style={{ padding: 14, marginTop: 'auto' }}>
        <Chip tono="pri">Nuevo</Chip>
        <p style={{ fontWeight: 700, margin: '8px 0 4px' }}>Asignarme el siguiente caso</p>
        <p className="adm-t3" style={{ fontSize: 12, marginBottom: 10 }}>
          Toma el caso pendiente más antiguo y queda en tu historial.
        </p>
        <Boton
          chico
          completo
          deshabilitado={!siguiente}
          onClick={() => void asignarme()}
          testId="asignarme-siguiente"
        >
          {siguiente ? `Tomar ${idCorto(siguiente)}` : 'Sin casos pendientes'}
        </Boton>
      </div>
    </aside>
  )
}

const TONO_PRIORIDAD: Record<Prioridad, 'bad' | 'warn' | 'info'> = {
  alta: 'bad',
  media: 'warn',
  baja: 'info',
}

/** Plazo del caso: vencido, por vencer o en plazo (sin chip si esta cerrado o sin plazo). */
function ChipSla({ r }: { r: ReporteAdmin }) {
  const e = estadoSla(r)
  if (!e) return null
  const tono = e.tipo === 'vencido' ? 'bad' : e.tipo === 'por_vencer' ? 'warn' : 'ok'
  return (
    <span data-testid={`sla-${r.id}`}>
      <Chip tono={tono}>{textoSla(e)}</Chip>
    </span>
  )
}
