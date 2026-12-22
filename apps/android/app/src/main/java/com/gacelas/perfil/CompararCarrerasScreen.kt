package com.gacelas.perfil

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.CompareArrows
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.IosShare
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Route
import androidx.compose.material.icons.filled.SentimentDissatisfied
import androidx.compose.material.icons.filled.SentimentNeutral
import androidx.compose.material.icons.filled.SentimentSatisfied
import androidx.compose.material.icons.filled.SentimentVeryDissatisfied
import androidx.compose.material.icons.filled.SentimentVerySatisfied
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.actividad.domain.modelo.Carrera
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.actividad.domain.reglas.ComparacionCarreras
import com.gacelas.actividad.domain.reglas.FilaKm
import com.gacelas.actividad.domain.reglas.FiltroComparar
import com.gacelas.actividad.domain.reglas.PuntoVentaja
import com.gacelas.shared.Fechas
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearMs
import com.gacelas.tracking.formatearRitmo
import com.gacelas.ui.ajustesState
import com.gacelas.ui.carrerasState
import com.gacelas.ui.compartir
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import com.gacelas.ui.movimiento.entradaEscalonada
import com.gacelas.ui.movimiento.entradaLista
import com.gacelas.ui.movimiento.progresoEntrada
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.runtime.key

/*
 * Comparar carreras: primero eliges con cual medirte (tarjetas con su recorrido, las de la misma
 * ruta primero) y luego las ves frente a frente: las dos en el mapa, quien gano y por cuanto, la
 * ventaja en el camino y el km a km. Igual que la web (CompararCarreras.tsx).
 */

private val ROSA = Color(0xFFFB7185)
private val AMBAR = Color(0xFFFBBF24)
private val MAPA_FONDO = Color(0xFF0B1020)
private val FORMA_TARJETA = RoundedCornerShape(20.dp)

private fun ritmoDe(c: Carrera): Double? = if (c.distanciaKm > 0.01) c.segundos / c.distanciaKm else null

/** "Hoy", "Ayer" o "8 dic". */
private fun fechaCorta(ms: Long, ahora: Long = System.currentTimeMillis()): String {
    val hoy = Fechas.inicioDia(ahora)
    return when {
        ms >= hoy -> "Hoy"
        ms >= Fechas.sumarDias(hoy, -1) -> "Ayer"
        else -> SimpleDateFormat("d MMM", Locale("es", "EC")).format(Date(ms)).replace(".", "")
    }
}

/** "hoy", "ayer" o "el 8 dic". */
private fun elDia(ms: Long): String = when (val f = fechaCorta(ms)) {
    "Hoy" -> "hoy"
    "Ayer" -> "ayer"
    else -> "el $f"
}

/** "la de hoy", "la de ayer" o "la del 8 dic". */
private fun laDe(ms: Long): String = when (val f = fechaCorta(ms)) {
    "Hoy" -> "la de hoy"
    "Ayer" -> "la de ayer"
    else -> "la del $f"
}

private fun duracion(seg: Int): String = if (seg < 60) "$seg s" else formatearMs(seg)

private fun textoCarrera(c: Carrera, m: Boolean): String =
    "${fechaCorta(c.inicioMs)} · ${Unidades.texto(c.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)} · ${formatearMs(c.segundos)} · " +
        "${formatearRitmo(Unidades.ritmo(ritmoDe(c)?.roundToInt(), m))} ${Unidades.etiquetaRitmo(m)}"

/** Texto corto para compartir la comparacion. */
internal fun textoCompartirComparacion(a: Carrera, b: Carrera): String {
    val dt = b.segundos - a.segundos
    val ra = ritmoDe(a)
    val rb = ritmoDe(b)
    return when {
        ComparacionCarreras.distanciaParecida(a, b) && dt != 0 ->
            "${a.titulo}: ${duracion(abs(dt))} más ${if (dt > 0) "rápida" else "lenta"} que ${laDe(b.inicioMs)} " +
                "(${formatearMs(a.segundos)} frente a ${formatearMs(b.segundos)}). Comparado en Gacelas."
        ra != null && rb != null ->
            "${a.titulo} a ${formatearRitmo(ra.roundToInt())} /km frente a ${formatearRitmo(rb.roundToInt())} /km de ${laDe(b.inicioMs)}. Comparado en Gacelas."
        else -> "${a.titulo} frente a ${b.titulo}. Comparado en Gacelas."
    }
}

