package com.gacelas.comunidad

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.BitmapFactory
import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.PhotoCamera
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material.icons.filled.Upload
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.modelo.PagoEvento
import com.gacelas.comunidad.domain.reglas.PasoPago
import com.gacelas.comunidad.domain.reglas.filasDatosPago
import com.gacelas.comunidad.domain.reglas.montoCoincide
import com.gacelas.comunidad.domain.reglas.pasoInicial
import com.gacelas.comunidad.domain.reglas.textoDatosPago
import com.gacelas.comunidad.domain.repositorio.EventosRepository
import com.gacelas.comunidad.presentation.ui.BotonInscripcion
import com.gacelas.comunidad.presentation.ui.EstadoPase
import com.gacelas.comunidad.presentation.ui.PaseEvento
import com.gacelas.ui.components.AvisosC2
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.CapaHojaC2
import com.gacelas.ui.components.Tablero
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.launch
import java.io.File

/** Extension y tipo MIME permitidos por el bucket comprobantes-pago; null si no se acepta. */
fun tipoComprobante(mime: String?): Pair<String, String>? = when (mime) {
    "image/jpeg", "image/jpg" -> "jpg" to "image/jpeg"
    "image/png" -> "png" to "image/png"
    "image/webp" -> "webp" to "image/webp"
    "application/pdf" -> "pdf" to "application/pdf"
    else -> null
}

private fun copiar(context: Context, etiqueta: String, texto: String) {
    (context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText(etiqueta, texto))
    AvisosC2.mostrar("$etiqueta copiado", error = false)
}

/** Archivo elegido como comprobante: nombre, peso y si es un PDF. */
private data class Captura(val uri: Uri, val nombre: String, val bytes: Long, val esPdf: Boolean)

private fun leerCaptura(context: Context, uri: Uri): Captura {
    var nombre = "Comprobante"
    var tam = 0L
    runCatching {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { c ->
            if (c.moveToFirst()) { nombre = c.getString(0) ?: nombre; tam = c.getLong(1) }
        }
    }
    return Captura(uri, nombre, tam, context.contentResolver.getType(uri) == "application/pdf")
}

private fun miniatura(context: Context, uri: Uri) = runCatching {
    val o = BitmapFactory.Options().apply { inSampleSize = 4 }
    context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, o) }
}.getOrNull()

private fun pesoTexto(b: Long) = if (b >= 1024 * 1024) "%.1f MB".format(java.util.Locale.US, b / 1048576.0) else "${b / 1024} KB"

/**
 * Inscripcion a un evento pagado en tres pasos, a pantalla completa (igual que la web): Transferir
 * (valor y datos de la cuenta para copiar), Captura (foto o PDF, monto y referencia) y Revision
 * (pase con el estado del pago y, si se rechazo, el motivo y otra captura).
 */
@Composable
fun FlujoPagoEvento(
    e: Evento,
    pagoActual: PagoEvento?,
    repo: EventosRepository,
    onCerrar: () -> Unit,
    onEnviado: () -> Unit,
    onCancelar: (() -> Unit)? = null,
) {
    var pago by remember(e.id) { mutableStateOf(pagoActual) }
    var paso by remember(e.id) { mutableStateOf(pasoInicial(pagoActual)) }
    CapaHojaC2(onCerrar) {
        Column(Modifier.fillMaxSize().background(Tablero.Fondo).statusBarsPadding().navigationBarsPadding().imePadding().testTag("flujo-pago")) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                if (paso == PasoPago.Captura) IconButton(onClick = { paso = PasoPago.Transferir }, modifier = Modifier.clip(CircleShape).background(GColors.C2S2)) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, "Paso anterior", tint = GColors.TextPrimary)
                } else Spacer(Modifier.size(48.dp))
                Text("Inscripción", style = GType.labelLg, color = GColors.C2Muted, modifier = Modifier.weight(1f).padding(horizontal = 8.dp), maxLines = 1, textAlign = TextAlign.Center)
                IconButton(onClick = onCerrar, modifier = Modifier.clip(CircleShape).background(GColors.C2S2)) {
                    Icon(Icons.Filled.Close, "Cerrar", tint = GColors.TextPrimary)
                }
            }
            Pasos(paso)
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                when (paso) {
                    PasoPago.Transferir -> PasoTransferir(e) { paso = PasoPago.Captura }
                    PasoPago.Captura -> PasoCaptura(e, repo) {
                        pago = it
                        paso = PasoPago.Revision
                        onEnviado()
                    }
                    PasoPago.Revision -> PasoRevision(e, pago, onCerrar, onCancelar) { paso = PasoPago.Captura }
                }
            }
        }
    }
}

