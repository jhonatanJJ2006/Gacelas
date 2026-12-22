package com.gacelas.administracion.presentation

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.ReceiptLong
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.gacelas.administracion.domain.AdminRepositorio
import com.gacelas.administracion.domain.ComprobanteAdmin
import com.gacelas.administracion.domain.EventoAdmin
import com.gacelas.administracion.domain.coincideBusqueda
import com.gacelas.administracion.domain.pagosPorEvento
import com.gacelas.ui.components.PortadaC2
import com.gacelas.ui.theme.GType
import kotlinx.datetime.Instant
import kotlinx.datetime.toLocalDateTime

private enum class FiltroEventos(val etiqueta: String) { Proximos("Próximos"), Borradores("Borradores"), Finalizados("Finalizados"), Todos("Todos") }

private fun FiltroEventos.incluye(e: EventoAdmin, ahora: Instant) = when (this) {
    FiltroEventos.Proximos -> e.publicado && !eventoPasado(e, ahora)
    FiltroEventos.Borradores -> !e.publicado
    FiltroEventos.Finalizados -> e.publicado && eventoPasado(e, ahora)
    FiltroEventos.Todos -> true
}

/**
 * Eventos como en el admin movil de la web: filtros con su numero, franja de pagos por revisar arriba,
 * portadas con fecha, estado y precio, y la ficha a pantalla completa con Editar y Publicar a la mano.
 */
@Composable
fun EventosAdmin(repo: AdminRepositorio, onSalir: () -> Unit, pagosAlEntrar: Boolean = false, onPagosVistos: () -> Unit = {}) {
    val vm = viewModel { EventosAdminViewModel(repo) }
    val carga by vm.estado.collectAsState()
    val mensaje by vm.mensaje.collectAsState()
    var busqueda by rememberSaveable { mutableStateOf("") }
    var pagina by rememberSaveable { mutableIntStateOf(0) }
    var filtro by rememberSaveable { mutableStateOf(FiltroEventos.Proximos) }
    var editando by remember { mutableStateOf<EventoAdmin?>(null) }
    var ficha by rememberSaveable { mutableStateOf<String?>(null) }
    var viendoComprobantes by rememberSaveable { mutableStateOf(pagosAlEntrar) }
    // Pagos por revisar de cada evento; si no se pueden leer, la franja no sale (nada inventado).
    val pagos by produceState<List<ComprobanteAdmin>>(emptyList(), repo, viendoComprobantes) {
        value = try { repo.comprobantes("pendiente") } catch (e: kotlinx.coroutines.CancellationException) { throw e } catch (_: Exception) { emptyList() }
    }
    if (viendoComprobantes) return ComprobantesAdmin(repo) { viendoComprobantes = false; onPagosVistos() }
    val ahora = LocalAhoraAdmin.current()
    val todos = (carga as? Carga.Listo)?.datos.orEmpty()
    val porEvento = pagosPorEvento(pagos)
    val elegido = ficha?.let { id -> todos.firstOrNull { it.id == id } }
    if (elegido != null) {
        FichaEvento(elegido, porEvento[elegido.id] ?: 0, mensaje, vm::limpiarMensaje, { ficha = null }, { editando = elegido }, { vm.publicar(elegido) }) { viendoComprobantes = true }
    } else {
        val proximos = todos.count { FiltroEventos.Proximos.incluye(it, ahora) }
        MarcoAdmin("Eventos", onSalir, mensaje, vm::limpiarMensaje, "Comunidad") {
            Text(
                "$proximos ${if (proximos == 1) "próximo" else "próximos"} · ${pagos.size} ${if (pagos.size == 1) "pago" else "pagos"} por revisar",
                style = GType.bodyMd, color = Esc.Texto2,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                BotonEsc("Nuevo evento", { editando = EventoAdmin(null, "") }, Modifier.weight(1f).testTag("admin-nuevo-evento"))
                BotonEsc("Pagos", { viendoComprobantes = true }, Modifier.weight(1f).testTag("admin-comprobantes"), TipoBoton.Secundario)
            }
            FiltrosEsc(FiltroEventos.entries, filtro, { f -> "${f.etiqueta} ${todos.count { f.incluye(it, ahora) }}" }, { filtro = it; pagina = 0 })
            if (pagos.isNotEmpty()) FranjaPagos(pagos) { viendoComprobantes = true }
            SegunCarga(carga, vm::recargar) { lista0 ->
                val lista = ordenarEventos(lista0, ahora).filter { filtro.incluye(it, ahora) && coincideBusqueda(busqueda, it.titulo, it.lugar) }
                ListaCrud(lista, busqueda, { busqueda = it }, "Título o lugar", pagina, { pagina = it }, "No hay eventos con ese criterio") { e ->
                    TarjetaEvento(e, porEvento[e.id] ?: 0, ahora) { ficha = e.id }
                }
            }
        }
    }
    editando?.let { e -> EditorEvento(e, { vm.guardar(it); editando = null }, { editando = null }) }
}