@Composable
fun CompararCarrerasScreen(onAtras: () -> Unit) {
    val carreras = carrerasState().value.sortedByDescending { it.inicioMs }
    val m = ajustesState().value.unidadesMetricas
    // Desde el detalle de una carrera llega la carrera A.
    var ida by rememberSaveable { mutableStateOf(CarreraAComparar.id.also { CarreraAComparar.id = null }) }
    var idb by rememberSaveable { mutableStateOf<String?>(null) }
    var viendo by rememberSaveable { mutableStateOf(false) }

    val a = carreras.firstOrNull { it.id == ida } ?: carreras.firstOrNull()
    // Sin B elegida se propone la mas reciente del filtro con que se abre (misma ruta primero).
    val sugerida = remember(a, carreras) {
        a?.let { ComparacionCarreras.candidatas(it, carreras, ComparacionCarreras.filtroInicial(it, carreras)).firstOrNull()?.id }
    }
    val bId = idb?.takeIf { it != a?.id } ?: sugerida
    val b = carreras.firstOrNull { it.id == bId }

    Box(Modifier.fillMaxSize().background(GColors.C2Bg).testTag("comparar-carreras")) {
        when {
            carreras.size < 2 || a == null -> SinCarreras(onAtras)
            viendo && b != null -> {
                BackHandler { viendo = false }
                // Al cambiar los lados se repite la entrada para que se note el cambio.
                key(a.id, b.id) { FrenteAFrente(a, b, m, onVolver = { viendo = false }, onCambiar = { ida = b.id; idb = a.id }) }
            }
            else -> Elegir(
                todas = carreras, a = a, bId = bId, m = m, onAtras = onAtras,
                onElegirA = { ida = it; idb = null },
                onElegirB = { idb = it },
                onComparar = { viendo = true },
            )
        }
    }
}

// ---------------------------------------------------------------- piezas

@Composable
private fun BotonRedondo(icono: ImageVector, descripcion: String, onClick: () -> Unit) {
    Box(
        Modifier.size(42.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.45f))
            .border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape)
            .clickable(onClickLabel = descripcion, onClick = onClick)
            .semantics { contentDescription = descripcion; role = Role.Button },
        contentAlignment = Alignment.Center,
    ) { Icon(icono, null, tint = Color.White) }
}

