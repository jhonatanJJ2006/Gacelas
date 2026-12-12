package com.gacelas.actividad

import com.gacelas.actividad.domain.reglas.FaseRacha
import com.gacelas.actividad.domain.reglas.Racha
import com.gacelas.actividad.domain.reglas.Rachas
import kotlin.test.Test
import kotlin.test.assertEquals

class VistaRachaTest {
    private val ahora = 1_765_000_000_000L
    private val hoy = Rachas.inicioDia(ahora)

    @Test fun hitosComoLaWeb() {
        assertEquals(listOf(3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365), Rachas.HITOS)
        assertEquals(7 to 3, Rachas.proximoHito(3))
        assertEquals(500 to 400, Rachas.proximoHito(400))
    }

    @Test fun fases() {
        assertEquals(FaseRacha.Apagada, Rachas.vista(Racha(), ahora).fase)
        assertEquals("Enciende tu racha", Rachas.vista(Racha(), ahora).titulo)
        val encendida = Rachas.vista(Racha(diaria = 8, mejorDiaria = 8, ultimoDiaMs = hoy), ahora)
        assertEquals(FaseRacha.Encendida, encendida.fase)
        assertEquals("Estás en llamas", encendida.titulo)
        assertEquals(14, encendida.hito)
        val riesgo = Rachas.vista(Racha(diaria = 2, mejorDiaria = 2, ultimoDiaMs = hoy - 86_400_000L), ahora)
        assertEquals(FaseRacha.Riesgo, riesgo.fase)
        assertEquals(1, riesgo.faltan)
    }
}
