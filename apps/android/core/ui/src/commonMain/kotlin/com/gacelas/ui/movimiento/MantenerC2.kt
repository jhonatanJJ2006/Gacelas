package com.gacelas.ui.movimiento

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Tiempo que hay que mantener el dedo para que cuente (ms). Igual que la web (useMantener.ts). */
const val MANTENER_MS = 1200L

/**
 * Mantener presionado para confirmar (paridad con apps/web/.../useMantener.ts). Mientras el dedo
 * sigue abajo, un relleno de [color] crece de izquierda a derecha detras del contenido; al cumplirse
 * [MANTENER_MS] vibra y llama a [onCompletar], y el toque que termina al soltar no llega al clickable
 * (se consume). Si se suelta antes, el relleno vuelve y el clic normal sigue su curso. Ponerlo
 * despues de clip/background y antes de clickable. El tiempo se mide con un reloj aparte, asi que
 * con las animaciones del sistema quitadas el gesto sigue pidiendo 1,2 s (solo el relleno no se ve).
 */
fun Modifier.mantenerParaConfirmar(onCompletar: (() -> Unit)?, color: Color): Modifier = composed {
    if (onCompletar == null) return@composed this
    val completar by rememberUpdatedState(onCompletar)
    val progreso = remember { Animatable(0f) }
    val escala = Mov.escala
    val alcance = rememberCoroutineScope()
    val hapticos = LocalHapticFeedback.current
    this
        .drawWithContent {
            val p = progreso.value
            if (p > 0f) drawRect(color, size = Size(size.width * p, size.height))
            drawContent()
        }
        .pointerInput(Unit) {
            awaitEachGesture {
                awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                var completado = false
                var relleno: Job? = null
                if (escala > 0f) relleno = alcance.launch {
                    progreso.snapTo(0f)
                    progreso.animateTo(1f, tween(MANTENER_MS.toInt(), easing = LinearEasing))
                }
                val reloj = alcance.launch {
                    delay(MANTENER_MS)
                    completado = true
                    hapticos.performHapticFeedback(HapticFeedbackType.LongPress)
                    completar()
                }
                while (true) {
                    val evento = awaitPointerEvent(PointerEventPass.Initial)
                    if (evento.changes.none { it.pressed }) {
                        if (completado) evento.changes.forEach { it.consume() }
                        break
                    }
                    if (evento.changes.any { it.isConsumed }) break
                }
                if (!completado) {
                    reloj.cancel()
                    relleno?.cancel()
                    alcance.launch { progreso.animateTo(0f, MovimientoC2.spec(MovimientoC2.CORTO, escala, MovimientoC2.Salir)) }
                } else alcance.launch { delay(400); progreso.snapTo(0f) }
            }
        }
}
