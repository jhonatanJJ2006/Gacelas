package com.gacelas.comunidad.presentation.ui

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
import androidx.compose.foundation.layout.heightIn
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
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Icon
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.gacelas.comunidad.domain.reglas.Transmision
import com.gacelas.comunidad.presentation.EventoEnVivoViewModel
import com.gacelas.mapa.CirculoComun
import com.gacelas.mapa.Coord
import com.gacelas.mapa.TrazoComun
import com.gacelas.tracking.formatearHms
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.gacelas.ui.movimiento.entradaLista

private val VELOCIDADES = listOf(1, 4, 10)

/** 4620.0 -> "4,62 km" */
private fun kmTexto(metros: Double): String {
    val c = kotlin.math.round(metros / 10).toInt()
    return "${c / 100},${(c % 100).toString().padStart(2, '0')} km"
}

private fun mmss(s: Int) = "${s / 60}:${(s % 60).toString().padStart(2, '0')}"

/**
 * Evento en vivo como transmision (igual que la web): todos en el mapa con su color, una hoja con la
 * clasificacion (distancia al primero, tu fila resaltada) y una repeticion con play, barra y velocidad.
 * [mapa] dibuja el mapa de la plataforma con los trazos, los circulos y los puntos a encuadrar; null si no
 * hay mapa. [titulo] es el nombre del evento si se conoce.
 */
@Composable
fun EventoEnVivoContenido(
    vm: EventoEnVivoViewModel,
    onAtras: () -> Unit,
    onCorrer: () -> Unit,
    mapa: (@Composable (trazos: List<TrazoComun>, circulos: List<CirculoComun>, encuadre: List<Coord>) -> Unit)?,
    titulo: String = "Evento en vivo",
) {
    val tabla by vm.tabla.collectAsState()
    val repeticion by vm.repeticion.collectAsState()
    val reproduciendo by vm.reproduciendo.collectAsState()
    val velocidad by vm.velocidad.collectAsState()
    val miId by vm.miId.collectAsState()
    var todas by remember { mutableStateOf(false) }
    val (corriendo, terminaron) = Transmision.resumen(tabla)
    val enVivo = corriendo > 0
    val estado = repeticion?.let { Transmision.repeticionPorTiempo(tabla, it) }

    Box(Modifier.fillMaxSize().background(GColors.C2Bg)) {
        if (mapa != null) {
            val puntos = tabla.flatMap { k -> k.puntos + listOfNotNull(k.lat?.let { la -> k.lng?.let { la to it } }) }.map { Coord(it.first, it.second) }
            val trazos = mutableListOf<TrazoComun>()
            val circulos = mutableListOf<CirculoComun>()
            tabla.forEachIndexed { i, k ->
                val pos = estado?.posiciones?.firstOrNull { it.usuarioId == k.usuarioId }
                val trazo = (if (estado != null) k.puntos.take(pos?.trazo ?: 1) else k.puntos).map { Coord(it.first, it.second) }
                if (trazo.size >= 2) trazos += TrazoComun(trazo, colorCorredorArgb(i), 4f)
                val punto = if (estado != null) pos?.let { it.lat to it.lng } else k.lat?.let { la -> k.lng?.let { la to it } }
                punto?.let { circulos += CirculoComun(Coord(it.first, it.second), 9f, colorCorredorArgb(i), bordeDp = 2f) }
            }
            mapa(trazos, circulos, puntos)
        } else Text("El mapa no está disponible en este dispositivo.", color = GColors.TextSecondary, modifier = Modifier.align(Alignment.Center))

        // Cabecera sobre el mapa.
        Row(
            Modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(Color(0xF2080B14), Color.Transparent))).statusBarsPadding()
                .padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 28.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BotonAtrasVivo({ if (repeticion != null) vm.mover(null) else onAtras() }, sobreMapa = true)
            Spacer(Modifier.width(12.dp))
            Column {
                Text(
                    (if (estado != null) "Repetición" else titulo).uppercase(), style = GType.headlineMd.copy(fontWeight = FontWeight.Black), color = Color.White,
                    maxLines = 1, overflow = TextOverflow.Ellipsis,
                )
                if (estado != null) Text("$titulo · ${if (enVivo) "en curso" else "terminado"}", style = GType.bodySm, color = Color.White.copy(alpha = 0.8f))
                else Row(verticalAlignment = Alignment.CenterVertically) {
                    PastillaVivo(if (enVivo) "En vivo" else if (tabla.isEmpty()) "Sin corredores" else "Terminado", enVivo, tag = "estado-evento-en-vivo")
                    Spacer(Modifier.width(8.dp))
                    Text(
                        if (tabla.isEmpty()) "Aún no hay corredores en vivo" else "$corriendo corriendo · $terminaron ${if (terminaron == 1) "terminó" else "terminaron"}",
                        style = GType.bodySm, color = Color.White.copy(alpha = 0.8f),
                    )
                }
            }
        }

        // Hoja inferior: clasificacion o repeticion, y los botones.
        Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().heightIn(max = 520.dp).clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .background(GColors.C2Bg.copy(alpha = 0.98f)).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .navigationBarsPadding().padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 14.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Box(Modifier.align(Alignment.CenterHorizontally).width(36.dp).height(4.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.2f)))
            if (estado != null) PanelRepeticion(estado.segundo, estado.total, estado.lider, repeticion ?: 0f, reproduciendo, velocidad, vm)
            else Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                val filas = Transmision.filasVisibles(tabla, miId, todas)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("CLASIFICACIÓN", style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
                    if (tabla.size > filas.size || todas) Text(
                        if (todas) "Ver menos" else "Ver los ${tabla.size}", style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.C2Violeta,
                        modifier = Modifier.clip(CircleShape).clickable(role = Role.Button) { todas = !todas }.padding(8.dp).testTag("ver-clasificacion"),
                    )
                }
                if (tabla.isEmpty()) Text("Cuando los inscritos empiecen a correr con \"Compartir en vivo\", aparecerán aquí.", style = GType.bodySm, color = GColors.C2Muted)
                val lider = tabla.firstOrNull()
                Column(Modifier.testTag("clasificacion"), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    filas.forEachIndexed { i, f ->
                        val k = f.c
                        val mio = k.usuarioId == miId
                        val detras = (lider?.distanciaM ?: 0.0) - k.distanciaM
                        Row(
                            Modifier.entradaLista(i).fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(if (mio) Color(0xFFA855F7).copy(alpha = 0.15f) else GColors.C2Card)
                                .border(1.dp, if (mio) GColors.C2Violeta.copy(alpha = 0.6f) else Color.White.copy(alpha = 0.1f), RoundedCornerShape(16.dp))
                                .padding(horizontal = 12.dp, vertical = 10.dp).testTag("fila-clasificacion-${f.puesto}"),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Box(Modifier.size(28.dp).clip(CircleShape).background(colorCorredor(f.puesto - 1)), contentAlignment = Alignment.Center) {
                                Text("${f.puesto}", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = Color(0xFF0B0813))
                            }
                            Spacer(Modifier.width(10.dp))
                            Column(Modifier.weight(1f)) {
                                Text(if (mio) "Tú" else k.nombre, style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text(
                                    buildString {
                                        append(if (f.puesto == 1) "Primero" else (if (mio) "${f.puesto}.º · " else "") + Transmision.textoDistanciaAlPrimero(detras) + (if (mio) " del primero" else ""))
                                        if (k.terminado) append(" · terminó")
                                        if (k.oculto) append(" · ubicación oculta")
                                    },
                                    style = GType.bodySm, color = GColors.C2Muted, maxLines = 1, overflow = TextOverflow.Ellipsis,
                                )
                            }
                            Text(kmTexto(k.distanciaM), style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                            Spacer(Modifier.width(10.dp))
                            Text(formatearHms(k.segundos), style = GType.bodySm, color = GColors.C2Muted)
                        }
                    }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                if (tabla.any { it.puntos.size > 1 }) Box(
                    Modifier.height(54.dp).clip(RoundedCornerShape(18.dp)).background(GColors.C2S2).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(18.dp))
                        .clickable(role = Role.Button, onClick = vm::alternarRepeticion).padding(horizontal = 18.dp).testTag("repeticion"),
                    contentAlignment = Alignment.Center,
                ) { Text(if (repeticion == null) "Repetición" else "Volver al vivo", style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary) }
                Row(
                    Modifier.weight(1f).height(54.dp).clip(RoundedCornerShape(18.dp))
                        .background(Brush.horizontalGradient(listOf(Color(0xFFA855F7), Color(0xFFD946EF))))
                        .clickable(role = Role.Button) { vm.correrEnEvento(); onCorrer() }.testTag("correr-evento"),
                    horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(Modifier.size(10.dp).clip(CircleShape).background(Color(0xFFFB7185)))
                    Spacer(Modifier.width(8.dp))
                    Text("Correr en el evento", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = Color.White)
                }
            }
        }
    }
}

