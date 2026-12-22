package com.gacelas.comunidad.domain.reglas

import com.gacelas.shared.Fechas
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.plus

/** Mismas reglas que la web (contexts/eventos/domain/crearEvento.ts) para Crear evento en tres pasos. */
data class BorradorEvento(
    val titulo: String = "",
    val descripcion: String = "",
    val tipo: String = "grupal",
    /** AAAA-MM-DD en la zona del teléfono. */
    val fecha: String = "",
    /** HH:MM */
    val hora: String = "",
    val ubicacion: String = "",
    val distanciaKm: Int = 5,
    val rutaId: String? = null,
    val conCupo: Boolean = false,
    val cupo: Int = 30,
)

val HORAS_RAPIDAS = listOf("05:30", "06:00", "06:30", "07:00")
val DISTANCIAS_RAPIDAS = listOf(5, 10, 21, 42)

private val DIAS_CORTOS = listOf("LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM")

data class DiaElegible(val fecha: String, val dia: String, val numero: Int)

/** Los próximos [n] días desde hoy para elegir con un toque. */
fun diasProximos(ahoraMs: Long, n: Int = 7, zona: TimeZone = Fechas.zona()): List<DiaElegible> {
    val hoy: LocalDate = Fechas.fecha(ahoraMs, zona)
    return (0 until n).map { i ->
        val d = hoy.plus(DatePeriod(days = i))
        DiaElegible(d.toString(), DIAS_CORTOS[d.dayOfWeek.ordinal], d.dayOfMonth)
    }
}

/** Error del paso (1, 2 o 3) o null. El paso 1 pide nombre, día y hora; el 2, lugar y distancia. */
fun errorPaso(paso: Int, b: BorradorEvento): String? {
    val p1 = when {
        b.titulo.trim().length < 3 -> "El título debe tener al menos 3 caracteres"
        b.fecha.isBlank() -> "Elige el día"
        b.hora.isBlank() -> "Elige la hora"
        else -> null
    }
    if (paso == 1) return p1
    val p2 = when {
        b.ubicacion.isBlank() -> "Indica el punto de encuentro"
        b.distanciaKm !in 1..100 -> "La distancia debe estar entre 1 y 100 km"
        else -> null
    }
    return if (paso == 2) p2 else p1 ?: p2
}

/** Sube o baja la distancia en pasos de 1 km, entre 1 y 100. */
fun ajustarDistancia(km: Int, delta: Int) = (km + delta).coerceIn(1, 100)

/** Sube o baja el cupo en pasos de 5, entre 1 y 5000. */
fun ajustarCupo(cupo: Int, delta: Int) = (cupo + delta).coerceIn(1, 5000)
