package com.gacelas.administracion.presentation

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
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
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.gacelas.administracion.domain.AdminRepositorio
import com.gacelas.administracion.domain.DIFICULTADES_RUTA
import com.gacelas.administracion.domain.PuntoGeo
import com.gacelas.administracion.domain.RutaAdmin
import com.gacelas.administracion.domain.coincideBusqueda
import com.gacelas.ui.theme.GType

private enum class FiltroRutas(val etiqueta: String) { Todas("Todas"), Oficiales("Oficiales"), Comunitarias("Comunitarias"), Archivadas("Archivadas") }

private fun FiltroRutas.incluye(r: RutaAdmin) = when (this) {
    FiltroRutas.Todas -> r.publica
    FiltroRutas.Oficiales -> r.publica && r.oficial
    FiltroRutas.Comunitarias -> r.publica && !r.oficial
    FiltroRutas.Archivadas -> !r.publica
}

private fun tonoDificultad(d: String) = when (d.lowercase()) {
    "fácil", "facil" -> Tono.Menta
    "difícil", "dificil" -> Tono.Peligro
    else -> Tono.Ambar
}

/**
 * Rutas como en el admin movil de la web: filtros en pastillas con su numero, cada ruta con su trazado
 * sobre el mapa y la ficha a pantalla completa con Editar, Archivar y Eliminar abajo.
 */
@Composable
fun RutasAdmin(repo: AdminRepositorio, onSalir: () -> Unit) {
    val vm = viewModel { RutasAdminViewModel(repo) }
    val carga by vm.estado.collectAsState()
    val mensaje by vm.mensaje.collectAsState()
    var busqueda by rememberSaveable { mutableStateOf("") }
    var pagina by rememberSaveable { mutableIntStateOf(0) }
    var filtro by rememberSaveable { mutableStateOf(FiltroRutas.Todas) }
    var ficha by rememberSaveable { mutableStateOf<String?>(null) }
    var editando by remember { mutableStateOf<RutaAdmin?>(null) }
    var confirmar by remember { mutableStateOf<RutaAdmin?>(null) }
    var pendiente by remember { mutableStateOf<Pendiente?>(null) }
    val todas = (carga as? Carga.Listo)?.datos.orEmpty().filter { it.id != pendiente?.id }
    val elegida = ficha?.let { id -> todas.firstOrNull { it.id == id } }
    if (elegida != null) {
        MarcoAdmin(elegida.nombre, { ficha = null }, mensaje, vm::limpiarMensaje, if (elegida.oficial) "Ruta oficial" else "Ruta comunitaria") {
            Box(Modifier.fillMaxWidth().height(260.dp).testTag("ficha-ruta")) { TrazadoEsc(elegida.trazado, Modifier.fillMaxSize(), elegida.nombre) }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                if (elegida.dificultad.isNotBlank()) ChipEsc(elegida.dificultad, tonoDificultad(elegida.dificultad))
                ChipEsc(if (elegida.publica) "Visible en la app" else "Archivada", if (elegida.publica) Tono.Menta else Tono.Neutro)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                KpiEsc("${kmTexto(elegida.distanciaKm)} km", "Distancia", Esc.Texto, Modifier.weight(1f))
                KpiEsc("+${elegida.desnivelM} m", "Desnivel", Esc.Texto, Modifier.weight(1f))
            }
            if (elegida.descripcion.isNotBlank()) Text(elegida.descripcion, style = GType.bodyMd, color = Esc.Texto)
            Row(Modifier.fillMaxWidth().padding(top = 6.dp), horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                BotonPastilla("Editar", blanco = true, Modifier.weight(1f).testTag("ficha-ruta-editar")) { editando = elegida }
                BotonPastilla(if (elegida.publica) "Archivar" else "Restaurar", blanco = false, Modifier.weight(1f).testTag("ficha-ruta-archivar")) { vm.archivar(elegida) }
                Box(
                    Modifier.size(50.dp).clip(RoundedCornerShape(50)).background(Esc.Peligro.copy(alpha = 0.14f))
                        .border(BorderStroke(1.dp, Esc.Peligro.copy(alpha = 0.5f)), RoundedCornerShape(50))
                        .clickable(role = Role.Button, onClickLabel = "Eliminar ruta") { confirmar = elegida }.testTag("ficha-ruta-eliminar"),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Filled.Delete, "Eliminar ruta", tint = Esc.Peligro) }
            }
        }
    } else {
        val oficiales = todas.count { it.publica && it.oficial }
        MarcoAdmin("Rutas", onSalir, mensaje, vm::limpiarMensaje, "Comunidad") {
            Text("${todas.count { it.publica }} rutas · $oficiales ${if (oficiales == 1) "oficial" else "oficiales"}", style = GType.bodyMd, color = Esc.Texto2)
            BotonEsc("Nueva ruta", { editando = RutaAdmin("", "", 0.0, DIFICULTADES_RUTA.first()) }, Modifier.fillMaxWidth().testTag("admin-nueva-ruta"))
            BarraDeshacer(pendiente, { pendiente = null }, { pendiente = null })
            FiltrosEsc(FiltroRutas.entries, filtro, { f -> "${f.etiqueta} ${todas.count { f.incluye(it) }}" }, { filtro = it; pagina = 0 })
            SegunCarga(carga, vm::recargar) { _ ->
                val lista = todas.filter { filtro.incluye(it) && coincideBusqueda(busqueda, it.nombre, it.dificultad, it.descripcion) }
                ListaCrud(lista, busqueda, { busqueda = it }, "Nombre o dificultad", pagina, { pagina = it }, "No hay rutas con ese criterio") { r ->
                    TarjetaRuta(r) { ficha = r.id }
                }
            }
        }
    }
    editando?.let { inicial -> EditorRuta(inicial, { vm.guardar(it); editando = null }, { editando = null }) }
    confirmar?.let { r ->
        Confirmar("Eliminar ruta", "Se eliminará \"${r.nombre}\" para todos. Podrás deshacerlo unos segundos.", "Eliminar", {
            pendiente = Pendiente(r.id, "Ruta eliminada") { vm.borrar(r) }
            confirmar = null
            ficha = null
        }) { confirmar = null }
    }
}

