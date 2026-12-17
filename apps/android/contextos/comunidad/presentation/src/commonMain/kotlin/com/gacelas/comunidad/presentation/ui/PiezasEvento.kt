package com.gacelas.comunidad.presentation.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.reglas.EquipoGacelas
import com.gacelas.comunidad.domain.reglas.bloqueFecha
import com.gacelas.comunidad.domain.reglas.calendarioMes
import com.gacelas.shared.Fechas
import com.gacelas.shared.ahoraMs
import com.gacelas.ui.components.BarraProgresoC2
import com.gacelas.ui.components.ChipParalelogramo
import com.gacelas.ui.components.MapaEsquemaC2
import com.gacelas.ui.components.PortadaC2
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

// Piezas del rediseno de Eventos (misma maqueta que la web, contexts/eventos/ui/piezasEvento.tsx).

/** Trazo de la ruta planificada del evento: puntos (lat, lng), desnivel positivo y perfil de altura. */
data class TrazoEvento(val puntos: List<Pair<Double, Double>>, val desnivelM: Int, val perfil: List<Int> = emptyList())

internal val TIPOS_EVENTO = listOf("grupal" to "Carrera grupal", "carrera" to "Competencia", "entrenamiento" to "Entrenamiento")
internal fun tipoTexto(t: String) = TIPOS_EVENTO.firstOrNull { it.first == t }?.second ?: "Carrera grupal"

/** Color de cada tipo: morado grupal, rosa competencia y menta entrenamiento (puntos del calendario y chips). */
internal fun colorTipo(t: String): Color = when (t) {
    "carrera" -> GColors.Rosa
    "entrenamiento" -> GColors.C2Menta
    else -> GColors.C2Morado
}

private val Blanco = Color.White
private val VeloOscuro = Color(0xD90B0813)
private val TintaOscura = Color(0xFF0B0813)

/** Sello redondo de Gacelas: la G en menta sobre negro, con aro menta. */
@Composable
internal fun LogoGacelas(tam: Dp = 40.dp, modifier: Modifier = Modifier) {
    Box(
        modifier.size(tam).clip(CircleShape).background(TintaOscura).border(maxOf(1.dp, tam / 18), GColors.C2Menta, CircleShape)
            .semantics { contentDescription = "Logo de Gacelas" },
        contentAlignment = Alignment.Center,
    ) {
        Text(
            "G", color = GColors.C2Menta,
            style = GType.titleMd.copy(fontSize = (tam.value * 0.5f).sp, fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic),
        )
    }
}

/** Check menta de cuenta verificada, al lado del nombre del equipo. */
@Composable
internal fun InsigniaVerificado(tam: Dp = 16.dp) {
    Box(Modifier.size(tam).clip(CircleShape).background(GColors.C2Menta).semantics { contentDescription = "Verificado" }, contentAlignment = Alignment.Center) {
        Text("✓", color = TintaOscura, style = GType.labelMd.copy(fontSize = (tam.value * 0.65f).sp, fontWeight = FontWeight.Black))
    }
}

/** Pastilla "Gacelas oficial" para ir encima de una portada. */
@Composable
internal fun PildoraOficial(tag: String = "pill-oficial") {
    Row(
        Modifier.clip(CircleShape).background(Color(0xCC0B0813)).border(1.dp, GColors.C2Menta.copy(alpha = 0.6f), CircleShape)
            .padding(start = 2.dp, end = 9.dp, top = 2.dp, bottom = 2.dp).testTag(tag),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        LogoGacelas(18.dp)
        Spacer(Modifier.width(5.dp))
        Text("GACELAS OFICIAL", style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.ExtraBold), color = Blanco)
    }
}

/** "Gacelas Running Team ✓" en menta, para una fila o tarjeta. */
@Composable
internal fun LineaEquipo() {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(EquipoGacelas.NOMBRE, style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Menta)
        Spacer(Modifier.width(4.dp))
        InsigniaVerificado(13.dp)
    }
}

