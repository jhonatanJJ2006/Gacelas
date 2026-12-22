package com.gacelas.actividad.domain.reglas

import com.gacelas.actividad.domain.modelo.Carrera
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Tramo de una carrera: los km completos y, al final, el pedazo que sobra. */
data class TramoKm(val numero: Int, val distanciaKm: Double, val segundos: Int) {
    val ritmo: Double get() = segundos / distanciaKm.coerceAtLeast(0.001)
}

/** Un tramo de las dos carreras. diferencia < 0: A fue mas rapida en ese tramo (s/km). */
data class FilaKm(val numero: Int, val distanciaKm: Double, val ritmoA: Double, val ritmoB: Double, val diferencia: Int)

/** Ventaja de A sobre B al llegar a `km`: positiva = A va adelante. */
data class PuntoVentaja(val km: Double, val segundos: Int)

enum class FiltroComparar { Ruta, Parecida, Todas }

/** Reglas de Comparar carreras, las mismas que en la web (comparacion.ts). */
object ComparacionCarreras {
    private const val RADIO_MISMO_LUGAR_M = 200.0
    private const val TOLERANCIA_RUTA = 0.1
    private const val TOLERANCIA_PARECIDA = 0.15

    private fun diferenciaRelativa(a: Double, b: Double): Double {
        val mayor = max(a, b)
        return if (mayor <= 0.0) 1.0 else abs(a - b) / mayor
    }

    /** Misma salida, misma llegada y casi la misma distancia. */
    fun mismaRuta(a: Carrera, b: Carrera): Boolean {
        if (a.puntos.size < 2 || b.puntos.size < 2) return false
        if (diferenciaRelativa(a.distanciaKm, b.distanciaKm) > TOLERANCIA_RUTA) return false
        return Geo.haversineM(a.puntos.first(), b.puntos.first()) <= RADIO_MISMO_LUGAR_M &&
            Geo.haversineM(a.puntos.last(), b.puntos.last()) <= RADIO_MISMO_LUGAR_M
    }

    fun distanciaParecida(a: Carrera, b: Carrera): Boolean = diferenciaRelativa(a.distanciaKm, b.distanciaKm) <= TOLERANCIA_PARECIDA

    /** Las otras carreras para el filtro, las mas recientes primero. */
    fun candidatas(base: Carrera, todas: List<Carrera>, filtro: FiltroComparar): List<Carrera> = todas
        .filter { it.id != base.id }
        .filter {
            when (filtro) {
                FiltroComparar.Ruta -> mismaRuta(base, it)
                FiltroComparar.Parecida -> distanciaParecida(base, it)
                FiltroComparar.Todas -> true
            }
        }
        .sortedByDescending { it.inicioMs }

    /** Misma ruta si hay alguna, si no distancia parecida, si no todas. */
    fun filtroInicial(base: Carrera, todas: List<Carrera>): FiltroComparar = when {
        candidatas(base, todas, FiltroComparar.Ruta).isNotEmpty() -> FiltroComparar.Ruta
        candidatas(base, todas, FiltroComparar.Parecida).isNotEmpty() -> FiltroComparar.Parecida
        else -> FiltroComparar.Todas
    }

    /** Km completos y el tramo final si mide al menos 50 m. Sin parciales no hay tramos. */
    fun tramos(c: Carrera): List<TramoKm> {
        val km = AnalisisCarrera.parcialesPorKm(c.parciales)
        if (km.isEmpty()) return emptyList()
        val out = km.mapIndexed { i, p -> TramoKm(i + 1, p.distanciaKm, p.segundos) }.toMutableList()
        val restoKm = c.distanciaKm - km.sumOf { it.distanciaKm }
        val restoSeg = c.segundos - km.sumOf { it.segundos }
        if (restoKm >= 0.05 && restoSeg > 0) out.add(TramoKm(km.size + 1, restoKm, restoSeg))
        return out
    }

    fun kmAKm(a: Carrera, b: Carrera): List<FilaKm> {
        val ta = tramos(a)
        val tb = tramos(b)
        return (0 until min(ta.size, tb.size)).map { i ->
            FilaKm(ta[i].numero, min(ta[i].distanciaKm, tb[i].distanciaKm), ta[i].ritmo, tb[i].ritmo, (ta[i].ritmo - tb[i].ritmo).roundToInt())
        }
    }

    private fun tiempoHasta(t: List<TramoKm>, metros: Double): Double {
        var seg = 0.0
        var resto = metros
        for (x in t) {
            val m = x.distanciaKm * 1000
            if (resto <= m) return seg + x.segundos * resto / m
            seg += x.segundos
            resto -= m
        }
        return seg
    }

    /** Ventaja acumulada de A sobre B al final de cada tramo, empezando en 0. */
    fun ventaja(a: Carrera, b: Carrera): List<PuntoVentaja> {
        val ta = tramos(a)
        val tb = tramos(b)
        if (ta.isEmpty() || tb.isEmpty()) return emptyList()
        val fin = min(ta.sumOf { it.distanciaKm }, tb.sumOf { it.distanciaKm })
        val marcas = mutableListOf(0.0)
        var acum = 0.0
        for (x in ta) {
            acum += x.distanciaKm
            if (acum >= fin - 1e-6) break
            marcas.add(acum)
        }
        marcas.add(fin)
        return marcas.map { km -> PuntoVentaja(km, (tiempoHasta(tb, km * 1000) - tiempoHasta(ta, km * 1000)).roundToInt()) }
    }

    /** El tramo donde A le saco mas tiempo a B, o donde menos perdio si nunca gano. */
    fun tramoClave(filas: List<FilaKm>): FilaKm? {
        val lista = filas.filter { it.distanciaKm >= 0.95 }.ifEmpty { filas }
        return lista.minByOrNull { it.diferencia }
    }
}
