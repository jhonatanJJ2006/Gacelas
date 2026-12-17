package com.gacelas.correr

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.SentimentDissatisfied
import androidx.compose.material.icons.filled.SentimentNeutral
import androidx.compose.material.icons.filled.SentimentSatisfied
import androidx.compose.material.icons.filled.SentimentVeryDissatisfied
import androidx.compose.material.icons.filled.SentimentVerySatisfied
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
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.actividad.domain.reglas.ElevacionResumen
import com.gacelas.actividad.domain.reglas.KmResumen
import com.gacelas.actividad.domain.reglas.ResumenCarrera
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearRitmo
import kotlin.math.abs

/*
 * Piezas del resumen al terminar una carrera (paridad con apps/web/.../ResumenPiezas.tsx):
 * trazado coloreado por ritmo, logros del dia, parciales que se pueden tocar, perfil de altura,
 * detalle del km elegido y la sensacion al terminar.
 */

private val Menta = Color(0xFF68DBA9)
private val Violeta = Color(0xFFC084FC)
private val Rosa = Color(0xFFFB7185)

/** Color del km segun su ritmo: menta el mas rapido, violeta el mas lento. */
fun colorKm(lentitud: Double): Color {
    // Maqueta 2026: menta (rapido) -> violeta -> rosa (lento), igual que en la web.
    val f = lentitud.toFloat().coerceIn(0f, 1f)
    return if (f <= 0.5f) lerp(Menta, Violeta, f / 0.5f) else lerp(Violeta, Rosa, (f - 0.5f) / 0.5f)
}

/**
 * Trazado sobre el mapa esquematico (pruebas, sin clave o sin red): cada km en su color, la
 * marca de cada km cumplido y el km elegido resaltado.
 */
