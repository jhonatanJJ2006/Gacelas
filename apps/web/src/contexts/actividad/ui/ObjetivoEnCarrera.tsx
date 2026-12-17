import { useIdentidad } from '../../identidad/api'
import {
  estadoObjetivo,
  objetivoActivo,
  objetivoDe,
  progresoObjetivo,
  textoObjetivo,
} from '../domain/objetivo'

/**
 * Objetivo elegido antes de correr, seguido durante la carrera: lo que falta y una barra de
 * avance (el ritmo no tiene barra, se compara con el ritmo medio). Sin objetivo no se muestra.
 */
export function ObjetivoEnCarrera({
  segundos,
  distanciaKm,
  className = '',
}: {
  segundos: number
  distanciaKm: number
  className?: string
}) {
  const tipo = useIdentidad((s) => s.ajustes.objetivoTipo)
  const valor = useIdentidad((s) => s.ajustes.objetivoValor)
  const m = useIdentidad((s) => s.ajustes.unidadesMetricas)
  const objetivo = objetivoDe(tipo, valor)
  if (!objetivoActivo(objetivo)) return null
  const avance = { segundos, distanciaKm }
  const progreso = progresoObjetivo(objetivo, avance)
  const estado = estadoObjetivo(objetivo, avance, m)
  const cumplido = estado === 'Objetivo cumplido'
  return (
    <div
      className={`rounded-2xl border border-c2-linea bg-c2-card/90 backdrop-blur-md px-3 py-2 min-w-[170px] ${className}`}
      data-testid="objetivo-carrera"
    >
      <div className="flex items-center gap-1.5">
        <span
          className={`material-symbols-outlined text-[16px] ${cumplido ? 'text-c2-menta' : 'text-c2-violeta'}`}
          aria-hidden="true"
        >
          {cumplido ? 'check_circle' : 'flag'}
        </span>
        <span className="text-[11px] font-bold uppercase tracking-wide text-c2-muted">
          Objetivo {textoObjetivo(objetivo, m)}
        </span>
      </div>
      <p className="text-[13px] font-semibold text-text-primary" aria-live="polite">
        {estado}
      </p>
      {progreso != null && (
        <div
          className="mt-1.5 h-1.5 rounded-full bg-text-primary/10 overflow-hidden"
          role="progressbar"
          aria-label="Avance del objetivo"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progreso * 100)}
        >
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,#7B1FA2,#A855F7)] transition-[width] duration-700 ease-out"
            style={{ width: `${progreso * 100}%` }}
          />
        </div>
      )}
    </div>
  )
}
