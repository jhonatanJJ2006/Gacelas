import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MiniMapa } from '../../../shared/ui/Visual'
import { MapaTrazo } from './MapaAdmin'
import { useEnlaces, useParamUrl } from './enlaces'
import {
  Boton,
  Cabecera,
  Chip,
  Confirmar,
  ErrorCarga,
  FotoAvatar,
  Kpi,
  MiniBarras,
  PanelLateral,
  PilaAvatares,
  Seccion,
  Vacio,
  decimal1,
  entero,
  haceCuanto,
  useAncho,
  useCarga,
} from './kit'
import { Dato, SeguridadRuta, enDias, hoyISO, urlImagen } from './contenido'
import { FichaPanel, type Seleccion } from './Fichas'
import { EditorRuta } from './editores'
import { CargandoLista, Paginador, useDeshacer, usePagina } from './crud'
import { clicTeclado } from './teclado'
import type { FuenteAdmin, RutaAdmin } from './fuente'

type Filtro = 'todas' | 'oficiales' | 'comunitarias' | 'archivadas'

/**
 * Rutas: cifras arriba (que tambien filtran), tarjetas con la vista previa del trazado y la
 * ficha de la ruta elegida con su trazado real sobre el mapa de Loja, fotos, seguridad y quien
 * la corre. En escritorio la ficha va al lado y la primera ruta ya viene elegida.
 */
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
  const todas = (rutas.datos ?? []).filter((r) => r.id !== borrado.oculto)
  const archivadas = todas.filter((r) => r.is_public === false).length
  const oficiales = todas.filter((r) => r.is_official).length
  const recorridos = [...usos.values()].reduce((a, r) => a + r.corridas, 0)
  const lista = useMemo(
    () =>
      [...todas]
        .filter((r) =>
          filtro === 'archivadas'
            ? r.is_public === false
            : filtro === 'oficiales'
              ? r.is_official
              : filtro === 'comunitarias'
                ? !r.is_official
                : true
        )
        .filter((r) => r.name.toLowerCase().includes(buscar.trim().toLowerCase()))
        .sort(
          (a, b) =>
            (usos.get(b.id)?.corridas ?? 0) - (usos.get(a.id)?.corridas ?? 0) ||
            a.name.localeCompare(b.name)
        ),
    [todas, usos, buscar, filtro]
  )
  const pag = usePagina(lista, 12, [filtro, buscar])
  const actual = todas.find((r) => r.id === elegida) ?? (ancho ? (lista[0] ?? null) : null) ?? null
  const verFicha = actual != null && (ancho || abierta)

  return (
    <div className="adm-dom">
      <Cabecera
        kicker="Comunidad · Loja"
        extra={
          <>
            <input
              aria-label="Buscar rutas"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              placeholder="Buscar ruta"
              className="adm-input adm-buscar"
            />
            <button
              type="button"
              className="adm-chip c-neu"
              aria-pressed={filtro === 'archivadas'}
              onClick={() => setFiltro(filtro === 'archivadas' ? 'todas' : 'archivadas')}
            >
              Archivadas {archivadas > 0 ? '(' + entero(archivadas) + ')' : ''}
            </button>
            <Boton
              tipo="pri"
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
              Crear ruta
            </Boton>
          </>
        }
      >
        Rutas
      </Cabecera>

      <div className="adm-kpis" data-testid="contenido-kpis">
        <Kpi
          etiqueta="Todas las rutas"
          valor={rutas.datos ? entero(todas.length) : '-'}
          nota="Oficiales y propuestas"
          activo={filtro === 'todas'}
          onClick={() => setFiltro('todas')}
        />
        <Kpi
          etiqueta="Oficiales"
          valor={rutas.datos ? entero(oficiales) : '-'}
          nota="Revisadas por Runcity"
          tono="ok"
          activo={filtro === 'oficiales'}
          onClick={() => setFiltro('oficiales')}
        />
        <Kpi
          etiqueta="Comunitarias"
          valor={rutas.datos ? entero(todas.length - oficiales) : '-'}
          nota="Propuestas por corredores"
          activo={filtro === 'comunitarias'}
          onClick={() => setFiltro('comunitarias')}
        />
        <Kpi
          etiqueta="Recorridos 90 días"
          valor={uso.datos ? entero(recorridos) : '-'}
          nota="En las rutas más usadas"
          tono="pri"
        />
      </div>

      <ErrorCarga mensaje={rutas.error} />
      {errorAccion && (
        <p role="alert" className="adm-campo-error adm-form-error">
          {errorAccion}
        </p>
      )}
      <div className="adm-maestro">
        <Seccion
          titulo={
            filtro === 'todas'
              ? 'Más corridas primero'
              : filtro === 'oficiales'
                ? 'Rutas oficiales'
                : filtro === 'archivadas'
                  ? 'Rutas archivadas'
                  : 'Rutas comunitarias'
          }
          extra={<span className="adm-t3">{entero(lista.length)} rutas</span>}
        >
          {!rutas.datos && !rutas.error ? (
            <CargandoLista etiqueta="Cargando rutas" />
          ) : lista.length === 0 && rutas.datos ? (
            <Vacio
              titulo={buscar ? 'Ninguna ruta coincide' : 'Aún no hay rutas'}
              texto={buscar ? 'Prueba con otro nombre.' : 'Las rutas aparecerán aquí.'}
            />
          ) : (
            <div className="adm-rejilla" data-testid="rutas-lista">
              {pag.visibles.map((r) => (
                <TarjetaRuta
                  key={r.id}
                  r={r}
                  corridas={usos.get(r.id)?.corridas}
                  elegida={actual?.id === r.id}
                  onClick={() => {
                    setElegida(r.id)
                    setAbierta(true)
                  }}
                />
              ))}
            </div>
          )}
          <Paginador {...pag} nombre="rutas" />
        </Seccion>
        {actual && (
          <PanelLateral
            abierto={verFicha}
            anclado={ancho}
            titulo={actual.name}
            onCerrar={() => setAbierta(false)}
            testId="ficha-ruta"
          >
            <FichaRutaCuerpo
              f={f}
              r={actual}
              corridas={usos.get(actual.id)?.corridas ?? 0}
              corredores={usos.get(actual.id)?.corredores ?? 0}
              onBorrar={() => setBorrar(actual)}
              onEditar={() => setEditando(actual)}
              onArchivar={() => archivar(actual)}
              onPersona={(id) => setPersona({ tipo: 'usuario', id })}
            />
          </PanelLateral>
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
      className="adm-card adm-clic adm-tarjeta"
      aria-pressed={elegida}
      onClick={onClick}
      data-testid={'ruta-' + r.id}
    >
      <span className="adm-tarjeta-media">
        {r.path.length > 1 ? (
          <MiniMapa puntos={r.path} ancho={320} alto={130} etiqueta={'Trazado de ' + r.name} />
        ) : (
          <span className="adm-tarjeta-vacia adm-t3">Sin trazado guardado</span>
        )}
        <span className="adm-tarjeta-sello">
          {r.is_public === false ? 'Archivada' : r.is_official ? 'Oficial' : 'Comunitaria'}
        </span>
      </span>
      <span className="adm-tarjeta-cuerpo">
        <b className="adm-ell">{r.name}</b>
        <span className="adm-t2">
          {decimal1(r.distance_km)} km · +{entero(r.elevation_m)} m · {r.difficulty}
        </span>
        <span className="adm-t3">
          {corridas ? entero(corridas) + ' recorridos en 90 días' : 'Sin recorridos recientes'}
        </span>
      </span>
    </button>
  )
}

function FichaRutaCuerpo({
  f,
  r,
  corridas,
  corredores,
  onBorrar,
  onEditar,
  onArchivar,
  onPersona,
}: {
  f: FuenteAdmin
  r: RutaAdmin
  corridas: number
  corredores: number
  onBorrar: () => void
  onEditar: () => void
  onArchivar: () => void
  onPersona: (id: string) => void
}) {
  const { href } = useEnlaces()
  const ficha = useCarga(() => f.rutaFicha(r.id), [f, r.id])
  const d = ficha.datos?.id === r.id ? ficha.datos : null
  const fotos = (d?.fotos ?? []).map((x) => urlImagen(x.path)).filter(Boolean)
  const perfil = (d?.elevation_profile ?? []).map(Number).filter((n) => Number.isFinite(n))
  return (
    <div className="adm-ficha">
      {r.path.length > 1 ? (
        <MapaTrazo puntos={r.path} etiqueta={'Trazado de ' + r.name} alto={230} />
      ) : (
        <Vacio titulo="Sin trazado" texto="Esta ruta no tiene recorrido guardado." />
      )}
      <div className="adm-fila adm-envuelve" style={{ gap: 8 }}>
        <Chip tono={r.is_official ? 'ok' : 'neu'}>{r.is_official ? 'Oficial' : 'Comunitaria'}</Chip>
        {r.is_public === false && <Chip tono="warn">Archivada</Chip>}
        {d?.rating_avg != null && (
          <span className="adm-t2" style={{ fontSize: 13 }}>
            Valoración {decimal1(Number(d.rating_avg))} de 5 ({entero(d.rating_count)})
          </span>
        )}
      </div>
      <div className="adm-ficha-datos">
        <Dato etiqueta="Distancia">{decimal1(r.distance_km)} km</Dato>
        <Dato etiqueta="Desnivel">+{entero(r.elevation_m)} m</Dato>
        <Dato etiqueta="Recorridos 90 d">{entero(corridas)}</Dato>
        <Dato etiqueta="Corredores 90 d">{entero(corredores)}</Dato>
      </div>
      <div className="adm-ficha-fila">
        <span className="adm-lbl">Seguridad</span>
        <SeguridadRuta id={r.id} f={f} />
      </div>
      {perfil.length >= 3 && (
        <div className="adm-ficha-fila">
          <span className="adm-lbl">Perfil de elevación</span>
          <MiniBarras valores={perfil} tono="pri" />
        </div>
      )}
      {fotos.length > 0 && (
        <div>
          <p className="adm-lbl" style={{ marginBottom: 8 }}>
            Fotos de corredores
          </p>
          <div className="adm-fotos">
            {fotos.slice(0, 6).map((src) => (
              <img key={src} src={src} alt={'Foto en ' + r.name} loading="lazy" />
            ))}
          </div>
        </div>
      )}
      {d && d.corredores.length > 0 && (
        <div>
          <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <p className="adm-lbl">Quién la corre</p>
            <PilaAvatares personas={d.corredores.map((c) => ({ nombre: c.nombre }))} tam={26} />
          </div>
          <ul className="adm-lista">
            {d.corredores.slice(0, 3).map((c) => (
              <li
                key={c.id}
                className="adm-li-clic"
                aria-label={'Ver a ' + c.nombre}
                {...clicTeclado(() => onPersona(c.id))}
              >
                <FotoAvatar nombre={c.nombre} tam={30} />
                <span className="adm-grow" style={{ minWidth: 0 }}>
                  <b className="adm-ell" style={{ display: 'block', fontSize: 13.5 }}>
                    {c.nombre}
                  </b>
                  <span className="adm-t3" style={{ fontSize: 12 }}>
                    {entero(c.veces)} veces · {haceCuanto(c.ultima)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {d && d.resenas.length > 0 && (
        <div>
          <p className="adm-lbl" style={{ marginBottom: 6 }}>
            Reseñas
          </p>
          {d.resenas.slice(0, 2).map((x, i) => (
            <blockquote key={i} className="adm-resena">
              <p>{x.comment}</p>
              <cite className="adm-t3">
                {x.nombre} · {x.rating} de 5
              </cite>
            </blockquote>
          ))}
        </div>
      )}
      <div className="adm-fila adm-envuelve" style={{ gap: 8 }}>
        <Link to={href('estadisticas', { rango: 90 })} className="adm-btn adm-b-sec sm">
          Ver en Estadísticas
        </Link>
        <Boton chico onClick={onEditar} testId="editar-ruta">
          Editar
        </Boton>
        <Boton chico tipo="gho" onClick={onArchivar} testId="archivar-ruta">
          {r.is_public === false ? 'Restaurar' : 'Archivar'}
        </Boton>
        <Boton chico tipo="bad" aria={'Eliminar ' + r.id} onClick={onBorrar}>
          Eliminar
        </Boton>
      </div>
    </div>
  )
}
