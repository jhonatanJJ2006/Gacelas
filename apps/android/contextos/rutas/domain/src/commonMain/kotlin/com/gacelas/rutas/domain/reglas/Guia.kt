package com.gacelas.rutas.domain.reglas

import com.gacelas.shared.grados
import com.gacelas.shared.rad

import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.roundToInt

/** Indicacion de navegacion sobre la ruta elegida. */
data class Indicacion(
    /** Metros recorridos sobre la ruta (proyeccion de la posicion). */
    val avanceM: Double,
    /** Metros que faltan hasta la meta. */
    val restanteM: Double,
    /** Metros hasta el proximo giro (o hasta la meta si no hay mas giros). */
    val hastaGiroM: Double,
    val texto: String,
    val llegada: Boolean,
    /** Distancia de la posicion a la ruta: si es grande, el corredor se salio. */
    val desvioM: Double,
)

/** Indicaciones para llegar al inicio de la ruta desde donde esta el corredor. */
data class CaminoAlInicio(
    /** Metros que faltan: por calles si hay camino, si no en linea recta. */
    val distanciaM: Double,
    /** Rumbo hacia el inicio (o hacia el siguiente tramo del camino) en grados desde el norte. */
    val rumbo: Double,
    /** Minutos caminando a 5 km/h. */
    val minutosCaminando: Int,
    val llegaste: Boolean,
    /** Linea que se dibuja en el mapa, desde la posicion hasta el inicio. */
    val linea: List<Pair<Double, Double>> = emptyList(),
    /** true si la linea sigue las calles; false si es la recta de respaldo. */
    val porCalles: Boolean = false,
)

/**
 * Camino a pie por calles hasta el inicio de la ruta, tal como lo devolvio el servicio de rutas
 * (empieza donde estaba el corredor al pedirlo). Igual que CaminoCalles de la web (guia.ts).
 */
data class CaminoCalles(
    val puntos: List<Pair<Double, Double>>,
    /** Inicio de la ruta para el que se pidio: si la ruta cambia, el camino ya no sirve. */
    val destino: Pair<Double, Double>,
)

/** Cuando se pidio el ultimo camino y si fallo (sin red o servicio caido). */
data class PedidoCamino(val ms: Long, val fallo: Boolean)

/**
 * Guia de navegacion calculada solo con la geometria de la ruta (funciona sin red):
 * proyecta la posicion sobre la polilinea, mide lo que falta y detecta giros por cambio de rumbo.
 */
object Guia {
    const val GIRO_MIN_GRADOS = 35.0
    const val LLEGADA_M = 25.0
    const val DESVIO_M = 50.0

    private fun xy(origen: Pair<Double, Double>, p: Pair<Double, Double>): Pair<Double, Double> {
        val kx = 111_320.0 * cos(rad(origen.first))
        return (p.second - origen.second) * kx to (p.first - origen.first) * 110_540.0
    }

    fun distanciaM(a: Pair<Double, Double>, b: Pair<Double, Double>): Double = xy(a, b).let { hypot(it.first, it.second) }

    fun longitudM(trazo: List<Pair<Double, Double>>): Double = trazo.zipWithNext { a, b -> distanciaM(a, b) }.sum()

    private fun rumbo(a: Pair<Double, Double>, b: Pair<Double, Double>): Double = xy(a, b).let { grados(atan2(it.first, it.second)) }

    /** Rumbo de [a] hacia [b] en grados desde el norte (0..360). */
    fun rumboHacia(a: Pair<Double, Double>, b: Pair<Double, Double>): Double = (rumbo(a, b) + 360.0) % 360.0

