package com.gacelas.actividad

import com.gacelas.actividad.domain.reglas.PasosDiarios
import com.gacelas.actividad.domain.reglas.RegistroPasos
import com.gacelas.shared.Fechas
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

    @Test fun resumenDeLaSemana() {
        // Miercoles: lunes 12.000, martes 4.000, hoy 2.000.
        val miercoles = Fechas.sumarDias(Fechas.inicioDia(1_765_000_000_000L), 2 - Fechas.diaSemana(1_765_000_000_000L)) + 10 * 3_600_000L
        val lunes = PasosDiarios.claveDia(Fechas.sumarDias(miercoles, -2))
        val martes = PasosDiarios.claveDia(Fechas.sumarDias(miercoles, -1))
        val r = RegistroPasos(dia = PasosDiarios.claveDia(miercoles), pasosHoy = 2_000, historial = mapOf(lunes to 12_000, martes to 4_000, "2000-01-01" to 50_000))
        val res = PasosDiarios.resumenSemana(r, miercoles)
        assertEquals(18_000, res.total)
        assertEquals(6_000, res.promedio)
        assertEquals(lunes, res.mejor?.clave)
        assertEquals(1, res.diasMeta)
        val ultimos = PasosDiarios.ultimosDias(r, miercoles, 3)
        assertEquals(listOf(2_000, 4_000, 12_000), ultimos.map { it.pasos })
    }

    @Test fun textoConMiles() {
        assertEquals("0", PasosDiarios.texto(0))
        assertEquals("950", PasosDiarios.texto(950))
        assertEquals("10.000", PasosDiarios.texto(10_000))
        assertEquals("1.234.567", PasosDiarios.texto(1_234_567))
    }
}