@Composable
private fun Cabecera(titulo: String, sub: String, onAtras: () -> Unit) {
    Row(Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        BotonRedondo(Icons.AutoMirrored.Filled.ArrowBack, "Atrás", onClick = onAtras)
        Column(Modifier.padding(start = 12.dp)) {
            Text(titulo, style = GType.titleMd.copy(fontStyle = null, fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
            Text(sub, style = GType.bodySm, color = GColors.C2Muted)
        }
    }
}

@Composable
private fun BarraInferior(contenido: @Composable () -> Unit) {
    Box(
        Modifier.fillMaxWidth().background(GColors.C2Bg.copy(alpha = 0.94f)).navigationBarsPadding()
            .padding(horizontal = 16.dp, vertical = 12.dp),
    ) { contenido() }
}

@Composable
private fun BotonPrincipal(texto: String, icono: ImageVector, tag: String, habilitado: Boolean = true, onClick: () -> Unit) {
    val forma = RoundedCornerShape(20.dp)
    Row(
        Modifier.fillMaxWidth().height(58.dp).alpha(if (habilitado) 1f else 0.5f).clip(forma)
            .background(Brush.horizontalGradient(listOf(GColors.C2Morado, Color(0xFFD946EF))))
            .clickable(enabled = habilitado, onClick = onClick).testTag(tag),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icono, null, tint = Color.White, modifier = Modifier.size(22.dp))
        Text(texto, style = GType.bodyLg.copy(fontWeight = FontWeight.SemiBold), color = Color.White, modifier = Modifier.padding(start = 8.dp))
    }
}

/** Las dos pasadas en el mismo encuadre: A violeta continua, B celeste discontinua. */
@Composable
private fun MapaDoble(a: List<PuntoGps>, b: List<PuntoGps>, modifier: Modifier, grosorDp: Float, margenDp: Float, descripcion: String) {
    val colorA = GColors.C2Violeta
    val colorB = GColors.C2Cielo
    Canvas(modifier.background(MAPA_FONDO).semantics { contentDescription = descripcion }) {
        cuadricula()
        val todos = a + b
        if (todos.size < 2) return@Canvas
        val minLat = todos.minOf { it.lat }
        val maxLat = todos.maxOf { it.lat }
        val minLng = todos.minOf { it.lng }
        val maxLng = todos.maxOf { it.lng }
        val k = cos(Math.toRadians((minLat + maxLat) / 2))
        val margen = margenDp.dp.toPx()
        val w = max((maxLng - minLng) * k, 1e-6)
        val h = max(maxLat - minLat, 1e-6)
        val escala = min((size.width - 2 * margen) / w, (size.height - 2 * margen) / h)
        val dx = ((size.width - w * escala) / 2).toFloat()
        val dy = ((size.height - h * escala) / 2).toFloat()
        fun o(p: PuntoGps) = Offset(dx + ((p.lng - minLng) * k * escala).toFloat(), dy + ((maxLat - p.lat) * escala).toFloat())
        fun camino(pts: List<PuntoGps>) = Path().apply { pts.forEachIndexed { i, p -> val q = o(p); if (i == 0) moveTo(q.x, q.y) else lineTo(q.x, q.y) } }
        val g = grosorDp.dp.toPx()
        if (a.size > 1) {
            val pa = camino(a)
            drawPath(pa, colorA.copy(alpha = 0.22f), style = Stroke(g * 3, cap = StrokeCap.Round, join = StrokeJoin.Round))
            drawPath(pa, colorA, style = Stroke(g, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        if (b.size > 1) {
            drawPath(
                camino(b), colorB,
                style = Stroke(g * 0.75f, cap = StrokeCap.Round, join = StrokeJoin.Round, pathEffect = PathEffect.dashPathEffect(floatArrayOf(g * 2f, g * 1.6f))),
            )
        }
        val ini = o(todos.first())
        drawCircle(MAPA_FONDO, g * 2f, ini)
        drawCircle(Color(0xFF34D399), g * 1.4f, ini)
    }
}

private fun DrawScope.cuadricula() {
    val paso = 22.dp.toPx()
    var x = 0f
    while (x < size.width) { drawLine(Color.White.copy(alpha = 0.06f), Offset(x, 0f), Offset(x, size.height), 1f); x += paso }
    var y = 0f
    while (y < size.height) { drawLine(Color.White.copy(alpha = 0.06f), Offset(0f, y), Offset(size.width, y), 1f); y += paso }
}

@Composable
private fun SinCarreras(onAtras: () -> Unit) {
    Column(Modifier.fillMaxSize()) {
        Cabecera("Comparar carreras", "Tus carreras frente a frente", onAtras = onAtras)
        Column(
            Modifier.padding(16.dp).fillMaxWidth().clip(FORMA_TARJETA).background(GColors.C2Card).border(1.dp, GColors.C2Linea, FORMA_TARJETA).padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Icon(Icons.AutoMirrored.Filled.CompareArrows, null, tint = GColors.C2Violeta, modifier = Modifier.size(40.dp))
            Text("Guarda al menos dos carreras para compararlas.", style = GType.bodyLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 8.dp))
            Text("Repite una ruta y verás dónde ganaste tiempo.", style = GType.bodyMd, color = GColors.C2Muted, textAlign = TextAlign.Center)
        }
    }
}

// ---------------------------------------------------------------- paso 1: elegir

@Composable
private fun TarjetaCarrera(c: Carrera, base: Carrera?, elegida: Boolean, sello: String?, m: Boolean, onElegir: () -> Unit) {
    val r = ritmoDe(c)
    val rb = base?.let { ritmoDe(it) }
    val dif = if (r != null && rb != null) (r - rb).roundToInt() else null
    val ruta = base != null && ComparacionCarreras.mismaRuta(base, c)
    Row(
        Modifier.fillMaxWidth().clip(FORMA_TARJETA)
            .background(if (elegida) GColors.C2Cielo.copy(alpha = 0.10f) else GColors.C2Card)
            .border(1.dp, if (elegida) GColors.C2Cielo.copy(alpha = 0.7f) else GColors.C2Linea, FORMA_TARJETA)
            .clickable(onClickLabel = "Elegir ${c.titulo}", onClick = onElegir)
            .semantics { selected = elegida }
            .padding(10.dp).testTag("elegir-carrera-${c.id}"),
    ) {
        MapaDoble(emptyList(), c.puntos, Modifier.size(68.dp).clip(RoundedCornerShape(12.dp)), 2f, 6f, "Recorrido de ${c.titulo}")
        Column(Modifier.weight(1f).padding(start = 12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(c.titulo, style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false))
                if (sello != null) {
                    Text(sello, style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold), color = AMBAR,
                        modifier = Modifier.padding(start = 6.dp).clip(CircleShape).background(AMBAR.copy(alpha = 0.15f)).padding(horizontal = 7.dp, vertical = 1.dp))
                }
                Spacer(Modifier.weight(1f))
                Box(
                    Modifier.size(22.dp).clip(CircleShape)
                        .then(if (elegida) Modifier.background(GColors.C2Cielo) else Modifier.border(1.dp, Color.White.copy(alpha = 0.3f), CircleShape)),
                    contentAlignment = Alignment.Center,
                ) { if (elegida) Icon(Icons.Filled.Check, null, tint = GColors.C2Bg, modifier = Modifier.size(16.dp)) }
            }
            Text(textoCarrera(c, m), style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.padding(top = 2.dp))
            Row(Modifier.fillMaxWidth().padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                if (ruta) {
                    Icon(Icons.Filled.Route, null, tint = GColors.C2Menta, modifier = Modifier.size(14.dp))
                    Text("Misma ruta", style = GType.labelMd, color = GColors.C2Menta, modifier = Modifier.padding(start = 4.dp))
                }
                Spacer(Modifier.weight(1f))
                if (dif != null) {
                    Text(
                        if (dif == 0) "Mismo ritmo" else "${if (dif > 0) "+" else "−"}${Unidades.ritmo(abs(dif), m)} s${Unidades.etiquetaRitmo(m)}",
                        style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = if (dif <= 0) GColors.C2Menta else ROSA,
                    )
                }
            }
        }
    }
}

private val FILTROS = listOf(FiltroComparar.Ruta to "Misma ruta", FiltroComparar.Parecida to "Distancia parecida", FiltroComparar.Todas to "Todas")

@Composable
private fun Elegir(
    todas: List<Carrera>,
    a: Carrera,
    bId: String?,
    m: Boolean,
    onAtras: () -> Unit,
    onElegirA: (String) -> Unit,
    onElegirB: (String) -> Unit,
    onComparar: () -> Unit,
) {
    var filtro by rememberSaveable(a.id) { mutableStateOf(ComparacionCarreras.filtroInicial(a, todas)) }
    var cambiandoA by rememberSaveable { mutableStateOf(false) }
    val lista = remember(a, todas, filtro) { ComparacionCarreras.candidatas(a, todas, filtro) }
    val mejor = if (filtro == FiltroComparar.Ruta && lista.size >= 2) lista.minByOrNull { ritmoDe(it) ?: Double.MAX_VALUE }?.id else null
    val b = todas.firstOrNull { it.id == bId }
    if (cambiandoA) BackHandler { cambiandoA = false }

    Column(Modifier.fillMaxSize()) {
        Cabecera("Comparar carreras", if (cambiandoA) "Elige la carrera base" else "Elige con cuál medirte", onAtras = { if (cambiandoA) cambiandoA = false else onAtras() })
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 14.dp, vertical = 4.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            if (cambiandoA) {
                todas.forEach { c ->
                    TarjetaCarrera(c, null, c.id == a.id, null, m) { onElegirA(c.id); cambiandoA = false }
                }
            } else {
                val forma = RoundedCornerShape(22.dp)
                Row(
                    Modifier.fillMaxWidth().clip(forma).background(Color(0xFF281C46)).border(1.dp, GColors.C2Violeta.copy(alpha = 0.5f), forma).padding(10.dp).testTag("carrera-base"),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    MapaDoble(a.puntos, emptyList(), Modifier.size(72.dp).clip(RoundedCornerShape(12.dp)), 2f, 6f, "Recorrido de ${a.titulo}")
                    Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                        Text("ESTA CARRERA", style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold), color = GColors.C2Violeta,
                            modifier = Modifier.clip(CircleShape).background(GColors.C2Violeta.copy(alpha = 0.2f)).padding(horizontal = 7.dp, vertical = 1.dp))
                        Text(a.titulo, style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
                        Text(textoCarrera(a, m), style = GType.bodySm, color = Color(0xFFBCC2D0))
                    }
                    Text("Cambiar", style = GType.labelMd, color = Color.White,
                        modifier = Modifier.clip(CircleShape).background(Color.White.copy(alpha = 0.1f)).clickable { cambiandoA = true }.padding(horizontal = 12.dp, vertical = 7.dp).testTag("cambiar-base"))
                }
                Text("Compárala con", style = GType.titleMd.copy(fontStyle = null, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.padding(top = 8.dp, start = 4.dp))
                Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FILTROS.forEach { (f, texto) ->
                        val activo = filtro == f
                        val n = ComparacionCarreras.candidatas(a, todas, f).size
                        Text(
                            "$texto  $n", style = GType.labelMd, color = if (activo) Color(0xFF0B0813) else GColors.TextPrimary,
                            modifier = Modifier.clip(CircleShape).background(if (activo) Color.White else GColors.C2S2)
                                .border(1.dp, if (activo) Color.White else GColors.C2Linea, CircleShape)
                                .clickable { filtro = f }.semantics { selected = activo }
                                .padding(horizontal = 14.dp, vertical = 8.dp).testTag("filtro-${f.name.lowercase()}"),
                        )
                    }
                }
                if (lista.isEmpty()) {
                    Column(
                        Modifier.fillMaxWidth().clip(FORMA_TARJETA).background(GColors.C2Card).border(1.dp, GColors.C2Linea, FORMA_TARJETA).padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Icon(Icons.Filled.Route, null, tint = GColors.C2Muted, modifier = Modifier.size(32.dp))
                        Text(if (filtro == FiltroComparar.Ruta) "Aún no repites esta ruta" else "No hay carreras de una distancia parecida",
                            style = GType.bodyMd.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary, textAlign = TextAlign.Center)
                        Text("Mira todas tus carreras para elegir otra.", style = GType.bodySm, color = GColors.C2Muted, textAlign = TextAlign.Center)
                        Text("Ver todas", style = GType.labelMd, color = GColors.TextPrimary,
                            modifier = Modifier.padding(top = 10.dp).clip(CircleShape).background(GColors.C2S2).clickable { filtro = FiltroComparar.Todas }.padding(horizontal = 16.dp, vertical = 8.dp))
                    }
                } else {
                    lista.forEachIndexed { i, c ->
                        Box(Modifier.entradaLista(i)) {
                            TarjetaCarrera(c, a, c.id == bId, if (c.id == mejor) "Tu mejor" else null, m) { onElegirB(c.id) }
                        }
                    }
                }
            }
            Spacer(Modifier.height(8.dp))
        }
        if (!cambiandoA) {
            BarraInferior {
                BotonPrincipal(if (b != null) "Comparar con ${laDe(b.inicioMs)}" else "Elige una carrera", Icons.AutoMirrored.Filled.CompareArrows, "comparar-boton", habilitado = b != null, onClick = onComparar)
            }
        }
    }
}

