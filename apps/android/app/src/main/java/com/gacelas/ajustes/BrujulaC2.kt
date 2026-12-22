package com.gacelas.ajustes

import android.annotation.SuppressLint
import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.gacelas.core.location.LocationService
import com.gacelas.core.sensores.PrecisionBrujula
import com.gacelas.core.sensores.ReglasBrujula
import com.gacelas.core.sensores.lecturaBrujulaState
import com.gacelas.ui.rememberPedirUbicacion
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import kotlinx.coroutines.delay
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.snap
import com.gacelas.ui.movimiento.Mov

private val Fucsia = Color(0xFFD946EF)
private val Ambar = Color(0xFFFBBF24)
private val RojoNorte = Color(0xFFF87171)
private val DegradadoBoton = Brush.horizontalGradient(listOf(GColors.C2Morado, Fucsia))
private val Etiqueta = GType.labelMd.copy(letterSpacing = 0.1.em, fontWeight = FontWeight.Bold)
private val Cifra = GType.metricHuge.copy(fontStyle = androidx.compose.ui.text.font.FontStyle.Normal)

/** Ultima posicion con altitud. */
private data class PosicionBrujula(val lat: Double, val lng: Double, val altitud: Double?)

@SuppressLint("MissingPermission")
private fun leerPosicion(context: Context, alLeer: (PosicionBrujula) -> Unit) {
    if (!LocationService.tienePermiso(context)) return
    runCatching {
        LocationServices.getFusedLocationProviderClient(context)
            .getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, null)
            .addOnSuccessListener { l -> if (l != null) alLeer(PosicionBrujula(l.latitude, l.longitude, if (l.hasAltitude()) l.altitude else null)) }
    }
}

@Suppress("DEPRECATION")
private fun vibradorAntiguo(context: Context): Vibrator? = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator

private fun vibrar(context: Context) {
    runCatching {
        val v = if (Build.VERSION.SDK_INT >= 31) (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
        else vibradorAntiguo(context)
        if (Build.VERSION.SDK_INT >= 26) v?.vibrate(VibrationEffect.createOneShot(200, VibrationEffect.DEFAULT_AMPLITUDE)) else vibrarAntiguo(v)
    }
}

@Suppress("DEPRECATION")
private fun vibrarAntiguo(v: Vibrator?) = v?.vibrate(200)

/** Brujula C2: rumbo enorme, rosa con grados, precision real del sensor, rumbo fijado y estado sin sensor. */
@Composable
fun BrujulaScreen(onAtras: () -> Unit, onCorrer: () -> Unit = {}) {
    val context = LocalContext.current
    var posicion by remember { mutableStateOf<PosicionBrujula?>(null) }
    val lectura by lecturaBrujulaState(posicion?.lat, posicion?.lng)
    var fijado by rememberSaveable { mutableStateOf<Float?>(null) }
    var buscando by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { leerPosicion(context) { posicion = it } }
    val pedirUbicacion = rememberPedirUbicacion { buscando = true; leerPosicion(context) { posicion = it } }

    // Mientras no llega una lectura se espera un poco antes de decir que no hay sensor.
    var esperaVencida by remember { mutableStateOf(false) }
    LaunchedEffect(lectura.rumbo == null) {
        if (lectura.rumbo == null) { delay(2500); esperaVencida = true }
    }

    val rumbo = lectura.rumbo
    val giro = if (rumbo != null) fijado?.let { ReglasBrujula.giroHacia(rumbo, it) } else null
    val fuera = giro != null && ReglasBrujula.desviado(giro)
    LaunchedEffect(fuera) { if (fuera) vibrar(context) }
    val precision = ReglasBrujula.precisionPorEstado(lectura.precision)

    Column(
        Modifier.fillMaxSize().background(GColors.C2Bg).statusBarsPadding().navigationBarsPadding()
            .verticalScroll(rememberScrollState()).padding(horizontal = 16.dp).padding(bottom = 24.dp),
    ) {
        Row(Modifier.padding(top = 8.dp, bottom = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(44.dp).clip(CircleShape).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), CircleShape)
                    .clickable(onClick = onAtras).testTag("volver-brujula"),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Volver", tint = GColors.TextPrimary) }
            Spacer(Modifier.width(12.dp))
            Text("BRÚJULA", style = GType.headlineLg, color = GColors.TextPrimary)
        }

        when {
            rumbo != null -> {
                if (ReglasBrujula.pideCalibrar(precision)) {
                    val forma = RoundedCornerShape(18.dp)
                    Column(
                        Modifier.fillMaxWidth().padding(top = 8.dp).clip(forma).background(Ambar.copy(alpha = 0.1f))
                            .border(1.dp, Ambar.copy(alpha = 0.6f), forma).padding(16.dp).testTag("aviso-calibrar"),
                    ) {
                        Text("La lectura está imprecisa", style = GType.labelLg.copy(fontSize = 16.sp, fontWeight = FontWeight.Bold), color = Ambar)
                        Text("Mueve el teléfono en un ocho, lejos de metales", style = GType.bodyMd, color = GColors.TextPrimary.copy(alpha = 0.9f))
                    }
                }
                val r = rumbo.roundToInt() % 360
                Row(
                    Modifier.fillMaxWidth().padding(top = 24.dp).testTag("rumbo"),
                    horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.Bottom,
                ) {
                    Text("$r°", style = Cifra.copy(fontSize = 84.sp, lineHeight = 86.sp), color = Color.White)
                    Spacer(Modifier.width(10.dp))
                    Text(ReglasBrujula.puntoCardinal(rumbo), style = Cifra.copy(fontSize = 42.sp, lineHeight = 60.sp), color = GColors.C2Violeta)
                }
                Text(
                    "Hacia donde apunta la parte de arriba del teléfono", style = GType.bodyMd.copy(fontSize = 15.sp), color = GColors.C2Muted,
                    textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
                )
                RosaBrujula(rumbo, fijado, Modifier.padding(top = 20.dp))
                if (fijado != null && giro != null) {
                    TarjetaBrujula(Modifier.padding(top = 20.dp).testTag("rumbo-fijado")) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                val f = fijado!!
                                Text("RUMBO FIJADO · ${f.roundToInt()}° ${ReglasBrujula.puntoCardinal(f)}", style = Etiqueta, color = Ambar)
                                Text(ReglasBrujula.textoGiro(giro), style = Cifra.copy(fontSize = 28.sp, lineHeight = 32.sp), color = Color.White, modifier = Modifier.padding(top = 4.dp))
                            }
                            Text(
                                "Quitar", style = GType.labelLg.copy(fontSize = 15.sp, fontWeight = FontWeight.Bold), color = GColors.C2Violeta,
                                modifier = Modifier.clip(RoundedCornerShape(8.dp)).clickable { fijado = null }.padding(6.dp).testTag("quitar-rumbo"),
                            )
                        }
                    }
                } else {
                    TarjetaBrujula(Modifier.padding(top = 20.dp)) {
                        val p = posicion
                        if (p != null) {
                            Row(Modifier.fillMaxWidth()) {
                                Dato(ReglasBrujula.textoAltitud(p.altitud), "Altitud", GColors.C2Cielo, Modifier.weight(1f))
                                Dato(ReglasBrujula.textoPosicion(p.lat, p.lng), "Tu posición", Color.White, Modifier.weight(1.3f))
                                if (precision != null) Dato(precision.texto, "Precisión", if (precision == PrecisionBrujula.Baja) Ambar else GColors.C2Menta, Modifier.weight(1f))
                            }
                        } else {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Column(Modifier.weight(1f)) {
                                    Text("Altitud y posición", style = GType.labelLg.copy(fontSize = 15.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                                    Text(if (buscando) "Buscando tu ubicación..." else "Salen de tu ubicación", style = GType.bodySm.copy(fontSize = 13.sp), color = GColors.C2Muted)
                                }
                                if (!buscando) {
                                    Text(
                                        "Usar mi ubicación", style = GType.labelLg.copy(fontSize = 15.sp, fontWeight = FontWeight.Bold), color = GColors.C2Violeta,
                                        modifier = Modifier.clip(RoundedCornerShape(8.dp)).clickable { pedirUbicacion() }.padding(6.dp).testTag("usar-ubicacion"),
                                    )
                                }
                                if (precision != null) Dato(precision.texto, "Precisión", GColors.C2Menta, Modifier.padding(start = 8.dp))
                            }
                        }
                    }
                    BotonDegradado("Fijar este rumbo", Modifier.padding(top = 20.dp).testTag("fijar-rumbo")) { fijado = rumbo }
                    Text(
                        "Guarda la dirección y te avisa si te desvías", style = GType.bodyMd, color = GColors.C2Muted,
                        textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 10.dp),
                    )
                }
            }
            !lectura.disponible || esperaVencida -> {
                RosaBrujula(0f, null, Modifier.padding(top = 24.dp).alpha(0.4f))
                Column(Modifier.fillMaxWidth().testTag("sin-brujula"), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("SIN BRÚJULA", style = GType.headlineXl.copy(fontSize = 38.sp, lineHeight = 42.sp), color = Color.White, modifier = Modifier.padding(top = 20.dp))
                    Text(
                        "Este dispositivo no tiene el sensor que hace falta para la brújula.", style = GType.bodyLg, color = GColors.C2Muted,
                        textAlign = TextAlign.Center, modifier = Modifier.widthIn(max = 300.dp).padding(top = 10.dp),
                    )
                }
                TarjetaBrujula(Modifier.padding(top = 28.dp)) {
                    Text("En el mapa de Correr", style = GType.labelLg.copy(fontSize = 16.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                    Text("Tu flecha muestra hacia dónde vas mientras te mueves, sin necesidad de brújula", style = GType.bodyMd, color = GColors.C2Muted, modifier = Modifier.padding(top = 4.dp))
                }
                BotonDegradado("Ir a Correr", Modifier.padding(top = 28.dp).testTag("ir-a-correr"), onClick = onCorrer)
            }
            else -> {
                RosaBrujula(0f, null, Modifier.padding(top = 40.dp).alpha(0.4f))
                Text(
                    "Buscando la brújula del teléfono...", style = GType.bodyLg, color = GColors.C2Muted,
                    textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 20.dp).testTag("buscando-brujula"),
                )
            }
        }
    }
}

