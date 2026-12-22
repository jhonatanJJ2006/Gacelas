package com.gacelas.correr

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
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
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.gacelas.actividad.domain.FaseCarrera
import com.gacelas.core.location.LocationService
import com.gacelas.identidad.domain.modelo.ConfigIntervalos
import com.gacelas.tracking.Avisos
import com.gacelas.tracking.EstadoRitmo
import com.gacelas.tracking.FaseIntervalo
import com.gacelas.tracking.PlanIntervalos
import com.gacelas.tracking.ReglasCronometro
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.VueltaComparada
import com.gacelas.tracking.formatearMs
import com.gacelas.tracking.formatearRitmo
import com.gacelas.tracking.intervaloMetronomoMs
import com.gacelas.ui.ajustesState
import com.gacelas.ui.aviso
import com.gacelas.ui.components.Interruptor
import com.gacelas.ui.contenedor
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

private enum class PestanaCronometro(val etiqueta: String) { Libre("Libre"), Intervalos("Intervalos"), Ritmo("Ritmo") }

private val Fucsia = Color(0xFFD946EF)
private val DegradadoBoton = Brush.linearGradient(listOf(GColors.C2Morado, Fucsia))
private val CifraGrande = GType.metricHuge.copy(fontSize = 72.sp, lineHeight = 74.sp, fontStyle = androidx.compose.ui.text.font.FontStyle.Normal)
private val EtiquetaMayus = GType.labelMd.copy(letterSpacing = 0.12.em, fontWeight = FontWeight.Bold)

