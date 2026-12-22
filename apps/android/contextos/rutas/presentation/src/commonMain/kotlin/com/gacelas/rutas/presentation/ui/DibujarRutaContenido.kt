package com.gacelas.rutas.presentation.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.Redo
import androidx.compose.material.icons.automirrored.filled.Undo
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Replay
import androidx.compose.material.icons.filled.SyncAlt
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.gacelas.mapa.CirculoComun
import com.gacelas.mapa.Coord
import com.gacelas.mapa.TrazoComun
import com.gacelas.rutas.domain.modelo.Dificultad
import com.gacelas.rutas.domain.modelo.ETIQUETAS_RUTA
import com.gacelas.rutas.presentation.DibujarRutaViewModel
import com.gacelas.rutas.presentation.DibujoRuta
import com.gacelas.rutas.presentation.minutosARitmo
import com.gacelas.shared.fmt
import com.gacelas.ui.components.BotonGrandeC2
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.MiniTrazoC2
import com.gacelas.ui.components.Pastilla
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.delay

/** Mapa de la plataforma: dibuja trazos y circulos y avisa cada toque. */
typealias MapaDibujo = @Composable (trazos: List<TrazoComun>, circulos: List<CirculoComun>, alTocar: (Coord) -> Unit) -> Unit

/**
 * Dibujar ruta (compartida Android/iOS, igual que la web): paso 1 con el mapa a pantalla completa, la
 * distancia, la subida y el tiempo en vivo, marcas por km, deshacer y rehacer y cerrar la vuelta; paso 2
 * con nombre, dificultad sugerida, etiquetas y publicar. [mapa] es null si no hay mapa en el equipo;
 * [ritmoSegKm] es el ritmo de la persona para estimar el tiempo y [empezarAqui] pone la salida en su
 * ubicacion (null donde no se puede pedir).
 */
@Composable
fun DibujarRutaContenido(
    vm: DibujarRutaViewModel,
    onAtras: () -> Unit,
    onCreada: (String) -> Unit,
    onAviso: (String) -> Unit,
    mapa: MapaDibujo?,
    ritmoSegKm: Int? = null,
    empezarAqui: (() -> Unit)? = null,
) {
    val e by vm.estado.collectAsState()
    // La altura se pide con una espera corta, para no medir en cada toque.
    LaunchedEffect(e.puntos) { if (e.puntos.size >= 2) { delay(900); vm.medirAltura() } }
    Box(Modifier.fillMaxSize().background(GColors.C2Bg)) {
        if (e.paso == 2) PasoDetalles(e, vm, ritmoSegKm, onAviso, onCreada)
        else PasoMapa(e, vm, mapa, ritmoSegKm, empezarAqui, onAviso)
        Cabecera(e.paso, if (e.paso == 2) "Tu ruta" else "Dibujar ruta", onAtras = { if (e.paso == 2) vm.volverAlMapa() else onAtras() })
    }
}

@Composable
private fun Cabecera(paso: Int, titulo: String, onAtras: () -> Unit) {
    Column(
        Modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(Color(0xF2080B14), Color.Transparent)))
            .statusBarsPadding().padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 22.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(42.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.45f)).border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape)
                    .clickable(role = Role.Button, onClick = onAtras),
                contentAlignment = Alignment.Center,
            ) {
                Icon(if (paso == 2) Icons.AutoMirrored.Filled.ArrowBack else Icons.Filled.Close, if (paso == 2) "Volver al mapa" else "Cerrar", tint = Color.White)
            }
            Spacer(Modifier.width(12.dp))
            Text(titulo.uppercase(), style = GType.headlineSm.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic), color = Color.White, modifier = Modifier.weight(1f))
            Text("Paso $paso de 2", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.testTag("paso-dibujo"))
        }
        Spacer(Modifier.height(10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Box(Modifier.weight(1f).height(4.dp).clip(CircleShape).background(GColors.C2Violeta))
            Box(Modifier.weight(1f).height(4.dp).clip(CircleShape).background(if (paso == 2) GColors.C2Violeta else Color.White.copy(alpha = 0.15f)))
        }
    }
}

