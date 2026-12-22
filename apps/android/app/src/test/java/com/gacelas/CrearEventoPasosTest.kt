package com.gacelas

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.presentation.ui.CrearEventoC2
import com.gacelas.comunidad.presentation.ui.RutaParaEvento
import com.gacelas.comunidad.presentation.ui.TrazoEvento
import com.gacelas.ui.theme.GacelasTheme
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Crear evento en tres pasos (igual que la web): validación por paso, ruta, cupo y resumen. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w393dp-h852dp-xxhdpi")
class CrearEventoPasosTest {
    @get:Rule val compose = createComposeRule()
    private val dir = System.getProperty("gacelas.shots") ?: "build/outputs/roborazzi"
    private val jipiro = RutaParaEvento(
        "r1", "Vuelta a Jipiro", 5.2, 38,
        TrazoEvento(listOf(-3.97 to -79.20, -3.968 to -79.198, -3.966 to -79.201, -3.97 to -79.20), 38),
    )

    @Test fun recorreLosTresPasosYCreaElEvento() {
        var creado: Evento? = null
        compose.setContent { GacelasTheme { CrearEventoC2(listOf(jipiro), deClub = false, onCerrar = {}, onCrear = { creado = it }) } }
        compose.onNodeWithTag("paso-crear").assertTextContains("Paso 1 de 3")
        compose.onNodeWithTag("crear-siguiente").performClick()
        compose.onNodeWithTag("error-crear").assertTextContains("título", substring = true)
        compose.onAllNodes(hasSetTextAction())[0].performTextInput("Fondo UTPL")
        compose.onNodeWithTag("dia-evento-1").performClick()
        compose.onNodeWithTag("hora-06:30").performScrollTo().performClick()
        compose.onRoot().captureRoboImage("$dir/crear-evento/paso-1.png")
        compose.onNodeWithTag("crear-siguiente").performClick()
        compose.onNodeWithTag("paso-crear").assertTextContains("Paso 2 de 3")
        compose.onNodeWithTag("crear-siguiente").performClick()
        compose.onNodeWithTag("error-crear").assertTextContains("punto de encuentro", substring = true)
        compose.onAllNodes(hasSetTextAction())[0].performTextInput("Campus UTPL")
        compose.onNodeWithTag("ruta-evento-r1").performClick()
        compose.onNodeWithTag("distancia-evento").assertTextContains("5", substring = true)
        compose.onNodeWithTag("cupo-interruptor").performScrollTo().performClick()
        compose.onNodeWithContentDescription("Más cupo").performScrollTo().performClick()
        compose.onNodeWithTag("cupo-evento").assertTextContains("35", substring = true)
        compose.onRoot().captureRoboImage("$dir/crear-evento/paso-2.png")
        compose.onNodeWithTag("crear-siguiente").performClick()
        compose.onNodeWithTag("resumen-Dónde").assertTextContains("Campus UTPL")
        compose.onNodeWithTag("resumen-Cupo").assertTextContains("35 personas, luego lista de espera")
        compose.onNodeWithTag("resumen-Ruta").assertTextContains("Vuelta a Jipiro", substring = true)
        compose.onRoot().captureRoboImage("$dir/crear-evento/paso-3.png")
        compose.onNodeWithTag("crear-siguiente").performClick()
        compose.waitUntil(3_000) { creado != null }
        val e = creado!!
        assertEquals("Fondo UTPL", e.titulo)
        assertEquals("Campus UTPL", e.ubicacion)
        assertEquals(5, e.distanciaKm)
        assertEquals(35, e.cupo)
        assertEquals("r1", e.rutaId)
        assertNotNull(e.inicioMs)
    }

    @Test fun volverDesdeElPasoDosNoPierdeLoEscrito() {
        compose.setContent { GacelasTheme { CrearEventoC2(emptyList(), deClub = true, onCerrar = {}, onCrear = {}) } }
        compose.onAllNodes(hasSetTextAction())[0].performTextInput("Series")
        compose.onNodeWithTag("dia-evento-0").performClick()
        compose.onNodeWithTag("hora-06:00").performScrollTo().performClick()
        compose.onNodeWithTag("crear-siguiente").performClick()
        compose.onNodeWithContentDescription("Volver").performClick()
        compose.onNodeWithTag("paso-crear").assertTextContains("Paso 1 de 3")
        compose.onNodeWithTag("vista-previa-evento").assertIsDisplayed()
        compose.onNodeWithText("SERIES").assertIsDisplayed()
    }
}