private val Degradado = Brush.horizontalGradient(listOf(Color(0xFFA855F7), Color(0xFFD946EF)))

@Composable
private fun Pasos(actual: PasoPago) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp).testTag("pasos-pago"), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        PasoPago.entries.forEach { p ->
            val hecho = p.ordinal < actual.ordinal
            val activo = p == actual
            Column(Modifier.weight(1f).semantics { contentDescription = p.nombre + if (activo) ", paso actual" else if (hecho) ", hecho" else "" }) {
                Box(
                    Modifier.fillMaxWidth().height(4.dp).clip(RoundedCornerShape(2.dp))
                        .background(if (hecho || activo) Degradado else Brush.horizontalGradient(listOf(GColors.C2S2, GColors.C2S2))),
                )
                Text(p.nombre, style = GType.labelMd, color = if (activo) GColors.TextPrimary else GColors.C2Muted, modifier = Modifier.padding(top = 4.dp))
            }
        }
    }
}

@Composable
private fun Titulo(t: String, sub: String) {
    Column {
        Text(t.uppercase(), style = GType.headlineMd.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic), color = GColors.TextPrimary)
        Text(sub, style = GType.bodyMd, color = GColors.C2Muted)
    }
}

@Composable
private fun PasoTransferir(e: Evento, onSeguir: () -> Unit) {
    val context = LocalContext.current
    val precio = e.precioTexto()
    Titulo("Transfiere $precio", e.titulo)
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(Brush.linearGradient(listOf(Color(0xFF7C3AED), Color(0xFFC026D3)))).padding(18.dp).testTag("valor-pago"),
    ) {
        Text("VALOR A PAGAR", style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = Color.White.copy(alpha = 0.8f))
        Text(precio, style = GType.metricHuge.copy(fontStyle = FontStyle.Italic), color = Color.White)
        Text("Un solo pago · tu lugar queda guardado al aprobarlo", style = GType.bodySm, color = Color.White.copy(alpha = 0.85f))
    }
    val filas = filasDatosPago(e.pagoDatos)
    if (filas.isNotEmpty()) {
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card).padding(16.dp).testTag("datos-transferir"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("DATOS PARA TRANSFERIR", style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = GColors.C2Muted, modifier = Modifier.weight(1f))
                Text(
                    "Copiar todo", style = GType.labelLg, color = GColors.C2Violeta,
                    modifier = Modifier.clip(RoundedCornerShape(10.dp)).clickable { copiar(context, "Todo", textoDatosPago(e.pagoDatos, precio)) }.padding(6.dp),
                )
            }
            filas.forEach { (etiqueta, valor) ->
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(GColors.C2S2).clickable { copiar(context, etiqueta, valor) }
                        .padding(horizontal = 12.dp, vertical = 10.dp).semantics { contentDescription = "Copiar $etiqueta: $valor" },
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(etiqueta, style = GType.labelMd, color = GColors.C2Muted)
                        Text(valor, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                    }
                    Icon(Icons.Filled.ContentCopy, null, tint = GColors.C2Violeta, modifier = Modifier.size(18.dp))
                }
            }
            if (e.pagoInstrucciones.isNotBlank()) Text(e.pagoInstrucciones, style = GType.bodySm, color = GColors.TextSecondary)
        }
    } else if (e.pagoInstrucciones.isNotBlank()) {
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card).padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("CÓMO PAGAR", style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = GColors.C2Muted)
            Text(e.pagoInstrucciones, style = GType.bodyMd, color = GColors.TextPrimary)
        }
    }
    Text(
        "Pon tu nombre y el del evento en la descripción de la transferencia. Así lo encontramos más rápido.",
        style = GType.bodySm, color = GColors.C2Cielo,
        modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(GColors.C2Cielo.copy(alpha = 0.12f)).padding(12.dp),
    )
    BotonInscripcion("Ya transferí · subir captura", onSeguir, Modifier.testTag("ya-transferi"), icono = Icons.Filled.Upload)
}

