package com.gacelas.comunidad.presentation.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.comunidad.domain.modelo.Club
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.modelo.Publicacion
import com.gacelas.comunidad.domain.modelo.SesionEnVivo
import com.gacelas.comunidad.domain.reglas.ComunidadSemana
import com.gacelas.comunidad.domain.reglas.FilaRanking
import com.gacelas.comunidad.domain.reglas.PosicionSemanal
import com.gacelas.comunidad.domain.reglas.RutaReferencia
import com.gacelas.shared.Fechas
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearMs
import com.gacelas.tracking.formatearRitmo
import com.gacelas.ui.components.BotonChipC2
import com.gacelas.ui.components.MapaEsquemaC2
import com.gacelas.ui.components.PortadaC2
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.round

// Piezas del rediseño de Comunidad (diciembre de 2026), las mismas que la web en
// comunidad/ui/ComunidadC2.tsx: historias, encuentro del club, mapa por ritmo, la semana en Loja y Clubes.

private val DIAS_CORTOS = listOf("LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM")
private val DIAS_LARGOS = listOf("lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo")
private val Negro = Color(0xFF0B0813)
private val Magenta = Color(0xFFEC4899)
private val VioletaNeon = Color(0xFFA855F7)
private val MentaNeon = Color(0xFF34D399)

/** Primer nombre para los bloques nuevos (el nombre completo queda en el post). */
internal fun primerNombre(nombre: String): String = nombre.trim().split(" ").firstOrNull { it.isNotBlank() } ?: nombre

/** Un decimal con coma, como la web ("12,4"). */
internal fun dec1(x: Double): String {
    val d = round(x * 10).toLong()
    return "${d / 10},${abs(d % 10)}"
}

/** Corredor de la semana que aun no sigues (carrusel "Corredores de tu zona"). */
data class CorredorZona(val id: String, val nombre: String, val km: Double)

/** Aro degradado violeta a magenta alrededor del avatar (historias y cabeceras). */
@Composable
private fun AvatarAro(nombre: String, tamano: androidx.compose.ui.unit.Dp, vivo: Boolean = false) {
    val aro = if (vivo) listOf(GColors.C2Peligro, Magenta) else listOf(VioletaNeon, Magenta)
    Box(Modifier.size(tamano).clip(CircleShape).background(Brush.linearGradient(aro)).padding(2.dp), contentAlignment = Alignment.Center) {
        Box(Modifier.clip(CircleShape).background(GColors.C2Bg).padding(2.dp)) { AvatarLetra(nombre, tamano - 8.dp) }
    }
}

/**
 * Fila de historias: "Tú +" abre tus carreras para publicarlas, luego quien corre en vivo (con
 * EN VIVO) y quien publico hace poco.
 */
@Composable
fun HistoriasComunidad(enVivo: List<SesionEnVivo>, autores: List<String>, onPublicar: () -> Unit, onEnVivo: () -> Unit) {
    val vivos = enVivo.map { it.nombre }.distinct()
    val recientes = autores.distinct().filter { it !in vivos }.take(10)
    Row(
        Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 12.dp, vertical = 12.dp).testTag("historias-comunidad"),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Column(
            Modifier.width(66.dp).clickable(onClick = onPublicar).semantics { contentDescription = "Publicar una carrera" }.testTag("boton-publicar"),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Box(Modifier.size(62.dp)) {
                Box(Modifier.fillMaxSize().clip(CircleShape).border(2.dp, GColors.C2Linea, CircleShape).padding(4.dp)) { AvatarLetra("Tú", 54.dp) }
                Box(
                    Modifier.align(Alignment.BottomEnd).size(22.dp).clip(CircleShape).background(GColors.C2Violeta).border(2.dp, GColors.C2Bg, CircleShape),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Filled.Add, null, tint = Color.White, modifier = Modifier.size(14.dp)) }
            }
            Text("Tú", style = GType.bodySm, color = GColors.TextPrimary, maxLines = 1, modifier = Modifier.padding(top = 4.dp))
        }
        vivos.forEach { n ->
            Column(Modifier.width(66.dp).clickable(onClick = onEnVivo).testTag("historia-en-vivo"), horizontalAlignment = Alignment.CenterHorizontally) {
                Box(Modifier.size(62.dp)) {
                    AvatarAro(n, 62.dp, vivo = true)
                    Text(
                        "EN VIVO", style = GType.labelMd.copy(fontSize = 9.sp, fontWeight = FontWeight.Black), color = Color.White,
                        modifier = Modifier.align(Alignment.BottomCenter).offset(y = 6.dp).clip(RoundedCornerShape(4.dp)).background(GColors.C2Peligro).padding(horizontal = 4.dp, vertical = 1.dp),
                    )
                }
                Text(primerNombre(n), style = GType.bodySm, color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 8.dp))
            }
        }
        recientes.forEach { n ->
            Column(Modifier.width(66.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                AvatarAro(n, 62.dp)
                Text(primerNombre(n), style = GType.bodySm, color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
            }
        }
    }
}

