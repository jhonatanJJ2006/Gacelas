package com.gacelas.rutas

import com.gacelas.rutas.domain.reglas.CaminoCalles
import com.gacelas.rutas.domain.reglas.Guia
import com.gacelas.rutas.domain.reglas.PedidoCamino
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

    /** Camino por calles desde 880 m al sur del inicio: este, norte y oeste (unos 1,5 km). */
    private val aqui = -3.9826 to -79.2017
    private val calles = CaminoCalles(listOf(aqui, -3.9826 to -79.199, -3.9746 to -79.199, ruta.first()), ruta.first())

    @Test fun sinCaminoUsaLaLineaRecta() {
        val c = assertNotNull(Guia.caminoAlInicio(ruta, aqui))
        assertFalse(c.porCalles)
        assertEquals(listOf(aqui, ruta.first()), c.linea)
    }

    @Test fun conCaminoMideYDibujaLoQueQuedaPorLasCalles() {
        val c = assertNotNull(Guia.caminoAlInicio(ruta, aqui, calles))
        assertTrue(c.porCalles)
        assertEquals(15, (c.distanciaM / 100).roundToInt())
        assertEquals("hacia el este", Guia.haciaDonde(c.rumbo))
        assertEquals(aqui, c.linea.first())
        assertEquals(ruta.first(), c.linea.last())
        assertEquals(18, c.minutosCaminando)
    }

    @Test fun aMitadDeCaminoSoloDibujaLoQueFalta() {
        val p = -3.979 to -79.199
        assertEquals(3, Guia.restoDelCamino(calles.puntos, p).size)
        val c = assertNotNull(Guia.caminoAlInicio(ruta, p, calles))
        assertEquals("hacia el norte", Guia.haciaDonde(c.rumbo))
        assertEquals(790, (c.distanciaM / 10).roundToInt() * 10)
    }

    @Test fun siTeApartasDelCaminoVuelveALaRectaYPideOtro() {
        val lejos = -3.9826 to -79.205
        assertFalse(assertNotNull(Guia.caminoAlInicio(ruta, lejos, calles)).porCalles)
        assertTrue(Guia.debePedirCamino(calles, ruta.first(), lejos, PedidoCamino(0, false), Guia.ESPERA_CAMINO_MS))
        assertFalse(assertNotNull(Guia.caminoAlInicio(ruta, aqui, calles.copy(destino = ruta.last()))).porCalles)
    }

    @Test fun pidePocasVeces() {
        assertTrue(Guia.debePedirCamino(null, ruta.first(), aqui, null, 0))
        assertFalse(Guia.debePedirCamino(null, ruta.first(), aqui, PedidoCamino(0, true), 30_000))
        assertTrue(Guia.debePedirCamino(null, ruta.first(), aqui, PedidoCamino(0, true), Guia.ESPERA_TRAS_FALLO_MS))
        assertFalse(Guia.debePedirCamino(calles, ruta.first(), aqui, PedidoCamino(0, false), 120_000))
        assertFalse(Guia.debePedirCamino(null, ruta.first(), -3.9748 to -79.2017, null, 0))
    }
}
