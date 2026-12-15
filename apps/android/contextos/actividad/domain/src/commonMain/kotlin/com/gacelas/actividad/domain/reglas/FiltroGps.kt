package com.gacelas.actividad.domain.reglas

import kotlin.math.sqrt

/**
 * Filtro de Kalman sencillo para posiciones GPS (igual que filtroGps.ts de la web).
 *
 * Cada lectura trae su precision (metros). El filtro confia mas en las lecturas precisas y, entre
 * lecturas, deja que la incertidumbre crezca segun lo rapido que puede moverse una persona. Asi el
 * punto del mapa no salta con el ruido ni se congela cuando la senal es debil.
 */
class FiltroGps(private val velocidadProcesoMs: Double = VELOCIDAD_PROCESO_MS) {
    companion object {
        /** Cuanto puede cambiar la velocidad de una persona entre lecturas (m/s). */
        const val VELOCIDAD_PROCESO_MS = 3.0
    }

    data class Filtrada(val lat: Double, val lng: Double, val precisionM: Double)

    private var lat = 0.0
    private var lng = 0.0
    private var tiempoMs = 0L
    /** Varianza en metros cuadrados; negativa = sin estado. */
    private var varianza = -1.0

    val iniciado: Boolean get() = varianza >= 0

    fun reiniciar() { varianza = -1.0 }

    /** Incorpora una lectura y devuelve la posicion filtrada. */
    fun procesar(latL: Double, lngL: Double, tiempoL: Long, precisionL: Float): Filtrada {
        val precision = precisionL.toDouble().coerceAtLeast(1.0)
        if (varianza < 0) {
            lat = latL; lng = lngL; tiempoMs = tiempoL
            varianza = precision * precision
        } else {
            val dt = (tiempoL - tiempoMs).coerceAtLeast(0L) / 1000.0
            if (dt > 0) {
                varianza += dt * velocidadProcesoMs * velocidadProcesoMs
                tiempoMs = tiempoL
            }
            val k = varianza / (varianza + precision * precision)
            lat += k * (latL - lat)
            lng += k * (lngL - lng)
            varianza *= (1 - k)
        }
        return Filtrada(lat, lng, sqrt(varianza))
    }
}
