package com.gacelas.comunidad

import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.comunidad.domain.modelo.Coordenada
import com.gacelas.comunidad.domain.reglas.ComunidadSemana
import com.gacelas.comunidad.domain.reglas.FilaRanking
import com.gacelas.comunidad.domain.reglas.RutaReferencia
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ComunidadSemanaTest {
    private fun ruta(id: String, lat: Double, km: Double, oficial: Boolean = false) =
        RutaReferencia(id, id, km, oficial, listOf(Coordenada(lat, -79.2), Coordenada(lat + 0.01, -79.2)))
    private val salida = listOf(PuntoGps(-4.0, -79.2, 0))

    @Test fun reconoceLaRutaPorSalidaYDistancia() {
        assertEquals("cerca", ComunidadSemana.rutaDeCarrera(salida, 5.2, listOf(ruta("cerca", -4.001, 5.0)))?.id)
        assertNull(ComunidadSemana.rutaDeCarrera(salida, 5.2, listOf(ruta("lejos", -4.01, 5.0))))
        assertNull(ComunidadSemana.rutaDeCarrera(salida, 9.0, listOf(ruta("corta", -4.0, 5.0))))
        assertEquals("oficial", ComunidadSemana.rutaDeCarrera(salida, 5.0, listOf(ruta("comunidad", -4.0, 5.0), ruta("oficial", -4.0, 5.4, true)))?.id)
    }

    @Test fun posicionYCuantoFalta() {
        val filas = listOf(FilaRanking("Andrea", 52.3, false), FilaRanking("Caro", 17.3, false), FilaRanking("Yo", 14.2, true))
        val p = ComunidadSemana.posicion(filas)!!
        assertEquals(3, p.puesto)
        assertEquals("Caro", p.siguiente)
        assertEquals(3.2, p.faltaKm, 1e-6)
        assertNull(ComunidadSemana.posicion(listOf(FilaRanking("Yo", 3.0, true)))!!.siguiente)
    }

    @Test fun tramosRapidosAlFinal() {
        val puntos = (0..20).map { i -> PuntoGps(-4 + i * 0.0001, -79.2, (if (i <= 10) i * 10L else 100L + (i - 10) * 3L) * 1000) }
        val t = ComunidadSemana.tramosPorRitmo(puntos, 20)!!
        assertTrue(t.first().t < t.last().t)
        assertNull(ComunidadSemana.tramosPorRitmo(listOf(PuntoGps(0.0, 0.0, 0), PuntoGps(0.0, 0.0, 0), PuntoGps(0.0, 0.0, 0))))
    }

    @Test fun logros() {
        assertEquals("Media maratón", ComunidadSemana.logro(21.2))
        assertEquals("Montaña +350 m", ComunidadSemana.logro(8.0, 350))
        assertNull(ComunidadSemana.logro(5.0))
    }
}
