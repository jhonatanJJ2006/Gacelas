package com.gacelas.ajustes

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import com.gacelas.ui.components.EstadoDescarga
import com.gacelas.ui.components.MapaOffline
import com.gacelas.ui.theme.GacelasTheme
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Mapas offline rediseñado: zona en el mapa, avance en grande y rutas que sirven sin señal. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w393dp-h852dp-xxhdpi")
class MapasOfflinePantallaTest {
    @get:Rule val compose = createComposeRule()
    private val dir = System.getProperty("gacelas.shots") ?: "build/outputs/roborazzi"
    private val loja = MapaOffline.LOJA
    private val jipiro = RutaZona("r1", "Vuelta a Jipiro", 5.2, listOf(-3.97 to -79.20, -3.968 to -79.198, -3.966 to -79.201))
    private val cajanuma = RutaZona("r2", "Podocarpus, Cajanuma", 6.3, listOf(-4.07 to -79.17, -4.08 to -79.16))

    @Test fun reglasDeLaZona() {
        val (ancho, alto) = ZonaOffline.medidasKm(loja)
        assertEquals(14, ancho)
        assertEquals(15, alto)
        assertTrue(ZonaOffline.dentro(jipiro.trazo, loja))
        assertFalse(ZonaOffline.dentro(cajanuma.trazo, loja))
        assertFalse(ZonaOffline.dentro(emptyList(), loja))
        assertEquals("28,7 MB", ZonaOffline.detalleLista(28.71, null))
    }

    @Test fun antesDeBajarMuestraLaZonaYElBoton() {
        var descargas = 0
        compose.setContent {
            GacelasTheme {
                MapasOfflineContenido(loja, EstadoDescarga.SinDescargar, true, null, listOf(jipiro), false, {}, { descargas++ }, {})
            }
        }
        compose.onNodeWithText("Zona de Loja · 14 × 15 km").assertIsDisplayed()
        compose.onRoot().captureRoboImage("$dir/mapas-offline/antes.png")
        compose.onNodeWithTag("descargar-mapa").performClick()
        assertEquals(1, descargas)
    }

    @Test fun descargandoMuestraElAvanceYSePuedeCancelar() {
        var canceladas = 0
        compose.setContent {
            GacelasTheme {
                MapasOfflineContenido(loja, EstadoDescarga.Descargando(64, 18.4), true, null, emptyList(), false, {}, {}, { canceladas++ })
            }
        }
        compose.onNodeWithText("64 %").assertIsDisplayed()
        compose.onRoot().captureRoboImage("$dir/mapas-offline/descargando.png")
        compose.onNodeWithTag("cancelar-descarga").performClick()
        assertEquals(1, canceladas)
    }

    @Test fun listaMarcaLasRutasDentroYFueraYPideConfirmarAlEliminar() {
        var eliminadas = 0
        compose.setContent {
            GacelasTheme {
                MapasOfflineContenido(loja, EstadoDescarga.Lista(28.7), true, null, listOf(jipiro, cajanuma), true, {}, {}, { eliminadas++ })
            }
        }
        compose.onNodeWithText("Listo para correr sin señal").assertIsDisplayed()
        compose.onNodeWithTag("detalle-mapa").assertTextContains("28,7 MB")
        compose.onNodeWithText("Tus rutas guardadas").performScrollTo().assertIsDisplayed()
        compose.onNodeWithText("Sin señal OK").performScrollTo().assertIsDisplayed()
        compose.onNodeWithText("Necesita señal").performScrollTo().assertIsDisplayed()
        compose.onRoot().captureRoboImage("$dir/mapas-offline/lista.png")
        compose.onNodeWithTag("eliminar-mapa").performClick()
        assertEquals(0, eliminadas)
        compose.onNodeWithText("Eliminar").performClick()
        compose.waitUntil(3_000) { eliminadas == 1 }
    }
}