/**
 * Tarjeta grande del carrusel "De Gacelas Running Team": portada con la pastilla oficial y el
 * precio, la fecha, el titulo, lugar y km, el tipo, quienes van con el cupo y la accion.
 */
@Composable
internal fun TarjetaOficial(
    e: Evento, trazo: TrazoEvento?, inscrito: Boolean, onClick: () -> Unit, accion: @Composable () -> Unit, modifier: Modifier = Modifier,
) {
    val total = totalInscritos(e, inscrito)
    Column(
        modifier.width(270.dp).clip(RoundedCornerShape(18.dp)).background(GColors.C2Card)
            .border(1.dp, GColors.C2Menta.copy(alpha = 0.3f), RoundedCornerShape(18.dp)).testTag("evento-oficial"),
    ) {
        Box(Modifier.clickable(onClick = onClick).semantics { contentDescription = "Ver ${e.titulo}" }) {
            FondoEvento(e, trazo, 190.dp, forma = RoundedCornerShape(topStart = 18.dp, topEnd = 18.dp)) {
                Row(Modifier.fillMaxWidth().padding(10.dp), verticalAlignment = Alignment.Top) {
                    PildoraOficial()
                    Spacer(Modifier.weight(1f))
                    if (inscrito) ChipParalelogramo("Inscrito", color = TintaOscura, fondo = Color(0xFF68DBA9))
                    else ChipPrecio(e)
                }
                Column(Modifier.align(Alignment.BottomStart).padding(12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text("${e.fecha} · ${e.hora}", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Menta, maxLines = 1)
                    Text(
                        e.titulo.uppercase(), style = GType.titleMd.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic, lineHeight = 20.sp),
                        color = Blanco, maxLines = 2,
                    )
                }
            }
        }
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("${e.ubicacion} · ${e.distanciaKm} km · ", style = GType.bodySm, color = GColors.C2Muted, maxLines = 1, modifier = Modifier.weight(1f, fill = false))
                PuntoTipo(e.tipo, 6.dp)
                Text(" " + tipoTexto(e.tipo), style = GType.labelMd, color = GColors.TextPrimary, maxLines = 1)
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                AvataresVan(total, max = 3)
                Text(
                    " " + (e.cupo?.let { "$total/$it van" } ?: "$total van"),
                    style = GType.labelMd, color = GColors.C2Muted, modifier = Modifier.weight(1f), maxLines = 1,
                )
                accion()
            }
        }
    }
}

/** Tarjeta del equipo cuando se filtra por Gacelas: sello, nombre, cuantos organiza e Instagram. */
@Composable
internal fun TarjetaEquipo(proximos: Int, onInstagram: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card)
            .border(1.dp, GColors.C2Menta.copy(alpha = 0.3f), RoundedCornerShape(20.dp)).padding(14.dp).testTag("tarjeta-equipo"),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        LogoGacelas(56.dp)
        Column(Modifier.weight(1f).padding(horizontal = 12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(EquipoGacelas.NOMBRE, style = GType.labelLg.copy(fontWeight = FontWeight.Black), color = GColors.TextPrimary, maxLines = 1)
                Spacer(Modifier.width(4.dp))
                InsigniaVerificado()
            }
            Text("@${EquipoGacelas.USUARIO} · Loja", style = GType.bodySm, color = GColors.C2Muted, maxLines = 1)
            Text(
                when (proximos) { 0 -> "Sin eventos próximos por ahora"; 1 -> "Organiza 1 evento próximo"; else -> "Organiza $proximos eventos próximos" },
                style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Menta,
            )
        }
        Text(
            "Instagram", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary,
            modifier = Modifier.clip(CircleShape).border(1.dp, GColors.C2Linea, CircleShape).clickable(onClick = onInstagram)
                .padding(horizontal = 12.dp, vertical = 8.dp).testTag("equipo-instagram"),
        )
    }
}

