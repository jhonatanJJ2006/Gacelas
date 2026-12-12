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

    @Test fun elNumeroSaleDelTiempoDesdeElInicio() {
        assertEquals(3, CuentaRegresivaTexto.numeroEn(3, 0))
        assertEquals(3, CuentaRegresivaTexto.numeroEn(3, 999))
        assertEquals(2, CuentaRegresivaTexto.numeroEn(3, 1000))
        assertEquals(1, CuentaRegresivaTexto.numeroEn(3, 2500))
        assertEquals(0, CuentaRegresivaTexto.numeroEn(3, 3000))
        assertEquals(0, CuentaRegresivaTexto.numeroEn(3, 9000))
    }

    @Test fun elAnilloSeVaciaCadaSegundo() {
        assertEquals(1f, CuentaRegresivaTexto.anilloEn(3, 0), 0.001f)
        assertEquals(0.5f, CuentaRegresivaTexto.anilloEn(3, 1500), 0.001f)
        assertEquals(0f, CuentaRegresivaTexto.anilloEn(3, 3000), 0.001f)
    }
}