@Composable
fun TrazadoResumenC2(puntos: List<PuntoGps>, kms: List<KmResumen>, seleccionado: Int?, modifier: Modifier = Modifier, margenArribaDp: Float = 50f, margenAbajoDp: Float = 150f) {
    val medidor = rememberTextMeasurer()
    val tramos = remember(puntos, kms) {
        if (kms.isEmpty()) listOf(puntos to Violeta)
        else kms.map { k -> ResumenCarrera.puntosDelKm(puntos, kms, k.numero) to colorKm(k.lentitud) }
    }
    val marcas = remember(puntos) { ResumenCarrera.marcasKm(puntos) }
    val resaltado = remember(puntos, kms, seleccionado) { seleccionado?.let { ResumenCarrera.puntosDelKm(puntos, kms, it) }.orEmpty() }
    Canvas(modifier.testTag("trazado-resumen").semantics { contentDescription = "Recorrido coloreado por ritmo" }) {
        if (puntos.size < 2) return@Canvas
        val w = size.width; val h = size.height
        val sup = margenArribaDp * density
        val hu = (h - sup - margenAbajoDp * density).coerceAtLeast(h * 0.3f)
        val minLat = puntos.minOf { it.lat }; val maxLat = puntos.maxOf { it.lat }
        val minLng = puntos.minOf { it.lng }; val maxLng = puntos.maxOf { it.lng }
        val margen = 0.14f
        val escala = minOf(w * (1 - 2 * margen) / (maxLng - minLng).coerceAtLeast(1e-6).toFloat(), hu * (1 - 2 * margen) / (maxLat - minLat).coerceAtLeast(1e-6).toFloat())
        val ox = (w - (maxLng - minLng).toFloat() * escala) / 2; val oy = sup + (hu - (maxLat - minLat).toFloat() * escala) / 2
        fun p(lat: Double, lng: Double) = Offset(ox + ((lng - minLng).toFloat() * escala), oy + ((maxLat - lat).toFloat() * escala))
        fun camino(l: List<PuntoGps>) = Path().apply { l.forEachIndexed { i, c -> val o = p(c.lat, c.lng); if (i == 0) moveTo(o.x, o.y) else lineTo(o.x, o.y) } }
        val grosor = 5.dp.toPx()
        val atenuar = seleccionado != null
        tramos.filter { it.first.size >= 2 }.forEach { (l, color) ->
            drawPath(camino(l), color.copy(alpha = if (atenuar) 0.12f else 0.28f), style = Stroke(grosor * 3f, cap = StrokeCap.Round, join = StrokeJoin.Round))
            drawPath(camino(l), color.copy(alpha = if (atenuar) 0.45f else 1f), style = Stroke(grosor, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        if (resaltado.size >= 2) {
            drawPath(camino(resaltado), Color.White.copy(alpha = 0.35f), style = Stroke(grosor * 3.4f, cap = StrokeCap.Round, join = StrokeJoin.Round))
            drawPath(camino(resaltado), Color.White, style = Stroke(grosor * 1.2f, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        val inicio = p(puntos.first().lat, puntos.first().lng)
        drawCircle(Color(0xFF0C1322), 7.dp.toPx(), inicio); drawCircle(Menta, 5.dp.toPx(), inicio)
        marcas.forEach { m ->
            val o = p(m.lat, m.lng)
            val elegido = m.km == seleccionado
            drawCircle(if (elegido) Color.White else Color(0xFF0C1322), 10.dp.toPx(), o)
            drawCircle(if (elegido) Color(0xFF0C1322) else Color.White, 10.dp.toPx(), o, style = Stroke(1.5.dp.toPx()))
            val t = medidor.measure("${m.km}", TextStyle(fontSize = 10.sp, fontWeight = FontWeight.Bold, color = if (elegido) Color(0xFF0C1322) else Color.White))
            drawText(t, topLeft = Offset(o.x - t.size.width / 2f, o.y - t.size.height / 2f))
        }
    }
}

/** Leyenda del color del trazado: Rapido (menta) a Lento (rosa), como en la maqueta. */
@Composable
fun LeyendaRitmoC2(modifier: Modifier = Modifier) {
    Row(
        modifier.height(26.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.7f)).border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape)
            .padding(horizontal = 10.dp).testTag("leyenda-ritmo"),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Text("Rápido", style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold), color = Menta)
        Box(Modifier.width(44.dp).height(5.dp).clip(CircleShape).background(Brush.horizontalGradient(listOf(Menta, Violeta, Rosa))))
        Text("Lento", style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold), color = Rosa)
    }
}

/** Una tarjeta del carrusel "Lo que lograste hoy". */
@Composable
fun LogroHoyC2(titulo: String, tag: String, modifier: Modifier = Modifier, acento: Color = GColors.C2Violeta, contenido: @Composable () -> Unit) {
    Column(
        modifier.width(158.dp).fillMaxHeight().clip(RoundedCornerShape(20.dp)).background(com.gacelas.ui.components.Tablero.FondoWidget)
            .border(1.dp, acento.copy(alpha = 0.35f), RoundedCornerShape(20.dp)).padding(14.dp).testTag(tag),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        com.gacelas.ui.components.RotuloWidget(titulo, color = acento)
        contenido()
    }
}

/** Carrusel horizontal de logros. */
@Composable
fun LogrosHoyC2(modifier: Modifier = Modifier, contenido: @Composable RowScope.() -> Unit) {
    Column(modifier.testTag("resumen-logros"), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Lo que lograste hoy", style = GType.titleMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.padding(horizontal = 14.dp))
        Row(
            Modifier.fillMaxWidth().height(androidx.compose.foundation.layout.IntrinsicSize.Min).horizontalScroll(rememberScrollState()).padding(horizontal = 14.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp), content = contenido,
        )
    }
}

/** Parciales por km: cada fila se puede tocar para verla en el mapa y en la altura. */
@Composable
fun TablaParcialesC2(kms: List<KmResumen>, seleccionado: Int?, metricas: Boolean, onElegir: (Int?) -> Unit, modifier: Modifier = Modifier) {
    com.gacelas.ui.components.WidgetC2("Parciales por km", modifier.fillMaxWidth(), tag = "resumen-parciales", accion = {
        kms.firstOrNull { it.mejor }?.let { Text("Mejor km ${it.numero}", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Menta) }
    }) {
        Text("Toca un km para verlo en el mapa", style = GType.bodySm.copy(fontSize = 11.sp), color = GColors.TextPrimary.copy(alpha = 0.55f))
        val lento = kms.maxOf { it.ritmoSegKm }
        kms.forEach { k ->
            val elegido = k.numero == seleccionado
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp))
                    .background(if (elegido) GColors.TextPrimary.copy(alpha = 0.1f) else Color.Transparent)
                    .selectable(elegido, role = Role.Button) { onElegir(if (elegido) null else k.numero) }
                    .padding(horizontal = 8.dp, vertical = 7.dp).testTag("parcial-km-${k.numero}"),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(if (k.distanciaKm < 0.95) "%.2f".format(k.distanciaKm).replace('.', ',') else "${k.numero}", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.width(34.dp), maxLines = 1)
                Box(Modifier.weight(1f).height(10.dp).clip(CircleShape).background(GColors.TextPrimary.copy(alpha = 0.06f))) {
                    Box(Modifier.fillMaxWidth((0.35 + 0.65 * (k.ritmoSegKm / lento)).toFloat().coerceIn(0.1f, 1f)).fillMaxHeight().clip(CircleShape).background(colorKm(k.lentitud)))
                }
                if (k.mejor) Text("Mejor", style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Black), color = Color(0xFF0C1322),
                    modifier = Modifier.clip(CircleShape).background(GColors.C2Menta).padding(horizontal = 6.dp, vertical = 2.dp))
                Text(formatearRitmo(Unidades.ritmo(k.ritmoSegKm.toInt(), metricas)), style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1)
                Text(desnivelTexto(k), style = GType.labelMd.copy(fontSize = 10.5.sp), color = GColors.TextPrimary.copy(alpha = 0.55f), modifier = Modifier.width(42.dp), maxLines = 1)
            }
        }
    }
}

