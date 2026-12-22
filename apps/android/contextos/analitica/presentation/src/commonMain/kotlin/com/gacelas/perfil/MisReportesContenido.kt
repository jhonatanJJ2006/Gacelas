package com.gacelas.perfil

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Route
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.actividad.domain.modelo.Carrera
import com.gacelas.actividad.domain.reglas.EstadisticasPerfil
import com.gacelas.analitica.application.CalcularReportePersonal
import com.gacelas.analitica.application.ExportarReporte
import com.gacelas.analitica.application.FormatoExportacion
import com.gacelas.analitica.domain.InicioRuta
import com.gacelas.analitica.domain.PeriodoReporte
import com.gacelas.analitica.domain.ReportePersonal
import com.gacelas.analitica.domain.ReportesPersonales
import com.gacelas.analitica.presentation.EstadoReportes
import com.gacelas.shared.Fechas
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlin.math.roundToInt
import com.gacelas.ui.movimiento.entradaEscalonada
import androidx.compose.runtime.key
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.TransformOrigin
import com.gacelas.ui.movimiento.progresoEntrada

/** Reporte personal C2 calculado en memoria (vistas previas y pruebas); la app usa la version con [EstadoReportes]. */
@Composable
fun MisReportesContenido(
    carreras: List<Carrera>,
    ahoraMs: Long,
    onAtras: () -> Unit,
    onCompartir: (String) -> Unit,
    rutas: List<InicioRuta> = emptyList(),
) {
    var periodo by remember { mutableStateOf(PeriodoReporte.Semana) }
    var atras by remember { mutableIntStateOf(0) }
    val r = remember(carreras, periodo, ahoraMs, rutas, atras) {
        CalcularReportePersonal(carreras, periodo, ReportesPersonales.referencia(periodo, ahoraMs, atras), rutas)
    }
    MisReportesContenido(
        EstadoReportes(periodo, r, atras), { periodo = it; atras = 0 }, onAtras, onCompartir,
        onMover = { atras = (atras + it).coerceAtLeast(0) },
    )
}

/**
 * Reporte personal C2 (como la web): periodo en segmentos, navegacion entre periodos, km en grande con su
 * cambio, barras frente al periodo anterior, cuatro cifras con su diferencia, mejores marcas, racha y rutas.
 */
@Composable
fun MisReportesContenido(
    estado: EstadoReportes,
    onPeriodo: (PeriodoReporte) -> Unit,
    onAtras: () -> Unit,
    onCompartir: (String) -> Unit,
    onMover: (Int) -> Unit = {},
) {
    val r = estado.reporte
    Column(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo)) {
        Row(Modifier.fillMaxWidth().padding(start = 4.dp, end = 16.dp, top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onAtras) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Atrás", tint = GColors.TextPrimary) }
            Text("MIS REPORTES", style = GType.metricHuge.copy(fontSize = 28.sp, lineHeight = 30.sp), color = GColors.TextPrimary)
        }
        if (r == null) {
            Box(Modifier.weight(1f).fillMaxWidth().testTag("reporte-cargando")) {
                com.gacelas.ui.components.EsqueletoPantalla(etiqueta = "Calculando tu reporte")
            }
            return@Column
        }
        Column(
            Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp),
        ) {
            Segmentos(estado.periodo, onPeriodo)
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = { onMover(1) }) { Icon(Icons.Filled.ChevronLeft, "Periodo anterior", tint = GColors.C2Muted) }
                Text(
                    etiquetaRango(r), style = GType.labelLg, color = GColors.TextPrimary, textAlign = TextAlign.Center,
                    modifier = Modifier.weight(1f).testTag("rango-reporte"),
                )
                IconButton(onClick = { onMover(-1) }, enabled = estado.atras > 0, modifier = Modifier.alpha(if (estado.atras > 0) 1f else 0.3f)) {
                    Icon(Icons.Filled.ChevronRight, "Periodo siguiente", tint = GColors.C2Muted)
                }
            }
            Box(Modifier.entradaEscalonada(0)) { Distancia(r) }
            key(estado.periodo, estado.atras) { Box(Modifier.entradaEscalonada(1)) { Grafico(r) } }
            Box(Modifier.entradaEscalonada(2)) { Cifras(r) }
            Box(Modifier.entradaEscalonada(3)) { MejoresMarcas(r) }
            Box(Modifier.entradaEscalonada(4)) { Racha(r) }
            Box(Modifier.entradaEscalonada(5)) { Rutas(r) }
            Text("Solo tú ves tus reportes.", style = GType.bodySm, color = GColors.C2Muted, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        }
        Row(
            Modifier.fillMaxWidth().background(GColors.C2Bg).navigationBarsPadding().padding(horizontal = 20.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                Modifier.weight(1f).height(56.dp).clip(CircleShape)
                    .background(Brush.horizontalGradient(listOf(GColors.C2Morado, Color(0xFFD946EF))))
                    .clickable(role = Role.Button) { onCompartir(ExportarReporte(r, FormatoExportacion.Texto)) }
                    .testTag("reporte-compartir"),
                horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.Share, null, tint = Color.White, modifier = Modifier.size(20.dp))
                Text("  Compartir", style = GType.labelLg.copy(fontSize = 17.sp), color = Color.White)
            }
            Box(
                Modifier.size(56.dp).clip(CircleShape).background(GColors.C2Card).border(1.dp, GColors.C2Linea, CircleShape)
                    .clickable(onClickLabel = "Exportar CSV", role = Role.Button) { onCompartir(ExportarReporte(r, FormatoExportacion.Csv)) }
                    .testTag("reporte-csv"),
                contentAlignment = Alignment.Center,
            ) { Text("CSV", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary) }
        }
    }
}

