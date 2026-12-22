package com.gacelas.administracion.presentation

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.administracion.domain.AdminRepositorio
import com.gacelas.administracion.domain.ComprobanteAdmin
import com.gacelas.administracion.domain.Comparacion
import com.gacelas.administracion.domain.EventoAdmin
import com.gacelas.administracion.domain.GrupoPagos
import com.gacelas.administracion.domain.MOTIVOS_RAPIDOS
import com.gacelas.administracion.domain.agruparPorEvento
import com.gacelas.administracion.domain.compararPago
import com.gacelas.administracion.domain.esPdf
import com.gacelas.administracion.domain.montoCorto
import com.gacelas.administracion.domain.ordenRevision
import com.gacelas.administracion.domain.primerNombre
import com.gacelas.administracion.domain.resumenMes
import com.gacelas.administracion.domain.textoComparacion
import com.gacelas.administracion.domain.textoMotivo
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.PortadaC2
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import kotlinx.datetime.Clock

/*
 * Pagos de eventos con el estilo de la app de usuario (paridad con apps/web/.../admin/ui/Pagos.tsx):
 * los comprobantes agrupados por evento con lo declarado comparado con el valor del evento, la
 * revision a pantalla completa con la captura grande, el rechazo con motivos rapidos y lo que vera el
 * corredor, y la aprobacion que termina en el mismo pase verde con "Siguiente pago".
 * El servidor inscribe y notifica al corredor (admin_revisar_comprobante, migracion 058).
 */

private val Degradado = Brush.linearGradient(listOf(Color(0xFF7B1FA2), Color(0xFFA855F7), Color(0xFFD946EF)))
private val DegradadoMes = Brush.linearGradient(listOf(Color(0xFF5E1781), Color(0xFF9333EA), Color(0xFFC026D3)))
private val DegradadoRechazo = Brush.linearGradient(listOf(Color(0xFFBE123C), Color(0xFFF43F5E)))
private val Forma = RoundedCornerShape(20.dp)

private fun etiquetaEstado(estado: String) = when (estado) {
    "aprobado" -> "Aprobado"
    "rechazado" -> "Rechazado"
    else -> "En revisión"
}

private fun tonoEstado(estado: String) = when (estado) {
    "aprobado" -> Tono.Menta
    "rechazado" -> Tono.Peligro
    else -> Tono.Ambar
}

private fun tonoComparacion(k: Comparacion) = when (k) {
    Comparacion.Coincide -> Tono.Menta
    Comparacion.SinMonto -> Tono.Neutro
    else -> Tono.Ambar
}

private sealed interface PantallaPagos {
    object Lista : PantallaPagos
    data class Revisar(val id: String) : PantallaPagos
    data class Aprobado(val c: ComprobanteAdmin, val espera: Boolean) : PantallaPagos
}

