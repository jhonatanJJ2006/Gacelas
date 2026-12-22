package com.gacelas.administracion.domain

import kotlin.math.roundToInt

/** Medida que se ve en "Tu semana" del Inicio, igual que las pestanas de la web. */
enum class MedidaSemana(val etiqueta: String) { Km("Km"), Carreras("Carreras"), Nuevos("Nuevos") }

/** Semana del Inicio: total de los ultimos 7 dias, cambio frente a los 7 anteriores y barras de 14 dias. */
data class SemanaAdmin(
    val total: Double,
    val previo: Double,
    /** Cambio en % frente a la semana anterior; null si la anterior fue 0. */
    val cambio: Int?,
    val barras: List<Double>,
    val dias: List<String>,
)

/** Misma regla que TuSemana en apps/web/src/contexts/admin/ui/Resumen.tsx. */
fun semanaAdmin(serie: List<DiaEstadistica>, medida: MedidaSemana): SemanaAdmin {
    val valores = serie.sortedBy { it.dia }.takeLast(14).map {
        it.dia to when (medida) {
            MedidaSemana.Km -> it.km
            MedidaSemana.Carreras -> it.carreras
            MedidaSemana.Nuevos -> it.nuevos
        }
    }
    val esta = valores.takeLast(7)
    val antes = valores.dropLast(7).takeLast(7)
    val total = esta.sumOf { it.second }
    val previo = antes.sumOf { it.second }
    val cambio = if (previo > 0) ((total - previo) / previo * 100).roundToInt() else null
    return SemanaAdmin(total, previo, cambio, valores.map { it.second }, valores.map { it.first })
}

/** Cuantas cosas esperan al admin hoy: un SOS activo, casos pendientes y pagos por revisar (una por tipo). */
fun cosasParaHoy(sosActivos: Int, casos: Int, pagos: Int): Int =
    listOf(sosActivos, casos, pagos).count { it > 0 }

/** "Jhonatan Jara" -> "Jhonatan"; sin nombre, null. */
fun primerNombre(nombre: String?): String? = nombre?.trim()?.split(Regex("\\s+"))?.firstOrNull()?.takeIf { it.isNotBlank() }

/** Proximos eventos publicados, el mas cercano primero ([inicioMs] traduce la fecha; null = sin fecha). */
fun proximosEventos(eventos: List<EventoAdmin>, ahoraMs: Long, inicioMs: (EventoAdmin) -> Long?, n: Int = 2): List<EventoAdmin> =
    eventos.mapNotNull { e -> inicioMs(e)?.takeIf { e.publicado && it >= ahoraMs }?.let { e to it } }
        .sortedBy { it.second }.take(n).map { it.first }

/** Pagos por revisar de cada evento (id del evento -> cuantos). */
fun pagosPorEvento(comprobantes: List<ComprobanteAdmin>): Map<String, Int> =
    comprobantes.filter { it.estado == "pendiente" }.groupingBy { it.eventId }.eachCount()
