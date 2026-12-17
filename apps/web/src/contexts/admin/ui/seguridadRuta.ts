import { useEffect, useState } from 'react'
import { consultarSeguridadDeRuta, type Nivel } from '../../seguridad'
import type { FuenteAdmin } from './fuente'

const NIVEL_ORDEN: Nivel[] = ['bajo', 'medio', 'alto']

/**
 * Nivel de riesgo del peor dia segun el indice de seguridad (ECU 911 y reportes de corredores).
 * undefined mientras carga, null si la ruta no tiene datos.
 */
export function useNivelSeguridad(id: string, f: FuenteAdmin) {
  const [nivel, setNivel] = useState<Nivel | null | undefined>(undefined)
  useEffect(() => {
    let vivo = true
    setNivel(undefined)
    // Los datos de ejemplo traen su propio nivel: el modo demo no consulta el servidor.
    const consulta: Promise<Nivel | null> = f.seguridadRuta
      ? f.seguridadRuta(id)
      : consultarSeguridadDeRuta(id).then((z) => {
          const niveles = (z?.dias ?? []).map((d) => NIVEL_ORDEN.indexOf(d.nivel))
          return niveles.length ? NIVEL_ORDEN[Math.max(...niveles)] : null
        })
    consulta.then(
      (n) => vivo && setNivel(n),
      () => vivo && setNivel(null)
    )
    return () => {
      vivo = false
    }
  }, [id, f])
  return nivel
}