@Composable
private fun PasoCaptura(e: Evento, repo: EventosRepository, onEnviado: (PagoEvento) -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var captura by remember { mutableStateOf<Captura?>(null) }
    var monto by remember { mutableStateOf(e.precio?.let { "%.2f".format(java.util.Locale.US, it) } ?: "") }
    var referencia by remember { mutableStateOf("") }
    var enviando by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var fotoUri by remember { mutableStateOf<Uri?>(null) }
    val galeria = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) { captura = leerCaptura(context, uri); error = null }
    }
    val camara = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
        val u = fotoUri
        if (ok && u != null) { captura = leerCaptura(context, u).copy(nombre = "Foto del comprobante"); error = null }
    }
    Titulo("Sube tu captura", "La foto o el PDF del comprobante de la transferencia")
    val c = captura
    if (c == null) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            listOf(
                Triple(Icons.Filled.PhotoCamera, "Tomar foto", "tomar-foto"),
                Triple(Icons.Filled.PhotoLibrary, "Galería o PDF", "elegir-comprobante"),
            ).forEach { (icono, texto, tag) ->
                Column(
                    Modifier.weight(1f).height(120.dp).clip(RoundedCornerShape(18.dp)).background(GColors.C2Card)
                        .border(1.dp, GColors.C2Linea, RoundedCornerShape(18.dp))
                        .clickable {
                            if (tag == "tomar-foto") {
                                // La foto queda en cache/compartir, la carpeta que ya expone el FileProvider de la app.
                                val dir = File(context.cacheDir, "compartir").apply { mkdirs() }
                                val u = FileProvider.getUriForFile(context, "${context.packageName}.archivos", File(dir, "comprobante-${System.currentTimeMillis()}.jpg"))
                                fotoUri = u
                                runCatching { camara.launch(u) }.onFailure { AvisosC2.mostrar("No se pudo abrir la cámara", error = true) }
                            } else galeria.launch(arrayOf("image/jpeg", "image/png", "image/webp", "application/pdf"))
                        }.testTag(tag),
                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
                ) {
                    Icon(icono, null, tint = GColors.C2Violeta, modifier = Modifier.size(30.dp))
                    Text(texto, style = GType.labelLg, color = GColors.TextPrimary, modifier = Modifier.padding(top = 8.dp))
                }
            }
        }
        Text("JPG, PNG, WEBP o PDF, hasta 5 MB", style = GType.bodySm, color = GColors.C2Muted)
    } else {
        val bmp = remember(c.uri) { if (c.esPdf) null else miniatura(context, c.uri) }
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.C2Card)
                .border(1.dp, GColors.C2Menta.copy(alpha = 0.5f), RoundedCornerShape(18.dp)).padding(12.dp).testTag("captura-lista"),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(64.dp).clip(RoundedCornerShape(12.dp)).background(GColors.C2S2), contentAlignment = Alignment.Center) {
                if (bmp != null) Image(bmp.asImageBitmap(), null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                else Icon(Icons.Filled.Description, null, tint = GColors.C2Violeta)
            }
            Column(Modifier.weight(1f).padding(start = 12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.CheckCircle, null, tint = GColors.C2Menta, modifier = Modifier.size(16.dp))
                    Text(" Captura lista", style = GType.labelLg, color = GColors.TextPrimary)
                }
                Text(c.nombre + if (c.bytes > 0) " · " + pesoTexto(c.bytes) else "", style = GType.bodySm, color = GColors.C2Muted, maxLines = 1)
            }
            Text("Cambiar", style = GType.labelLg, color = GColors.C2Violeta, modifier = Modifier.clip(RoundedCornerShape(10.dp)).clickable { captura = null }.padding(8.dp))
        }
    }
    CampoTexto("Monto pagado", monto, { monto = it }, tipo = KeyboardType.Decimal)
    if (monto.isNotBlank()) {
        val coincide = montoCoincide(monto.replace(',', '.').toDoubleOrNull(), e.precio)
        Text(
            if (coincide) "Igual al valor del evento" else "Distinto al valor del evento (${e.precioTexto()})",
            style = GType.labelMd, color = if (coincide) GColors.C2Menta else GColors.Alerta, modifier = Modifier.testTag("chip-monto"),
        )
    }
    CampoTexto("Número de referencia (opcional)", referencia, { referencia = it })
    error?.let { Text(it, style = GType.bodySm, color = GColors.PeligroTexto, modifier = Modifier.testTag("error-comprobante")) }
    BotonInscripcion(
        "Enviar comprobante",
        {
            val cap = captura
            if (cap == null) {
                error = "Adjunta la foto o el PDF del comprobante"
            } else {
                enviando = true
                scope.launch {
                    val r = runCatching {
                        val tipo = tipoComprobante(context.contentResolver.getType(cap.uri)) ?: error("Usa una foto (JPG, PNG o WEBP) o un PDF")
                        val bytes = context.contentResolver.openInputStream(cap.uri)?.use { it.readBytes() } ?: error("No se pudo leer el archivo")
                        if (bytes.size > 5 * 1024 * 1024) error("El comprobante pesa más de 5 MB")
                        val m = monto.replace(',', '.').toDoubleOrNull()
                        repo.enviarComprobante(e.id, bytes, tipo.second, tipo.first, m, referencia)
                        runCatching { repo.miPago(e.id) }.getOrNull() ?: PagoEvento("", "pendiente", monto = m, referencia = referencia.ifBlank { null })
                    }
                    enviando = false
                    r.onSuccess(onEnviado).onFailure { error = it.message ?: "No se pudo enviar el comprobante" }
                }
            }
        },
        Modifier.testTag("enviar-comprobante"), enabled = captura != null, cargando = enviando,
    )
}