@Composable
internal fun ComprobantesAdmin(repo: AdminRepositorio, onVolver: () -> Unit) {
    var estado by rememberSaveable { mutableStateOf<String?>("pendiente") }
    var todos by remember { mutableStateOf<List<ComprobanteAdmin>?>(null) }
    var eventos by remember { mutableStateOf<List<EventoAdmin>>(emptyList()) }
    var error by remember { mutableStateOf<String?>(null) }
    var mensaje by remember { mutableStateOf<String?>(null) }
    var recarga by remember { mutableIntStateOf(0) }
    var pantalla by remember { mutableStateOf<PantallaPagos>(PantallaPagos.Lista) }
    LaunchedEffect(recarga) {
        error = null
        try {
            todos = repo.comprobantes(null)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            error = e.message ?: "No se pudieron cargar los pagos"
        }
    }
    LaunchedEffect(Unit) {
        eventos = try { repo.eventos() } catch (e: CancellationException) { throw e } catch (_: Exception) { emptyList() }
    }
    val datos = todos.orEmpty()
    val pendientes = datos.filter { it.estado == "pendiente" }
    val grupos = agruparPorEvento(datos.filter { estado == null || it.estado == estado }, eventos)
    val orden = ordenRevision(grupos)
    fun siguientePendiente(desde: ComprobanteAdmin): ComprobanteAdmin? =
        orden.firstOrNull { it.id != desde.id && it.estado == "pendiente" }

    when (val p = pantalla) {
        is PantallaPagos.Revisar -> {
            val c = datos.firstOrNull { it.id == p.id }
            if (c == null) {
                LaunchedEffect(p.id) { pantalla = PantallaPagos.Lista }
                return
            }
            RevisarPago(
                repo = repo,
                c = c,
                posicion = orden.indexOfFirst { it.id == c.id } + 1,
                total = orden.size,
                onVolver = { pantalla = PantallaPagos.Lista },
                onAprobado = { espera ->
                    recarga++
                    pantalla = PantallaPagos.Aprobado(c, espera)
                },
                onRechazado = {
                    mensaje = "Comprobante rechazado"
                    recarga++
                    pantalla = PantallaPagos.Lista
                },
            )
        }
        is PantallaPagos.Aprobado -> PagoAprobado(
            c = p.c,
            espera = p.espera,
            evento = eventos.firstOrNull { it.id == p.c.eventId },
            quedan = pendientes.count { it.id != p.c.id },
            onSiguiente = {
                val sig = siguientePendiente(p.c)
                pantalla = if (sig != null) PantallaPagos.Revisar(sig.id) else PantallaPagos.Lista
            },
            onLista = { pantalla = PantallaPagos.Lista },
        )
        PantallaPagos.Lista -> MarcoAdmin(
            if (estado == "pendiente") "Por revisar" else "Pagos", onVolver, mensaje, { mensaje = null }, "Pagos de eventos",
        ) {
            val masAntiguo = pendientes.minByOrNull { it.creadoEn.orEmpty() }?.creadoEn
            Text(
                if (pendientes.isEmpty()) "No hay pagos por revisar"
                else "${pendientes.size} " + (if (pendientes.size == 1) "pago" else "pagos") +
                    (masAntiguo?.let { " · el más antiguo llegó " + haceCuanto(it) } ?: ""),
                style = GType.bodyMd, color = Esc.Texto2, modifier = Modifier.testTag("pagos-resumen"),
            )
            RecaudadoMes(datos)
            FiltrosEsc(
                listOf<String?>("pendiente", "aprobado", "rechazado", null), estado,
                { k ->
                    when (k) {
                        "pendiente" -> "Por revisar" + (if (pendientes.isNotEmpty()) " · ${pendientes.size}" else "")
                        "aprobado" -> "Aprobados"
                        "rechazado" -> "Rechazados"
                        else -> "Todos"
                    }
                },
                { estado = it },
            )
            when {
                error != null -> Text(error.orEmpty(), style = GType.bodyMd, color = Esc.Peligro)
                todos == null -> Text("Cargando pagos...", style = GType.bodyMd, color = Esc.Texto2)
                grupos.isEmpty() -> TarjetaEsc(Modifier.testTag("comprobantes-vacio")) {
                    Text(
                        if (estado == "pendiente") "Todo revisado" else "Sin comprobantes",
                        style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto,
                    )
                    Text("Cuando un corredor envíe su captura en un evento pagado aparecerá aquí.", style = GType.bodySm, color = Esc.Texto2)
                }
                else -> {
                    grupos.forEach { g -> GrupoEvento(g) { pantalla = PantallaPagos.Revisar(it) } }
                    Text(
                        "Los más antiguos primero · toca uno para revisarlo",
                        style = GType.bodySm, color = Esc.Texto3, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth(),
                    )
                }
            }
        }
    }
}

@Composable
private fun RecaudadoMes(datos: List<ComprobanteAdmin>) {
    val mes = fechaLocal(Clock.System.now().toString()).take(7)
    val r = resumenMes(datos, mes)
    Column(
        Modifier.fillMaxWidth().clip(Forma).background(DegradadoMes).padding(horizontal = 18.dp, vertical = 14.dp).testTag("pagos-recaudado"),
        verticalArrangement = Arrangement.spacedBy(2.dp),
    ) {
        Text("RECAUDADO ESTE MES", style = GType.labelMd.copy(fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 1.sp), color = Color.White.copy(alpha = 0.8f))
        Row(verticalAlignment = Alignment.Bottom) {
            Text(montoCorto(r.total) ?: "$0", style = GType.metricHuge, color = Color.White, modifier = Modifier.weight(1f))
            Text(
                "${r.aprobados} " + (if (r.aprobados == 1) "aprobado" else "aprobados") + " · ${r.rechazados} " + (if (r.rechazados == 1) "rechazado" else "rechazados"),
                style = GType.bodySm, color = Color.White.copy(alpha = 0.85f),
            )
        }
    }
}

