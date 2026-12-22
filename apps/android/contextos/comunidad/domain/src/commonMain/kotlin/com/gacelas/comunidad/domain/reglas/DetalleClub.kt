package com.gacelas.comunidad.domain.reglas

import com.gacelas.comunidad.domain.modelo.RolClub
import com.gacelas.comunidad.domain.modelo.TipoClub
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.Instant
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.isoDayNumber
import kotlinx.datetime.plus
import kotlinx.datetime.toInstant
import kotlinx.datetime.toLocalDateTime
import kotlin.math.roundToLong

/** Proxima salida de un grupo: el instante, el dia corto ("MIÉ") y el dia del mes. */
data class ProximaSalida(val ms: Long, val dia: String, val numero: Int)

/** Reglas de la pantalla de detalle de un grupo o comunidad (iguales que la web, eventos/domain/detalleClub.ts). */
object DetalleClubReglas {
    private val DIAS = listOf("LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM")

    /**
     * Proxima salida segun los dias (1 = lunes … 7 = domingo) y la hora "HH:MM". Sin hora cuenta el dia
     * de hoy si toca salir hoy. null si el grupo no tiene dias.
     */
    fun proximaSalida(dias: List<Int>, hora: String?, ahora: Long, zona: TimeZone = TimeZone.currentSystemDefault()): ProximaSalida? {
        val validos = dias.filter { it in 1..7 }
        if (validos.isEmpty()) return null
        val partes = (hora ?: "00:00").split(":")
        val h = partes.getOrNull(0)?.toIntOrNull()?.coerceIn(0, 23) ?: 0
        val m = partes.getOrNull(1)?.toIntOrNull()?.coerceIn(0, 59) ?: 0
        val hoy = Instant.fromEpochMilliseconds(ahora).toLocalDateTime(zona).date
        for (i in 0..7) {
            val fecha = hoy.plus(DatePeriod(days = i))
            if (fecha.dayOfWeek.isoDayNumber !in validos) continue
            val ms = LocalDateTime(fecha, LocalTime(h, m)).toInstant(zona).toEpochMilliseconds()
            if (hora != null && ms <= ahora) continue
            return ProximaSalida(ms, DIAS[fecha.dayOfWeek.isoDayNumber - 1], fecha.dayOfMonth)
        }
        return null
    }

    /** "Diego Vera" -> "DV"; "ana" -> "A". */
    fun iniciales(nombre: String): String =
        nombre.trim().split(Regex("\\s+")).take(2).mapNotNull { it.firstOrNull()?.uppercaseChar() }.joinToString("").ifEmpty { "?" }

    /** "Ana, Luis y 46 más corren aquí" con los primeros nombres de pila. */
    fun textoCorrenAqui(nombres: List<String>, total: Int): String {
        val pila = nombres.mapNotNull { n -> n.trim().split(Regex("\\s+")).firstOrNull()?.takeIf { it.isNotEmpty() } }
        if (total <= 0 || pila.isEmpty()) return ""
        if (total == 1) return "${pila[0]} corre aquí"
        if (total == 2 && pila.size >= 2) return "${pila[0]} y ${pila[1]} corren aquí"
        val nombrados = pila.take(2)
        return "${nombrados.joinToString(", ")} y ${total - nombrados.size} más corren aquí"
    }

    /** Suma de los km de la semana del ranking del club (un decimal). */
    fun kmSemana(filas: List<FilaRanking>): Double = (filas.sumOf { it.km } * 10).roundToLong() / 10.0

    /** Etiqueta del rol propio bajo el nombre del club. */
    fun textoMiRol(rol: RolClub, tipo: TipoClub): String = when (rol) {
        RolClub.owner -> "Eres fundador"
        RolClub.admin -> "Eres admin"
        else -> if (tipo == TipoClub.comunidad) "Eres parte" else "Eres miembro"
    }
}