// ---------------------------------------------------------------- paso 2: frente a frente

@Composable
private fun Tarjeta(modifier: Modifier = Modifier, contenido: @Composable ColumnScope.() -> Unit) {
    val forma = RoundedCornerShape(22.dp)
    Column(modifier.entradaEscalonada().fillMaxWidth().clip(forma).background(GColors.C2Card).border(1.dp, GColors.C2Linea, forma).padding(14.dp), content = contenido)
}

@Composable
private fun ValorDuelo(v: String, gano: Boolean, derecha: Boolean, modifier: Modifier) {
    Row(modifier, horizontalArrangement = if (derecha) Arrangement.End else Arrangement.Start, verticalAlignment = Alignment.CenterVertically) {
        if (gano && derecha) Icon(Icons.Filled.CheckCircle, "Ganó", tint = GColors.C2Menta, modifier = Modifier.padding(end = 4.dp).size(16.dp))
        Text(v, style = GType.headlineSm.copy(fontSize = if (gano) 21.sp else 17.sp), color = if (gano) GColors.TextPrimary else GColors.TextSecondary, maxLines = 1)
        if (gano && !derecha) Icon(Icons.Filled.CheckCircle, "Ganó", tint = GColors.C2Menta, modifier = Modifier.padding(start = 4.dp).size(16.dp))
    }
}

