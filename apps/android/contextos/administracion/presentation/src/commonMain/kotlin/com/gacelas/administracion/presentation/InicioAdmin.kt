package com.gacelas.administracion.presentation

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.ReceiptLong
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.gacelas.administracion.domain.AdminRepositorio
import com.gacelas.administracion.domain.AlertaSos
import com.gacelas.administracion.domain.ComprobanteAdmin
import com.gacelas.administracion.domain.DiaEstadistica
import com.gacelas.administracion.domain.EventoAdmin
import com.gacelas.administracion.domain.MedidaSemana
import com.gacelas.administracion.domain.Prioridad
import com.gacelas.administracion.domain.ReporteAdmin
import com.gacelas.administracion.domain.cosasParaHoy
import com.gacelas.administracion.domain.etiquetaTipo
import com.gacelas.administracion.domain.pagosPorEvento
import com.gacelas.administracion.domain.nombreSaludo
import com.gacelas.administracion.domain.proximosEventos
import com.gacelas.administracion.domain.semanaAdmin
import com.gacelas.administracion.domain.siguienteCaso
import com.gacelas.ui.components.PortadaC2
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.delay
import kotlinx.datetime.Instant
import kotlinx.datetime.toLocalDateTime

/** Cada cuanto se refresca el mapa del Resumen (0 = sin refresco, para pruebas y capturas). */
val LocalRefrescoAdminMs = staticCompositionLocalOf { 30_000L }

/** A donde lleva cada atajo del Inicio. */
enum class DestinoInicio { Moderacion, EnVivo, Pagos, Eventos }

/**
 * Inicio del panel, como el admin movil de la web (Resumen.tsx): saludo con lo que espera hoy, atajos,
 * banda roja solo si hay un SOS activo, "Loja ahora" con el mapa en vivo, Para atender (casos y pagos),
 * Tu semana con pestanas, los proximos eventos con portada y la cola de moderacion.
 */
@Composable
fun ResumenAdmin(repo: AdminRepositorio, onSalir: () -> Unit, onAtender: (String?) -> Unit, onIr: (DestinoInicio) -> Unit = {}) {
    val vm = viewModel { DashboardAdminViewModel(repo) }
    val cola = viewModel { PendientesAdminViewModel(repo) }
    val esc = viewModel { EscenarioAdminViewModel(repo) }
    val extras = viewModel { InicioAdminViewModel(repo) }
    val carga by vm.estado.collectAsState()
    val pendientes by cola.estado.collectAsState()
    val vivo by esc.estado.collectAsState()
    val ex = (extras.estado.collectAsState().value as? Carga.Listo)?.datos
    val refresco = LocalRefrescoAdminMs.current
    if (refresco > 0) {
        LaunchedEffect(esc) {
            while (true) {
                delay(refresco)
                esc.refrescar()
                cola.refrescar()
            }
        }
    }
    val ahora = LocalAhoraAdmin.current()
    val nombre = nombreSaludo(ex?.nombre)
    Marco(if (nombre != null) "Hola, $nombre" else "Inicio", vm, onSalir, eyebrow = hoyTexto(ahora)) {
        SegunCarga(carga, { vm.recargar(); cola.recargar(); esc.recargar(); extras.recargar() }) { m ->
            val escenario = (vivo as? Carga.Listo)?.datos
            val casos = (pendientes as? Carga.Listo)?.datos
            val nCasos = casos?.size ?: m.reportesPendientes.toInt()
            val pagos = ex?.pagos.orEmpty()
            val sos = escenario?.sosActivas.orEmpty()
            val cosas = cosasParaHoy(sos.size, nCasos, pagos.size)
            Text(
                if (cosas == 0) "Nada espera por ti hoy · todo está en calma" else "$cosas ${if (cosas == 1) "cosa espera" else "cosas esperan"} por ti hoy",
                style = GType.bodyMd, color = Esc.Texto2, modifier = Modifier.testTag("inicio-cosas"),
            )
            Atajos(sos.size, nCasos, pagos.size, onAtender, onIr)
            sos.firstOrNull()?.let { BandaSos(it, ahora) { onIr(DestinoInicio.EnVivo) } }
            MapaVivo(escenario, nCasos.toString()) { onIr(DestinoInicio.EnVivo) }
            ParaAtender(casos, nCasos, pagos, { onAtender(it) }) { onIr(DestinoInicio.Pagos) }
            TuSemana(ex?.serie, ex != null)
            EventosSemana(ex?.eventos.orEmpty(), pagos, ahora) { onIr(DestinoInicio.Eventos) }
            ColaModeracion(casos.orEmpty().take(3), ahora, onAtender) { onIr(DestinoInicio.Moderacion) }
            when (val v = vivo) {
                is Carga.Listo -> AlertasSos(v.datos.sos)
                is Carga.Error -> TarjetaEsc(Modifier.testTag("sos-error")) {
                    Text("No se pudieron leer las alertas SOS", style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = Esc.Texto)
                    Text(v.mensaje, style = GType.bodySm, color = Esc.Texto2)
                    BotonEsc("Reintentar", esc::recargar, tipo = TipoBoton.Secundario)
                }
                Carga.Cargando -> {}
            }
        }
    }
}

