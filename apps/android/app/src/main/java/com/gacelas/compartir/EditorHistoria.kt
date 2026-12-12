package com.gacelas.compartir

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ColorMatrixColorFilter
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.ui.theme.GType
import kotlin.math.roundToInt

/** Filtros de color de la historia: la misma matriz 4x5 se usa en pantalla y al exportar. */
enum class FiltroHistoria(val etiqueta: String, val matriz: FloatArray?) {
    Original("Original", null),
    Vivo("Vivo", saturacion(1.45f)),
    Noche("Noche", floatArrayOf(1.15f, 0f, 0f, 0f, -28f, 0f, 1.1f, 0f, 0f, -28f, 0f, 0f, 1.25f, 0f, -12f, 0f, 0f, 0f, 1f, 0f)),
    Violeta("Pulso", floatArrayOf(0.9f, 0.15f, 0.1f, 0f, 18f, 0.05f, 0.75f, 0.05f, 0f, 0f, 0.15f, 0.1f, 1f, 0f, 30f, 0f, 0f, 0f, 1f, 0f)),
    Calido("Cálido", floatArrayOf(1.12f, 0f, 0f, 0f, 14f, 0f, 1.02f, 0f, 0f, 4f, 0f, 0f, 0.86f, 0f, -6f, 0f, 0f, 0f, 1f, 0f)),
    Frio("Frío", floatArrayOf(0.9f, 0f, 0f, 0f, -4f, 0f, 1f, 0f, 0f, 4f, 0f, 0f, 1.15f, 0f, 16f, 0f, 0f, 0f, 1f, 0f)),
    BN("B/N", saturacion(0f)),
}

private fun saturacion(s: Float): FloatArray {
    val r = 0.213f * (1 - s); val g = 0.715f * (1 - s); val b = 0.072f * (1 - s)
    return floatArrayOf(r + s, g, b, 0f, 0f, r, g + s, b, 0f, 0f, r, g, b + s, 0f, 0f, 0f, 0f, 0f, 1f, 0f)
}

/** Fondos degradados cuando no hay foto. */
enum class FondoHistoria(val etiqueta: String, val colores: List<Long>) {
    Pulso("Pulso", listOf(0xFF2A0F45, 0xFF7B1FA2, 0xFFA855F7)),
    Atardecer("Atardecer", listOf(0xFF3B0764, 0xFFEC4899, 0xFFF59E0B)),
    Noche("Noche", listOf(0xFF0B0813, 0xFF1A1030, 0xFF0B0813)),
    Menta("Menta", listOf(0xFF042F2E, 0xFF0F766E, 0xFF34D399)),
    Claro("Claro", listOf(0xFFF5F3FF, 0xFFEDE9FE, 0xFFDDD6FE)),
}

enum class TipoSticker(val etiqueta: String) { Distancia("Distancia"), Tiempo("Tiempo"), Ritmo("Ritmo"), Resumen("Resumen"), Marca("Runcity"), Texto("Texto") }

/** Un sticker: centro y ancho relativos al lienzo (0..1), rotacion en grados. */
@Stable
class Sticker(val id: Int, val tipo: TipoSticker, val texto: String = "", val estilo: Int = 0) {
    var cx by mutableStateOf(0.5f)
    var cy by mutableStateOf(0.5f)
    var ancho by mutableStateOf(0.6f)
    var rotacion by mutableStateOf(0f)
    var bitmap: Bitmap? = null
}

/** Estado del editor de historias; vive en el dialogo para exportar desde la barra. */
@Stable
class EstadoHistoria(datos: DatosCompartir) {
    val stickers = mutableStateListOf<Sticker>()
    var filtro by mutableStateOf(FiltroHistoria.Original)
    var fondo by mutableStateOf(FondoHistoria.Pulso)
    var elegido by mutableStateOf<Int?>(null)
    private var siguiente = 1

    init {
        agregar(datos, TipoSticker.Resumen).apply { cy = 0.74f }
        agregar(datos, TipoSticker.Marca).apply { cy = 0.1f }
        elegido = null
    }

