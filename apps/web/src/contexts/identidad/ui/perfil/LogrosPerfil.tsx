import { useEstadoLogros } from '../../../comunidad'
import { CATEGORIAS_LOGRO, textoAvance, type EstadoLogro } from '../../../logros/api'
import { siglaLogro } from './perfilVista'

/*
 * Pestaña Logros del Perfil: primero el logro que tienes mas cerca y despues las medallas por
 * categoria, con su avance debajo de las que faltan.
 */

const COLOR_CATEGORIA: Record<string, [string, string]> = {
  distancia: ['#7B1FA2', '#C084FC'],
  constancia: ['#B45309', '#F59E0B'],
  velocidad: ['#0F766E', '#34D399'],
  exploracion: ['#0369A1', '#38BDF8'],
  horario: ['#9D174D', '#F472B6'],
}

const HEXAGONO = '[clip-path:polygon(50%_0,93%_25%,93%_75%,50%_100%,7%_75%,7%_25%)]'

function Medalla({ e, tamano = 64 }: { e: EstadoLogro; tamano?: number }) {
  const [a, b] = COLOR_CATEGORIA[e.logro.categoria] ?? COLOR_CATEGORIA.distancia!
  const sigla = siglaLogro(e.logro.codigo)
  return (
    <span
      aria-hidden="true"
      className={`relative grid place-items-center ${HEXAGONO}`}
      style={{
        width: tamano,
        height: tamano * 1.08,
        background: e.lograda ? `linear-gradient(160deg, ${b}, ${a})` : 'rgb(var(--c-c2-s2))',
      }}
    >
      <span
        className={`absolute inset-[3px] grid place-items-center ${HEXAGONO}`}
        style={{
          background: e.lograda ? `linear-gradient(160deg, ${a}, ${b})` : 'rgb(var(--c-c2-card))',
        }}
      >
        {sigla ? (
          <span
            className={`cifra-c2 leading-none ${e.lograda ? 'text-white' : 'text-c2-muted'}`}
            style={{ fontSize: tamano * (sigla.length > 3 ? 0.26 : 0.34) }}
          >
            {sigla}
          </span>
        ) : (
          <span
            className={`material-symbols-outlined ${e.lograda ? 'text-white' : 'text-c2-muted'}`}
            style={{ fontSize: tamano * 0.4 }}
          >
            {e.lograda ? e.logro.icono : 'lock'}
          </span>
        )}
      </span>
    </span>
  )
}

/** El logro sin conseguir con mas avance (o el primero de la lista si no empezaste ninguno). */
function siguienteLogro(estados: EstadoLogro[]): EstadoLogro | null {
  const pendientes = estados.filter((e) => !e.lograda)
  if (!pendientes.length) return null
  return pendientes.reduce((b, e) =>
    e.progreso / e.logro.meta > b.progreso / b.logro.meta ? e : b
  )
}

export function LogrosPerfil() {
  const estados = useEstadoLogros()
  const ganados = estados.filter((e) => e.lograda).length
  const proximo = siguienteLogro(estados)
  const falta = proximo ? Math.max(0, proximo.logro.meta - proximo.progreso) : 0
  return (
    <section aria-label="Logros" data-testid="logros" className="flex flex-col gap-6">
      {proximo && (
        <div
          data-testid="logro-siguiente"
          className="panel-c2 relative overflow-hidden border border-c2-violeta/40 p-5 flex items-center gap-4 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.05)_0_2px,transparent_2px_10px),linear-gradient(135deg,rgba(123,31,162,0.9),rgba(88,28,135,0.75))]"
        >
          <Medalla e={{ ...proximo, lograda: true }} tamano={84} />
          <div className="flex-1 min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-white/80">
              Casi lo tienes
            </p>
            <p className="font-display uppercase text-[24px] leading-tight text-white truncate">
              {proximo.logro.titulo}
            </p>
            <p className="text-[12.5px] text-white/80">{proximo.logro.comoConseguirlo}</p>
            <div className="mt-2 h-2 rounded-full bg-black/30 overflow-hidden">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#F59E0B,#FDE68A)]"
                style={{
                  width: `${Math.min(100, (proximo.progreso / proximo.logro.meta) * 100)}%`,
                }}
              />
            </div>
            <p className="mt-1 text-right text-[11.5px] font-semibold text-alerta">
              {falta > 0
                ? `Te faltan ${falta}${proximo.logro.unidad ? ` ${proximo.logro.unidad}` : ''}`
                : 'Listo'}
            </p>
          </div>
        </div>
      )}
      <p className="text-[12.5px] text-c2-muted -mb-3" data-testid="logros-conteo">
        {ganados} de {estados.length} conseguidos
      </p>
      {CATEGORIAS_LOGRO.map((cat) => {
        const deCat = estados.filter((e) => e.logro.categoria === cat.id)
        if (!deCat.length) return null
        return (
          <div key={cat.id}>
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="text-[17px] font-semibold text-text-primary">{cat.titulo}</h3>
              <span className="text-[12px] text-c2-muted">
                {deCat.filter((e) => e.lograda).length} de {deCat.length}
              </span>
            </div>
            <ul className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-8 gap-x-2 gap-y-4">
              {deCat.map((e) => (
                <li
                  key={e.logro.codigo}
                  data-testid={`logro-${e.logro.codigo}`}
                  data-lograda={e.lograda}
                  title={e.logro.comoConseguirlo}
                  className="flex flex-col items-center text-center min-w-0"
                >
                  <Medalla e={e} />
                  <span
                    className={`mt-1.5 text-[11px] leading-tight line-clamp-2 ${e.lograda ? 'text-text-primary font-semibold' : 'text-c2-muted'}`}
                  >
                    {e.logro.titulo}
                  </span>
                  {!e.lograda && (
                    <span
                      className="mt-1 w-12 h-1 rounded-full bg-c2-s2 overflow-hidden"
                      aria-label={textoAvance(e.logro, e.progreso)}
                    >
                      <span
                        className="block h-full bg-c2-violeta"
                        style={{ width: `${Math.min(100, (e.progreso / e.logro.meta) * 100)}%` }}
                      />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}