@Composable
private fun GrupoEvento(g: GrupoPagos, onElegir: (String) -> Unit) {
    val p0 = g.pagos.first()
    val detalle = listOfNotNull(g.evento?.iniciaEn?.let { fechaLocal(it) }, montoCorto(p0.precio, p0.moneda)).joinToString(" · ")
    TarjetaEsc(Modifier.testTag("pagos-grupo-" + g.eventId)) {
        Box(Modifier.fillMaxWidth().height(110.dp).clip(RoundedCornerShape(16.dp))) {
            PortadaC2(g.evento?.portadaUrl, g.titulo, Modifier.fillMaxWidth(), alto = 110.dp, forma = RoundedCornerShape(16.dp), velo = false)
            Box(Modifier.matchParentSize().background(Brush.verticalGradient(0.2f to Color.Transparent, 1f to Color.Black.copy(alpha = 0.9f))))
            if (g.pendientes > 0) ChipEsc("${g.pendientes} por revisar", Tono.Ambar, Modifier.align(Alignment.TopEnd).padding(10.dp))
            Column(Modifier.align(Alignment.BottomStart).padding(12.dp)) {
                Text(g.titulo.uppercase(), style = GType.headlineXl.copy(fontStyle = null, fontSize = 20.sp, lineHeight = 22.sp, fontWeight = FontWeight.Normal), color = Color.White, maxLines = 1)
                Text(detalle.ifBlank { "Evento pagado" }, style = GType.bodySm, color = Color.White.copy(alpha = 0.8f))
            }
        }
        g.pagos.forEach { c ->
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).clickable(role = Role.Button) { onElegir(c.id) }
                    .padding(vertical = 8.dp, horizontal = 4.dp).testTag("comprobante-" + c.id),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                AvatarEsc(c.nombre.ifBlank { c.usuario })
                Column(Modifier.weight(1f)) {
                    Text(c.nombre.ifBlank { c.usuario }, style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = Esc.Texto, maxLines = 1)
                    Text(
                        "Declaró " + (montoCorto(c.monto, c.moneda) ?: "sin monto") + " · " + haceCuanto(c.creadoEn),
                        style = GType.bodySm, color = Esc.Texto2, maxLines = 1,
                    )
                }
                if (c.estado == "pendiente") {
                    val k = compararPago(c.monto, c.precio)
                    ChipEsc(textoComparacion(k, c.moneda), tonoComparacion(k))
                } else {
                    ChipEsc(etiquetaEstado(c.estado), tonoEstado(c.estado))
                }
            }
        }
    }
}

@Composable
private fun BarraSuperior(titulo: String, derecha: String, onVolver: () -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        IconButton(onClick = onVolver, modifier = Modifier.testTag("pagos-volver")) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Volver a la lista", tint = Esc.Texto)
        }
        TituloEsc("Pagos de eventos", titulo, Modifier.weight(1f))
        if (derecha.isNotBlank()) ChipEsc(derecha, Tono.Violeta)
    }
}

@Composable
private fun BotonDegradado(texto: String, fondo: Brush, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true) {
    Box(
        modifier.fillMaxWidth().heightIn(min = 52.dp).clip(RoundedCornerShape(50)).background(fondo)
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick).padding(horizontal = 16.dp),
        contentAlignment = Alignment.Center,
    ) { Text(texto, style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold, fontSize = 15.sp), color = Color.White.copy(alpha = if (enabled) 1f else 0.6f)) }
}

@Composable
private fun EtiquetaDato(texto: String) {
    Text(texto.uppercase(), style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 1.sp), color = Esc.Texto3)
}

