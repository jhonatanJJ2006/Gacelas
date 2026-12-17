import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { usuarioActualMock } from '../../../../mocks/data'
import { BotonTexto, Dialogo } from '../../../../shared/ui/ui'
import { useActividad } from '../../../actividad/api'
import { useEstadoLogros } from '../../../comunidad'
import { useComunidad } from '../../../comunidad/api'
import { useIdentidad } from '../../application/estado'
import { Unidades } from '../../../../shared/lib/geo'
import { CabeceraPerfil, RecordsCarrusel, SemanaPerfil } from './CabeceraPerfil'
import { CarrerasPestana } from './CarrerasPerfil'
import { LogrosPerfil } from './LogrosPerfil'
import { carrerasConRecord, type Periodo } from './perfilVista'
import { ResumenPerfil } from './ResumenPerfil'

export function FotoPerfil({
  foto,
  nombre,
  className = 'w-20 h-20',
}: {
  foto: string | null | undefined
  nombre: string
  className?: string
}) {
  if (foto)
    return (
      <img
        src={foto}
        alt="Foto de perfil"
        className={`${className} rounded-full object-cover border-2 border-primary-600`}
      />
    )
  return (
    <div
      className={`${className} rounded-full bg-gradient-to-br from-primary-600 to-primary-400 border-2 border-primary-600 flex items-center justify-center text-on-primary text-2xl font-bold`}
      aria-label="Foto de perfil"
    >
      {nombre.charAt(0).toUpperCase()}
    </div>
  )
}

const PESTANAS = ['Resumen', 'Carreras', 'Logros'] as const
type Pestana = (typeof PESTANAS)[number]

/**
 * Perfil (igual en web movil, escritorio y Android): portada con el mapa de tus calles, nivel en
 * un anillo, meta de la semana y récords; debajo, pestañas Resumen, Carreras y Logros.
 */