@Composable
private fun PasoMapa(e: DibujoRuta, vm: DibujarRutaViewModel, mapa: MapaDibujo?, ritmoSegKm: Int?, empezarAqui: (() -> Unit)?, onAviso: (String) -> Unit) {
    val puntos = e.puntos.map { Coord(it.first, it.second) }
    Box(Modifier.fillMaxSize()) {
        if (mapa != null) {
            mapa(
                if (puntos.size >= 2) listOf(TrazoComun(puntos, 0xFFA855F7, 5f)) else emptyList(),
                puntos.mapIndexed { i, p -> CirculoComun(p, if (i == 0) 8f else 4f, if (i == 0) 0xFF68DBA9 else 0xFFA855F7, bordeDp = 1.5f) } +
                    e.marcas.map { CirculoComun(Coord(it.first, it.second), 6f, 0xFFFFFFFF, 0xFFA855F7, 2f) },
            ) { vm.agregar(it.lat, it.lng) }
        } else Text(
            "El mapa no está disponible en este dispositivo.", style = GType.bodyMd, color = GColors.TextSecondary,
            modifier = Modifier.align(Alignment.Center).padding(24.dp),
        )
        // Pista de lo que toca hacer.
        Row(
            Modifier.align(Alignment.TopStart).statusBarsPadding().padding(start = 16.dp, top = 96.dp).clip(CircleShape)
                .background(Color.Black.copy(alpha = 0.7f)).border(1.dp, Color.White.copy(alpha = 0.2f), CircleShape).padding(horizontal = 12.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(8.dp).clip(CircleShape).background(GColors.C2Violeta))
            Spacer(Modifier.width(8.dp))
            Text(
                when (puntos.size) { 0 -> "Toca el mapa donde empieza tu ruta"; 1 -> "1 punto · toca para seguir"; else -> "${puntos.size} puntos · toca para seguir" },
                style = GType.labelMd.copy(fontWeight = FontWeight.SemiBold), color = Color.White, modifier = Modifier.testTag("aviso-dibujo"),
            )
        }
        // Herramientas a la derecha.
        Column(Modifier.align(Alignment.TopEnd).statusBarsPadding().padding(end = 16.dp, top = 150.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            BotonHerramienta(Icons.AutoMirrored.Filled.Undo, "Deshacer", e.atras.isNotEmpty(), vm::deshacer)
            BotonHerramienta(Icons.AutoMirrored.Filled.Redo, "Rehacer", e.adelante.isNotEmpty(), vm::rehacer)
            BotonHerramienta(Icons.Filled.Delete, "Borrar trazo", puntos.isNotEmpty(), vm::borrar)
        }
        // Hoja con las cifras en vivo.
        Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .background(GColors.C2Bg.copy(alpha = 0.98f)).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .navigationBarsPadding().padding(start = 20.dp, end = 20.dp, top = 10.dp, bottom = 14.dp).testTag("hoja-dibujo"),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Box(Modifier.align(Alignment.CenterHorizontally).width(36.dp).height(4.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.2f)))
            if (puntos.size < 2) {
                Text("¿DÓNDE EMPIEZA?", style = GType.headlineMd.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic), color = Color.White)
                Text("Toca el mapa en la salida y luego cada giro, en orden. La distancia y la subida se calculan mientras trazas.", style = GType.bodySm, color = GColors.C2Muted)
                if (empezarAqui != null) Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2S2).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(20.dp))
                        .clickable(enabled = puntos.isEmpty(), role = Role.Button, onClick = empezarAqui).padding(horizontal = 16.dp, vertical = 12.dp).testTag("empezar-aqui"),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Filled.MyLocation, null, tint = GColors.C2Cielo)
                    Spacer(Modifier.width(12.dp))
                    Column {
                        Text("Empezar donde estoy", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = Color.White)
                        Text("Pone la salida en tu ubicación", style = GType.bodySm, color = GColors.C2Muted)
                    }
                }
            } else {
                Row(verticalAlignment = Alignment.Bottom) {
                    Column(Modifier.weight(1f)) {
                        Text("DISTANCIA", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Muted)
                        Row(verticalAlignment = Alignment.Bottom) {
                            Text("%.2f".fmt(e.km).replace('.', ','), style = GType.headlineXl.copy(fontWeight = FontWeight.Black), color = Color.White, modifier = Modifier.testTag("km-dibujados"))
                            Text(" km", style = GType.labelLg, color = GColors.C2Muted, modifier = Modifier.padding(bottom = 6.dp))
                        }
                    }
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        CifraPequena("Subida", "+${e.subidaM} m", GColors.C2Cielo)
                        CifraPequena(if (ritmoSegKm != null) "A tu ritmo" else "A 6:00 /km", "≈ ${minutosARitmo(e.km, ritmoSegKm)} min", GColors.C2Menta, "minutos-dibujo")
                    }
                }
                PerfilAlturas(e.alturas, Modifier.fillMaxWidth().height(40.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ChipAccion(Icons.Filled.Replay, "Volver a la salida", vm::cerrarVuelta)
                    ChipAccion(Icons.Filled.SyncAlt, "Ida y vuelta", vm::idaYVuelta)
                }
            }
            BotonGrandeC2(
                "Siguiente: detalles", { vm.siguiente(onAviso) }, tag = "siguiente-dibujo",
                icono = { Icon(Icons.AutoMirrored.Filled.ArrowForward, null, tint = GColors.TextPrimary) },
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun PasoDetalles(e: DibujoRuta, vm: DibujarRutaViewModel, ritmoSegKm: Int?, onAviso: (String) -> Unit, onCreada: (String) -> Unit) {
    var conDescripcion by remember { mutableStateOf(e.descripcion.isNotEmpty()) }
    Column(Modifier.fillMaxSize()) {
        Column(
            Modifier.weight(1f).verticalScroll(rememberScrollState()).statusBarsPadding().padding(start = 16.dp, end = 16.dp, top = 100.dp, bottom = 16.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp),
        ) {
            Column(Modifier.clip(RoundedCornerShape(22.dp)).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(22.dp)).padding(8.dp)) {
                Box(Modifier.fillMaxWidth().height(150.dp).clip(RoundedCornerShape(16.dp))) {
                    MiniTrazoC2(e.puntos, Modifier.fillMaxSize(), grosor = 4.dp)
                    Text(
                        "Cambiar trazo", style = GType.labelMd.copy(fontWeight = FontWeight.SemiBold), color = Color.White,
                        modifier = Modifier.padding(10.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.6f))
                            .clickable(role = Role.Button, onClick = vm::volverAlMapa).padding(horizontal = 12.dp, vertical = 5.dp),
                    )
                }
                Row(Modifier.padding(horizontal = 10.dp, vertical = 10.dp)) {
                    CifraPequena("Distancia", "%.2f km".fmt(e.km).replace('.', ','), Color.White, "km-dibujados", Modifier.weight(1f))
                    CifraPequena("Subida", "+${e.subidaM} m", GColors.C2Cielo, modifier = Modifier.weight(1f))
                    CifraPequena("A tu ritmo", "≈ ${minutosARitmo(e.km, ritmoSegKm)} min", GColors.C2Menta, modifier = Modifier.weight(1f))
                }
                PerfilAlturas(e.alturas, Modifier.fillMaxWidth().height(40.dp).padding(horizontal = 10.dp))
            }
            CampoTexto("Nombre", e.nombre, vm::nombre, "Vuelta Jipiro y Zamora")
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Rotulo("Dificultad")
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Dificultad.entries.forEach { d ->
                        val color = when (d) { Dificultad.Facil -> GColors.C2Menta; Dificultad.Moderado -> Color(0xFFFBBF24); Dificultad.Dificil -> Color(0xFFFB7185) }
                        val elegida = d == e.dificultad
                        Box(
                            Modifier.weight(1f).height(46.dp).clip(RoundedCornerShape(16.dp))
                                .background(if (elegida) color.copy(alpha = 0.15f) else GColors.C2S2)
                                .border(1.dp, if (elegida) color else Color.White.copy(alpha = 0.1f), RoundedCornerShape(16.dp))
                                .clickable(role = Role.RadioButton) { vm.dificultad(d) }.testTag("dificultad-${d.name}"),
                            contentAlignment = Alignment.Center,
                        ) { Text(if (d == Dificultad.Moderado) "Moderada" else d.etiqueta, style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = Color.White) }
                    }
                }
                if (e.dificultadElegida == null) Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(GColors.C2Menta.copy(alpha = 0.1f)).padding(horizontal = 12.dp, vertical = 8.dp).testTag("dificultad-sugerida"),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Filled.Check, null, tint = GColors.C2Menta, modifier = Modifier.size(17.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Sugerida por ${"%.1f".fmt(e.km).replace('.', ',')} km y ${e.subidaM} m de subida. Puedes cambiarla.", style = GType.bodySm.copy(fontWeight = FontWeight.SemiBold), color = GColors.C2Menta)
                }
            }
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Rotulo("Cómo es")
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    ETIQUETAS_RUTA.forEach { (k, v) -> Pastilla(v, k in e.etiquetas, { vm.alternarEtiqueta(k) }) }
                }
            }
            if (conDescripcion) CampoTexto("Descripción (opcional)", e.descripcion, vm::descripcion, "Por dónde pasa, si hay agua, buen horario…", lineas = 3)
            else Text(
                "Descripción (opcional) · Añadir", style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.C2Violeta,
                modifier = Modifier.clickable(role = Role.Button) { conDescripcion = true },
            )
        }
        Column(Modifier.fillMaxWidth().background(GColors.C2Bg).navigationBarsPadding().padding(horizontal = 16.dp, vertical = 12.dp)) {
            BotonGrandeC2(
                if (e.guardando) "Publicando…" else "Publicar ruta", { vm.publicar(onAviso, onCreada) }, enabled = !e.guardando, tag = "publicar-dibujada",
                icono = { Icon(Icons.Filled.CheckCircle, null, tint = GColors.TextPrimary) },
            )
        }
    }
}

