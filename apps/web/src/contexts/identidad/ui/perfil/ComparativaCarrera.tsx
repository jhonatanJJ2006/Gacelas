import { formatearRitmo, Unidades } from '../../../../shared/lib/geo'
import { useIdentidad } from '../../application/estado'
import type { CarreraGuardada } from '../../../../shared/kernel/tipos'
import { compararConPromedio, type FilaComparativa } from './comparativa'

const NOMBRES: Record<FilaComparativa['clave'], string> = {
  distancia: 'Distancia',
  ritmo: 'Ritmo',
  desnivel: 'Desnivel',
}

/**
 * Esta carrera frente al promedio de tus ultimas 10: dos barras por dato (la tuya en violeta y el
 * promedio en gris) que crecen al entrar, con la diferencia en verde o en rosa.
 */
export function ComparativaCarrera({
  carrera,
  todas,
}: {
  carrera: CarreraGuardada
  todas: CarreraGuardada[]
}) {
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const filas = compararConPromedio(carrera, todas)
  if (!filas) return null
  const texto = (f: FilaComparativa, v: number) =>
    f.clave === 'distancia'
      ? Unidades.texto(v, m)
      : f.clave === 'ritmo'
        ? formatearRitmo(Unidades.ritmo(Math.round(v), m))
        : Math.round(v) + ' m'
  return (
    <section
      className="panel-c2 bg-c2-card border border-c2-linea p-4 sm:p-5"
      data-testid="comparativa-carrera"
    >
      <h2 className="titular-c2 text-[20px] text-text-primary">Frente a tu promedio</h2>
      <p className="text-[12px] text-c2-muted mb-4">Comparada con tus últimas carreras</p>
      <ul className="space-y-4">
        {filas.map((f, i) => {
          // En ritmo la barra mas larga es la mas rapida: se usa el inverso.
          const a = f.clave === 'ritmo' ? 1 / Math.max(f.valor, 1) : f.valor
          const b = f.clave === 'ritmo' ? 1 / Math.max(f.promedio, 1) : f.promedio
          const max = Math.max(a, b, 0.0001)
          return (
            <li key={f.clave} data-testid={'comparativa-' + f.clave}>
              <div className="flex items-baseline justify-between gap-3 mb-1.5">
                <span className="text-[13px] font-semibold text-text-primary">
                  {NOMBRES[f.clave]}
                </span>
                <span
                  className={
                    'text-[12px] font-semibold tabular-nums ' +
                    (f.mejora >= 0 ? 'text-c2-menta' : 'text-[rgb(236_72_153)]')
                  }
                >
                  {f.mejora > 0 ? '+' : ''}
                  {f.mejora}%
                </span>
              </div>
              <div className="space-y-1">
                {[
                  [a, texto(f, f.valor), 'Esta carrera', true],
                  [b, texto(f, f.promedio), 'Promedio', false],
                ].map(([v, t, e, esta]) => (
                  <div key={String(e)} className="flex items-center gap-2">
                    <div className="flex-1 h-2.5 rounded-full bg-c2-s2 overflow-hidden">
                      <div
                        className={
                          'mov-barra h-full rounded-full ' +
                          (esta
                            ? 'bg-[linear-gradient(90deg,#7B1FA2,rgb(var(--c-c2-violeta)))]'
                            : 'bg-c2-muted/40')
                        }
                        style={{
                          width: Math.max(4, ((v as number) / max) * 100) + '%',
                          animationDelay: (i * 2 + (esta ? 0 : 1)) * 70 + 'ms',
                        }}
                      />
                    </div>
                    <span className="w-[92px] shrink-0 text-right text-[11.5px] tabular-nums text-c2-muted">
                      <span className={esta ? 'text-text-primary font-semibold' : ''}>
                        {t as string}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 flex gap-4 text-[11px] text-c2-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-c2-violeta" />
          Esta carrera
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-c2-muted/40" />
          Promedio
        </span>
      </p>
    </section>
  )
}