    fun agregar(datos: DatosCompartir, tipo: TipoSticker, texto: String = "", estilo: Int = 0): Sticker {
        val s = Sticker(siguiente++, tipo, texto, estilo)
        s.bitmap = StickersHistoria.dibujar(datos, tipo, texto, estilo)
        s.ancho = when (tipo) { TipoSticker.Resumen -> 0.82f; TipoSticker.Marca -> 0.34f; TipoSticker.Texto -> 0.7f; else -> 0.5f }
        s.cy = 0.42f + (stickers.size % 4) * 0.06f
        stickers += s
        elegido = s.id
        return s
    }

    fun quitar(id: Int) { stickers.removeAll { it.id == id }; if (elegido == id) elegido = null }

    /** Imagen final 1080x1920: fondo o foto filtrada y los stickers con su posicion, escala y giro. */
    fun exportar(foto: Bitmap?, ancho: Int = 1080, alto: Int = 1920): Bitmap {
        val out = Bitmap.createBitmap(ancho, alto, Bitmap.Config.ARGB_8888)
        val c = Canvas(out)
        if (foto != null) {
            val p = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
            filtro.matriz?.let { p.colorFilter = ColorMatrixColorFilter(it) }
            c.drawBitmap(foto, null, Plantillas.ajusteCubrir(foto.width, foto.height, ancho, alto), p)
        } else {
            val p = Paint().apply { shader = LinearGradient(0f, 0f, ancho * 0.4f, alto.toFloat(), fondo.colores.map { it.toInt() }.toIntArray(), null, Shader.TileMode.CLAMP) }
            c.drawRect(0f, 0f, ancho.toFloat(), alto.toFloat(), p)
        }
        stickers.forEach { s ->
            val b = s.bitmap ?: return@forEach
            val w = s.ancho * ancho
            val h = w * b.height / b.width
            c.save()
            c.translate(s.cx * ancho, s.cy * alto)
            c.rotate(s.rotacion)
            c.drawBitmap(b, null, RectF(-w / 2, -h / 2, w / 2, h / 2), Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG))
            c.restore()
        }
        return out
    }
}

/** Dibuja cada sticker como bitmap transparente (se ve igual en pantalla y exportado). */
object StickersHistoria {
    val COLORES_TEXTO = listOf(0xFFFFFFFF.toInt(), 0xFFC084FC.toInt(), 0xFF0B0813.toInt(), 0xFF34D399.toInt(), 0xFFF472B6.toInt())