/** Chip "Gacelas" con el sello, primero en los filtros. */
@Composable
internal fun ChipFiltroGacelas(activo: Boolean, onClick: () -> Unit) {
    Row(
        Modifier.clip(CircleShape).border(1.dp, if (activo) GColors.C2Menta else GColors.C2Menta.copy(alpha = 0.4f), CircleShape)
            .background(if (activo) GColors.C2Menta.copy(alpha = 0.16f) else Color.Transparent).clickable(onClick = onClick)
            .semantics(mergeDescendants = true) { selected = activo }.padding(start = 3.dp, end = 12.dp, top = 3.dp, bottom = 3.dp).testTag("filtro-gacelas"),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        LogoGacelas(22.dp)
        Spacer(Modifier.width(6.dp))
        Text("Gacelas", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
    }
}

/** Total con mi inscripcion sumada (la base ya cuenta al organizador). */
internal fun totalInscritos(e: Evento, inscrito: Boolean) = e.participantes + if (inscrito && !e.creadoPorUsuario) 1 else 0

@Composable
internal fun PuntoTipo(tipo: String, tamano: Dp = 7.dp) {
    Box(Modifier.size(tamano).clip(CircleShape).background(colorTipo(tipo)))
}

/** Chip del tipo con su punto de color; sobre una foto va en blanco sobre velo oscuro. */
@Composable
internal fun ChipTipo(tipo: String, sobreFoto: Boolean = false) {
    ChipParalelogramo(
        tipoTexto(tipo), color = if (sobreFoto) Blanco else GColors.TextPrimary,
        fondo = if (sobreFoto) Color(0xCC0B0813) else GColors.C2S2, punto = colorTipo(tipo),
    )
}

/** Precio en dorado si es pagado o "Gratis" en menta. */
@Composable
internal fun ChipPrecio(e: Evento) {
    ChipParalelogramo(
        e.precioTexto(), color = if (e.esPagado) TintaOscura else Blanco,
        fondo = if (e.esPagado) Color(0xFFFFD166) else Color(0xCC09714F), tag = "chip-precio",
    )
}

/** Bloque de fecha sobre la portada: dia corto y numero. */
@Composable
internal fun FechaPortada(ms: Long?, grande: Boolean = false) {
    val (dia, numero) = ms?.let { bloqueFecha(it) } ?: ("--" to 0)
    Column(
        Modifier.clip(RoundedCornerShape(10.dp)).background(Color(0xE60B0813)).padding(horizontal = if (grande) 10.dp else 7.dp, vertical = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(dia, style = GType.labelMd.copy(fontSize = if (grande) 11.sp else 9.sp, fontWeight = FontWeight.ExtraBold), color = Color(0xFFC084FC))
        Text(if (numero == 0) "--" else "$numero", style = (if (grande) GType.headlineSm else GType.titleMd).copy(fontWeight = FontWeight.Black), color = Blanco)
    }
}

/** Barra de cupo en el color del tipo; sin cupo no se dibuja. */
@Composable
internal fun BarraCupo(inscritos: Int, cupo: Int?, tipo: String, modifier: Modifier = Modifier, alto: Dp = 4.dp) {
    if (cupo == null) return
    BarraProgresoC2(inscritos.toFloat() / cupo.coerceAtLeast(1), modifier, alto = alto, color = Brush.horizontalGradient(listOf(colorTipo(tipo), colorTipo(tipo))))
}

/** Avatares superpuestos de los que van (hasta [max]). */
@Composable
internal fun AvataresVan(cuantos: Int, max: Int = 4) {
    val n = cuantos.coerceIn(0, max)
    if (n == 0) return
    val colores = listOf(GColors.C2Morado, GColors.Rosa, GColors.C2Menta, GColors.C2Cielo)
    Box(Modifier.width((22 + (n - 1) * 16).dp).height(26.dp)) {
        repeat(n) { i ->
            Box(Modifier.padding(start = (i * 16).dp).size(26.dp).clip(CircleShape).background(colores[i % colores.size]).border(2.dp, TintaOscura, CircleShape))
        }
    }
}

/**
 * Fondo del evento: la portada si tiene foto, si no el mapa de su ruta y, sin ruta, el neon de
 * siempre. [encima] dibuja el contenido sobre el fondo.
 */
@Composable
internal fun FondoEvento(
    e: Evento, trazo: TrazoEvento?, alto: Dp, modifier: Modifier = Modifier, forma: Shape = RoundedCornerShape(18.dp),
    velo: Boolean = true, grosor: Dp = 3.dp, encima: @Composable BoxScope.() -> Unit = {},
) {
    val conMapa = e.portada.isNullOrBlank() && (trazo?.puntos?.size ?: 0) >= 2
    if (!conMapa) {
        PortadaC2(e.portada, e.titulo, modifier, alto = alto, forma = forma, velo = velo, encima = encima)
        return
    }
    Box(modifier.fillMaxWidth().height(alto).clip(forma).background(GColors.C2Card).semantics { contentDescription = "Mapa de la ruta de ${e.titulo}" }) {
        MapaEsquemaC2(trazo!!.puntos, Modifier.fillMaxSize(), marcadores = listOf(trazo.puntos.first()), grosor = grosor)
        if (velo) Box(Modifier.fillMaxSize().background(Brush.verticalGradient(0f to Color.Transparent, 0.45f to Color.Transparent, 1f to VeloOscuro)))
        encima()
    }
}

/** Portada 4:5 de la primera semana: fecha, estado o precio, titulo, datos y tipo. */
@Composable
internal fun TarjetaPortada(
    e: Evento,
    trazo: TrazoEvento?,
    inscrito: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    accion: (@Composable () -> Unit)? = null,
) {
    Column(modifier, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        PortadaSemana(e, trazo, inscrito, onClick)
        if (accion != null) {
            val total = totalInscritos(e, inscrito)
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text(
                    e.cupo?.let { "$total/$it" } ?: "$total",
                    style = GType.labelMd, color = GColors.C2Muted, modifier = Modifier.weight(1f),
                )
                accion()
            }
        }
    }
}

@Composable
private fun PortadaSemana(e: Evento, trazo: TrazoEvento?, inscrito: Boolean, onClick: () -> Unit) {
    BoxWithConstraints(Modifier.clip(RoundedCornerShape(16.dp)).clickable(onClick = onClick).semantics { contentDescription = "Ver ${e.titulo}" }.testTag("portada-evento-semana")) {
        FondoEvento(e, trazo, maxWidth * 1.25f, forma = RoundedCornerShape(16.dp), grosor = 2.dp) {
            Box(Modifier.fillMaxSize().background(Brush.verticalGradient(0f to Color.Transparent, 0.35f to Color.Transparent, 1f to VeloOscuro)))
            Row(Modifier.fillMaxWidth().padding(8.dp), verticalAlignment = Alignment.Top) {
                FechaPortada(e.inicioMs)
                Spacer(Modifier.weight(1f))
                if (inscrito) ChipParalelogramo("Inscrito", color = TintaOscura, fondo = Color(0xFF68DBA9))
                else ChipPrecio(e)
            }
            Column(Modifier.align(Alignment.BottomStart).padding(10.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                if (e.oficial) PildoraOficial()
                if (e.creadoPorUsuario) Text("Organizas tú", style = GType.labelMd.copy(fontSize = 10.sp), color = Color(0xFFC084FC))
                Text(
                    e.titulo.uppercase(), style = GType.titleMd.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic, lineHeight = 18.sp),
                    color = Blanco, maxLines = 3,
                )
                Text("${e.hora} · ${e.ubicacion} · ${e.distanciaKm} km", style = GType.bodySm.copy(fontSize = 11.sp), color = Blanco.copy(alpha = 0.8f), maxLines = 1)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    PuntoTipo(e.tipo, 6.dp)
                    Text(" " + tipoTexto(e.tipo), style = GType.labelMd.copy(fontSize = 10.sp), color = Blanco.copy(alpha = 0.8f))
                }
            }
        }
    }
}

