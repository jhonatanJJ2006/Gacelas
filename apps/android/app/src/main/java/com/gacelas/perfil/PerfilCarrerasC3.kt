package com.gacelas.perfil

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.gacelas.actividad.domain.modelo.Carrera
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.actividad.domain.reglas.EstadisticasPerfil
import com.gacelas.rutas.PortadaRutaC2
import com.gacelas.rutas.TrazoVidrioC2
import com.gacelas.rutas.domain.modelo.Ruta
import com.gacelas.shared.Fechas
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearMs
import com.gacelas.tracking.formatearRitmo
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min

private const val POR_PAGINA = 10

private val CARGADOR_FOTO: @Composable (String, Modifier) -> Unit = { url, mod -> com.gacelas.ui.components.FotoRemotaC2(url, mod, "Foto de la ruta") }

/** Mes de una carrera para agrupar (anio * 12 + mes). */
private fun claveMes(ms: Long): Int = Fechas.fecha(ms).let { it.year * 12 + it.monthNumber - 1 }

/** "Hoy · 07:12", "Ayer · 18:40" o "lun 2 dic · 07:12". */
internal fun cuandoCorriste(ms: Long, ahora: Long = System.currentTimeMillis()): String {
    val hora = SimpleDateFormat("HH:mm", Locale("es", "EC")).format(Date(ms))
    val hoy = Fechas.inicioDia(ahora)
    return when {
        ms >= hoy -> "Hoy · $hora"
        ms >= Fechas.sumarDias(hoy, -1) -> "Ayer · $hora"
        else -> "${SimpleDateFormat("EEE d MMM", Locale("es", "EC")).format(Date(ms)).replace(".", "")} · $hora"
    }
}

