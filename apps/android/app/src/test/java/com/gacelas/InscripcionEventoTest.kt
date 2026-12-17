package com.gacelas

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import com.gacelas.comunidad.FlujoPagoEvento
import com.gacelas.comunidad.domain.modelo.DatosPago
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.modelo.PagoEvento
import com.gacelas.comunidad.domain.repositorio.EventosRepository
import com.gacelas.comunidad.presentation.ui.HojaInscripcion
import com.gacelas.comunidad.presentation.ui.ResultadoInscripcion
import com.gacelas.ui.theme.GacelasTheme
import com.github.takahirom.roborazzi.captureRoboImage
import kotlinx.coroutines.flow.MutableStateFlow
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Inscripcion rediseñada: hoja Confirma tu lugar, pase y los pasos del pago (igual que la web). */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w393dp-h852dp-xxhdpi")
class InscripcionEventoTest {
    @get:Rule val compose = createComposeRule()
    private val dir = System.getProperty("gacelas.shots") ?: "build/outputs/roborazzi"
    private val gratis = Evento("e1", "Vuelta al Parque Jipiro", "", "sábado 25 de octubre", "06:30", "Parque Jipiro", 42, 10, cupo = 80)
    private val pagado = gratis.copy(
        id = "e2", titulo = "Nocturna Puerta de la Ciudad", esPagado = true, precio = 12.0,
        pagoDatos = DatosPago("Banco de Loja", "ahorros", "2900123456", "Runcity", "1190012345001"),
    )
    private val repo = object : EventosRepository {
        override val creados = MutableStateFlow(emptyList<Evento>())
        override val inscritos = MutableStateFlow(emptySet<String>())
        override suspend fun crear(evento: Evento) {}
        override suspend fun alternarInscripcion(id: String) {}
    }

    @Test fun gratisConfirmaYMuestraElPase() {
        var confirmadas = 0
        compose.setContent {
            GacelasTheme {
                HojaInscripcion(gratis, null, 42, onCerrar = {}, onConfirmar = { confirmadas++; ResultadoInscripcion() }, onCompartir = {}, minutos = 58)
            }
        }
        compose.onNodeWithText("Confirma tu lugar").assertIsDisplayed()
        compose.onNodeWithText("Quedan 38 de 80").assertIsDisplayed()
        compose.onRoot().captureRoboImage("$dir/inscripcion/confirmar.png")
        compose.onNodeWithTag("confirmar-inscripcion").performClick()
        compose.waitUntil(3_000) { confirmadas == 1 }
        compose.onNodeWithTag("pase-evento").assertIsDisplayed()
        compose.onNodeWithText("#43").assertIsDisplayed()
        compose.onRoot().captureRoboImage("$dir/inscripcion/pase.png")
        assertEquals(1, confirmadas)
    }

    @Test fun pagadoMuestraLaCuentaParaCopiar() {
        compose.setContent { GacelasTheme { FlujoPagoEvento(pagado, null, repo, {}, {}) } }
        compose.onNodeWithTag("valor-pago").assertIsDisplayed()
        compose.onNodeWithText("2900123456").assertIsDisplayed()
        compose.onRoot().captureRoboImage("$dir/inscripcion/transferir.png")
        compose.onNodeWithTag("ya-transferi").performClick()
        compose.onNodeWithTag("elegir-comprobante").assertIsDisplayed()
        compose.onRoot().captureRoboImage("$dir/inscripcion/captura.png")
    }

    @Test fun rechazadoAbreEnLaRevisionConElMotivo() {
        val rechazo = PagoEvento("p1", "rechazado", "El monto no coincide")
        compose.setContent { GacelasTheme { FlujoPagoEvento(pagado, rechazo, repo, {}, {}) } }
        compose.onNodeWithTag("motivo-rechazo").assertIsDisplayed()
        compose.onNodeWithText("El monto no coincide").assertIsDisplayed()
        compose.onRoot().captureRoboImage("$dir/inscripcion/rechazado.png")
        compose.onNodeWithTag("reenviar-captura").performClick()
        compose.onNodeWithTag("tomar-foto").assertIsDisplayed()
    }
}