/** Fila de las semanas siguientes: miniatura con fecha, datos, tipo, cupo y la accion a la derecha. */
@Composable
internal fun FilaEvento(e: Evento, trazo: TrazoEvento?, inscrito: Boolean, onClick: () -> Unit, accion: @Composable () -> Unit) {
    val total = totalInscritos(e, inscrito)
    Tarjeta(onClick = onClick, fondo = GColors.C2Card, padding = 10.dp, modifier = Modifier.semantics { contentDescription = "Ver ${e.titulo}" }) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(72.dp)) {
                FondoEvento(e, trazo, 72.dp, forma = RoundedCornerShape(12.dp), velo = false, grosor = 2.dp)
                Box(Modifier.align(Alignment.BottomStart).padding(4.dp)) { FechaPortada(e.inicioMs) }
                if (e.oficial) Box(Modifier.align(Alignment.TopEnd).padding(3.dp).testTag("sello-gacelas")) { LogoGacelas(20.dp) }
            }
            Column(Modifier.weight(1f).padding(horizontal = 12.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                if (e.oficial) LineaEquipo()
                Text(e.titulo, style = GType.titleMd.copy(fontWeight = FontWeight.Black), color = GColors.TextPrimary, maxLines = 2)
                Text("${e.hora} · ${e.ubicacion} · ${e.distanciaKm} km", style = GType.bodySm, color = GColors.C2Muted, maxLines = 1)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    PuntoTipo(e.tipo, 6.dp)
                    Text(tipoTexto(e.tipo), style = GType.labelMd, color = GColors.C2Muted)
                    if (e.esPagado) Text(e.precioTexto(), style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = GColors.Alerta)
                    if (e.creadoPorUsuario) Text("Organizas tú", style = GType.labelMd, color = GColors.C2Violeta)
                }
                e.cupo?.let { cupo ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        BarraCupo(minOf(total, cupo), cupo, e.tipo, Modifier.weight(1f))
                        Text(" $total/$cupo", style = GType.labelMd, color = GColors.C2Muted)
                    }
                }
            }
            accion()
        }
    }
}