@Composable
private fun Segmentos(actual: PeriodoReporte, onPeriodo: (PeriodoReporte) -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(CircleShape).background(GColors.C2Card).border(1.dp, GColors.C2Linea, CircleShape).padding(4.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        PeriodoReporte.entries.forEach { p ->
            val sel = p == actual
            Box(
                Modifier.weight(1f).height(40.dp).clip(CircleShape).background(if (sel) Color.White else Color.Transparent)
                    .clickable { onPeriodo(p) }.semantics { role = Role.Tab; selected = sel },
                contentAlignment = Alignment.Center,
            ) { Text(p.etiqueta, style = GType.labelLg, color = if (sel) Color.Black else GColors.C2Muted) }
        }
    }
}

@Composable
private fun Titulo(texto: String) = Text(texto.uppercase(), style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = GColors.C2Muted)

@Composable
private fun Distancia(r: ReportePersonal) {
    val sube = r.actual.km >= r.previo.km
    Column(Modifier.testTag("reporte-resumen"), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Titulo("Distancia")
        Row(verticalAlignment = Alignment.Bottom) {
            Text(ReportesPersonales.formato1(r.actual.km), style = GType.metricHuge.copy(fontSize = 80.sp, lineHeight = 78.sp), color = GColors.TextPrimary, modifier = Modifier.testTag("km-reporte"))
            Text(" km", style = GType.labelLg.copy(fontSize = 18.sp), color = GColors.C2Muted, modifier = Modifier.padding(bottom = 10.dp))
        }
        Text(
            variacion(r), style = GType.labelMd, color = if (sube) GColors.C2Menta else GColors.C2Muted,
            modifier = Modifier.clip(CircleShape).background(if (sube) GColors.C2Menta.copy(alpha = 0.15f) else Color.White.copy(alpha = 0.06f))
                .padding(horizontal = 12.dp, vertical = 5.dp).testTag("variacion-reporte"),
        )
    }
}

