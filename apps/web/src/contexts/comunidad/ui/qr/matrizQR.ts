import { encode } from 'uqr'

/** Matriz de modulos del QR (true = oscuro) con un borde de 2 modulos. Libreria uqr (MIT). */
export function matrizQR(texto: string): boolean[][] {
  return encode(texto, { ecc: 'M', border: 2 }).data
}

/** Trazado SVG de los modulos oscuros: un rectangulo de 1x1 por modulo, unidos en un solo path. */
export function trazoQR(matriz: boolean[][]): string {
  let d = ''
  matriz.forEach((fila, y) => {
    let x = 0
    while (x < fila.length) {
      if (!fila[x]) {
        x++
        continue
      }
      let fin = x
      while (fin < fila.length && fila[fin]) fin++
      d += `M${x} ${y}h${fin - x}v1h-${fin - x}z`
      x = fin
    }
  })
  return d
}