/** Tira menta con el proximo evento al que voy y cuanto falta. */
@Composable
internal fun TiraProximoEvento(e: Evento, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(GColors.C2Menta.copy(alpha = 0.16f))
            .border(1.dp, GColors.C2Menta.copy(alpha = 0.5f), RoundedCornerShape(14.dp)).clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 10.dp).testTag("mi-proximo-evento"),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(8.dp).clip(CircleShape).background(GColors.C2Menta))
        Column(Modifier.weight(1f).padding(start = 10.dp)) {
            Text("TU PRÓXIMO EVENTO", style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.ExtraBold), color = GColors.C2Menta)
            Text(e.titulo, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 1)
        }
        e.inicioMs?.let { Text(textoFalta(it), style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = GColors.C2Menta) }
    }
}

/** "Falta 1 día", "Faltan 3 días", "Faltan 5 h" o "Es hoy". */
internal fun textoFalta(inicioMs: Long, ahora: Long = ahoraMs()): String {
    val f = com.gacelas.comunidad.domain.reglas.partesFalta(inicioMs, ahora)
    return when {
        f.dias == 1 -> "Falta 1 día"
        f.dias > 1 -> "Faltan ${f.dias} días"
        f.horas > 0 -> "Faltan ${f.horas} h"
        else -> "Es hoy"
    }
}

