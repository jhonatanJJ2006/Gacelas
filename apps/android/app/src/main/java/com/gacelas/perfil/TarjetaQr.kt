package com.gacelas.perfil

import android.graphics.Bitmap
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.gacelas.ui.components.BotonPrimario
import com.gacelas.ui.components.BotonSecundario
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import kotlinx.coroutines.launch

/** Enlace del QR: abre la app (deep link) y propone seguir al corredor. */
object EnlaceSeguir {
    const val ESQUEMA = "runcity"
    const val HOST = "seguir"
    fun de(id: String) = "$ESQUEMA://$HOST/$id"

    /** Id del corredor de un enlace runcity://seguir/<id> o https://.../u/<id>; null si no es valido. */
    fun leer(texto: String?): String? {
        val t = texto?.trim() ?: return null
        val id = when {
            t.startsWith("$ESQUEMA://$HOST/") -> t.removePrefix("$ESQUEMA://$HOST/")
            Regex("^https?://[^/]+/u/").containsMatchIn(t) -> t.substringAfter("/u/")
            else -> return null
        }.substringBefore('?').substringBefore('/').trim()
        return id.takeIf { Regex("^[A-Za-z0-9_-]{6,64}$").matches(it) }
    }
}

/** QR en blanco y negro con margen 1 (ZXing). */
fun bitmapQr(texto: String, lado: Int = 600): Bitmap {
    val m = QRCodeWriter().encode(texto, BarcodeFormat.QR_CODE, lado, lado, mapOf(EncodeHintType.MARGIN to 1))
    val px = IntArray(lado * lado) { i -> if (m[i % lado, i / lado]) 0xFF0B0813.toInt() else 0xFFFFFFFF.toInt() }
    return Bitmap.createBitmap(px, lado, lado, Bitmap.Config.ARGB_8888)
}

/**
 * Tarjeta del corredor como gafete colgante: cae con rebote desde la cinta, se balancea y se puede
 * mover con el dedo (vuelve con un muelle). Lleva nombre, usuario, frase y el QR para que otro corredor
 * lo escanee y lo siga.
 */
@Composable
fun TarjetaGafete(
    nombre: String, usuario: String, frase: String, qr: Bitmap?, stats: List<Pair<String, String>>,
    onCerrar: () -> Unit, onEscanear: () -> Unit, onCompartir: () -> Unit,
) {
    val activo = com.gacelas.ui.movimiento.Mov.activo
    val angulo = remember { Animatable(if (activo) -18f else 0f) }
    val caida = remember { Animatable(if (activo) -900f else 0f) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) {
        launch { caida.animateTo(0f, spring(dampingRatio = 0.55f, stiffness = Spring.StiffnessLow)) }
        angulo.animateTo(0f, spring(dampingRatio = 0.18f, stiffness = 60f))
    }
    Box(
        Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF0B0813), Color(0xFF1A1030), Color(0xFF0B0813))))
            .statusBarsPadding().navigationBarsPadding().testTag("tarjeta-gafete"),
    ) {
        IconButton(onClick = onCerrar, modifier = Modifier.align(Alignment.TopEnd).padding(8.dp)) {
            Icon(Icons.Filled.Close, "Cerrar", tint = Color.White)
        }
        Column(Modifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(
                Modifier.graphicsLayer {
                    translationY = caida.value
                    rotationZ = angulo.value
                    transformOrigin = TransformOrigin(0.5f, 0f)
                }.pointerInput(Unit) {
                    detectDragGestures(
                        onDragEnd = { scope.launch { angulo.animateTo(0f, spring(dampingRatio = 0.2f, stiffness = 80f)) } },
                    ) { cambio, arrastre ->
                        cambio.consume()
                        scope.launch { angulo.snapTo((angulo.value + arrastre.x / 8f).coerceIn(-35f, 35f)) }
                    }
                },
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                // Cinta del gafete con la argolla.
                Canvas(Modifier.width(60.dp).height(150.dp)) {
                    drawLine(Brush.verticalGradient(listOf(Color(0xFF7B1FA2), Color(0xFFA855F7))), Offset(size.width / 2 - 14f, 0f), Offset(size.width / 2 - 4f, size.height - 18f), strokeWidth = 26f)
                    drawLine(Brush.verticalGradient(listOf(Color(0xFF5E1781), Color(0xFFC084FC))), Offset(size.width / 2 + 14f, 0f), Offset(size.width / 2 + 4f, size.height - 18f), strokeWidth = 26f)
                    drawCircle(Color(0xFFD1D5DB), radius = 16f, center = Offset(size.width / 2, size.height - 12f), style = androidx.compose.ui.graphics.drawscope.Stroke(7f))
                    drawLine(Color(0xFF9CA3AF), Offset(size.width / 2, size.height - 4f), Offset(size.width / 2, size.height), strokeWidth = 8f, cap = StrokeCap.Round)
                }
                Column(
                    Modifier.width(290.dp).clip(RoundedCornerShape(26.dp))
                        .background(Brush.linearGradient(listOf(Color(0xFF241638), Color(0xFF120B1E))))
                        .border(1.dp, Color(0x55C084FC), RoundedCornerShape(26.dp)).padding(20.dp),
                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Box(Modifier.width(54.dp).height(8.dp).clip(CircleShape).background(Color(0xFF0B0813)))
                    Text("RUNCITY · CORREDOR", style = GType.labelMd, color = Color(0xFFC084FC))
                    Box(
                        Modifier.size(72.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFFA855F7), Color(0xFFEC4899)))),
                        contentAlignment = Alignment.Center,
                    ) { Text(nombre.split(" ").filter { it.isNotBlank() }.take(2).joinToString("") { it.take(1) }.uppercase(), style = GType.headlineSm, color = Color.White) }
                    Text(nombre, style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = Color.White, textAlign = TextAlign.Center)
                    Text("@" + usuario, style = GType.bodyMd, color = Color(0xFFB4A9C8))
                    if (frase.isNotBlank()) Text("\u201C" + frase + "\u201D", style = GType.bodyMd, color = Color.White, textAlign = TextAlign.Center, modifier = Modifier.testTag("gafete-frase"))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                        stats.forEach { (v, e) ->
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(v, style = GType.titleMd, color = Color.White)
                                Text(e, style = GType.labelMd, color = Color(0xFFB4A9C8))
                            }
                        }
                    }
                    Box(Modifier.size(170.dp).clip(RoundedCornerShape(18.dp)).background(Color.White).padding(10.dp), contentAlignment = Alignment.Center) {
                        if (qr != null) Image(qr.asImageBitmap(), "Código QR para seguir a " + nombre, Modifier.fillMaxSize().testTag("gafete-qr"))
                    }
                    Text("Escanéalo para seguirme", style = GType.labelMd, color = Color(0xFFB4A9C8))
                }
            }
            Spacer(Modifier.weight(1f))
            Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                BotonPrimario("Escanear un QR", onEscanear, Modifier.fillMaxWidth().testTag("gafete-escanear"))
                BotonSecundario("Compartir mi enlace", onCompartir, Modifier.fillMaxWidth())
            }
        }
    }
}

