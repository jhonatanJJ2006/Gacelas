package com.gacelas.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.gacelas.core.sensores.Rumbo
import com.gacelas.ui.theme.GColors

/**
 * "Estas aqui" del mapa 2D: punto violeta con aro blanco y una flecha pegada, sin cola ni cono,
 * que apunta hacia [rumbo] (grados relativos a la pantalla). Sin rumbo queda solo el punto.
 */
@Composable
fun PuntoConFlecha(rumbo: Float?, modifier: Modifier = Modifier) {
    // Giro por el camino corto (de 350 a 10 grados gira 20, no 340).
    var objetivo by remember { mutableFloatStateOf(rumbo ?: 0f) }
    LaunchedEffect(rumbo) { if (rumbo != null) objetivo += Rumbo.diferencia(objetivo, rumbo) }
    val giro by animateFloatAsState(objetivo, tween(300), label = "giro-flecha")
    val violeta = GColors.C2Violeta
    Canvas(modifier.testTag("puck").semantics { contentDescription = "Tu posición" }) {
        val c = Offset(size.width / 2, size.height / 2)
        val radio = 10.dp.toPx()
        if (rumbo != null) rotate(giro, c) {
            // Punta de flecha justo encima del punto: ancha abajo, curva en la base, pegada al aro.
            val alto = 13.dp.toPx()
            val ancho = 19.dp.toPx()
            val base = c.y - radio + 1.dp.toPx()
            val flecha = Path().apply {
                moveTo(c.x, base - alto)
                lineTo(c.x + ancho / 2, base)
                quadraticTo(c.x, base - alto * 0.28f, c.x - ancho / 2, base)
                close()
            }
            drawPath(flecha, Color.White)
            drawPath(flecha, violeta, style = Stroke(1.6.dp.toPx()))
        }
        drawCircle(Color.Black.copy(alpha = 0.25f), radio + 2.dp.toPx(), c + Offset(0f, 1.dp.toPx()))
        drawCircle(Color.White, radio, c)
        drawCircle(violeta, radio - 3.dp.toPx(), c)
    }
}

object PuntoFlecha {
    /** Lado del cuadro donde se dibuja: entra el punto y la flecha a cualquier angulo. */
    val LADO = 56.dp
}
