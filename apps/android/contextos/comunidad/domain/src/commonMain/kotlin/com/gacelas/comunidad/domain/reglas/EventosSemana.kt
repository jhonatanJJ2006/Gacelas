package com.gacelas.comunidad.domain.reglas

import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.shared.Fechas
import com.gacelas.shared.ahoraMs
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.daysUntil
import kotlinx.datetime.plus

/** Mismas reglas que la web (contexts/eventos/domain/eventos.ts) para la pantalla de Eventos. */
const val DIA_MS = 86_400_000L

/** Dias, horas y minutos que faltan para el inicio (todo en 0 si ya empezo). */
data class FaltaEvento(val dias: Int, val horas: Int, val minutos: Int)

fun partesFalta(inicioMs: Long, ahora: Long = ahoraMs()): FaltaEvento {
    val d = maxOf(0L, inicioMs - ahora)
    return FaltaEvento((d / DIA_MS).toInt(), ((d % DIA_MS) / 3_600_000L).toInt(), ((d % 3_600_000L) / 60_000L).toInt())
}

/** "Empieza en 2 d 7 h", "Empieza en 3 h", "Empieza en 40 min" o "Ya empezó". */
fun textoEmpieza(inicioMs: Long, ahora: Long = ahoraMs()): String {
    if (inicioMs <= ahora) return "Ya empezó"
    val f = partesFalta(inicioMs, ahora)
    return when {
        f.dias > 0 -> "Empieza en ${f.dias} d ${f.horas} h"
        f.horas > 0 -> "Empieza en ${f.horas} h"
        else -> "Empieza en ${maxOf(1, f.minutos)} min"
    }
}

private val DIA_CORTO = listOf("lun", "mar", "mié", "jue", "vie", "sáb", "dom")
private val MES_CORTO = listOf("ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic")
private val MES_LARGO = listOf("enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre")

/** Rango de la semana que empieza en ese lunes: "lun 14 – dom 20" o "lun 28 dic – dom 3 ene". */
fun rangoSemana(lunes: LocalDate): String {
    val fin = lunes.plus(DatePeriod(days = 6))
    val conMes = lunes.monthNumber != fin.monthNumber
    fun dia(f: LocalDate) = "${DIA_CORTO[f.dayOfWeek.ordinal]} ${f.dayOfMonth}" + if (conMes) " ${MES_CORTO[f.monthNumber - 1]}" else ""
    return "${dia(lunes)} – ${dia(fin)}"
}

/** Dia corto y numero para el bloque de fecha de las portadas: ("SÁB", 19). */
fun bloqueFecha(ms: Long, zona: TimeZone = Fechas.zona()): Pair<String, Int> {
    val f = Fechas.fecha(ms, zona)
    return DIA_CORTO[f.dayOfWeek.ordinal].uppercase() to f.dayOfMonth
}

/** Eventos de una semana; [rango] es null para los eventos sin fecha. */
data class GrupoSemana(val nombre: String, val rango: String?, val eventos: List<Evento>)

/** Agrupa por semana relativa a hoy: Esta semana, Próxima semana, Semana pasada o la del lunes. */
fun agruparPorSemana(eventos: List<Evento>, ahora: Long = ahoraMs(), zona: TimeZone = Fechas.zona()): List<GrupoSemana> {
    val base = Fechas.lunes(Fechas.fecha(ahora, zona))
    val grupos = LinkedHashMap<String, Pair<String?, MutableList<Evento>>>()
    eventos.forEach { e ->
        var nombre = "Sin fecha"
        var rango: String? = null
        e.inicioMs?.let { ini ->
            val lunes = Fechas.lunes(Fechas.fecha(ini, zona))
            rango = rangoSemana(lunes)
            nombre = when (base.daysUntil(lunes) / 7) {
                0 -> "Esta semana"
                1 -> "Próxima semana"
                -1 -> "Semana pasada"
                else -> "Semana del ${lunes.dayOfMonth} de ${MES_LARGO[lunes.monthNumber - 1]}"
            }
        }
        grupos.getOrPut(nombre) { rango to mutableListOf() }.second += e
    }
    return grupos.map { (n, v) -> GrupoSemana(n, v.first, v.second) }
}

/** Ritmo medio (s/km) de las carreras (segundos, km), o null si no hay al menos 1 km registrado. */
fun ritmoMedio(carreras: List<Pair<Int, Double>>): Double? {
    val validas = carreras.filter { it.second > 0 }
    val km = validas.sumOf { it.second }
    val seg = validas.sumOf { it.first }
    return if (km >= 1 && seg > 0) seg / km else null
}
