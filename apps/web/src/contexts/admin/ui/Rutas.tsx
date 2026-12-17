import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MiniMapa } from '../../../shared/ui/Visual'
import type { Nivel } from '../../seguridad'
import { MapaTrazo } from './MapaAdmin'
import { useEnlaces, useParamUrl } from './enlaces'
import {
  Confirmar,
  ErrorCarga,
  FotoAvatar,
  Icono,
  decimal1,
  entero,
  haceCuanto,
  useAncho,
  useCarga,
} from './kit'
import { enDias, hoyISO, urlImagen } from './contenido'
import { useNivelSeguridad } from './seguridadRuta'
import { FichaPanel, type Seleccion } from './Fichas'
import { EditorRuta } from './editores'
import { CargandoLista, Paginador, useDeshacer, usePagina } from './crud'
import { BOTON_BLANCO, BOTON_BORDE, BOTON_VIOLETA, type ColorPunto } from './estiloApp'
import { ChipApp } from './ChipApp'
import type { FuenteAdmin, RutaAdmin } from './fuente'

/*
 * Rutas con el estilo de la app de usuario: cada ruta como una tarjeta con su trazado sobre el
 * mapa, oficial o comunitaria y su dificultad, los filtros en pastillas con su cuenta y la ruta
 * elegida al lado (en pantallas anchas) o a pantalla completa con Editar, Archivar y Eliminar
 * abajo (en el telefono). Todo en Tailwind con los tokens c2.
 */

type Filtro = 'todas' | 'oficiales' | 'comunitarias' | 'archivadas'
type Ficha = Awaited<ReturnType<FuenteAdmin['rutaFicha']>>

const FILTROS: [Filtro, string, string | null][] = [
  ['todas', 'Todas', null],
  ['oficiales', 'Oficiales', 'bg-c2-menta'],
  ['comunitarias', 'Comunitarias', 'bg-c2-morado'],
  ['archivadas', 'Archivadas', 'bg-amber-300'],
]

const PUNTO_DIFICULTAD: Record<string, string> = {
  Fácil: 'bg-c2-menta',
  Moderado: 'bg-alerta',
  Difícil: 'bg-rosa',
}

const SEGURIDAD: Record<Nivel, [ColorPunto, string]> = {
  bajo: ['menta', 'Seguridad buena'],
  medio: ['ambar', 'Seguridad media'],
  alto: ['peligro', 'Seguridad baja'],
}

const BOTON_ELIMINAR =
  'shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full border border-rose-500/70 bg-rose-500/10 text-rose-400 transition-colors hover:bg-rose-500/20 active:scale-[0.98]'

const pasa = (r: RutaAdmin, k: Filtro) =>
  k === 'archivadas'
    ? r.is_public === false
    : k === 'oficiales'
      ? r.is_official
      : k === 'comunitarias'
        ? !r.is_official
        : true

