package com.gacelas

import com.gacelas.correr.SintesisCuenta
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

/** El tic y el silbato se generan en el telefono: duracion, volumen y forma basicos. */
class SintesisCuentaTest {
    private fun pico(m: ShortArray) = m.maxOf { abs(it.toInt()) }

    /** Cruces por cero por segundo / 2 = frecuencia aproximada del tono. */
    private fun frecuencia(m: ShortArray, fs: Int, desde: Int, hasta: Int): Double {
        var cruces = 0
        for (i in desde + 1 until hasta) if ((m[i - 1] < 0) != (m[i] < 0)) cruces++
        return cruces / 2.0 / ((hasta - desde).toDouble() / fs)
    }

    @Test fun ticCortoYAudible() {
        val tic = SintesisCuenta.tic()
        assertEquals(SintesisCuenta.muestras(SintesisCuenta.TIC_MS), tic.size)
        assertTrue(pico(tic) > Short.MAX_VALUE / 5)
        assertTrue("termina en silencio", abs(tic.last().toInt()) < Short.MAX_VALUE / 20)
    }

    @Test fun silbatoAgudoSinSaturarYConEntradaSuave() {
        val fs = SintesisCuenta.FRECUENCIA_MUESTREO
        val s = SintesisCuenta.silbato()
        assertEquals(SintesisCuenta.muestras(SintesisCuenta.SILBATO_MS), s.size)
        assertTrue(pico(s) < Short.MAX_VALUE)
        assertTrue(pico(s) > Short.MAX_VALUE / 4)
        assertEquals(0, s.first().toInt())
        assertTrue(abs(s.last().toInt()) < Short.MAX_VALUE / 50)
        val f = frecuencia(s, fs, fs / 10, fs * 4 / 10)
        assertTrue("f=$f", f in 2400.0..3400.0)
    }

    @Test fun silbatoEsIgualCadaVez() {
        assertTrue(SintesisCuenta.silbato().contentEquals(SintesisCuenta.silbato()))
    }

    @Test fun vibracionCortaPorNumeroYLargaAlArrancar() {
        assertTrue(SintesisCuenta.vibracionMs(ya = false) < 100)
        assertTrue(SintesisCuenta.vibracionMs(ya = true) >= 300)
    }
}
