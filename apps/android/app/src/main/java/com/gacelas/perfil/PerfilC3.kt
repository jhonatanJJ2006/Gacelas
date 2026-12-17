package com.gacelas.perfil

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.QrCode
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.ViewInAr
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.actividad.domain.modelo.Carrera
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.actividad.domain.reglas.Estadisticas
import com.gacelas.actividad.domain.reglas.EstadisticasPerfil
import com.gacelas.actividad.domain.reglas.Geo
import com.gacelas.actividad.domain.reglas.Racha
import com.gacelas.comunidad.domain.modelo.nivelCorredor
import com.gacelas.shared.Fechas
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearMs
import com.gacelas.ui.components.AnilloC2
import com.gacelas.ui.components.BarraProgresoC2
import com.gacelas.ui.components.BotonVidrio
import com.gacelas.ui.components.FormaBotonC2
import com.gacelas.ui.components.GradienteC2
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

// Perfil C3: portada con tus calles, foto con anillo de nivel, meta de la semana y récords en carrusel.
// Misma regla y orden que la web (apps/web/src/contexts/identidad/ui/perfil/perfilVista.ts).

private val UMBRALES_NIVEL = listOf(0.0, 30.0, 150.0, 500.0)

/** Numero del nivel (1 a 4) segun km acumulados, con los umbrales de nivelCorredor. */
internal fun numeroNivel(km: Double): Int = when {
    km >= 500 -> 4
    km >= 150 -> 3
    km >= 30 -> 2
    else -> 1
}

/** Avance al siguiente nivel: fraccion 0..1, km que faltan y nombre del siguiente (null en el ultimo). */
internal data class AvanceNivel(val fraccion: Float, val faltanKm: Double, val siguiente: String?)

internal fun avanceNivel(km: Double): AvanceNivel {
    val n = numeroNivel(km)
    if (n >= UMBRALES_NIVEL.size) return AvanceNivel(1f, 0.0, null)
    val desde = UMBRALES_NIVEL[n - 1]
    val hasta = UMBRALES_NIVEL[n]
    return AvanceNivel(((km - desde) / (hasta - desde)).toFloat().coerceIn(0f, 1f), hasta - km, nivelCorredor(hasta))
}

/** Tramo del trazo con su lentitud relativa: 0 el mas rapido de la carrera, 1 el mas lento. */
internal data class TramoRitmo(val puntos: List<PuntoGps>, val lentitud: Float)

/**
 * Parte el trazo en tramos de ~[metros] y compara su ritmo con el resto de la carrera. Se usan los
 * percentiles 10 y 90 para que una pausa o un sprint no se coman toda la escala.
 */
internal fun tramosRitmo(puntos: List<PuntoGps>, metros: Double = 250.0): List<TramoRitmo> {
    if (puntos.size < 2) return emptyList()
    class Acum(val puntos: MutableList<PuntoGps>, var m: Double = 0.0, var ms: Long = 0)
    val tramos = mutableListOf<Acum>()
    var actual = Acum(mutableListOf(puntos[0]))
    for (i in 1 until puntos.size) {
        val a = puntos[i - 1]
        val b = puntos[i]
        actual.puntos += b
        actual.m += Geo.haversineM(a, b)
        actual.ms += max(0L, b.tiempoMs - a.tiempoMs)
        if (actual.m >= metros) {
            tramos += actual
            actual = Acum(mutableListOf(b))
        }
    }
    if (actual.puntos.size > 1) tramos += actual
    val ritmos = tramos.map { if (it.m > 20 && it.ms > 0) it.ms / it.m else null }
    val validos = ritmos.filterNotNull().sorted()
    if (validos.size < 2) return listOf(TramoRitmo(puntos, 0.5f))
    val rapido = validos[floor(validos.size * 0.1).toInt()]
    val lento = validos[min(validos.size - 1, floor(validos.size * 0.9).toInt())]
    return tramos.mapIndexed { i, t ->
        val r = ritmos[i]
        val lentitud = if (r == null || lento - rapido < 1e-9) 0.5f else ((r - rapido) / (lento - rapido)).toFloat().coerceIn(0f, 1f)
        TramoRitmo(t.puntos, lentitud)
    }
}