@Composable
private fun Dato(valor: String, etiqueta: String, color: Color, modifier: Modifier = Modifier) {
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(valor, style = Cifra.copy(fontSize = 22.sp, lineHeight = 26.sp), color = color, maxLines = 1)
        Text(etiqueta, style = GType.bodySm.copy(fontSize = 13.sp), color = GColors.C2Muted)
    }
}

@Composable
private fun TarjetaBrujula(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    val forma = RoundedCornerShape(24.dp)
    Column(modifier.fillMaxWidth().clip(forma).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.05f), forma).padding(16.dp), content = content)
}

@Composable
private fun BotonDegradado(texto: String, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val forma = RoundedCornerShape(20.dp)
    Row(
        modifier.fillMaxWidth().height(58.dp).shadow(14.dp, forma, spotColor = GColors.C2Morado).clip(forma).background(DegradadoBoton).clickable(onClick = onClick),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Filled.CheckCircle, null, tint = Color.White, modifier = Modifier.size(20.dp))
        Spacer(Modifier.width(8.dp))
        Text(texto, style = GType.labelLg.copy(fontSize = 17.sp, fontWeight = FontWeight.Bold), color = Color.White)
    }
}

private val MARCAS = listOf(0 to "N", 45 to "NE", 90 to "E", 135 to "SE", 180 to "S", 225 to "SO", 270 to "O", 315 to "NO")
private val GRADOS = listOf(30, 60, 120, 150, 210, 240, 300, 330)