/** Cronometro C2: Libre (anillo de la vuelta y vueltas comparadas), Intervalos (fase a todo color) y Ritmo (objetivo y metronomo). */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun CronometroScreen(onAtras: () -> Unit, onFin: () -> Unit) {
    val context = LocalContext.current
    val c = contenedor()
    val tracker = c.tracker
    val estado by tracker.estado.collectAsState()
    val ajustes by ajustesState()
    val m = ajustes.unidadesMetricas
    val scope = rememberCoroutineScope()
    val avisos = remember { Avisos(context) }
    DisposableEffect(Unit) { onDispose { avisos.liberar() } }
    var pestana by rememberSaveable { mutableStateOf(PestanaCronometro.Libre) }
    MantenerPantallaEncendida()
    RelojCarrera(tracker, estado)

    // Reloj de intervalos: sigue aunque se mire otra pestana.
    val config = ajustes.intervalos
    var transcurrido by rememberSaveable { mutableStateOf<Int?>(null) }
    var corriendoIntervalos by rememberSaveable { mutableStateOf(false) }
    val estadoIntervalo = transcurrido?.let { PlanIntervalos(config).estado(it) }
    LaunchedEffect(corriendoIntervalos) {
        while (corriendoIntervalos) {
            delay(1000)
            transcurrido = transcurrido?.plus(1)
        }
    }
    val claveFase = estadoIntervalo?.let { "${it.fase}-${it.ronda}" }
    var faseAnterior by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(claveFase) {
        if (claveFase != null && faseAnterior != null && faseAnterior != claveFase) avisos.cambioFase(config.sonido, config.vibracion)
        faseAnterior = claveFase
        if (estadoIntervalo?.fase == FaseIntervalo.Terminado) {
            corriendoIntervalos = false
            transcurrido = null
        }
    }
    val faseFondo = if (pestana == PestanaCronometro.Intervalos) estadoIntervalo?.fase?.takeIf { it != FaseIntervalo.Terminado } else null
    val arriba by animateColorAsState(
        when (faseFondo) {
            FaseIntervalo.Trabajo -> Color(0xFF5B2A8C)
            FaseIntervalo.Descanso -> Color(0xFF0F5148)
            else -> GColors.C2Bg
        },
        label = "fondo-cronometro",
    )

    val principal: () -> Unit = {
        when {
            estado.activa -> tracker.alternarPausa()
            LocationService.tienePermiso(context) -> empezarCarrera(context, tracker)
            else -> context.aviso("Da permiso de ubicación desde Correr")
        }
    }
    val terminar: () -> Unit = {
        if (estado.activa) {
            terminarCarrera(context, tracker)
            onFin()
        }
    }
    val controlesCarrera: @Composable () -> Unit = {
        FilaControles(
            izquierda = { BotonLado("Vuelta", activo = estado.activa, tag = "boton-vuelta-crono") { tracker.vuelta() } },
            centro = {
                BotonCentral(
                    if (!estado.activa) "Iniciar" else if (estado.fase == FaseCarrera.Pausada) "Reanudar" else "Pausar",
                    pausa = estado.fase == FaseCarrera.Corriendo, onClick = principal,
                )
            },
            derecha = {
                BotonLado(
                    "Terminar", activo = estado.activa, tag = "boton-terminar-crono",
                    onClick = { context.aviso("Mantén presionado Terminar para guardar") }, onLongClick = terminar,
                )
            },
        )
    }

    Column(
        Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(arriba, GColors.C2Bg, GColors.C2Bg)))
            .statusBarsPadding().navigationBarsPadding().verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp).padding(bottom = 24.dp),
    ) {
        Row(Modifier.padding(top = 8.dp, bottom = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(44.dp).clip(CircleShape).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), CircleShape)
                    .clickable(onClick = onAtras).testTag("volver-cronometro"),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Volver", tint = GColors.TextPrimary) }
            Spacer(Modifier.width(12.dp))
            Text("CRONÓMETRO", style = GType.headlineLg, color = GColors.TextPrimary)
        }
        Row(
            Modifier.fillMaxWidth().clip(CircleShape).background(GColors.C2Card.copy(alpha = 0.9f)).padding(4.dp),
        ) {
            PestanaCronometro.entries.forEach { p ->
                val activa = p == pestana
                Box(
                    Modifier.weight(1f).height(44.dp).clip(CircleShape)
                        .then(if (activa) Modifier.background(DegradadoBoton) else Modifier)
                        .clickable { pestana = p }.testTag("pestana-${p.name.lowercase()}"),
                    contentAlignment = Alignment.Center,
                ) { Text(p.etiqueta, style = GType.labelLg.copy(fontSize = 15.sp, fontWeight = FontWeight.Bold), color = if (activa) Color.White else GColors.C2Muted) }
            }
        }

        when (pestana) {
            PestanaCronometro.Libre -> {
                val tramo = ReglasCronometro.tramoEnCurso(estado.segundos, estado.parciales)
                Spacer(Modifier.height(28.dp))
                AnilloVuelta(
                    progreso = tramo.progreso,
                    arriba = when (estado.fase) {
                        FaseCarrera.Corriendo -> "TIEMPO TOTAL"
                        FaseCarrera.Pausada -> "EN PAUSA"
                        else -> "LISTO"
                    },
                    tiempo = formatearMs(estado.segundos),
                    abajo = "${if (tramo.vuelta) "Vuelta" else "Km"} ${tramo.numero} · ${formatearMs(tramo.segundos)}",
                )
                Text(
                    "${Unidades.texto(estado.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)} · ${formatearRitmo(Unidades.ritmo(estado.ritmoActualSegKm, m))} ${Unidades.etiquetaRitmo(m)}",
                    style = GType.bodyMd, color = GColors.C2Muted, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
                )
                controlesCarrera()
                val vueltas = ReglasCronometro.vueltasComparadas(estado.parciales, true)
                val kms = ReglasCronometro.vueltasComparadas(estado.parciales, false)
                ListaVueltas("VUELTAS", vueltas, km = false)
                if (vueltas.isNotEmpty() && kms.isNotEmpty()) Spacer(Modifier.height(20.dp))
                ListaVueltas("KILÓMETROS", kms, km = true)
                if (vueltas.isEmpty() && kms.isEmpty()) {
                    Text(
                        "Toca Vuelta para marcar un tramo. Cada kilómetro se anota solo.",
                        style = GType.bodyMd, color = GColors.C2Muted, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp),
                    )
                }
                if (estado.activa) {
                    Text(
                        "Mantén presionado Terminar para guardar tu carrera.",
                        style = GType.bodySm, color = GColors.C2Muted, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 16.dp),
                    )
                }
            }
            PestanaCronometro.Intervalos -> PanelIntervalosC2(
                config = config,
                transcurrido = transcurrido,
                corriendo = corriendoIntervalos,
                onCentral = {
                    if (transcurrido == null) {
                        avisos.cambioFase(config.sonido, config.vibracion)
                        faseAnterior = null
                        transcurrido = 0
                        corriendoIntervalos = true
                    } else {
                        corriendoIntervalos = !corriendoIntervalos
                    }
                },
                onSaltar = { transcurrido = transcurrido?.let { ReglasCronometro.inicioTramoSiguiente(config, it) } },
                onTerminar = {
                    corriendoIntervalos = false
                    transcurrido = null
                },
                onCambio = { nuevo -> scope.launch { c.ajustes.actualizar { it.copy(intervalos = nuevo) } } },
            )
            PestanaCronometro.Ritmo -> {
                val objetivo = ajustes.ritmoObjetivoSeg
                val lectura = ReglasCronometro.lecturaRitmo(estado.ritmoActualSegKm, objetivo)
                val cambiarObjetivo = { d: Int -> scope.launch { c.ajustes.actualizar { it.copy(ritmoObjetivoSeg = ReglasCronometro.ajustarObjetivoRitmo(objetivo, d)) } }; Unit }
                Spacer(Modifier.height(28.dp))
                Text("RITMO OBJETIVO", style = EtiquetaMayus, color = GColors.C2Muted, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
                Row(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                    BotonPaso(Icons.Filled.Remove, "Objetivo más rápido", 56) { cambiarObjetivo(-5) }
                    Column(Modifier.padding(horizontal = 28.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(formatearRitmo(Unidades.ritmo(objetivo, m)), style = CifraGrande.copy(fontSize = 60.sp, lineHeight = 62.sp), color = Color.White, modifier = Modifier.testTag("objetivo-ritmo"))
                        Text(if (m) "por km" else "por milla", style = GType.bodyMd, color = GColors.C2Muted)
                    }
                    BotonPaso(Icons.Filled.Add, "Objetivo más lento", 56) { cambiarObjetivo(5) }
                }
                MedidorRitmo(lectura.aguja, Modifier.padding(top = 24.dp))
                val colorRitmo = when (lectura.estado) {
                    EstadoRitmo.Dentro -> GColors.C2Menta
                    EstadoRitmo.Lento -> GColors.C2Peligro
                    EstadoRitmo.Rapido -> GColors.C2Cielo
                    EstadoRitmo.SinDato -> GColors.C2Muted
                }
                Text(
                    formatearRitmo(Unidades.ritmo(estado.ritmoActualSegKm, m)),
                    style = CifraGrande.copy(fontSize = 50.sp, lineHeight = 52.sp), color = colorRitmo, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth(),
                )
                Text(lectura.texto, style = GType.labelLg.copy(fontSize = 15.sp), color = GColors.TextPrimary, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 6.dp).testTag("lectura-ritmo"))
                controlesCarrera()
                TarjetaMetronomo(ajustes.metronomoBpm, avisos) { bpm -> scope.launch { c.ajustes.actualizar { it.copy(metronomoBpm = bpm) } } }
            }
        }
    }
}

