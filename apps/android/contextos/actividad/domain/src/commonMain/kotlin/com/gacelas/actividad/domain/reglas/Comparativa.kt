package com.gacelas.actividad.domain.reglas

import com.gacelas.actividad.domain.modelo.Carrera
import kotlin.math.roundToInt

/** Fila de "Frente a tu promedio": valor de la carrera, promedio de las demas y mejora en %. */
data class FilaComparativa(val clave: Clave, val valor: Double, val promedio: Double, val mejora: Int) {
    enum class Clave { Distancia, Ritmo, Desnivel }
}

/** Paridad con compararConPromedio() de la web (comparativa.ts): ultimas [n] otras carreras. */
object Comparativa {
    private fun ritmo(c: Carrera): Double? = if (c.distanciaKm > 0.01) c.segundos / c.distanciaKm else null

    fun conPromedio(c: Carrera, todas: List<Carrera>, n: Int = 10): List<FilaComparativa>? {
        val otras = todas.filter { it.id != c.id && it.distanciaKm > 0.01 }.sortedByDescending { it.inicioMs }.take(n)
        if (otras.isEmpty()) return null
        fun prom(f: (Carrera) -> Double) = otras.sumOf(f) / otras.size
        fun rel(a: Double, b: Double) = if (b > 0) (((a - b) / b) * 100).roundToInt() else 0
        val filas = mutableListOf<FilaComparativa>()
        val pd = prom { it.distanciaKm }
        filas += FilaComparativa(FilaComparativa.Clave.Distancia, c.distanciaKm, pd, rel(c.distanciaKm, pd))
        ritmo(c)?.let { r ->
            val pr = prom { ritmo(it) ?: 0.0 }
            filas += FilaComparativa(FilaComparativa.Clave.Ritmo, r, pr, -rel(r, pr))
        }
        val pe = prom { it.desnivelM.toDouble() }
        filas += FilaComparativa(FilaComparativa.Clave.Desnivel, c.desnivelM.toDouble(), pe, rel(c.desnivelM.toDouble(), pe))
        return filas
    }
}
