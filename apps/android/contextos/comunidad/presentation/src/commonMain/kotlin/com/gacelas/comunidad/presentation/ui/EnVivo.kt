package com.gacelas.comunidad.presentation.ui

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
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Sensors
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.comunidad.domain.modelo.SesionEnVivo
import com.gacelas.comunidad.domain.reglas.Transmision
import com.gacelas.comunidad.presentation.DetalleEnVivoViewModel
import com.gacelas.comunidad.presentation.ListaEnVivoViewModel
import com.gacelas.correr.TrazadoRuta
import com.gacelas.identidad.domain.modelo.Ajustes
import com.gacelas.mapa.Coord
import com.gacelas.shared.ahoraMs
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearHms
import com.gacelas.tracking.formatearRitmo
import com.gacelas.ui.components.EsqueletoTarjetas
import com.gacelas.ui.components.MiniTrazoC2
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.delay
import com.gacelas.ui.movimiento.entradaLista

private val Rojo = Color(0xFFF43F5E)

/** Hora que se renueva cada 5 s, para que "hace 12 s" avance solo. */
@Composable
internal fun ahoraVivo(cadaMs: Long = 5000): Long {
    var ahora by remember { mutableLongStateOf(ahoraMs()) }
    LaunchedEffect(cadaMs) { while (true) { delay(cadaMs); ahora = ahoraMs() } }
    return ahora
}

/** Pastilla roja "EN VIVO" (o gris si ya termino). */
@Composable
internal fun PastillaVivo(texto: String, activa: Boolean, tag: String? = null) {
    Row(
        Modifier.clip(CircleShape).background(if (activa) Rojo.copy(alpha = 0.15f) else Color.White.copy(alpha = 0.05f))
            .border(1.dp, if (activa) Rojo.copy(alpha = 0.6f) else Color.White.copy(alpha = 0.15f), CircleShape)
            .padding(horizontal = 10.dp, vertical = 4.dp).then(if (tag != null) Modifier.testTag(tag) else Modifier),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(7.dp).clip(CircleShape).background(if (activa) Rojo else GColors.C2Muted))
        Spacer(Modifier.width(6.dp))
        Text(texto.uppercase(), style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = if (activa) Color(0xFFFDA4AF) else GColors.C2Muted)
    }
}

@Composable
internal fun BotonAtrasVivo(onAtras: () -> Unit, sobreMapa: Boolean = false) {
    Box(
        Modifier.size(44.dp).clip(CircleShape).background(if (sobreMapa) Color.Black.copy(alpha = 0.5f) else Color.White.copy(alpha = 0.05f))
            .border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape).clickable(role = Role.Button, onClick = onAtras)
            .semantics { contentDescription = "Volver" },
        contentAlignment = Alignment.Center,
    ) { Icon(Icons.AutoMirrored.Filled.ArrowBack, null, tint = Color.White) }
}

private fun iniciales(n: String) = n.trim().split(Regex("\\s+")).take(2).mapNotNull { it.firstOrNull()?.uppercaseChar() }.joinToString("").ifEmpty { "?" }

/** Puntos de colores sobre una cuadricula: donde va cada corredor visible. */
@Composable
private fun PuntosCorredores(posiciones: List<Pair<Double, Double>>, modifier: Modifier) {
    Canvas(modifier.background(Color(0xFF111827)).semantics { contentDescription = "Corredores visibles" }) {
        val paso = 22.dp.toPx()
        var x = 0f
        while (x < size.width) { drawLine(Color.White.copy(alpha = 0.05f), Offset(x, 0f), Offset(x, size.height), 1f); x += paso }
        var y = 0f
        while (y < size.height) { drawLine(Color.White.copy(alpha = 0.05f), Offset(0f, y), Offset(size.width, y), 1f); y += paso }
        if (posiciones.isEmpty()) return@Canvas
        val minLat = posiciones.minOf { it.first }; val maxLat = posiciones.maxOf { it.first }
        val minLng = posiciones.minOf { it.second }; val maxLng = posiciones.maxOf { it.second }
        val m = 24.dp.toPx()
        posiciones.forEachIndexed { i, p ->
            val px = if (maxLng > minLng) m + ((p.second - minLng) / (maxLng - minLng)).toFloat() * (size.width - 2 * m) else size.width / 2
            val py = if (maxLat > minLat) size.height - m - ((p.first - minLat) / (maxLat - minLat)).toFloat() * (size.height - 2 * m) else size.height / 2
            drawCircle(colorCorredor(i).copy(alpha = 0.3f), 11.dp.toPx(), Offset(px, py))
            drawCircle(colorCorredor(i), 6.dp.toPx(), Offset(px, py))
        }
    }
}