/** Dia y numero del evento en un bloque claro (encuentro y filas de Clubes). */
@Composable
private fun BloqueFecha(ms: Long?, grande: Boolean = false) {
    val ancho = if (grande) 52.dp else 44.dp
    Column(
        Modifier.width(ancho).clip(RoundedCornerShape(12.dp)).background(Color.White).padding(vertical = 5.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        if (ms == null) Text("PRONTO", style = GType.labelMd.copy(fontSize = 9.sp, fontWeight = FontWeight.Black), color = Magenta)
        else {
            Text(DIAS_CORTOS[Fechas.diaSemana(ms)], style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Black), color = Magenta)
            Text(Fechas.fecha(ms).dayOfMonth.toString(), style = (if (grande) GType.headlineMd else GType.headlineSm).copy(lineHeight = 26.sp), color = Negro)
        }
    }
}

/** El proximo encuentro de tu club en grande, con su portada, "Este sabado con tu club" y Me apunto. */
@Composable
fun TarjetaEncuentro(e: Evento, inscrito: Boolean, onAsistir: () -> Unit, onAbrir: () -> Unit, modifier: Modifier = Modifier) {
    val van = e.participantes + if (inscrito) 1 else 0
    Box(modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).border(1.dp, GColors.C2Linea, RoundedCornerShape(18.dp)).testTag("tarjeta-encuentro")) {
        PortadaC2(e.portada, e.titulo, alto = 260.dp, forma = RoundedCornerShape(18.dp), velo = false) {
            Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0x1A000000), Color(0x4D000000), Color(0xE6000000)))))
            Row(Modifier.align(Alignment.TopStart).padding(12.dp), verticalAlignment = Alignment.Top) {
                BloqueFecha(e.inicioMs, grande = true)
                Spacer(Modifier.width(8.dp))
                Text(
                    if (e.tipo == "carrera") "Carrera" else "Salida de tu club", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = Color.White,
                    modifier = Modifier.padding(top = 4.dp).clip(CircleShape).background(Color(0x8C000000)).padding(horizontal = 10.dp, vertical = 4.dp),
                )
            }
            Column(Modifier.align(Alignment.BottomStart).fillMaxWidth().padding(16.dp)) {
                Text(
                    (e.inicioMs?.let { "Este ${DIAS_LARGOS[Fechas.diaSemana(it)]}" } ?: "Muy pronto") + " con tu club",
                    style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = Color.White.copy(alpha = 0.8f),
                )
                Text(
                    e.titulo.uppercase(), style = GType.headlineLg, color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(top = 2.dp).clickable(onClick = onAbrir),
                )
                val datos = listOf(e.hora, e.ubicacion, if (e.distanciaKm > 0) "${e.distanciaKm} km" else "").filter { it.isNotBlank() }.joinToString(" · ")
                if (datos.isNotEmpty()) Text(datos, style = GType.bodySm, color = Color.White.copy(alpha = 0.85f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                Row(Modifier.fillMaxWidth().padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("$van ${if (van == 1) "va" else "van"}", style = GType.labelLg, color = Color.White, modifier = Modifier.weight(1f))
                    Text(
                        if (inscrito) "Voy" else "Me apunto",
                        style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = if (inscrito) MentaNeon else Color.Black,
                        modifier = Modifier.clip(CircleShape)
                            .background(if (inscrito) MentaNeon.copy(alpha = 0.2f) else Color.White)
                            .then(if (inscrito) Modifier.border(1.dp, MentaNeon.copy(alpha = 0.5f), CircleShape) else Modifier)
                            .clickable(onClick = onAsistir).semantics { selected = inscrito }
                            .padding(horizontal = 20.dp, vertical = 10.dp).testTag("boton-me-apunto"),
                    )
                }
            }
        }
    }
}