@Composable
private fun FilaControles(izquierda: @Composable () -> Unit, centro: @Composable () -> Unit, derecha: @Composable () -> Unit) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 24.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        izquierda(); centro(); derecha()
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun BotonLado(texto: String, activo: Boolean, tag: String, onLongClick: (() -> Unit)? = null, onClick: () -> Unit) {
    Box(
        Modifier.size(76.dp).alpha(if (activo) 1f else 0.35f).clip(CircleShape).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), CircleShape)
            .combinedClickable(enabled = activo, onClick = onClick, onLongClick = onLongClick).semantics { contentDescription = texto }.testTag(tag),
        contentAlignment = Alignment.Center,
    ) { Text(texto, style = GType.labelLg, color = GColors.TextPrimary) }
}

@Composable
private fun BotonCentral(descripcion: String, pausa: Boolean, onClick: () -> Unit) {
    Box(
        Modifier.size(96.dp).shadow(18.dp, CircleShape, spotColor = GColors.C2Morado).clip(CircleShape).background(DegradadoBoton)
            .clickable(onClickLabel = descripcion, onClick = onClick).testTag("boton-principal-crono"),
        contentAlignment = Alignment.Center,
    ) { Icon(if (pausa) Icons.Filled.Pause else Icons.Filled.PlayArrow, descripcion, tint = Color.White, modifier = Modifier.size(48.dp)) }
}

