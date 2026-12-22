package com.gacelas.administracion.presentation

import com.gacelas.administracion.domain.EventoAdmin
import kotlinx.datetime.Instant
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime

/**
 * Formatos del panel movil. Las fechas del servidor llegan en UTC (timestamptz): se muestran en la hora
 * de Loja, como la web. Antes se cortaba el texto ISO y un evento a las 19:00 salia con la fecha del dia
 * siguiente; al editarlo, la hora UTC se guardaba como si fuera de Loja (cinco horas de diferencia).
 */
internal val ZONA_LOJA = TimeZone.of("America/Guayaquil")

private fun local(iso: String?): LocalDateTime? =
    iso?.let { runCatching { Instant.parse(it).toLocalDateTime(ZONA_LOJA) }.getOrNull() }

private fun dos(n: Int) = n.toString().padStart(2, '0')

/** aaaa-mm-dd en hora de Loja; si el texto no es un instante, sus diez primeros caracteres. */
internal fun fechaLocal(iso: String?): String = local(iso)?.date?.toString() ?: iso?.take(10).orEmpty()

/** aaaa-mm-dd hh:mm en hora de Loja. */
internal fun fechaHoraLocal(iso: String?): String =
    local(iso)?.let { "${it.date} ${dos(it.hour)}:${dos(it.minute)}" } ?: iso?.take(16)?.replace('T', ' ').orEmpty()

/** Valor del campo "Inicio" del formulario de evento (aaaa-mm-ddThh:mm en hora de Loja). */
internal fun entradaEvento(iso: String?): String =
    local(iso)?.let { "${it.date}T${dos(it.hour)}:${dos(it.minute)}" } ?: iso.orEmpty().take(16)

/** Entero con separador de miles es-EC: 2418 -> "2.418". */
internal fun cifra(n: Long): String {
    val txt = kotlin.math.abs(n).toString().reversed().chunked(3).joinToString(".").reversed()
    return if (n < 0) "-$txt" else txt
}

/** Kilometros con un decimal y formato es-EC: 6120.4 -> "6.120,4". */
internal fun kmTexto(v: Double): String {
    val decimas = kotlin.math.round(v * 10).toLong()
    return "${cifra(decimas / 10)},${kotlin.math.abs(decimas % 10)}"
}

internal fun eventoPasado(e: EventoAdmin, ahora: Instant): Boolean =
    e.iniciaEn?.let { runCatching { Instant.parse(it) < ahora }.getOrNull() } == true

/** Primero los proximos (el mas cercano arriba), despues los pasados (el mas reciente arriba). */
internal fun ordenarEventos(lista: List<EventoAdmin>, ahora: Instant): List<EventoAdmin> {
    val ms = { e: EventoAdmin -> e.iniciaEn?.let { runCatching { Instant.parse(it) }.getOrNull() } }
    val (pasados, futuros) = lista.partition { eventoPasado(it, ahora) }
    return futuros.sortedBy { ms(it) ?: Instant.DISTANT_FUTURE } + pasados.sortedByDescending { ms(it) }
}

private val DIAS = listOf("lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo")
private val MESES = listOf("enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre")

/** "Martes, 22 de diciembre" en hora de Loja: el rotulo del Inicio del panel, como en la web. */
internal fun hoyTexto(ahora: Instant): String {
    val f = ahora.toLocalDateTime(ZONA_LOJA)
    return "${DIAS[f.dayOfWeek.ordinal].replaceFirstChar { it.uppercase() }}, ${f.dayOfMonth} de ${MESES[f.monthNumber - 1]}"
}
