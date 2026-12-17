import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Boton, Dialogo, useCarga } from './kit'
import { ImagenesClub } from './ImagenesClub'
import {
  Campo,
  DIFICULTADES,
  ErrorFormulario,
  aLocal,
  deLocal,
  sinErrores,
  useGuardar,
  validarClub,
  validarEvento,
  validarPerfil,
  validarRuta,
  type Errores,
} from './crud'
import {
  errorPortada,
  type ClubAdmin,
  type EventoAdmin,
  type FuenteAdmin,
  type PerfilEditable,
  type RutaAdmin,
} from './fuente'

/*
 * Formularios del CRUD del panel. Validan al guardar (y despues en cada cambio), muestran el error
 * del servidor sin cerrar el dialogo y deshabilitan Guardar mientras se envia.
 */

/** Estado del formulario: se reinicia cada vez que se abre con otro registro. */
function useFormulario<T extends object>(inicial: T | null, validar: (v: T) => Errores) {
  const [v, setV] = useState<T | null>(inicial)
  const [intentado, setIntentado] = useState(false)
  const g = useGuardar()
  const { setError } = g
  useEffect(() => {
    setV(inicial)
    setIntentado(false)
    setError(null)
  }, [inicial, setError])
  const errores: Errores = v && intentado ? validar(v) : {}
  const poner = <K extends keyof T>(k: K, valor: T[K]) =>
    setV((x) => (x ? { ...x, [k]: valor } : x))
  const enviar = async (f: (v: T) => Promise<void>) => {
    setIntentado(true)
    if (!v || !sinErrores(validar(v))) return false
    return g.ejecutar(() => f(v))
  }
  return { v, poner, errores, enviar, guardando: g.guardando, error: g.error }
}

const numero = (t: string) => (t.trim() === '' ? undefined : Number(t.replace(',', '.')))

function Acciones({
  guardando,
  onCancelar,
  onGuardar,
}: {
  guardando: boolean
  onCancelar: () => void
  onGuardar: () => void
}) {
  return (
    <>
      <Boton onClick={onCancelar}>Cancelar</Boton>
      <Boton tipo="pri" onClick={onGuardar} deshabilitado={guardando} testId="guardar-formulario">
        {guardando ? 'Guardando...' : 'Guardar'}
      </Boton>
    </>
  )
}

