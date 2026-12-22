package com.gacelas.ajustes

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Download
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.ui.components.DialogoC2
import com.gacelas.ui.components.EncabezadoAtras
import com.gacelas.ui.components.EstadoDescarga
import com.gacelas.ui.components.MapaOffline
import com.gacelas.ui.components.Mapas
import com.gacelas.ui.components.RegionMapa
import com.gacelas.ui.contenedor
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlin.math.cos
import kotlin.math.roundToInt

/** Reglas puras de la pantalla de Mapas offline (probadas en JVM). */
object ZonaOffline {
    /** Ancho y alto de la zona en km, redondeados. */
    fun medidasKm(r: RegionMapa): Pair<Int, Int> {
        val latMedia = Math.toRadians((r.norte + r.sur) / 2)
        val ancho = (r.este - r.oeste) * 111.32 * cos(latMedia)
        val alto = (r.norte - r.sur) * 110.57
        return ancho.roundToInt() to alto.roundToInt()
    }

    /** Una ruta sirve sin señal si todo su trazo cae dentro de la zona descargada. */
    fun dentro(trazo: List<Pair<Double, Double>>, r: RegionMapa) = trazo.isNotEmpty() && trazo.all { (lat, lng) -> r.contiene(lat, lng) }

    /** "Descargado el 22 dic · 28,7 MB", o solo el peso si no se sabe la fecha. */
    fun detalleLista(megas: Double, fechaMs: Long?): String {
        val mb = "%.1f MB".format(java.util.Locale("es", "EC"), megas)
        val fecha = fechaMs?.let { com.gacelas.shared.Fechas.fecha(it) }
        val meses = listOf("ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic")
        return if (fecha == null) mb else "Descargado el ${fecha.dayOfMonth} ${meses[fecha.monthNumber - 1]} · $mb"
    }
}

/** Ruta que se muestra en la lista de la zona: nombre, km y trazo. */
data class RutaZona(val id: String, val nombre: String, val km: Double, val trazo: List<Pair<Double, Double>>)

private val Morado = Color(0xFFA855F7)
private val Fucsia = Color(0xFFD946EF)
private val Menta = Color(0xFF68DBA9)
private val Ambar = Color(0xFFFBBF24)
private val Peligro = Color(0xFFFB7185)
private val Borde = Color(0x1FFFFFFF)

