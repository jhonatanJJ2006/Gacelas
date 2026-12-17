package com.gacelas

import com.gacelas.actividad.domain.modelo.Carrera
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.perfil.avanceNivel
import com.gacelas.perfil.carrerasConRecord
import com.gacelas.perfil.carrerasDeLaZona
import com.gacelas.perfil.numeroNivel
import com.gacelas.perfil.tramosRitmo
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** Cifras del Perfil C3 (mismas reglas que apps/web/src/contexts/identidad/ui/perfil/perfilVista.ts). */
class PerfilVistaTest {
    private fun c(id: String, km: Double, seg: Int, dia: Long = 1, puntos: List<PuntoGps> = emptyList()) =
        Carrera(id = id, titulo = id, inicioMs = dia * 86_400_000L, segundos = seg, distanciaKm = km, puntos = puntos)

    @Test fun nivelYAvance() {
        assertEquals(1, numeroNivel(0.0))
        assertEquals(2, numeroNivel(30.0))
        assertEquals(3, numeroNivel(150.0))
        assertEquals(4, numeroNivel(800.0))
        val a = avanceNivel(15.0)
        assertEquals(0.5f, a.fraccion, 0.001f)
        assertEquals(15.0, a.faltanKm, 0.001)
        assertEquals("Gacela Intermedia", a.siguiente)
        assertNull(avanceNivel(600.0).siguiente)
    }

    @Test fun recordPorCarrera() {
        val l = listOf(c("lenta", 10.0, 3600), c("rapida", 5.2, 1400), c("larga", 21.2, 7000))
        val r = carrerasConRecord(l)
        // La rapida tiene el mejor ritmo de 5K; la larga es la unica que llega a 21K y tambien gana 10K.
        assertEquals("5K", r["rapida"])
        assertEquals("21K", r["larga"])
        assertNull(r["lenta"])
    }

    @Test fun tramosSeparanRapidoDeLento() {
        // Recta hacia el norte: 1 km rapido (4:00/km) y 1 km lento (8:00/km), un punto cada ~50 m.
        val paso = 50.0 / 111_320.0
        var t = 0L
        val puntos = (0..40).map { i ->
            if (i > 0) t += if (i <= 20) 12_000L else 24_000L
            PuntoGps(-4.0 + i * paso, -79.2, t)
        }
        val tramos = tramosRitmo(puntos)
        assertTrue(tramos.size >= 6)
        assertTrue(tramos.first().lentitud < 0.2f)
        assertTrue(tramos.last().lentitud > 0.8f)
    }

    @Test fun portadaSoloConLaZonaDeLaUltima() {
        val loja = listOf(PuntoGps(-4.0, -79.2, 0), PuntoGps(-4.01, -79.2, 1000))
        val quito = listOf(PuntoGps(-0.2, -78.5, 0), PuntoGps(-0.21, -78.5, 1000))
        val l = listOf(c("a", 3.0, 900, 1, loja), c("b", 3.0, 900, 2, quito), c("c", 3.0, 900, 3, loja), c("sin", 3.0, 900, 4))
        assertEquals(listOf("c", "a"), carrerasDeLaZona(l).map { it.id })
    }
}
