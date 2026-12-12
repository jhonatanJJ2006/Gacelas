package com.gacelas.ui.movimiento

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.testTag
import kotlin.math.PI
import kotlin.math.sin
import kotlin.random.Random

/** Colores del confeti: morados de Pulso, magenta, menta y ambar. */
private val COLORES_CONFETI = listOf(
    Color(0xFFA855F7), Color(0xFFC084FC), Color(0xFFEC4899), Color(0xFF68DBA9), Color(0xFFFBBF24), Color(0xFFFFFFFF),
)

private class Pieza(val x: Float, val retraso: Float, val vel: Float, val giro: Float, val ancho: Float, val alto: Float, val color: Color, val vaiven: Float)

/**
 * Lluvia de confeti para celebrar un logro o una racha. Dura [duracionMs] y no intercepta toques.
 * Con animaciones desactivadas (Mov.activo = false) no se dibuja.
 */
@Composable
fun ConfetiC2(clave: Any?, modifier: Modifier = Modifier, piezas: Int = 90, duracionMs: Int = 2600) {
    if (!Mov.activo) return
    val progreso = remember(clave) { Animatable(0f) }
    val lista = remember(clave) {
        val r = Random(clave.hashCode())
        List(piezas) {
            Pieza(
                x = r.nextFloat(), retraso = r.nextFloat() * 0.35f, vel = 0.8f + r.nextFloat() * 0.7f, giro = r.nextFloat() * 720f - 360f,
                ancho = 6f + r.nextFloat() * 8f, alto = 10f + r.nextFloat() * 10f, color = COLORES_CONFETI[r.nextInt(COLORES_CONFETI.size)],
                vaiven = 10f + r.nextFloat() * 30f,
            )
        }
    }
    LaunchedEffect(clave) { progreso.snapTo(0f); progreso.animateTo(1f, tween(duracionMs, easing = LinearEasing)) }
    val p = progreso.value
    if (p >= 1f) return
    Canvas(modifier.fillMaxSize().testTag("confeti")) {
        lista.forEach { pz ->
            val t = ((p - pz.retraso) / (1f - pz.retraso)).coerceIn(0f, 1f)
            if (t <= 0f) return@forEach
            val y = -40f + (size.height + 80f) * t * pz.vel
            val x = pz.x * size.width + sin(t * 6f * PI.toFloat() + pz.x * 10f) * pz.vaiven
            val alfa = if (t > 0.85f) (1f - t) / 0.15f else 1f
            rotate(pz.giro * t, Offset(x, y)) {
                drawRect(pz.color.copy(alpha = alfa), topLeft = Offset(x - pz.ancho / 2, y - pz.alto / 2), size = Size(pz.ancho, pz.alto))
            }
        }
    }
}
