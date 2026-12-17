package com.gacelas.actividad.domain.reglas

import com.gacelas.shared.Fechas

/**
 * Estado guardado del contador de pasos del dia.
 *
 * El sensor de pasos del telefono (TYPE_STEP_COUNTER en Android) entrega un total acumulado desde el
 * ultimo reinicio. Los pasos de hoy salen de restar [base] (lectura al empezar el dia) a la lectura actual.
 */
data class RegistroPasos(
    /** Fecha local del conteo, AAAA-MM-DD; vacio si nunca se leyo el sensor. */
    val dia: String = "",
    /** Lectura del contador que corresponde a 0 pasos hoy (puede ser negativa tras un reinicio). */
    val base: Long = 0,
    /** Ultima lectura vista del contador; -1 si no hay. */
    val ultimaLectura: Long = -1,
    val pasosHoy: Int = 0,
    /** Pasos de los dias anteriores (clave AAAA-MM-DD), como maximo [PasosDiarios.DIAS_HISTORIAL]. */
    val historial: Map<String, Int> = emptyMap(),
)

data class DiaPasos(val clave: String, val inicioMs: Long, val pasos: Int)

data class ResumenPasos(val total: Int, val promedio: Int, val mejor: DiaPasos?, val diasMeta: Int)

object PasosDiarios {
    /** Meta diaria por defecto. */
    const val META = 10_000
    const val DIAS_HISTORIAL = 8

    fun claveDia(ms: Long): String = Fechas.fecha(ms).toString()

    /**
     * Aplica una lectura del contador acumulado tomada el dia [dia].
     * - Primer uso: la lectura actual es la base (se empieza en 0).
     * - Dia nuevo: el dia anterior pasa al historial; si la ultima lectura fue ayer, la base es esa lectura
     *   (los pasos dados mientras la app no miraba cuentan para hoy); si es mas vieja, se empieza en 0.
     * - Reinicio del telefono (la lectura baja): se conservan los pasos de hoy y se sigue sumando.
     */
    fun registrar(r: RegistroPasos, lectura: Long, dia: String, ayer: String): RegistroPasos {
        if (lectura < 0) return r
        if (r.dia.isEmpty()) return RegistroPasos(dia = dia, base = lectura, ultimaLectura = lectura, pasosHoy = 0)
        if (r.dia != dia) {
            val historial = (r.historial + (r.dia to r.pasosHoy)).recortar()
            val base = if (r.dia == ayer && r.ultimaLectura in 0..lectura) r.ultimaLectura else lectura
            return RegistroPasos(dia, base, lectura, (lectura - base).toInt(), historial)
        }
        // Reinicio: el contador volvio a empezar cerca de 0.
        val base = if (r.ultimaLectura >= 0 && lectura < r.ultimaLectura) -r.pasosHoy.toLong() else r.base
        val pasos = (lectura - base).coerceIn(0, Int.MAX_VALUE.toLong()).toInt()
        return r.copy(base = base, ultimaLectura = lectura, pasosHoy = pasos)
    }

    /** Pasos de hoy a la hora [ahoraMs]: 0 si lo guardado es de otro dia. */
    fun hoy(r: RegistroPasos, ahoraMs: Long): Int = if (r.dia == claveDia(ahoraMs)) r.pasosHoy else 0

    /** Pasos de lunes a domingo de la semana de [ahoraMs]; 0 en los dias sin datos. */
    fun semana(r: RegistroPasos, ahoraMs: Long): List<Int> {
        val lunes = Fechas.sumarDias(Fechas.inicioDia(ahoraMs), -Fechas.diaSemana(ahoraMs))
        return (0 until 7).map { i ->
            val clave = claveDia(Fechas.sumarDias(lunes, i))
            if (clave == r.dia) r.pasosHoy else r.historial[clave] ?: 0
        }
    }

    /** Ultimos [n] dias con su fecha, de hoy hacia atras; 0 en los dias sin datos. */
    fun ultimosDias(r: RegistroPasos, ahoraMs: Long, n: Int = DIAS_HISTORIAL): List<DiaPasos> {
        val hoy = Fechas.inicioDia(ahoraMs)
        return (0 until n).map { i ->
            val inicio = Fechas.sumarDias(hoy, -i)
            val clave = claveDia(inicio)
            DiaPasos(clave, inicio, if (clave == r.dia) r.pasosHoy else r.historial[clave] ?: 0)
        }
    }

    /** Resumen de lunes a hoy: total, promedio por dia transcurrido, mejor dia y dias con la meta cumplida. */
    fun resumenSemana(r: RegistroPasos, ahoraMs: Long, meta: Int = META): ResumenPasos {
        val transcurridos = Fechas.diaSemana(ahoraMs) + 1
        val dias = ultimosDias(r, ahoraMs, transcurridos)
        val total = dias.sumOf { it.pasos }
        return ResumenPasos(
            total = total,
            promedio = total / transcurridos,
            mejor = dias.filter { it.pasos > 0 }.maxByOrNull { it.pasos },
            diasMeta = dias.count { meta > 0 && it.pasos >= meta },
        )
    }

    private fun Map<String, Int>.recortar(): Map<String, Int> =
        entries.sortedBy { it.key }.takeLast(DIAS_HISTORIAL).associate { it.key to it.value }

    /** Texto con separador de miles a la espanola: 10.000. */
    fun texto(pasos: Int): String = pasos.toString().reversed().chunked(3).joinToString(".").reversed()
}