/** Franja ambar con los comprobantes por revisar del evento que mas tiene. */
@Composable
private fun FranjaPagos(pagos: List<ComprobanteAdmin>, onClick: () -> Unit) {
    val forma = RoundedCornerShape(18.dp)
    val evento = pagos.groupBy { it.evento }.maxByOrNull { it.value.size }?.key.orEmpty()
    Row(
        Modifier.fillMaxWidth().clip(forma).background(Color(0x33B45309)).border(BorderStroke(1.dp, Esc.Ambar.copy(alpha = 0.5f)), forma)
            .clickable(role = Role.Button, onClick = onClick).padding(12.dp).testTag("franja-pagos"),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(Esc.Ambar.copy(alpha = 0.18f)), contentAlignment = Alignment.Center) {
            Icon(Icons.AutoMirrored.Filled.ReceiptLong, null, tint = Esc.Ambar)
        }
        Column(Modifier.weight(1f)) {
            Text("PAGOS POR REVISAR", style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 1.sp), color = Esc.Ambar)
            Text(
                "${pagos.size} ${if (pagos.size == 1) "comprobante" else "comprobantes"}${if (evento.isNotBlank()) " · $evento" else ""}",
                style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto, maxLines = 1, overflow = TextOverflow.Ellipsis,
            )
        }
        Icon(Icons.AutoMirrored.Filled.ArrowForward, "Revisar pagos", tint = Esc.Texto)
    }
}

private val DIAS = listOf("LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM")

/** Portada a todo el ancho: fecha arriba a la izquierda, estado y pagos a la derecha, titulo y precio abajo. */
@Composable
private fun TarjetaEvento(e: EventoAdmin, pagos: Int, ahora: Instant, onClick: () -> Unit) {
    val f = msDe(e.iniciaEn)?.let { Instant.fromEpochMilliseconds(it).toLocalDateTime(ZONA_LOJA) }
    val forma = RoundedCornerShape(22.dp)
    Box(
        Modifier.fillMaxWidth().height(220.dp).clip(forma).border(BorderStroke(1.dp, Esc.Borde), forma)
            .clickable(role = Role.Button, onClickLabel = "Abrir ${e.titulo}", onClick = onClick).testTag("admin-evento-${e.id}"),
    ) {
        PortadaC2(e.portadaUrl, e.titulo, Modifier.fillMaxSize(), alto = 220.dp, forma = forma, velo = false)
        Box(Modifier.fillMaxSize().background(Brush.verticalGradient(0.3f to Color.Transparent, 1f to Color.Black.copy(alpha = 0.92f))))
        if (f != null) BloqueFecha(DIAS[f.dayOfWeek.ordinal], f.dayOfMonth.toString(), Modifier.align(Alignment.TopStart).padding(12.dp))
        Column(Modifier.align(Alignment.TopEnd).padding(12.dp), horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(6.dp)) {
            when {
                eventoPasado(e, ahora) -> ChipEsc("Finalizado", Tono.Neutro)
                e.publicado -> ChipEsc("Publicado", Tono.Menta)
                else -> ChipEsc("Borrador", Tono.Ambar)
            }
            if (e.oficial) ChipEsc("Gacelas oficial", Tono.Violeta)
            if (pagos > 0) Precio("$pagos ${if (pagos == 1) "pago" else "pagos"}")
        }
        Column(Modifier.align(Alignment.BottomStart).padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(e.titulo.uppercase(), style = GType.headlineXl.copy(fontStyle = null, fontSize = 24.sp, lineHeight = 25.sp, fontWeight = FontWeight.Normal), color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(listOfNotNull(f?.let { hhmm(it.hour, it.minute) }, e.lugar.ifBlank { null }).joinToString(" · "), style = GType.bodySm, color = Color.White.copy(alpha = 0.8f), maxLines = 1)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                if (e.esPagado) Precio(precioAdmin(e.precio, e.moneda)) else ChipEsc("Gratis", Tono.Menta)
                if (e.distanciaKm > 0) Text("${kmTexto(e.distanciaKm)} km", style = GType.bodySm, color = Color.White.copy(alpha = 0.8f))
            }
        }
    }
}

private fun hhmm(h: Int, m: Int) = "${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}"

@Composable
private fun BloqueFecha(dia: String, numero: String, modifier: Modifier) {
    Column(
        modifier.clip(RoundedCornerShape(10.dp)).background(Color.Black.copy(alpha = 0.55f)).border(BorderStroke(1.dp, Color.White.copy(alpha = 0.15f)), RoundedCornerShape(10.dp))
            .padding(horizontal = 8.dp, vertical = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(dia, style = GType.labelMd.copy(fontSize = 9.sp, fontWeight = FontWeight.Bold), color = Color(0xFFDDD6FE))
        Text(numero, style = GType.headlineXl.copy(fontStyle = null, fontSize = 22.sp, lineHeight = 24.sp, fontWeight = FontWeight.Normal), color = Color.White)
    }
}

@Composable
private fun Precio(texto: String) {
    Text(texto, style = GType.labelMd.copy(fontSize = 11.sp, fontWeight = FontWeight.Bold), color = Color.Black,
        modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0xFFFCD34D)).padding(horizontal = 9.dp, vertical = 3.dp))
}