    /** Si el corredor se aleja mas que esto del camino por calles, se pide otro. */
    const val DESVIO_CAMINO_M = 40.0
    /** Espera minima entre pedidos al servicio de rutas (su uso justo pide pocas consultas). */
    const val ESPERA_CAMINO_MS = 15_000L
    /** Tras un fallo se reintenta mas tarde; mientras, linea recta. */
    const val ESPERA_TRAS_FALLO_MS = 60_000L
    /** Mas cerca que esto del inicio la linea recta basta. */
    const val CERCA_DEL_INICIO_M = 2 * LLEGADA_M
    /** Mas lejos que esto no tiene sentido pedir un camino a pie. */
    const val LEJOS_DEL_INICIO_M = 20_000.0

    private fun mismoPunto(a: Pair<Double, Double>, b: Pair<Double, Double>, toleranciaM: Double = 5.0) = distanciaM(a, b) <= toleranciaM

    /** Lo que queda del camino desde [p]: la posicion, su proyeccion y los vertices siguientes. */
    fun restoDelCamino(camino: List<Pair<Double, Double>>, p: Pair<Double, Double>): List<Pair<Double, Double>> {
        if (camino.size < 2) return listOf(p) + camino
        var mejor = Double.MAX_VALUE
        var indice = 1
        var proyectado = camino[0]
        for (i in 1 until camino.size) {
            val a = camino[i - 1]; val b = camino[i]
            val (bx, by) = xy(a, b)
            val (px, py) = xy(a, p)
            val l2 = bx * bx + by * by
            val t = if (l2 == 0.0) 0.0 else ((px * bx + py * by) / l2).coerceIn(0.0, 1.0)
            val d = hypot(px - t * bx, py - t * by)
            if (d < mejor) {
                mejor = d; indice = i
                proyectado = (a.first + (b.first - a.first) * t) to (a.second + (b.second - a.second) * t)
            }
        }
        val resto = mutableListOf(p)
        if (!mismoPunto(p, proyectado, 1.0)) resto += proyectado
        for (c in camino.drop(indice)) if (!mismoPunto(resto.last(), c, 0.5)) resto += c
        return resto
    }

    /** Punto a [metros] de distancia a lo largo de la linea (o su final si es mas corta). */
    fun puntoAlRecorrer(linea: List<Pair<Double, Double>>, metros: Double): Pair<Double, Double> {
        var acumulado = 0.0
        for ((a, b) in linea.zipWithNext()) {
            val tramo = distanciaM(a, b)
            if (tramo > 0 && acumulado + tramo >= metros) {
                val t = (metros - acumulado) / tramo
                return (a.first + (b.first - a.first) * t) to (a.second + (b.second - a.second) * t)
            }
            acumulado += tramo
        }
        return linea.last()
    }

    private fun caminoVigente(calles: CaminoCalles, inicio: Pair<Double, Double>, p: Pair<Double, Double>) =
        calles.puntos.size >= 2 && mismoPunto(calles.destino, inicio) && proyectar(calles.puntos, p).second <= DESVIO_CAMINO_M

    /**
     * Como llegar al inicio de la ruta. Con [calles] (camino a pie del servicio de rutas) mide y dibuja
     * el camino que queda por las calles; sin el, o si el corredor ya se aparto, usa la linea recta.
     */
    fun caminoAlInicio(trazo: List<Pair<Double, Double>>, posicion: Pair<Double, Double>, calles: CaminoCalles? = null): CaminoAlInicio? {
        val inicio = trazo.firstOrNull() ?: return null
        val recta = distanciaM(posicion, inicio)
        val llegaste = recta <= LLEGADA_M
        if (calles != null && !llegaste && caminoVigente(calles, inicio, posicion)) {
            val linea = restoDelCamino(calles.puntos, posicion).toMutableList()
            if (!mismoPunto(linea.last(), inicio, 3.0)) linea += inicio
            val d = longitudM(linea)
            return CaminoAlInicio(d, rumboHacia(posicion, puntoAlRecorrer(linea, 20.0)), (d / 83.0).roundToInt().coerceAtLeast(1), llegaste, linea, porCalles = true)
        }
        return CaminoAlInicio(recta, rumboHacia(posicion, inicio), (recta / 83.0).roundToInt().coerceAtLeast(1), llegaste, listOf(posicion, inicio))
    }

