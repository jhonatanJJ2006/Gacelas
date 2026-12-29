package com.gacelas.ui.movimiento

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import kotlinx.coroutines.delay
import kotlin.math.roundToInt

/**
 * Paso de la cuenta regresiva al cronometro de la carrera (paridad con
 * apps/web/.../puenteCronometro.ts). La cuenta llama a [marcar] al cerrar desde el "¡YA!" y la
 * pantalla de carrera lo [tomar]a al entrar: si estaba marcado, dibuja [CapaPuenteCronometroC2]
 * encima, con el morado del "¡YA!" que se desvanece y el tiempo grande que vuela desde el centro
 * hasta su sitio en la hoja. Solo graphicsLayer y offset (sin relayout por cuadro).
 */
object PuenteCronometroC2 {
    private var pendiente = false

    fun marcar() { pendiente = true }

    /** Devuelve si hay un paso pendiente y lo borra (solo lo usa la primera pantalla que lo pide). */
    fun tomar(): Boolean = pendiente.also { pendiente = false }
}

private const val VUELO_MS = 450
private const val ESPERA_MAX_MS = 1500L
private val Oscuro = Color(0xFF0B0813)
private val FondoYa = Brush.verticalGradient(listOf(Color(0xFFC478FF), Color(0xFFA855F7), Color(0xFF7B1FA2)))

/**
 * Capa del paso: [destino] es el rectangulo del tiempo de la carrera en coordenadas de la raiz (null
 * mientras no se haya medido), [texto] y [estilo] los del tiempo. Llama a [onTerminar] al acabar el
 * vuelo, o a los 1,5 s si el tiempo nunca se midio. La pantalla debe ocultar su tiempo mientras tanto.
 */
@Composable
fun CapaPuenteCronometroC2(destino: Rect?, texto: String, estilo: TextStyle, colorFinal: Color, onTerminar: () -> Unit) {
    val escala = Mov.escala
    val fin by rememberUpdatedState(onTerminar)
    val avance = remember { Animatable(0f) }
    var raiz by remember { mutableStateOf(Offset.Zero) }
    var capa by remember { mutableStateOf(IntSize.Zero) }
    var cifra by remember { mutableStateOf(IntSize.Zero) }
    LaunchedEffect(Unit) {
        delay(ESPERA_MAX_MS)
        if (avance.value == 0f) fin()
    }
    LaunchedEffect(destino != null) {
        if (destino == null) return@LaunchedEffect
        avance.animateTo(1f, tween(MovimientoC2.duracion(VUELO_MS, escala).coerceAtLeast(1), easing = MovimientoC2.Entrar))
        fin()
    }
    Box(
        Modifier.fillMaxSize()
            .onGloballyPositioned { raiz = it.boundsInRoot().topLeft; capa = it.size }
            .graphicsLayer {
                val p = avance.value
                alpha = if (p < 0.3f) 1f else 1f - (p - 0.3f) / 0.7f
            }
            .background(FondoYa),
    )
    if (destino != null) Text(
        texto, style = estilo, maxLines = 1, softWrap = false,
        color = lerp(Oscuro, colorFinal, avance.value),
        modifier = Modifier
            .onSizeChanged { cifra = it }
            .offset {
                val p = avance.value
                val inicio = Offset(capa.width / 2f, capa.height * 0.46f)
                val llegada = destino.center - raiz
                val centro = inicio + (llegada - inicio) * p
                IntOffset((centro.x - cifra.width / 2f).roundToInt(), (centro.y - cifra.height / 2f).roundToInt())
            }
            .graphicsLayer {
                val p = avance.value
                val grande = if (cifra.width > 0) (capa.width * 0.66f / cifra.width).coerceIn(1f, 5f) else 1f
                val s = grande + (1f - grande) * p
                scaleX = s; scaleY = s
                alpha = (p / 0.25f).coerceAtMost(1f)
            },
    )
}