@Composable
private fun Grafico(r: ReportePersonal) {
    val max = maxOf(1.0, r.serie.maxOfOrNull { it.km } ?: 0.0, r.seriePrevia.maxOrNull() ?: 0.0)
    val muchas = r.serie.size > 12
    val forma = RoundedCornerShape(22.dp)
    Column(
        Modifier.fillMaxWidth().clip(forma).background(GColors.C2Card).border(1.dp, GColors.C2Linea, forma).padding(16.dp).testTag("reporte-grafico"),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(if (r.periodo == PeriodoReporte.Anio) "Por mes" else "Por día", style = GType.labelLg, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
            Leyenda(GColors.C2Violeta, "este periodo")
            Spacer(Modifier.width(10.dp))
            Leyenda(Color.White.copy(alpha = 0.15f), "anterior")
        }
        Row(Modifier.fillMaxWidth().height(128.dp), horizontalArrangement = Arrangement.spacedBy(if (muchas) 1.dp else 4.dp), verticalAlignment = Alignment.Bottom) {
            r.serie.forEachIndexed { i, b ->
                val previo = r.seriePrevia.getOrElse(i) { 0.0 }
                Column(Modifier.weight(1f).fillMaxHeight(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Bottom) {
                    if (!muchas) Text(if (b.km > 0) ReportesPersonales.formato1(b.km) else "", style = GType.bodySm.copy(fontSize = 10.sp), color = GColors.TextPrimary, maxLines = 1)
                    Row(Modifier.fillMaxWidth().weight(1f), horizontalArrangement = Arrangement.spacedBy(2.dp, Alignment.CenterHorizontally), verticalAlignment = Alignment.Bottom) {
                        Barra((previo / max).toFloat(), Brush.verticalGradient(listOf(Color.White.copy(alpha = 0.15f), Color.White.copy(alpha = 0.15f))), muchas)
                        Barra((b.km / max).toFloat(), Brush.verticalGradient(listOf(Color(0xFFE879F9), GColors.C2Morado)), muchas)
                    }
                    Text(
                        if (muchas && i % 5 != 0) "" else b.etiqueta, style = GType.bodySm.copy(fontSize = 10.sp), color = GColors.C2Muted,
                        maxLines = 1, overflow = TextOverflow.Clip,
                    )
                }
            }
        }
    }
}

@Composable
private fun Barra(fraccion: Float, color: Brush, fina: Boolean) {
    if (fraccion <= 0f) { Spacer(Modifier.width(if (fina) 3.dp else 8.dp)); return }
    // Las barras crecen desde la base al aparecer (y al cambiar de periodo).
    val crece = progresoEntrada()
    Box(
        Modifier.width(if (fina) 3.dp else 8.dp).fillMaxHeight(fraccion.coerceIn(0.03f, 1f))
            .graphicsLayer { scaleY = crece.value; transformOrigin = TransformOrigin(0.5f, 1f) }
            .clip(RoundedCornerShape(topStart = 3.dp, topEnd = 3.dp)).background(color),
    )
}

@Composable
private fun Leyenda(color: Color, texto: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(8.dp).clip(RoundedCornerShape(2.dp)).background(color))
        Text(" $texto", style = GType.bodySm.copy(fontSize = 11.sp), color = GColors.C2Muted)
    }
}

@Composable
private fun Cifras(r: ReportePersonal) {
    val a = r.actual; val p = r.previo
    val minutos = ((a.segundos - p.segundos) / 60.0).roundToInt()
    val ra = a.ritmoSegKm; val rp = p.ritmoSegKm
    val difRitmo = if (ra != null && rp != null) ra - rp else null
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Tile("Carreras", "${a.carreras}", (a.carreras - p.carreras).takeIf { it != 0 }?.let { signo(it) }, a.carreras > p.carreras, Modifier.weight(1f))
            Tile("Tiempo", ReportesPersonales.duracionTexto(a.segundos), minutos.takeIf { it != 0 }?.let { "${signo(it)} min" }, minutos > 0, Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Tile(
                "Ritmo medio", ReportesPersonales.ritmoTexto(ra), difRitmo?.takeIf { it != 0 }?.let { "${signo(it)} s" },
                difRitmo != null && difRitmo < 0, Modifier.weight(1f), GColors.C2Menta,
            )
            Tile("Subida", "+${a.desnivelM} m", (a.desnivelM - p.desnivelM).takeIf { it != 0 }?.let { "${signo(it)} m" }, a.desnivelM > p.desnivelM, Modifier.weight(1f))
        }
        Text("Cada cambio es frente a ${anterior(r.periodo)} anterior.", style = GType.bodySm, color = GColors.C2Muted)
    }
}

@Composable
private fun Tile(etiqueta: String, valor: String, cambio: String?, mejora: Boolean, modifier: Modifier, color: Color = GColors.TextPrimary) {
    val forma = RoundedCornerShape(20.dp)
    Column(modifier.clip(forma).background(GColors.C2Card).border(1.dp, GColors.C2Linea, forma).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(etiqueta, style = GType.bodySm.copy(fontSize = 13.sp), color = GColors.C2Muted, modifier = Modifier.weight(1f), maxLines = 1)
            if (cambio != null) Text(cambio, style = GType.labelMd, color = if (mejora) GColors.C2Menta else GColors.C2Muted, maxLines = 1)
        }
        Text(valor, style = GType.metricHuge.copy(fontSize = 30.sp, lineHeight = 32.sp), color = color, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 6.dp))
    }
}

@Composable
private fun MejoresMarcas(r: ReportePersonal) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Titulo("Mejores marcas del periodo")
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Marca("Más larga", ReportesPersonales.formato1(r.masLargaKm), "km", r.cuandoMasLargaMs,
                Brush.linearGradient(listOf(GColors.C2Morado, Color(0xFFD946EF))), null, Color.White)
            Marca("Mejor ritmo", ReportesPersonales.ritmoTexto(r.mejorRitmoSegKm), "/km", r.cuandoMejorRitmoMs,
                Brush.linearGradient(listOf(Color(0xB3022C22), Color(0xB3022C22))), GColors.C2Menta, GColors.C2Menta)
            Marca("Más subida", "+${r.masDesnivelM}", "m", r.cuandoMasDesnivelMs,
                Brush.linearGradient(listOf(Color(0xB3082F49), Color(0xB3082F49))), GColors.C2Cielo, GColors.C2Cielo)
        }
    }
}