@Composable
private fun RevisarPago(
    repo: AdminRepositorio,
    c: ComprobanteAdmin,
    posicion: Int,
    total: Int,
    onVolver: () -> Unit,
    onAprobado: (espera: Boolean) -> Unit,
    onRechazado: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    val abrir = LocalUriHandler.current
    var url by remember(c.id) { mutableStateOf<String?>(null) }
    var errorArchivo by remember(c.id) { mutableStateOf(false) }
    var enviando by remember(c.id) { mutableStateOf(false) }
    var error by remember(c.id) { mutableStateOf<String?>(null) }
    var hoja by remember(c.id) { mutableStateOf(false) }
    var motivo by remember(c.id) { mutableStateOf("") }
    var rapido by remember(c.id) { mutableStateOf<String?>(null) }
    val nombre = c.nombre.ifBlank { c.usuario }
    val pdf = esPdf(c.path)
    val k = compararPago(c.monto, c.precio)
    LaunchedEffect(c.id) {
        url = try { repo.urlComprobante(c.path) } catch (e: CancellationException) { throw e } catch (_: Exception) { null }
        errorArchivo = url == null
    }
    fun revisar(aprobar: Boolean) {
        if (!aprobar && motivo.trim().length < 5) {
            error = "Elige o escribe el motivo (al menos 5 caracteres); el corredor lo verá."
            return
        }
        enviando = true
        error = null
        scope.launch {
            try {
                val r = repo.revisarComprobante(c.id, aprobar, if (aprobar) null else motivo.trim())
                if (aprobar) onAprobado(r == "waitlist") else onRechazado()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                error = e.message ?: "No se pudo revisar el pago"
                enviando = false
            }
        }
    }

    Box(Modifier.fillMaxSize().background(Esc.Fondo).testTag("pagos-revisar")) {
        Column(
            Modifier.fillMaxSize().statusBarsPadding().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp).padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            BarraSuperior("Revisar pago", if (posicion > 0) "$posicion de $total" else "", onVolver)

            // Captura grande; se amplia en el visor del telefono.
            Column(
                Modifier.fillMaxWidth().clip(Forma).background(Esc.Card).border(BorderStroke(1.dp, Esc.Borde), Forma).padding(10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                val u = url
                when {
                    errorArchivo -> Text("No se pudo abrir el archivo del comprobante.", style = GType.bodySm, color = Esc.Texto2, modifier = Modifier.padding(12.dp))
                    u == null -> Text("Cargando comprobante...", style = GType.bodySm, color = Esc.Texto2, modifier = Modifier.padding(12.dp))
                    pdf -> Text("El comprobante es un PDF.", style = GType.bodyMd, color = Esc.Texto, modifier = Modifier.padding(12.dp))
                    else -> Box(Modifier.clickable(role = Role.Button) { runCatching { abrir.openUri(u) } }) {
                        PortadaC2(u, "Comprobante de $nombre", alto = 360.dp, forma = RoundedCornerShape(16.dp), velo = false)
                    }
                }
                if (u != null) {
                    BotonEsc(
                        if (pdf) "Abrir el PDF" else "Toca para ampliar",
                        { runCatching { abrir.openUri(u) } },
                        Modifier.fillMaxWidth().testTag("pagos-abrir-captura"), TipoBoton.Secundario,
                    )
                }
            }

            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                AvatarEsc(nombre, 46)
                Column(Modifier.weight(1f)) {
                    Text(nombre, style = GType.bodyLg.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto, maxLines = 1)
                    Text(c.evento + (if (c.usuario.isNotBlank()) " · @" + c.usuario else ""), style = GType.bodySm, color = Esc.Texto2, maxLines = 1)
                }
                ChipEsc(etiquetaEstado(c.estado), tonoEstado(c.estado))
            }

            val bordeComparar = if (k == Comparacion.Coincide) Esc.Menta else Esc.Ambar
            Column(
                Modifier.fillMaxWidth().clip(Forma).background(bordeComparar.copy(alpha = 0.06f))
                    .border(BorderStroke(1.dp, bordeComparar.copy(alpha = 0.5f)), Forma).padding(16.dp).testTag("pagos-comparar"),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Row(verticalAlignment = Alignment.Top, horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                    Column {
                        EtiquetaDato("Valor del evento")
                        Text(montoCorto(c.precio, c.moneda) ?: "—", style = GType.metricHuge, color = Esc.Texto)
                    }
                    Column(Modifier.weight(1f)) {
                        EtiquetaDato("Declaró")
                        Text(montoCorto(c.monto, c.moneda) ?: "—", style = GType.metricHuge, color = Esc.Texto)
                    }
                    ChipEsc(textoComparacion(k, c.moneda), tonoComparacion(k))
                }
                Text("Mira también el monto que se ve en la captura", style = GType.bodySm, color = Esc.Texto2)
            }

            TarjetaEsc {
                FilaDato("N.º de transferencia", c.referencia?.takeIf { it.isNotBlank() } ?: "Sin número")
                FilaDato("Enviado", fechaHoraLocal(c.creadoEn))
                c.revisadoEn?.let { FilaDato("Revisado", fechaHoraLocal(it)) }
                c.motivo?.takeIf { it.isNotBlank() }?.let { FilaDato("Motivo del rechazo", it) }
            }

            error?.takeIf { !hoja }?.let { Text(it, style = GType.bodySm.copy(fontWeight = FontWeight.Bold), color = Esc.Peligro) }

            if (c.estado == "pendiente") {
                BotonDegradado(
                    if (enviando) "Enviando..." else "Aprobar e inscribir", Degradado, { revisar(true) },
                    Modifier.testTag("pagos-aprobar"), enabled = !enviando,
                )
                Box(
                    Modifier.fillMaxWidth().height(46.dp).clip(RoundedCornerShape(16.dp)).background(Esc.Peligro.copy(alpha = 0.1f))
                        .border(BorderStroke(1.dp, Esc.Peligro.copy(alpha = 0.5f)), RoundedCornerShape(16.dp))
                        .clickable(enabled = !enviando, role = Role.Button) { hoja = true }.testTag("pagos-rechazar"),
                    contentAlignment = Alignment.Center,
                ) { Text("Rechazar", style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Peligro) }
            } else {
                BotonEsc("Volver a la lista", onVolver, Modifier.fillMaxWidth(), TipoBoton.Secundario)
            }
        }

        if (hoja) {
            Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.6f)).clickable(role = Role.Button) { hoja = false })
            Column(
                Modifier.align(Alignment.BottomCenter).fillMaxWidth().clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                    .background(Esc.Fondo).border(BorderStroke(1.dp, Esc.Borde), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                    .verticalScroll(rememberScrollState()).padding(20.dp).testTag("pagos-hoja-rechazo"),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text("RECHAZA EL PAGO", style = GType.headlineMd, color = Esc.Texto)
                Text("${primerNombre(nombre)} verá el motivo y podrá enviar otra captura", style = GType.bodySm, color = Esc.Texto2)
                MotivosRapidos(rapido) { m ->
                    rapido = m
                    motivo = textoMotivo(m, c)
                    error = null
                }
                CampoTexto("Motivo del rechazo", motivo, { motivo = it.take(300); error = null }, placeholder = "Escribe el motivo; el corredor lo verá", lineas = 3)
                if (motivo.isNotBlank()) {
                    EtiquetaDato("Así lo ve ${primerNombre(nombre)}")
                    Column(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Esc.Peligro.copy(alpha = 0.1f))
                            .border(BorderStroke(1.dp, Esc.Peligro.copy(alpha = 0.4f)), RoundedCornerShape(16.dp)).padding(12.dp)
                            .testTag("pagos-vista-corredor"),
                    ) {
                        Text("Pago rechazado: " + motivo.trim(), style = GType.bodySm.copy(fontWeight = FontWeight.Bold), color = Esc.Peligro, maxLines = 2)
                        Text("Enviar otra captura", style = GType.bodySm, color = Esc.Texto2)
                    }
                }
                error?.let { Text(it, style = GType.bodySm.copy(fontWeight = FontWeight.Bold), color = Esc.Peligro) }
                BotonDegradado(
                    if (enviando) "Enviando..." else "Rechazar y avisar a ${primerNombre(nombre)}", DegradadoRechazo, { revisar(false) },
                    Modifier.testTag("pagos-confirmar-rechazo"), enabled = !enviando,
                )
            }
        }
    }
}