private val MENTA = Color(0xFF34D399)
private val VIOLETA = Color(0xFFC084FC)
private val ROSA = Color(0xFFF472B6)

/** Color del tramo: menta (rapido) -> violeta -> rosa (lento). */
internal fun colorRitmo(lentitud: Float): Color {
    val f = lentitud.coerceIn(0f, 1f)
    return if (f <= 0.5f) lerpColor(MENTA, VIOLETA, f / 0.5f) else lerpColor(VIOLETA, ROSA, (f - 0.5f) / 0.5f)
}

private fun lerpColor(a: Color, b: Color, t: Float) = Color(
    red = a.red + (b.red - a.red) * t, green = a.green + (b.green - a.green) * t, blue = a.blue + (b.blue - a.blue) * t, alpha = 1f,
)

/**
 * Carreras que se ven juntas en la portada: las que empiezan a menos de ~30 km de la ultima (si
 * corriste en otra ciudad no se encoge todo el mapa).
 */
internal fun carrerasDeLaZona(carreras: List<Carrera>, max: Int = 48): List<Carrera> {
    val conTrazo = carreras.sortedByDescending { it.inicioMs }.filter { it.puntos.size > 1 }
    val ref = conTrazo.firstOrNull()?.puntos?.first() ?: return emptyList()
    return conTrazo.filter { val p = it.puntos.first(); kotlin.math.abs(p.lat - ref.lat) < 0.3 && kotlin.math.abs(p.lng - ref.lng) < 0.3 }.take(max)
}

private val DISTANCIAS_TARJETA = listOf("5K" to 5.0, "10K" to 10.0, "21K" to 21.0975)

/** Carrera duena de cada récord (mismo calculo que records()): id de carrera -> distancia mas larga. */
internal fun carrerasConRecord(carreras: List<Carrera>): Map<String, String> {
    val res = linkedMapOf<String, String>()
    for ((etiqueta, km) in DISTANCIAS_TARJETA) {
        val mejor = carreras.filter { it.distanciaKm >= km && it.segundos > 0 }.minByOrNull { it.segundos / it.distanciaKm }
        if (mejor != null) res[mejor.id] = etiqueta
    }
    return res
}

/** Proyeccion plana de lat/lng al recuadro, conservando la proporcion (lng corregida por la latitud). */
private class Proyeccion(puntos: List<Pair<Double, Double>>, private val ancho: Float, private val alto: Float, private val margen: Float) {
    private val minLat = puntos.minOf { it.first }
    private val maxLat = puntos.maxOf { it.first }
    private val minLng = puntos.minOf { it.second }
    private val maxLng = puntos.maxOf { it.second }
    private val k = cos(Math.toRadians((minLat + maxLat) / 2))
    private val escala: Double
    private val dx: Float
    private val dy: Float

    init {
        val w = max((maxLng - minLng) * k, 1e-6)
        val h = max(maxLat - minLat, 1e-6)
        escala = min((ancho - 2 * margen) / w, (alto - 2 * margen) / h)
        dx = ((ancho - w * escala) / 2).toFloat()
        dy = ((alto - h * escala) / 2).toFloat()
    }

    fun offset(lat: Double, lng: Double) = Offset(dx + ((lng - minLng) * k * escala).toFloat(), dy + ((maxLat - lat) * escala).toFloat())
}

