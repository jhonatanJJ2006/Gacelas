package com.gacelas.ui.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ContentTransform
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.layout.layout
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Constraints
import com.gacelas.ui.movimiento.Mov
import com.gacelas.ui.movimiento.MovimientoC2
import kotlin.math.roundToInt

/**
 * Cifra cuyos digitos ruedan al cambiar (paridad con apps/web/.../CifraRodante.tsx): solo los
 * digitos que cambian suben y el nuevo entra desde abajo. Pensada para la distancia de la carrera en
 * curso; el tiempo y el ritmo no se animan para leerlos de un vistazo. Como [TextoAjustableC2],
 * se achica hasta [minimo] si no cabe. Para pruebas y lectores de pantalla es un solo texto
 * igual a [texto]. Con la escala de animaciones en 0 cambia al instante.
 */
@Composable
fun CifraRodanteC2(texto: String, style: TextStyle, color: Color, modifier: Modifier = Modifier, minimo: Float = 0.75f) {
    val escalaMov = Mov.escala
    val s = style.copy(fontFeatureSettings = "tnum")
    Row(
        // Si no cabe, se dibuja a menor escala (hasta [minimo]) en vez de cambiar la letra: sin estado
        // en el layout, asi la hoja de carrera puede medir sus cifras con IntrinsicSize.
        modifier.clearAndSetSemantics { text = AnnotatedString(texto) }.layout { medible, restricciones ->
            val p = medible.measure(restricciones.copy(minWidth = 0, maxWidth = Constraints.Infinity))
            val f = if (restricciones.hasBoundedWidth && p.width > restricciones.maxWidth)
                (restricciones.maxWidth.toFloat() / p.width).coerceIn(minimo, 1f) else 1f
            val ancho = (p.width * f).roundToInt().coerceIn(restricciones.minWidth, restricciones.maxWidth)
            val alto = (p.height * f).roundToInt().coerceIn(restricciones.minHeight, restricciones.maxHeight)
            layout(ancho, alto) {
                p.placeWithLayer(0, alto - p.height) {
                    scaleX = f; scaleY = f
                    transformOrigin = TransformOrigin(0f, 1f)
                }
            }
        },
        verticalAlignment = Alignment.Bottom,
    ) {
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

private fun rodar(escala: Float): ContentTransform =
    if (escala <= 0f) EnterTransition.None togetherWith ExitTransition.None
    else (slideInVertically(MovimientoC2.spec(MovimientoC2.LARGO, escala, MovimientoC2.Entrar)) { it } +
        fadeIn(MovimientoC2.spec(MovimientoC2.MEDIO, escala))) togetherWith
        (slideOutVertically(MovimientoC2.spec(MovimientoC2.LARGO, escala, MovimientoC2.Entrar)) { -it } +
            fadeOut(MovimientoC2.spec(MovimientoC2.CORTO, escala, MovimientoC2.Salir)))