/** Pantalla de la tarjeta: genera el QR del usuario y abre el lector de Google (sin permiso de camara). */
@Composable
fun TarjetaQrDialogo(nombre: String, usuario: String, frase: String, stats: List<Pair<String, String>>, onCerrar: () -> Unit) {
    val context = LocalContext.current
    val c = com.gacelas.ui.contenedor()
    var id by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) { id = runCatching { c.miId() }.getOrNull() }
    val qr = remember(id, usuario) { runCatching { bitmapQr(id?.let(EnlaceSeguir::de) ?: (com.gacelas.compartir.SITIO + "/u/" + usuario)) }.getOrNull() }
    com.gacelas.ui.components.CapaHojaC2(onDismissRequest = onCerrar, velo = false) {
        TarjetaGafete(
            nombre, usuario, frase, qr, stats, onCerrar,
            onEscanear = { escanearQr(context) },
            onCompartir = {
                val enlace = id?.let(EnlaceSeguir::de) ?: (com.gacelas.compartir.SITIO + "/u/" + usuario)
                context.startActivity(
                    android.content.Intent.createChooser(
                        android.content.Intent(android.content.Intent.ACTION_SEND).setType("text/plain").putExtra(android.content.Intent.EXTRA_TEXT, "Sígueme en Runcity: " + enlace),
                        "Compartir",
                    ),
                )
            },
        )
    }
}

/** Lector de QR de Google Play services (ML Kit): no pide permiso de camara a la app. */
fun escanearQr(context: android.content.Context) {
    val opciones = com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions.Builder()
        .setBarcodeFormats(com.google.mlkit.vision.barcode.common.Barcode.FORMAT_QR_CODE).build()
    com.google.mlkit.vision.codescanner.GmsBarcodeScanning.getClient(context, opciones).startScan()
        .addOnSuccessListener { b ->
            val id = EnlaceSeguir.leer(b.rawValue)
            if (id != null) SeguirPendiente.id.value = id
            else android.widget.Toast.makeText(context, "Ese QR no es de un corredor de Runcity", android.widget.Toast.LENGTH_SHORT).show()
        }
        .addOnFailureListener { android.widget.Toast.makeText(context, "No se pudo abrir el lector de QR", android.widget.Toast.LENGTH_SHORT).show() }
}

/** Corredor por seguir que llego por QR o por enlace; lo atiende [DialogoSeguirPendiente]. */
object SeguirPendiente {
    val id = kotlinx.coroutines.flow.MutableStateFlow<String?>(null)
}

/** Confirma y sigue al corredor del QR o del enlace runcity://seguir/<id>. */
@Composable
fun DialogoSeguirPendiente() {
    val pendiente by SeguirPendiente.id.collectAsState()
    val id = pendiente ?: return
    val c = com.gacelas.ui.contenedor()
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    com.gacelas.ui.components.ModalC2(
        icono = Icons.Filled.PersonAdd, titulo = "Seguir a este corredor",
        texto = "Escaneaste el QR de un corredor de Runcity. Síguelo para ver sus carreras en tu feed.",
        primario = "Seguir", onPrimario = {
            scope.launch {
                val f = c.feed
                if (f == null) { android.widget.Toast.makeText(context, "Necesitas conexión para seguir", android.widget.Toast.LENGTH_SHORT).show(); SeguirPendiente.id.value = null; return@launch }
                runCatching { if (id !in f.siguiendo()) f.alternarSeguir(id) }
                    .onSuccess { android.widget.Toast.makeText(context, "Ahora sigues a este corredor", android.widget.Toast.LENGTH_SHORT).show() }
                    .onFailure { android.widget.Toast.makeText(context, "No se pudo seguir: " + it.message, android.widget.Toast.LENGTH_SHORT).show() }
                SeguirPendiente.id.value = null
            }
        },
        onCerrar = { SeguirPendiente.id.value = null }, secundario = "Ahora no", tag = "dialogo-seguir-qr",
    )
}