@Composable
private fun <T> Marco(titulo: String, vm: SeccionViewModel<T>, onSalir: () -> Unit, eyebrow: String, content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
    val mensaje by vm.mensaje.collectAsState()
    MarcoAdmin(titulo, onSalir, mensaje, vm::limpiarMensaje, eyebrow, content)
}

@Composable
private fun Titulo(texto: String, accion: String? = null, onAccion: () -> Unit = {}) {
    Row(Modifier.fillMaxWidth().padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(texto, style = GType.bodyMd.copy(fontSize = 18.sp, fontWeight = FontWeight.ExtraBold), color = Esc.Texto, modifier = Modifier.weight(1f))
        if (accion != null) {
            Text(accion, style = GType.labelMd.copy(fontSize = 13.sp, fontWeight = FontWeight.Bold), color = Esc.Violeta, modifier = Modifier.clickable(role = Role.Button, onClick = onAccion))
        }
    }
}

/** Atajos con punto de color, como los chips del Inicio de la web. */
@Composable
private fun Atajos(sos: Int, casos: Int, pagos: Int, onAtender: (String?) -> Unit, onIr: (DestinoInicio) -> Unit) {
    Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).testTag("inicio-atajos"), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Atajo("Todo", null, activo = true) {}
        if (sos > 0) Atajo("SOS $sos", Esc.Peligro) { onIr(DestinoInicio.EnVivo) }
        Atajo("Casos $casos", Esc.Violeta) { onAtender(null) }
        Atajo("Pagos $pagos", Esc.Ambar) { onIr(DestinoInicio.Pagos) }
        Atajo("Eventos", Esc.Menta) { onIr(DestinoInicio.Eventos) }
    }
}