@Composable
private fun BotonPaso(icono: ImageVector, descripcion: String, tamano: Int = 40, onClick: () -> Unit) {
    Box(
        Modifier.size(tamano.dp).clip(CircleShape).background(if (tamano > 40) GColors.C2Card else GColors.C2S2).clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) { Icon(icono, descripcion, tint = GColors.TextPrimary, modifier = Modifier.size(if (tamano > 40) 24.dp else 18.dp)) }
}

/** Anillo de la vuelta en curso con el tiempo total en el centro. */
@Composable
private fun AnilloVuelta(progreso: Float, arriba: String, tiempo: String, abajo: String) {
    val p by animateFloatAsState(progreso, label = "anillo-vuelta")
    Box(Modifier.fillMaxWidth().height(272.dp), contentAlignment = Alignment.Center) {
        Canvas(Modifier.size(260.dp)) {
            val grosor = 10.dp.toPx()
            val r = (size.minDimension - grosor) / 2f - 6.dp.toPx()
            val esquina = Offset(center.x - r, center.y - r)
            drawCircle(Color.White.copy(alpha = 0.08f), r, style = Stroke(grosor))
            drawArc(Brush.linearGradient(listOf(GColors.C2Morado, Fucsia)), -90f, 360f * p, false, esquina, Size(r * 2, r * 2), style = Stroke(grosor, cap = StrokeCap.Round))
            val ang = (p * 360f - 90f) * PI.toFloat() / 180f
            drawCircle(Color.White, 9.dp.toPx(), Offset(center.x + r * cos(ang), center.y + r * sin(ang)))
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(arriba, style = EtiquetaMayus, color = GColors.C2Muted)
            Text(tiempo, style = CifraGrande, color = Color.White, modifier = Modifier.testTag("crono-tiempo"))
            Text(abajo, style = GType.labelLg.copy(fontSize = 16.sp), color = GColors.C2Violeta)
        }
    }
}

@Composable
private fun ListaVueltas(titulo: String, vueltas: List<VueltaComparada>, km: Boolean) {
    if (vueltas.isEmpty()) return
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(titulo, style = EtiquetaMayus, color = GColors.C2Muted)
        vueltas.reversed().forEach { v ->
            val dif = v.diferencia
            val forma = RoundedCornerShape(16.dp)
            Row(
                Modifier.fillMaxWidth().height(56.dp).clip(forma)
                    .background(if (v.mejor) GColors.C2Menta.copy(alpha = 0.1f) else GColors.C2Card)
                    .then(if (v.mejor) Modifier.border(1.dp, GColors.C2Menta.copy(alpha = 0.4f), forma) else Modifier)
                    .padding(horizontal = 16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(if (km) "Km ${v.numero}" else "Vuelta ${v.numero}", style = GType.labelLg.copy(fontSize = 16.sp), color = GColors.TextPrimary)
                if (v.mejor) {
                    Spacer(Modifier.width(8.dp))
                    Text(
                        "MEJOR", style = GType.labelMd.copy(fontSize = 11.sp, fontWeight = FontWeight.Bold), color = GColors.C2Menta,
                        modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(GColors.C2Menta.copy(alpha = 0.2f)).padding(horizontal = 8.dp, vertical = 2.dp),
                    )
                }
                Spacer(Modifier.weight(1f))
                Text(formatearMs(v.segundos), style = GType.labelLg.copy(fontSize = 17.sp), color = GColors.TextPrimary)
                Text(
                    dif?.let { ReglasCronometro.textoDiferencia(it) }.orEmpty(),
                    style = GType.labelLg.copy(fontSize = 15.sp),
                    color = when {
                        dif == null -> GColors.C2Muted
                        dif > 0 -> GColors.C2Peligro
                        else -> GColors.C2Menta
                    },
                    textAlign = TextAlign.End, modifier = Modifier.width(60.dp),
                )
            }
        }
    }
}

