package com.gacelas.inicio

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.DirectionsWalk
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Map
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.actividad.domain.reglas.PasosDiarios
import com.gacelas.ui.components.BarraProgresoTablero
import com.gacelas.ui.components.CifraTablero
import com.gacelas.ui.components.GradienteC2
import com.gacelas.ui.movimiento.pulsacionC2
import com.gacelas.ui.theme.GType

/**
 * Pasos del dia para Inicio. [hoy] es null cuando falta el permiso de actividad fisica (la tarjeta invita a
 * activarlo). Si el telefono no tiene sensor de pasos, Inicio recibe null y solo muestra la semana.
 */
data class PasosInicio(
    val hoy: Int?,
    /** Pasos de lunes a domingo de esta semana. */
    val semana: List<Int> = emptyList(),
    /** 0 = lunes ... 6 = domingo. */
    val diaHoy: Int = 0,
    val meta: Int = PasosDiarios.META,
)

private val FondoSemana = Brush.linearGradient(listOf(Color(0xFF14091F), Color(0xFF2A0F45), Color(0xFF7B1FA2)), start = Offset(0f, 0f), end = Offset(520f, 640f))
private val FondoPasos = Brush.linearGradient(listOf(Color(0xFF14091F), Color(0xFF1C1A3A), Color(0xFF0E6B55)), start = Offset(0f, 0f), end = Offset(520f, 640f))
private val Menta = Color(0xFF68DBA9)
private val Lila = Color(0xFFC084FC)
private val Dias = listOf("L", "M", "X", "J", "V", "S", "D")

/**
 * Fila de resumen de Inicio: la semana (km y meta) y los pasos de hoy, lado a lado y del mismo alto.
 * Cada tarjeta abre su pantalla con el detalle completo.
 */
@Composable
fun FilaResumenInicio(
    km: String,
    unidad: String,
    metaKm: Int?,
    kmSemana: Double,
    carreras: Int,
    diasCorridos: Set<Int>,
    hoy: Int,
    onSemana: () -> Unit,
    pasos: PasosInicio?,
    onPasos: () -> Unit,
    onActivarPasos: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(modifier.fillMaxWidth().height(IntrinsicSize.Min).testTag("inicio-resumen"), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        TarjetaResumen(
            "Esta semana", Icons.Filled.Map, Lila, FondoSemana, onSemana, "widget-semana", "Ver tu semana",
            Modifier.weight(1f).fillMaxHeight(),
        ) {
            CifraTablero(km, unidad, tamano = 30, color = Color.White, tag = "semana-km")
            if (metaKm != null && metaKm > 0) {
                val p = (kmSemana / metaKm).toFloat().coerceIn(0f, 1f)
                BarraProgresoTablero(p, color = Lila, fondo = Color.White.copy(alpha = 0.14f))
                Leyenda("${(p * 100).toInt()}% de $metaKm $unidad")
            } else Leyenda("$carreras ${if (carreras == 1) "carrera" else "carreras"}")
            Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                Dias.forEachIndexed { i, d ->
                    val corrido = i in diasCorridos
                    Box(
                        Modifier.weight(1f).height(6.dp).clip(CircleShape)
                            .background(if (corrido) GradienteC2 else Brush.linearGradient(listOf(Color.White.copy(alpha = if (i == hoy) 0.32f else 0.12f), Color.White.copy(alpha = if (i == hoy) 0.32f else 0.12f))))
                            .semantics { contentDescription = "$d ${if (corrido) "corrido" else "sin carrera"}" },
                    )
                }
            }
        }
        if (pasos != null) TarjetaResumen(
            "Pasos de hoy", Icons.AutoMirrored.Filled.DirectionsWalk, Menta, FondoPasos,
            if (pasos.hoy == null) onActivarPasos else onPasos, "widget-pasos",
            if (pasos.hoy == null) "Activar el conteo de pasos" else "Ver tus pasos",
            Modifier.weight(1f).fillMaxHeight(),
        ) {
            val hoyPasos = pasos.hoy
            if (hoyPasos == null) {
                Text("Cuenta tus pasos con el sensor del teléfono.", style = GType.bodySm.copy(fontSize = 11.5.sp), color = Color.White.copy(alpha = 0.78f))
                Box(
                    Modifier.heightIn(min = 34.dp).clip(RoundedCornerShape(12.dp)).background(Menta)
                        .clickable(role = Role.Button, onClickLabel = "Activar el conteo de pasos", onClick = onActivarPasos)
                        .testTag("pasos-activar").padding(horizontal = 14.dp),
                    contentAlignment = Alignment.Center,
                ) { Text("ACTIVAR", style = GType.labelLg.copy(fontWeight = FontWeight.Black), color = Color(0xFF06231A)) }
            } else {
                CifraTablero(PasosDiarios.texto(hoyPasos), "pasos", tamano = 30, color = Color.White, tag = "pasos-hoy")
                val p = if (pasos.meta > 0) (hoyPasos.toFloat() / pasos.meta).coerceIn(0f, 1f) else 0f
                BarraProgresoTablero(p, color = Menta, fondo = Color.White.copy(alpha = 0.14f))
                Leyenda(if (hoyPasos >= pasos.meta) "Meta cumplida" else "${(p * 100).toInt()}% de ${PasosDiarios.texto(pasos.meta)}")
                if (pasos.semana.size == 7) MiniBarras(pasos.semana, pasos.diaHoy, pasos.meta)
            }
        }
    }
}

