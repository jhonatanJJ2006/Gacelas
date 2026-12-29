package com.gacelas.ui.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ContentTransform
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.SizeTransform
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.animation.using
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.isSpecified
import com.gacelas.ui.movimiento.Mov
import com.gacelas.ui.movimiento.MovimientoC2

/**
 * Cifra cuyos digitos ruedan al cambiar (paridad con apps/web/.../CifraRodante.tsx): solo los
 * digitos que cambian suben y el nuevo entra desde abajo. Pensada para la distancia de la carrera en
 * curso; el tiempo y el ritmo no se animan para leerlos de un vistazo. Como [TextoAjustableC2],
 * achica la letra hasta [minimo] si no cabe. Para pruebas y lectores de pantalla es un solo texto
 * igual a [texto]. Con la escala de animaciones en 0 cambia al instante.
 */
@Composable
fun CifraRodanteC2(texto: String, style: TextStyle, color: Color, modifier: Modifier = Modifier, minimo: Float = 0.75f) {
    val medidor = rememberTextMeasurer()
    val escalaMov = Mov.escala
    BoxWithConstraints(modifier.clearAndSetSemantics { text = AnnotatedString(texto) }) {
        val ancho = constraints.maxWidth
        val factor = remember(texto, ancho, style) {
            if (ancho == Constraints.Infinity || ancho <= 0) 1f
            else {
                val w = medidor.measure(AnnotatedString(texto), style, maxLines = 1, softWrap = false).size.width
                if (w <= ancho) 1f else (ancho.toFloat() / w).coerceIn(minimo, 1f)
            }
        }
        val s = style.copy(
            fontSize = if (style.fontSize.isSpecified) style.fontSize * factor else style.fontSize,
            lineHeight = if (style.lineHeight.isSpecified) style.lineHeight * factor else style.lineHeight,
            fontFeatureSettings = "tnum",
        )
        Row(verticalAlignment = Alignment.Bottom) {
            texto.forEachIndexed { i, c ->
                // Clave desde la derecha: si la cifra gana un digito, las unidades siguen siendo las mismas.
                key(texto.length - i) {
                    if (c.isDigit()) AnimatedContent(
                        c, modifier = Modifier.clipToBounds(),
                        transitionSpec = { rodar(escalaMov) }, label = "digito",
                    ) { d -> Text(d.toString(), style = s, color = color, maxLines = 1, softWrap = false) }
                    else Text(c.toString(), style = s, color = color, maxLines = 1, softWrap = false)
                }
            }
        }
    }
}

private fun rodar(escala: Float): ContentTransform =
    if (escala <= 0f) EnterTransition.None togetherWith ExitTransition.None
    else (slideInVertically(MovimientoC2.spec(MovimientoC2.LARGO, escala, MovimientoC2.Entrar)) { it } +
        fadeIn(MovimientoC2.spec(MovimientoC2.MEDIO, escala))) togetherWith
        (slideOutVertically(MovimientoC2.spec(MovimientoC2.LARGO, escala, MovimientoC2.Entrar)) { -it } +
            fadeOut(MovimientoC2.spec(MovimientoC2.CORTO, escala, MovimientoC2.Salir))) using SizeTransform(clip = true)
