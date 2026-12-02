import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useEnlaces } from './enlaces'
import { VERSIONES_LEGALES } from '../../legal/api'
import { Avatar, Boton, Cabecera, Chip, Confirmar, Flecha, Interruptor, useCarga } from './kit'
import { clicTeclado } from './teclado'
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

/** Que hace cada interruptor conocido (los demas solo muestran su nombre). */
const AYUDA_AJUSTE: Record<string, string> = {
  mantenimiento: 'Muestra un aviso de mantenimiento y pausa el uso de la app.',
  registro_abierto: 'Permite que personas nuevas creen su cuenta.',
}

const etiquetaAjuste = (k: string) => {
  const t = k.replace(/_/g, ' ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

function Seccion({
  titulo,
  children,
  ancho,
}: {
  titulo: string
  children: ReactNode
  ancho?: boolean
}) {
  return (
    <section
      className="adm-card adm-pad"
      style={{ minWidth: 0, ...(ancho ? { gridColumn: '1 / -1' } : {}) }}
    >
      <h2 className="adm-h2" style={{ marginBottom: 12 }}>
        {titulo}
      </h2>
      {children}
    </section>
  )
}

/** Ajustes: interruptores de la app, version minima, terminos, equipo y notificaciones. */
export function Ajustes({ f }: { f: FuenteAdmin }) {
  const aj = useCarga<AjusteApp[]>(() => f.ajustes(), [f])
  const ter = useCarga<string | null>(() => f.versionTerminos(), [f])
  const us = useCarga(() => f.usuarios(), [f])
  const [nueva, setNueva] = useState('')
  const [v, setV] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const min = (aj.datos ?? []).find((a) => a.key === 'version_minima_android')?.value as
    string | undefined
  const equipo = (us.datos ?? []).filter((u) => u.role)
  const { href } = useEnlaces()
  return (
    <>
      <Cabecera kicker="Administración">Ajustes</Cabecera>
      <div className="adm-ajustes">
        <Seccion titulo="Ajustes de la app">
          <ul style={{ display: 'grid', gap: 6, listStyle: 'none' }}>
            {(aj.datos ?? [])
              .filter((a) => typeof a.value === 'boolean')
              .map((a) => (
                <li
                  key={a.key}
                  className="adm-fila adm-li-clic"
                  style={{ justifyContent: 'space-between', padding: '8px 0' }}
                  data-testid={`fila-ajuste-${a.key}`}
                  onClick={() => void f.guardarAjuste(a.key, !a.value).then(aj.recargar)}
                >
                  <span className="adm-grow">
                    <span style={{ fontWeight: 600, display: 'block' }}>
                      {etiquetaAjuste(a.key)}
                    </span>
                    {AYUDA_AJUSTE[a.key] && (
                      <span className="adm-t3" style={{ fontSize: 12, display: 'block' }}>
                        {AYUDA_AJUSTE[a.key]}
                      </span>
                    )}
                  </span>
                  <span className="adm-fila" style={{ gap: 8 }}>
                    <span className="adm-t3" style={{ fontSize: 12 }}>
                      {a.value === true ? 'Activado' : 'Desactivado'}
                    </span>
                    <Interruptor
                      activo={a.value === true}
                      etiqueta={a.key}
                      onCambio={() => void f.guardarAjuste(a.key, !a.value).then(aj.recargar)}
                    />
                  </span>
                </li>
              ))}
          </ul>
        </Seccion>

        <Seccion titulo="Versión mínima de Android">
          <p>
            Versión actual: <strong className="adm-num">{min ?? 'sin definir'}</strong>
          </p>
          <p className="adm-t2" style={{ fontSize: 13, margin: '6px 0 12px' }}>
            Los APK se publican con scripts/publicar-android.sh en el bucket app-releases
            (android/latest.json). Las apps por debajo de la versión mínima piden actualizar.
          </p>
          <div className="adm-fila">
            <input
              aria-label="Nueva versión mínima"
              value={v}
              onChange={(e) => setV(e.target.value)}
              placeholder="1.2.0"
              className="adm-input"
            />
            <Boton
              tipo="pri"
              onClick={() => {
                if (/^\d+\.\d+\.\d+$/.test(v))
                  void f.guardarAjuste('version_minima_android', v).then(aj.recargar)
              }}
            >
              Guardar
            </Boton>
          </div>
        </Seccion>

        <PlazosSla
          f={f}
          actual={slaDesde((aj.datos ?? []).find((a) => a.key === CLAVE_SLA)?.value)}
          recargar={aj.recargar}
        />
        <Respuestas f={f} />

        <Seccion titulo="Términos y consentimientos">
          <p data-testid="version-terminos">
            Versión vigente de los Términos:{' '}
            <strong className="adm-num">{ter.datos ?? '...'}</strong>
          </p>
          <p className="adm-t2" style={{ fontSize: 13, margin: '6px 0 12px' }}>
            Versión incluida en esta build: {VERSIONES_LEGALES.terminos}. Al publicar una versión
            nueva, las apps vuelven a pedir la aceptación.
          </p>
          <div className="adm-fila">
            <input
              aria-label="Nueva versión de los Términos"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              placeholder="AAAA-MM-DD"
              className="adm-input"
            />
            <Boton tipo="pri" onClick={() => nueva.trim() && setConfirmar(true)}>
              Publicar
            </Boton>
          </div>
        </Seccion>

        <Seccion titulo="Notificaciones push">
          <div data-testid="push-no-disponible">
            <Chip>No disponible</Chip>
            <p style={{ fontWeight: 700, margin: '10px 0 4px' }}>Envío de notificaciones push</p>
            <p className="adm-t2" style={{ fontSize: 13 }}>
              Runcity todavía no tiene un servicio de envío push (FCM o APNs) conectado al servidor.
              Cuando exista, desde aquí se podrán redactar avisos y elegir el público. Mientras
              tanto las notificaciones de la app son locales: recordatorios de eventos y estado de
              la carrera.
            </p>
          </div>
        </Seccion>

        <Seccion titulo="Versiones en uso">
          <Versiones f={f} />
        </Seccion>

        <Seccion titulo="Equipo (admin y moderador)" ancho>
          {equipo.length === 0 ? (
            <p className="adm-t2">Sin integrantes con rol todavía.</p>
          ) : (
            <ul
              style={{
                display: 'grid',
                gap: 8,
                listStyle: 'none',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              }}
              data-testid="equipo"
            >
              {equipo.map((u) => (
                <li key={u.id}>
                  <Link
                    to={href('usuarios', { usuario: u.id })}
                    className="adm-card-el adm-clic adm-fila"
                    style={{ padding: '10px 12px' }}
                    data-testid={`miembro-${u.id}`}
                  >
                    <Avatar nombre={u.full_name ?? u.username} />
                    <span className="adm-grow">
                      <span style={{ fontWeight: 700, display: 'block' }}>
                        {u.full_name ?? u.username}
                      </span>
                      <span className="adm-t3" style={{ fontSize: 12, display: 'block' }}>
                        @{u.username}
                      </span>
                    </span>
                    <Chip tono="info">{u.role === 'admin' ? 'Administrador' : 'Moderador'}</Chip>
                    <Flecha tam={14} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="adm-t3" style={{ fontSize: 12, marginTop: 10 }}>
            Asigna roles desde Usuarios, abriendo la ficha de cada persona (pulsa un integrante para
            ir a su ficha).
          </p>
        </Seccion>
      </div>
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
    </>
  )
}

function Versiones({ f }: { f: FuenteAdmin }) {
  const uso = useCarga(() => f.versionesEnUso(), [f])
  if (uso.error) return <p className="adm-t2">{uso.error}</p>
  if (!uso.datos) return <p className="adm-t2">Leyendo versiones…</p>
  if (uso.datos.length === 0) return <p className="adm-t2">Nadie abrió la app en los últimos 30 días.</p>
  return (
    <ul style={{ display: 'grid', gap: 8, listStyle: 'none' }}>
      {uso.datos.map((v) => (
        <li key={`${v.plataforma}-${v.version_name}`} className="adm-fila" style={{ justifyContent: 'space-between' }}>
          <span>
            <b>{v.version_name}</b>
            <span className="adm-t3" style={{ display: 'block', fontSize: 12 }}>
              {v.plataforma}
            </span>
          </span>
          <Chip tono="pri">{v.usuarios}</Chip>
        </li>
      ))}
    </ul>
  )
}

/** Horas para atender un caso segun su prioridad (app_settings.sla_horas_moderacion, 050). */
function PlazosSla({
  f,
  actual,
  recargar,
}: {
  f: FuenteAdmin
  actual: SlaHoras
  recargar: () => void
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
    <Seccion titulo="Plazos de moderación">
      <p className="adm-t2" style={{ fontSize: 13, marginBottom: 12 }}>
        Horas para atender un caso según su prioridad. La prioridad la decide el motivo al reportar
        y se puede cambiar en cada caso.
      </p>
      <div className="adm-fila" style={{ gap: 10 }} data-testid="plazos-sla">
        {PRIORIDADES.map(([p, etiqueta]) => (
          <label key={p} style={{ display: 'grid', gap: 4, fontSize: 13 }}>
            {etiqueta} (h)
            <input
              aria-label={`Horas prioridad ${p}`}
              inputMode="numeric"
              value={valores[p]}
              onChange={(e) => setBorrador({ ...valores, [p]: e.target.value })}
              className="adm-input"
              style={{ width: 80 }}
            />
          </label>
        ))}
      </div>
      {fallo && (
        <p role="alert" style={{ color: 'hsl(var(--peligro-texto))', fontSize: 13, marginTop: 8 }}>
          {fallo}
        </p>
      )}
      <div style={{ marginTop: 12 }}>
        <Boton tipo="pri" onClick={guardar} deshabilitado={borrador === null}>
          Guardar plazos
        </Boton>
      </div>
    </Seccion>
  )
}

/** Plantillas de respuesta para la nota de moderacion (respuestas_rapidas, 050). */
function Respuestas({ f }: { f: FuenteAdmin }) {
  const lista = useCarga<RespuestaRapida[]>(() => f.respuestasRapidas(), [f])
  const [edicion, setEdicion] = useState<RespuestaRapida | null>(null)
  const [fallo, setFallo] = useState<string | null>(null)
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
    <Seccion titulo="Respuestas rápidas">
      <ul
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          gap: 2,
          listStyle: 'none',
        }}
        data-testid="respuestas-rapidas"
      >
        {(lista.datos ?? []).map((q) => (
          <li
            key={q.id ?? q.titulo}
            className="adm-fila adm-li-clic"
            style={{ justifyContent: 'space-between', padding: '6px 0' }}
            aria-current={edicion?.id === q.id && q.id != null}
            title="Editar la respuesta"
            {...clicTeclado(() => setEdicion(q))}
          >
            <span className="adm-grow">
              <b>{q.titulo}</b>
              <span className="adm-t3 adm-ell" style={{ display: 'block', fontSize: 12 }}>
                {q.texto}
              </span>
            </span>
            <span
              className="adm-fila"
              style={{ gap: 6, flexShrink: 0 }}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              <Boton chico tipo="gho" onClick={() => setEdicion(q)}>
                Editar
              </Boton>
              <Boton
                chico
                tipo="gho"
                onClick={() =>
                  q.id &&
                  void f.borrarRespuestaRapida(q.id).then(hecho, (e: Error) => setFallo(e.message))
                }
              >
                Borrar
              </Boton>
            </span>
          </li>
        ))}
      </ul>
      {lista.error && (
        <p className="adm-t3" style={{ fontSize: 12 }}>
          {lista.error}
        </p>
      )}
      {edicion ? (
        <div style={{ display: 'grid', gap: 8, marginTop: 12 }} data-testid="editor-respuesta">
          <input
            aria-label="Título de la respuesta"
            value={edicion.titulo}
            onChange={(e) => setEdicion({ ...edicion, titulo: e.target.value })}
            placeholder="Título"
            className="adm-input"
          />
          <textarea
            aria-label="Texto de la respuesta"
            value={edicion.texto}
            onChange={(e) => setEdicion({ ...edicion, texto: e.target.value })}
            rows={3}
            className="adm-input"
          />
          {fallo && (
            <p role="alert" style={{ color: 'hsl(var(--peligro-texto))', fontSize: 13 }}>
              {fallo}
            </p>
          )}
          <div className="adm-fila" style={{ gap: 8 }}>
            <Boton tipo="pri" onClick={guardar}>
              Guardar respuesta
            </Boton>
            <Boton tipo="gho" onClick={() => setEdicion(null)}>
              Cancelar
            </Boton>
          </div>
        </div>
      ) : (
        <div style={{ marginTop: 12 }}>
          <Boton onClick={() => setEdicion({ id: null, titulo: '', texto: '' })}>
            Nueva respuesta
          </Boton>
        </div>
      )}
    </Seccion>
  )
}
