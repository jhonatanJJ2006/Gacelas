package com.gacelas.core.sensores

import kotlin.math.abs
import kotlin.math.roundToInt

enum class PrecisionBrujula(val texto: String) { Alta("Alta"), Media("Media"), Baja("Baja") }

/** Reglas de la pantalla de la brujula, iguales en la web (shared/lib/brujula.ts). */
object ReglasBrujula {
    /** Grados de margen en los que se considera que vas en el rumbo fijado. */
    const val MARGEN_RUMBO = 5
    /** Desde aqui se avisa con vibracion que te desviaste. */
    const val DESVIO_AVISO = 20

    private val PUNTOS = listOf("N", "NE", "E", "SE", "S", "SO", "O", "NO")

    fun puntoCardinal(grados: Float): String = PUNTOS[((Rumbo.normalizar(grados) + 22.5f) / 45f).toInt() % 8]

    /** Giro con signo para volver al rumbo fijado: positivo a la derecha, negativo a la izquierda. */
    fun giroHacia(actual: Float, fijado: Float): Int = Rumbo.diferencia(actual, fijado).roundToInt()

    fun textoGiro(giro: Int): String =
        if (abs(giro) <= MARGEN_RUMBO) "Vas en el rumbo" else "Gira ${abs(giro)}° a la ${if (giro > 0) "derecha" else "izquierda"}"

    fun desviado(giro: Int): Boolean = abs(giro) > DESVIO_AVISO

    /** Precision segun SensorManager (3 alta, 2 media, 1 baja, 0 no fiable); null si aun no se sabe. */
    fun precisionPorEstado(estado: Int?): PrecisionBrujula? = when (estado) {
        null -> null
        3 -> PrecisionBrujula.Alta
        2 -> PrecisionBrujula.Media
        else -> if (estado < 0) null else PrecisionBrujula.Baja
    }

    /** Calibrar solo aparece cuando el sensor dice que esta impreciso. */
    fun pideCalibrar(p: PrecisionBrujula?): Boolean = p == PrecisionBrujula.Baja

    /** "2.071 m" con punto de miles. */
    fun textoAltitud(m: Double?): String {
        if (m == null) return "--"
        val n = m.roundToInt()
        val s = abs(n).toString().reversed().chunked(3).joinToString(".").reversed()
        return "${if (n < 0) "-" else ""}$s m"
    }

    /** "-4,00 -79,20": posicion corta con coma decimal. */
    fun textoPosicion(lat: Double, lng: Double): String = "${dosDecimales(lat)} ${dosDecimales(lng)}"

    private fun dosDecimales(x: Double): String {
        val centesimas = (abs(x) * 100).roundToInt()
        val signo = if (x < 0 && centesimas > 0) "-" else ""
        return "$signo${centesimas / 100},${(centesimas % 100).toString().padStart(2, '0')}"
    }
}