/** Mapa esquemático de la zona: cuadrícula, recuadro (punteado o lleno si ya está) y las rutas. */
@Composable
private fun DibujoZona(r: RegionMapa, rutas: List<RutaZona>, lista: Boolean, modifier: Modifier = Modifier) {
    val color = if (lista) Menta else Morado
    Canvas(modifier.semantics { contentDescription = "Zona descargable de ${r.nombre}" }) {
        val margenX = size.width * 0.12f
        val margenY = size.height * 0.1f
        val caja = Size(size.width - 2 * margenX, size.height - 2 * margenY)
        fun punto(lat: Double, lng: Double) = Offset(
            margenX + ((lng - r.oeste) / (r.este - r.oeste)).toFloat() * caja.width,
            margenY + ((r.norte - lat) / (r.norte - r.sur)).toFloat() * caja.height,
        )
        val calle = Color(0x14FFFFFF)
        for (i in 0..10) {
            val x = size.width * i / 10f
            drawLine(calle, Offset(x, 0f), Offset(x - 18f, size.height), 1.5f)
            val y = size.height * i / 10f
            drawLine(calle, Offset(0f, y), Offset(size.width, y + 8f), 1.5f)
        }
        drawRect(Color(0x99060810), size = size)
        drawRect(color.copy(alpha = if (lista) 0.12f else 0.05f), Offset(margenX, margenY), caja)
        drawRect(
            color, Offset(margenX, margenY), caja,
            style = Stroke(2.5.dp.toPx(), pathEffect = if (lista) null else PathEffect.dashPathEffect(floatArrayOf(18f, 12f))),
        )
        listOf(Offset(margenX, margenY), Offset(margenX + caja.width, margenY), Offset(margenX, margenY + caja.height), Offset(margenX + caja.width, margenY + caja.height))
            .forEach { drawCircle(Color.White, 5.dp.toPx(), it); drawCircle(color, 5.dp.toPx(), it, style = Stroke(2.dp.toPx())) }
        rutas.forEach { ruta ->
            val pts = ruta.trazo.filter { (la, ln) -> r.contiene(la, ln) }
            if (pts.size < 2) return@forEach
            val path = Path().apply { pts.forEachIndexed { i, (la, ln) -> val p = punto(la, ln); if (i == 0) moveTo(p.x, p.y) else lineTo(p.x, p.y) } }
            drawPath(path, color, style = Stroke(3.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
    }
}

@Composable
private fun BotonGrande(texto: String, tag: String, estilo: Int = 0, onClick: () -> Unit) {
    // estilo 0: degradado; 1: neutro; 2: peligro
    val forma = RoundedCornerShape(20.dp)
    val base = Modifier.fillMaxWidth().height(58.dp).clip(forma)
    val fondo = when (estilo) {
        0 -> base.background(Brush.horizontalGradient(listOf(Morado, Fucsia)))
        1 -> base.background(GColors.C2S2)
        else -> base.background(Peligro.copy(alpha = 0.08f)).border(1.dp, Peligro.copy(alpha = 0.4f), forma)
    }
    Row(
        fondo.clickable(role = Role.Button, onClick = onClick).testTag(tag),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        if (estilo == 0) { Icon(Icons.Filled.Download, null, tint = Color.White); Spacer(Modifier.width(8.dp)) }
        Text(texto, style = GType.titleMd.copy(fontStyle = FontStyle.Normal), color = if (estilo == 2) Peligro else Color.White)
    }
}

@Composable
private fun Titular(texto: String) = Text(
    texto.uppercase(), style = GType.headlineXl.copy(fontWeight = FontWeight.Black), color = Color.White,
)

@Composable
private fun Anillo(porcentaje: Int, megas: Double) {
    Box(Modifier.size(170.dp).testTag("anillo-descarga"), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val grosor = 12.dp.toPx()
            val caja = Size(size.width - grosor, size.height - grosor)
            val inicio = Offset(grosor / 2, grosor / 2)
            drawArc(Color(0xFF282E40), 0f, 360f, false, inicio, caja, style = Stroke(grosor))
            drawArc(Brush.sweepGradient(listOf(Morado, Fucsia, Morado)), -90f, 360f * porcentaje / 100f, false, inicio, caja, style = Stroke(grosor, cap = StrokeCap.Round))
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("$porcentaje %", style = GType.headlineXl.copy(fontWeight = FontWeight.Black, fontSize = 38.sp), color = Color.White)
            Text("%.1f MB".format(java.util.Locale("es", "EC"), megas), style = GType.bodySm, color = GColors.C2Muted)
        }
    }
}

@Composable
private fun FilaRuta(r: RutaZona, dentro: Boolean) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).border(1.dp, Borde, RoundedCornerShape(18.dp))
            .padding(12.dp).testTag("ruta-zona-${r.id}"),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Box(Modifier.size(48.dp).clip(RoundedCornerShape(12.dp)).background(Color(0xFF131926))) {
            if (r.trazo.size >= 2) com.gacelas.ui.components.MapaEsquemaC2(r.trazo, Modifier.fillMaxSize(), calles = false, grosor = 2.dp)
        }
        Column(Modifier.weight(1f)) {
            Text(r.nombre, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = Color.White, maxLines = 1)
            Text("%.1f km · %s".format(java.util.Locale("es", "EC"), r.km, if (dentro) "dentro de la zona" else "fuera de la zona"), style = GType.labelMd, color = GColors.C2Muted)
        }
        val col = if (dentro) Menta else Ambar
        Text(
            if (dentro) "Sin señal OK" else "Necesita señal", style = GType.labelMd.copy(fontWeight = FontWeight.Bold, fontSize = 11.sp), color = col,
            modifier = Modifier.clip(CircleShape).background(col.copy(alpha = 0.14f)).padding(horizontal = 9.dp, vertical = 4.dp),
        )
    }
}

/**
 * Mapas offline: la zona marcada en el mapa, el avance en grande al bajar y, ya lista, cuánto ocupa
 * y cuáles rutas se pueden correr sin señal. [estado] y las acciones vienen de [MapaOffline].
 */
