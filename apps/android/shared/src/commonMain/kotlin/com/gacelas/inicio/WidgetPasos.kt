package com.gacelas.inicio

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.DirectionsWalk
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.actividad.domain.reglas.PasosDiarios
import com.gacelas.ui.components.AnilloC2
import com.gacelas.ui.components.CifraTablero
import com.gacelas.ui.components.GradienteC2
import com.gacelas.ui.components.WidgetC2
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

/**
 * Pasos del dia para el widget de Inicio. [hoy] es null cuando falta el permiso de actividad fisica
 * (el widget invita a activarlo). Si el telefono no tiene sensor de pasos, Inicio recibe null y no lo muestra.
 */
data class PasosInicio(
    val hoy: Int?,
    /** Pasos de lunes a domingo de esta semana. */
    val semana: List<Int> = emptyList(),
    /** 0 = lunes ... 6 = domingo. */
    val diaHoy: Int = 0,
    val meta: Int = PasosDiarios.META,
)

@Composable
fun WidgetPasos(pasos: PasosInicio, onActivar: () -> Unit, modifier: Modifier = Modifier) {
    val hoy = pasos.hoy
    WidgetC2(
        "Pasos de hoy", modifier.fillMaxWidth(), onClick = if (hoy == null) onActivar else null, tag = "widget-pasos",
        descripcion = if (hoy == null) "Activar el conteo de pasos" else null,
        accion = { Text("Meta ${PasosDiarios.texto(pasos.meta)}", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Violeta, maxLines = 1) },
    ) {
        if (hoy == null) SinPermiso(onActivar) else Conteo(hoy, pasos)
    }
}

@Composable
private fun Conteo(hoy: Int, pasos: PasosInicio) {
    val p = if (pasos.meta > 0) (hoy.toFloat() / pasos.meta).coerceIn(0f, 1f) else 0f
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        AnilloC2(p, tamano = 88.dp, grosor = 10.dp, color = GColors.C2Menta) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Icon(Icons.AutoMirrored.Filled.DirectionsWalk, null, tint = GColors.C2Menta, modifier = Modifier.size(22.dp))
                Text("${(p * 100).toInt()}%", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
            }
        }
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            CifraTablero(PasosDiarios.texto(hoy), "pasos", tamano = 40, tag = "pasos-hoy")
            val falta = pasos.meta - hoy
            Text(
                buildAnnotatedString {
                    if (falta <= 0) withStyle(SpanStyle(color = GColors.C2Menta, fontWeight = FontWeight.Bold)) { append("Meta del día cumplida") }
                    else { append("Te faltan "); withStyle(SpanStyle(color = GColors.TextPrimary, fontWeight = FontWeight.Bold)) { append(PasosDiarios.texto(falta)) }; append(" pasos.") }
                },
                style = GType.bodySm.copy(fontSize = 11.5.sp), color = GColors.TextPrimary.copy(alpha = 0.7f),
            )
            if (pasos.semana.size == 7) BarrasSemana(pasos.semana, pasos.diaHoy, pasos.meta)
        }
    }
}

/** Barras de lunes a domingo; la de hoy con el degradado de la marca. */
@Composable
private fun BarrasSemana(semana: List<Int>, diaHoy: Int, meta: Int) {
    val tope = maxOf(meta, semana.maxOrNull() ?: 0).coerceAtLeast(1)
    Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.Bottom) {
        listOf("L", "M", "X", "J", "V", "S", "D").forEachIndexed { i, d ->
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Box(Modifier.fillMaxWidth().height(30.dp), contentAlignment = Alignment.BottomCenter) {
                    val alto = (30f * semana[i] / tope).coerceAtLeast(3f)
                    val forma = RoundedCornerShape(4.dp)
                    Box(
                        Modifier.fillMaxWidth().height(alto.dp).clip(forma)
                            .then(
                                when {
                                    i == diaHoy -> Modifier.background(GradienteC2)
                                    semana[i] >= meta -> Modifier.background(GColors.C2Menta.copy(alpha = 0.7f))
                                    semana[i] > 0 -> Modifier.background(GColors.C2Violeta.copy(alpha = 0.45f))
                                    else -> Modifier.background(GColors.TextPrimary.copy(alpha = 0.08f))
                                },
                            )
                            .semantics { contentDescription = "$d ${PasosDiarios.texto(semana[i])} pasos" },
                    )
                }
                Text(d, style = GType.labelMd.copy(fontSize = 9.sp), color = GColors.TextPrimary.copy(alpha = if (i == diaHoy) 0.9f else 0.55f))
            }
        }
    }
}

@Composable
private fun SinPermiso(onActivar: () -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Box(Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(GColors.C2Menta.copy(alpha = 0.16f)), contentAlignment = Alignment.Center) {
            Icon(Icons.AutoMirrored.Filled.DirectionsWalk, null, tint = GColors.C2Menta, modifier = Modifier.size(24.dp))
        }
        Text(
            "Cuenta tus pasos del día con el sensor del teléfono.",
            style = GType.bodySm.copy(fontSize = 11.5.sp), color = GColors.TextPrimary.copy(alpha = 0.75f), modifier = Modifier.weight(1f),
        )
        Box(
            Modifier.heightIn(min = 40.dp).clip(RoundedCornerShape(12.dp)).background(GradienteC2)
                .clickable(role = Role.Button, onClickLabel = "Activar el conteo de pasos", onClick = onActivar)
                .testTag("pasos-activar").padding(horizontal = 14.dp),
            contentAlignment = Alignment.Center,
        ) { Text("ACTIVAR", style = GType.labelLg.copy(fontWeight = FontWeight.Black), color = Color.White) }
    }
}
