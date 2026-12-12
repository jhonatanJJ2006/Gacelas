import { useMemo } from 'react'
import { matrizQR, trazoQR } from './matrizQR'

/** QR en SVG nitido a cualquier tamano. */
export function CodigoQR({ texto, className = '' }: { texto: string; className?: string }) {
  const { lado, d } = useMemo(() => {
    const m = matrizQR(texto)
    return { lado: m.length, d: trazoQR(m) }
  }, [texto])
  return (
    <svg
      viewBox={`0 0 ${lado} ${lado}`}
      role="img"
      aria-label={`Código QR: ${texto}`}
      data-testid="codigo-qr"
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={lado} height={lado} fill="#fff" />
      <path d={d} fill="#14061f" />
    </svg>
  )
}