@Composable
fun MapasOfflineContenido(
    region: RegionMapa,
    estado: EstadoDescarga,
    disponible: Boolean,
    fechaMs: Long?,
    rutas: List<RutaZona>,
    guardadas: Boolean,
    onAtras: () -> Unit,
    onDescargar: () -> Unit,
    onEliminar: () -> Unit,
    onActualizar: () -> Unit = {},
) {
    var confirmar by remember { mutableStateOf(false) }
    val lista = estado is EstadoDescarga.Lista
    val (ancho, alto) = remember(region) { ZonaOffline.medidasKm(region) }
    Column(Modifier.fillMaxSize().background(GColors.C2Bg)) {
        EncabezadoAtras("Mapas offline", onAtras)
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 16.dp).padding(bottom = 16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Box {
                DibujoZona(region, rutas, lista, Modifier.fillMaxWidth().height(230.dp).clip(RoundedCornerShape(22.dp)).testTag("zona-offline"))
                Row(
                    Modifier.padding(10.dp).clip(CircleShape).background(Color(0xB3000000)).border(1.dp, if (lista) Menta else Color(0x40FFFFFF), CircleShape)
                        .padding(horizontal = 10.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    if (lista) Icon(Icons.Filled.CheckCircle, null, tint = Menta, modifier = Modifier.size(14.dp))
                    Text(if (lista) "Listo para correr sin señal" else "Zona de Loja · $ancho × $alto km", style = GType.labelMd, color = Color.White)
                }
            }
            when {
                !disponible -> Text("El mapa no está disponible en este dispositivo.", style = GType.bodyMd, color = GColors.C2Muted)
                estado is EstadoDescarga.Descargando -> {
                    Column {
                        Titular("Descargando")
                        Text("Loja y alrededores", style = GType.bodySm, color = GColors.C2Muted)
                    }
                    Column(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(GColors.C2Card).padding(vertical = 24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) { Anillo(estado.porcentaje, estado.megas) }
                    Text("Puedes seguir usando la app mientras baja.", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.fillMaxWidth())
                }
                estado is EstadoDescarga.Lista -> {
                    Column(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card).border(1.dp, Borde, RoundedCornerShape(20.dp)).padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("Loja y alrededores", style = GType.titleMd.copy(fontStyle = FontStyle.Normal), color = Color.White, modifier = Modifier.weight(1f))
                            Text(
                                "Actualizar", style = GType.labelLg, color = Color(0xFFC084FC),
                                modifier = Modifier.clickable(role = Role.Button, onClick = onActualizar).testTag("actualizar-mapa").padding(4.dp),
                            )
                        }
                        Text(ZonaOffline.detalleLista(estado.megas, fechaMs), style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.testTag("detalle-mapa"))
                    }
                    if (rutas.isNotEmpty()) {
                        Text(if (guardadas) "Tus rutas guardadas" else "Rutas de Loja", style = GType.titleMd.copy(fontStyle = FontStyle.Normal), color = Color.White)
                        rutas.forEach { FilaRuta(it, ZonaOffline.dentro(it.trazo, region)) }
                    }
                }
                else -> {
                    Column {
                        Titular("Loja y alrededores")
                        Text("Calles y senderos de Jipiro, Zamora Huayco, Punzara y Carigán, para correr sin datos.", style = GType.bodySm, color = GColors.C2Muted)
                    }
                    if (estado is EstadoDescarga.Error) Text(estado.mensaje, style = GType.bodySm, color = Peligro, modifier = Modifier.testTag("error-mapa"))
                    Column(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card).border(1.dp, Borde, RoundedCornerShape(20.dp)).padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        listOf(
                            "Mapa y ruta sin señal" to "Ves dónde estás y por dónde va la ruta",
                            "Se guarda en el teléfono" to "Puedes borrarlo cuando quieras",
                            "Mejor con wifi" to "La descarga ocupa varios MB",
                        ).forEach { (t, s) ->
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Icon(Icons.Filled.CheckCircle, null, tint = Morado, modifier = Modifier.size(18.dp))
                                Column {
                                    Text(t, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = Color.White)
                                    Text(s, style = GType.labelMd, color = GColors.C2Muted)
                                }
                            }
                        }
                    }
                }
            }
        }
        if (disponible) Column(Modifier.navigationBarsPadding().padding(16.dp)) {
            when (estado) {
                is EstadoDescarga.Descargando -> BotonGrande("Cancelar descarga", "cancelar-descarga", 1, onEliminar)
                is EstadoDescarga.Lista -> BotonGrande("Eliminar mapa", "eliminar-mapa", 2) { confirmar = true }
                is EstadoDescarga.Error -> BotonGrande("Reintentar descarga", "descargar-mapa", 0, onDescargar)
                EstadoDescarga.SinDescargar -> BotonGrande("Descargar mapa de Loja", "descargar-mapa", 0, onDescargar)
            }
        }
    }
    if (confirmar) DialogoC2(
        onDismissRequest = { confirmar = false },
        title = { Text("Eliminar mapa") },
        text = { Text("Sin el mapa descargado, sin señal no verás el mapa. Puedes bajarlo de nuevo cuando quieras.") },
        confirmButton = { com.gacelas.ui.components.BotonModalC2("Eliminar", { confirmar = false; onEliminar() }) },
        dismissButton = { com.gacelas.ui.components.BotonModalC2("Cancelar", { confirmar = false }, secundario = true) },
    )
}

@Composable
fun MapasOfflineScreen(onAtras: () -> Unit) {
    val context = LocalContext.current
    val c = contenedor()
    val estado by MapaOffline.estado.collectAsState()
    val disponible = Mapas.configurado()
    LaunchedEffect(disponible) { if (disponible) MapaOffline.consultar(context) }
    val remotas by (c.explorar?.rutas ?: remember { kotlinx.coroutines.flow.MutableStateFlow(null) }).collectAsState()
    val locales by c.rutasOffline.rutas.collectAsState(initial = emptyList())
    val guardadas by c.rutas.guardadas.collectAsState(initial = emptySet())
    val todas = remember(remotas, locales, guardadas) { com.gacelas.rutas.rutasNavegables(remotas, locales, guardadas).filter { it.real } }
    val mias = todas.filter { it.id in guardadas }
    val rutas = (mias.ifEmpty { todas.take(5) }).map { RutaZona(it.id, it.nombre, it.distanciaKm, it.trazo) }
    MapasOfflineContenido(
        MapaOffline.LOJA, estado, disponible, MapaOffline.fechaDescarga(context), rutas, guardadas = mias.isNotEmpty(),
        onAtras = onAtras, onDescargar = { MapaOffline.descargar(context) }, onEliminar = { MapaOffline.eliminar(context) },
        onActualizar = { MapaOffline.actualizar(context) },
    )
}
