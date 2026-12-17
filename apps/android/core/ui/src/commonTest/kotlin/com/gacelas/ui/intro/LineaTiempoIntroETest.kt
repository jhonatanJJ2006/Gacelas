package com.gacelas.ui.intro

import com.gacelas.ui.intro.LineaTiempoIntroE as E
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** Valores clave de la linea de tiempo de la intro (escena_F de render_intro_opciones.py). */
class LineaTiempoIntroETest {
    private fun cerca(esperado: Float, real: Float, tol: Float = 1e-3f) =
        assertTrue(abs(esperado - real) <= tol, "esperado $esperado, real $real")

    @Test fun inicioEsFondo() {
        cerca(1f, E.velo(0f))
        for (i in E.PARTES.indices) cerca(0f, E.avanceParte(0f, i))
        cerca(0f, E.ojo(0f))
        cerca(0f, E.alfaLetra(0f, 0))
    }

    @Test fun elSimboloEstaCompletoAntesDeAbrirElOjo() {
        for (i in E.PARTES.indices) cerca(1f, E.avanceParte(E.T_ARMADO, i))
        cerca(0f, E.ojo(E.T_ARMADO))
        cerca(1f, E.ojo(1.0f))
    }

    @Test fun elSimboloTerminaComoInicialDelLogotipo() {
        cerca(0f, E.colocacion(1.0f))
        cerca(E.ESCALA_FINAL, E.escala(1.6f))
        cerca(E.LOGO_X, E.x(1.6f), 1e-2f)
        cerca(E.LOGO_Y, E.y(1.6f), 1e-2f)
    }

    @Test fun t24Reposo() {
        for (i in 0 until 6) { cerca(1f, E.alfaLetra(2.4f, i)); cerca(0f, E.retrasoLetra(2.4f, i)) }
        cerca(1f, E.ojo(2.4f))
        cerca(1f, E.alfaLema(2.4f))
        cerca(0f, E.espaciadoLema(2.4f))
        cerca(0f, E.velo(2.4f))
    }

    @Test fun finEsFondo() = cerca(1f, E.velo(3.0f))

    /** El video cubre la pantalla: en 21:9 solo se ven 1920 * 9 / 21 px de ancho. */
    @Test fun elLogotipoCabeEnPantallasAltas() {
        val margen = (E.ANCHO - E.ALTO * 9f / 21f) / 2f
        assertTrue(E.LOGO_X >= margen)
        assertTrue(E.LOGO_X + LOGO_ANCHO * E.ESCALA_FINAL <= E.ANCHO - margen)
    }

    @Test fun duracion() = assertEquals(3.0f, E.DURACION_S)
}