@Composable
private fun PasoRevision(e: Evento, pago: PagoEvento?, onCerrar: () -> Unit, onCancelar: (() -> Unit)?, onReenviar: () -> Unit) {
    val rechazado = pago?.estado == "rechazado"
    Titulo(
        if (rechazado) "Pago rechazado" else "Pago en revisión",
        if (rechazado) "Revisa el motivo y envía otra captura" else "Te avisamos apenas lo aprueben",
    )
    PaseEvento(
        e, null, if (rechazado) EstadoPase.Rechazado else EstadoPase.Revision, e.precioTexto(),
        if (rechazado) "Tu lugar no está guardado todavía" else "Tu lugar queda guardado al aprobar el pago",
        "Lo encuentras siempre en Mis eventos",
    )
    val pasos = listOf(
        "Comprobante enviado" to true,
        (if (rechazado) "Pago rechazado" else "Revisión del organizador") to rechazado,
        "Lugar confirmado" to false,
    )
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).padding(16.dp).testTag("estado-pago"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        pasos.forEachIndexed { i, (t, hecho) ->
            val color = when {
                i == 1 && rechazado -> GColors.C2Peligro
                hecho -> GColors.C2Menta
                i == 1 -> GColors.C2Violeta
                else -> GColors.C2Linea
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(12.dp).clip(CircleShape).background(color))
                Text(t, style = GType.labelLg, color = if (i == 2) GColors.C2Muted else GColors.TextPrimary, modifier = Modifier.padding(start = 12.dp))
            }
        }
    }
    if (rechazado) {
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(GColors.C2Peligro.copy(alpha = 0.14f)).padding(14.dp).testTag("motivo-rechazo")) {
            Text("MOTIVO", style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = GColors.PeligroTexto)
            Text(pago?.motivo?.takeIf { it.isNotBlank() } ?: "El organizador no indicó un motivo.", style = GType.bodyMd, color = GColors.TextPrimary)
        }
        BotonInscripcion("Enviar otra captura", onReenviar, Modifier.testTag("reenviar-captura"), icono = Icons.Filled.Upload)
    }
    Text(
        "Ver el evento", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, textAlign = TextAlign.Center,
        modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(26.dp)).background(GColors.C2S2).clickable(onClick = onCerrar).padding(14.dp),
    )
    if (onCancelar != null && !rechazado) {
        Text(
            "Cancelar mi inscripción", style = GType.labelLg, color = GColors.C2Muted, textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickable(onClick = onCancelar).padding(10.dp).testTag("cancelar-pendiente"),
        )
    }
}
