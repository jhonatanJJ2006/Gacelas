package com.gacelas.rutas

import com.gacelas.rutas.infrastructure.CaminoAPie
import kotlinx.coroutines.test.runTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull

class CaminoAPieTest {
    private val aqui = -3.9826 to -79.2017
    private val inicio = -3.9746 to -79.2017

    @Test fun armaLaConsultaConLongitudYLatitud() {
        assertEquals(
            "https://routing.openstreetmap.de/routed-foot/route/v1/foot/-79.201700,-3.982600;-79.201700,-3.974600?overview=full&geometries=geojson",
            CaminoAPie.url(aqui, inicio),
        )
    }

    @Test fun leeLaGeometriaYDescartaRespuestasSinCamino() {
        assertEquals(
            listOf(-3.98 to -79.2, -3.97 to -79.21),
            CaminoAPie.leer("""{"code":"Ok","routes":[{"geometry":{"coordinates":[[-79.2,-3.98],[-79.21,-3.97]]}}]}"""),
        )
        assertNull(CaminoAPie.leer("""{"code":"NoRoute","routes":[]}"""))
        assertNull(CaminoAPie.leer("""{"code":"Ok","routes":[{"geometry":{"coordinates":[[1,2]]}}]}"""))
        assertNull(CaminoAPie.leer("no es json"))
    }

    @Test fun devuelveElCaminoConSuDestino() = runTest {
        val c = assertNotNull(
            CaminoAPie { """{"code":"Ok","routes":[{"geometry":{"coordinates":[[-79.2017,-3.9826],[-79.2017,-3.9746]]}}]}""" }
                .buscar(aqui, inicio),
        )
        assertEquals(inicio, c.destino)
        assertEquals(2, c.puntos.size)
    }

    @Test fun sinRedDevuelveNull() = runTest {
        assertNull(CaminoAPie { error("sin red") }.buscar(aqui, inicio))
    }
}