    private fun pintura(px: Float, peso: Int, color: Int = 0xFFFFFFFF.toInt(), alinear: Paint.Align = Paint.Align.CENTER, italica: Boolean = false) = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        textSize = px
        this.color = color
        textAlign = alinear
        letterSpacing = if (peso >= 800) -0.02f else 0.08f
        typeface = if (android.os.Build.VERSION.SDK_INT >= 28) Typeface.create(Typeface.create("sans-serif", Typeface.NORMAL), peso, italica)
        else if (peso >= 600) Typeface.DEFAULT_BOLD else Typeface.DEFAULT
        setShadowLayer(px * 0.08f, 0f, px * 0.03f, 0x66000000)
    }

    private fun km(v: Double) = "%.2f".format(java.util.Locale.US, v)

    fun dibujar(d: DatosCompartir, tipo: TipoSticker, texto: String = "", estilo: Int = 0): Bitmap = when (tipo) {
        TipoSticker.Distancia -> metrica(km(d.distanciaKm), "KM")
        TipoSticker.Tiempo -> metrica(Compartir.tiempo(d.segundos), "TIEMPO")
        TipoSticker.Ritmo -> metrica(Compartir.ritmo(d.ritmoSegKm), "RITMO /KM")
        TipoSticker.Resumen -> resumen(d)
        TipoSticker.Marca -> marca()
        TipoSticker.Texto -> textoLibre(texto, estilo)
    }

    private fun metrica(valor: String, etiqueta: String): Bitmap {
        val b = Bitmap.createBitmap(640, 340, Bitmap.Config.ARGB_8888)
        val c = Canvas(b)
        c.drawText(valor, 320f, 220f, pintura(210f, 900, italica = true))
        c.drawText(etiqueta, 320f, 300f, pintura(54f, 700, 0xFFC084FC.toInt()))
        return b
    }

    private fun resumen(d: DatosCompartir): Bitmap {
        val b = Bitmap.createBitmap(900, 420, Bitmap.Config.ARGB_8888)
        val c = Canvas(b)
        val fondo = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xB30B0813.toInt() }
        c.drawRoundRect(RectF(6f, 6f, 894f, 414f), 56f, 56f, fondo)
        val borde = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 4f; shader = LinearGradient(0f, 0f, 900f, 0f, 0xFFA855F7.toInt(), 0xFFEC4899.toInt(), Shader.TileMode.CLAMP) }
        c.drawRoundRect(RectF(6f, 6f, 894f, 414f), 56f, 56f, borde)
        c.drawText(d.titulo.uppercase().take(28), 60f, 92f, pintura(40f, 700, 0xFFC084FC.toInt(), Paint.Align.LEFT))
        c.drawText(km(d.distanciaKm) + " km", 56f, 232f, pintura(140f, 900, alinear = Paint.Align.LEFT, italica = true))
        val col = listOf(Compartir.tiempo(d.segundos) to "TIEMPO", Compartir.ritmo(d.ritmoSegKm) to "RITMO", (d.desnivelM ?: 0).toString() + " m" to "DESNIVEL")
        col.forEachIndexed { i, (v, e) ->
            val x = 60f + i * 280f
            c.drawText(v, x, 330f, pintura(58f, 800, alinear = Paint.Align.LEFT))
            c.drawText(e, x, 378f, pintura(30f, 600, 0xFFB4A9C8.toInt(), Paint.Align.LEFT))
        }
        return b
    }

    private fun marca(): Bitmap {
        val b = Bitmap.createBitmap(520, 140, Bitmap.Config.ARGB_8888)
        val c = Canvas(b)
        c.drawRoundRect(RectF(4f, 4f, 516f, 136f), 68f, 68f, Paint(Paint.ANTI_ALIAS_FLAG).apply { shader = LinearGradient(0f, 0f, 520f, 0f, 0xFF7B1FA2.toInt(), 0xFFA855F7.toInt(), Shader.TileMode.CLAMP) })
        c.drawText("RUNCITY", 260f, 94f, pintura(66f, 900, italica = true))
        return b
    }

    private fun textoLibre(texto: String, estilo: Int): Bitmap {
        val t = texto.ifBlank { "Hoy corrí" }.take(60)
        val color = COLORES_TEXTO[estilo.mod(COLORES_TEXTO.size)]
        val conCaja = estilo >= COLORES_TEXTO.size
        val p = pintura(96f, 900, if (conCaja) 0xFF0B0813.toInt() else color, italica = true)
        if (conCaja && color == 0xFF0B0813.toInt()) p.color = 0xFFFFFFFF.toInt()
        val ancho = (p.measureText(t) + 120f).roundToInt().coerceIn(200, 2400)
        val b = Bitmap.createBitmap(ancho, 190, Bitmap.Config.ARGB_8888)
        val c = Canvas(b)
        if (conCaja) c.drawRoundRect(RectF(4f, 4f, ancho - 4f, 186f), 40f, 40f, Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color })
        c.drawText(t, ancho / 2f, 128f, p)
        return b
    }
}

private enum class Pestana(val etiqueta: String) { Stickers("Stickers"), Texto("Texto"), Filtros("Filtros"), Fondo("Fondo") }

/**
 * Editor estilo historias de Instagram: lienzo 9:16 con la foto (o un fondo), stickers de estadisticas y
 * de texto que se arrastran, escalan y giran con dos dedos, filtros y un boton grande para compartir en
 * Instagram. "Plantillas" vuelve a las composiciones clasicas.
 */
