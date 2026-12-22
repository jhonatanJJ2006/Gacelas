package com.gacelas.administracion.domain

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class InicioAdminTest {
    private fun dia(n: Int, km: Double, carreras: Double = 1.0) =
        DiaEstadistica("2026-12-${n.toString().padStart(2, '0')}", nuevos = 0.0, activos = 0.0, carreras = carreras, km = km)

    @Test fun semanaSumaLosUltimosSieteYComparaConLosAnteriores() {
        val serie = (1..14).map { dia(it, if (it <= 7) 10.0 else 11.0) }.shuffled()
        val s = semanaAdmin(serie, MedidaSemana.Km)
        assertEquals(77.0, s.total, 0.001)
        assertEquals(70.0, s.previo, 0.001)
        assertEquals(10, s.cambio)
        assertEquals(14, s.barras.size)
        assertEquals("2026-12-01", s.dias.first())
        assertEquals(7.0, semanaAdmin(serie, MedidaSemana.Carreras).total, 0.001)
    }

    @Test fun semanaSinAnteriorNoTieneCambio() {
        val s = semanaAdmin((1..5).map { dia(it, 3.0) }, MedidaSemana.Km)
        assertEquals(15.0, s.total, 0.001)
        assertNull(s.cambio)
    }

    @Test fun cosasYNombre() {
        assertEquals(2, cosasParaHoy(sosActivos = 0, casos = 7, pagos = 3))
        assertEquals(0, cosasParaHoy(0, 0, 0))
        assertEquals("Jhonatan", nombreSaludo("  Jhonatan Jara "))
        assertNull(nombreSaludo(" "))
    }

    @Test fun proximosPublicadosYPagos() {
        val a = EventoAdmin("a", "A", publicado = true)
        val b = EventoAdmin("b", "B", publicado = true)
        val c = EventoAdmin("c", "C", publicado = false)
        val d = EventoAdmin("d", "D", publicado = true)
        val ms = mapOf("a" to 300L, "b" to 200L, "c" to 150L, "d" to 50L)
        assertEquals(listOf("b", "a"), proximosEventos(listOf(a, b, c, d), 100L, { ms[it.id] }).map { it.id })
        val comp = listOf("a" to "pendiente", "a" to "pendiente", "b" to "aprobado").mapIndexed { i, (ev, st) ->
            ComprobanteAdmin("$i", ev, "", null, "USD", "", "", "", null, null, st, null, null)
        }
        assertEquals(mapOf("a" to 2), pagosPorEvento(comp))
    }
}
