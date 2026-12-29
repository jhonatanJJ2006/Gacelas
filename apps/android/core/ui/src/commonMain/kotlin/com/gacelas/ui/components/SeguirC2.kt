package com.gacelas.ui.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.gacelas.ui.movimiento.Mov
import com.gacelas.ui.movimiento.MovimientoC2
import com.gacelas.ui.movimiento.pulsacionC2
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

/**
 * Contenido del boton Seguir (paridad con apps/web/.../EtiquetaSeguir.tsx): al pasar a Siguiendo
 * el + se vuelve un visto con un rebote y el texto cambia con un fundido corto; el ancho se ajusta
 * sin saltos. Respeta la escala de animaciones del sistema (con 0 cambia al instante).
 */
@Composable
fun EtiquetaSeguirC2(sigo: Boolean, estilo: TextStyle, color: Color, mayusculas: Boolean = false, icono: Dp = 16.dp) {
    val escala = Mov.escala
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        AnimatedContent(
            sigo,
            transitionSpec = {
                (fadeIn(MovimientoC2.spec(MovimientoC2.MEDIO, escala)) +
                    scaleIn(MovimientoC2.spec(MovimientoC2.LARGO, escala, MovimientoC2.Salto), initialScale = 0.3f)) togetherWith
                    (fadeOut(MovimientoC2.spec(MovimientoC2.CORTO, escala, MovimientoC2.Salir)) +
                        scaleOut(MovimientoC2.spec(MovimientoC2.CORTO, escala, MovimientoC2.Salir), targetScale = 0.3f))
            },
            label = "icono-seguir",
        ) { s -> Icon(if (s) Icons.Filled.Check else Icons.Filled.Add, null, tint = color, modifier = Modifier.size(icono)) }
        AnimatedContent(
            sigo,
            transitionSpec = {
                (fadeIn(MovimientoC2.spec(MovimientoC2.MEDIO, escala, MovimientoC2.Entrar)) +
                    slideInVertically(MovimientoC2.spec(MovimientoC2.MEDIO, escala, MovimientoC2.Entrar)) { it / 4 }) togetherWith
                    fadeOut(MovimientoC2.spec(MovimientoC2.CORTO, escala, MovimientoC2.Salir))
            },
            label = "texto-seguir",
        ) { s ->
            val t = if (s) "Siguiendo" else "Seguir"
            Text(if (mayusculas) t.uppercase() else t, style = estilo, color = color, maxLines = 1, softWrap = false)
        }
    }
}

/** Chip C2 de Seguir / Siguiendo (mismo aspecto que [BotonChipC2]) con el cambio animado. */
@Composable
fun BotonChipSeguirC2(sigo: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val interaccion = remember { MutableInteractionSource() }
    val fondo by animateColorAsState(if (sigo) GColors.C2S2 else GColors.C2Morado, Mov.corto(), label = "chip-seguir")
    val tinta by animateColorAsState(if (sigo) GColors.C2Violeta else GColors.SobreColor, Mov.corto(), label = "tinta-seguir")
    Box(
        modifier.pulsacionC2(interaccion).clip(FormaBotonC2).background(fondo)
            .clickable(interaccion, androidx.compose.material3.ripple(), onClick = onClick).padding(horizontal = 14.dp, vertical = 7.dp),
        contentAlignment = Alignment.Center,
    ) {
        EtiquetaSeguirC2(
            sigo, GType.labelMd.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic), tinta,
            mayusculas = true, icono = 14.dp,
        )
    }
}