/** Portada del Perfil: todas tus carreras de la zona dibujadas juntas, la ultima mas brillante. */
@Composable
internal fun PortadaCallesPerfil(carreras: List<Carrera>, modifier: Modifier = Modifier) {
    val zona = remember(carreras) { carrerasDeLaZona(carreras) }
    Canvas(
        modifier.background(Brush.verticalGradient(listOf(Color(0xFF1B1030), Color(0xFF0B0813))))
            .semantics { contentDescription = "Mapa de las calles que corriste" }.testTag("portada-calles"),
    ) {
        val paso = 26.dp.toPx()
        var x = 0f
        while (x < size.width) { drawLine(Color.White.copy(alpha = 0.04f), Offset(x, 0f), Offset(x, size.height), 1f); x += paso }
        var y = 0f
        while (y < size.height) { drawLine(Color.White.copy(alpha = 0.04f), Offset(0f, y), Offset(size.width, y), 1f); y += paso }
        if (zona.isEmpty()) return@Canvas
        val todos = zona.flatMap { c -> c.puntos.map { it.lat to it.lng } }
        val p = Proyeccion(todos, size.width, size.height, 18.dp.toPx())
        zona.asReversed().forEachIndexed { i, c ->
            val ultima = i == zona.lastIndex
            val path = Path()
            c.puntos.forEachIndexed { j, pt ->
                val o = p.offset(pt.lat, pt.lng)
                if (j == 0) path.moveTo(o.x, o.y) else path.lineTo(o.x, o.y)
            }
            drawPath(
                path, if (ultima) VIOLETA else VIOLETA.copy(alpha = 0.35f),
                style = Stroke(width = (if (ultima) 3.dp else 2.dp).toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round),
            )
        }
    }
}

/** Foto con el anillo de avance al siguiente nivel y la insignia "Nv 2". */
@Composable
internal fun FotoConNivel(path: String?, km: Double, tamano: Dp = 104.dp) {
    val avance = avanceNivel(km)
    val n = numeroNivel(km)
    Box(Modifier.size(tamano), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val grosor = 5.dp.toPx()
            val arco = Size(size.width - grosor, size.height - grosor)
            val origen = Offset(grosor / 2, grosor / 2)
            drawArc(Color.White.copy(alpha = 0.14f), 0f, 360f, false, origen, arco, style = Stroke(grosor))
            drawArc(
                Brush.sweepGradient(listOf(MENTA, VIOLETA, ROSA, MENTA)), -90f, 360f * avance.fraccion, false, origen, arco,
                style = Stroke(grosor, cap = StrokeCap.Round),
            )
        }
        Box(Modifier.size(tamano - 16.dp).clip(CircleShape).border(3.dp, GColors.C2Bg, CircleShape)) { FotoPerfil(path, tamano - 16.dp) }
        Text(
            "Nv $n", style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = Color.White,
            modifier = Modifier.align(Alignment.BottomEnd).clip(RoundedCornerShape(50)).background(GradienteC2)
                .border(2.dp, GColors.C2Bg, RoundedCornerShape(50)).padding(horizontal = 8.dp, vertical = 2.dp).testTag("nivel-insignia"),
        )
    }
}

/**
 * Cabecera del Perfil: portada de calles, foto con nivel, acciones, nombre grande, nivel con su
 * barra y contadores en linea.
 */