/** Perfil de altura de la ruta: linea violeta con relleno suave. */
@Composable
internal fun PerfilRuta(perfil: List<Int>, modifier: Modifier = Modifier) {
    if (perfil.size < 2) return
    val linea = GColors.C2Violeta
    Canvas(modifier.fillMaxWidth().height(64.dp).semantics { contentDescription = "Perfil de altura de la ruta" }) {
        val min = perfil.min().toFloat()
        val rango = (perfil.max() - perfil.min()).coerceAtLeast(1).toFloat()
        val paso = size.width / (perfil.size - 1)
        fun y(v: Int) = size.height - 4f - (v - min) / rango * (size.height - 8f)
        val trazo = Path().apply {
            moveTo(0f, y(perfil[0]))
            perfil.forEachIndexed { i, v -> if (i > 0) lineTo(i * paso, y(v)) }
        }
        val relleno = Path().apply { addPath(trazo); lineTo(size.width, size.height); lineTo(0f, size.height); close() }
        drawPath(relleno, Brush.verticalGradient(listOf(linea.copy(alpha = 0.35f), Color.Transparent)))
        drawPath(trazo, linea, style = Stroke(width = 3f))
        drawCircle(linea, 5f, Offset(0f, y(perfil[0])))
    }
}

private val DIAS_LARGOS = listOf("lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo")

/**
 * Calendario mensual (lunes a domingo) con puntos por tipo. Abre en el primer dia con eventos desde
 * hoy y debajo lista los de ese dia con [fila] (o una linea simple).
 */
@Composable
fun CalendarioEventos(
    eventos: List<Evento>, inscritos: Set<String>, onEvento: (String) -> Unit,
    fila: (@Composable (Evento) -> Unit)? = null,
) {
    val hoy = remember { Fechas.fecha(ahoraMs()) }
    var anio by remember { mutableIntStateOf(hoy.year) }
    var mes by remember { mutableIntStateOf(hoy.monthNumber - 1) }
    val semanas = remember(anio, mes, eventos) { calendarioMes(anio, mes, eventos) }
    val inicioHoy = remember { Fechas.inicioDia(ahoraMs()) }
    // Dia elegido por defecto: el primero del mes con eventos desde hoy (o el primero con eventos).
    var elegido by remember(anio, mes, eventos) {
        val dias = semanas.flatten().filter { it.delMes && it.eventos.isNotEmpty() }
        mutableStateOf((dias.firstOrNull { it.inicioMs >= inicioHoy } ?: dias.firstOrNull())?.inicioMs)
    }
    fun mover(d: Int) { val t = anio * 12 + mes + d; anio = t.floorDiv(12); mes = t.mod(12) }
    Tarjeta(Modifier.testTag("calendario"), fondo = GColors.C2Card) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("${nombreMesEs(mes).replaceFirstChar { it.uppercase() }} $anio", style = GType.titleMd.copy(fontWeight = FontWeight.Black), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
            IconButton(onClick = { mover(-1) }) { Icon(Icons.AutoMirrored.Filled.KeyboardArrowLeft, "Mes anterior", tint = GColors.TextPrimary) }
            IconButton(onClick = { mover(1) }) { Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, "Mes siguiente", tint = GColors.TextPrimary) }
        }
        Row { listOf("L", "M", "X", "J", "V", "S", "D").forEach { Text(it, style = GType.labelMd, color = GColors.C2Muted, modifier = Modifier.weight(1f), textAlign = TextAlign.Center) } }
        semanas.forEach { semana ->
            Row {
                semana.forEach { d ->
                    val mio = d.eventos.any { it.id in inscritos }
                    val activo = d.inicioMs == elegido
                    val esHoy = d.inicioMs == inicioHoy
                    val borde = when { activo -> Color.Transparent; mio -> GColors.C2Menta; esHoy -> GColors.C2Morado.copy(alpha = 0.7f); else -> Color.Transparent }
                    Column(
                        Modifier.weight(1f).aspectRatio(1f).padding(2.dp).clip(RoundedCornerShape(10.dp))
                            .background(if (activo) GColors.C2Morado else if (d.eventos.isNotEmpty()) GColors.C2S2 else Color.Transparent)
                            .border(1.5.dp, borde, RoundedCornerShape(10.dp))
                            .clickable(enabled = d.eventos.isNotEmpty()) { elegido = d.inicioMs }
                            .semantics(mergeDescendants = true) {
                                selected = activo
                                contentDescription = "${d.dia} de ${nombreMesEs(mes)}: ${d.eventos.size} eventos"
                            },
                        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
                    ) {
                        Text(
                            "${d.dia}", style = GType.labelMd.copy(fontWeight = if (activo) FontWeight.Black else FontWeight.Medium),
                            color = if (activo) Blanco else if (d.delMes) GColors.TextPrimary else GColors.C2Muted.copy(alpha = 0.5f),
                        )
                        if (d.eventos.isNotEmpty()) Row(horizontalArrangement = Arrangement.spacedBy(2.dp), modifier = Modifier.padding(top = 2.dp)) {
                            d.eventos.map { it.tipo }.distinct().take(3).forEach { t ->
                                Box(Modifier.size(5.dp).clip(CircleShape).background(if (activo) Blanco else colorTipo(t)))
                            }
                        }
                    }
                }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
            TIPOS_EVENTO.forEach { (k, v) ->
                Row(verticalAlignment = Alignment.CenterVertically) { PuntoTipo(k, 6.dp); Text(" $v", style = GType.labelMd.copy(fontSize = 10.sp), color = GColors.C2Muted) }
            }
        }
    }
    val delDia = semanas.flatten().firstOrNull { it.inicioMs == elegido }?.eventos.orEmpty()
    if (delDia.isNotEmpty()) {
        val f = Fechas.fecha(delDia.first().inicioMs ?: elegido ?: ahoraMs())
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("${DIAS_LARGOS[f.dayOfWeek.ordinal].replaceFirstChar { it.uppercase() }} ${f.dayOfMonth}", style = GType.titleMd.copy(fontWeight = FontWeight.Black), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
            Text(if (delDia.size == 1) "1 evento" else "${delDia.size} eventos", style = GType.labelMd, color = GColors.C2Muted)
        }
        delDia.forEach { e ->
            if (fila != null) fila(e)
            else Text("${e.titulo} · ${e.hora}", style = GType.bodyMd, color = GColors.C2Violeta, modifier = Modifier.clickable { onEvento(e.id) }.padding(vertical = 6.dp))
        }
    }
}

