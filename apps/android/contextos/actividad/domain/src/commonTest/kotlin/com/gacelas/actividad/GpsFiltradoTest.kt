package com.gacelas.actividad

import com.gacelas.actividad.domain.SesionCarrera
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.actividad.domain.reglas.FiltroGps
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

/** GPS mas fino: primer punto bueno, ruido segun la precision y punto del mapa filtrado. */
class GpsFiltradoTest {
    private var reloj = 0L
    private fun sesion() = SesionCarrera(reloj = { reloj }, ahora = { 1_791_811_800_000L })

    @Test fun elPrimerPuntoImprecisoNoDibujaUnaColaFalsa() {
        val s = sesion()
        s.iniciar()
        reloj = 1_000; s.registrarPunto(PuntoGps(-4.0, -79.2, reloj, 30f))
        assertTrue(s.estado.value.puntos.isEmpty())
        // Pero el punto del mapa ya muestra donde estas.
        assertNotNull(s.estado.value.posicion)
        reloj = 2_000; s.registrarPunto(PuntoGps(-4.0, -79.2, reloj, 8f))
        assertEquals(1, s.estado.value.puntos.size)
    }

    @Test fun sinSenalBuenaSeAceptaElPrimerPuntoTrasLaEspera() {
        val s = sesion()
        s.iniciar()
        reloj = 16_000; s.registrarPunto(PuntoGps(-4.0, -79.2, reloj, 30f))
        assertEquals(1, s.estado.value.puntos.size)
    }

    @Test fun quietoConSenalRegularNoSumaMetros() {
        val s = sesion()
        s.iniciar()
        reloj = 1_000; s.registrarPunto(PuntoGps(-4.0, -79.2, reloj, 5f))
        // Temblor de unos 5 m con precision de 15 m: ruido, no avance.
        reloj = 2_000; s.registrarPunto(PuntoGps(-4.000045, -79.2, reloj, 15f))
        assertEquals(0.0, s.estado.value.distanciaKm)
    }

    @Test fun elFiltroSuavizaUnaLecturaMala() {
        val f = FiltroGps()
        f.procesar(-4.0, -79.2, 0L, 5f)
        val r = f.procesar(-4.001, -79.2, 1_000L, 40f)
        assertTrue(r.lat > -4.0002)
    }

    @Test fun enPausaElPuntoDelMapaSigueAlCorredor() {
        val s = sesion()
        s.iniciar()
        reloj = 1_000; s.registrarPunto(PuntoGps(-4.0, -79.2, reloj, 5f))
        s.pausar()
        reloj = 5_000; s.registrarPunto(PuntoGps(-4.0003, -79.2, reloj, 5f))
        assertEquals(0.0, s.estado.value.distanciaKm)
        assertTrue(assertNotNull(s.estado.value.posicion).lat < -4.0)
    }
}
