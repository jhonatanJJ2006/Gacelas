package com.gacelas.comunidad

import com.gacelas.comunidad.domain.reglas.BorradorEvento
import com.gacelas.comunidad.domain.reglas.DiaElegible
import com.gacelas.comunidad.domain.reglas.ajustarCupo
import com.gacelas.comunidad.domain.reglas.ajustarDistancia
import com.gacelas.comunidad.domain.reglas.diasProximos
import com.gacelas.comunidad.domain.reglas.errorPaso
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toInstant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class CrearEventoTest {
    private val zona = TimeZone.of("America/Guayaquil")
    private fun ms(t: String) = LocalDateTime.parse(t).toInstant(zona).toEpochMilliseconds()

    @Test
    fun ofreceLosProximosSieteDias() {
        val dias = diasProximos(ms("2026-12-21T10:00"), zona = zona)
        assertEquals(7, dias.size)
        assertEquals(DiaElegible("2026-12-21", "LUN", 21), dias[0])
        assertEquals(DiaElegible("2026-12-26", "SÁB", 26), dias[5])
        assertEquals(listOf("2026-12-30", "2026-12-31", "2027-01-01"), diasProximos(ms("2026-12-30T08:00"), 3, zona).map { it.fecha })
    }

    @Test
    fun cadaPasoPideSoloLoSuyo() {
        val b = BorradorEvento()
        assertEquals("El título debe tener al menos 3 caracteres", errorPaso(1, b))
        assertEquals("Elige el día", errorPaso(1, b.copy(titulo = "Fondo")))
        val p1 = b.copy(titulo = "Fondo", fecha = "2026-12-27", hora = "06:30")
        assertNull(errorPaso(1, p1))
        assertEquals("Indica el punto de encuentro", errorPaso(2, p1))
        assertNull(errorPaso(3, p1.copy(ubicacion = "Jipiro")))
    }

    @Test
    fun distanciaYCupoNoSeSalenDeSusLimites() {
        assertEquals(6, ajustarDistancia(5, 1))
        assertEquals(1, ajustarDistancia(1, -1))
        assertEquals(100, ajustarDistancia(100, 1))
        assertEquals(35, ajustarCupo(30, 5))
        assertEquals(1, ajustarCupo(3, -5))
    }
}