@Composable
private fun Rotulo(texto: String) =
    Text(texto.uppercase(), style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Muted)

@Composable
private fun CifraPequena(etiqueta: String, valor: String, color: Color, tag: String? = null, modifier: Modifier = Modifier) {
    Column(modifier) {
        Text(etiqueta.uppercase(), style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Muted)
        Text(valor, style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = color, modifier = if (tag != null) Modifier.testTag(tag) else Modifier)
    }
}

@Composable
private fun BotonHerramienta(icono: ImageVector, descripcion: String, activo: Boolean, onClick: () -> Unit) {
    Box(
        Modifier.size(48.dp).clip(CircleShape).background(GColors.C2Card.copy(alpha = 0.95f)).border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape)
            .clickable(enabled = activo, role = Role.Button, onClick = onClick).semantics { contentDescription = descripcion },
        contentAlignment = Alignment.Center,
    ) { Icon(icono, null, tint = if (activo) Color.White else Color.White.copy(alpha = 0.3f)) }
}

@Composable
private fun ChipAccion(icono: ImageVector, texto: String, onClick: () -> Unit) {
    Row(
        Modifier.height(36.dp).clip(CircleShape).background(GColors.C2S2).border(1.dp, Color.White.copy(alpha = 0.1f), CircleShape)
            .clickable(role = Role.Button, onClick = onClick).padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icono, null, tint = GColors.C2Menta, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(6.dp))
        Text(texto, style = GType.labelMd.copy(fontWeight = FontWeight.SemiBold), color = Color.White)
    }
}

/** Perfil de altura pequeño del trazo (linea celeste con relleno suave). */
@Composable
private fun PerfilAlturas(alturas: List<Int>, modifier: Modifier) {
    Canvas(modifier.semantics { contentDescription = "Perfil de altura" }) {
        if (alturas.size < 2) {
            drawLine(Color.White.copy(alpha = 0.1f), Offset(0f, size.height - 1f), Offset(size.width, size.height - 1f), 1f)
            return@Canvas
        }
        val lo = alturas.min(); val hi = alturas.max()
        val rango = (hi - lo).coerceAtLeast(1).toFloat()
        val pts = alturas.mapIndexed { i, a -> Offset(i * size.width / (alturas.size - 1), size.height - (a - lo) / rango * size.height * 0.9f) }
        val linea = Path().apply { moveTo(pts[0].x, pts[0].y); pts.drop(1).forEach { lineTo(it.x, it.y) } }
        val relleno = Path().apply { addPath(linea); lineTo(size.width, size.height); lineTo(0f, size.height); close() }
        drawPath(relleno, Color(0xFF38BDF8).copy(alpha = 0.18f))
        drawPath(linea, Color(0xFF38BDF8), style = Stroke(1.5.dp.toPx()))
    }
}