@Composable
private fun MotivosRapidos(elegido: String?, onElegir: (String) -> Unit) {
    // Dos por fila para que quepan en un telefono angosto.
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        MOTIVOS_RAPIDOS.chunked(2).forEach { fila ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                fila.forEach { m ->
                    val on = m == elegido
                    Text(
                        m,
                        style = GType.bodySm.copy(fontWeight = FontWeight.SemiBold), maxLines = 1,
                        color = if (on) Esc.Texto else Esc.Texto2,
                        modifier = Modifier.clip(RoundedCornerShape(50))
                            .background(if (on) Esc.Violeta.copy(alpha = 0.22f) else Esc.Card)
                            .border(BorderStroke(1.dp, if (on) Esc.Violeta else Esc.Borde), RoundedCornerShape(50))
                            .clickable(role = Role.Button) { onElegir(m) }
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                    )
                }
            }
        }
    }
}

@Composable
private fun ColumnScope.FilaDato(titulo: String, valor: String) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(titulo, style = GType.bodySm, color = Esc.Texto2, modifier = Modifier.weight(1f))
        Text(valor, style = GType.bodySm.copy(fontWeight = FontWeight.Bold), color = Esc.Texto, textAlign = TextAlign.End, modifier = Modifier.weight(1f))
    }
}

