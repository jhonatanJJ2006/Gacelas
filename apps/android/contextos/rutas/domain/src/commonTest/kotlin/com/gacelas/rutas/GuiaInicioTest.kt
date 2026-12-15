package com.gacelas.rutas

import com.gacelas.rutas.domain.reglas.Guia
import kotlin.math.roundToInt
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

/** Ruta de Loja: baja al sur unos 1.6 km y gira a la izquierda (la misma que usa la web). */
private val ruta = listOf(-3.9746 to -79.2017, -3.988 to -79.2075, -3.999 to -79.201)

class GuiaInicioTest {
    @Test fun indicaComoLlegarAlInicio() {
        val c = assertNotNull(Guia.caminoAlInicio(ruta, -3.9826 to -79.2017))
        assertEquals(880, (c.distanciaM / 10).roundToInt() * 10)
        assertEquals("hacia el norte", Guia.haciaDonde(c.rumbo))
        assertEquals(11, c.minutosCaminando)
        assertFalse(c.llegaste)
    }

    @Test fun reconoceQueYaEstasEnElInicio() {
        assertTrue(assertNotNull(Guia.caminoAlInicio(ruta, -3.9747 to -79.2017)).llegaste)
    }

    @Test fun nombraLosPuntosCardinales() {
        assertEquals("hacia el este", Guia.haciaDonde(90.0))
        assertEquals("hacia el noroeste", Guia.haciaDonde(-45.0))
        assertEquals("hacia el norte", Guia.haciaDonde(355.0))
    }

    @Test fun anunciaElPrimerGiroDesdeElInicio() {
        val g = assertNotNull(Guia.calcular(ruta, ruta.first()))
        assertEquals("Gira a la izquierda", g.texto)
        assertEquals(16, (g.hastaGiroM / 100).roundToInt())
    }
}
