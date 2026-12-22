package com.gacelas.comunidad.domain.reglas

import com.gacelas.comunidad.domain.modelo.CorredorEvento
import kotlinx.datetime.Instant
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import kotlin.math.roundToInt

/** Una fila de la clasificacion con su puesto (1 = primero). */
data class FilaClasificacion(val c: CorredorEvento, val puesto: Int)

/** Donde iba cada corredor en un segundo de la repeticion. */
data class PosicionRepeticion(val usuarioId: String, val lat: Double, val lng: Double, val distanciaM: Double, val trazo: Int)

data class EstadoRepeticion(val segundo: Int, val total: Int, val posiciones: List<PosicionRepeticion>, val lider: String?)

/** Reglas de En vivo y Evento en vivo (iguales que la web, envivo/domain/transmision.ts). */
object Transmision {
    /** "hace 12 s", "hace 3 min", "hace 2 h"; vacio sin dato. */
    fun hace(ms: Long?, ahora: Long): String {
        if (ms == null) return ""
        val s = ((ahora - ms) / 1000.0).roundToInt().coerceAtLeast(0)
        if (s < 60) return "hace $s s"
        val min = s / 60
        return if (min < 60) "hace $min min" else "hace ${min / 60} h"
    }

    /** Segundos por km; null con menos de 10 m recorridos. */
    fun ritmo(km: Double, segundos: Int): Int? = if (km > 0.01) (segundos / km).toInt() else null

    /** "06:41" en la zona del telefono. */
    fun horaLocal(ms: Long, zona: TimeZone = TimeZone.currentSystemDefault()): String {
        val t = Instant.fromEpochMilliseconds(ms).toLocalDateTime(zona)
        return "${t.hour.toString().padStart(2, '0')}:${t.minute.toString().padStart(2, '0')}"
    }

    /** "a 310 m" o "a 1,47 km" del que va primero. */
    fun textoDistanciaAlPrimero(metros: Double): String {
        if (metros < 1000) return "a ${metros.roundToInt()} m"
        val centesimas = (metros / 10).roundToInt()
        return "a ${centesimas / 100},${(centesimas % 100).toString().padStart(2, '0')} km"
    }

    /** Cuantos siguen corriendo y cuantos terminaron. */
    fun resumen(c: List<CorredorEvento>): Pair<Int, Int> = c.count { !it.terminado } to c.count { it.terminado }

    /** Filas plegadas: los tres primeros y la tuya si vas mas atras. */
    fun filasVisibles(tabla: List<CorredorEvento>, miId: String?, todas: Boolean): List<FilaClasificacion> {
        val filas = tabla.mapIndexed { i, c -> FilaClasificacion(c, i + 1) }
        if (todas) return filas
        val mia = filas.firstOrNull { it.c.usuarioId == miId }
        return filas.take(3) + listOfNotNull(mia?.takeIf { it.puesto > 3 })
    }

    /**
     * Repeticion por tiempo: con [t] entre 0 y 1 del evento, cada corredor avanza a su ritmo medio (quien tardo
     * menos llega antes). Devuelve donde iba cada uno y quien iba primero en ese segundo.
     */
    fun repeticionPorTiempo(c: List<CorredorEvento>, t: Float): EstadoRepeticion {
        val con = c.filter { it.puntos.isNotEmpty() && it.segundos > 0 }
        val total = con.maxOfOrNull { it.segundos } ?: 0
        val segundo = (t.coerceIn(0f, 1f) * total).roundToInt()
        val posiciones = con.map { x ->
            val avance = minOf(1.0, segundo.toDouble() / x.segundos)
            val i = minOf(x.puntos.lastIndex, (avance * x.puntos.lastIndex).toInt())
            PosicionRepeticion(x.usuarioId, x.puntos[i].first, x.puntos[i].second, x.distanciaM * avance, i + 1)
        }
        val primero = posiciones.maxByOrNull { it.distanciaM }
        val lider = if (primero != null && segundo > 0) con.firstOrNull { it.usuarioId == primero.usuarioId }?.nombre else null
        return EstadoRepeticion(segundo, total, posiciones, lider)
    }
}
