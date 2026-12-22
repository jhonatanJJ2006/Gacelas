package com.gacelas.perfil

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.MoreHoriz
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Icon
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.gacelas.actividad.domain.modelo.Carrera
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearMs
import com.gacelas.tracking.formatearRitmo
import com.gacelas.ui.ajustesState
import com.gacelas.ui.carrerasState
import com.gacelas.ui.components.BotonSecundario
import com.gacelas.ui.components.EncabezadoAtras
import com.gacelas.ui.components.MapaGacelas
import com.gacelas.ui.components.Metrica
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.components.aLatLng
import com.gacelas.ui.contenedor
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import com.gacelas.ui.movimiento.entradaEscalonada

/**
 * Detalle de una carrera guardada con el diseño del Resumen de llegada (igual que la web):
 * mapa por ritmo, cifras grandes, parciales y desnivel; abajo Comparar, compartir y mas.
 * DetalleCarreraContenido (compartido) sigue sirviendo a iOS.
 */
@Composable
fun DetalleCarreraScreen(id: String, onAtras: () -> Unit, onComparar: () -> Unit = {}) {
    val contenedorVm = contenedor()
    val vm = androidx.lifecycle.viewmodel.compose.viewModel(key = "detalle-$id") { contenedorVm.detalleCarreraViewModel(id) }
    val estado by vm.estado.collectAsState()
    val c: Carrera? = estado.carrera
    val ajustes by ajustesState()
    val perfil by com.gacelas.ui.sesionState()
    val m = ajustes.unidadesMetricas
    val context = androidx.compose.ui.platform.LocalContext.current
    val todas = carrerasState().value
    var confirmar by remember { mutableStateOf(false) }
    var menu by remember { mutableStateOf(false) }
    var compartiendo by remember { mutableStateOf(false) }
    var vista3d by remember { mutableStateOf(false) }
    var kmElegido by remember { mutableStateOf<Int?>(null) }
    if (c == null) {
        Column(Modifier.fillMaxSize().background(GColors.C2Bg).testTag("detalle-carrera")) {
            EncabezadoAtras("Carrera", onAtras)
            Text("Esta carrera ya no está.", style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.padding(16.dp))
        }
        return
    }
    val kms = remember(c) { com.gacelas.actividad.domain.reglas.ResumenCarrera.kilometros(c.parciales, c.puntos) }
    val elev = remember(c) { com.gacelas.actividad.domain.reglas.ResumenCarrera.elevacion(c.puntos) }
    // Marca de ese dia: frente a las carreras anteriores a esta.
    val record = remember(c, todas) { com.gacelas.actividad.domain.reglas.EstadisticasPerfil.nuevoRecord(todas.filter { it.inicioMs < c.inicioMs }, c) }
    val kmVisto = kms.firstOrNull { it.numero == kmElegido }
    val fecha = remember(c.inicioMs) { SimpleDateFormat("EEEE d MMM · HH:mm", Locale("es", "EC")).format(Date(c.inicioMs)).replaceFirstChar { it.uppercase() } }
    val lugar = perfil?.ubicacion?.trim().orEmpty()
    val cifra = androidx.compose.ui.text.TextStyle(fontFamily = com.gacelas.ui.theme.SpaceGrotesk, fontSize = 30.sp)
    Box(Modifier.fillMaxSize().background(GColors.C2Bg).testTag("detalle-carrera")) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(bottom = 100.dp).navigationBarsPadding(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(Modifier.fillMaxWidth().height(470.dp).testTag("detalle-carrera-mapa")) {
                val resaltado = remember(kmElegido, kms) { kmElegido?.let { com.gacelas.actividad.domain.reglas.ResumenCarrera.puntosDelKm(c.puntos, kms, it) }.orEmpty() }
                if (c.puntos.size >= 2) MapaGacelas(
                    c.puntos.aLatLng(), Modifier.fillMaxSize(), controles = false, seguir = vista3d, modo3d = vista3d, plan = resaltado.aLatLng(),
                    paddingEncuadre = com.gacelas.mapa.EncuadreMapa.paddingDp(androidx.compose.ui.platform.LocalDensity.current.density, arriba = 76f, abajo = 240f, izquierda = 28f, derecha = 28f),
                ) {
                    Box(Modifier.fillMaxSize().graphicsLayer { if (vista3d) { rotationX = 38f; cameraDistance = 12f * density } }) {
                        com.gacelas.ui.components.MapaEsquemaC2(emptyList(), Modifier.fillMaxSize())
                        com.gacelas.correr.TrazadoResumenC2(c.puntos, kms, kmElegido, Modifier.fillMaxSize(), margenArribaDp = 70f, margenAbajoDp = 230f)
                    }
                } else com.gacelas.ui.components.MapaEsquemaC2(emptyList(), Modifier.fillMaxSize())
                Box(Modifier.fillMaxWidth().height(300.dp).align(Alignment.BottomCenter).background(Brush.verticalGradient(listOf(Color.Transparent, GColors.C2Bg.copy(alpha = 0.92f), GColors.C2Bg))))
                Box(Modifier.fillMaxWidth().height(110.dp).background(Brush.verticalGradient(listOf(Color(0x99000000), Color.Transparent))))
                Column(Modifier.fillMaxWidth().statusBarsPadding().padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        com.gacelas.ui.components.BotonVolverMapa(onAtras)
                        Spacer(Modifier.weight(1f))
                        if (c.puntos.size >= 2) Box(
                            Modifier.height(42.dp).width(60.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.45f)).border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape)
                                .clickable(onClickLabel = if (vista3d) "Ver en 2D" else "Ver en 3D") { vista3d = !vista3d }.testTag("detalle-3d"),
                            contentAlignment = Alignment.Center,
                        ) { Text(if (vista3d) "2D" else "3D", style = GType.labelLg, color = Color.White) }
                    }
                    if (kms.size >= 2) com.gacelas.correr.LeyendaRitmoC2()
                }
                Column(Modifier.align(Alignment.BottomStart).fillMaxWidth().padding(horizontal = 16.dp).entradaEscalonada(0), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    record?.let {
                        Text(
                            "★ Récord en ${it.etiqueta}", style = GType.labelMd, color = Color(0xFF3C2400),
                            modifier = Modifier.clip(CircleShape).background(com.gacelas.ui.components.Tablero.Ambar).padding(horizontal = 10.dp, vertical = 4.dp).testTag("record-carrera"),
                        )
                    }
                    Text(c.titulo.uppercase(), style = GType.headlineLg.copy(fontSize = 32.sp, lineHeight = 34.sp, fontStyle = androidx.compose.ui.text.font.FontStyle.Normal), color = GColors.TextPrimary, maxLines = 2)
                    Text(fecha + if (lugar.isNotBlank()) " · $lugar" else "", style = GType.bodySm, color = GColors.TextPrimary.copy(alpha = 0.7f))
                    Row(Modifier.fillMaxWidth().padding(top = 8.dp, bottom = 6.dp).testTag("cifras-carrera"), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.Top) {
                        Column(Modifier.weight(1f)) {
                            Etiqueta("Distancia")
                            Row(verticalAlignment = Alignment.Bottom) {
                                Text(Unidades.texto(c.distanciaKm, m).replace('.', ','), style = androidx.compose.ui.text.TextStyle(fontFamily = com.gacelas.ui.theme.SpaceGrotesk, fontSize = 64.sp, lineHeight = 64.sp), color = GColors.TextPrimary)
                                Text(" ${Unidades.etiquetaDistancia(m)}", style = GType.labelLg, color = GColors.C2Muted, modifier = Modifier.padding(bottom = 8.dp))
                            }
                        }
                        Column(Modifier.width(130.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Column {
                                Etiqueta("Ritmo")
                                Row(verticalAlignment = Alignment.Bottom) {
                                    Text(formatearRitmo(Unidades.ritmo(c.ritmoSegKm, m)), style = cifra, color = GColors.C2Menta, maxLines = 1)
                                    Text(" ${Unidades.etiquetaRitmo(m)}", style = GType.labelMd.copy(fontSize = 11.sp), color = GColors.C2Muted, maxLines = 1, modifier = Modifier.padding(bottom = 4.dp))
                                }
                            }
                            Column {
                                Etiqueta("Tiempo")
                                Text(if (c.segundos < 3600) formatearMs(c.segundos) else com.gacelas.tracking.formatearHms(c.segundos), style = cifra, color = GColors.TextPrimary, maxLines = 1)
                            }
                        }
                    }
                }
            }
            Column(Modifier.padding(horizontal = 14.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Box(Modifier.entradaEscalonada(1)) { FrentePromedio(c, todas, m) }
                if (kmVisto != null) com.gacelas.correr.DetalleKmC2(kmVisto, c.ritmoSegKm, m)
                if (kms.isNotEmpty()) Box(Modifier.entradaEscalonada(2)) { com.gacelas.correr.TablaParcialesC2(kms, kmElegido, m, { kmElegido = it }) }
                if (elev != null) Box(Modifier.entradaEscalonada(3)) { com.gacelas.correr.PerfilAlturaC2(c.puntos, kms, elev, kmElegido, { kmElegido = it }) }
                if (kms.isEmpty() && c.parciales.isNotEmpty()) Tarjeta {
                    Text("Vueltas", style = GType.titleMd, color = GColors.TextPrimary)
                    c.parciales.forEach { p ->
                        Row(Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
                            Text(if (p.manual) "Vuelta ${p.numero}" else "Km ${p.numero}", style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.weight(1f))
                            Text(formatearMs(p.segundos), style = GType.labelLg, color = GColors.TextPrimary)
                        }
                    }
                }
                if (c.nota.isNotBlank()) Tarjeta { Text(c.nota, style = GType.bodyMd, color = GColors.TextPrimary) }
                Text(if (c.publica) "Pública" else "Privada", style = GType.bodySm, color = GColors.C2Muted)
            }
        }
        // Barra fija: Comparar, compartir y mas opciones (TCX y eliminar).
        Row(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().background(GColors.C2Bg).navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 10.dp).testTag("barra-detalle-carrera"),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                Modifier.weight(1f).height(56.dp).clip(CircleShape).background(Brush.horizontalGradient(listOf(GColors.C2Morado, Color(0xFFD946EF))))
                    .clickable { CarreraAComparar.id = c.id; onComparar() }.testTag("comparar-carrera"),
                horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.BarChart, null, tint = Color.White)
                Text("  Comparar", style = GType.labelLg, color = Color.White)
            }
            BotonRedondo(Icons.Filled.Share, "Compartir carrera") { compartiendo = true }
            Box {
                BotonRedondo(Icons.Filled.MoreHoriz, "Más opciones") { menu = true }
                androidx.compose.material3.DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                    if (c.puntos.isNotEmpty()) androidx.compose.material3.DropdownMenuItem(
                        text = { Text("Descargar TCX") }, leadingIcon = { Icon(Icons.Filled.Download, null) },
                        onClick = { menu = false; compartirTcx(context, c) }, modifier = Modifier.testTag("descargar-tcx"),
                    )
                    androidx.compose.material3.DropdownMenuItem(
                        text = { Text("Eliminar carrera", color = GColors.PeligroTexto) }, leadingIcon = { Icon(Icons.Filled.Delete, null, tint = GColors.PeligroTexto) },
                        onClick = { menu = false; confirmar = true },
                    )
                }
            }
        }
    }
    if (compartiendo) com.gacelas.compartir.CompartirDialogo(
        com.gacelas.compartir.DatosCompartir(
            com.gacelas.compartir.DatosCompartir.Tipo.Carrera, c.titulo, c.puntos.map { it.lat to it.lng }, c.distanciaKm,
            segundos = c.segundos, ritmoSegKm = c.ritmoSegKm, desnivelM = c.desnivelM, fechaMs = c.inicioMs, recordLabel = record?.etiqueta,
        ),
    ) { compartiendo = false }
    if (confirmar) com.gacelas.ui.components.DialogoC2(
        onDismissRequest = { confirmar = false },
        title = { Text("¿Eliminar esta carrera?") },
        text = { Text("Se quita de tu historial y de tu cuenta. No se puede deshacer.") },
        confirmButton = { com.gacelas.ui.components.BotonModalC2("Eliminar", { confirmar = false; vm.eliminar(); onAtras() }, peligro = true) },
        dismissButton = { com.gacelas.ui.components.BotonModalC2("Cancelar", { confirmar = false }, secundario = true) },
    )
}