/** Tarjeta compacta de la fila de resumen: icono, rotulo, flecha de "abrir" y contenido. */
@Composable
private fun TarjetaResumen(
    titulo: String,
    icono: ImageVector,
    acento: Color,
    fondo: Brush,
    onClick: () -> Unit,
    tag: String,
    descripcion: String,
    modifier: Modifier,
    content: @Composable ColumnScope.() -> Unit,
) {
    val forma = RoundedCornerShape(22.dp)
    val interaccion = remember { MutableInteractionSource() }
    Column(
        modifier.pulsacionC2(interaccion).clip(forma).background(fondo).border(1.dp, acento.copy(alpha = 0.35f), forma)
            .clickable(interaccion, androidx.compose.foundation.LocalIndication.current, role = Role.Button, onClickLabel = descripcion, onClick = onClick)
            .testTag(tag).padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Box(Modifier.size(26.dp).clip(CircleShape).background(acento.copy(alpha = 0.2f)), contentAlignment = Alignment.Center) {
                Icon(icono, null, tint = acento, modifier = Modifier.size(16.dp))
            }
            Text(titulo, style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = Color.White.copy(alpha = 0.85f), maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
            Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, null, tint = Color.White.copy(alpha = 0.6f), modifier = Modifier.size(18.dp))
        }
        content()
    }
}

@Composable
private fun Leyenda(texto: String) {
    Text(texto, style = GType.labelMd.copy(fontSize = 11.sp), color = Color.White.copy(alpha = 0.72f), maxLines = 1, overflow = TextOverflow.Ellipsis)
}

/** Siete barras finas de lunes a domingo; la de hoy resaltada. */
@Composable
private fun MiniBarras(semana: List<Int>, diaHoy: Int, meta: Int) {
    val tope = maxOf(meta, semana.maxOrNull() ?: 0).coerceAtLeast(1)
    Row(Modifier.height(18.dp), horizontalArrangement = Arrangement.spacedBy(3.dp), verticalAlignment = Alignment.Bottom) {
        semana.forEachIndexed { i, v ->
            Box(
                Modifier.weight(1f).height((18f * v / tope).coerceAtLeast(3f).dp).clip(RoundedCornerShape(3.dp))
                    .background(
                        when {
                            i == diaHoy -> Menta
                            v >= meta -> Menta.copy(alpha = 0.6f)
                            v > 0 -> Color.White.copy(alpha = 0.35f)
                            else -> Color.White.copy(alpha = 0.12f)
                        },
                    )
                    .semantics { contentDescription = "${Dias[i]} ${PasosDiarios.texto(v)} pasos" },
            )
        }
    }
}