/** Intervalos: fase a todo color, cuenta atras enorme, barra del entreno completo y resumen editable. */
@Composable
private fun PanelIntervalosC2(
    config: ConfigIntervalos,
    transcurrido: Int?,
    corriendo: Boolean,
    onCentral: () -> Unit,
    onSaltar: () -> Unit,
    onTerminar: () -> Unit,
    onCambio: (ConfigIntervalos) -> Unit,
) {
    var editando by rememberSaveable { mutableStateOf(false) }
    val t = transcurrido ?: 0
    val estado = transcurrido?.let { PlanIntervalos(config).estado(it) }?.takeIf { it.fase != FaseIntervalo.Terminado }
    Column(Modifier.fillMaxWidth().padding(top = 32.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        if (estado != null) {
            Text(if (estado.fase == FaseIntervalo.Trabajo) "TRABAJO" else "DESCANSO", style = GType.headlineXl.copy(fontSize = 46.sp, lineHeight = 48.sp), color = Color.White)
            Text(
                "Ronda ${estado.ronda} de ${config.rondas} · ${if (estado.fase == FaseIntervalo.Trabajo) "ritmo fuerte" else "trotando suave"}",
                style = GType.labelLg.copy(fontSize = 16.sp), color = Color.White.copy(alpha = 0.85f), modifier = Modifier.padding(top = 6.dp),
            )
            Text(formatearMs(estado.restanteSeg), style = CifraGrande.copy(fontSize = 120.sp, lineHeight = 122.sp), color = Color.White, modifier = Modifier.padding(top = 8.dp).testTag("intervalo-restante"))
            Text(if (corriendo) ReglasCronometro.textoTramoSiguiente(config, t) else "En pausa", style = GType.labelLg.copy(fontSize = 16.sp), color = GColors.C2Menta)
        } else {
            Text("LISTO", style = GType.headlineXl.copy(fontSize = 46.sp, lineHeight = 48.sp), color = Color.White)
            Text("${config.rondas} rondas · empieza con trabajo", style = GType.labelLg.copy(fontSize = 16.sp), color = GColors.C2Muted, modifier = Modifier.padding(top = 6.dp))
            Text(formatearMs(PlanIntervalos(config).duracionTotalSeg), style = CifraGrande.copy(fontSize = 90.sp, lineHeight = 92.sp), color = Color.White, modifier = Modifier.padding(top = 8.dp))
            Text("Duración total del entreno", style = GType.bodyMd, color = GColors.C2Muted)
        }
    }
    Spacer(Modifier.height(24.dp))
    BarraEntreno(config, t)
    Row(Modifier.fillMaxWidth().padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Text("Trabajo", style = GType.labelMd.copy(fontSize = 13.sp), color = GColors.C2Violeta)
        Spacer(Modifier.width(16.dp))
        Text("Descanso", style = GType.labelMd.copy(fontSize = 13.sp), color = GColors.C2Menta)
        Spacer(Modifier.weight(1f))
        Text("faltan ${formatearMs(ReglasCronometro.faltan(config, t))}", style = GType.labelMd.copy(fontSize = 13.sp), color = Color.White.copy(alpha = 0.75f))
    }
    FilaControles(
        izquierda = { BotonLado("Saltar", activo = transcurrido != null, tag = "saltar-tramo", onClick = onSaltar) },
        centro = { BotonCentral(if (transcurrido == null) "Iniciar intervalos" else if (corriendo) "Pausar intervalos" else "Seguir intervalos", pausa = corriendo, onClick = onCentral) },
        derecha = { BotonLado("Terminar", activo = transcurrido != null, tag = "terminar-intervalos", onClick = onTerminar) },
    )
    TarjetaCrono {
        Row(verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(1f)) {
                Text("ESTE ENTRENO", style = EtiquetaMayus, color = GColors.C2Muted)
                Text(ReglasCronometro.resumenEntreno(config), style = GType.labelLg.copy(fontSize = 17.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.padding(top = 4.dp))
                Text(ReglasCronometro.textoAvisos(config), style = GType.bodySm.copy(fontSize = 13.sp), color = GColors.C2Muted, modifier = Modifier.padding(top = 2.dp))
            }
            if (transcurrido == null) {
                Text(
                    if (editando) "Listo" else "Editar", style = GType.labelLg.copy(fontSize = 15.sp, fontWeight = FontWeight.Bold), color = GColors.C2Violeta,
                    modifier = Modifier.clip(RoundedCornerShape(8.dp)).clickable { editando = !editando }.padding(6.dp).testTag("editar-entreno"),
                )
            }
        }
        if (editando && transcurrido == null) {
            Box(Modifier.fillMaxWidth().padding(vertical = 12.dp).height(1.dp).background(Color.White.copy(alpha = 0.1f)))
            FilaPaso("Trabajo", formatearMs(config.trabajoSeg), { onCambio(config.copy(trabajoSeg = ReglasCronometro.ajustarTrabajo(config, -10))) }, { onCambio(config.copy(trabajoSeg = ReglasCronometro.ajustarTrabajo(config, 10))) })
            FilaPaso("Descanso", formatearMs(config.descansoSeg), { onCambio(config.copy(descansoSeg = ReglasCronometro.ajustarDescanso(config, -10))) }, { onCambio(config.copy(descansoSeg = ReglasCronometro.ajustarDescanso(config, 10))) })
            FilaPaso("Rondas", "${config.rondas}", { onCambio(config.copy(rondas = ReglasCronometro.ajustarRondas(config, -1))) }, { onCambio(config.copy(rondas = ReglasCronometro.ajustarRondas(config, 1))) })
            FilaInterruptor("Vibración", config.vibracion) { onCambio(config.copy(vibracion = it)) }
            FilaInterruptor("Sonido", config.sonido) { onCambio(config.copy(sonido = it)) }
        }
    }
}

/** Un segmento por tramo, proporcional a su duracion. */
@Composable
private fun BarraEntreno(config: ConfigIntervalos, transcurrido: Int) {
    val tramos = ReglasCronometro.tramos(config)
    val actual = ReglasCronometro.indiceTramo(config, transcurrido)
    var inicio = 0
    Row(Modifier.fillMaxWidth().height(10.dp).testTag("barra-entreno"), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        tramos.forEachIndexed { i, tr ->
            val desde = inicio
            inicio += tr.segundos
            val lleno = when {
                i < actual -> 1f
                i == actual -> ((transcurrido - desde).toFloat() / tr.segundos).coerceIn(0f, 1f)
                else -> 0f
            }
            Box(Modifier.weight(tr.segundos.toFloat().coerceAtLeast(1f)).fillMaxHeight().clip(CircleShape).background(Color.White.copy(alpha = 0.1f))) {
                if (lleno > 0f) Box(Modifier.fillMaxHeight().fillMaxWidth(lleno).background(if (tr.trabajo) GColors.C2Violeta else GColors.C2Menta))
            }
        }
    }
}

@Composable
private fun TarjetaCrono(content: @Composable ColumnScope.() -> Unit) {
    val forma = RoundedCornerShape(24.dp)
    Column(Modifier.fillMaxWidth().clip(forma).background(GColors.C2Card.copy(alpha = 0.92f)).border(1.dp, Color.White.copy(alpha = 0.05f), forma).padding(16.dp), content = content)
}

@Composable
private fun FilaPaso(etiqueta: String, valor: String, onMenos: () -> Unit, onMas: () -> Unit) {
    Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(etiqueta, style = GType.bodyLg, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
        BotonPaso(Icons.Filled.Remove, "Menos $etiqueta", onClick = onMenos)
        Text(valor, style = GType.labelLg.copy(fontSize = 16.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, textAlign = TextAlign.Center, modifier = Modifier.width(60.dp))
        BotonPaso(Icons.Filled.Add, "Más $etiqueta", onClick = onMas)
    }
}

@Composable
private fun FilaInterruptor(etiqueta: String, activo: Boolean, onCambio: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(etiqueta, style = GType.bodyLg, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
        Interruptor(activo, onCambio)
    }
}

/** Medidor semicircular: izquierda lento, centro en ritmo, derecha rapido. */
@Composable
private fun MedidorRitmo(aguja: Float, modifier: Modifier = Modifier) {
    val a by animateFloatAsState(aguja, label = "aguja-ritmo")
    Box(modifier.fillMaxWidth().height(150.dp)) {
        Canvas(Modifier.fillMaxSize()) {
            val grosor = 12.dp.toPx()
            val r = minOf(size.width / 2f, size.height) - grosor - 4.dp.toPx()
            val centro = Offset(size.width / 2f, size.height - 20.dp.toPx())
            val esquina = Offset(centro.x - r, centro.y - r)
            val caja = Size(r * 2, r * 2)
            fun grados(v: Float) = 180f + (v + 1f) / 2f * 180f
            drawArc(Color(0xFFB04A5A), grados(-1f), grados(-0.34f) - grados(-1f), false, esquina, caja, style = Stroke(grosor, cap = StrokeCap.Round))
            drawArc(Color(0xFF3F9A76), grados(-0.3f), grados(0.3f) - grados(-0.3f), false, esquina, caja, style = Stroke(grosor))
            drawArc(Color(0xFF5A86B0), grados(0.34f), grados(1f) - grados(0.34f), false, esquina, caja, style = Stroke(grosor, cap = StrokeCap.Round))
            val ang = grados(a) * PI.toFloat() / 180f
            val largo = r - 14.dp.toPx()
            drawLine(Color.White, centro, Offset(centro.x + largo * cos(ang), centro.y + largo * sin(ang)), 4.dp.toPx(), StrokeCap.Round)
            drawCircle(Color.White, 9.dp.toPx(), centro)
        }
        Text("lento", style = GType.bodySm.copy(fontSize = 13.sp), color = GColors.C2Peligro, modifier = Modifier.align(Alignment.BottomStart).padding(start = 24.dp))
        Text("rápido", style = GType.bodySm.copy(fontSize = 13.sp), color = GColors.C2Cielo, modifier = Modifier.align(Alignment.BottomEnd).padding(end = 24.dp))
    }
}

@Composable
private fun TarjetaMetronomo(bpm: Int, avisos: Avisos, onBpm: (Int) -> Unit) {
    var sonando by rememberSaveable { mutableStateOf(false) }
    LaunchedEffect(sonando, bpm) {
        while (sonando) {
            avisos.tick()
            delay(intervaloMetronomoMs(bpm))
        }
    }
    TarjetaCrono {
        Row(verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(1f)) {
                Text("METRÓNOMO", style = EtiquetaMayus, color = GColors.C2Muted)
                Row(Modifier.padding(top = 4.dp)) {
                    Text("$bpm", style = GType.labelLg.copy(fontSize = 17.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.testTag("bpm"))
                    Text(" pasos por minuto", style = GType.labelLg.copy(fontSize = 17.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                }
                Text("Un toque suave en cada paso", style = GType.bodySm.copy(fontSize = 13.sp), color = GColors.C2Muted, modifier = Modifier.padding(top = 2.dp))
            }
            Interruptor(sonando) { sonando = it }
        }
        Row(Modifier.fillMaxWidth().padding(top = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            BotonPaso(Icons.Filled.Remove, "Menos pasos") { onBpm(ReglasCronometro.ajustarPasos(bpm, -2)) }
            listOf(160, 170, 180).forEach { v ->
                val activo = bpm == v
                Box(
                    Modifier.weight(1f).height(40.dp).clip(CircleShape).background(if (activo) GColors.C2Violeta.copy(alpha = 0.25f) else GColors.C2S2).clickable { onBpm(v) },
                    contentAlignment = Alignment.Center,
                ) { Text("$v", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = if (activo) GColors.C2Violeta else GColors.C2Muted) }
            }
            BotonPaso(Icons.Filled.Add, "Más pasos") { onBpm(ReglasCronometro.ajustarPasos(bpm, 2)) }
        }
    }
}