@Composable
internal fun CabeceraPerfilC3(
    nombre: String?,
    usuario: String?,
    ubicacion: String?,
    bio: String?,
    fotoPath: String?,
    carreras: List<Carrera>,
    seguidores: Int,
    siguiendo: Int,
    m: Boolean,
    onEditar: () -> Unit,
    onAvatar: () -> Unit,
    onAjustes: () -> Unit,
    onQr: () -> Unit,
    onReportes: () -> Unit,
) {
    val km = remember(carreras) { carreras.sumOf { it.distanciaKm } }
    val avance = avanceNivel(km)
    Column(Modifier.fillMaxWidth()) {
        Box(Modifier.fillMaxWidth().height(208.dp)) {
            PortadaCallesPerfil(carreras, Modifier.fillMaxWidth().height(176.dp).clip(RoundedCornerShape(22.dp)))
            Row(Modifier.align(Alignment.TopEnd).padding(10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                BotonVidrio(Icons.Filled.BarChart, "Mis reportes", onReportes, tag = "ir-reportes", tamano = 42.dp)
                BotonVidrio(Icons.Filled.QrCode, "Mi tarjeta y QR", onQr, tag = "perfil-tarjeta-qr", tamano = 42.dp)
                BotonVidrio(Icons.Filled.Settings, "Configuración", onAjustes, tag = "perfil-ajustes", tamano = 42.dp)
            }
            Box(Modifier.align(Alignment.BottomStart).padding(start = 12.dp)) { FotoConNivel(fotoPath, km) }
            Row(Modifier.align(Alignment.BottomEnd), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                AccionCabecera(Icons.Filled.Edit, "Editar", "Editar perfil", onEditar, "perfil-editar", GColors.C2S2, GColors.TextPrimary)
                AccionCabecera(Icons.Filled.ViewInAr, "3D", "Editar avatar 3D", onAvatar, "perfil-avatar", GColors.C2Morado, GColors.OnPrimary)
            }
        }
        Text(
            (nombre?.takeIf { it.isNotBlank() } ?: "Tu perfil").uppercase(),
            style = GType.headlineXl.copy(fontWeight = FontWeight.Black, fontSize = 34.sp, lineHeight = 40.sp),
            color = GColors.TextPrimary, maxLines = 2, modifier = Modifier.padding(top = 10.dp).testTag("perfil-nombre"),
        )
        val linea = listOfNotNull(usuario?.takeIf { it.isNotBlank() }?.let { "@$it" }, ubicacion?.takeIf { it.isNotBlank() }).joinToString(" · ")
        if (linea.isNotEmpty()) Text(linea, style = GType.bodyMd, color = GColors.C2Muted, maxLines = 1)
        bio?.takeIf { it.isNotBlank() }?.let { Text(it, style = GType.bodyMd, color = GColors.TextPrimary, maxLines = 3, modifier = Modifier.padding(top = 4.dp).testTag("frase-perfil")) }
        Row(Modifier.fillMaxWidth().padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(
                nivelCorredor(km), style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = GColors.C2Violeta,
                modifier = Modifier.clip(RoundedCornerShape(50)).background(GColors.C2Violeta.copy(alpha = 0.14f)).padding(horizontal = 10.dp, vertical = 4.dp).testTag("nivel-perfil"),
            )
            Text(
                avance.siguiente?.let { "${Unidades.texto(avance.faltanKm, m, 0)} ${Unidades.etiquetaDistancia(m)} para ${it.removePrefix("Gacela ")}" } ?: "Nivel máximo",
                style = GType.bodySm, color = GColors.C2Muted, maxLines = 1,
            )
        }
        BarraProgresoC2(
            avance.fraccion,
            Modifier.fillMaxWidth().padding(top = 8.dp).semantics {
                contentDescription = "Progreso al siguiente nivel"
                progressBarRangeInfo = ProgressBarRangeInfo(avance.fraccion, 0f..1f)
            },
        )
        Row(Modifier.fillMaxWidth().padding(top = 14.dp).testTag("contadores"), horizontalArrangement = Arrangement.spacedBy(22.dp)) {
            Contador("${carreras.size}", "carreras", "total-carreras")
            Contador("$seguidores", "seguidores", "total-seguidores")
            Contador("$siguiendo", "siguiendo", "total-siguiendo")
        }
    }
}

@Composable
private fun AccionCabecera(icono: ImageVector, texto: String, descripcion: String, onClick: () -> Unit, tag: String, fondo: Color, color: Color) {
    Row(
        Modifier.clip(FormaBotonC2).background(fondo).clickable(onClickLabel = descripcion, role = Role.Button, onClick = onClick)
            .semantics(mergeDescendants = true) { contentDescription = descripcion }
            .padding(horizontal = 14.dp, vertical = 10.dp).testTag(tag),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icono, null, tint = color, modifier = Modifier.size(18.dp))
        Text(" $texto", style = GType.labelLg, color = color)
    }
}