/**
 * Pestaña Carreras: tus carreras por mes, cada una con su mapa coloreado por ritmo (o la foto de la
 * ruta que seguiste), y de 10 en 10.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun CarrerasPestanaC3(
    carreras: List<Carrera>,
    pendientes: Set<String>,
    m: Boolean,
    corridas: Map<String, String>,
    rutas: List<Ruta>,
    onCarrera: (String) -> Unit,
    onComparar: () -> Unit,
) {
    var paginas by rememberSaveable { mutableIntStateOf(1) }
    val ordenadas = remember(carreras) { carreras.sortedByDescending { it.inicioMs } }
    val visibles = ordenadas.take(paginas * POR_PAGINA)
    val grupos = remember(visibles) { visibles.groupBy { claveMes(it.inicioMs) }.toList() }
    val rutasPorId = remember(rutas) { rutas.associateBy { it.id } }
    val conRecord = remember(carreras) { carrerasConRecord(carreras) }
    val anioActual = remember { Fechas.fecha(System.currentTimeMillis()).year }
    Column(Modifier.fillMaxWidth().testTag("tabla-actividades"), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        if (carreras.isEmpty()) {
            Text("Todavía no guardas carreras. Toca el botón Correr para grabar la primera.", style = GType.bodyMd, color = GColors.C2Muted)
        }
        grupos.forEachIndexed { g, (clave, lista) ->
            val anio = clave / 12
            val mes = EstadisticasPerfil.MESES[clave % 12] + if (anio != anioActual) " $anio" else ""
            // Totales del mes completo, no solo de lo que ya se ve en pantalla.
            val delMes = ordenadas.filter { claveMes(it.inicioMs) == clave }
            Row(Modifier.fillMaxWidth().padding(top = if (g == 0) 0.dp else 6.dp), verticalAlignment = Alignment.Bottom) {
                Column(Modifier.weight(1f)) {
                    Text(mes, style = GType.headlineSm.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                    Text(
                        "${delMes.size} ${if (delMes.size == 1) "carrera" else "carreras"} · ${Unidades.texto(delMes.sumOf { it.distanciaKm }, m, 1)} ${Unidades.etiquetaDistancia(m)}",
                        style = GType.bodySm, color = GColors.C2Muted,
                    )
                }
                if (g == 0 && carreras.size >= 2) Text(
                    "Comparar", style = GType.labelLg, color = GColors.C2Violeta,
                    modifier = Modifier.clip(RoundedCornerShape(50)).clickable(onClick = onComparar).padding(horizontal = 10.dp, vertical = 6.dp).testTag("ir-comparar"),
                )
            }
            lista.forEach { c ->
                val ruta = corridas[c.id]?.let { rutasPorId[it] }
                TarjetaCarreraC3(c, ruta, conRecord[c.id], c.id in pendientes, m) { onCarrera(c.id) }
            }
        }
        if (visibles.size < ordenadas.size) {
            com.gacelas.ui.components.BotonSecundario(
                "Ver más carreras (${ordenadas.size - visibles.size})", { paginas++ }, Modifier.fillMaxWidth().testTag("ver-mas-carreras"),
            )
        }
    }
}

/** Tarjeta grande de una carrera: mapa por ritmo o foto de la ruta, chips y cuatro cifras. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun TarjetaCarreraC3(c: Carrera, ruta: Ruta?, record: String?, sinSubir: Boolean, m: Boolean, onClick: () -> Unit) {
    val forma = RoundedCornerShape(22.dp)
    val conFoto = ruta?.takeIf { it.fotos.isNotEmpty() }
    Column(
        Modifier.fillMaxWidth().clip(forma).background(GColors.C2Card).border(1.dp, GColors.C2Linea, forma)
            .clickable(onClickLabel = "Abrir ${c.titulo}", onClick = onClick).testTag("carrera-${c.id}"),
    ) {
        Box(Modifier.fillMaxWidth().height(172.dp)) {
            if (conFoto != null) {
                PortadaRutaC2(conFoto, CARGADOR_FOTO, Modifier.fillMaxSize()) {
                    TrazoVidrioC2(conFoto, CARGADOR_FOTO, Modifier.align(Alignment.BottomEnd).padding(10.dp).size(76.dp))
                }
            } else {
                MapaRitmoC3(c.puntos, Modifier.fillMaxSize())
            }
            FlowRow(Modifier.align(Alignment.TopStart).padding(10.dp), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                if (ruta != null) ChipTarjeta("Ruta que seguiste · ${ruta.nombre}", GColors.C2Violeta)
                if (record != null) ChipTarjeta("Récord en $record", Color(0xFFFBBF24))
                if (sinSubir) ChipTarjeta("Sin subir", GColors.Alerta, Modifier.testTag("sin-subir-${c.id}"))
                if (!c.publica) ChipTarjeta("Privada", Color.White)
            }
        }
        Column(Modifier.padding(horizontal = 14.dp, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Column {
                Text(c.titulo, style = GType.titleMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1)
                Text(cuandoCorriste(c.inicioMs), style = GType.bodySm, color = GColors.C2Muted)
            }
            Row(Modifier.fillMaxWidth()) {
                CifraTarjeta(Unidades.texto(c.distanciaKm, m, 2), Unidades.etiquetaDistancia(m), "Distancia", GColors.C2Violeta, Modifier.weight(1f))
                CifraTarjeta(formatearRitmo(Unidades.ritmo(c.ritmoSegKm, m)), Unidades.etiquetaRitmo(m), "Ritmo", GColors.C2Menta, Modifier.weight(1f))
                CifraTarjeta(formatearMs(c.segundos), "", "Tiempo", GColors.TextPrimary, Modifier.weight(1f))
                CifraTarjeta("+${c.desnivelM}", "m", "Subida", GColors.C2Cielo, Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun ChipTarjeta(texto: String, color: Color, modifier: Modifier = Modifier) {
    Text(
        texto, style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = color, maxLines = 1,
        modifier = modifier.clip(RoundedCornerShape(50)).background(Color.Black.copy(alpha = 0.55f))
            .border(1.dp, Color.White.copy(alpha = 0.14f), RoundedCornerShape(50)).padding(horizontal = 10.dp, vertical = 4.dp),
    )
}

@Composable
private fun CifraTarjeta(valor: String, unidad: String, etiqueta: String, color: Color, modifier: Modifier) {
    Column(modifier.semantics(mergeDescendants = true) {}) {
        Row(verticalAlignment = Alignment.Bottom) {
            Text(valor, style = GType.headlineSm.copy(fontWeight = FontWeight.Bold), color = color, maxLines = 1)
            if (unidad.isNotEmpty()) Text(unidad, style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.padding(start = 2.dp, bottom = 3.dp))
        }
        Text(etiqueta, style = GType.labelMd, color = GColors.C2Muted)
    }
}

/** Mapa de la carrera con cada tramo coloreado por su ritmo: menta rapido, rosa lento. */
@Composable
internal fun MapaRitmoC3(puntos: List<PuntoGps>, modifier: Modifier = Modifier) {
    val tramos = remember(puntos) { tramosRitmo(puntos) }
    Canvas(
        modifier.background(Brush.verticalGradient(listOf(Color(0xFF161026), Color(0xFF0B0813))))
            .semantics { contentDescription = "Mapa de la carrera coloreado por ritmo" }.testTag("mapa-ritmo"),
    ) {
        val paso = 22.dp.toPx()
        var x = 0f
        while (x < size.width) { drawLine(Color.White.copy(alpha = 0.05f), Offset(x, 0f), Offset(x, size.height), 1f); x += paso }
        var y = 0f
        while (y < size.height) { drawLine(Color.White.copy(alpha = 0.05f), Offset(0f, y), Offset(size.width, y), 1f); y += paso }
        if (puntos.size < 2) return@Canvas
        val minLat = puntos.minOf { it.lat }
        val maxLat = puntos.maxOf { it.lat }
        val minLng = puntos.minOf { it.lng }
        val maxLng = puntos.maxOf { it.lng }
        val k = cos(Math.toRadians((minLat + maxLat) / 2))
        val margen = 22.dp.toPx()
        val w = max((maxLng - minLng) * k, 1e-6)
        val h = max(maxLat - minLat, 1e-6)
        val escala = min((size.width - 2 * margen) / w, (size.height - 2 * margen) / h)
        val dx = ((size.width - w * escala) / 2).toFloat()
        val dy = ((size.height - h * escala) / 2).toFloat()
        fun o(p: PuntoGps) = Offset(dx + ((p.lng - minLng) * k * escala).toFloat(), dy + ((maxLat - p.lat) * escala).toFloat())
        val grosor = 4.dp.toPx()
        tramos.forEach { t ->
            val path = Path()
            t.puntos.forEachIndexed { j, p -> val q = o(p); if (j == 0) path.moveTo(q.x, q.y) else path.lineTo(q.x, q.y) }
            drawPath(path, colorRitmo(t.lentitud), style = Stroke(grosor, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        drawCircle(Color.White, 6.dp.toPx(), o(puntos.first()))
        drawCircle(Color(0xFF34D399), 4.dp.toPx(), o(puntos.first()))
        drawCircle(Color.White, 6.dp.toPx(), o(puntos.last()))
        drawCircle(Color(0xFFF472B6), 4.dp.toPx(), o(puntos.last()))
    }
}

/** Fila compacta de una carrera (Resumen): mini mapa por ritmo, titulo, cuando y tres cifras. */
@Composable
internal fun FilaCarreraC3(c: Carrera, sinSubir: Boolean, m: Boolean, onClick: () -> Unit) {
    val forma = RoundedCornerShape(16.dp)
    Row(
        Modifier.fillMaxWidth().clip(forma).background(GColors.C2Card).border(1.dp, GColors.C2Linea, forma)
            .clickable(onClickLabel = "Abrir ${c.titulo}", onClick = onClick).padding(10.dp).testTag("carrera-${c.id}"),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        MapaRitmoC3(c.puntos, Modifier.size(60.dp).clip(RoundedCornerShape(12.dp)))
        Column(Modifier.weight(1f)) {
            Text(c.titulo, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 1)
            Text(cuandoCorriste(c.inicioMs), style = GType.bodySm, color = GColors.C2Muted)
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.padding(top = 2.dp)) {
                Text("${Unidades.texto(c.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)}", style = GType.labelLg, color = GColors.C2Violeta)
                Text("${formatearRitmo(Unidades.ritmo(c.ritmoSegKm, m))} ${Unidades.etiquetaRitmo(m)}", style = GType.labelLg, color = GColors.C2Menta)
                Text(formatearMs(c.segundos), style = GType.labelLg, color = GColors.TextPrimary)
            }
        }
        Column(horizontalAlignment = Alignment.End) {
            if (sinSubir) Text("Sin subir", style = GType.bodySm, color = GColors.AvisoTexto, modifier = Modifier.testTag("sin-subir-${c.id}"))
            if (!c.publica) Text("Privada", style = GType.bodySm, color = GColors.C2Muted)
        }
    }
}
