import { EstadoVacio } from '../../../shared/ui/Portada'
import { estiloEscalon } from '../../../shared/lib/movimiento'
import { EsqueletoLista } from '../../../shared/ui/Esqueletos'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { CorredorPublico } from '../../../shared/kernel/comunidad'
import { yaReportado } from '../../moderacion/api'
import { useComunidad } from '../application/estado'
import { ModalReporte } from './Social'
import { EtiquetaSeguir } from '../../../shared/ui/EtiquetaSeguir'

type Filtro = 'Todos' | 'En Loja' | 'Siguiendo'
const FILTROS: Filtro[] = ['Todos', 'En Loja', 'Siguiendo']
const titulo = 'text-[11px] font-extrabold text-c2-violeta uppercase tracking-[.14em]'

/** Iniciales para el circulo del corredor sin foto. */
function iniciales(nombre: string) {
  const partes = nombre.trim().split(/\s+/).filter(Boolean)
  return ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase() || '?'
}

/** Buscar corredores por nombre o usuario y seguirlos. */
export function Corredores() {
  const navigate = useNavigate()
  const buscar = useComunidad((s) => s.buscarCorredores)
  const siguiendo = useComunidad((s) => s.siguiendo)
  const alternarSeguir = useComunidad((s) => s.alternarSeguir)
  const [params] = useSearchParams()
  const [consulta, setConsulta] = useState(() => params.get('q') ?? '')
  const [filtro, setFiltro] = useState<Filtro>('Todos')
  const [resultados, setResultados] = useState<CorredorPublico[] | null>(null)
  const [menu, setMenu] = useState<string | null>(null)
  const [reportando, setReportando] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    setResultados(null)
    const t = setTimeout(() => {
      void buscar(consulta).then((r) => vigente && setResultados(r))
    }, 250)
    return () => {
      vigente = false
      clearTimeout(t)
    }
  }, [consulta, buscar])

  const filtrados = (resultados ?? []).filter((c) =>
    filtro === 'En Loja'
      ? /loja/i.test(c.ubicacion)
      : filtro === 'Siguiendo'
        ? siguiendo.includes(c.id)
        : true
  )
  // Sin busqueda, primero los que aun no sigues: son las sugerencias.
  const sinBuscar = !consulta.trim()
  const lista = sinBuscar
    ? [...filtrados].sort(
        (x, y) => Number(siguiendo.includes(x.id)) - Number(siguiendo.includes(y.id))
      )
    : filtrados

  return (
    <div className="flex flex-col w-full min-h-screen bg-c2-bg contenedor-escritorio lg:max-w-5xl">
      <header className="px-margin pt-4 pb-3 lg:px-0 lg:pt-8 space-y-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/comunidad')}
            aria-label="Volver"
            className="w-11 h-11 shrink-0 rounded-full bg-white/[.06] border border-white/10 flex items-center justify-center text-text-primary"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <h1 className="flex-1 min-w-0 font-display text-[28px] leading-none uppercase text-text-primary">
            Corredores
          </h1>
        </div>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-c2-violeta">
            search
          </span>
          <input
            type="search"
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            aria-label="Buscar corredores"
            placeholder="Nombre o usuario"
            className="w-full h-12 pl-12 pr-4 bg-c2-card border border-c2-violeta/40 rounded-full text-text-primary placeholder-c2-muted focus:outline-none focus:border-c2-violeta"
          />
        </div>
        <div role="group" aria-label="Filtrar corredores" className="flex gap-2 overflow-x-auto">
          {FILTROS.map((f) => (
            <button
              key={f}
              aria-pressed={filtro === f}
              onClick={() => setFiltro(f)}
              className="pastilla-c2 shrink-0"
            >
              {f}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 px-margin pb-24 lg:px-0 space-y-6">
        {resultados === null ? (
          <EsqueletoLista filas={4} testId="cargando-corredores" />
        ) : lista.length === 0 ? (
          <EstadoVacio
            testId="corredores-vacio"
            icono="person_search"
            titulo={
              consulta.trim()
                ? 'No encontramos corredores con ese nombre.'
                : filtro === 'Todos'
                  ? 'Aún no hay otros corredores.'
                  : 'Nadie coincide con este filtro.'
            }
            texto="Prueba con otro nombre o usuario, o invita a tu grupo de running a Gacelas."
          />
        ) : (
          <section
            aria-label={sinBuscar ? 'Sugeridos para ti' : 'Resultados'}
            className="space-y-3"
          >
            <h2 className={titulo}>
              {sinBuscar ? 'Sugeridos para ti' : `Resultados · ${lista.length}`}
            </h2>
            <ul className="grid gap-2 lg:grid-cols-2">
              {lista.map((c, indice) => {
                const sigo = siguiendo.includes(c.id)
                return (
                  <li
                    key={c.id}
                    style={estiloEscalon(indice)}
                    data-testid="corredor"
                    className="mov-escalon relative flex items-center gap-3 min-w-0 bg-c2-card border border-white/[.08] rounded-[20px] p-3"
                  >
                    {c.foto ? (
                      <img
                        src={c.foto}
                        alt=""
                        className="w-12 h-12 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 shrink-0 rounded-full bg-c2-morado/25 border border-c2-violeta/50 flex items-center justify-center text-text-primary font-bold">
                        {iniciales(c.nombre)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-text-primary truncate">{c.nombre}</p>
                      <p className="text-[13px] text-c2-muted truncate">
                        @{c.username}
                        {c.ubicacion ? ` · ${c.ubicacion}` : ''}
                      </p>
                      {c.frase && (
                        <p
                          className="text-[12.5px] italic text-c2-muted truncate"
                          data-testid="frase-corredor"
                        >
                          “{c.frase}”
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => void alternarSeguir(c.id)}
                      aria-pressed={sigo}
                      aria-label={`${sigo ? 'Dejar de seguir' : 'Seguir'} a ${c.nombre}`}
                      className={`h-10 px-4 min-w-[8.5rem] shrink-0 rounded-full text-sm font-semibold transition-colors ${
                        sigo
                          ? 'bg-transparent text-text-primary border border-white/20'
                          : 'bg-gradient-to-r from-c2-morado to-fuchsia-500 text-white'
                      }`}
                    >
                      <EtiquetaSeguir sigo={sigo} />
                    </button>
                    <button
                      onClick={() => setMenu(menu === c.id ? null : c.id)}
                      aria-label={`Más opciones de ${c.nombre}`}
                      aria-expanded={menu === c.id}
                      className="w-9 h-9 shrink-0 flex items-center justify-center text-c2-muted"
                    >
                      <span className="material-symbols-outlined text-[20px]">more_horiz</span>
                    </button>
                    {menu === c.id && (
                      <div
                        role="menu"
                        className="absolute right-3 top-full mt-1 z-10 rounded-2xl bg-c2-s2 border border-white/10 shadow-xl py-1"
                      >
                        <button
                          role="menuitem"
                          onClick={() => {
                            setMenu(null)
                            if (yaReportado('usuario', c.id))
                              setAviso('Ya reportaste a este corredor')
                            else setReportando(c.id)
                          }}
                          aria-label={`Reportar a ${c.nombre}`}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm text-peligro-texto"
                        >
                          <span className="material-symbols-outlined text-[18px]">flag</span>
                          Reportar
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <Link
          to="/mi-qr"
          className="flex items-center gap-3 rounded-[20px] p-4 bg-c2-card border border-white/[.08]"
        >
          <span className="flex-1 min-w-0">
            <span className="block text-text-primary font-semibold">¿Corriste con alguien?</span>
            <span className="block text-[13px] text-c2-muted">
              Escanea su QR para seguirlo al instante
            </span>
          </span>
          <span className="h-10 px-4 rounded-full bg-white text-black text-sm font-semibold flex items-center">
            Escanear
          </span>
        </Link>
        <p className="text-xs text-c2-muted">
          Las carreras de cada corredor se ven según su privacidad: las de perfiles &quot;solo
          seguidores&quot; aparecen en tu feed cuando lo sigues.
        </p>
      </main>
      <ModalReporte
        tipo="usuario"
        postId={reportando}
        onCerrar={() => setReportando(null)}
        onEnviado={(ok) => {
          setReportando(null)
          setAviso(ok ? 'Reporte enviado' : 'No se pudo enviar el reporte. Revisa tu conexión')
        }}
      />
      {aviso && (
        <p role="status" className="px-margin lg:px-0 pb-6 text-sm text-c2-menta">
          {aviso}
        </p>
      )}
    </div>
  )
}
