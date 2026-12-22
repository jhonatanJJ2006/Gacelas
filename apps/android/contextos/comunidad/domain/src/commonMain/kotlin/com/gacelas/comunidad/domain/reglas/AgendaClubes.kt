package com.gacelas.comunidad.domain.reglas

import com.gacelas.comunidad.domain.modelo.Club
import com.gacelas.comunidad.domain.modelo.TipoClub

/** Loja (Ecuador) no cambia de hora: UTC-5 todo el año, igual que la web. */
const val DESFASE_LOJA_MS = -5 * 3_600_000L
private const val UN_DIA_MS = 86_400_000L
private val DIAS_SALIDA = listOf("Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom")

private fun horaYMinuto(hora: String?): Pair<Int, Int> {
    val p = (hora ?: "00:00").split(":")
    return (p.getOrNull(0)?.toIntOrNull() ?: 0) to (p.getOrNull(1)?.toIntOrNull() ?: 0)
}

/** Dia de la semana (1 = lunes ... 7 = domingo) de un dia contado desde 1970-01-01, que fue jueves. */
private fun diaSemana(diaEpoca: Long) = (((diaEpoca + 3) % 7 + 7) % 7 + 1).toInt()

/** Proxima salida del grupo (dias 1 = lunes, hora "HH:MM" de Loja) despues de [ahora]; null sin dias. */
fun proximaSalida(dias: List<Int>, hora: String?, ahora: Long): Long? {
    if (dias.isEmpty()) return null
    val (h, m) = horaYMinuto(hora)
    val hoy = (ahora + DESFASE_LOJA_MS).floorDiv(UN_DIA_MS)
    for (i in 0..7) {
        val dia = hoy + i
        val ms = dia * UN_DIA_MS + h * 3_600_000L + m * 60_000L - DESFASE_LOJA_MS
        if (diaSemana(dia) in dias && ms > ahora) return ms
    }
    return null
}

/** "Hoy 06:00", "Mañana 06:00" o "Sáb 15, 06:00" (hora de Loja), como la web. */
fun textoSalida(ms: Long, ahora: Long): String {
    val local = ms + DESFASE_LOJA_MS
    val dia = local.floorDiv(UN_DIA_MS)
    val dif = dia - (ahora + DESFASE_LOJA_MS).floorDiv(UN_DIA_MS)
    val minutos = local.mod(UN_DIA_MS) / 60_000L
    val hora = "${(minutos / 60).toString().padStart(2, '0')}:${(minutos % 60).toString().padStart(2, '0')}"
    if (dif == 0L) return "Hoy $hora"
    if (dif == 1L) return "Mañana $hora"
    val diaMes = kotlinx.datetime.LocalDate.fromEpochDays(dia.toInt()).dayOfMonth
    return "${DIAS_SALIDA[diaSemana(dia) - 1]} $diaMes, $hora"
}

/** Tus grupos con su proxima salida, de la mas cercana a la mas lejana. */
fun agendaGrupos(clubes: List<Club>, mios: Set<String>, ahora: Long): List<Pair<Club, Long>> =
    clubes.filter { it.tipo == TipoClub.grupo && it.id in mios }
        .mapNotNull { c -> proximaSalida(c.dias, c.hora, ahora)?.let { c to it } }
        .sortedBy { it.second }

/** Los [n] grupos con mas km de sus miembros (solo los que tienen km). */
fun rankingGrupos(clubes: List<Club>, km: Map<String, Double>, n: Int = 5): List<Pair<Club, Double>> =
    clubes.filter { it.tipo == TipoClub.grupo }
        .mapNotNull { c -> km[c.id]?.takeIf { it > 0 }?.let { c to it } }
        .sortedByDescending { it.second }
        .take(n)
