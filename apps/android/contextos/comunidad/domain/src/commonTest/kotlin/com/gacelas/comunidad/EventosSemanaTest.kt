package com.gacelas.comunidad

import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.reglas.DIA_MS
import com.gacelas.comunidad.domain.reglas.FaltaEvento
import com.gacelas.comunidad.domain.reglas.agruparPorSemana
import com.gacelas.comunidad.domain.reglas.bloqueFecha
import com.gacelas.comunidad.domain.reglas.partesFalta
import com.gacelas.comunidad.domain.reglas.rangoSemana
import com.gacelas.comunidad.domain.reglas.ritmoMedio
import com.gacelas.comunidad.domain.reglas.textoEmpieza
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toInstant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class EventosSemanaTest {
    private val z = TimeZone.UTC
    private fun ms(a: Int, m: Int, d: Int, h: Int = 6) = LocalDateTime(a, m, d, h, 0).toInstant(z).toEpochMilliseconds()
    private fun ev(id: String, ini: Long?) = Evento(id, id, "", "", "", "", 0, 5, inicioMs = ini)

    @Test fun cuentaRegresiva() {
        val ahora = ms(2026, 12, 16, 10)
        assertEquals(FaltaEvento(2, 7, 30), partesFalta(ahora + 2 * DIA_MS + 7 * 3_600_000L + 30 * 60_000L, ahora))
        assertEquals(FaltaEvento(0, 0, 0), partesFalta(ahora - 1000, ahora))
        assertEquals("Empieza en 2 d 7 h", textoEmpieza(ahora + 2 * DIA_MS + 7 * 3_600_000L, ahora))
        assertEquals("Empieza en 3 h", textoEmpieza(ahora + 3 * 3_600_000L, ahora))
        assertEquals("Empieza en 1 min", textoEmpieza(ahora + 10_000L, ahora))
        assertEquals("Ya empezó", textoEmpieza(ahora, ahora))
    }

    @Test fun rangoYBloque() {
        assertEquals("lun 14 – dom 20", rangoSemana(LocalDate(2026, 12, 14)))
        assertEquals("lun 28 dic – dom 3 ene", rangoSemana(LocalDate(2026, 12, 28)))
        assertEquals("SÁB" to 19, bloqueFecha(ms(2026, 12, 19), z))
    }

    @Test fun agrupaPorSemanaRelativa() {
        val ahora = ms(2026, 12, 16, 10) // miercoles
        val g = agruparPorSemana(
            listOf(ev("a", ms(2026, 12, 19)), ev("b", ms(2026, 12, 21)), ev("c", ms(2026, 12, 20)), ev("d", ms(2027, 1, 5)), ev("e", ms(2026, 12, 9)), ev("f", null)),
            ahora, z,
        )
        assertEquals(listOf("Esta semana", "Próxima semana", "Semana del 4 de enero", "Semana pasada", "Sin fecha"), g.map { it.nombre })
        assertEquals(listOf("a", "c"), g[0].eventos.map { it.id })
        assertEquals("lun 14 – dom 20", g[0].rango)
        assertNull(g.last().rango)
    }

    @Test fun ritmoMedioSoloConDistancia() {
        assertEquals(300.0, ritmoMedio(listOf(1500 to 5.0, 600 to 0.0))!!, 1e-9)
        assertNull(ritmoMedio(listOf(200 to 0.5)))
        assertNull(ritmoMedio(emptyList()))
    }
}