@Composable
private fun Contador(valor: String, etiqueta: String, tag: String) {
    Row(Modifier.testTag(tag).semantics(mergeDescendants = true) {}, verticalAlignment = Alignment.Bottom) {
        com.gacelas.ui.movimiento.CifraTextoAnimada(valor, GType.headlineSm.copy(fontWeight = FontWeight.Bold), GColors.TextPrimary)
        Text(" $etiqueta", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.padding(bottom = 3.dp))
    }
}

private val DIAS = listOf("L", "M", "M", "J", "V", "S", "D")

/** "Esta semana": anillo con km frente a la meta, los 7 dias con un punto si corriste y la racha. */
@Composable
internal fun SemanaPerfilC3(carreras: List<Carrera>, metaKm: Int, racha: Racha, m: Boolean, onRacha: () -> Unit, ahora: Long = System.currentTimeMillis()) {
    val inicio = remember(ahora) { Estadisticas.inicioSemana(ahora) }
    val dias = remember(carreras, inicio) {
        (0 until 7).map { i ->
            val d = Fechas.sumarDias(inicio, i)
            val fin = Fechas.sumarDias(inicio, i + 1)
            carreras.any { it.inicioMs in d until fin }
        }
    }
    val km = remember(carreras, inicio) { carreras.filter { it.inicioMs in inicio until Fechas.sumarDias(inicio, 7) }.sumOf { it.distanciaKm } }
    val hoy = Fechas.diaSemana(ahora)
    val meta = metaKm.coerceAtLeast(1)
    val forma = RoundedCornerShape(20.dp)
    Row(
        Modifier.fillMaxWidth().clip(forma).background(GColors.C2Card).border(1.dp, GColors.C2Linea, forma).padding(14.dp).testTag("semana-perfil"),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        AnilloC2((km / meta).toFloat().coerceIn(0f, 1f), tamano = 84.dp, grosor = 8.dp) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(Unidades.texto(km, m, 1), style = GType.headlineSm.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                Text("de ${Unidades.texto(meta.toDouble(), m, 0)}", style = GType.labelMd, color = GColors.C2Muted)
            }
        }
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Esta semana", style = GType.titleMd, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
                Row(
                    Modifier.clip(RoundedCornerShape(50)).clickable(onClickLabel = "Ver tu racha", onClick = onRacha)
                        .background(Color(0xFFF97316).copy(alpha = 0.16f)).padding(horizontal = 8.dp, vertical = 3.dp).testTag("abrir-racha-perfil"),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Filled.LocalFireDepartment, null, tint = Color(0xFFF97316), modifier = Modifier.size(16.dp))
                    Text("${racha.diaria}", style = GType.labelLg, color = GColors.TextPrimary)
                }
            }
            val faltan = meta - km
            Text(
                if (faltan > 0.05) "Te faltan ${Unidades.texto(faltan, m, 1)} ${Unidades.etiquetaDistancia(m)} para tu meta" else "Cumpliste tu meta de la semana",
                style = GType.bodySm, color = if (faltan > 0.05) GColors.C2Muted else GColors.C2Menta,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                dias.forEachIndexed { i, corrio ->
                    Box(
                        Modifier.size(26.dp).clip(CircleShape)
                            .background(if (corrio) GradienteC2 else Brush.linearGradient(listOf(GColors.C2S2, GColors.C2S2)))
                            .border(if (i == hoy) 1.5.dp else 0.dp, if (i == hoy) GColors.C2Violeta else Color.Transparent, CircleShape)
                            .semantics { contentDescription = "${DIAS_LARGOS[i]}: ${if (corrio) "corriste" else "sin carrera"}" },
                        contentAlignment = Alignment.Center,
                    ) { Text(DIAS[i], style = GType.labelMd, color = if (corrio) Color.White else GColors.C2Muted) }
                }
            }
        }
    }
}

private val DIAS_LARGOS = listOf("Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo")

