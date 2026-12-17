import { useConteo } from '../../../shared/lib/movimiento'

/*
 * Cifra que cuenta hasta su valor. Respeta "reducir movimiento": las pruebas y quien lo pida
 * ven el estado final al instante.
 */

/** Numero que cuenta desde 0 hasta [valor] con el formato dado (entero es-EC por defecto). */
export function Cifra({
  valor,
  formato = (n: number) => Math.round(n).toLocaleString('es-EC'),
  className,
  testId,
}: {
  valor: number
  formato?: (n: number) => string
  className?: string
  testId?: string
}) {
  const actual = useConteo(valor)
  return (
    <span className={className} data-testid={testId}>
      {formato(actual)}
    </span>
  )
}