    /**
     * Si conviene pedir (otra vez) el camino a pie: no hay camino, la ruta cambio o el corredor se
     * aparto de el. Respeta una espera entre pedidos, mas larga tras un fallo.
     */
    fun debePedirCamino(calles: CaminoCalles?, inicio: Pair<Double, Double>, posicion: Pair<Double, Double>, ultimo: PedidoCamino?, ahoraMs: Long): Boolean {
        val recta = distanciaM(posicion, inicio)
        if (recta <= CERCA_DEL_INICIO_M || recta > LEJOS_DEL_INICIO_M) return false
        if (ultimo != null && ahoraMs - ultimo.ms < (if (ultimo.fallo) ESPERA_TRAS_FALLO_MS else ESPERA_CAMINO_MS)) return false
        return calles == null || !caminoVigente(calles, inicio, posicion)
    }

    private val PUNTOS_CARDINALES = listOf("norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste")

    /** "hacia el noreste": para decir hacia donde caminar sin un servicio de direcciones. */
    fun haciaDonde(rumbo: Double): String = "hacia el " + PUNTOS_CARDINALES[(((rumbo % 360.0) + 360.0) % 360.0 / 45.0).roundToInt() % 8]

    /** Giro con signo en grados (-180..180]: positivo a la derecha. */
    fun giro(a: Pair<Double, Double>, b: Pair<Double, Double>, c: Pair<Double, Double>): Double {
        var d = rumbo(b, c) - rumbo(a, b)
        while (d > 180) d -= 360
        while (d <= -180) d += 360
        return d
    }

    /** Proyecta [p] sobre la ruta: (metros desde el inicio, distancia a la ruta). */
    fun proyectar(trazo: List<Pair<Double, Double>>, p: Pair<Double, Double>): Pair<Double, Double> {
        var mejor = Double.MAX_VALUE
        var avance = 0.0
        var acumulado = 0.0
        for ((a, b) in trazo.zipWithNext()) {
            val (bx, by) = xy(a, b)
            val (px, py) = xy(a, p)
            val l2 = bx * bx + by * by
            val t = if (l2 == 0.0) 0.0 else ((px * bx + py * by) / l2).coerceIn(0.0, 1.0)
            val d = hypot(px - t * bx, py - t * by)
            val largo = kotlin.math.sqrt(l2)
            if (d < mejor) { mejor = d; avance = acumulado + t * largo }
            acumulado += largo
        }
        return avance to mejor
    }

    fun calcular(trazo: List<Pair<Double, Double>>, posicion: Pair<Double, Double>?): Indicacion? {
        if (trazo.size < 2) return null
        val total = longitudM(trazo)
        val (avance, desvio) = posicion?.let { proyectar(trazo, it) } ?: (0.0 to 0.0)
        val restante = (total - avance).coerceAtLeast(0.0)
        if (posicion != null && restante <= LLEGADA_M && desvio <= DESVIO_M) return Indicacion(avance, 0.0, 0.0, "Llegaste a tu destino", true, desvio)
        // Distancia acumulada hasta cada vertice intermedio, y su giro.
        var acumulado = 0.0
        for (i in 1 until trazo.lastIndex) {
            acumulado += distanciaM(trazo[i - 1], trazo[i])
            if (acumulado <= avance + 5) continue
            val g = giro(trazo[i - 1], trazo[i], trazo[i + 1])
            if (abs(g) >= GIRO_MIN_GRADOS) {
                val lado = if (g > 0) "derecha" else "izquierda"
                val texto = if (abs(g) >= 120) "Giro cerrado a la $lado" else "Gira a la $lado"
                return Indicacion(avance, restante, acumulado - avance, texto, false, desvio)
            }
        }
        return Indicacion(avance, restante, restante, "Continúa recto hasta la meta", false, desvio)
    }
}
