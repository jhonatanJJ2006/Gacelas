package com.gacelas.administracion

import com.gacelas.administracion.domain.ComprobanteAdmin
import com.gacelas.administracion.domain.Comparacion
import com.gacelas.administracion.domain.ResumenMes
import com.gacelas.administracion.domain.agruparPorEvento
import com.gacelas.administracion.domain.compararPago
import com.gacelas.administracion.domain.esPdf
import com.gacelas.administracion.domain.montoCorto
import com.gacelas.administracion.domain.ordenRevision
import com.gacelas.administracion.domain.primerNombre
import com.gacelas.administracion.domain.resumenMes
import com.gacelas.administracion.domain.textoComparacion
import com.gacelas.administracion.domain.textoMotivo
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class PagosAdminTest {
    private fun pago(
        id: String = "p",
        eventId: String = "e1",
        evento: String = "Nocturna",
        precio: Double? = 10.0,
        monto: Double? = 10.0,
        estado: String = "pendiente",
        creadoEn: String = "2026-12-10T10:00:00Z",
        revisadoEn: String? = null,
    ) = ComprobanteAdmin(
        id = id, eventId = eventId, evento = evento, precio = precio, moneda = "USD", usuario = "ana",
        nombre = "Ana Pérez", path = "u/e1/captura.jpg", monto = monto, referencia = null, estado = estado,
        motivo = null, creadoEn = creadoEn, revisadoEn = revisadoEn,
    )

    @Test fun montoCortoComoEnLaApp() {
        assertEquals("$10", montoCorto(10.0))
        assertEquals("$12,50", montoCorto(12.5))
        assertEquals("10 EUR", montoCorto(10.0, "EUR"))
        assertNull(montoCorto(null))
    }

    @Test fun comparaLoDeclaradoConElValor() {
        assertEquals("Coincide", textoComparacion(compararPago(10.0, 10.0)))
        assertEquals("Faltan $2", textoComparacion(compararPago(8.0, 10.0)))
        assertEquals("Sobran $2,50", textoComparacion(compararPago(12.5, 10.0)))
        assertEquals(Comparacion.SinMonto, compararPago(null, 10.0))
    }

    @Test fun agrupaPorEventoLosMasAntiguosPrimero() {
        val grupos = agruparPorEvento(
            listOf(
                pago(id = "b", eventId = "e2", evento = "Trail", creadoEn = "2026-12-10T12:00:00Z"),
                pago(id = "a", creadoEn = "2026-12-10T09:00:00Z"),
                pago(id = "c", estado = "aprobado", creadoEn = "2026-12-10T11:00:00Z"),
            ),
        )
        assertEquals(listOf("e1", "e2"), grupos.map { it.eventId })
        assertEquals(1, grupos[0].pendientes)
        assertEquals(listOf("a", "c", "b"), ordenRevision(grupos).map { it.id })
    }

    @Test fun proponeElMotivoConLosMontos() {
        assertEquals(
            "La captura muestra $8 y la inscripción vale $10. Envía el comprobante completo.",
            textoMotivo("El monto no coincide", pago(monto = 8.0)),
        )
        assertEquals("", textoMotivo("Otro motivo", pago()))
    }

    @Test fun sumaLoRecaudadoDelMes() {
        val r = resumenMes(
            listOf(
                pago(estado = "aprobado", monto = 10.0, revisadoEn = "2026-12-05T10:00:00Z"),
                pago(estado = "aprobado", monto = null, precio = 12.0, revisadoEn = "2026-12-06T10:00:00Z"),
                pago(estado = "aprobado", monto = 99.0, revisadoEn = "2026-11-30T10:00:00Z"),
                pago(estado = "rechazado", revisadoEn = "2026-12-07T10:00:00Z"),
                pago(),
            ),
            "2026-12",
        )
        assertEquals(ResumenMes(22.0, 2, 1), r)
    }

    @Test fun nombreYTipoDeArchivo() {
        assertEquals("Ana", primerNombre("  Ana Pérez "))
        assertTrue(esPdf("u/e1/recibo.PDF"))
        assertFalse(esPdf("u/e1/captura.jpg"))
    }
}