/** Ficha del evento a pantalla completa: portada, cifras, pagos por revisar y Editar o Publicar abajo. */
@Composable
private fun FichaEvento(
    e: EventoAdmin,
    pagos: Int,
    mensaje: String?,
    onMensajeVisto: () -> Unit,
    onVolver: () -> Unit,
    onEditar: () -> Unit,
    onPublicar: () -> Unit,
    onPagos: () -> Unit,
) {
    val ahora = LocalAhoraAdmin.current()
    val f = msDe(e.iniciaEn)?.let { Instant.fromEpochMilliseconds(it).toLocalDateTime(ZONA_LOJA) }
    MarcoAdmin(e.titulo, onVolver, mensaje, onMensajeVisto, "Evento") {
        Box(Modifier.fillMaxWidth().height(240.dp).clip(RoundedCornerShape(22.dp)).testTag("ficha-evento")) {
            PortadaC2(e.portadaUrl, e.titulo, Modifier.fillMaxSize(), alto = 240.dp, forma = RoundedCornerShape(22.dp), velo = false)
            Box(Modifier.fillMaxSize().background(Brush.verticalGradient(0.4f to Color.Transparent, 1f to Color.Black.copy(alpha = 0.9f))))
            IconButton(onClick = onVolver, modifier = Modifier.align(Alignment.TopStart).padding(6.dp).clip(RoundedCornerShape(50)).background(Color.Black.copy(alpha = 0.45f))) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, "Volver a eventos", tint = Color.White)
            }
            Row(Modifier.align(Alignment.BottomStart).padding(14.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                if (f != null) BloqueFecha(DIAS[f.dayOfWeek.ordinal], f.dayOfMonth.toString(), Modifier)
                when {
                    eventoPasado(e, ahora) -> ChipEsc("Finalizado", Tono.Neutro)
                    e.publicado -> ChipEsc("Publicado", Tono.Menta)
                    else -> ChipEsc("Borrador", Tono.Ambar)
                }
                if (e.esPagado) Precio(precioAdmin(e.precio, e.moneda))
            }
        }
        Text(listOfNotNull(f?.let { "${it.dayOfMonth}/${it.monthNumber} · ${hhmm(it.hour, it.minute)}" }, e.lugar.ifBlank { null }).joinToString(" · "), style = GType.bodyMd, color = Esc.Texto2)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            KpiEsc(if (e.distanciaKm > 0) "${kmTexto(e.distanciaKm)} km" else "-", "Distancia", Esc.Texto, Modifier.weight(1f))
            KpiEsc(if (e.esPagado) precioAdmin(e.precio, e.moneda) else "Gratis", "Precio", Esc.Ambar, Modifier.weight(1f))
            KpiEsc(pagos.toString(), "Pagos por revisar", Esc.Violeta, Modifier.weight(1f))
        }
        if (pagos > 0) {
            val forma = RoundedCornerShape(18.dp)
            Row(
                Modifier.fillMaxWidth().clip(forma).background(Color(0x33B45309)).border(BorderStroke(1.dp, Esc.Ambar.copy(alpha = 0.5f)), forma).padding(12.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Column(Modifier.weight(1f)) {
                    Text("$pagos ${if (pagos == 1) "pago" else "pagos"} por revisar", style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto)
                    Text("Comprobantes de transferencia", style = GType.bodySm, color = Esc.Texto2)
                }
                BotonEsc("Revisar", onPagos, Modifier.testTag("ficha-revisar-pagos"))
            }
        }
        if (e.descripcion.isNotBlank()) Text(e.descripcion, style = GType.bodyMd, color = Esc.Texto)
        if (e.oficial) ChipEsc("Evento oficial de Gacelas", Tono.Violeta)
        Row(Modifier.fillMaxWidth().padding(top = 6.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(
                "Editar", style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Color.Black,
                modifier = Modifier.weight(1f).clip(RoundedCornerShape(50)).background(Color.White).clickable(role = Role.Button, onClick = onEditar)
                    .padding(vertical = 14.dp).testTag("ficha-editar"),
                textAlign = androidx.compose.ui.text.style.TextAlign.Center,
            )
            Text(
                if (e.publicado) "Despublicar" else "Publicar", style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto,
                modifier = Modifier.weight(1f).clip(RoundedCornerShape(50)).background(Esc.Card).border(BorderStroke(1.dp, Esc.Borde), RoundedCornerShape(50))
                    .clickable(role = Role.Button, onClick = onPublicar).padding(vertical = 14.dp).testTag("ficha-publicar"),
                textAlign = androidx.compose.ui.text.style.TextAlign.Center,
            )
        }
    }
}
