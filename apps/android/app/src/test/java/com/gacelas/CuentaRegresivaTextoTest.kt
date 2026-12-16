package com.gacelas

import com.gacelas.correr.CuentaRegresivaTexto
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Tiempos, tipografia y piezas de la cuenta regresiva (paridad con la web). */
class CuentaRegresivaTextoTest {
    @Test fun numerosYYaUsanSuTamano() {
        assertEquals(200f, CuentaRegresivaTexto.estilo(3).fontSize.value, 0.01f)
        assertEquals(120f, CuentaRegresivaTexto.estilo(0).fontSize.value, 0.01f)
    }

    @Test fun altoDeLineaHolgadoParaAnton() {
        for (n in listOf(3, 2, 1, 0)) {
            val estilo = CuentaRegresivaTexto.estilo(n)
            assertTrue("n=$n", estilo.lineHeight.value >= estilo.fontSize.value * 1.2f)
        }
    }

    @Test fun dejaMargenParaLaCursiva() {
        assertTrue(CuentaRegresivaTexto.MARGEN_CURSIVA.value > 0f)
    }

    @Test fun elNumeroSaleDelTiempoDesdeElInicio() {
        assertEquals(3, CuentaRegresivaTexto.numeroEn(3, 0))
        assertEquals(3, CuentaRegresivaTexto.numeroEn(3, 999))
        assertEquals(2, CuentaRegresivaTexto.numeroEn(3, 1000))
        assertEquals(1, CuentaRegresivaTexto.numeroEn(3, 2500))
        assertEquals(0, CuentaRegresivaTexto.numeroEn(3, 3000))
        assertEquals(0, CuentaRegresivaTexto.numeroEn(3, 9000))
    }

    @Test fun laBandaSubeConCadaNumeroComoEnLaWeb() {
        assertEquals(0.58f, CuentaRegresivaTexto.bandaEn(3, 3), 0.001f)
        assertEquals(0.50f, CuentaRegresivaTexto.bandaEn(3, 2), 0.001f)
        assertEquals(0.42f, CuentaRegresivaTexto.bandaEn(3, 1), 0.001f)
        assertEquals(0.58f, CuentaRegresivaTexto.bandaEn(10, 10), 0.001f)
        assertEquals(0.42f, CuentaRegresivaTexto.bandaEn(10, 1), 0.001f)
        assertEquals(0.50f, CuentaRegresivaTexto.bandaEn(1, 1), 0.001f)
    }

    @Test fun lasBarrasSeLlenanUnaPorSegundo() {
        assertEquals(0, CuentaRegresivaTexto.barrasLlenas(3, 3))
        assertEquals(2, CuentaRegresivaTexto.barrasLlenas(3, 1))
        assertEquals(3, CuentaRegresivaTexto.barrasLlenas(3, 0))
    }

    @Test fun lasLineasDeVelocidadSonEstables() {
        assertEquals(9, CuentaRegresivaTexto.LINEAS.size)
        for (l in CuentaRegresivaTexto.LINEAS) {
            assertTrue(l[0] in 0.32f..0.68f)
            assertTrue(l[2] > 0f)
        }
    }
}
