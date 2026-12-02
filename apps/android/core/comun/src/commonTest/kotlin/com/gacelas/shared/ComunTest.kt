package com.gacelas.shared

import kotlin.test.Test
import kotlin.test.assertEquals

/** Utilidades puras de core:comun (JVM / simulador iOS). */
class ComunTest {
    @Test fun versionCodigo() = assertEquals(700, VersionGacelas.codigo("0.7.0"))

    @Test fun decimalEsUsaComa() {
        assertEquals("0,1", decimalEs(0.05))
        assertEquals("10,0", decimalEs(10.0))
        assertEquals("-1,3", decimalEs(-1.25))
        assertEquals("6120,4", decimalEs(6120.44))
        assertEquals("5,25", decimalEs(5.25, 2))
    }
}