@Composable
private fun Atajo(texto: String, punto: Color?, activo: Boolean = false, onClick: () -> Unit) {
    val fondo = if (activo) Brush.linearGradient(listOf(Color(0xFFA855F7), Color(0xFFD946EF))) else Brush.linearGradient(listOf(Esc.Card, Esc.Card))
    Row(
        Modifier.clip(RoundedCornerShape(50)).background(fondo).border(BorderStroke(1.dp, if (activo) Color.Transparent else Esc.Borde), RoundedCornerShape(50))
            .clickable(role = Role.Button, onClick = onClick).padding(horizontal = 12.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
        if (punto != null) Box(Modifier.size(7.dp).clip(CircleShape).background(punto))
        Text(texto, style = GType.labelMd.copy(fontSize = 13.sp, fontWeight = FontWeight.Bold), color = if (activo) Color.White else Esc.Texto)
    }
}

/** Banda roja del SOS activo mas reciente; lleva a En vivo. */
@Composable
private fun BandaSos(a: AlertaSos, ahora: Instant, onClick: () -> Unit) {
    val forma = RoundedCornerShape(18.dp)
    Row(
        Modifier.fillMaxWidth().clip(forma).background(Brush.linearGradient(listOf(Color(0xFF7F1D1D), Color(0xFF4C0519))))
            .border(BorderStroke(1.dp, Esc.Peligro.copy(alpha = 0.5f)), forma).clickable(role = Role.Button, onClick = onClick)
            .padding(14.dp).testTag("sos-banda"),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(Color(0xFFE11D48)), contentAlignment = Alignment.Center) {
            Text("SOS", style = GType.labelMd.copy(fontSize = 11.sp, fontWeight = FontWeight.ExtraBold), color = Color.White)
        }
        Column(Modifier.weight(1f)) {
            Text("SOS ACTIVO · ${haceCuanto(a.iniciadaEn, ahora).uppercase()}", style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 1.sp), color = Color(0xFFFDA4AF))
            Text(a.nombre, style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        Icon(Icons.AutoMirrored.Filled.ArrowForward, "Ver en el mapa", tint = Color.White)
    }
}

/** Casos y pagos con su boton; el de casos abre Moderacion en el caso mas antiguo. */
@Composable
private fun ParaAtender(casos: List<ReporteAdmin>?, nCasos: Int, pagos: List<ComprobanteAdmin>, onAtender: (String?) -> Unit, onPagos: () -> Unit) {
    Titulo("Para atender")
    val siguiente = casos?.siguienteCaso()
    val altas = casos.orEmpty().count { it.prioridad == Prioridad.Alta }
    FilaAtender(
        Icons.Filled.Shield, Esc.Violeta,
        if (nCasos == 0) "Sin casos pendientes" else "$nCasos ${if (nCasos == 1) "caso" else "casos"}",
        when {
            nCasos == 0 -> "La cola de moderación está al día"
            altas > 0 -> "$altas de prioridad alta"
            siguiente != null -> "El más antiguo: ${etiquetaTipo(siguiente.tipo).lowercase()}"
            else -> "Por revisar"
        },
        if (nCasos > 0) "Atender" else null, Modifier.testTag("atender-siguiente"),
    ) { onAtender(siguiente?.id) }
    val porEvento = pagos.groupBy { it.evento }.maxByOrNull { it.value.size }
    FilaAtender(
        Icons.AutoMirrored.Filled.ReceiptLong, Esc.Ambar,
        if (pagos.isEmpty()) "Sin pagos por revisar" else "${pagos.size} ${if (pagos.size == 1) "comprobante" else "comprobantes"}",
        porEvento?.let { (ev, l) -> listOfNotNull(ev.ifBlank { null }, l.first().precio?.let { precioAdmin(it, l.first().moneda) }).joinToString(" · ") }
            ?: "Los comprobantes de transferencia aparecen aquí",
        if (pagos.isNotEmpty()) "Revisar" else null, Modifier.testTag("inicio-pagos"), onPagos,
    )
}

@Composable
private fun FilaAtender(icono: ImageVector, color: Color, titulo: String, detalle: String, boton: String?, modifier: Modifier, onClick: () -> Unit) {
    val forma = RoundedCornerShape(18.dp)
    Row(
        modifier.fillMaxWidth().clip(forma).background(Esc.Card).border(BorderStroke(1.dp, Esc.Borde), forma)
            .then(if (boton != null) Modifier.clickable(role = Role.Button, onClick = onClick) else Modifier).padding(12.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(color.copy(alpha = 0.14f)), contentAlignment = Alignment.Center) {
            Icon(icono, null, tint = color)
        }
        Column(Modifier.weight(1f)) {
            Text(titulo, style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto, maxLines = 1)
            Text(detalle, style = GType.bodySm, color = Esc.Texto2, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        if (boton != null) PastillaAccion(boton)
    }
}

@Composable
private fun PastillaAccion(texto: String) {
    Text(
        texto, style = GType.labelMd.copy(fontSize = 13.sp, fontWeight = FontWeight.ExtraBold), color = Color.White,
        modifier = Modifier.clip(RoundedCornerShape(50)).background(Brush.linearGradient(listOf(Color(0xFFA855F7), Color(0xFFD946EF))))
            .padding(horizontal = 14.dp, vertical = 7.dp),
    )
}

/** Semana con pestanas Km, Carreras y Nuevos: total, cambio y barras de 14 dias (las de esta semana encendidas). */
@Composable
private fun TuSemana(serie: List<DiaEstadistica>?, leido: Boolean) {
    var medida by rememberSaveable { mutableStateOf(MedidaSemana.Km) }
    TarjetaEsc(Modifier.testTag("tu-semana")) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("TU SEMANA", style = GType.headlineXl.copy(fontStyle = null, fontSize = 24.sp, lineHeight = 26.sp, fontWeight = FontWeight.Normal), color = Esc.Texto, modifier = Modifier.weight(1f))
            Text("Últimos 7 días", style = GType.bodySm, color = Esc.Texto3)
        }
        PestanasEsc(MedidaSemana.entries, medida, { it.etiqueta }, { medida = it })
        if (serie.isNullOrEmpty()) {
            Text(if (leido && serie == null) "No se pudo leer la semana." else "Sin datos de los últimos días.", style = GType.bodySm, color = Esc.Texto2)
            return@TarjetaEsc
        }
        val s = semanaAdmin(serie, medida)
        Row(verticalAlignment = Alignment.Bottom) {
            Text(
                if (medida == MedidaSemana.Km) kmTexto(s.total) else cifra(s.total.toLong()),
                style = GType.headlineXl.copy(fontStyle = null, fontSize = 44.sp, lineHeight = 46.sp, fontWeight = FontWeight.Normal), color = Esc.Texto,
                modifier = Modifier.testTag("total-semana"),
            )
            if (medida == MedidaSemana.Km) Text(" km", style = GType.bodyMd, color = Esc.Texto2, modifier = Modifier.padding(bottom = 6.dp))
            Box(Modifier.weight(1f))
            s.cambio?.let { c -> ChipEsc("${if (c >= 0) "+" else ""}$c % vs la anterior", if (c >= 0) Tono.Menta else Tono.Neutro) }
        }
        val max = (s.barras.maxOrNull() ?: 0.0).coerceAtLeast(1.0)
        val desdeEsta = s.barras.size - minOf(7, s.barras.size)
        Row(Modifier.fillMaxWidth().height(96.dp).testTag("barras-semana"), horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.Bottom) {
            s.barras.forEachIndexed { i, v ->
                val esta = i >= desdeEsta
                Box(
                    Modifier.weight(1f).fillMaxHeight((v / max).toFloat().coerceIn(0.04f, 1f)).clip(RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp))
                        .background(if (esta) Brush.verticalGradient(listOf(Color(0xFFD946EF), Color(0xFFA855F7))) else Brush.verticalGradient(listOf(Esc.CardAlta, Esc.CardAlta))),
                )
            }
        }
    }
}

