package com.gacelas.actividad

import com.gacelas.actividad.domain.modelo.Carrera
import com.gacelas.actividad.domain.reglas.Comparativa
import com.gacelas.actividad.domain.reglas.FilaComparativa
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class ComparativaTest {
    private fun c(id: String, km: Double, s: Int, t: Long) = Carrera(id = id, titulo = "", inicioMs = t, segundos = s, distanciaKm = km)

    @Test fun sinOtrasNoHayComparativa() = assertNull(Comparativa.conPromedio(c("a", 5.0, 1500, 1), listOf(c("a", 5.0, 1500, 1))))

    @Test fun ritmoMasRapidoEsMejora() {
        val hoy = c("a", 5.0, 1500, 3)
        val filas = Comparativa.conPromedio(hoy, listOf(hoy, c("b", 5.0, 2000, 2), c("c", 5.0, 2000, 1)))!!
        assertEquals(0, filas.first { it.clave == FilaComparativa.Clave.Distancia }.mejora)
        assertEquals(25, filas.first { it.clave == FilaComparativa.Clave.Ritmo }.mejora)
    }
}