/** gana: 'a', 'b' o null. */
@Composable
private fun FilaDuelo(tag: String, etiqueta: String, va: String, vb: String, delta: String, gana: Char?) {
    val color = when (gana) { 'a' -> GColors.C2Menta; 'b' -> ROSA; else -> GColors.C2Muted }
    Row(Modifier.fillMaxWidth().padding(vertical = 10.dp).testTag("cmp-$tag"), verticalAlignment = Alignment.CenterVertically) {
        ValorDuelo(va, gana == 'a', false, Modifier.weight(1f))
        Column(Modifier.widthIn(min = 80.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(etiqueta.uppercase(), style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold), color = GColors.C2Muted)
            Text(delta, style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = color,
                modifier = Modifier.padding(top = 4.dp).clip(CircleShape).background(color.copy(alpha = 0.15f)).padding(horizontal = 8.dp, vertical = 1.dp))
        }
        ValorDuelo(vb, gana == 'b', true, Modifier.weight(1f))
    }
}

@Composable
private fun GraficoVentaja(serie: List<PuntoVentaja>) {
    val menta = GColors.C2Menta
    val cielo = GColors.C2Cielo
    // La linea de ventaja se dibuja de izquierda a derecha al aparecer.
    val dibujo = progresoEntrada()
    Canvas(Modifier.fillMaxWidth().height(96.dp).semantics { contentDescription = "Ventaja acumulada en el camino" }) {
        val fin = serie.last().km.coerceAtLeast(0.001)
        val maxV = max(10, serie.maxOf { it.segundos }).toFloat()
        val minV = min(-10, serie.minOf { it.segundos }).toFloat()
        fun x(km: Double) = (km / fin * size.width).toFloat()
        fun y(s: Int) = size.height - (s - minV) / (maxV - minV) * size.height
        for (k in 1..fin.toInt()) drawLine(Color.White.copy(alpha = 0.08f), Offset(x(k.toDouble()), 0f), Offset(x(k.toDouble()), size.height), 1f)
        val linea = Path().apply { serie.forEachIndexed { i, p -> if (i == 0) moveTo(x(p.km), y(p.segundos)) else lineTo(x(p.km), y(p.segundos)) } }
        val area = Path().apply { addPath(linea); lineTo(size.width, y(0)); lineTo(0f, y(0)); close() }
        clipRect(right = size.width * dibujo.value) {
        drawPath(area, menta.copy(alpha = 0.18f))
        drawLine(cielo, Offset(0f, y(0)), Offset(size.width, y(0)), 2.dp.toPx())
        drawPath(linea, menta, style = Stroke(2.6.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        val u = serie.last()
        drawCircle(menta, 5.5.dp.toPx(), Offset(x(u.km), y(u.segundos)))
        drawCircle(Color.White, 3.dp.toPx(), Offset(x(u.km), y(u.segundos)))
        }
    }
}

@Composable
private fun TablaKm(filas: List<FilaKm>, clave: FilaKm?, fechaA: String, fechaB: String) {
    Tarjeta(Modifier.testTag("cmp-km")) {
        val st = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold)
        Row(Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 4.dp)) {
            Text("KM", style = st, color = GColors.C2Muted, modifier = Modifier.width(44.dp))
            Text(fechaA.uppercase(), style = st, color = GColors.C2Violeta, modifier = Modifier.weight(1f))
            Text(fechaB.uppercase(), style = st, color = GColors.C2Cielo, modifier = Modifier.weight(1f))
            Text("DIFERENCIA", style = st, color = GColors.C2Muted)
        }
        filas.forEach { f ->
            val destacada = clave?.numero == f.numero && f.diferencia < 0
            val forma = RoundedCornerShape(12.dp)
            val color = when { f.diferencia < 0 -> GColors.C2Menta; f.diferencia > 0 -> ROSA; else -> GColors.C2Muted }
            Row(
                Modifier.fillMaxWidth().height(36.dp).clip(forma)
                    .then(if (destacada) Modifier.background(GColors.C2Menta.copy(alpha = 0.10f)).border(1.dp, GColors.C2Menta.copy(alpha = 0.4f), forma) else Modifier)
                    .padding(horizontal = 6.dp).testTag("cmp-km-${f.numero}"),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(if (f.distanciaKm < 0.95) "%.2f".format(f.distanciaKm).replace('.', ',') else "${f.numero}", style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.width(44.dp))
                Text(formatearRitmo(f.ritmoA.roundToInt()), style = GType.headlineSm.copy(fontSize = 15.sp), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
                Text(formatearRitmo(f.ritmoB.roundToInt()), style = GType.headlineSm.copy(fontSize = 15.sp), color = GColors.TextSecondary, modifier = Modifier.weight(1f))
                Text(
                    if (f.diferencia == 0) "Igual" else "${if (f.diferencia < 0) "−" else "+"}${abs(f.diferencia)} s",
                    style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = color,
                    modifier = Modifier.clip(CircleShape).background(color.copy(alpha = 0.15f)).padding(horizontal = 10.dp, vertical = 3.dp),
                )
            }
        }
    }
}

private fun iconoSensacion(s: Int?): ImageVector = when (s) {
    1 -> Icons.Filled.SentimentVeryDissatisfied
    2 -> Icons.Filled.SentimentDissatisfied
    3 -> Icons.Filled.SentimentNeutral
    4 -> Icons.Filled.SentimentSatisfied
    5 -> Icons.Filled.SentimentVerySatisfied
    else -> Icons.Filled.Remove
}

@Composable
private fun TituloSeccion(texto: String) {
    Text(texto, style = GType.titleMd.copy(fontStyle = null, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.padding(start = 4.dp, bottom = 8.dp))
}

@Composable
private fun FrenteAFrente(a: Carrera, b: Carrera, m: Boolean, onVolver: () -> Unit, onCambiar: () -> Unit) {
    val context = LocalContext.current
    val ra = ritmoDe(a)
    val rb = ritmoDe(b)
    val parecida = ComparacionCarreras.distanciaParecida(a, b)
    val ruta = ComparacionCarreras.mismaRuta(a, b)
    val filas = remember(a, b) { ComparacionCarreras.kmAKm(a, b) }
    val serie = remember(a, b) { ComparacionCarreras.ventaja(a, b) }
    val clave = ComparacionCarreras.tramoClave(filas)
    val fa = fechaCorta(a.inicioMs)
    val fb = fechaCorta(b.inicioMs)

    // Con distancias parecidas manda el tiempo; si no, el ritmo.
    val dt = b.segundos - a.segundos
    val dr = if (ra != null && rb != null) (rb - ra).roundToInt() else 0
    val drU = Unidades.ritmo(abs(dr), m) ?: 0
    val etRitmo = Unidades.etiquetaRitmo(m)
    val veredicto = when {
        parecida && dt == 0 -> "EMPATE"
        parecida -> "${duracion(abs(dt)).uppercase()} MÁS ${if (dt > 0) "RÁPIDA" else "LENTA"}"
        dr == 0 -> "MISMO RITMO"
        else -> "$drU S${etRitmo.uppercase()} MÁS ${if (dr > 0) "RÁPIDA" else "LENTA"}"
    }
    val subtitulo = when {
        ruta && dr == 0 -> "Misma ruta y el mismo ritmo que ${laDe(b.inicioMs)}."
        ruta -> "Misma ruta: ${elDia(a.inicioMs)} fuiste $drU s$etRitmo más ${if (dr > 0) "rápido" else "lento"} que ${laDe(b.inicioMs)}."
        parecida -> "Distancia parecida en rutas distintas: el terreno también cuenta."
        else -> "Distancias distintas: el veredicto va por ritmo, no por tiempo."
    }
    val ritmoTxt = { r: Double? -> formatearRitmo(Unidades.ritmo(r?.roundToInt(), m)) }
    val dDes = a.desnivelM - b.desnivelM
    val dDist = a.distanciaKm - b.distanciaKm
    val alCompartir = { context.compartir(textoCompartirComparacion(a, b)) }

    Column(Modifier.fillMaxSize()) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            Box(Modifier.fillMaxWidth().height(300.dp)) {
                MapaDoble(a.puntos, b.puntos, Modifier.fillMaxSize(), 4.5f, 42f, "Las dos carreras en el mapa")
                Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(96.dp).background(Brush.verticalGradient(listOf(Color.Transparent, GColors.C2Bg))))
                Row(Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 16.dp, vertical = 10.dp)) {
                    BotonRedondo(Icons.AutoMirrored.Filled.ArrowBack, "Elegir otra carrera", onClick = onVolver)
                    Spacer(Modifier.weight(1f))
                    BotonRedondo(Icons.Filled.IosShare, "Compartir comparación", onClick = alCompartir)
                }
                if (a.puntos.size < 2 && b.puntos.size < 2) {
                    Text("Estas carreras no guardaron recorrido", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.align(Alignment.Center))
                }
            }
            Column(Modifier.padding(horizontal = 14.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    ChipLado(a, fa, "A", GColors.C2Violeta, Modifier.weight(1f))
                    Box(
                        Modifier.padding(horizontal = 8.dp).size(32.dp).clip(CircleShape).background(GColors.C2S2).border(1.dp, GColors.C2Linea, CircleShape)
                            .clickable(onClickLabel = "Cambiar el orden", onClick = onCambiar).testTag("cambiar-orden"),
                        contentAlignment = Alignment.Center,
                    ) { Icon(Icons.Filled.SwapHoriz, "Cambiar el orden", tint = GColors.TextPrimary, modifier = Modifier.size(18.dp)) }
                    ChipLado(b, fb, "B", GColors.C2Cielo, Modifier.weight(1f))
                }
                Column {
                    Text(veredicto, style = GType.headlineXl.copy(fontStyle = null, fontSize = 38.sp, lineHeight = 40.sp), color = GColors.TextPrimary, modifier = Modifier.testTag("cmp-veredicto"))
                    Text(subtitulo, style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.padding(top = 4.dp))
                }
                Tarjeta {
                    FilaDuelo("tiempo", "Tiempo", formatearMs(a.segundos), formatearMs(b.segundos),
                        if (dt == 0) "Igual" else "${if (dt > 0) "−" else "+"}${formatearMs(abs(dt))}",
                        if (parecida && dt != 0) (if (dt > 0) 'a' else 'b') else null)
                    FilaDuelo("ritmo", "Ritmo $etRitmo", ritmoTxt(ra), ritmoTxt(rb),
                        if (dr == 0) "Igual" else "${if (dr > 0) "−" else "+"}$drU s",
                        if (dr == 0) null else if (dr > 0) 'a' else 'b')
                    FilaDuelo("desnivel", "Subida", "+${a.desnivelM} m", "+${b.desnivelM} m",
                        if (dDes == 0) "Igual" else "${if (dDes > 0) "+" else "−"}${abs(dDes)} m", null)
                    FilaDuelo("distancia", "Distancia",
                        "${Unidades.texto(a.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)}",
                        "${Unidades.texto(b.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)}",
                        if (abs(dDist) < 0.01) "Igual" else "${if (dDist > 0) "+" else "−"}${Unidades.texto(abs(dDist), m)} ${Unidades.etiquetaDistancia(m)}", null)
                }
                if (clave != null) {
                    val gano = clave.diferencia < 0
                    val color = if (gano) GColors.C2Menta else AMBAR
                    val forma = RoundedCornerShape(20.dp)
                    Column(Modifier.fillMaxWidth().clip(forma).background(color.copy(alpha = 0.10f)).border(1.dp, color.copy(alpha = 0.4f), forma).padding(14.dp).testTag("cmp-clave")) {
                        Text(if (gano) "Dónde la ganaste" else "Dónde perdiste menos", style = GType.bodySm.copy(fontWeight = FontWeight.Bold), color = color)
                        Text(
                            if (gano) "En el km ${clave.numero} fuiste ${abs(clave.diferencia)} s más rápido que ${laDe(b.inicioMs)}."
                            else "En el km ${clave.numero} solo perdiste ${clave.diferencia} s frente a ${laDe(b.inicioMs)}.",
                            style = GType.bodySm, color = GColors.TextPrimary, modifier = Modifier.padding(top = 2.dp),
                        )
                    }
                }
                if (serie.size > 1) {
                    val final = serie.last().segundos
                    Column(Modifier.testTag("cmp-ventaja")) {
                        TituloSeccion("Ventaja en el camino")
                        Tarjeta {
                            Row {
                                Column(Modifier.weight(1f)) {
                                    Text(if (final >= 0) "A ADELANTE" else "B ADELANTE", style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold), color = if (final >= 0) GColors.C2Menta else ROSA)
                                    Text("${if (final >= 0) "+" else "−"}${duracion(abs(final))}", style = GType.headlineLg.copy(fontStyle = null), color = GColors.TextPrimary)
                                }
                                Text("al llegar", style = GType.bodySm, color = GColors.C2Muted)
                            }
                            Spacer(Modifier.height(8.dp))
                            GraficoVentaja(serie)
                            Text("Sobre la línea celeste, A va adelante; debajo, va atrás.", style = GType.bodySm.copy(fontSize = 11.sp), color = GColors.C2Muted, modifier = Modifier.padding(top = 6.dp))
                        }
                    }
                }
                if (filas.isNotEmpty()) {
                    Column {
                        TituloSeccion("Km a km")
                        TablaKm(filas, clave, fa, fb)
                    }
                } else {
                    Text("Una de las dos no guardó parciales por km, así que no hay km a km.", style = GType.bodySm, color = GColors.C2Muted)
                }
                val sa = a.sensacion
                val sb = b.sensacion
                if (sa != null || sb != null) {
                    Tarjeta(Modifier.testTag("cmp-sensacion")) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text("Cómo te sentiste", style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                                Text(
                                    when {
                                        sa == null || sb == null -> "Solo una tiene respuesta"
                                        sa == sb -> "Te sentiste igual en las dos"
                                        else -> "${elDia(if (sa > sb) a.inicioMs else b.inicioMs).replaceFirstChar { it.uppercase() }} te sentiste mejor"
                                    },
                                    style = GType.bodySm, color = GColors.C2Muted,
                                )
                            }
                            listOf(Triple(sa, fa, GColors.C2Violeta), Triple(sb, fb, GColors.C2Cielo)).forEach { (s, f, color) ->
                                Column(Modifier.width(56.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                    Icon(iconoSensacion(s), null, tint = color, modifier = Modifier.size(26.dp))
                                    Text(f, style = GType.labelMd.copy(fontSize = 10.sp), color = color)
                                }
                            }
                        }
                    }
                }
                Spacer(Modifier.height(8.dp))
            }
        }
        BarraInferior { BotonPrincipal("Compartir comparación", Icons.Filled.IosShare, "compartir-comparacion", onClick = alCompartir) }
    }
}

@Composable
private fun ChipLado(c: Carrera, fecha: String, letra: String, color: Color, modifier: Modifier) {
    val forma = RoundedCornerShape(16.dp)
    Row(
        modifier.height(52.dp).clip(forma).background(color.copy(alpha = 0.12f)).border(1.dp, color.copy(alpha = 0.6f), forma).padding(horizontal = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(24.dp).clip(CircleShape).background(color), contentAlignment = Alignment.Center) {
            Text(letra, style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = Color(0xFF0B0813))
        }
        Column(Modifier.padding(start = 8.dp)) {
            Text(fecha, style = GType.bodySm.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1)
            Text(c.titulo, style = GType.bodySm.copy(fontSize = 10.5.sp), color = GColors.C2Muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}
