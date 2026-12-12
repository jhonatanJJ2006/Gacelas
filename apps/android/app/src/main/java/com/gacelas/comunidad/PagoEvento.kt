package com.gacelas.comunidad

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.modelo.PagoEvento
import com.gacelas.comunidad.domain.reglas.yaPaso
import com.gacelas.comunidad.domain.repositorio.EventosRepository
import com.gacelas.ui.components.BotonPrimario
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.launch

/** Texto y color del estado del comprobante (event_payments.estado). */
fun estadoPago(p: PagoEvento?): Pair<String, androidx.compose.ui.graphics.Color> = when (p?.estado) {
    null -> "Sin comprobante" to GColors.C2Muted
    "aprobado" -> "Pago aprobado" to GColors.C2Menta
    "rechazado" -> "Comprobante rechazado" to GColors.C2Peligro
    else -> "Comprobante en revisión" to GColors.C2Violeta
}

/** Extension y tipo MIME permitidos por el bucket comprobantes-pago; null si no se acepta. */
fun tipoComprobante(mime: String?): Pair<String, String>? = when (mime) {
    "image/jpeg", "image/jpg" -> "jpg" to "image/jpeg"
    "image/png" -> "png" to "image/png"
    "image/webp" -> "webp" to "image/webp"
    "application/pdf" -> "pdf" to "application/pdf"
    else -> null
}

/**
 * Bloque de pago de un evento pagado: precio, instrucciones, estado del comprobante (pendiente,
 * aprobado o rechazado con su motivo) y el envio del comprobante (foto o PDF hasta 5 MB).
 */
@Composable
fun PagoEventoBloque(e: Evento, repo: EventosRepository = com.gacelas.ui.contenedor().eventos) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var pago by remember(e.id) { mutableStateOf<PagoEvento?>(null) }
    var cargado by remember(e.id) { mutableStateOf(false) }
    var archivo by remember { mutableStateOf<Uri?>(null) }
    var monto by remember { mutableStateOf(e.precio?.let { "%.2f".format(java.util.Locale.US, it) } ?: "") }
    var referencia by remember { mutableStateOf("") }
    var enviando by remember { mutableStateOf(false) }
    LaunchedEffect(e.id) { pago = runCatching { repo.miPago(e.id) }.getOrNull(); cargado = true }
    val elegir = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri -> if (uri != null) archivo = uri }
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card).padding(16.dp).testTag("pago-evento"),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text("Evento pagado", style = GType.labelMd, color = GColors.C2Violeta)
                Text(e.precioTexto(), style = GType.headlineMd.copy(fontWeight = FontWeight.Black), color = GColors.TextPrimary, modifier = Modifier.testTag("precio-evento"))
            }
            val (texto, color) = estadoPago(pago)
            if (cargado) Text(
                texto, style = GType.labelLg, color = color,
                modifier = Modifier.clip(RoundedCornerShape(12.dp)).background(color.copy(alpha = 0.14f)).padding(horizontal = 10.dp, vertical = 6.dp).testTag("estado-pago"),
            )
        }
        if (e.pagoInstrucciones.isNotBlank()) {
            Text("Cómo pagar", style = GType.titleMd, color = GColors.TextPrimary)
            Text(e.pagoInstrucciones, style = GType.bodyMd, color = GColors.TextSecondary)
        }
        pago?.motivo?.takeIf { pago?.estado == "rechazado" && it.isNotBlank() }?.let {
            Text("Motivo: " + it, style = GType.bodyMd, color = GColors.C2Peligro)
        }
        val puedeEnviar = pago == null || pago?.estado == "rechazado"
        if (cargado && puedeEnviar && !e.yaPaso()) {
            Text(
                if (pago == null) "Paga con los datos de arriba y adjunta la foto o el PDF del comprobante. Tu inscripción queda pendiente hasta que lo revisemos."
                else "Envía un nuevo comprobante.",
                style = GType.bodySm, color = GColors.TextSecondary,
            )
            CampoTexto("Monto pagado", monto, { monto = it }, tipo = KeyboardType.Decimal)
            CampoTexto("Número de transferencia (opcional)", referencia, { referencia = it })
            com.gacelas.ui.components.BotonSecundario(
                if (archivo == null) "Adjuntar comprobante" else "Comprobante listo: cambiar",
                { elegir.launch(arrayOf("image/jpeg", "image/png", "image/webp", "application/pdf")) },
                Modifier.fillMaxWidth().testTag("adjuntar-comprobante"),
            )
            BotonPrimario(if (enviando) "Enviando..." else "Enviar comprobante", {
                val uri = archivo ?: return@BotonPrimario
                enviando = true
                scope.launch {
                    val r = runCatching {
                        val tipo = tipoComprobante(context.contentResolver.getType(uri)) ?: error("Usa una foto (JPG, PNG o WEBP) o un PDF")
                        val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() } ?: error("No se pudo leer el archivo")
                        if (bytes.size > 5 * 1024 * 1024) error("El comprobante pesa más de 5 MB")
                        repo.enviarComprobante(e.id, bytes, tipo.second, tipo.first, monto.replace(',', '.').toDoubleOrNull(), referencia)
                    }
                    enviando = false
                    r.onSuccess {
                        archivo = null
                        pago = runCatching { repo.miPago(e.id) }.getOrNull() ?: PagoEvento("", "pendiente")
                        com.gacelas.ui.components.AvisosC2.mostrar("Comprobante enviado. Te avisaremos cuando lo revisemos.", error = false)
                    }.onFailure { com.gacelas.ui.components.AvisosC2.mostrar(it.message ?: "No se pudo enviar el comprobante", error = true) }
                }
            }, Modifier.fillMaxWidth().testTag("enviar-comprobante"), enabled = archivo != null && !enviando, icono = null)
        }
    }
}
