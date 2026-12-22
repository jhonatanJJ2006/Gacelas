package com.gacelas.comunidad

import com.gacelas.comunidad.domain.modelo.CorredorEvento
import com.gacelas.comunidad.domain.reglas.Transmision
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class TransmisionTest {
    private fun corredor(id: String, m: Double, s: Int, terminado: Boolean = false) =
        CorredorEvento(id, id, m, s, 0.0, 0.0, false, terminado, (0..10).map { 0.0 to it / 1000.0 })

    @Test fun textos() {
        assertEquals("hace 12 s", Transmision.hace(10_000, 22_000))
        assertEquals("hace 3 min", Transmision.hace(0, 180_000))
        assertEquals("hace 2 h", Transmision.hace(0, 7_300_000))
        assertEquals("", Transmision.hace(null, 1))
        assertEquals(350, Transmision.ritmo(3.05, 1068))
        assertNull(Transmision.ritmo(0.0, 30))
        assertEquals("a 310 m", Transmision.textoDistanciaAlPrimero(310.0))
        assertEquals("a 1,47 km", Transmision.textoDistanciaAlPrimero(1470.0))
        assertEquals("a 2,05 km", Transmision.textoDistanciaAlPrimero(2050.0))
    }

    @Test fun clasificacionPlegada() {
        val tabla = listOf("a", "b", "c", "d", "yo").mapIndexed { i, id -> corredor(id, 5000.0 - i * 100, 1500, i == 1) }
        assertEquals(listOf(1, 2, 3, 5), Transmision.filasVisibles(tabla, "yo", false).map { it.puesto })
        assertEquals(listOf(1, 2, 3), Transmision.filasVisibles(tabla, "b", false).map { it.puesto })
        assertEquals(5, Transmision.filasVisibles(tabla, null, true).size)
        assertEquals(4 to 1, Transmision.resumen(tabla))
    }

    @Test fun repeticion() {
        val tabla = listOf(corredor("Ana", 5000.0, 1500), corredor("Beto", 6000.0, 2400))
        val medio = Transmision.repeticionPorTiempo(tabla, 0.5f)
        assertEquals(2400, medio.total)
        assertEquals(1200, medio.segundo)
        assertEquals("Ana", medio.lider)
        assertEquals(4000.0, medio.posiciones.first { it.usuarioId == "Ana" }.distanciaM)
        assertEquals("Beto", Transmision.repeticionPorTiempo(tabla, 1f).lider)
        assertNull(Transmision.repeticionPorTiempo(tabla, 0f).lider)
        assertEquals(0, Transmision.repeticionPorTiempo(emptyList(), 0.5f).total)
    }
}
