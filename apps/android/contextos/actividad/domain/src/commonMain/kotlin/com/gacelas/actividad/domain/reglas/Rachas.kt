package com.gacelas.actividad.domain.reglas

import com.gacelas.shared.Fechas

import com.gacelas.actividad.domain.modelo.Carrera

/** Estado de rachas. Misma logica que public.recalcular_racha en Supabase. */
data class Racha(
    val diaria: Int = 0,
    val mejorDiaria: Int = 0,
    val ultimoDiaMs: Long? = null,
    val semanal: Int = 0,
    val mejorSemanal: Int = 0,
    val metaSemanal: Int = 3,
    val carrerasSemana: Int = 0,
)

data class CeldaCalor(val diaMs: Long, val km: Double, val futuro: Boolean)

object Rachas {
    fun inicioDia(ms: Long): Long = Fechas.inicioDia(ms)

    fun sumarDias(ms: Long, n: Int): Long = Fechas.sumarDias(ms, n)

    fun inicioSemana(ms: Long): Long {
        val d = inicioDia(ms)
        return Fechas.sumarDias(d, -Fechas.diaSemana(d))
    }

    private class Islas(val mejor: Int, val finales: Map<Long, Int>, val ultimo: Long?)

    private fun islas(claves: Collection<Long>, paso: (Long) -> Long): Islas {
        var mejor = 0
        var actual = 0
        var previo: Long? = null
        val finales = HashMap<Long, Int>()
        for (k in claves.toSet().sorted()) {
            actual = if (previo != null && paso(previo) == k) actual + 1 else 1
            mejor = maxOf(mejor, actual)
            finales[k] = actual
            previo = k
        }
        return Islas(mejor, finales, previo)
    }

    fun calcular(carreras: List<Carrera>, ahoraMs: Long, metaSemanal: Int = 3): Racha {
        val hoy = inicioDia(ahoraMs)
        val dias = islas(carreras.map { inicioDia(it.inicioMs) }) { sumarDias(it, 1) }
        val diaria = dias.ultimo?.takeIf { it >= sumarDias(hoy, -1) }?.let { dias.finales[it] } ?: 0

        val porSemana = carreras.groupingBy { inicioSemana(it.inicioMs) }.eachCount()
        val semanas = islas(porSemana.filterValues { it >= metaSemanal }.keys) { sumarDias(it, 7) }
        val actual = inicioSemana(ahoraMs)
        val semanal = semanas.ultimo?.takeIf { it >= sumarDias(actual, -7) }?.let { semanas.finales[it] } ?: 0

        return Racha(diaria, dias.mejor, dias.ultimo, semanal, semanas.mejor, metaSemanal, porSemana[actual] ?: 0)
    }

    /** La racha diaria sigue viva pero hoy aun no se corrio. */
    fun enRiesgo(r: Racha, ahoraMs: Long): Boolean = r.diaria > 0 && (r.ultimoDiaMs ?: Long.MAX_VALUE) < inicioDia(ahoraMs)

    /** `semanas` columnas de lunes a domingo que terminan en la semana actual. */
    fun mapaCalor(carreras: List<Carrera>, ahoraMs: Long, semanas: Int = 12): List<List<CeldaCalor>> {
        val km = carreras.groupBy { inicioDia(it.inicioMs) }.mapValues { (_, l) -> l.sumOf { it.distanciaKm } }
        val primera = sumarDias(inicioSemana(ahoraMs), -7 * (semanas - 1))
        val hoy = inicioDia(ahoraMs)
        return List(semanas) { w ->
            List(7) { d ->
                val dia = sumarDias(primera, w * 7 + d)
                CeldaCalor(dia, km[dia] ?: 0.0, dia > hoy)
            }
        }
    }

    /** Hitos de racha diaria (igual que HITOS_RACHA de la web, vistaRacha.ts). */
    val HITOS = listOf(3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365)

    /** Proximo hito estrictamente mayor que [dias] y el anterior (para la barra de avance). */
    fun proximoHito(dias: Int): Pair<Int, Int> {
        val i = HITOS.indexOfFirst { it > dias }
        if (i == -1) return (dias + 100 - dias % 100) to (dias - dias % 100)
        return HITOS[i] to (if (i == 0) 0 else HITOS[i - 1])
    }

    /** Fase, hito y textos de la vista de racha (paridad con vistaRacha() de la web). */
    fun vista(r: Racha, ahoraMs: Long): VistaRacha {
        val fase = when {
            r.diaria <= 0 -> FaseRacha.Apagada
            enRiesgo(r, ahoraMs) -> FaseRacha.Riesgo
            else -> FaseRacha.Encendida
        }
        val (hito, anterior) = proximoHito(r.diaria)
        val avance = ((r.diaria - anterior).toFloat() / maxOf(1, hito - anterior)).coerceIn(0f, 1f)
        fun dias(n: Int) = if (n == 1) "día" else "días"
        val titulo = when (fase) {
            FaseRacha.Apagada -> "Enciende tu racha"
            FaseRacha.Riesgo -> "Tu racha se apaga hoy"
            FaseRacha.Encendida -> if (r.diaria >= 7) "Estás en llamas" else "Racha encendida"
        }
        val mensaje = when (fase) {
            FaseRacha.Apagada -> if (r.mejorDiaria > 0) "Tu mejor racha fue de " + r.mejorDiaria + " " + dias(r.mejorDiaria) + ". Corre hoy y empieza una nueva."
            else "Corre hoy aunque sean 2 km y empieza a sumar días seguidos."
            FaseRacha.Riesgo -> "Aún no corres hoy. Sal antes de medianoche para no perder " + r.diaria + " " + dias(r.diaria) + "."
            FaseRacha.Encendida -> "Hoy ya sumaste. Vuelve mañana para llegar a " + (r.diaria + 1) + " " + dias(r.diaria + 1) + "."
        }
        return VistaRacha(fase, r.diaria, hito, maxOf(0, hito - r.diaria), avance, titulo, mensaje)
    }
}

enum class FaseRacha { Encendida, Riesgo, Apagada }

data class VistaRacha(
    val fase: FaseRacha,
    val dias: Int,
    val hito: Int,
    val faltan: Int,
    /** 0 a 1: avance desde el hito anterior hasta el proximo. */
    val avanceHito: Float,
    val titulo: String,
    val mensaje: String,
)