/** Rutas: resumen, filtros, tarjetas con el trazado y la ficha de la ruta elegida. */
export function Rutas({ f }: { f: FuenteAdmin }) {
  const [params] = useSearchParams()
  const ancho = useAncho()
  const rutas = useCarga<RutaAdmin[]>(() => f.rutas(), [f])
  const uso = useCarga(() => f.estadisticas(enDias(-89), hoyISO()), [f])
  const [buscar, setBuscar] = useState(params.get('buscar') ?? '')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [elegida, setElegida] = useParamUrl('ruta')
  const [abierta, setAbierta] = useState(Boolean(elegida))
  const [borrar, setBorrar] = useState<RutaAdmin | null>(null)
  const [persona, setPersona] = useState<Seleccion>(null)
  const [editando, setEditando] = useState<Partial<RutaAdmin> | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const borrado = useDeshacer(rutas.recargar)
  const cerrar = useCallback(() => setAbierta(false), [])
  const archivar = (r: RutaAdmin) => {
    setErrorAccion(null)
    void f
      .guardarRuta({ id: r.id, name: r.name, is_public: r.is_public === false })
      .then(rutas.recargar, (x: Error) => setErrorAccion('No se pudo archivar: ' + x.message))
  }

  const usos = useMemo(
    () => new Map((uso.datos?.rutas_top ?? []).map((r) => [r.id, r] as const)),
    [uso.datos]
  )
  // Sin memo: el modo demo cambia la lista en el mismo arreglo al crear una ruta.
  const todas = (rutas.datos ?? []).filter((r) => r.id !== borrado.oculto)
  const oficiales = todas.filter((r) => r.is_official).length
  const recorridos = [...usos.values()].reduce((a, r) => a + r.corridas, 0)
  const lista = useMemo(
    () =>
      todas
        .filter((r) => pasa(r, filtro))
        .filter((r) => r.name.toLowerCase().includes(buscar.trim().toLowerCase()))
        .sort(
          (a, b) =>
            (usos.get(b.id)?.corridas ?? 0) - (usos.get(a.id)?.corridas ?? 0) ||
            a.name.localeCompare(b.name)
        ),
    [todas, usos, buscar, filtro]
  )
  const pag = usePagina(lista, 12, [filtro, buscar])
  // En escritorio la ficha nunca nace vacia: sin eleccion se muestra la ruta mas corrida.
  const actual = todas.find((r) => r.id === elegida) ?? (ancho ? (lista[0] ?? null) : null) ?? null
  const verFicha = actual != null && (ancho || abierta)
  const pantalla = !ancho

  return (
    <div className="flex flex-col gap-5" data-testid="pantalla-rutas">
      <p className="text-[14px] text-text-secondary">
        {rutas.datos ? (
          <>
            {entero(todas.length)} {todas.length === 1 ? 'ruta' : 'rutas'} · {entero(oficiales)}{' '}
            {oficiales === 1 ? 'oficial' : 'oficiales'}
            {uso.datos && <> · {entero(recorridos)} recorridos en 90 días</>}
          </>
        ) : (
          'Cargando rutas…'
        )}
      </p>

      <ErrorCarga mensaje={rutas.error} />
      {errorAccion && (
        <p
          role="alert"
          className="px-4 py-3 rounded-2xl border border-rose-500/50 bg-rose-500/10 text-[14px] text-rose-300"
        >
          {errorAccion}
        </p>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <label className="flex items-center gap-2.5 h-11 px-4 rounded-full bg-c2-card border border-c2-linea/70 text-c2-muted lg:w-[260px] focus-within:border-c2-morado/70">
          <Icono nombre="search" tam={18} />
          <input
            aria-label="Buscar rutas"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            placeholder="Buscar ruta"
            className="flex-1 min-w-0 bg-transparent border-0 outline-none text-[14px] text-text-primary placeholder:text-c2-muted"
          />
        </label>
        <div
          role="group"
          aria-label="Filtrar rutas"
          className="flex gap-2 overflow-x-auto pb-1 -mb-1 [scrollbar-width:none] lg:flex-1"
        >
          {FILTROS.map(([k, t, punto]) => {
            const n = rutas.datos ? todas.filter((r) => pasa(r, k)).length : null
            const activo = filtro === k
            return (
              <button
                key={k}
                type="button"
                aria-pressed={activo}
                title={`Mostrar: ${t.toLowerCase()}`}
                onClick={() => setFiltro(k)}
                className={`shrink-0 inline-flex items-center gap-2 h-10 px-4 rounded-full text-[13px] font-bold border transition-colors ${
                  activo
                    ? 'bg-white text-[#28164f] border-white'
                    : 'bg-c2-card text-text-primary border-c2-linea/70 hover:bg-c2-s2'
                }`}
              >
                {punto && <span aria-hidden className={`w-2 h-2 rounded-full ${punto}`} />}
                {t}
                {n != null && (
                  <span
                    aria-hidden
                    className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] leading-5 text-center ${
                      activo ? 'bg-c2-morado text-white' : 'bg-c2-s2 text-text-secondary'
                    }`}
                  >
                    {entero(n)}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className={`${BOTON_VIOLETA} shrink-0`}
          onClick={() =>
            setEditando({
              name: '',
              difficulty: 'Fácil',
              elevation_m: 0,
              is_public: true,
              is_official: false,
            })
          }
        >
          <Icono nombre="add" tam={20} />
          Crear ruta
        </button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px] items-start">
        <section aria-label="Rutas" className="min-w-0 flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[17px] font-bold text-text-primary">
              {filtro === 'todas'
                ? 'Todas las rutas'
                : filtro === 'oficiales'
                  ? 'Rutas oficiales'
                  : filtro === 'archivadas'
                    ? 'Rutas archivadas'
                    : 'Rutas comunitarias'}{' '}
              · {entero(lista.length)}
            </h2>
            <span className="text-[12px] text-c2-muted">Más corridas primero</span>
          </div>
          {!rutas.datos && !rutas.error ? (
            <CargandoLista etiqueta="Cargando rutas" />
          ) : lista.length === 0 && rutas.datos ? (
            <div className="p-8 rounded-[20px] bg-c2-card border border-c2-linea/60 text-center">
              <p className="font-bold text-text-primary">
                {buscar ? 'Ninguna ruta coincide' : 'Aún no hay rutas'}
              </p>
              <p className="mt-1 text-[13px] text-c2-muted">
                {buscar ? 'Prueba con otro nombre.' : 'Las rutas aparecerán aquí.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2" data-testid="rutas-lista">
              {pag.visibles.map((r) => (
                <TarjetaRuta
                  key={r.id}
                  r={r}
                  corridas={usos.get(r.id)?.corridas}
                  elegida={!pantalla && actual?.id === r.id}
                  onClick={() => {
                    setElegida(r.id)
                    setAbierta(true)
                  }}
                />
              ))}
            </div>
          )}
          <Paginador {...pag} nombre="rutas" />
        </section>

        {actual && verFicha && (
          <FichaRuta
            f={f}
            r={actual}
            corridas={usos.get(actual.id)?.corridas ?? 0}
            corredores={usos.get(actual.id)?.corredores ?? 0}
            pantalla={pantalla}
            onCerrar={cerrar}
            onBorrar={() => setBorrar(actual)}
            onEditar={() => setEditando(actual)}
            onArchivar={() => archivar(actual)}
            onPersona={(id) => setPersona({ tipo: 'usuario', id })}
          />
        )}
      </div>

      <FichaPanel f={f} seleccion={persona} onCerrar={() => setPersona(null)} />
      <Confirmar
        abierto={borrar != null}
        titulo="¿Eliminar la ruta?"
        texto={
          'Se elimina ' +
          (borrar?.name ?? '') +
          ' para todos los usuarios. Tendrás unos segundos para deshacerlo; si solo quieres ocultarla, archívala.'
        }
        confirmar="Eliminar"
        onCerrar={() => setBorrar(null)}
        onConfirmar={() => {
          if (borrar) {
            const r = borrar
            if (elegida === r.id) setElegida(null)
            borrado.programar(r.id, 'Ruta eliminada: ' + r.name, () => f.borrarRuta(r.id))
          }
          setBorrar(null)
        }}
      />
      {borrado.aviso}
      <EditorRuta
        f={f}
        editando={editando}
        setEditando={setEditando}
        alGuardar={() => {
          setEditando(null)
          rutas.recargar()
        }}
      />
    </div>
  )
}

/** Oficial (pastilla blanca), comunitaria (cristal con borde violeta) o archivada (ambar). */
function Sello({ r }: { r: RutaAdmin }) {
  const [texto, clase] =
    r.is_public === false
      ? ['Archivada', 'bg-amber-300 text-[#2a1a00]']
      : r.is_official
        ? ['Oficial', 'bg-white text-[#0b1220]']
        : ['Comunitaria', 'bg-black/60 text-white border border-c2-violeta/70 backdrop-blur-sm']
  return (
    <span
      className={`inline-flex items-center h-[22px] px-2.5 rounded-full text-[10.5px] font-bold uppercase tracking-wide ${clase}`}
    >
      {texto}
    </span>
  )
}

/** Dificultad en un chip oscuro con punto de color, legible sobre el mapa. */
function ChipDificultad({ d }: { d: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 h-[22px] px-2 rounded-full bg-black/60 border border-white/15 text-white text-[10.5px] font-bold uppercase tracking-wide backdrop-blur-sm">
      <span
        aria-hidden
        className={`w-1.5 h-1.5 rounded-full ${PUNTO_DIFICULTAD[d] ?? 'bg-c2-muted'}`}
      />
      {d}
    </span>
  )
}

/** Una ruta como tarjeta: el trazado sobre el mapa, sello, dificultad y recorridos de 90 dias. */
function TarjetaRuta({
  r,
  corridas,
  elegida,
  onClick,
}: {
  r: RutaAdmin
  corridas?: number
  elegida: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={elegida}
      onClick={onClick}
      data-testid={'ruta-' + r.id}
      className={`group w-full text-left rounded-[20px] overflow-hidden border transition-colors ${
        elegida
          ? 'bg-c2-s2 border-c2-morado shadow-[0_0_0_1px_rgb(168_85_247/0.6),0_12px_32px_rgb(168_85_247/0.18)]'
          : 'bg-c2-card border-c2-linea/60 hover:bg-c2-s2/70'
      }`}
    >
      <span className="relative block h-[150px] overflow-hidden">
        {r.path.length > 1 ? (
          <MiniMapa
            puntos={r.path}
            ancho={320}
            alto={150}
            grosor={3.5}
            etiqueta={'Trazado de ' + r.name}
            className="absolute inset-0 w-full h-full"
          />
        ) : (
          <span className="mapa-c2 absolute inset-0 flex items-center justify-center text-[12px] text-c2-muted">
            Sin trazado guardado
          </span>
        )}
        <span
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,15,0.35)_0%,rgba(5,8,15,0)_30%,rgba(5,8,15,0)_45%,rgba(5,8,15,0.88)_100%)]"
        />
        <span className="absolute top-3 left-3">
          <Sello r={r} />
        </span>
        <span className="absolute top-3 right-3">
          <ChipDificultad d={r.difficulty} />
        </span>
        <span className="absolute left-3.5 right-3.5 bottom-3">
          <span className="block font-bold text-[15px] text-white truncate">{r.name}</span>
          <span className="block text-[12px] text-white/85">
            {decimal1(r.distance_km)} km · +{entero(r.elevation_m)} m
          </span>
        </span>
      </span>
      <span className="flex items-center justify-between gap-2 px-3.5 py-3">
        {corridas ? (
          <span className="min-w-0">
            <span className="font-display text-[20px] leading-none text-text-primary">
              {entero(corridas)}
            </span>
            <span className="ml-1.5 text-[12px] text-c2-muted">recorridos · 90 días</span>
          </span>
        ) : (
          <span className="text-[12px] text-c2-muted">Sin recorridos recientes</span>
        )}
        {elegida && (
          <span className="shrink-0 inline-flex items-center gap-1.5 text-[12px] font-bold text-c2-violeta">
            <span aria-hidden className="w-2 h-2 rounded-full bg-c2-violeta" />
            Abierta
          </span>
        )}
      </span>
    </button>
  )
}

/** La ruta elegida: al lado de la lista o, en el telefono, a pantalla completa. */
function FichaRuta({
  f,
  r,
  corridas,
  corredores,
  pantalla,
  onCerrar,
  onBorrar,
  onEditar,
  onArchivar,
  onPersona,
}: {
  f: FuenteAdmin
  r: RutaAdmin
  corridas: number
  corredores: number
  pantalla: boolean
  onCerrar: () => void
  onBorrar: () => void
  onEditar: () => void
  onArchivar: () => void
  onPersona: (id: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const ficha = useCarga(() => f.rutaFicha(r.id), [f, r.id])
  const d = ficha.datos?.id === r.id ? ficha.datos : null
  useEffect(() => {
    if (!pantalla) return
    ref.current?.focus()
    const alTeclear = (ev: KeyboardEvent) => ev.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [pantalla, onCerrar])

  const portada = (
    <div className="relative">
      {r.path.length > 1 ? (
        <MapaTrazo puntos={r.path} etiqueta={'Trazado de ' + r.name} alto={pantalla ? 300 : 220} />
      ) : (
        <div
          className="mapa-c2 flex items-center justify-center text-[13px] text-c2-muted"
          style={{ height: pantalla ? 220 : 160 }}
        >
          Esta ruta no tiene recorrido guardado.
        </div>
      )}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[5] bg-[linear-gradient(180deg,rgba(5,8,15,0.45)_0%,rgba(5,8,15,0)_32%,rgba(5,8,15,0)_50%,rgba(5,8,15,0.9)_100%)]"
      />
      <div className="absolute top-3 left-3 right-3 z-10 flex items-start justify-between gap-2">
        {pantalla ? (
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Volver a la lista"
            className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center text-white"
          >
            <Icono nombre="arrow_back" tam={22} />
          </button>
        ) : (
          <span className="flex gap-1.5">
            <Sello r={r} />
            <ChipDificultad d={r.difficulty} />
          </span>
        )}
        {pantalla && <Sello r={r} />}
      </div>
      <h2 className="pointer-events-none absolute left-4 right-4 bottom-3 z-10 font-display uppercase text-[28px] leading-[1.02] tracking-wide text-white">
        {r.name}
      </h2>
    </div>
  )
  const cuerpo = (
    <CuerpoRuta
      f={f}
      r={r}
      d={d}
      corridas={corridas}
      corredores={corredores}
      pantalla={pantalla}
      onPersona={onPersona}
    />
  )
  const acciones = (
    <div className="flex gap-2.5">
      <button
        type="button"
        onClick={onEditar}
        data-testid="editar-ruta"
        className={`${BOTON_BLANCO} flex-1`}
      >
        Editar
      </button>
      <button
        type="button"
        onClick={onArchivar}
        data-testid="archivar-ruta"
        className={`${BOTON_BORDE} flex-1`}
      >
        {r.is_public === false ? 'Restaurar' : 'Archivar'}
      </button>
      <button
        type="button"
        onClick={onBorrar}
        aria-label={'Eliminar ' + r.name}
        title="Eliminar ruta"
        className={BOTON_ELIMINAR}
      >
        <Icono nombre="delete" tam={20} />
      </button>
    </div>
  )

  if (pantalla)
    return (
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal
        aria-label={r.name}
        data-testid="ficha-ruta"
        className="fixed inset-0 z-50 flex flex-col bg-c2-bg outline-none"
      >
        <div className="flex-1 overflow-y-auto">
          {portada}
          <div className="px-4 pt-4 pb-6">{cuerpo}</div>
        </div>
        <div className="shrink-0 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] bg-c2-card/95 backdrop-blur-md border-t border-c2-linea/60 rounded-t-[24px]">
          {acciones}
        </div>
      </div>
    )

  return (
    <aside
      aria-label={r.name}
      data-testid="ficha-ruta"
      className="relative min-w-0 overflow-hidden rounded-[24px] bg-c2-card border border-c2-linea/60 shadow-[0_20px_50px_rgb(0_0_0/0.25)] xl:sticky xl:top-4"
    >
      {portada}
      <div className="px-4 pt-4 pb-4 flex flex-col gap-5">
        {cuerpo}
        {acciones}
      </div>
    </aside>
  )
}

function CuerpoRuta({
  f,
  r,
  d,
  corridas,
  corredores,
  pantalla,
  onPersona,
}: {
  f: FuenteAdmin
  r: RutaAdmin
  d: Ficha | null
  corridas: number
  corredores: number
  pantalla: boolean
  onPersona: (id: string) => void
}) {
  const { href } = useEnlaces()
  const nivel = useNivelSeguridad(r.id, f)
  const fotos = (d?.fotos ?? []).map((x) => urlImagen(x.path)).filter(Boolean)
  const perfil = (d?.elevation_profile ?? []).map(Number).filter((n) => Number.isFinite(n))
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {pantalla && <ChipDificultadClara d={r.difficulty} />}
        {nivel === undefined ? (
          <ChipApp color="gris">Cargando seguridad</ChipApp>
        ) : nivel === null ? (
          <span title="La ruta no tiene datos de seguridad del ECU 911 todavía.">
            <ChipApp color="gris">Sin datos de seguridad</ChipApp>
          </span>
        ) : (
          <span title="Según el peor día de la semana. Fuente: ECU 911 y reportes de corredores.">
            <ChipApp color={SEGURIDAD[nivel][0]}>{SEGURIDAD[nivel][1]}</ChipApp>
          </span>
        )}
        {d?.rating_avg != null && (
          <span className="ml-auto inline-flex items-center gap-1 text-[13px] font-bold text-text-primary">
            <span aria-hidden className="text-amber-300">
              ★
            </span>
            {decimal1(Number(d.rating_avg))}
            <span className="font-normal text-c2-muted">
              · {entero(d.rating_count)} {d.rating_count === 1 ? 'reseña' : 'reseñas'}
            </span>
          </span>
        )}
      </div>

      <div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Cajita etiqueta="Distancia">{decimal1(r.distance_km)} km</Cajita>
          <Cajita etiqueta="Desnivel">+{entero(r.elevation_m)} m</Cajita>
          <Cajita etiqueta="Recorridos">{entero(corridas)}</Cajita>
          <Cajita etiqueta="Corredores">{entero(corredores)}</Cajita>
        </div>
        <p className="mt-2 text-[12px] text-c2-muted">
          Recorridos y corredores de los últimos 90 días
        </p>
      </div>

      {perfil.length >= 3 && (
        <Bloque titulo="Perfil de elevación" extra={`máx. ${entero(Math.max(...perfil))} m`}>
          <PerfilElevacion valores={perfil} />
        </Bloque>
      )}

      {fotos.length > 0 && (
        <Bloque titulo="Fotos de corredores">
          <div className="grid grid-cols-3 gap-2">
            {fotos.slice(0, 6).map((src) => (
              <img
                key={src}
                src={src}
                alt={'Foto en ' + r.name}
                loading="lazy"
                className="w-full aspect-[4/3] object-cover rounded-[14px] border border-c2-linea/50"
              />
            ))}
          </div>
        </Bloque>
      )}

      <Bloque
        titulo="Quién la corre"
        extra={
          <Link
            to={href('estadisticas', { rango: 90 })}
            className="text-[12px] font-bold text-c2-violeta hover:underline"
          >
            Ver en Estadísticas
          </Link>
        }
      >
        {d && d.corredores.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {d.corredores.slice(0, 3).map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  aria-label={'Ver a ' + c.nombre}
                  onClick={() => onPersona(c.id)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-[16px] bg-c2-s2/70 border border-c2-linea/50 text-left transition-colors hover:bg-c2-s2"
                >
                  <FotoAvatar nombre={c.nombre} tam={32} />
                  <span className="flex-1 min-w-0 font-bold text-[13.5px] text-text-primary truncate">
                    {c.nombre}
                  </span>
                  <span className="shrink-0 text-[12px] text-c2-muted">
                    {entero(c.veces)} {c.veces === 1 ? 'vez' : 'veces'} · {haceCuanto(c.ultima)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-c2-muted">
            {d ? 'Nadie la ha corrido en los últimos 90 días.' : 'Cargando…'}
          </p>
        )}
      </Bloque>

      {d && d.resenas.length > 0 && (
        <Bloque titulo={d.resenas.length === 1 ? 'Última reseña' : 'Últimas reseñas'}>
          <div className="flex flex-col gap-2">
            {d.resenas.slice(0, 2).map((x, i) => (
              <blockquote
                key={i}
                className="p-3.5 rounded-[16px] bg-c2-s2/70 border border-c2-linea/50"
              >
                <p className="text-[13.5px] text-text-primary">“{x.comment}”</p>
                <cite className="mt-1.5 flex items-center gap-2 not-italic text-[12px] text-c2-muted">
                  <span aria-label={`${x.rating} de 5`} className="text-amber-300 tracking-tight">
                    {'★'.repeat(Math.round(x.rating))}
                    <span className="text-c2-linea">{'★'.repeat(5 - Math.round(x.rating))}</span>
                  </span>
                  {x.nombre}
                </cite>
              </blockquote>
            ))}
          </div>
        </Bloque>
      )}
    </div>
  )
}

/** En el telefono la dificultad va bajo el mapa, como chip de la app. */
function ChipDificultadClara({ d }: { d: string }) {
  const color: ColorPunto = d === 'Fácil' ? 'menta' : d === 'Difícil' ? 'peligro' : 'ambar'
  return <ChipApp color={color}>{d}</ChipApp>
}

function Bloque({
  titulo,
  extra,
  children,
}: {
  titulo: string
  extra?: ReactNode
  children: ReactNode
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-c2-muted">{titulo}</h3>
        {typeof extra === 'string' ? (
          <span className="text-[12px] text-c2-muted">{extra}</span>
        ) : (
          extra
        )}
      </div>
      {children}
    </div>
  )
}

function Cajita({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="p-3 rounded-2xl bg-c2-s2/70 border border-c2-linea/50 min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-c2-muted">{etiqueta}</p>
      <p className="mt-1 font-display text-[22px] leading-none text-text-primary truncate">
        {children}
      </p>
    </div>
  )
}

/** Perfil de elevacion como area con el violeta de la app y el punto mas alto marcado. */
function PerfilElevacion({ valores }: { valores: number[] }) {
  const W = 300
  const H = 64
  const max = Math.max(...valores)
  const min = Math.min(...valores)
  const pts = valores.map((v, i) => ({
    x: (i / (valores.length - 1)) * W,
    y: H - 3 - ((v - min) / (max - min || 1)) * (H - 10),
  }))
  const linea = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const cima = pts[valores.indexOf(max)]!
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className="block w-full h-16"
      role="img"
      aria-label={`Perfil de elevación: de ${entero(min)} a ${entero(max)} m`}
      data-testid="perfil-elevacion"
    >
      <path d={`${linea} L${W},${H} L0,${H} Z`} className="fill-c2-morado/25" />
      <path
        d={linea}
        fill="none"
        className="stroke-c2-violeta"
        strokeWidth={2.2}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={cima.x}
        cy={cima.y}
        r={3.5}
        className="fill-white stroke-c2-violeta"
        strokeWidth={2}
      />
    </svg>
  )
}