/** Carrera que Comparar abre como "Carrera A" al venir del detalle. */
object CarreraAComparar { var id: String? = null }

@Composable
private fun Etiqueta(texto: String) = Text(texto.uppercase(), style = GType.labelMd.copy(fontSize = 10.5.sp, letterSpacing = 1.sp), color = GColors.C2Muted)

@Composable
private fun BotonRedondo(icono: androidx.compose.ui.graphics.vector.ImageVector, descripcion: String, onClick: () -> Unit) = Box(
    Modifier.size(56.dp).clip(CircleShape).background(GColors.C2Card).border(1.dp, GColors.TextPrimary.copy(alpha = 0.1f), CircleShape)
        .clickable(onClickLabel = descripcion, onClick = onClick).semantics { contentDescription = descripcion },
    contentAlignment = Alignment.Center,
) { Icon(icono, null, tint = GColors.TextPrimary) }

/** "Frente a tu promedio" (misma regla que la web y que DetalleCarreraContenido). */
@Composable
private fun FrentePromedio(c: Carrera, todas: List<Carrera>, m: Boolean) {
    val filas = com.gacelas.actividad.domain.reglas.Comparativa.conPromedio(c, todas) ?: return
    Tarjeta(Modifier.testTag("frente-promedio")) {
        Text("Frente a tu promedio", style = GType.titleMd, color = GColors.TextPrimary)
        Text("Comparada con tus últimas carreras", style = GType.bodySm, color = GColors.TextSecondary)
        filas.forEach { f ->
            val (nombre, valor, prom) = when (f.clave) {
                com.gacelas.actividad.domain.reglas.FilaComparativa.Clave.Distancia -> Triple("Distancia", Unidades.texto(f.valor, m), Unidades.texto(f.promedio, m))
                com.gacelas.actividad.domain.reglas.FilaComparativa.Clave.Ritmo -> Triple("Ritmo", formatearRitmo(Unidades.ritmo(f.valor.toInt(), m)), formatearRitmo(Unidades.ritmo(f.promedio.toInt(), m)))
                com.gacelas.actividad.domain.reglas.FilaComparativa.Clave.Desnivel -> Triple("Desnivel", "${f.valor.toInt()} m", "${f.promedio.toInt()} m")
            }
            Row(Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
                Column(Modifier.weight(1f)) {
                    Text(nombre, style = GType.bodyMd, color = GColors.TextPrimary)
                    Text("Hoy $valor · promedio $prom", style = GType.bodySm, color = GColors.TextSecondary)
                }
                Text(
                    (if (f.mejora > 0) "+" else "") + f.mejora + "%", style = GType.labelLg,
                    color = if (f.mejora > 0) GColors.C2Menta else if (f.mejora < 0) GColors.Rosa else GColors.TextSecondary,
                )
            }
        }
    }
}
