package com.gacelas.ajustes

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import com.gacelas.ui.theme.GacelasTheme
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Brujula rediseñada: sin sensor lo dice claro, sin calibrar de adorno, y ofrece ir a Correr. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w393dp-h852dp-xxhdpi")
class BrujulaPantallaTest {
    @get:Rule val compose = createComposeRule()
    private val dir = System.getProperty("gacelas.shots") ?: "build/outputs/roborazzi"

    @Test fun sinSensorOfreceIrACorrer() {
        var aCorrer = false
        compose.setContent { GacelasTheme { BrujulaScreen(onAtras = {}, onCorrer = { aCorrer = true }) } }
        compose.waitForIdle()
        compose.onNodeWithText("BRÚJULA").assertIsDisplayed()
        compose.onNodeWithTag("sin-brujula").assertExists()
        compose.onNodeWithText("SIN BRÚJULA").assertExists()
        compose.onNodeWithText("Calibrar brújula").assertDoesNotExist()
        compose.onRoot().captureRoboImage("$dir/brujula-sin-sensor.png")
        compose.onNodeWithTag("ir-a-correr").performScrollTo().performClick()
        assertTrue(aCorrer)
    }
}