/** Color de un tramo: lento en magenta, medio en violeta y rapido en menta. */
fun colorRitmo(t: Double): Color {
    val k = t.coerceIn(0.0, 1.0).toFloat()
    return if (k <= 0.5f) androidx.compose.ui.graphics.lerp(Magenta, VioletaNeon, k / 0.5f)
    else androidx.compose.ui.graphics.lerp(VioletaNeon, MentaNeon, (k - 0.5f) / 0.5f)
}

/** Mapa del recorrido coloreado por ritmo, con salida y meta. Sin tiempos usa un degradado. */
@Composable
fun MapaRitmo(puntos: List<PuntoGps>, modifier: Modifier = Modifier) {
    val tramos = remember(puntos) { ComunidadSemana.tramosPorRitmo(puntos) }
    Canvas(
        modifier.background(Brush.linearGradient(listOf(Color(0xFF1A1129), Color(0xFF0D0A16))))
            .semantics { contentDescription = "Recorrido coloreado por ritmo" }.testTag("mapa-ritmo"),
    ) {
        val w = size.width
        val h = size.height
        val paso = 22.dp.toPx()
        var x = 0f
        while (x < w) { drawLine(Color.White.copy(alpha = 0.04f), Offset(x, 0f), Offset(x, h), 1f); x += paso }
        var y = 0f
        while (y < h) { drawLine(Color.White.copy(alpha = 0.04f), Offset(0f, y), Offset(w, y), 1f); y += paso }
        if (puntos.size < 2) return@Canvas
        val minLat = puntos.minOf { it.lat }; val maxLat = puntos.maxOf { it.lat }
        val minLng = puntos.minOf { it.lng }; val maxLng = puntos.maxOf { it.lng }
        val kLng = cos((minLat + maxLat) / 2 * kotlin.math.PI / 180)
        val ancho = max((maxLng - minLng) * kLng, 1e-6)
        val largo = max(maxLat - minLat, 1e-6)
        val margen = min(w, h) * 0.14f
        val escala = min((w - 2 * margen) / ancho, (h - 2 * margen) / largo)
        val dx = ((w - 2 * margen) - ancho * escala) / 2
        val dy = ((h - 2 * margen) - largo * escala) / 2
        fun p(lat: Double, lng: Double) = Offset((margen + (lng - minLng) * kLng * escala + dx).toFloat(), (h - margen - (lat - minLat) * escala - dy).toFloat())
        val grosor = 5.dp.toPx()
        if (tramos != null) {
            tramos.forEach { t -> drawLine(colorRitmo(t.t), p(t.a.lat, t.a.lng), p(t.b.lat, t.b.lng), grosor, cap = StrokeCap.Round) }
        } else {
            val camino = Path().apply {
                puntos.forEachIndexed { i, q -> val o = p(q.lat, q.lng); if (i == 0) moveTo(o.x, o.y) else lineTo(o.x, o.y) }
            }
            drawPath(camino, Brush.linearGradient(listOf(Magenta, VioletaNeon, MentaNeon)), style = Stroke(grosor, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        val salida = p(puntos.first().lat, puntos.first().lng)
        val meta = p(puntos.last().lat, puntos.last().lng)
        drawCircle(Color.White, 6.dp.toPx(), salida)
        drawCircle(MentaNeon, 4.dp.toPx(), salida)
        drawCircle(Color.White, 6.dp.toPx(), meta)
        drawCircle(Magenta, 4.dp.toPx(), meta)
    }
}

/** Cuatro cifras sobre vidrio oscuro: km, tiempo, ritmo y subida. */
@Composable
fun CifrasVidrio(p: Publicacion, metricas: Boolean, modifier: Modifier = Modifier) {
    val ritmo = formatearRitmo(Unidades.ritmo(p.ritmoSegKm, metricas))
    Row(
        modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color(0x99000000)).border(1.dp, Color.White.copy(alpha = 0.12f), RoundedCornerShape(16.dp))
            .padding(horizontal = 12.dp, vertical = 10.dp)
            .semantics { contentDescription = "${Unidades.texto(p.distanciaKm, metricas, 1)} ${Unidades.etiquetaDistancia(metricas)}, ${formatearMs(p.segundos)}, ritmo $ritmo, +${p.desnivelM} m de subida" }
            .testTag("metricas-post"),
    ) {
        @Composable
        fun Cifra(valor: String, etiqueta: String, color: Color, tag: String? = null) {
            Column(Modifier.weight(1f)) {
                Text(valor, style = GType.headlineSm.copy(lineHeight = 24.sp), color = color, maxLines = 1, modifier = if (tag != null) Modifier.testTag(tag) else Modifier)
                Text(etiqueta, style = GType.labelMd.copy(fontSize = 10.sp), color = Color.White.copy(alpha = 0.7f), maxLines = 1)
            }
        }
        Cifra(Unidades.texto(p.distanciaKm, metricas, 1), Unidades.etiquetaDistancia(metricas), Color.White)
        Cifra(formatearMs(p.segundos), "tiempo", Color.White)
        Cifra(ritmo, "ritmo" + Unidades.etiquetaRitmo(metricas), MentaNeon)
        Cifra("+" + p.desnivelM, "m subida", GColors.C2Cielo, tag = "desnivel-post")
    }
}

/**
 * Media de una carrera sin fotos: la foto de la ruta reconocida (con el trazo pequeño en la esquina)
 * o el mapa por ritmo, chips de ruta y logro, el titulo en grande y las cuatro cifras.
 */
@Composable
fun MediaCarrera(p: Publicacion, metricas: Boolean, ruta: RutaReferencia?, fotoRuta: suspend (String) -> String?) {
    val foto by produceState<String?>(null, ruta?.id) { value = ruta?.let { r -> runCatching { fotoRuta(r.id) }.getOrNull() } }
    val logro = ComunidadSemana.logro(p.distanciaKm, p.desnivelM)
    BoxWithConstraints(Modifier.fillMaxWidth().testTag("media-carrera")) {
        val alto = maxWidth * 1.1f
        Box(Modifier.fillMaxWidth().height(alto)) {
            if (foto != null) {
                PortadaC2(foto, ruta?.nombre ?: p.titulo, alto = alto, forma = androidx.compose.ui.graphics.RectangleShape, velo = false)
                if (p.puntos.size >= 2) MapaEsquemaC2(
                    p.puntos.map { it.lat to it.lng },
                    Modifier.align(Alignment.TopEnd).padding(top = 48.dp, end = 12.dp).size(84.dp).clip(RoundedCornerShape(14.dp)).border(1.dp, Color.White.copy(alpha = 0.25f), RoundedCornerShape(14.dp)),
                    calles = false, grosor = 2.dp,
                )
            } else MapaRitmo(p.puntos, Modifier.fillMaxSize())
            Box(Modifier.fillMaxSize().background(Brush.verticalGradient(0f to Color.Transparent, 0.5f to Color.Transparent, 1f to Color(0xE6000000))))
            Row(Modifier.align(Alignment.TopStart).padding(12.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                @Composable
                fun Chip(texto: String, color: Color) = Text(
                    texto, style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = color, maxLines = 1, overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.clip(CircleShape).background(Color(0x99000000)).border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape).padding(horizontal = 10.dp, vertical = 5.dp),
                )
                if (ruta != null) Chip(if (ruta.oficial) "Corrió una ruta oficial" else "Ruta: ${ruta.nombre}", Color.White)
                if (logro != null) Chip(logro, MentaNeon)
            }
            Column(Modifier.align(Alignment.BottomStart).fillMaxWidth().padding(14.dp)) {
                Text(p.titulo.uppercase(), style = GType.headlineLg, color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Spacer(Modifier.height(10.dp))
                CifrasVidrio(p, metricas)
            }
        }
    }
}

/** "Esta semana en Loja": mapa en vivo, podio, tu puesto y corredores de tu zona para seguir. */
@Composable
fun BloqueSemana(
    enVivo: List<SesionEnVivo>,
    filas: List<FilaRanking>,
    posicion: PosicionSemanal?,
    zona: List<CorredorZona>,
    siguiendo: Set<String>,
    onSeguir: (CorredorZona) -> Unit,
    onEnVivo: () -> Unit,
) {
    val total = filas.sumOf { it.km }
    Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 20.dp).testTag("semana-loja")) {
        Row(verticalAlignment = Alignment.Bottom) {
            Text("Esta semana en Loja", style = GType.labelLg.copy(fontSize = 17.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
            Text("${dec1(total)} km entre todos", style = GType.bodySm, color = GColors.C2Muted)
        }
        // Mapa en vivo
        Box(
            Modifier.padding(top = 12.dp).fillMaxWidth().height(170.dp).clip(RoundedCornerShape(18.dp)).border(1.dp, GColors.C2Linea, RoundedCornerShape(18.dp))
                .clickable(onClick = onEnVivo).testTag("banner-en-vivo"),
        ) {
            val trazos = enVivo.filter { it.puntos.size >= 2 }.map { s -> s.puntos.map { it.lat to it.lng } }
            MapaEsquemaC2(
                trazos.firstOrNull().orEmpty(), Modifier.fillMaxSize(), otros = trazos.drop(1),
                marcadores = enVivo.mapNotNull { s -> s.posicion?.let { it.lat to it.lng } }, grosor = 3.dp,
            )
            Row(
                Modifier.align(Alignment.TopStart).padding(12.dp).clip(CircleShape).background(Color(0x99000000)).padding(horizontal = 10.dp, vertical = 5.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.size(8.dp).clip(CircleShape).background(if (enVivo.isEmpty()) GColors.C2Muted else GColors.C2Peligro))
                Spacer(Modifier.width(6.dp))
                Text(
                    when (enVivo.size) { 0 -> "Nadie corre ahora"; 1 -> "${primerNombre(enVivo[0].nombre)} corre ahora"; else -> "${enVivo.size} corriendo ahora" },
                    style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = Color.White,
                )
            }
            Text(
                "Ver mapa en vivo", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = Color.White,
                modifier = Modifier.align(Alignment.BottomEnd).padding(12.dp).clip(CircleShape).background(Color(0x99000000)).padding(horizontal = 12.dp, vertical = 7.dp),
            )
        }
        // Podio
        val podio = filas.take(3)
        if (podio.isNotEmpty()) Column(
            Modifier.padding(top = 12.dp).fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).border(1.dp, GColors.C2Linea, RoundedCornerShape(18.dp)).padding(16.dp).testTag("podio-semana"),
        ) {
            Row(verticalAlignment = Alignment.Bottom) {
                Text("Ranking de la semana", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
                Text("Km · lun a dom", style = GType.bodySm, color = GColors.C2Muted)
            }
            Row(Modifier.padding(top = 12.dp).fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.Bottom) {
                listOf(1 to 92.dp, 0 to 124.dp, 2 to 74.dp).forEach { (i, alto) ->
                    val f = podio.getOrNull(i)
                    Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                        if (f != null) {
                            Text(if (f.propio) "Tú" else primerNombre(f.nombre), style = GType.labelMd.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Spacer(Modifier.height(6.dp))
                            val fondo = when (i) {
                                0 -> Brush.verticalGradient(listOf(Color(0x80F59E0B), Color(0x4D78350F)))
                                1 -> Brush.verticalGradient(listOf(GColors.C2S2, GColors.C2S2))
                                else -> Brush.verticalGradient(listOf(Color(0x66C2410C), Color(0x4D431407)))
                            }
                            Column(
                                Modifier.fillMaxWidth().height(alto).clip(RoundedCornerShape(topStart = 12.dp, topEnd = 12.dp)).background(fondo),
                                horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
                            ) {
                                Text((i + 1).toString(), style = GType.headlineMd, color = GColors.TextPrimary)
                                Text("${dec1(f.km)} km", style = GType.labelMd.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary)
                            }
                        }
                    }
                }
            }
        }
        // Tu puesto
        if (posicion != null) Row(
            Modifier.padding(top = 12.dp).fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.C2Violeta.copy(alpha = 0.1f))
                .border(1.dp, GColors.C2Violeta.copy(alpha = 0.5f), RoundedCornerShape(18.dp)).padding(horizontal = 16.dp, vertical = 12.dp).testTag("mi-puesto"),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("${posicion.puesto}.º", style = GType.headlineLg, color = GColors.C2Violeta)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text("Tú · ${dec1(posicion.km)} km", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                Text(
                    when {
                        posicion.siguiente != null -> "Te faltan ${dec1(posicion.faltaKm)} km para pasar a ${primerNombre(posicion.siguiente!!)}"
                        posicion.km > 0 -> "Vas primero esta semana"
                        else -> "Sal a correr para entrar al ranking"
                    },
                    style = GType.bodySm, color = GColors.C2Muted, maxLines = 1, overflow = TextOverflow.Ellipsis,
                )
            }
        }
        // Corredores de tu zona
        if (zona.isNotEmpty()) {
            Text("Corredores de tu zona", style = GType.labelLg.copy(fontSize = 15.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.padding(top = 20.dp))
            Row(Modifier.padding(top = 8.dp).fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                zona.forEach { c ->
                    val sigo = c.id in siguiendo
                    Column(
                        Modifier.width(150.dp).clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).border(1.dp, GColors.C2Linea, RoundedCornerShape(18.dp)).testTag("corredor-zona"),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Box(Modifier.fillMaxWidth().height(64.dp).background(Brush.linearGradient(listOf(Color(0xFF2A0F45), Color(0xFF7B1FA2)))))
                        Box(Modifier.offset(y = (-22).dp)) { AvatarAro(c.nombre, 44.dp) }
                        Column(Modifier.offset(y = (-16).dp).padding(horizontal = 12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(primerNombre(c.nombre), style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text("${dec1(c.km)} km esta semana", style = GType.bodySm.copy(fontSize = 11.sp), color = GColors.C2Muted, maxLines = 1)
                            Spacer(Modifier.height(8.dp))
                            BotonChipC2(if (sigo) "Siguiendo" else "Seguir", { onSeguir(c) }, Modifier.fillMaxWidth(), activo = sigo)
                        }
                    }
                }
            }
        }
    }
}

/** Pestana Clubes dentro de Comunidad: tus clubes, los proximos encuentros y descubrir mas. */
@Composable
fun PestanaClubes(
    clubes: List<Club>,
    misClubes: Set<String>,
    eventos: List<Evento>,
    inscritos: Set<String>,
    onAsistir: (Evento) -> Unit,
    onEvento: (String) -> Unit,
    onClub: (String) -> Unit,
    onDescubrir: (() -> Unit)?,
    onEventos: () -> Unit,
) {
    val mios = clubes.filter { it.id in misClubes }
    Column(Modifier.fillMaxWidth().padding(16.dp).testTag("pestana-clubes"), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Tus clubes", style = GType.labelLg.copy(fontSize = 17.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
        if (mios.isEmpty()) Column(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).border(1.dp, GColors.C2Linea, RoundedCornerShape(18.dp)).padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Icon(Icons.Filled.Groups, null, tint = GColors.C2Violeta, modifier = Modifier.size(32.dp))
            Text("Aún no estás en un club", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.padding(top = 6.dp))
            Text("Únete a un grupo de Loja para ver sus salidas aquí.", style = GType.bodySm, color = GColors.C2Muted)
        }
        else Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            mios.forEach { c ->
                Column(
                    Modifier.width(220.dp).clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).border(1.dp, GColors.C2Linea, RoundedCornerShape(18.dp))
                        .clickable { onClub(c.id) }.testTag("club-propio"),
                ) {
                    PortadaC2(c.portada, c.nombre, alto = 110.dp, forma = RoundedCornerShape(topStart = 18.dp, topEnd = 18.dp))
                    Column(Modifier.padding(12.dp)) {
                        Text(c.nombre, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        val sale = listOfNotNull(c.hora, c.lugarEncuentro.takeIf { it.isNotBlank() }).joinToString(" · ")
                        Text(sale.ifEmpty { "${c.miembros} miembros" }, style = GType.bodySm, color = GColors.C2Muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                }
            }
        }
        Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.Bottom) {
            Text("Próximos encuentros", style = GType.labelLg.copy(fontSize = 17.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
            Text("Ver todos", style = GType.labelMd.copy(fontWeight = FontWeight.SemiBold), color = GColors.C2Violeta, modifier = Modifier.clickable(onClick = onEventos))
        }
        if (eventos.isEmpty()) Text("No hay encuentros próximos.", style = GType.bodyMd, color = GColors.C2Muted)
        eventos.take(6).forEach { e ->
            val voy = e.id in inscritos
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(GColors.C2Card).border(1.dp, GColors.C2Linea, RoundedCornerShape(16.dp))
                    .clickable { onEvento(e.id) }.padding(12.dp).testTag("fila-encuentro"),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                BloqueFecha(e.inicioMs)
                Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                    Text(e.titulo, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(listOf(e.hora, e.ubicacion).filter { it.isNotBlank() }.joinToString(" · "), style = GType.bodySm, color = GColors.C2Muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                BotonChipC2(if (voy) "Asistiré" else "Asistir", { onAsistir(e) }, activo = voy)
            }
        }
        if (onDescubrir != null) Text(
            "Descubrir clubes de Loja", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary,
            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
            modifier = Modifier.padding(top = 4.dp).fillMaxWidth().clip(CircleShape).border(1.dp, GColors.C2Linea, CircleShape).clickable(onClick = onDescubrir).padding(vertical = 12.dp).testTag("descubrir-clubes"),
        )
    }
}