@Composable
private fun PanelRepeticion(segundo: Int, total: Int, lider: String?, t: Float, reproduciendo: Boolean, velocidad: Int, vm: EventoEnVivoViewModel) {
    Column(Modifier.testTag("panel-repeticion"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(verticalAlignment = Alignment.Bottom) {
            Text(mmss(segundo), style = GType.headlineXl.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Normal), color = GColors.TextPrimary)
            Spacer(Modifier.width(10.dp))
            Text("minuto ${segundo / 60} de ${(total + 59) / 60}", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.padding(bottom = 6.dp))
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(48.dp).clip(CircleShape).background(Brush.horizontalGradient(listOf(Color(0xFFA855F7), Color(0xFFD946EF))))
                    .clickable(role = Role.Button, onClick = vm::alternarPausa).semantics { contentDescription = if (reproduciendo) "Pausar" else "Reproducir" },
                contentAlignment = Alignment.Center,
            ) { Icon(if (reproduciendo) Icons.Filled.Pause else Icons.Filled.PlayArrow, null, tint = Color.White) }
            Spacer(Modifier.width(10.dp))
            Slider(
                t, { vm.buscar(it) }, Modifier.weight(1f).semantics { contentDescription = "Progreso de la repetición" },
                colors = SliderDefaults.colors(thumbColor = Color.White, activeTrackColor = Color(0xFFD946EF), inactiveTrackColor = Color.White.copy(alpha = 0.15f)),
            )
        }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            VELOCIDADES.forEach { v ->
                val activa = v == velocidad
                Box(
                    Modifier.height(36.dp).clip(CircleShape).background(if (activa) GColors.C2Violeta.copy(alpha = 0.2f) else GColors.C2S2)
                        .border(1.dp, if (activa) GColors.C2Violeta else Color.White.copy(alpha = 0.1f), CircleShape)
                        .clickable(role = Role.Button) { vm.elegirVelocidad(v) }.semantics { selected = activa }.padding(horizontal = 12.dp),
                    contentAlignment = Alignment.Center,
                ) { Text("x$v", style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary) }
            }
            Spacer(Modifier.weight(1f))
            Text(
                lider?.let { "En ese momento: ${it.substringBefore(' ')} 1.º" } ?: "Todavía en la salida",
                style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.testTag("lider-repeticion"),
            )
        }
    }
}
