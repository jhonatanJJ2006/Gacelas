package com.gacelas.actividad

import com.gacelas.actividad.domain.modelo.Carrera
import com.gacelas.actividad.domain.modelo.Parcial
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.actividad.domain.reglas.ComparacionCarreras
import com.gacelas.actividad.domain.reglas.FiltroComparar
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class ComparacionCarrerasTest {
    private val salida = PuntoGps(-3.99, -79.2, 0)
    private val llegada = PuntoGps(-3.99, -79.195, 0)

    private fun c(id: String, km: Double, parciales: List<Int>, resto: Int = 0, t: Long = 0, puntos: List<PuntoGps> = listOf(salida, llegada)) = Carrera(
        id = id, titulo = id, inicioMs = t, segundos = parciales.sum() + resto, distanciaKm = km,
        parciales = parciales.mapIndexed { i, s -> Parcial(i + 1, 1.0, s) }, puntos = puntos,
    )

    @Test fun mismaRutaPideSalidaLlegadaYDistancia() {
        val a = c("a", 5.24, listOf(341, 333))
        assertTrue(ComparacionCarreras.mismaRuta(a, c("b", 5.3, listOf(350))))
        assertFalse(ComparacionCarreras.mismaRuta(a, c("b", 6.2, listOf(350))))
        assertFalse(ComparacionCarreras.mismaRuta(a, c("b", 5.24, listOf(350), puntos = listOf(PuntoGps(-4.1, -79.2, 0), llegada))))
        assertFalse(ComparacionCarreras.mismaRuta(a, c("b", 5.24, listOf(350), puntos = emptyList())))
    }

    @Test fun filtroInicialYCandidatas() {
        val a = c("a", 5.0, listOf(300), t = 3)
        val ruta = c("r", 5.1, listOf(310), t = 1)
        val lejos = c("l", 5.0, listOf(310), t = 2, puntos = listOf(PuntoGps(-4.2, -79.3, 0), llegada))
        val todas = listOf(a, ruta, lejos)
        assertEquals(FiltroComparar.Ruta, ComparacionCarreras.filtroInicial(a, todas))
        assertEquals(listOf("r"), ComparacionCarreras.candidatas(a, todas, FiltroComparar.Ruta).map { it.id })
        assertEquals(listOf("l", "r"), ComparacionCarreras.candidatas(a, todas, FiltroComparar.Todas).map { it.id })
        assertEquals(FiltroComparar.Todas, ComparacionCarreras.filtroInicial(lejos, listOf(lejos, c("x", 20.0, emptyList()))))
    }

    @Test fun tramosSumanElPedazoFinal() {
        val t = ComparacionCarreras.tramos(c("a", 5.24, listOf(341, 333, 312, 339, 330), resto = 77))
        assertEquals(6, t.size)
        assertEquals(0.24, t.last().distanciaKm, 1e-9)
        assertEquals(77, t.last().segundos)
        assertTrue(ComparacionCarreras.tramos(c("v", 5.0, emptyList())).isEmpty())
    }

    @Test fun kmAKmVentajaYTramoClave() {
        val a = c("a", 3.0, listOf(341, 312, 330))
        val b = c("b", 3.0, listOf(352, 333, 330))
        val filas = ComparacionCarreras.kmAKm(a, b)
        assertEquals(listOf(-11, -21, 0), filas.map { it.diferencia })
        assertEquals(2, ComparacionCarreras.tramoClave(filas)?.numero)
        val serie = ComparacionCarreras.ventaja(a, b)
        assertEquals(listOf(0.0, 1.0, 2.0, 3.0), serie.map { it.km })
        assertEquals(listOf(0, 11, 32, 32), serie.map { it.segundos })
    }

    @Test fun sinParcialesNoHayKmAKm() {
        val a = c("a", 3.0, emptyList())
        assertTrue(ComparacionCarreras.ventaja(a, c("b", 3.0, listOf(300))).isEmpty())
        assertTrue(ComparacionCarreras.kmAKm(a, c("b", 3.0, listOf(300))).isEmpty())
    }
}