@Composable
private fun BotonPastilla(texto: String, blanco: Boolean, modifier: Modifier, onClick: () -> Unit) {
    Text(
        texto, style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = if (blanco) Color.Black else Esc.Texto, textAlign = TextAlign.Center,
        modifier = modifier.clip(RoundedCornerShape(50)).background(if (blanco) Color.White else Esc.Card)
            .border(BorderStroke(1.dp, if (blanco) Color.White else Esc.Borde), RoundedCornerShape(50))
            .clickable(role = Role.Button, onClick = onClick).padding(vertical = 14.dp),
    )
}

/** Tarjeta de ruta: el trazado sobre el mapa, oficial o comunitaria, dificultad, nombre y cifras. */
@Composable
private fun TarjetaRuta(r: RutaAdmin, onClick: () -> Unit) {
    val forma = RoundedCornerShape(22.dp)
    Box(
        Modifier.fillMaxWidth().height(170.dp).clip(forma).border(BorderStroke(1.dp, Esc.Borde), forma)
            .clickable(role = Role.Button, onClickLabel = "Abrir ${r.nombre}", onClick = onClick).testTag("admin-ruta-${r.id}"),
    ) {
        TrazadoEsc(r.trazado, Modifier.fillMaxSize(), r.nombre, redondeo = 22)
        Box(Modifier.fillMaxSize().background(Brush.verticalGradient(0.45f to Color.Transparent, 1f to Color.Black.copy(alpha = 0.85f))))
        Text(
            if (r.oficial) "OFICIAL" else "COMUNITARIA", style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.ExtraBold), color = Color.Black,
            modifier = Modifier.align(Alignment.TopStart).padding(10.dp).clip(RoundedCornerShape(50)).background(Color.White).padding(horizontal = 9.dp, vertical = 3.dp),
        )
        Row(Modifier.align(Alignment.TopEnd).padding(10.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            if (!r.publica) ChipEsc("Archivada", Tono.Neutro)
            if (r.dificultad.isNotBlank()) ChipEsc(r.dificultad, tonoDificultad(r.dificultad))
        }
        Column(Modifier.align(Alignment.BottomStart).padding(12.dp)) {
            Text(r.nombre, style = GType.bodyMd.copy(fontSize = 17.sp, fontWeight = FontWeight.ExtraBold), color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text("${kmTexto(r.distanciaKm)} km · +${r.desnivelM} m", style = GType.bodySm, color = Color.White.copy(alpha = 0.8f))
        }
    }
}

/** Trazado de la ruta sobre un mapa esquematico (cuadricula), con la salida en verde y la llegada en violeta. */
@Composable
internal fun TrazadoEsc(puntos: List<PuntoGeo>, modifier: Modifier, nombre: String, redondeo: Int = 22) {
    val fondo1 = Esc.CardAlta
    val fondo2 = Esc.Card
    val lineas = Esc.Borde
    val violeta = Color(0xFFC084FC)
    val menta = Esc.Menta
    Canvas(
        modifier.clip(RoundedCornerShape(redondeo.dp)).background(Brush.verticalGradient(listOf(fondo1, fondo2)))
            .semantics { contentDescription = if (puntos.size > 1) "Trazado de $nombre" else "$nombre sin trazado" },
    ) {
        for (i in 1..6) drawLine(lineas, Offset(size.width * i / 7f, 0f), Offset(size.width * i / 7f, size.height), 1.5f)
        for (i in 1..4) drawLine(lineas, Offset(0f, size.height * i / 5f), Offset(size.width, size.height * i / 5f), 1.5f)
        if (puntos.size < 2) return@Canvas
        val minLat = puntos.minOf { it.lat }; val maxLat = puntos.maxOf { it.lat }
        val minLng = puntos.minOf { it.lng }; val maxLng = puntos.maxOf { it.lng }
        val margen = 0.16f
        val w = size.width * (1 - 2 * margen); val h = size.height * (1 - 2 * margen)
        val escala = minOf(w / (maxLng - minLng).coerceAtLeast(1e-9).toFloat(), h / (maxLat - minLat).coerceAtLeast(1e-9).toFloat())
        val ox = (size.width - (maxLng - minLng).toFloat() * escala) / 2
        val oy = (size.height - (maxLat - minLat).toFloat() * escala) / 2
        fun xy(p: PuntoGeo) = Offset(ox + (p.lng - minLng).toFloat() * escala, oy + (maxLat - p.lat).toFloat() * escala)
        val camino = Path().apply {
            moveTo(xy(puntos.first()).x, xy(puntos.first()).y)
            puntos.drop(1).forEach { val o = xy(it); lineTo(o.x, o.y) }
        }
        drawPath(camino, violeta.copy(alpha = 0.3f), style = Stroke(14f, cap = StrokeCap.Round, join = StrokeJoin.Round))
        drawPath(camino, violeta, style = Stroke(6f, cap = StrokeCap.Round, join = StrokeJoin.Round))
        drawCircle(menta, 9f, xy(puntos.first()))
        drawCircle(Color.White, 9f, xy(puntos.last()))
        drawCircle(violeta, 6f, xy(puntos.last()))
    }
}
