package com.gacelas.actividad

import com.gacelas.actividad.domain.modelo.Parcial
import com.gacelas.identidad.domain.modelo.ConfigIntervalos
import com.gacelas.tracking.EstadoRitmo
import com.gacelas.tracking.ReglasCronometro
import kotlin.test.Test
import kotlin.test.assertEquals

class ReglasCronometroTest {
    private fun p(n: Int, s: Int, m: Boolean) = Parcial(n, 1.0, s, m)
    private val cfg = ConfigIntervalos(trabajoSeg = 90, descansoSeg = 60, rondas = 3)

    @Test fun vueltasComparadasYAnillo() {
        val v = ReglasCronometro.vueltasComparadas(listOf(p(1, 328, true), p(1, 400, false), p(2, 322, true), p(3, 331, true)), true)
        assertEquals(listOf(null, -6, 9), v.map { it.diferencia })
        assertEquals(listOf(false, true, false), v.map { it.mejor })
        assertEquals(false, ReglasCronometro.vueltasComparadas(listOf(p(1, 300, true)), true)[0].mejor)
        val km = ReglasCronometro.tramoEnCurso(30, emptyList())
        assertEquals(false, km.vuelta); assertEquals(1, km.numero); assertEquals(0.5f, km.progreso)
        val t = ReglasCronometro.tramoEnCurso(500, listOf(p(1, 300, false), p(1, 200, true)))
        assertEquals(true, t.vuelta); assertEquals(2, t.numero); assertEquals(300, t.segundos); assertEquals(1f, t.progreso)
        assertEquals("+0:09", ReglasCronometro.textoDiferencia(9))
        assertEquals("-1:06", ReglasCronometro.textoDiferencia(-66))
        assertEquals("0:00", ReglasCronometro.textoDiferencia(0))
    }

    @Test fun intervalos() {
        assertEquals(listOf(true, false, true, false, true), ReglasCronometro.tramos(cfg).map { it.trabajo })
        assertEquals(0, ReglasCronometro.indiceTramo(cfg, 0))
        assertEquals(1, ReglasCronometro.indiceTramo(cfg, 100))
        assertEquals(5, ReglasCronometro.indiceTramo(cfg, 9999))
        assertEquals(90, ReglasCronometro.inicioTramoSiguiente(cfg, 10))
        assertEquals(150, ReglasCronometro.inicioTramoSiguiente(cfg, 100))
        assertEquals("Luego: descanso 1:00 trotando", ReglasCronometro.textoTramoSiguiente(cfg, 0))
        assertEquals("Luego: trabajo 1:30 fuerte", ReglasCronometro.textoTramoSiguiente(cfg, 100))
        assertEquals("Último tramo: a darlo todo", ReglasCronometro.textoTramoSiguiente(cfg, 320))
        assertEquals(340, ReglasCronometro.faltan(cfg, 50))
        assertEquals("3 × 1:30 fuerte + 1:00 suave", ReglasCronometro.resumenEntreno(cfg))
        assertEquals("3 × 1:30 fuerte sin descanso", ReglasCronometro.resumenEntreno(cfg.copy(descansoSeg = 0)))
    }

    @Test fun ritmo() {
        assertEquals(EstadoRitmo.SinDato, ReglasCronometro.lecturaRitmo(null, 330).estado)
        val dentro = ReglasCronometro.lecturaRitmo(338, 330)
        assertEquals(EstadoRitmo.Dentro, dentro.estado)
        assertEquals("Vas 8 s más lento: dentro del margen", dentro.texto)
        assertEquals("Vas 20 s más lento: sube un poco", ReglasCronometro.lecturaRitmo(350, 330).texto)
        assertEquals(1f, ReglasCronometro.lecturaRitmo(300, 330).aguja)
        assertEquals(150, ReglasCronometro.ajustarObjetivoRitmo(152, -5))
        assertEquals(220, ReglasCronometro.ajustarPasos(219, 2))
    }
}
