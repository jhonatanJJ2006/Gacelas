package com.gacelas.comunidad

import com.gacelas.comunidad.domain.reglas.proximaSalida
import com.gacelas.comunidad.domain.reglas.textoSalida
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class AgendaClubesTest {
    // Miercoles 2026-12-23 10:00 en Loja = 15:00 UTC.
    private val mie10 = 1_798_038_000_000L

    @Test fun salidaMasCercana() {
        // Martes (2) y sabado (6) a las 06:00: la proxima es el sabado 26 a las 06:00 de Loja (11:00 UTC).
        val ms = proximaSalida(listOf(2, 6), "06:00", mie10)!!
        assertEquals(1_798_282_800_000L, ms)
        assertEquals("Sáb 26, 06:00", textoSalida(ms, mie10))
    }

    @Test fun hoyYManana() {
        val hoyTarde = proximaSalida(listOf(3), "18:30", mie10)!!
        assertEquals("Hoy 18:30", textoSalida(hoyTarde, mie10))
        // Hoy a las 06:00 ya paso: la de hoy sera la de la proxima semana.
        assertEquals("Mié 30, 06:00", textoSalida(proximaSalida(listOf(3), "06:00", mie10)!!, mie10))
        assertEquals("Mañana 05:30", textoSalida(proximaSalida(listOf(4), "05:30", mie10)!!, mie10))
    }

    @Test fun sinDias() = assertNull(proximaSalida(emptyList(), "06:00", mie10))
}
