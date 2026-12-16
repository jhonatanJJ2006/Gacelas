package com.gacelas.actividad

import com.gacelas.actividad.domain.modelo.Parcial
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.actividad.domain.reglas.ResumenCarrera
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ResumenCarreraTest {
    // Recta hacia el norte: 0,0001 grados de latitud son unos 11,1 m.
    private val pasoM = 11.119
    private fun recta(metros: Double, altura: (Double) -> Double): List<PuntoGps> =
        List((metros / pasoM).roundToInt() + 1) { i ->
            PuntoGps(-4.0 + i * 0.0001, -79.2, i * 3000L, 5f, altura(i * pasoM))
        }

    // Km 1 llano, km 2 sube 30 m, km 3 baja 20 m.
    private val altura = { m: Double ->
        when {
            m < 1000 -> 2100.0
            m < 2000 -> 2100 + (m - 1000) * 0.03
            else -> 2130 - (m - 2000) * 0.02
        }
    }
    private val puntos = recta(3000.0, altura)
    private val parciales = listOf(Parcial(1, 1.0, 330), Parcial(2, 1.0, 360), Parcial(3, 1.0, 310))

    @Test fun cadaKmTraeRitmoDesnivelYElMejor() {
        val kms = ResumenCarrera.kilometros(parciales, puntos)
        assertEquals(listOf(330.0, 360.0, 310.0), kms.map { it.ritmoSegKm })
        assertEquals(0, kms[0].subidaM)
        assertTrue(kms[1].subidaM >= 28)
        assertTrue(kms[2].bajadaM >= 18)
        assertEquals(3, kms.first { it.mejor }.numero)
        assertEquals(0.0, kms[2].lentitud)
        assertEquals(1.0, kms[1].lentitud)
    }

    @Test fun elTramoFinalCortoNoGanaElMejorKm() {
        val kms = ResumenCarrera.kilometros(parciales + Parcial(4, 0.24, 60), puntos)
        assertEquals(3, kms.first { it.mejor }.numero)
    }

    @Test fun lasVueltasManualesNoSonKilometros() {
        assertTrue(ResumenCarrera.kilometros(listOf(Parcial(1, 1.0, 300, manual = true)), puntos).isEmpty())
    }

    @Test fun elRuidoDelGpsNoSumaDesnivel() {
        val ruido = recta(1000.0) { m -> 2100 + if ((m / pasoM).roundToInt() % 2 == 1) 1.5 else 0.0 }
        val e = ResumenCarrera.elevacion(ruido)!!
        assertEquals(0, e.subidaM)
        assertEquals(0, e.bajadaM)
    }

    @Test fun totalesDeAltura() {
        val e = ResumenCarrera.elevacion(puntos)!!
        assertTrue(abs(e.subidaM - 30) <= 2)
        assertTrue(abs(e.bajadaM - 20) <= 2)
        assertEquals(2130, e.maxM)
        assertEquals(2100, e.minM)
        assertNull(ResumenCarrera.elevacion(listOf(PuntoGps(0.0, 0.0, 0))))
    }

    @Test fun laSubidaMasDura() {
        val kms = ResumenCarrera.kilometros(parciales, puntos)
        assertEquals(2, ResumenCarrera.subidaMasDura(kms)?.numero)
        assertNull(ResumenCarrera.subidaMasDura(kms.take(1)))
    }

    @Test fun marcasDeCadaKm() {
        val marcas = ResumenCarrera.marcasKm(puntos)
        assertEquals(listOf(1, 2), marcas.map { it.km }.take(2))
        assertTrue(abs(marcas[0].lat - (-4.0 + 1000 / pasoM * 0.0001)) < 0.00002)
    }

    @Test fun puntosDeUnKm() {
        val kms = ResumenCarrera.kilometros(parciales, puntos)
        val km2 = ResumenCarrera.puntosDelKm(puntos, kms, 2)
        assertTrue(km2.isNotEmpty())
        assertTrue(km2.all { it.lat > -4.0 + 990 / pasoM * 0.0001 && it.lat < -4.0 + 2010 / pasoM * 0.0001 })
        assertTrue(ResumenCarrera.puntosDelKm(puntos, kms, 9).isEmpty())
    }

    @Test fun contraLaMediaYCalorias() {
        assertEquals(-23, ResumenCarrera.contraMedia(310.0, 333.0))
        assertEquals(350, ResumenCarrera.caloriasEstimadas(5.0, null))
        assertEquals(400, ResumenCarrera.caloriasEstimadas(5.0, 80.0))
        assertEquals(4, ResumenCarrera.sensacionValida(4))
        assertNull(ResumenCarrera.sensacionValida(6))
    }
}