export function Perfil() {
  const sesion = useIdentidad((s) => s.sesion)
  const carreras = useActividad((s) => s.carreras)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const metaKm = useIdentidad((s) => s.ajustes.metaKmSemana) || 25
  const eliminar = useActividad((s) => s.eliminarCarrera)
  const [borrar, setBorrar] = useState<string | null>(null)
  const [pestana, setPestana] = useState<Pestana>('Resumen')
  const [periodo, setPeriodo] = useState<Periodo>('12 sem')
  const [pagina, setPagina] = useState(0)
  const nombre = sesion?.nombre ?? usuarioActualMock.nombre
  const seguidores = useComunidad((s) => s.seguidores)
  const siguiendo = useComunidad((s) => s.siguiendo)
  const refrescarFeed = useComunidad((s) => s.refrescarFeed)
  useEffect(() => {
    if (sesion) void refrescarFeed()
  }, [sesion, refrescarFeed])
  const ordenadas = useMemo(() => [...carreras].sort((a, b) => b.inicioMs - a.inicioMs), [carreras])
  const conRecord = useMemo(() => carrerasConRecord(carreras), [carreras])
  const estadoLogros = useEstadoLogros()
  const logrosGanados = estadoLogros.filter((x) => x.lograda).length
  const totalKm = carreras.reduce((suma, c) => suma + c.distanciaKm, 0)
  const irPagina = (n: number) => {
    setPagina(n)
    document.querySelector('[data-testid="pestanas-perfil"]')?.scrollIntoView?.({ block: 'start' })
  }

  return (
    <div className="flex flex-col w-full px-4 lg:px-8 lg:max-w-[1440px] lg:mx-auto pb-space-3xl lg:pb-10 pt-[calc(env(safe-area-inset-top)+12px)] lg:pt-0">
      {pestana !== 'Resumen' && (
        <div className="flex items-center gap-3" data-testid="cabecera-compacta-perfil">
          <FotoPerfil foto={sesion?.foto} nombre={nombre} className="w-9 h-9 !border !text-base" />
          <div className="min-w-0 flex-1">
            <div className="titular-c2 text-[19px] leading-none text-text-primary truncate">
              {nombre}
            </div>
            <div className="mt-1 text-[11px] text-c2-muted">
              {pestana === 'Carreras'
                ? `${carreras.length} ${carreras.length === 1 ? 'carrera' : 'carreras'} · ${Unidades.texto(totalKm, m, 0)} ${Unidades.etiquetaDistancia(m)}`
                : `${logrosGanados} de ${estadoLogros.length} logros`}
            </div>
          </div>
          <Link
            to="/mi-qr"
            aria-label="Compartir perfil"
            className="w-10 h-10 shrink-0 rounded-full bg-c2-card border border-text-primary/10 text-text-primary flex items-center justify-center"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
              ios_share
            </span>
          </Link>
        </div>
      )}
      <div
        className={`${pestana === 'Resumen' ? 'flex' : 'hidden lg:flex'} flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-5`}
      >
        <CabeceraPerfil
          sesion={sesion}
          nombre={nombre}
          username={sesion?.username ?? usuarioActualMock.username}
          carreras={ordenadas}
          seguidores={seguidores}
          siguiendo={siguiendo.length}
          m={m}
        />
        <div className="flex flex-col gap-4 min-w-0 lg:justify-end">
          <SemanaPerfil carreras={carreras} metaKm={metaKm} m={m} />
          <RecordsCarrusel carreras={carreras} m={m} />
        </div>
      </div>

      <div
        className={`${pestana === 'Resumen' ? 'mt-6' : 'mt-4'} mb-5 flex items-center gap-2 scroll-mt-4`}
        data-testid="pestanas-perfil"
      >
        <div
          className="flex-1 grid grid-cols-3 gap-1 p-1 rounded-full bg-c2-card border border-c2-linea lg:max-w-[520px]"
          role="tablist"
          aria-label="Secciones del perfil"
        >
          {PESTANAS.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={p === pestana}
              onClick={() => setPestana(p)}
              className={`h-9 px-2 rounded-full text-[13.5px] font-semibold whitespace-nowrap ${p === pestana ? 'bg-c2-morado/35 border border-c2-violeta/50 text-text-primary' : 'text-c2-muted hover:text-text-primary'}`}
            >
              {p}
              {p !== 'Resumen' && (
                <span className="hidden sm:inline text-c2-muted font-normal">
                  {` ${p === 'Carreras' ? carreras.length : logrosGanados}`}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {pestana === 'Resumen' && (
        <ResumenPerfil
          carreras={ordenadas}
          periodo={periodo}
          onPeriodo={setPeriodo}
          metaKm={metaKm}
          m={m}
          onBorrar={setBorrar}
          onVerCarreras={() => setPestana('Carreras')}
          onVerLogros={() => setPestana('Logros')}
        />
      )}
      {pestana === 'Resumen' && (
        <Link
          to="/perfil/reportes"
          data-testid="ir-reportes"
          className="mt-4 h-11 px-4 rounded-full border border-c2-linea bg-c2-card text-c2-muted hover:text-text-primary flex items-center justify-center gap-1.5 text-[13px] font-semibold self-center"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
            insights
          </span>
          Mis reportes
        </Link>
      )}
      {pestana === 'Carreras' && (
        <CarrerasPestana
          carreras={ordenadas}
          m={m}
          pagina={pagina}
          onPagina={irPagina}
          onBorrar={setBorrar}
          records={conRecord}
        />
      )}
      {pestana === 'Logros' && <LogrosPerfil />}

      <Dialogo
        titulo="¿Eliminar carrera?"
        abierto={borrar != null}
        onCerrar={() => setBorrar(null)}
        acciones={
          <>
            <BotonTexto onClick={() => setBorrar(null)}>Cancelar</BotonTexto>
            <BotonTexto
              peligro
              onClick={() => {
                if (borrar) void eliminar(borrar)
                setBorrar(null)
              }}
            >
              Eliminar
            </BotonTexto>
          </>
        }
      >
        <p>Esta acción no se puede deshacer.</p>
      </Dialogo>
    </div>
  )
}