/** Los dos proximos eventos publicados con su portada, fecha, precio o pagos por revisar. */
@Composable
private fun EventosSemana(eventos: List<EventoAdmin>, pagos: List<ComprobanteAdmin>, ahora: Instant, onVer: () -> Unit) {
    val proximos = proximosEventos(eventos, ahora.toEpochMilliseconds(), { msDe(it.iniciaEn) })
    Titulo("Próximos eventos", "Ver todos", onVer)
    if (proximos.isEmpty()) {
        TarjetaEsc { Text("No hay eventos publicados por venir.", style = GType.bodySm, color = Esc.Texto2) }
        return
    }
    val porEvento = pagosPorEvento(pagos)
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        proximos.forEach { e -> PortadaEvento(e, porEvento[e.id] ?: 0, Modifier.weight(1f), onVer) }
        if (proximos.size == 1) Box(Modifier.weight(1f))
    }
}

private val DIAS_CORTOS = listOf("LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM")

@Composable
internal fun PortadaEvento(e: EventoAdmin, pagos: Int, modifier: Modifier, onClick: () -> Unit) {
    val f = msDe(e.iniciaEn)?.let { Instant.fromEpochMilliseconds(it).toLocalDateTime(ZONA_LOJA) }
    Box(modifier.aspectRatio(0.8f).clip(RoundedCornerShape(20.dp)).clickable(role = Role.Button, onClick = onClick).testTag("evento-resumen-${e.id}")) {
        PortadaC2(e.portadaUrl, e.titulo, Modifier.fillMaxSize(), alto = 400.dp, forma = RoundedCornerShape(20.dp), velo = false)
        Box(Modifier.fillMaxSize().background(Brush.verticalGradient(0.35f to Color.Transparent, 1f to Color.Black.copy(alpha = 0.92f))))
        if (f != null) {
            Column(
                Modifier.align(Alignment.TopStart).padding(10.dp).clip(RoundedCornerShape(9.dp)).background(Color.Black.copy(alpha = 0.55f))
                    .border(BorderStroke(1.dp, Color.White.copy(alpha = 0.15f)), RoundedCornerShape(9.dp)).padding(horizontal = 7.dp, vertical = 4.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(DIAS_CORTOS[f.dayOfWeek.ordinal], style = GType.labelMd.copy(fontSize = 9.sp, fontWeight = FontWeight.Bold), color = Color(0xFFDDD6FE))
                Text(f.dayOfMonth.toString(), style = GType.headlineXl.copy(fontStyle = null, fontSize = 20.sp, lineHeight = 22.sp, fontWeight = FontWeight.Normal), color = Color.White)
            }
        }
        val etiqueta = when {
            pagos > 0 -> "$pagos ${if (pagos == 1) "pago" else "pagos"}"
            e.esPagado -> precioAdmin(e.precio, e.moneda)
            else -> null
        }
        Box(Modifier.align(Alignment.TopEnd).padding(10.dp)) {
            if (etiqueta != null) {
                Text(etiqueta, style = GType.labelMd.copy(fontSize = 11.sp, fontWeight = FontWeight.Bold), color = Color.Black,
                    modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0xFFFCD34D)).padding(horizontal = 9.dp, vertical = 3.dp))
            } else ChipEsc("Gratis", Tono.Menta)
        }
        Column(Modifier.align(Alignment.BottomStart).padding(10.dp)) {
            Text(e.titulo.uppercase(), style = GType.headlineXl.copy(fontStyle = null, fontSize = 19.sp, lineHeight = 20.sp, fontWeight = FontWeight.Normal), color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis)
            val hora = f?.let { "${it.hour.toString().padStart(2, '0')}:${it.minute.toString().padStart(2, '0')}" }
            Text(listOfNotNull(hora, e.lugar.ifBlank { null }).joinToString(" · "), style = GType.bodySm.copy(fontSize = 11.sp), color = Color.White.copy(alpha = 0.8f), maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

/** Los tres casos pendientes mas antiguos con su boton Revisar. */
@Composable
private fun ColaModeracion(casos: List<ReporteAdmin>, ahora: Instant, onAtender: (String?) -> Unit, onVer: () -> Unit) {
    if (casos.isEmpty()) return
    Titulo("Cola de moderación", "Ver la cola", onVer)
    casos.forEach { r ->
        val forma = RoundedCornerShape(18.dp)
        Row(
            Modifier.fillMaxWidth().clip(forma).background(Esc.Card).border(BorderStroke(1.dp, Esc.Borde), forma)
                .clickable(role = Role.Button) { onAtender(r.id) }.padding(12.dp).testTag("resumen-caso-${r.id}"),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(Esc.Peligro.copy(alpha = 0.12f)), contentAlignment = Alignment.Center) {
                Icon(Icons.Filled.Shield, null, tint = Esc.Peligro)
            }
            Column(Modifier.weight(1f)) {
                Text(r.resumen.ifBlank { r.motivo.ifBlank { r.objetivoId } }, style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = Esc.Texto, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text("${etiquetaTipo(r.tipo)} · ${r.prioridad.etiqueta} · ${haceCuanto(r.creadoEn, ahora)}", style = GType.bodySm, color = Esc.Texto2, maxLines = 1)
            }
            PastillaAccion("Revisar")
        }
    }
}
