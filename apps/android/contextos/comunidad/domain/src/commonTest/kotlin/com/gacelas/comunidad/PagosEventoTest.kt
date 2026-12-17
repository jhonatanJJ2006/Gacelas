package com.gacelas.comunidad

import com.gacelas.comunidad.domain.modelo.DatosPago
import com.gacelas.comunidad.domain.modelo.PagoEvento
import com.gacelas.comunidad.domain.reglas.PasoPago
import com.gacelas.comunidad.domain.reglas.datosPago
import com.gacelas.comunidad.domain.reglas.filasDatosPago
import com.gacelas.comunidad.domain.reglas.montoCoincide
import com.gacelas.comunidad.domain.reglas.pasoInicial
import com.gacelas.comunidad.domain.reglas.textoDatosPago
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class PagosEventoTest {
    @Test fun abreEnLaRevisionConUnComprobantePendienteORechazado() {
        assertEquals(PasoPago.Transferir, pasoInicial(null))
        assertEquals(PasoPago.Transferir, pasoInicial(PagoEvento("p", "aprobado")))
        assertEquals(PasoPago.Revision, pasoInicial(PagoEvento("p", "pendiente")))
        assertEquals(PasoPago.Revision, pasoInicial(PagoEvento("p", "rechazado", "Monto distinto")))
    }

    @Test fun leeLaCuentaYLaDejaEnNullSiEstaVacia() {
        assertNull(datosPago("  ", null, "", null, null))
        assertEquals(
            DatosPago(banco = "Banco de Loja", numeroCuenta = "2900123456"),
            datosPago(" Banco de Loja ", "otra", "2900123456", null, null),
        )
    }

    @Test fun armaLasFilasYElTextoParaCopiar() {
        val d = DatosPago("Banco de Loja", "ahorros", "2900123456", "Runcity", null)
        assertEquals(
            listOf("Banco" to "Banco de Loja", "Tipo" to "Cuenta de ahorros", "Número" to "2900123456", "A nombre de" to "Runcity"),
            filasDatosPago(d),
        )
        assertEquals(emptyList(), filasDatosPago(null))
        assertEquals(
            "Banco: Banco de Loja\nTipo: Cuenta de ahorros\nNúmero: 2900123456\nA nombre de: Runcity\nValor: $12",
            textoDatosPago(d, "$12"),
        )
    }

    @Test fun comparaElMontoConElValor() {
        assertTrue(montoCoincide(12.0, 12.0))
        assertTrue(montoCoincide(12.004, 12.0))
        assertFalse(montoCoincide(10.0, 12.0))
        assertFalse(montoCoincide(null, 12.0))
        assertFalse(montoCoincide(Double.NaN, 12.0))
    }
}