@Composable
private fun Marca(titulo: String, valor: String, unidad: String, cuandoMs: Long?, fondo: Brush, borde: Color?, color: Color) {
    val forma = RoundedCornerShape(20.dp)
    Column(
        Modifier.width(160.dp).clip(forma).background(fondo)
            .then(if (borde != null) Modifier.border(1.dp, borde.copy(alpha = 0.4f), forma) else Modifier).padding(16.dp),
    ) {
        Text(titulo.uppercase(), style = GType.labelMd.copy(fontSize = 11.sp, fontWeight = FontWeight.ExtraBold), color = color.copy(alpha = 0.9f))
        Text(valor, style = GType.metricHuge.copy(fontSize = 36.sp, lineHeight = 38.sp), color = color, modifier = Modifier.padding(top = 8.dp), maxLines = 1)
        Text(unidad + (cuandoMs?.let { " · ${DIAS[Fechas.diaSemana(it)]}" } ?: ""), style = GType.bodySm, color = color.copy(alpha = 0.8f))
    }
}

@Composable
private fun Racha(r: ReportePersonal) {
    val forma = RoundedCornerShape(20.dp)
    Row(
        Modifier.fillMaxWidth().clip(forma).background(Color(0x66451A03)).border(1.dp, GColors.Alerta.copy(alpha = 0.4f), forma).padding(16.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Icon(Icons.Filled.LocalFireDepartment, null, tint = GColors.Alerta)
        Column {
            Text("${dias(r.rachaActual)} de racha", style = GType.labelLg, color = GColors.TextPrimary)
            Text("Tu mejor racha es de ${dias(r.mejorRacha)}", style = GType.bodySm, color = GColors.C2Muted)
        }
    }
}

@Composable
private fun Rutas(r: ReportePersonal) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Titulo("Rutas que más corriste")
        if (r.rutasFavoritas.isEmpty()) {
            Text("Corre una ruta guardada para verla aquí.", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.testTag("rutas-favoritas"))
            return@Column
        }
        val forma = RoundedCornerShape(20.dp)
        Column(Modifier.fillMaxWidth().clip(forma).background(GColors.C2Card).border(1.dp, GColors.C2Linea, forma).testTag("rutas-favoritas")) {
            r.rutasFavoritas.forEachIndexed { i, (nombre, n) ->
                if (i > 0) Box(Modifier.fillMaxWidth().height(1.dp).background(Color.White.copy(alpha = 0.06f)))
                Row(Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Box(Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(GColors.C2S2), contentAlignment = Alignment.Center) {
                        Icon(Icons.Filled.Route, null, tint = GColors.C2Violeta)
                    }
                    Column(Modifier.weight(1f)) {
                        Text(nombre, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text("$n ${if (n == 1) "vez" else "veces"}", style = GType.bodySm, color = GColors.C2Muted)
                    }
                }
            }
        }
    }
}

private val DIAS = listOf("lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo")

private fun dias(n: Int) = "$n ${if (n == 1) "día" else "días"}"
private fun signo(n: Int) = if (n > 0) "+$n" else "$n"
private fun anterior(p: PeriodoReporte) = when (p) { PeriodoReporte.Semana -> "la semana"; PeriodoReporte.Mes -> "el mes"; PeriodoReporte.Anio -> "el año" }

/** Igual que la web: "+200% vs. anterior", "nuevo" sin periodo anterior o "igual" sin km. */
private fun variacion(r: ReportePersonal): String {
    val a = r.actual.km; val b = r.previo.km
    if (b == 0.0) return if (a > 0) "nuevo" else "igual"
    val p = ((a - b) / b * 100).roundToInt()
    return "${if (p >= 0) "+" else ""}$p% vs. anterior"
}

/** "19 oct 2026 al 25 oct 2026", como la web. */
private fun etiquetaRango(r: ReportePersonal): String {
    fun f(ms: Long) = Fechas.fecha(ms).let { "${it.dayOfMonth} ${EstadisticasPerfil.MESES_CORTOS[it.monthNumber - 1].lowercase()} ${it.year}" }
    return "${f(r.desdeMs)} al ${f(r.hastaMs - 1)}"
}