@Composable
fun ColumnScope.EditorHistoria(
    estado: EstadoHistoria,
    datos: DatosCompartir,
    foto: Bitmap?,
    onFoto: () -> Unit,
    onCamara: () -> Unit,
    onQuitarFoto: () -> Unit,
    onPlantillas: () -> Unit,
    onCerrar: () -> Unit,
    onInstagram: () -> Unit,
    onGuardar: () -> Unit,
    onMas: () -> Unit,
) {
    var pestana by remember { mutableStateOf(Pestana.Stickers) }
    var texto by remember { mutableStateOf("") }
    var estiloTexto by remember { mutableStateOf(0) }
    Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        IconButton(onClick = onCerrar) { Icon(Icons.Filled.ArrowBack, "Cerrar", tint = Color.White) }
        Text("Tu historia", style = GType.titleMd, color = Color.White, modifier = Modifier.weight(1f))
        estado.elegido?.let { id ->
            IconButton(onClick = { estado.quitar(id) }, modifier = Modifier.testTag("historia-quitar")) { Icon(Icons.Filled.Delete, "Quitar sticker", tint = Color.White) }
        }
        Chip("Plantillas", false, onPlantillas, "historia-plantillas")
    }
    BoxWithConstraints(Modifier.weight(1f).fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp), contentAlignment = Alignment.Center) {
        val anchoLienzo = minOf(maxWidth, maxHeight * 9f / 16f)
        Box(
            Modifier.width(anchoLienzo).aspectRatio(9f / 16f).clip(RoundedCornerShape(20.dp))
                .background(Brush.linearGradient(estado.fondo.colores.map { Color(it) }))
                .pointerInput(Unit) { detectTapGestures { estado.elegido = null } }
                .testTag("historia-lienzo"),
        ) {
            if (foto != null) {
                Image(
                    foto.asImageBitmap(), "Foto de la historia", Modifier.fillMaxSize(), contentScale = ContentScale.Crop,
                    colorFilter = estado.filtro.matriz?.let { ColorFilter.colorMatrix(androidx.compose.ui.graphics.ColorMatrix(it)) },
                )
            }
            BoxWithConstraints(Modifier.fillMaxSize()) {
                val w = constraints.maxWidth.toFloat()
                val h = constraints.maxHeight.toFloat()
                val densidad = LocalDensity.current
                estado.stickers.forEach { s ->
                    val b = s.bitmap ?: return@forEach
                    val anchoPx = s.ancho * w
                    val altoPx = anchoPx * b.height / b.width
                    val elegido = estado.elegido == s.id
                    androidx.compose.runtime.key(s.id) {
                        Image(
                            b.asImageBitmap(), s.tipo.etiqueta,
                            Modifier
                                .offset { IntOffset((s.cx * w - anchoPx / 2).roundToInt(), (s.cy * h - altoPx / 2).roundToInt()) }
                                .size(with(densidad) { anchoPx.toDp() }, with(densidad) { altoPx.toDp() })
                                .graphicsLayer { rotationZ = s.rotacion }
                                .then(if (elegido) Modifier.border(BorderStroke(1.5.dp, Color.White.copy(alpha = 0.8f)), RoundedCornerShape(10.dp)) else Modifier)
                                .pointerInput(s.id) {
                                    detectTransformGestures { _, pan, zoom, giro ->
                                        estado.elegido = s.id
                                        val rad = Math.toRadians(s.rotacion.toDouble())
                                        val dx = (pan.x * kotlin.math.cos(rad) - pan.y * kotlin.math.sin(rad)).toFloat()
                                        val dy = (pan.x * kotlin.math.sin(rad) + pan.y * kotlin.math.cos(rad)).toFloat()
                                        s.cx = (s.cx + dx / w).coerceIn(0f, 1f)
                                        s.cy = (s.cy + dy / h).coerceIn(0f, 1f)
                                        s.ancho = (s.ancho * zoom).coerceIn(0.12f, 1.6f)
                                        s.rotacion += giro
                                    }
                                }
                                .pointerInput("tap" + s.id) { detectTapGestures { estado.elegido = s.id } }
                                .testTag("sticker-" + s.tipo.name.lowercase()),
                        )
                    }
                }
            }
        }
    }
    Column(Modifier.fillMaxWidth().background(Color(0xFF0B0813)).navigationBarsPadding().padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Pestana.entries.forEach { p -> Chip(p.etiqueta, p == pestana, { pestana = p }, "historia-pestana-" + p.name.lowercase()) }
        }
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            when (pestana) {
                Pestana.Stickers -> TipoSticker.entries.filter { it != TipoSticker.Texto }.forEach { t ->
                    Chip("+ " + t.etiqueta, false, { estado.agregar(datos, t) }, "historia-agregar-" + t.name.lowercase())
                }
                Pestana.Texto -> {
                    Box(Modifier.width(190.dp).clip(RoundedCornerShape(12.dp)).background(Color(0xFF1F1830)).padding(horizontal = 12.dp, vertical = 10.dp)) {
                        if (texto.isEmpty()) Text("Escribe algo", color = Color(0xFF8E84A3), style = GType.bodyMd)
                        BasicTextField(texto, { texto = it.take(60) }, singleLine = true, textStyle = TextStyle(color = Color.White, fontSize = 15.sp), modifier = Modifier.fillMaxWidth().testTag("historia-texto"))
                    }
                    StickersHistoria.COLORES_TEXTO.forEachIndexed { i, col ->
                        Box(
                            Modifier.size(28.dp).clip(CircleShape).background(Color(col))
                                .border(2.dp, if (estiloTexto % StickersHistoria.COLORES_TEXTO.size == i) Color.White else Color(0x33FFFFFF), CircleShape)
                                .clickable { estiloTexto = if (estiloTexto == i) i + StickersHistoria.COLORES_TEXTO.size else i },
                        )
                    }
                    Chip("Añadir", true, { estado.agregar(datos, TipoSticker.Texto, texto, estiloTexto); texto = "" }, "historia-agregar-texto")
                }
                Pestana.Filtros -> FiltroHistoria.entries.forEach { f -> Chip(f.etiqueta, f == estado.filtro, { estado.filtro = f }, "historia-filtro-" + f.name.lowercase()) }
                Pestana.Fondo -> {
                    Chip("Galería", false, onFoto, "historia-galeria")
                    Chip("Cámara", false, onCamara, "historia-camara")
                    if (foto != null) Chip("Quitar foto", false, onQuitarFoto, "historia-quitar-foto")
                    FondoHistoria.entries.forEach { f ->
                        Box(
                            Modifier.size(34.dp).clip(RoundedCornerShape(10.dp)).background(Brush.linearGradient(f.colores.map { Color(it) }))
                                .border(2.dp, if (f == estado.fondo && foto == null) Color.White else Color(0x33FFFFFF), RoundedCornerShape(10.dp))
                                .clickable { estado.fondo = f; if (foto != null) onQuitarFoto() }.testTag("historia-fondo-" + f.name.lowercase()),
                        )
                    }
                }
            }
        }
        Box(
            Modifier.fillMaxWidth().height(54.dp).clip(RoundedCornerShape(27.dp))
                .background(Brush.horizontalGradient(listOf(Color(0xFF7B1FA2), Color(0xFFC13584), Color(0xFFF77737))))
                .clickable(onClick = onInstagram).testTag("historia-instagram"),
            contentAlignment = Alignment.Center,
        ) { Text("Compartir en Instagram", style = GType.titleMd.copy(fontWeight = FontWeight.Bold), color = Color.White) }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(Modifier.weight(1f)) { Chip("Guardar", false, onGuardar, "historia-guardar", Modifier.fillMaxWidth()) }
            Box(Modifier.weight(1f)) { Chip("Más opciones", false, onMas, "historia-mas", Modifier.fillMaxWidth()) }
        }
    }
}

@Composable
private fun Chip(texto: String, activo: Boolean, onClick: () -> Unit, tag: String, modifier: Modifier = Modifier) {
    Box(
        modifier.clip(RoundedCornerShape(18.dp))
            .background(if (activo) Color.White else Color(0xFF1F1830))
            .border(1.dp, if (activo) Color.White else Color(0x33C084FC), RoundedCornerShape(18.dp))
            .clickable(onClick = onClick).padding(horizontal = 14.dp, vertical = 9.dp).testTag(tag),
        contentAlignment = Alignment.Center,
    ) { Text(texto, style = GType.labelLg, color = if (activo) Color(0xFF0B0813) else Color.White, maxLines = 1) }
}