private fun desnivelTexto(k: KmResumen) = when {
    k.subidaM >= k.bajadaM && k.subidaM > 0 -> "+${k.subidaM} m"
    k.bajadaM > 0 -> "-${k.bajadaM} m"
    else -> "0 m"
}

/** Altura: subida, bajada, maxima y el perfil con la subida mas dura marcada. */
@Composable
fun PerfilAlturaC2(puntos: List<PuntoGps>, kms: List<KmResumen>, elev: ElevacionResumen, seleccionado: Int?, onElegir: (Int?) -> Unit, modifier: Modifier = Modifier) {
    val dura = remember(kms) { ResumenCarrera.subidaMasDura(kms) }
    val serie = remember(puntos) { com.gacelas.actividad.domain.reglas.AnalisisCarrera.serieElevacion(puntos, 120) }
    com.gacelas.ui.components.WidgetC2("Altura", modifier.fillMaxWidth(), tag = "resumen-elevacion") {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            CeldaAltura("Subida", "+${elev.subidaM}", Modifier.weight(1f), GColors.C2Menta)
            CeldaAltura("Bajada", "-${elev.bajadaM}", Modifier.weight(1f), GColors.C2Cielo)
            CeldaAltura("Altura máx.", "${elev.maxM}", Modifier.weight(1f), GColors.TextPrimary)
        }
        if (serie.size >= 2) {
            val total = serie.last().distanciaKm.coerceAtLeast(0.001)
            val desde = kms.takeWhile { it.numero != seleccionado }.sumOf { it.distanciaKm }
            val hasta = kms.firstOrNull { it.numero == seleccionado }?.let { desde + it.distanciaKm }
            Box(Modifier.fillMaxWidth().height(110.dp)) {
                Canvas(Modifier.fillMaxSize().testTag("perfil-altura").semantics { contentDescription = "Perfil de altura" }) {
                    val w = size.width; val h = size.height
                    val minA = serie.minOf { it.altitudM }; val maxA = serie.maxOf { it.altitudM }
                    val rango = (maxA - minA).coerceAtLeast(10.0)
                    fun x(d: Double) = (d / total).toFloat() * w
                    fun y(a: Double) = h - 8.dp.toPx() - ((a - minA) / rango).toFloat() * (h - 26.dp.toPx())
                    if (hasta != null) drawRect(Color.White.copy(alpha = 0.08f), Offset(x(desde), 0f), androidx.compose.ui.geometry.Size(x(hasta) - x(desde), h))
                    val linea = Path().apply { serie.forEachIndexed { i, s -> if (i == 0) moveTo(x(s.distanciaKm), y(s.altitudM)) else lineTo(x(s.distanciaKm), y(s.altitudM)) } }
                    val relleno = Path().apply {
                        moveTo(x(serie.first().distanciaKm), h)
                        serie.forEach { s -> lineTo(x(s.distanciaKm), y(s.altitudM)) }
                        lineTo(x(serie.last().distanciaKm), h)
                        close()
                    }
                    drawPath(relleno, Brush.verticalGradient(listOf(Violeta.copy(alpha = 0.45f), Color.Transparent)))
                    drawPath(linea, Violeta, style = Stroke(2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
                    var acum = 0.0
                    kms.dropLast(1).forEach { k -> acum += k.distanciaKm; drawLine(Color.White.copy(alpha = 0.15f), Offset(x(acum), 0f), Offset(x(acum), h), 1.dp.toPx()) }
                }
                // Toques sobre el perfil: cada km es una franja invisible.
                Row(Modifier.fillMaxSize()) {
                    kms.forEach { k ->
                        Box(Modifier.weight(k.distanciaKm.toFloat().coerceAtLeast(0.01f)).fillMaxHeight().clickable(onClickLabel = "Ver km ${k.numero}") { onElegir(if (k.numero == seleccionado) null else k.numero) })
                    }
                }
                if (dura != null) Text(
                    "La subida más dura: km ${dura.numero}, +${dura.subidaM} m",
                    style = GType.labelMd.copy(fontSize = 10.5.sp, fontWeight = FontWeight.Bold), color = Color(0xFF0C1322),
                    modifier = Modifier.align(Alignment.TopStart).clip(CircleShape).background(com.gacelas.ui.components.Tablero.Ambar)
                        .clickable { onElegir(dura.numero) }.padding(horizontal = 8.dp, vertical = 3.dp).testTag("subida-mas-dura"),
                )
            }
        }
    }
}

@Composable
private fun CeldaAltura(etiqueta: String, valor: String, modifier: Modifier, color: Color) {
    Column(modifier.clip(RoundedCornerShape(14.dp)).background(GColors.TextPrimary.copy(alpha = 0.06f)).padding(horizontal = 10.dp, vertical = 8.dp)) {
        Text(etiqueta, style = GType.labelMd.copy(fontSize = 10.5.sp), color = GColors.TextPrimary.copy(alpha = 0.6f), maxLines = 1)
        com.gacelas.ui.components.CifraTablero(valor, "m", tamano = 20, color = color)
    }
}

/** Lo que paso en el km elegido, en una frase. */
@Composable
fun DetalleKmC2(k: KmResumen, mediaSegKm: Int?, metricas: Boolean, modifier: Modifier = Modifier) {
    val ritmo = formatearRitmo(Unidades.ritmo(k.ritmoSegKm.toInt(), metricas))
    val subida = if (k.subidaM > 0) " Subiste ${k.subidaM} m." else if (k.bajadaM > 0) " Bajaste ${k.bajadaM} m." else ""
    val contra = mediaSegKm?.let { m ->
        val d = ResumenCarrera.contraMedia(k.ritmoSegKm, m.toDouble())
        when {
            d < 0 -> " ${abs(d)} s más rápido que tu media."
            d > 0 -> " $d s más lento que tu media."
            else -> " Igual que tu media."
        }
    }.orEmpty()
    Row(
        modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(colorKm(k.lentitud).copy(alpha = 0.16f))
            .border(1.dp, colorKm(k.lentitud).copy(alpha = 0.5f), RoundedCornerShape(16.dp)).padding(12.dp).testTag("detalle-km"),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text("Km ${k.numero}: ritmo $ritmo ${Unidades.etiquetaRitmo(metricas)}.$subida$contra", style = GType.bodyMd, color = GColors.TextPrimary)
    }
}

private val iconosSensacion: Map<Int, ImageVector> = mapOf(
    1 to Icons.Filled.SentimentVeryDissatisfied,
    2 to Icons.Filled.SentimentDissatisfied,
    3 to Icons.Filled.SentimentNeutral,
    4 to Icons.Filled.SentimentSatisfied,
    5 to Icons.Filled.SentimentVerySatisfied,
)

/** ¿Cómo te sentiste? Cinco caras; tocar la elegida la quita. */
@Composable
fun ElegirSensacionC2(valor: Int?, onCambiar: (Int?) -> Unit, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth().testTag("resumen-sensacion"), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text("¿Cómo te sentiste?", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
        Row(Modifier.fillMaxWidth().selectableGroup(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            ResumenCarrera.SENSACIONES.forEach { s ->
                val activa = s.valor == valor
                Column(
                    Modifier.weight(1f).clip(RoundedCornerShape(14.dp))
                        .background(if (activa) GColors.C2Violeta.copy(alpha = 0.22f) else GColors.TextPrimary.copy(alpha = 0.05f))
                        .border(1.dp, if (activa) GColors.C2Violeta else Color.Transparent, RoundedCornerShape(14.dp))
                        .selectable(activa, role = Role.RadioButton) { onCambiar(if (activa) null else s.valor) }
                        .padding(vertical = 8.dp).testTag("sensacion-${s.valor}"),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Icon(iconosSensacion.getValue(s.valor), null, tint = if (activa) GColors.C2Violeta else GColors.TextPrimary.copy(alpha = 0.7f), modifier = Modifier.size(26.dp))
                    Text(s.texto, style = GType.labelMd.copy(fontSize = 10.sp), color = GColors.TextPrimary.copy(alpha = if (activa) 1f else 0.6f), maxLines = 1)
                }
            }
        }
    }
}