@Composable
private fun PagoAprobado(
    c: ComprobanteAdmin,
    espera: Boolean,
    evento: EventoAdmin?,
    quedan: Int,
    onSiguiente: () -> Unit,
    onLista: () -> Unit,
) {
    val nombre = primerNombre(c.nombre.ifBlank { c.usuario })
    Column(
        Modifier.fillMaxSize().background(Esc.Fondo).statusBarsPadding().verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp).padding(top = 32.dp, bottom = 24.dp).testTag("pagos-aprobado"),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text(
            if (espera) "EN LISTA DE ESPERA" else "¡PAGO APROBADO!",
            style = GType.headlineXl, color = Esc.Texto, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth(),
        )
        Text(
            if (espera) "El evento está lleno: $nombre quedó en la lista de espera y le avisamos" else "$nombre ya tiene su cupo y le avisamos",
            style = GType.bodyMd, color = Esc.Texto2, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth(),
        )
        Column(Modifier.fillMaxWidth().clip(Forma).background(Esc.Card).border(BorderStroke(1.dp, Esc.Borde), Forma)) {
            PortadaC2(evento?.portadaUrl, c.evento, alto = 140.dp, forma = RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp)) {
                ChipEsc(if (espera) "En espera" else "Inscrito", if (espera) Tono.Ambar else Tono.Menta, Modifier.align(Alignment.TopStart).padding(10.dp))
                Text(
                    c.evento.uppercase(), style = GType.headlineSm, color = Color.White, maxLines = 2,
                    modifier = Modifier.align(Alignment.BottomStart).padding(12.dp),
                )
            }
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                evento?.iniciaEn?.let { inicio ->
                    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                        Column(Modifier.weight(1f)) {
                            EtiquetaDato("Fecha y salida")
                            Text(fechaHoraLocal(inicio), style = GType.bodySm.copy(fontWeight = FontWeight.Bold), color = Esc.Texto)
                        }
                        Column {
                            EtiquetaDato("Distancia")
                            Text(kmTexto(evento.distanciaKm) + " km", style = GType.bodySm.copy(fontWeight = FontWeight.Bold), color = Esc.Texto)
                        }
                    }
                }
                Text(
                    c.nombre.ifBlank { c.usuario } + " · pagó " + (montoCorto(c.monto ?: c.precio, c.moneda) ?: "sin monto"),
                    style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = Esc.Texto,
                )
                Text("Su pase ya se ve en verde en Mis eventos", style = GType.bodySm, color = Esc.Texto2)
            }
        }
        Spacer(Modifier.size(8.dp))
        if (quedan > 0) {
            BotonDegradado(
                "Siguiente pago · " + (if (quedan == 1) "queda 1" else "quedan $quedan"), Degradado, onSiguiente,
                Modifier.testTag("pagos-siguiente"),
            )
        }
        BotonEsc("Volver a la lista", onLista, Modifier.fillMaxWidth(), TipoBoton.Secundario)
    }
}