/** Chip de pestana en pildora con su cuenta, como la web. */
@Composable
internal fun PildoraPestana(texto: String, cuenta: Int, activa: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    Row(
        modifier.clip(CircleShape).background(if (activa) GColors.C2Morado else GColors.C2S2).clickable(onClick = onClick)
            .semantics(mergeDescendants = true) { selected = activa }.padding(horizontal = 14.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(texto, style = GType.labelLg, color = if (activa) Blanco else GColors.TextPrimary)
        Text(" $cuenta", style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = if (activa) Blanco.copy(alpha = 0.75f) else GColors.C2Muted)
    }
}

/** Chip de filtro por tipo con su punto de color ("Todos" sin punto). */
@Composable
internal fun ChipFiltroTipo(texto: String, tipo: String?, activo: Boolean, onClick: () -> Unit, tag: String) {
    Row(
        Modifier.clip(CircleShape).border(1.dp, if (activo) GColors.C2Violeta else GColors.C2Linea, CircleShape)
            .background(if (activo) GColors.C2Violeta.copy(alpha = 0.16f) else Color.Transparent).clickable(onClick = onClick)
            .semantics(mergeDescendants = true) { selected = activo }.padding(horizontal = 12.dp, vertical = 6.dp).testTag(tag),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (tipo != null) { PuntoTipo(tipo, 7.dp); Spacer(Modifier.width(6.dp)) }
        Text(texto, style = GType.labelMd, color = if (activo) GColors.C2Violeta else GColors.TextSecondary)
    }
}