/** Corredores en vivo que puedo ver, como tarjetas con su trazo y cifras (igual que la web). Se actualiza cada 10 s. */
@Composable
fun ListaEnVivoContenido(vm: ListaEnVivoViewModel, m: Ajustes, onAtras: () -> Unit, onSesion: (String) -> Unit, onMapa: (() -> Unit)? = null) {
    val sesiones by vm.sesiones.collectAsState()
    val ahora = ahoraVivo()
    val metricas = m.unidadesMetricas
    Column(Modifier.fillMaxSize().background(GColors.C2Bg).verticalScroll(rememberScrollState()).statusBarsPadding().navigationBarsPadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        BotonAtrasVivo(onAtras)
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("EN VIVO AHORA", style = GType.headlineXl.copy(fontWeight = FontWeight.Black), color = GColors.TextPrimary)
            sesiones?.let { l ->
                val activas = l.count { it.activa(ahora) }
                PastillaVivo("$activas corriendo", activas > 0, tag = "contador-en-vivo")
            }
        }
        if (onMapa != null) Box(
            Modifier.fillMaxWidth().height(150.dp).clip(RoundedCornerShape(22.dp)).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(22.dp))
                .clickable(role = Role.Button, onClick = onMapa).testTag("ir-mapa-vivo"),
        ) {
            PuntosCorredores(sesiones.orEmpty().mapNotNull { s -> s.posicion?.let { it.lat to it.lng } }, Modifier.fillMaxSize())
            Row(
                Modifier.align(Alignment.BottomCenter).padding(12.dp).fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(GColors.C2Bg.copy(alpha = 0.95f))
                    .border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(16.dp)).padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Mapa de corredores visibles cerca de ti", style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
                Icon(Icons.Filled.ChevronRight, null, tint = GColors.C2Violeta)
            }
        }
        Text("A QUIENES SIGUES", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Muted)
        val l = sesiones
        when {
            l == null -> EsqueletoTarjetas(3, etiqueta = "Buscando corredores", conImagen = true)
            l.isEmpty() -> com.gacelas.ui.components.EstadoVacioC2(
                Icons.Filled.Sensors, "Nadie a quien sigues está corriendo en vivo ahora.",
                "Cuando alguien comparta su carrera en vivo aparecerá aquí con su recorrido.", compacto = true, tag = "vacio-en-vivo",
            )
            else -> l.forEachIndexed { i, s -> TarjetaSesion(s, i, metricas, ahora) { onSesion(s.id) } }
        }
    }
}

@Composable
private fun TarjetaSesion(s: SesionEnVivo, i: Int, metricas: Boolean, ahora: Long, onClick: () -> Unit) {
    val activa = s.activa(ahora)
    val color = colorCorredor(i)
    Row(
        Modifier.entradaLista(i).fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(22.dp))
            .clickable(role = Role.Button, onClick = onClick).padding(10.dp).testTag("sesion-en-vivo"),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        MiniTrazoC2(s.puntos.map { it.lat to it.lng }, Modifier.size(width = 112.dp, height = 96.dp).clip(RoundedCornerShape(16.dp)), color = color)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(26.dp).clip(CircleShape).border(2.dp, color, CircleShape), contentAlignment = Alignment.Center) {
                    Text(iniciales(s.nombre), style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = color)
                }
                Spacer(Modifier.width(8.dp))
                Text(s.nombre, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            Row(verticalAlignment = Alignment.Bottom) {
                Text(Unidades.texto(s.distanciaKm, metricas).replace('.', ','), style = GType.headlineLg.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Normal), color = GColors.TextPrimary)
                Text(" ${Unidades.etiquetaDistancia(metricas)}", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.padding(bottom = 4.dp))
                Spacer(Modifier.width(12.dp))
                Column {
                    Text(formatearHms(s.segundos), style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                    Text(
                        "${formatearRitmo(Unidades.ritmo(Transmision.ritmo(s.distanciaKm, s.segundos), metricas))} ${Unidades.etiquetaRitmo(metricas)}",
                        style = GType.bodySm, color = GColors.C2Menta,
                    )
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(7.dp).clip(CircleShape).background(if (activa) Rojo else GColors.C2Muted))
                Spacer(Modifier.width(6.dp))
                Text(
                    when {
                        !activa -> "Terminó"
                        s.ultimaMs != null -> "Actualizado ${Transmision.hace(s.ultimaMs, ahora)}"
                        else -> "Empezó ${Transmision.horaLocal(s.inicioMs)}"
                    },
                    style = GType.bodySm, color = GColors.C2Muted,
                )
            }
        }
    }
}

/**
 * Mapa en vivo de un corredor a pantalla completa con una hoja de cifras (igual que la web). [mapa] dibuja
 * el mapa de la plataforma con el trazado y [alternativa] si no hay mapa. Se consulta cada 5 s.
 */
