package com.gacelas

import com.gacelas.correr.CuentaRegresivaTexto
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** La cuenta regresiva no debe recortar los numeros: alto de linea acorde al tamano y margen para la cursiva. */
class CuentaRegresivaTextoTest {
    @Test fun numerosYYaUsanSuTamano() {
        assertEquals(120f, CuentaRegresivaTexto.estilo(3).fontSize.value, 0.01f)
        assertEquals(72f, CuentaRegresivaTexto.estilo(0).fontSize.value, 0.01f)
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
}
