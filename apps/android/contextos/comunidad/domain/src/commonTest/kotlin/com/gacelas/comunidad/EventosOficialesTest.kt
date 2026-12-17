package com.gacelas.comunidad

import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.reglas.enlaceFuente
import com.gacelas.comunidad.domain.reglas.separarOficiales
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class EventosOficialesTest {
    private fun ev(id: String, oficial: Boolean = false, fuente: String? = null) =
        Evento(id, id, "", "", "", "", 0, 5, oficial = oficial, fuenteUrl = fuente)

    @Test
    fun separaOficialesYComunidadSinCambiarElOrden() {
        val (oficiales, comunidad) = separarOficiales(listOf(ev("a", true), ev("b"), ev("c", true)))
        assertEquals(listOf("a", "c"), oficiales.map { it.id })
        assertEquals(listOf("b"), comunidad.map { it.id })
    }

    @Test
    fun soloDaEnlacesHttps() {
        assertEquals("https://www.instagram.com/p/abc/", enlaceFuente(ev("a", fuente = "https://www.instagram.com/p/abc/")))
        assertNull(enlaceFuente(ev("b", fuente = "http://x.com")))
        assertNull(enlaceFuente(ev("c", fuente = "javascript:alert(1)")))
        assertNull(enlaceFuente(ev("d")))
    }
}
