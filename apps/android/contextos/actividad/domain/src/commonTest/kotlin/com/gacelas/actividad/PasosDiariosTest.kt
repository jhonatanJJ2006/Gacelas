package com.gacelas.actividad

import com.gacelas.actividad.domain.reglas.PasosDiarios
import com.gacelas.actividad.domain.reglas.RegistroPasos
import kotlin.test.Test
import kotlin.test.assertEquals

class PasosDiariosTest {
    private val ayer = "2026-12-14"
    private val hoy = "2026-12-15"

    @Test fun primerUsoEmpiezaEnCero() {
        val r = PasosDiarios.registrar(RegistroPasos(), 52_000, hoy, ayer)
        assertEquals(0, r.pasosHoy)
        assertEquals(52_000, r.base)
    }

    @Test fun sumaDentroDelDia() {
        var r = PasosDiarios.registrar(RegistroPasos(), 52_000, hoy, ayer)
        r = PasosDiarios.registrar(r, 53_250, hoy, ayer)
        assertEquals(1_250, r.pasosHoy)
    }

    @Test fun diaNuevoGuardaHistorialYSigueDesdeLaUltimaLectura() {
        val r0 = RegistroPasos(dia = ayer, base = 40_000, ultimaLectura = 48_000, pasosHoy = 8_000)
        val r = PasosDiarios.registrar(r0, 48_600, hoy, ayer)
        assertEquals(600, r.pasosHoy)
        assertEquals(8_000, r.historial[ayer])
    }

    @Test fun diaViejoEmpiezaEnCero() {
        val r0 = RegistroPasos(dia = "2026-12-10", base = 0, ultimaLectura = 9_000, pasosHoy = 9_000)
        val r = PasosDiarios.registrar(r0, 30_000, hoy, ayer)
        assertEquals(0, r.pasosHoy)
        assertEquals(9_000, r.historial["2026-12-10"])
    }

    @Test fun reinicioDelTelefonoConservaLosPasos() {
        var r = RegistroPasos(dia = hoy, base = 50_000, ultimaLectura = 53_000, pasosHoy = 3_000)
        r = PasosDiarios.registrar(r, 200, hoy, ayer)
        assertEquals(3_200, r.pasosHoy)
        r = PasosDiarios.registrar(r, 500, hoy, ayer)
        assertEquals(3_500, r.pasosHoy)
    }

    @Test fun historialAcotado() {
        val muchos = (1..12).associate { "2026-11-${it.toString().padStart(2, '0')}" to it }
        val r0 = RegistroPasos(dia = "2026-11-13", base = 0, ultimaLectura = 100, pasosHoy = 100, historial = muchos)
        val r = PasosDiarios.registrar(r0, 100, hoy, ayer)
        assertEquals(PasosDiarios.DIAS_HISTORIAL, r.historial.size)
        assertEquals("2026-11-13", r.historial.keys.max())
    }

    @Test fun textoConMiles() {
        assertEquals("0", PasosDiarios.texto(0))
        assertEquals("950", PasosDiarios.texto(950))
        assertEquals("10.000", PasosDiarios.texto(10_000))
        assertEquals("1.234.567", PasosDiarios.texto(1_234_567))
    }
}
