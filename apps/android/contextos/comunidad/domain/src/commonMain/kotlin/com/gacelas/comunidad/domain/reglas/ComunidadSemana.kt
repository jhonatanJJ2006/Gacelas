package com.gacelas.comunidad.domain.reglas

import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.actividad.domain.reglas.Estadisticas
import com.gacelas.actividad.domain.reglas.Geo
import com.gacelas.comunidad.domain.modelo.Coordenada
import com.gacelas.comunidad.domain.modelo.Publicacion
import com.gacelas.shared.Fechas
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/** Ruta que se puede reconocer en una carrera del feed (oficial o de la comunidad). */
data class RutaReferencia(
    val id: String,
    val nombre: String,
    val distanciaKm: Double,
    val oficial: Boolean,
    val trazo: List<Coordenada>,
)

/** Tu puesto en la tabla completa de la semana y a quien tienes delante. */
data class PosicionSemanal(val puesto: Int, val km: Double, val siguiente: String?, val faltaKm: Double)

/** Tramo del recorrido con su ritmo relativo: 0 lo mas lento, 1 lo mas rapido. */
data class TramoRitmo(val a: Coordenada, val b: Coordenada, val t: Double)

/**
 * Reglas del rediseño de Comunidad (diciembre de 2026), las mismas que la web en
 * comunidad/domain/comunidadSemana.ts y ranking.ts.
 */
object ComunidadSemana {
    /** Distancia maxima (m) entre la salida de la carrera y la de la ruta (igual que 035_ruta_sugerida). */
    const val RADIO_SALIDA_M = 300.0

    /** Tabla completa de km de la semana a partir del feed sin filtrar (propias como "yo"). */
    fun tabla(feed: List<Publicacion>, nombre: String, ahora: Long): List<FilaRanking> {
        val desde = Estadisticas.inicioSemana(ahora)
        val mapa = linkedMapOf<String, FilaRanking>()
        feed.filter { it.inicioMs >= desde }.forEach { p ->
            val clave = if (p.propia) "yo" else p.autorId ?: p.autor
            val previa = mapa[clave]
            mapa[clave] = FilaRanking(if (p.propia) nombre else p.autor, (previa?.km ?: 0.0) + p.distanciaKm, p.propia)
        }
        if ("yo" !in mapa) mapa["yo"] = FilaRanking(nombre, 0.0, true)
        return mapa.values.sortedByDescending { it.km }
    }

    fun posicion(filas: List<FilaRanking>): PosicionSemanal? {
        val i = filas.indexOfFirst { it.propio }
        if (i < 0) return null
        val yo = filas[i]
        val delante = if (i > 0) filas[i - 1] else null
        return PosicionSemanal(i + 1, yo.km, delante?.nombre, delante?.let { max(0.0, it.km - yo.km) + 0.1 } ?: 0.0)
    }

    /**
     * Ruta que corrio la carrera: salio a menos de 300 m de la salida de la ruta y la distancia se
     * parece (15 % o medio km). Gana la oficial y luego la de distancia mas parecida.
     */
    fun rutaDeCarrera(puntos: List<PuntoGps>, distanciaKm: Double, rutas: List<RutaReferencia>): RutaReferencia? {
        val salida = puntos.firstOrNull() ?: return null
        if (distanciaKm <= 0) return null
        return rutas.mapNotNull { r ->
            val inicio = r.trazo.firstOrNull() ?: return@mapNotNull null
            if (r.distanciaKm <= 0) return@mapNotNull null
            if (Geo.haversineM(salida.lat, salida.lng, inicio.lat, inicio.lng) > RADIO_SALIDA_M) return@mapNotNull null
            val dif = abs(distanciaKm - r.distanciaKm)
            if (dif > max(0.5, r.distanciaKm * 0.15)) null else r to (dif - if (r.oficial) 1000 else 0)
        }.minByOrNull { it.second }?.first
    }

    /** Logro corto para el chip del mapa; null si la carrera no tiene uno. */
    fun logro(distanciaKm: Double, desnivelM: Int = 0): String? = when {
        distanciaKm >= 42.195 -> "Maratón"
        distanciaKm >= 21.0975 -> "Media maratón"
        desnivelM >= 300 -> "Montaña +$desnivelM m"
        distanciaKm >= 15 -> "Fondo largo"
        distanciaKm >= 10 -> "Más de 10 km"
        else -> null
    }

    /**
     * Tramos coloreados por ritmo (unos 40), escalados entre el percentil 10 y el 90. Sin tiempos en
     * los puntos devuelve null y el mapa usa un solo degradado.
     */
    fun tramosPorRitmo(puntos: List<PuntoGps>, maxTramos: Int = 40): List<TramoRitmo>? {
        if (puntos.size < 3 || puntos.last().tiempoMs - puntos.first().tiempoMs <= 0) return null
        val paso = max(1, ceil((puntos.size - 1).toDouble() / maxTramos).toInt())
        val crudos = mutableListOf<Triple<PuntoGps, PuntoGps, Double>>()
        var i = 0
        while (i < puntos.size - 1) {
            val fin = min(puntos.size - 1, i + paso)
            var m = 0.0
            for (k in i until fin) m += Geo.haversineM(puntos[k], puntos[k + 1])
            val s = (puntos[fin].tiempoMs - puntos[i].tiempoMs) / 1000.0
            crudos += Triple(puntos[i], puntos[fin], if (s > 0) m / s else 0.0)
            i += paso
        }
        val orden = crudos.map { it.third }.sorted()
        fun p(q: Double) = orden[min(orden.size - 1, floor(q * (orden.size - 1)).toInt())]
        val lento = p(0.1)
        val rango = p(0.9) - lento
        return crudos.map { (a, b, v) ->
            TramoRitmo(Coordenada(a.lat, a.lng), Coordenada(b.lat, b.lng), if (rango > 0) ((v - lento) / rango).coerceIn(0.0, 1.0) else 0.5)
        }
    }

    /** Personas distintas que corrieron hoy (publicaciones de hoy mas quien corre en vivo). */
    fun salieronHoy(feed: List<Publicacion>, enVivo: List<String>, ahora: Long): Int {
        val hoy = Fechas.inicioDia(ahora)
        return (feed.filter { it.inicioMs >= hoy }.map { it.autor } + enVivo).toSet().size
    }
}