@Composable
fun DetalleEnVivoContenido(
    vm: DetalleEnVivoViewModel,
    a: Ajustes,
    onAtras: () -> Unit,
    mapa: @Composable (puntos: List<Coord>, modifier: Modifier, oscuro: Boolean, alternativa: @Composable () -> Unit) -> Unit,
) {
    val m = a.unidadesMetricas
    val s by vm.sesion.collectAsState()
    val cargado by vm.cargado.collectAsState()
    val ahora = ahoraVivo()
    val x = s
    if (x == null) {
        Column(Modifier.fillMaxSize().background(GColors.C2Bg).statusBarsPadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            BotonAtrasVivo(onAtras)
            if (cargado) Text("Esta carrera en vivo no existe o no tienes permiso para verla.", style = GType.bodyMd, color = GColors.TextSecondary)
            else EsqueletoTarjetas(2, etiqueta = "Cargando la carrera en vivo", conImagen = true)
        }
        return
    }
    val activa = x.activa(ahora)
    val puntos = x.puntos.mapIndexed { i, p -> PuntoGps(p.lat, p.lng, i.toLong()) }
    Box(Modifier.fillMaxSize().background(GColors.C2Bg)) {
        mapa(x.puntos.map { Coord(it.lat, it.lng) }, Modifier.fillMaxSize(), !GColors.claro) {
            TrazadoRuta(puntos, Modifier.fillMaxSize())
        }
        Row(
            Modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(Color(0xF2080B14), Color.Transparent))).statusBarsPadding()
                .padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 28.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BotonAtrasVivo(onAtras, sobreMapa = true)
            Spacer(Modifier.width(12.dp))
            Column {
                Text(x.nombre.uppercase(), style = GType.headlineMd.copy(fontWeight = FontWeight.Black), color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    PastillaVivo(if (activa) "En vivo" else "Carrera terminada", activa, tag = "estado-en-vivo")
                    if (x.ultimaMs != null) {
                        Spacer(Modifier.width(8.dp))
                        Text("Actualizado ${Transmision.hace(x.ultimaMs, ahora)}", style = GType.bodySm, color = Color.White.copy(alpha = 0.8f))
                    }
                }
            }
        }
        Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp)).background(GColors.C2Bg.copy(alpha = 0.98f))
                .border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp)).navigationBarsPadding()
                .padding(start = 20.dp, end = 20.dp, top = 10.dp, bottom = 14.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Box(Modifier.align(Alignment.CenterHorizontally).width(36.dp).height(4.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.2f)))
            Row(verticalAlignment = Alignment.Bottom) {
                Column(Modifier.weight(1.2f)) {
                    Text("DISTANCIA", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Muted)
                    Row(verticalAlignment = Alignment.Bottom) {
                        Text(
                            Unidades.texto(x.distanciaKm, m).replace('.', ','), style = GType.headlineXl.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Normal, fontSize = GType.headlineXl.fontSize * 1.6f),
                            color = GColors.TextPrimary, modifier = Modifier.testTag("en-vivo-distancia"),
                        )
                        Text(" ${Unidades.etiquetaDistancia(m)}", style = GType.labelLg, color = GColors.C2Muted, modifier = Modifier.padding(bottom = 8.dp))
                    }
                }
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Column {
                        Text("TIEMPO", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Muted)
                        Text(formatearHms(x.segundos), style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = GColors.TextPrimary, modifier = Modifier.testTag("en-vivo-tiempo"))
                    }
                    Column {
                        Text("RITMO", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Muted)
                        Text(
                            "${formatearRitmo(Unidades.ritmo(Transmision.ritmo(x.distanciaKm, x.segundos), m))} ${Unidades.etiquetaRitmo(m)}",
                            style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = GColors.C2Menta, modifier = Modifier.testTag("en-vivo-ritmo"),
                        )
                    }
                }
            }
            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(16.dp)).padding(14.dp)) {
                Text("Empezó a las ${Transmision.horaLocal(x.inicioMs)}", style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary)
                Text(if (x.publica) "Lo puede ver cualquiera" else "Solo lo ven quienes lo siguen", style = GType.bodySm, color = GColors.C2Muted)
            }
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(if (x.oculta) Color(0xFFA855F7).copy(alpha = 0.15f) else GColors.C2Card)
                    .border(1.dp, if (x.oculta) GColors.C2Violeta.copy(alpha = 0.5f) else Color.White.copy(alpha = 0.1f), RoundedCornerShape(16.dp)).padding(14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.Home, null, tint = GColors.C2Violeta, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text(
                    if (x.oculta) "Ubicación oculta cerca de casa por privacidad" else "Cerca de su casa la ubicación se oculta sola",
                    style = GType.bodySm, color = if (x.oculta) GColors.TextPrimary else GColors.C2Muted,
                )
            }
        }
    }
}