/** Rosa que gira con el rumbo; letras derechas, marcador fijo arriba y el rumbo fijado en ambar. */
@Composable
private fun RosaBrujula(rumbo: Float, fijado: Float?, modifier: Modifier = Modifier) {
    val medidor = rememberTextMeasurer()
    // La rosa gira suave hacia el nuevo rumbo y siempre por el camino corto (de 359 a 1 pasa por 0).
    val continuo = remember { floatArrayOf(rumbo) }
    val objetivo = remember(rumbo) {
        val d = ((rumbo - continuo[0]) % 360f + 540f) % 360f - 180f
        continuo[0] += d
        continuo[0]
    }
    val giro by animateFloatAsState(objetivo, if (Mov.activo) spring(stiffness = Spring.StiffnessLow) else snap(), label = "rosa-brujula")
    Canvas(modifier.fillMaxWidth().widthIn(max = 340.dp).aspectRatio(1f).testTag("rosa-brujula")) {
        val r = size.minDimension / 2f - 18.dp.toPx()
        val c = center
        fun punto(angulo: Float, radio: Float): Offset {
            val rad = (angulo - 90f) * PI.toFloat() / 180f
            return Offset(c.x + radio * cos(rad), c.y + radio * sin(rad))
        }
        drawCircle(GColors.C2Violeta.copy(alpha = 0.18f), r + 6.dp.toPx())
        drawCircle(GColors.C2Card, r)
        rotate(-giro, c) {
            for (k in 0 until 72) {
                val g = k * 5
                val largo = (if (g % 90 == 0) 14 else if (g % 30 == 0) 10 else 6).dp.toPx()
                rotate(g.toFloat(), c) {
                    drawLine(
                        if (g % 90 == 0) GColors.C2Violeta else GColors.C2Muted.copy(alpha = 0.6f),
                        Offset(c.x, c.y - r + 8.dp.toPx()), Offset(c.x, c.y - r + 8.dp.toPx() + largo),
                        (if (g % 30 == 0) 2f else 1.2f).dp.toPx(),
                    )
                }
            }
            if (fijado != null) rotate(fijado, c) {
                drawLine(Ambar, Offset(c.x, c.y - r - 2.dp.toPx()), Offset(c.x, c.y - r + 22.dp.toPx()), 3.dp.toPx())
            }
        }
        MARCAS.forEach { (g, t) ->
            val cardinal = g % 90 == 0
            texto(
                medidor, t, punto(g - giro, r * if (cardinal) 0.72f else 0.75f),
                TextStyle(fontSize = if (cardinal) 24.sp else 15.sp, fontWeight = FontWeight.ExtraBold,
                    color = if (t == "N") RojoNorte else if (cardinal) GColors.TextPrimary else GColors.C2Muted),
            )
        }
        GRADOS.forEach { g -> texto(medidor, "$g", punto(g - giro, r * 0.52f), TextStyle(fontSize = 11.sp, color = GColors.C2Muted)) }
        if (fijado != null) {
            val dif = ReglasBrujula.giroHacia(giro, fijado).toFloat()
            val radio = r + 2.dp.toPx()
            drawArc(
                Ambar, -90f, dif, false, Offset(c.x - radio, c.y - radio), Size(radio * 2, radio * 2),
                style = Stroke(5.dp.toPx(), cap = StrokeCap.Round),
            )
            drawCircle(Ambar, 8.dp.toPx(), punto(dif, radio))
        }
        val tri = Path().apply {
            moveTo(c.x, c.y - r - 16.dp.toPx())
            lineTo(c.x + 9.dp.toPx(), c.y - r - 2.dp.toPx())
            lineTo(c.x - 9.dp.toPx(), c.y - r - 2.dp.toPx())
            close()
        }
        drawPath(tri, Color.White)
        drawCircle(Color.White, 6.dp.toPx(), c)
    }
}

private fun DrawScope.texto(medidor: TextMeasurer, t: String, en: Offset, estilo: TextStyle) {
    val medido = medidor.measure(t, estilo)
    drawText(medido, topLeft = Offset(en.x - medido.size.width / 2f, en.y - medido.size.height / 2f))
}