export function EditorEvento({
  f,
  editando,
  setEditando,
  alGuardar,
}: {
  f: FuenteAdmin
  editando: Partial<EventoAdmin> | null
  setEditando: (e: Partial<EventoAdmin> | null) => void
  alGuardar: () => void
}) {
  const form = useFormulario<Partial<EventoAdmin>>(editando, validarEvento)
  const clubes = useCarga(() => f.clubes(), [f])
  const rutas = useCarga(() => f.rutas(), [f])
  const [subiendo, setSubiendo] = useState(false)
  const [errorFoto, setErrorFoto] = useState<string | null>(null)
  const archivo = useRef<HTMLInputElement>(null)
  const { v, poner, errores } = form
  useEffect(() => setErrorFoto(null), [editando])

  const elegirFoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const a = e.target.files?.[0]
    e.target.value = ''
    if (!a) return
    const motivo = errorPortada(a)
    if (motivo) return setErrorFoto(motivo)
    setErrorFoto(null)
    setSubiendo(true)
    try {
      poner('cover_url', await f.subirPortadaEvento(a))
    } catch (x) {
      setErrorFoto(x instanceof Error ? x.message : String(x))
    } finally {
      setSubiendo(false)
    }
  }

  const guardar = () =>
    void form
      .enviar((x) =>
        f.guardarEvento({
          ...x,
          title: (x.title ?? '').trim(),
          location: (x.location ?? '').trim(),
          description: (x.description ?? '').trim(),
          es_pagado: Boolean(x.es_pagado),
          precio: x.es_pagado ? x.precio : null,
          moneda: x.moneda ?? 'USD',
          is_official: Boolean(x.is_official),
          source_url: x.is_official ? (x.source_url ?? '').trim() || null : null,
        })
      )
      .then((ok) => ok && alGuardar())

  return (
    <Dialogo
      abierto={editando != null}
      titulo={editando?.id ? 'Editar evento' : 'Nuevo evento'}
      onCerrar={() => setEditando(null)}
      ancho={560}
      testId="formulario-evento"
      acciones={
        <Acciones
          guardando={form.guardando || subiendo}
          onCancelar={() => setEditando(null)}
          onGuardar={guardar}
        />
      }
    >
      {v && (
        <div className="adm-form">
          <p className="adm-t2 adm-form-nota">
            Los eventos publicados aparecen en la app para todos los corredores.
          </p>
          <div className="adm-portada-campo">
            <span className="adm-lbl">Portada (flyer)</span>
            <div className="adm-portada-caja" data-vacia={!v.cover_url}>
              {subiendo ? (
                <span
                  className="adm-skeleton adm-portada-skel"
                  data-testid="portada-subiendo"
                  aria-label="Subiendo portada"
                />
              ) : v.cover_url ? (
                <img src={v.cover_url} alt="Portada del evento" data-testid="portada-vista" />
              ) : (
                <span className="adm-t3">Sin portada: la tarjeta usa el diseño neón.</span>
              )}
            </div>
            <div className="adm-fila adm-envuelve" style={{ gap: 8 }}>
              <input
                ref={archivo}
                type="file"
                accept="image/jpeg,image/webp,image/png"
                aria-label="Archivo de portada"
                className="adm-oculto"
                onChange={(e) => void elegirFoto(e)}
                data-testid="portada-archivo"
              />
              <Boton chico onClick={() => archivo.current?.click()} deshabilitado={subiendo}>
                {v.cover_url ? 'Cambiar portada' : 'Subir portada'}
              </Boton>
              {v.cover_url && !subiendo && (
                <Boton chico tipo="gho" onClick={() => poner('cover_url', null)}>
                  Quitar portada
                </Boton>
              )}
              <span className="adm-t3" style={{ fontSize: 12 }}>
                JPG, WEBP o PNG hasta 3 MB.
              </span>
            </div>
            {errorFoto && (
              <p className="adm-campo-error" role="alert" data-testid="error-portada">
                {errorFoto}
              </p>
            )}
          </div>
          <Campo etiqueta="Título" error={errores.title}>
            {(p) => (
              <input
                {...p}
                className="adm-input"
                value={v.title ?? ''}
                maxLength={140}
                onChange={(e) => poner('title', e.target.value)}
              />
            )}
          </Campo>
          <Campo etiqueta="Descripción" error={errores.description}>
            {(p) => (
              <textarea
                {...p}
                className="adm-input adm-area"
                rows={3}
                value={v.description ?? ''}
                onChange={(e) => poner('description', e.target.value)}
              />
            )}
          </Campo>
          <div className="adm-form-2">
            <Campo etiqueta="Lugar" error={errores.location}>
              {(p) => (
                <input
                  {...p}
                  className="adm-input"
                  value={v.location ?? ''}
                  onChange={(e) => poner('location', e.target.value)}
                />
              )}
            </Campo>
            <Campo etiqueta="Fecha y hora" error={errores.starts_at}>
              {(p) => (
                <input
                  {...p}
                  type="datetime-local"
                  className="adm-input"
                  value={aLocal(v.starts_at)}
                  onChange={(e) => poner('starts_at', deLocal(e.target.value))}
                />
              )}
            </Campo>
            <Campo etiqueta="Distancia en km" error={errores.distance_km}>
              {(p) => (
                <input
                  {...p}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={500}
                  step={0.1}
                  className="adm-input"
                  value={v.distance_km ?? ''}
                  onChange={(e) => poner('distance_km', numero(e.target.value) ?? 0)}
                />
              )}
            </Campo>
            <Campo etiqueta="Cupo" error={errores.max_participants} ayuda="Vacío: sin límite.">
              {(p) => (
                <input
                  {...p}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={5000}
                  className="adm-input"
                  value={v.max_participants ?? ''}
                  onChange={(e) => poner('max_participants', numero(e.target.value) ?? null)}
                />
              )}
            </Campo>
            <Campo etiqueta="Club que organiza">
              {(p) => (
                <select
                  {...p}
                  className="adm-input"
                  value={v.club_id ?? ''}
                  onChange={(e) => poner('club_id', e.target.value || null)}
                >
                  <option value="">Runcity</option>
                  {(clubes.datos ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </Campo>
            <Campo etiqueta="Ruta">
              {(p) => (
                <select
                  {...p}
                  className="adm-input"
                  value={v.route_id ?? ''}
                  onChange={(e) => poner('route_id', e.target.value || null)}
                >
                  <option value="">Sin ruta</option>
                  {(rutas.datos ?? []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              )}
            </Campo>
          </div>
          <fieldset className="adm-precio" data-testid="evento-precio">
            <legend className="adm-lbl">Inscripción</legend>
            <div className="adm-seg" role="radiogroup" aria-label="Tipo de inscripción">
              {[
                { si: false, t: 'Gratis' },
                { si: true, t: 'Pagado' },
              ].map((o) => (
                <button
                  key={o.t}
                  type="button"
                  role="radio"
                  aria-checked={Boolean(v.es_pagado) === o.si}
                  onClick={() => {
                    poner('es_pagado', o.si)
                    if (!o.si) poner('precio', null)
                  }}
                >
                  {o.t}
                </button>
              ))}
            </div>
            {v.es_pagado && (
              <>
                <Campo
                  etiqueta="Precio en USD"
                  error={errores.precio}
                  ayuda="Los corredores adjuntan su comprobante y lo apruebas en Pagos."
                >
                  {(p) => (
                    <input
                      {...p}
                      type="number"
                      inputMode="decimal"
                      min={0.01}
                      step={0.01}
                      className="adm-input"
                      value={v.precio ?? ''}
                      onChange={(e) => poner('precio', numero(e.target.value) ?? null)}
                    />
                  )}
                </Campo>
                <p className="adm-lbl">Cuenta para transferir</p>
                <Campo etiqueta="Banco" error={errores.pago_banco}>
                  {(p) => (
                    <input
                      {...p}
                      className="adm-input"
                      placeholder="Banco de Loja"
                      maxLength={80}
                      value={v.pago_banco ?? ''}
                      onChange={(e) => poner('pago_banco', e.target.value)}
                    />
                  )}
                </Campo>
                <Campo etiqueta="Tipo de cuenta">
                  {(p) => (
                    <select
                      {...p}
                      className="adm-input"
                      value={v.pago_tipo_cuenta ?? ''}
                      onChange={(e) =>
                        poner(
                          'pago_tipo_cuenta',
                          (e.target.value || null) as EventoAdmin['pago_tipo_cuenta']
                        )
                      }
                    >
                      <option value="">Sin indicar</option>
                      <option value="ahorros">Ahorros</option>
                      <option value="corriente">Corriente</option>
                    </select>
                  )}
                </Campo>
                <Campo etiqueta="Número de cuenta" error={errores.pago_numero_cuenta}>
                  {(p) => (
                    <input
                      {...p}
                      className="adm-input"
                      inputMode="numeric"
                      value={v.pago_numero_cuenta ?? ''}
                      onChange={(e) => poner('pago_numero_cuenta', e.target.value)}
                    />
                  )}
                </Campo>
                <Campo etiqueta="A nombre de" error={errores.pago_titular}>
                  {(p) => (
                    <input
                      {...p}
                      className="adm-input"
                      maxLength={120}
                      value={v.pago_titular ?? ''}
                      onChange={(e) => poner('pago_titular', e.target.value)}
                    />
                  )}
                </Campo>
                <Campo etiqueta="Cédula o RUC" error={errores.pago_identificacion}>
                  {(p) => (
                    <input
                      {...p}
                      className="adm-input"
                      inputMode="numeric"
                      maxLength={13}
                      value={v.pago_identificacion ?? ''}
                      onChange={(e) => poner('pago_identificacion', e.target.value)}
                    />
                  )}
                </Campo>
                <Campo
                  etiqueta="Notas para pagar"
                  error={errores.pago_instrucciones}
                  ayuda="Opcional. El corredor las ve debajo de los datos de la cuenta."
                >
                  {(p) => (
                    <textarea
                      {...p}
                      rows={2}
                      className="adm-input adm-area"
                      placeholder="Por ejemplo: pon tu nombre en la descripción"
                      value={v.pago_instrucciones ?? ''}
                      onChange={(e) => poner('pago_instrucciones', e.target.value)}
                    />
                  )}
                </Campo>
              </>
            )}
          </fieldset>
          <label className="adm-check">
            <input
              type="checkbox"
              data-testid="evento-oficial"
              checked={Boolean(v.is_official)}
              onChange={(e) => {
                poner('is_official', e.target.checked)
                if (!e.target.checked) poner('source_url', null)
              }}
            />
            Evento oficial de Gacelas (sale primero en la app)
          </label>
          {v.is_official && (
            <Campo
              etiqueta="Publicación de Instagram"
              error={errores.source_url}
              ayuda="Opcional. El enlace del post del evento, para que lo abran desde la app."
            >
              {(p) => (
                <input
                  {...p}
                  type="url"
                  inputMode="url"
                  className="adm-input"
                  placeholder="https://www.instagram.com/p/…"
                  value={v.source_url ?? ''}
                  onChange={(e) => poner('source_url', e.target.value)}
                />
              )}
            </Campo>
          )}
          <label className="adm-check">
            <input
              type="checkbox"
              checked={Boolean(v.published)}
              onChange={(e) => poner('published', e.target.checked)}
            />
            Publicado en la app
          </label>
          <ErrorFormulario mensaje={form.error} />
        </div>
      )}
    </Dialogo>
  )
}

export function EditorRuta({
  f,
  editando,
  setEditando,
  alGuardar,
}: {
  f: FuenteAdmin
  editando: Partial<RutaAdmin> | null
  setEditando: (r: Partial<RutaAdmin> | null) => void
  alGuardar: () => void
}) {
  const form = useFormulario<Partial<RutaAdmin>>(editando, validarRuta)
  const { v, poner, errores } = form
  const guardar = () =>
    void form
      .enviar((x) =>
        f.guardarRuta({
          ...x,
          name: (x.name ?? '').trim(),
          description: (x.description ?? '').trim(),
          path: undefined,
        })
      )
      .then((ok) => ok && alGuardar())
  return (
    <Dialogo
      abierto={editando != null}
      titulo={editando?.id ? 'Editar ruta' : 'Nueva ruta'}
      onCerrar={() => setEditando(null)}
      ancho={520}
      testId="formulario-ruta"
      acciones={
        <Acciones
          guardando={form.guardando}
          onCancelar={() => setEditando(null)}
          onGuardar={guardar}
        />
      }
    >
      {v && (
        <div className="adm-form">
          {!editando?.id && (
            <p className="adm-t2 adm-form-nota">
              La ruta se crea sin trazado; el recorrido se dibuja desde la app o se importa.
            </p>
          )}
          <Campo etiqueta="Nombre" error={errores.name}>
            {(p) => (
              <input
                {...p}
                className="adm-input"
                value={v.name ?? ''}
                onChange={(e) => poner('name', e.target.value)}
              />
            )}
          </Campo>
          <div className="adm-form-2">
            <Campo etiqueta="Distancia en km" error={errores.distance_km}>
              {(p) => (
                <input
                  {...p}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={0.1}
                  className="adm-input"
                  value={v.distance_km ?? ''}
                  onChange={(e) => poner('distance_km', numero(e.target.value) as number)}
                />
              )}
            </Campo>
            <Campo etiqueta="Desnivel en m" error={errores.elevation_m}>
              {(p) => (
                <input
                  {...p}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  className="adm-input"
                  value={v.elevation_m ?? ''}
                  onChange={(e) => poner('elevation_m', numero(e.target.value) as number)}
                />
              )}
            </Campo>
            <Campo etiqueta="Dificultad" error={errores.difficulty}>
              {(p) => (
                <select
                  {...p}
                  className="adm-input"
                  value={v.difficulty ?? ''}
                  onChange={(e) => poner('difficulty', e.target.value)}
                >
                  <option value="">Elige</option>
                  {DIFICULTADES.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              )}
            </Campo>
          </div>
          <Campo etiqueta="Descripción" error={errores.description}>
            {(p) => (
              <textarea
                {...p}
                rows={3}
                className="adm-input adm-area"
                value={v.description ?? ''}
                onChange={(e) => poner('description', e.target.value)}
              />
            )}
          </Campo>
          <label className="adm-check">
            <input
              type="checkbox"
              checked={Boolean(v.is_official)}
              onChange={(e) => poner('is_official', e.target.checked)}
            />
            Ruta oficial de Runcity
          </label>
          <label className="adm-check">
            <input
              type="checkbox"
              checked={v.is_public !== false}
              onChange={(e) => poner('is_public', e.target.checked)}
            />
            Visible en la app (desmarcada queda archivada)
          </label>
          <ErrorFormulario mensaje={form.error} />
        </div>
      )}
    </Dialogo>
  )
}

export function EditorClub({
  f,
  editando,
  setEditando,
  alGuardar,
}: {
  f: FuenteAdmin
  editando: Partial<ClubAdmin> | null
  setEditando: (c: Partial<ClubAdmin> | null) => void
  alGuardar: () => void
}) {
  const form = useFormulario<Partial<ClubAdmin>>(editando, validarClub)
  const { v, poner, errores } = form
  const guardar = () =>
    void form
      .enviar((x) =>
        f.guardarClub({
          id: x.id,
          name: (x.name ?? '').trim(),
          description: (x.description ?? '').trim(),
          location: (x.location ?? '').trim(),
          city: (x.city ?? '').trim() || 'Loja',
          meeting_place: (x.meeting_place ?? '').trim(),
          frase: (x.frase ?? '').trim(),
          link_url: (x.link_url ?? '').trim(),
        })
      )
      .then((ok) => ok && alGuardar())
  return (
    <Dialogo
      abierto={editando != null}
      titulo={editando?.id ? 'Editar club' : 'Nuevo club'}
      onCerrar={() => setEditando(null)}
      ancho={520}
      testId="formulario-club"
      acciones={
        <Acciones
          guardando={form.guardando}
          onCancelar={() => setEditando(null)}
          onGuardar={guardar}
        />
      }
    >
      {v && (
        <div className="adm-form">
          <Campo etiqueta="Nombre" error={errores.name}>
            {(p) => (
              <input
                {...p}
                className="adm-input"
                value={v.name ?? ''}
                onChange={(e) => poner('name', e.target.value)}
              />
            )}
          </Campo>
          <Campo etiqueta="Descripción" error={errores.description}>
            {(p) => (
              <textarea
                {...p}
                rows={3}
                className="adm-input adm-area"
                value={v.description ?? ''}
                onChange={(e) => poner('description', e.target.value)}
              />
            )}
          </Campo>
          <div className="adm-form-2">
            <Campo etiqueta="Ciudad" error={errores.city}>
              {(p) => (
                <input
                  {...p}
                  className="adm-input"
                  value={v.city ?? ''}
                  placeholder="Loja"
                  onChange={(e) => poner('city', e.target.value)}
                />
              )}
            </Campo>
            <Campo etiqueta="Zona" error={errores.location}>
              {(p) => (
                <input
                  {...p}
                  className="adm-input"
                  value={v.location ?? ''}
                  onChange={(e) => poner('location', e.target.value)}
                />
              )}
            </Campo>
          </div>
          <Campo etiqueta="Punto de encuentro" error={errores.meeting_place}>
            {(p) => (
              <input
                {...p}
                className="adm-input"
                value={v.meeting_place ?? ''}
                onChange={(e) => poner('meeting_place', e.target.value)}
              />
            )}
          </Campo>
          <Campo etiqueta="Frase del club" error={errores.frase} ayuda="Aparece en su tarjeta.">
            {(p) => (
              <input
                {...p}
                maxLength={120}
                className="adm-input"
                placeholder="Corremos Loja juntos"
                value={v.frase ?? ''}
                onChange={(e) => poner('frase', e.target.value)}
              />
            )}
          </Campo>
          <Campo etiqueta="Enlace (web o Instagram)" error={errores.link_url}>
            {(p) => (
              <input
                {...p}
                type="url"
                inputMode="url"
                className="adm-input"
                placeholder="https://instagram.com/club"
                value={v.link_url ?? ''}
                onChange={(e) => poner('link_url', e.target.value)}
              />
            )}
          </Campo>
          {v.id ? (
            <ImagenesClub f={f} clubId={v.id} />
          ) : (
            <p className="adm-t3 adm-form-nota">Guarda el club para agregar imágenes.</p>
          )}
          <ErrorFormulario mensaje={form.error} />
        </div>
      )}
    </Dialogo>
  )
}

export function EditorPerfil({
  f,
  id,
  editando,
  setEditando,
  alGuardar,
}: {
  f: FuenteAdmin
  id: string | null
  editando: PerfilEditable | null
  setEditando: (p: PerfilEditable | null) => void
  alGuardar: () => void
}) {
  const form = useFormulario<PerfilEditable>(editando, validarPerfil)
  const { v, poner, errores } = form
  const guardar = () =>
    void form
      .enviar((x) => (id ? f.editarPerfil(id, x) : Promise.resolve()))
      .then((ok) => ok && alGuardar())
  return (
    <Dialogo
      abierto={editando != null}
      titulo="Editar perfil"
      onCerrar={() => setEditando(null)}
      ancho={500}
      testId="formulario-perfil"
      acciones={
        <Acciones
          guardando={form.guardando}
          onCancelar={() => setEditando(null)}
          onGuardar={guardar}
        />
      }
    >
      {v && (
        <div className="adm-form">
          <p className="adm-t2 adm-form-nota">
            Para corregir datos ofensivos o suplantaciones. La persona verá el cambio en su perfil.
          </p>
          <Campo etiqueta="Nombre de usuario" error={errores.username}>
            {(p) => (
              <input
                {...p}
                className="adm-input"
                value={v.username}
                autoCapitalize="none"
                onChange={(e) => poner('username', e.target.value.toLowerCase())}
              />
            )}
          </Campo>
          <Campo etiqueta="Nombre completo" error={errores.full_name}>
            {(p) => (
              <input
                {...p}
                className="adm-input"
                value={v.full_name ?? ''}
                onChange={(e) => poner('full_name', e.target.value)}
              />
            )}
          </Campo>
          <Campo etiqueta="Ubicación" error={errores.location}>
            {(p) => (
              <input
                {...p}
                className="adm-input"
                value={v.location ?? ''}
                onChange={(e) => poner('location', e.target.value)}
              />
            )}
          </Campo>
          <Campo etiqueta="Biografía" error={errores.bio}>
            {(p) => (
              <textarea
                {...p}
                rows={3}
                className="adm-input adm-area"
                value={v.bio ?? ''}
                onChange={(e) => poner('bio', e.target.value)}
              />
            )}
          </Campo>
          <Campo etiqueta="Frase del corredor" error={errores.frase} ayuda="Aparece en su tarjeta.">
            {(p) => (
              <input
                {...p}
                maxLength={120}
                className="adm-input"
                value={v.frase ?? ''}
                onChange={(e) => poner('frase', e.target.value)}
              />
            )}
          </Campo>
          <ErrorFormulario mensaje={form.error} />
        </div>
      )}
    </Dialogo>
  )
}