/** Récords en carrusel: 1K a 21K, la mas larga y la de mayor subida; los que faltan, punteados. */
@Composable
internal fun RecordsCarruselPerfil(carreras: List<Carrera>, m: Boolean) {
    val recs = remember(carreras) { EstadisticasPerfil.records(carreras) }
    val fecha = remember { SimpleDateFormat("d MMM", Locale("es", "EC")) }
    val larga = remember(carreras) { carreras.maxByOrNull { it.distanciaKm } }
    val subida = remember(carreras) { carreras.maxByOrNull { it.desnivelM }?.takeIf { it.desnivelM > 0 } }
    Column(Modifier.fillMaxWidth().testTag("panel-records"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Tus récords", style = GType.titleMd, color = GColors.TextPrimary)
        Row(Modifier.horizontalScroll(rememberScrollState()).testTag("records"), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            recs.forEachIndexed { i, r ->
                TarjetaRecord("Mejor ${r.etiqueta}", r.segundos?.let { formatearMs(it) }, null, destacada = i == 0 && r.segundos != null)
            }
            if (larga != null) TarjetaRecord("Más larga", "${Unidades.texto(larga.distanciaKm, m, 1)} ${Unidades.etiquetaDistancia(m)}", fecha.format(Date(larga.inicioMs)))
            if (subida != null) TarjetaRecord("Mayor subida", "+${subida.desnivelM} m", fecha.format(Date(subida.inicioMs)))
        }
    }
}

@Composable
private fun TarjetaRecord(titulo: String, valor: String?, nota: String?, destacada: Boolean = false) {
    val forma = RoundedCornerShape(18.dp)
    val base = Modifier.width(132.dp).height(104.dp).clip(forma)
    val fondo = when {
        valor == null -> base.border(1.5.dp, GColors.C2Linea, forma)
        destacada -> base.background(GradienteC2)
        else -> base.background(GColors.C2Card).border(1.dp, GColors.C2Linea, forma)
    }
    val texto = if (destacada) Color.White else GColors.TextPrimary
    Column(fondo.padding(12.dp).semantics(mergeDescendants = true) {}, verticalArrangement = Arrangement.SpaceBetween) {
        Text(titulo.uppercase(), style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = if (destacada) Color.White.copy(alpha = 0.85f) else GColors.C2Muted)
        Column {
            Text(valor ?: "Sin marca", style = if (valor != null) GType.headlineMd.copy(fontWeight = FontWeight.Bold) else GType.bodyMd, color = if (valor != null) texto else GColors.C2Muted)
            nota?.let { Text(it, style = GType.bodySm, color = if (destacada) Color.White.copy(alpha = 0.8f) else GColors.C2Muted) }
        }
    }
}

/** Pestañas del Perfil (Resumen, Carreras, Logros) con el subrayado en degradado. */
@Composable
internal fun PestanasPerfil(seleccion: Int, onSeleccion: (Int) -> Unit) {
    Row(Modifier.fillMaxWidth().testTag("pestanas-perfil"), horizontalArrangement = Arrangement.spacedBy(20.dp)) {
        listOf("Resumen", "Carreras", "Logros").forEachIndexed { i, t ->
            val activa = i == seleccion
            Column(
                Modifier.clickable(role = Role.Tab, onClick = { onSeleccion(i) })
                    .semantics { selected = activa; role = Role.Tab }.testTag("pestana-${t.lowercase()}").padding(vertical = 6.dp),
                horizontalAlignment = Alignment.Start,
            ) {
                Text(t, style = GType.headlineSm.copy(fontWeight = if (activa) FontWeight.Bold else FontWeight.Medium), color = if (activa) GColors.TextPrimary else GColors.C2Muted)
                Box(
                    Modifier.padding(top = 4.dp).width(if (activa) 28.dp else 0.dp).height(3.dp).clip(RoundedCornerShape(2.dp))
                        .background(if (activa) GradienteC2 else Brush.linearGradient(listOf(Color.Transparent, Color.Transparent))),
                )
            }
        }
    }
}
