package com.gacelas.comunidad

import com.gacelas.comunidad.domain.modelo.CorredorPublico
import com.gacelas.comunidad.domain.reglas.FiltroCorredores
import com.gacelas.comunidad.domain.reglas.filtrarCorredores
import com.gacelas.comunidad.domain.reglas.inicialesCorredor
import kotlin.test.Test
import kotlin.test.assertEquals

class BuscarCorredoresTest {
    private val ana = CorredorPublico("a", "Ana Ríos", "ana", ubicacion = "Loja")
    private val beto = CorredorPublico("b", "Beto", "beto", ubicacion = "Catamayo")
    private val caro = CorredorPublico("c", "Caro", "caro", ubicacion = "loja, Ecuador")

    @Test fun sinBusquedaPrimeroLosQueNoSigues() {
        val r = filtrarCorredores(listOf(ana, beto, caro), FiltroCorredores.Todos, setOf("a"), "")
        assertEquals(listOf("b", "c", "a"), r.map { it.id })
    }

    @Test fun conBusquedaSeRespetaElOrden() {
        val r = filtrarCorredores(listOf(ana, beto, caro), FiltroCorredores.Todos, setOf("a"), "a")
        assertEquals(listOf("a", "b", "c"), r.map { it.id })
    }

    @Test fun filtros() {
        assertEquals(listOf("a", "c"), filtrarCorredores(listOf(ana, beto, caro), FiltroCorredores.EnLoja, emptySet(), "x").map { it.id })
        assertEquals(listOf("b"), filtrarCorredores(listOf(ana, beto, caro), FiltroCorredores.Siguiendo, setOf("b"), "").map { it.id })
    }

    @Test fun iniciales() {
        assertEquals("AR", inicialesCorredor("Ana Ríos"))
        assertEquals("B", inicialesCorredor(" beto "))
        assertEquals("?", inicialesCorredor(""))
    }
}
