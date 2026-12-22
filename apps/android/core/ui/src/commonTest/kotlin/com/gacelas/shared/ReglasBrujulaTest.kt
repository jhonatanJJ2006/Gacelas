package com.gacelas.shared

import com.gacelas.core.sensores.PrecisionBrujula
import com.gacelas.core.sensores.ReglasBrujula
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ReglasBrujulaTest {
    @Test fun puntoYGiro() {
        assertEquals("O", ReglasBrujula.puntoCardinal(248f))
        assertEquals("N", ReglasBrujula.puntoCardinal(359f))
        assertEquals("NO", ReglasBrujula.puntoCardinal(-45f))
        assertEquals(-22, ReglasBrujula.giroHacia(270f, 248f))
        assertEquals("Gira 22° a la izquierda", ReglasBrujula.textoGiro(-22))
        assertEquals("Gira 20° a la derecha", ReglasBrujula.textoGiro(ReglasBrujula.giroHacia(350f, 10f)))
        assertEquals("Vas en el rumbo", ReglasBrujula.textoGiro(3))
        assertTrue(ReglasBrujula.desviado(-22))
        assertFalse(ReglasBrujula.desviado(20))
    }

    @Test fun precisionYTextos() {
        assertEquals(PrecisionBrujula.Alta, ReglasBrujula.precisionPorEstado(3))
        assertEquals(PrecisionBrujula.Baja, ReglasBrujula.precisionPorEstado(0))
        assertNull(ReglasBrujula.precisionPorEstado(null))
        assertTrue(ReglasBrujula.pideCalibrar(PrecisionBrujula.Baja))
        assertFalse(ReglasBrujula.pideCalibrar(PrecisionBrujula.Media))
        assertEquals("2.071 m", ReglasBrujula.textoAltitud(2071.4))
        assertEquals("--", ReglasBrujula.textoAltitud(null))
        assertEquals("-4,00 -79,20", ReglasBrujula.textoPosicion(-3.9961, -79.2044))
        assertEquals("0,50 12,00", ReglasBrujula.textoPosicion(0.5, 12.0))
    }
}
