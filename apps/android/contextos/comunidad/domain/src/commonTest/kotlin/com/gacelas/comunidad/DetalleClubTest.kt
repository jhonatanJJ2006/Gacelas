package com.gacelas.comunidad

import com.gacelas.comunidad.domain.modelo.RolClub
import com.gacelas.comunidad.domain.modelo.TipoClub
import com.gacelas.comunidad.domain.reglas.DetalleClubReglas
import com.gacelas.comunidad.domain.reglas.FilaRanking
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toInstant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class DetalleClubTest {
    private val zona = TimeZone.of("America/Guayaquil")
    // Martes 22 de diciembre de 2026, 07:00 en Loja (igual que la prueba de la web).
    private val martes = LocalDateTime(2026, 12, 22, 7, 0).toInstant(zona).toEpochMilliseconds()

    @Test fun proximaSalida() {
        val r = DetalleClubReglas
        assertEquals("SÁB" to 26, r.proximaSalida(listOf(2, 6), "06:00", martes, zona)?.let { it.dia to it.numero })
        assertEquals("MAR" to 22, r.proximaSalida(listOf(2), "18:30", martes, zona)?.let { it.dia to it.numero })
        assertEquals("MAR" to 29, r.proximaSalida(listOf(2), "06:00", martes, zona)?.let { it.dia to it.numero })
        assertEquals(22, r.proximaSalida(listOf(2), null, martes, zona)?.numero)
        assertNull(r.proximaSalida(emptyList(), "06:00", martes, zona))
        assertEquals("DOM" to 27, r.proximaSalida(listOf(7), "06:00", martes, zona)?.let { it.dia to it.numero })
    }

    @Test fun textos() {
        val r = DetalleClubReglas
        assertEquals("DV", r.iniciales("Diego Vera Paz"))
        assertEquals("A", r.iniciales("ana"))
        assertEquals("?", r.iniciales("  "))
        assertEquals("Ana, Luis y 46 más corren aquí", r.textoCorrenAqui(listOf("Ana Torres", "Luis Ríos", "Carla"), 48))
        assertEquals("Ana y Luis corren aquí", r.textoCorrenAqui(listOf("Ana Torres", "Luis"), 2))
        assertEquals("Ana corre aquí", r.textoCorrenAqui(listOf("Ana Torres"), 1))
        assertEquals("", r.textoCorrenAqui(emptyList(), 0))
        assertEquals(122.8, r.kmSemana(listOf(FilaRanking("a", 41.2, false), FilaRanking("b", 48.64, false), FilaRanking("c", 33.0, true))))
        assertEquals("Eres fundador", r.textoMiRol(RolClub.owner, TipoClub.grupo))
        assertEquals("Eres parte", r.textoMiRol(RolClub.member, TipoClub.comunidad))
    }
}
