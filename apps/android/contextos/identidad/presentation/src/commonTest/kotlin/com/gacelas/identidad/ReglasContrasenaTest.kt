package com.gacelas.identidad

import com.gacelas.identidad.domain.reglas.ReglasContrasena
import kotlin.test.Test
import kotlin.test.assertEquals

class ReglasContrasenaTest {
    @Test fun marcaCadaReglaMientrasSeEscribe() {
        assertEquals(listOf(false, false, false), ReglasContrasena.reglas("").map { it.cumple })
        assertEquals(listOf(true, true, true), ReglasContrasena.reglas("gacela123").map { it.cumple })
        assertEquals(false, ReglasContrasena.reglas("andrea2026", "andrea@correo.com")[2].cumple)
    }

    @Test fun elNivelSubeConLargoYVariedad() {
        assertEquals(0, ReglasContrasena.nivel(""))
        assertEquals(1, ReglasContrasena.nivel("corta1"))
        assertEquals(2, ReglasContrasena.nivel("gacela12"))
        assertEquals(3, ReglasContrasena.nivel("Gacela123x"))
        assertEquals(4, ReglasContrasena.nivel("Gacela-2026-Loja"))
    }
}
