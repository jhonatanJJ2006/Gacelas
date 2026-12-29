package com.gacelas.correr

import com.gacelas.ui.theme.GColors
import com.gacelas.actividad.presentation.tiempoTexto
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.BoxWithConstraints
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
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.DirectionsRun
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.GpsOff
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.gacelas.ui.theme.SpaceGrotesk
import com.gacelas.ui.components.vidrioC2
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.material.icons.filled.Sensors
import com.gacelas.actividad.domain.modelo.Parcial
import com.gacelas.actividad.domain.EstadoCarrera
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearMs
import com.gacelas.tracking.formatearRitmo
import com.gacelas.ui.theme.Inter

/** Valores del export de Stitch "Carrera V1 Barra superior" (tools/carrera/V1-*.html). */
object K1 {
    val Fondo get() = GColors.BgPrimary
    val Tarjeta get() = GColors.C2Card
    val Secondary get() = GColors.C2Muted
    val Naranja = Color(0xFF7B1FA2)
    val Magenta get() = GColors.C2Violeta
    val Rojo = Color(0xFFE5484D)
    val Verde get() = GColors.Secondary500
    val Ambar get() = GColors.C2Morado
    fun b(a: Float) = GColors.TextPrimary.copy(alpha = a)
}

private val num = SpaceGrotesk

/** Tarjeta glass: #131926/90 (sin blur en Compose: 94%), borde blanco 10%, linea superior en degradado (inset 16). */
@Composable
fun Modifier.vidrio(forma: Shape, alpha: Float = 0.94f, sombra: Dp = 16.dp): Modifier =
    this.shadow(sombra, forma, ambientColor = Color.Black.copy(alpha = 0.6f), spotColor = Color.Black.copy(alpha = 0.6f))
        .clip(forma).background(K1.Tarjeta.copy(alpha = alpha)).border(1.dp, K1.b(0.10f), forma)

@Composable
private fun BoxScope.LineaSuperior(inset: Dp = 16.dp) {
    Box(Modifier.align(Alignment.TopCenter).padding(horizontal = inset).fillMaxWidth().height(1.dp)
        .background(Brush.horizontalGradient(listOf(Color.Transparent, K1.b(0.20f), Color.Transparent))))
}

/** Estado visible de la pantalla (separado del tracker para tests/previas). */
data class VistaCarrera(
    val estado: EstadoCarrera,
    val metricas: Boolean = true,
)

typealias ControlesMapaC4 = @Composable BoxScope.(recentrar: () -> Unit, norte: () -> Unit, rumbo: Float, siguiendo: Boolean) -> Unit

/**
 * Pantalla de carrera V1: mapa a pantalla completa, tarjeta de metricas arriba, chips, pausa/stop
 * flotando abajo y panel del cronometro que entra desde la derecha. Sin scroll.
 */
@Composable
fun ContenidoCarreraC4(
    vista: VistaCarrera,
    onPausa: () -> Unit,
    onStop: () -> Unit,
    onVuelta: () -> Unit,
    onAtras: () -> Unit,
    panelInicial: Boolean = false,
    extraCabecera: @Composable () -> Unit = {},
    vozActiva: Boolean = false,
    onVoz: (() -> Unit)? = null,
    autopausa: Boolean = false,
    /** Pulsaciones; null mientras no haya un sensor real conectado (el bloque queda oculto). */
    pulsaciones: Int? = null,
    /** Descarta la carrera desde el modal de terminar; null oculta la opcion. */
    onDescartar: (() -> Unit)? = null,
    /** Objetivo elegido en Correr; null o Libre oculta la barra. */
    objetivo: ObjetivoCarrera? = null,
    /** Compartiendo en vivo ahora (decidido una sola vez en el modal). */
    enVivo: Boolean = false,
    /** Ultima vista elegida (se recuerda entre carreras) y aviso al cambiarla. */
    vista3dInicial: Boolean = true,
    onVista3d: (Boolean) -> Unit = {},
    /** Boton SOS, separado de los controles: va a la izquierda, sobre la hoja de metricas. */
    sos: (@Composable () -> Unit)? = null,
    /** Abre el cronometro completo (intervalos, ritmo y metronomo); null lo oculta. */
    onCronometroCompleto: (() -> Unit)? = null,
    mapa: @Composable (vista3d: Boolean, controles: ControlesMapaC4, panelAbierto: Boolean) -> Unit,
) {
    var bloqueo by rememberSaveable { mutableStateOf(false) }
    val e = vista.estado
    val m = vista.metricas
    var panel by rememberSaveable { mutableStateOf(panelInicial) }
    var vista3d by rememberSaveable { mutableStateOf(vista3dInicial) }
    var modalFin by rememberSaveable { mutableStateOf(false) }
    var modalPausa by rememberSaveable { mutableStateOf(false) }
    var gpsAvisado by rememberSaveable { mutableStateOf(false) }
    val gpsDebil = (e.ultimaPrecisionM ?: 0f) > 50f && !e.pausada
    // Paso desde la cuenta regresiva: el tiempo llega volando desde el centro (PuenteCronometroC2).
    val escalaMov = com.gacelas.ui.movimiento.Mov.escala
    var puente by remember { mutableStateOf(com.gacelas.ui.movimiento.PuenteCronometroC2.tomar() && escalaMov > 0f) }
    var destinoTiempo by remember { mutableStateOf<androidx.compose.ui.geometry.Rect?>(null) }
    ManejarAtras { if (panel) panel = false else onAtras() }

    BoxWithConstraints(Modifier.fillMaxSize().background(K1.Fondo).testTag("pantalla-carrera")) {
        val bajo = maxHeight < 640.dp
        val controles: ControlesMapaC4 = { recentrar, norte, rumbo, siguiendo ->
            // Tablero: columna Mapa (centrar, norte, 3D/2D) y Reportar debajo (extraCabecera). Crono y Voz
            // van en la cabecera de la hoja; el SOS a la izquierda, sobre la hoja.
            Column(
                Modifier.align(Alignment.TopEnd).statusBarsPadding().padding(end = 12.dp, top = 58.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                GrupoControlesC4("Mapa") {
                    ControlEtiquetadoC4("Centrar", "Centrar el mapa en tu posición", recentrar, if (siguiendo) "boton-recentrar" else "boton-recentrar-activo", activo = !siguiendo) {
                        Icon(Icons.Filled.MyLocation, null, tint = GColors.TextPrimary, modifier = Modifier.size(20.dp))
                    }
                    // En pantallas bajas se omite Norte para que los controles no tapen el panel.
                    if (!bajo) ControlEtiquetadoC4("Norte", "Orientar el mapa al norte", norte, "boton-brujula") {
                        Text("N", style = TextStyle(fontFamily = num, fontSize = 15.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.rotate(-rumbo))
                    }
                    SelectorVistaC4(vista3d) { vista3d = it; onVista3d(it) }
                }
                extraCabecera()
            }
        }
        mapa(vista3d, controles, panel)

        // Cabecera C2: chips de estado y ritmo sobre el mapa (sin logo, como el frame Carrera en curso).
        Column(Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 14.dp).padding(top = 10.dp)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                // Volver pasa por onAtras: la app pide confirmacion antes de interrumpir la carrera.
                com.gacelas.ui.components.BotonVolverMapa(onAtras)
                val gps = e.ultimaPrecisionM
                val senal = when { gps == null -> "BUSCANDO GPS"; else -> "GPS ± ${gps.toInt()} m" }
                ChipC2(
                    "${if (e.pausada) "EN PAUSA" else "GRABANDO"} · $senal",
                    punto = when { e.pausada -> K1.Ambar; gps == null -> K1.Secondary; gps < 15f -> GColorsC2.Menta; else -> K1.Ambar },
                    tag = "chip-gps",
                )
            }
            if (e.puntos.size < 2) Text(
                if (e.pausada) "Carrera en pausa" else "Esperando señal GPS. Muévete al aire libre.",
                style = TextStyle(fontFamily = Inter, fontSize = 12.sp), color = K1.Secondary, textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth().padding(top = 10.dp),
            )
        }

        // Hoja de metricas pegada al borde inferior (rediseno movil) y el SOS separado, a la izquierda, encima.
        Column(Modifier.align(Alignment.BottomCenter).fillMaxWidth()) {
            if (sos != null) Box(Modifier.padding(start = 14.dp, bottom = 10.dp).testTag("zona-sos")) { sos() }
            HojaMetricasC4(e, m, bajo, objetivo, onBloquear = { bloqueo = true }, onPausa = { if (!e.pausada) modalPausa = true; onPausa() }, onTerminar = { modalFin = true },
                enVivo = enVivo, vozActiva = vozActiva, onVoz = onVoz, onCrono = { panel = true }, onTerminarYa = onStop,
                ocultarTiempo = puente, onPosicionTiempo = if (puente) ({ r: androidx.compose.ui.geometry.Rect -> destinoTiempo = r }) else null)
        }

        if (bloqueo) Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.45f))
            .clickable(remember { MutableInteractionSource() }, indication = null) {}.testTag("bloqueo-toque")) {
            Text("Desbloquear", style = TextStyle(fontFamily = num, fontSize = 16.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary,
                modifier = Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 48.dp).clip(CircleShape).background(K1.Fondo).clickable { bloqueo = false }.padding(horizontal = 24.dp, vertical = 12.dp))
        }
        // Panel del cronometro.
        AnimatedVisibility(panel, enter = fadeIn(tween(250)), exit = fadeOut(tween(200))) {
            Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.40f))
                .clickable(remember { MutableInteractionSource() }, indication = null) { panel = false }.testTag("scrim-cronometro"))
        }
        AnimatedVisibility(
            panel, modifier = Modifier.align(Alignment.CenterEnd),
            enter = slideInHorizontally(tween(320)) { it }, exit = slideOutHorizontally(tween(260)) { it },
        ) {
            PanelCronometro(e, m, bajo, onVuelta, onCerrar = { panel = false }, Modifier.width(maxWidth * 0.85f), onCronometroCompleto)
        }
        if (puente) com.gacelas.ui.movimiento.CapaPuenteCronometroC2(
            destinoTiempo, textoTiempoHoja(e), estiloCifraHoja(if (bajo) 26 else 28), GColors.TextPrimary,
        ) { puente = false }
    }
    val resumen: @Composable () -> Unit = {
        com.gacelas.ui.components.ResumenModalC2(listOf(
            "${Unidades.texto(e.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)}" to "Distancia",
            e.tiempoTexto to "Tiempo",
            formatearRitmo(Unidades.ritmo(e.ritmoPromedioSegKm, m)) to "Ritmo",
        ))
    }
    if (modalFin) com.gacelas.ui.components.ModalC2(
        icono = Icons.Filled.Flag, titulo = "¿Terminar carrera?",
        texto = "Se guardará tu recorrido y verás el resumen.",
        primario = "Terminar y guardar", onPrimario = { modalFin = false; onStop() }, onCerrar = { modalFin = false },
        secundario = if (onDescartar != null) "Descartar carrera" else "Seguir corriendo",
        onSecundario = { modalFin = false; onDescartar?.invoke() }, tag = "modal-terminar", contenido = resumen,
    )
    else if (modalPausa && e.pausada) com.gacelas.ui.components.ModalC2(
        icono = Icons.Filled.Pause, titulo = "Carrera en pausa",
        texto = "El cronómetro está detenido. Reanuda cuando estés listo.",
        primario = "Reanudar", onPrimario = { modalPausa = false; onPausa() }, onCerrar = { modalPausa = false },
        secundario = "Terminar carrera", onSecundario = { modalPausa = false; modalFin = true }, tag = "modal-pausa", contenido = resumen,
    )
    else if (gpsDebil && !gpsAvisado) com.gacelas.ui.components.ModalC2(
        icono = Icons.Filled.GpsOff, titulo = "GPS sin señal",
        texto = "La precisión es baja (±${e.ultimaPrecisionM?.toInt()} m). Sal a un lugar abierto, lejos de edificios altos.",
        primario = "Entendido", onPrimario = { gpsAvisado = true }, onCerrar = { gpsAvisado = true },
        secundario = "Pausar carrera", onSecundario = { gpsAvisado = true; onPausa() }, tag = "modal-gps",
    )
}

/**
 * Hoja de la carrera en la direccion A "Tablero". 0.9.21: plegada por defecto para que se vea el mapa
 * (cabecera, distancia, ritmo, tiempo y Bloquear / PAUSAR / Terminar). Tocar o subir el tirador
 * despliega promedio, desnivel, km en curso y parciales.
 */
@Composable
private fun HojaMetricasC4(
    e: EstadoCarrera, m: Boolean, bajo: Boolean, objetivo: ObjetivoCarrera?,
    onBloquear: () -> Unit, onPausa: () -> Unit, onTerminar: () -> Unit,
    enVivo: Boolean = false, vozActiva: Boolean = false, onVoz: (() -> Unit)? = null, onCrono: () -> Unit = {},
    /** Mantener Terminar 1,2 s termina y guarda sin el aviso; el toque corto sigue abriendolo. */
    onTerminarYa: (() -> Unit)? = null,
    /** Mientras vuela el tiempo desde la cuenta regresiva, el de la hoja espera oculto. */
    ocultarTiempo: Boolean = false,
    onPosicionTiempo: ((androidx.compose.ui.geometry.Rect) -> Unit)? = null,
) {
    var expandida by rememberSaveable { mutableStateOf(false) }
    val espacio = if (bajo) 6.dp else 8.dp
    val cifra = if (bajo) 20 else 22
    com.gacelas.ui.components.HojaTablero(tag = "tarjeta-metricas", espacio = 6.dp, expandida = expandida, onExpandida = { expandida = it }) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            if (enVivo) Row(Modifier.weight(1f).testTag("chip-en-vivo"), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.Sensors, null, tint = GColorsC2.Menta, modifier = Modifier.size(14.dp))
                Text(" En vivo · seguidores", style = TextStyle(fontFamily = Inter, fontSize = 12.sp, fontWeight = FontWeight.Bold), color = GColorsC2.Menta, maxLines = 1)
            } else Box(Modifier.weight(1f)) {
                if (e.pausada) Text("En pausa", style = TextStyle(fontFamily = Inter, fontSize = 12.sp, fontWeight = FontWeight.Bold), color = Color(0xFFFBBF24),
                    modifier = Modifier.clip(CircleShape).background(Color(0xFFFBBF24).copy(alpha = 0.15f)).border(1.dp, Color(0xFFFBBF24).copy(alpha = 0.5f), CircleShape).padding(horizontal = 10.dp, vertical = 4.dp))
                else Text("Grabando", style = TextStyle(fontFamily = Inter, fontSize = 12.sp, fontWeight = FontWeight.Bold), color = K1.Secondary)
            }
            if (onVoz != null) ChipHoja(if (vozActiva) "Voz sí" else "Voz no", if (vozActiva) Icons.AutoMirrored.Filled.VolumeUp else Icons.AutoMirrored.Filled.VolumeOff,
                if (vozActiva) "Apagar avisos de voz" else "Activar avisos de voz", onVoz, "boton-voz")
            ChipHoja("Crono", Icons.Filled.Timer, "Ver cronómetro y parciales", onCrono, "boton-cronometro")
        }
        val km = e.parciales.filter { !it.manual }
        // Opcion A: tres cifras grandes en una sola fila, sin cajas, para leerlas de un vistazo
        // corriendo y dejar libre casi todo el mapa.
        Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), verticalAlignment = Alignment.Bottom) {
            CifraHoja(if (e.pausada) "En pausa" else "Distancia", Unidades.texto(e.distanciaKm, m).replace('.', ','), if (m) "km" else "mi",
                GColors.TextPrimary, if (bajo) 38 else 46, Modifier.weight(1.4f), tag = "distancia", grande = true, rodante = true)
            SeparadorCifras()
            CifraHoja("Ritmo", formatearRitmo(Unidades.ritmo(e.ritmoActualSegKm ?: e.ritmoPromedioSegKm, m)), Unidades.etiquetaRitmo(m),
                GColorsC2.Menta, cifra + 4, Modifier.weight(1f), tag = "chip-Ritmo")
            SeparadorCifras()
            CifraHoja("Tiempo", textoTiempoHoja(e), "",
                GColors.TextPrimary, cifra + 4, Modifier.weight(1f), tag = "chip-Tiempo",
                valorModifier = Modifier
                    .then(if (onPosicionTiempo != null) Modifier.onGloballyPositioned { onPosicionTiempo(it.boundsInRoot()) } else Modifier)
                    .graphicsLayer { alpha = if (ocultarTiempo) 0f else 1f })
        }
        if (objetivo != null && objetivo.activo) objetivo.progreso(e)?.let {
            com.gacelas.ui.components.BarraProgresoTablero(it, Modifier.testTag("objetivo-carrera"), color = GColorsC2.Violeta, fondo = GColors.TextPrimary.copy(alpha = 0.12f))
        }
        AnimatedVisibility(expandida, enter = expandVertically() + fadeIn(), exit = shrinkVertically() + fadeOut()) {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                if (objetivo != null && objetivo.activo) Row(Modifier.padding(horizontal = 4.dp)) {
                    Text("Objetivo ${objetivo.valorTexto(m)}", style = TextStyle(fontFamily = Inter, fontSize = 11.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, modifier = Modifier.weight(1f))
                    Text(objetivo.estado(e, m).replace('.', ','), style = TextStyle(fontFamily = Inter, fontSize = 11.sp, fontWeight = FontWeight.Bold), color = if (objetivo.cumplido(e)) GColorsC2.Menta else GColors.TextPrimary, maxLines = 1)
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(espacio)) {
                    com.gacelas.ui.components.CeldaTablero("Promedio", formatearRitmo(Unidades.ritmo(e.ritmoPromedioSegKm, m)), Modifier.weight(1f), tamano = cifra - 2, tag = "chip-Prom")
                    com.gacelas.ui.components.CeldaTablero("Desnivel", "+${e.desnivelM.toInt()}", Modifier.weight(1f), unidad = "m", color = GColorsC2.Cielo, tamano = cifra - 2)
                    val enCurso = km.size + 1
                    val segKm = e.segundos - km.sumOf { it.segundos }
                    com.gacelas.ui.components.CeldaTablero("Km $enCurso", formatearMs(segKm.coerceAtLeast(0)), Modifier.weight(1f), unidad = "parcial", tamano = cifra - 2, tag = "chip-km-actual")
                }
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(GColors.TextPrimary.copy(alpha = 0.06f)).border(1.dp, GColors.TextPrimary.copy(alpha = 0.09f), RoundedCornerShape(16.dp))
                        .clickable(onClickLabel = "Ver parciales", onClick = onCrono).padding(horizontal = 12.dp, vertical = 9.dp),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    com.gacelas.ui.components.RotuloWidget("Parciales", color = GColors.TextPrimary.copy(alpha = 0.55f))
                    Box(Modifier.weight(1f)) { BarrasParciales(e) }
                    val mejor = km.minByOrNull { it.segundos / it.distanciaKm.coerceAtLeast(0.001) }
                    Text(if (mejor != null) "Mejor ${formatearMs(mejor.segundos)}" else "Km 1", style = TextStyle(fontFamily = Inter, fontSize = 11.sp, fontWeight = FontWeight.Bold), color = GColorsC2.Menta, maxLines = 1)
                }
            }
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            com.gacelas.ui.components.BotonCuadroTablero("Bloquear", Icons.Filled.Lock, onBloquear, tag = "boton-bloqueo", descripcion = "Bloquear pantalla", ancho = 54.dp, alto = 54.dp)
            // Maqueta 2026: Pausar / Reanudar es el boton con degradado; en pausa Terminar se marca en rosa.
            com.gacelas.ui.components.BotonTablero(if (e.pausada) "Reanudar" else "Pausar", onPausa, Modifier.weight(1f), icono = if (e.pausada) Icons.Filled.PlayArrow else Icons.Filled.Pause,
                alto = 54.dp, tag = "boton-pausa")
            com.gacelas.ui.components.BotonCuadroTablero("Terminar", Icons.Filled.Flag, onTerminar, tag = "boton-stop", descripcion = "Terminar carrera", alto = 54.dp,
                color = if (e.pausada) Color(0xFFFDA4AF) else GColors.TextPrimary, onMantener = onTerminarYa)
        }
    }
}

/**
 * Una cifra de la hoja de carrera: rotulo pequeno arriba y el numero grande en cursiva, con su unidad.
 * [grande] usa el texto ajustable para que la distancia quepa aunque tenga muchos digitos.
 */
@Composable
private fun CifraHoja(
    rotulo: String, valor: String, unidad: String, color: Color, tamano: Int, modifier: Modifier, tag: String, grande: Boolean = false,
    /** Los digitos que cambian ruedan (CifraRodanteC2); solo para la distancia. */
    rodante: Boolean = false,
    valorModifier: Modifier = Modifier,
) {
    Column(modifier.padding(horizontal = 6.dp)) {
        Text(rotulo.uppercase(), style = etiqueta.copy(fontWeight = FontWeight.ExtraBold), color = GColorsC2.Muted, maxLines = 1)
        Row(verticalAlignment = Alignment.Bottom) {
            val estilo = estiloCifraHoja(tamano)
            if (rodante) com.gacelas.ui.components.CifraRodanteC2(valor, estilo, color, Modifier.weight(1f, fill = false).testTag(tag), minimo = 0.6f)
            else if (grande) com.gacelas.ui.components.TextoAjustableC2(valor, estilo, color, Modifier.weight(1f, fill = false).testTag(tag), minimo = 0.6f)
            else Text(valor, style = estilo, color = color, maxLines = 1, modifier = valorModifier.testTag(tag))
            if (unidad.isNotEmpty()) Text(" $unidad", style = TextStyle(fontFamily = Inter, fontSize = 11.sp, fontWeight = FontWeight.Bold), color = GColorsC2.Muted,
                maxLines = 1, modifier = Modifier.padding(bottom = 4.dp))
        }
    }
}

/** Letra de las cifras de la hoja (tambien la usa el vuelo del tiempo desde la cuenta regresiva). */
private fun estiloCifraHoja(tamano: Int) = TextStyle(
    fontFamily = num, fontStyle = androidx.compose.ui.text.font.FontStyle.Italic, fontWeight = FontWeight.Black,
    fontSize = tamano.sp, lineHeight = (tamano + 2).sp,
)

/** Tiempo como lo muestra la hoja: m:ss la primera hora, h:mm:ss despues. */
private fun textoTiempoHoja(e: EstadoCarrera) = if (e.segundos < 3600) formatearMs(e.segundos) else e.tiempoTexto

/** Linea fina entre las cifras de la hoja. */
@Composable
private fun SeparadorCifras() {
    Box(Modifier.padding(vertical = 4.dp).width(1.dp).fillMaxHeight().background(GColors.TextPrimary.copy(alpha = 0.12f)))
}

/** Chip pequeno de la cabecera de la hoja (Voz, Crono). */
@Composable
private fun ChipHoja(texto: String, icono: androidx.compose.ui.graphics.vector.ImageVector, descripcion: String, onClick: () -> Unit, tag: String) {
    Row(
        Modifier.clip(CircleShape).background(GColors.TextPrimary.copy(alpha = 0.08f)).clickable(onClickLabel = descripcion, role = androidx.compose.ui.semantics.Role.Button, onClick = onClick)
            .semantics(mergeDescendants = true) { contentDescription = descripcion }.testTag(tag).padding(horizontal = 10.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icono, null, tint = GColors.TextPrimary, modifier = Modifier.size(14.dp))
        Text(" $texto", style = TextStyle(fontFamily = Inter, fontSize = 12.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1)
    }
}

@Composable
private fun CeldaC4(titulo: String, valor: String, color: Color, modifier: Modifier, bajo: Boolean, tag: String? = null) {
    val forma = RoundedCornerShape(8.dp)
    // Con letra grande del sistema (130 %) las 4 celdas siguen cabiendo en 360 dp: se compensa a partir de 115 %.
    val f = androidx.compose.ui.platform.LocalDensity.current.fontScale
    val k = if (f > 1.15f) 1.15f / f else 1f
    Column(modifier.clip(forma).background(GColorsC2.S2.copy(alpha = 0.6f)).border(1.dp, GColorsC2.Linea, forma).padding(horizontal = 8.dp, vertical = if (bajo) 5.dp else 7.dp)
        .then(if (tag != null) Modifier.testTag(tag) else Modifier)) {
        Text(titulo, style = etiqueta.copy(fontWeight = FontWeight.ExtraBold, fontSize = 10.sp * k, letterSpacing = 0.02.em), color = GColorsC2.Muted, maxLines = 1)
        Text(valor, style = TextStyle(fontFamily = num, fontStyle = androidx.compose.ui.text.font.FontStyle.Italic, fontWeight = FontWeight.Bold, fontSize = (if (bajo) 18.sp else 21.sp) * k), color = color, maxLines = 1)
    }
}

@Composable
private fun BotonLateralC4(etiquetaBoton: String, descripcion: String, icono: androidx.compose.ui.graphics.vector.ImageVector, onClick: () -> Unit, tag: String) {
    Column(
        Modifier.width(64.dp).height(58.dp).clip(RoundedCornerShape(10.dp)).background(GColorsC2.S2).border(1.dp, GColorsC2.Linea, RoundedCornerShape(10.dp))
            .clickable(onClickLabel = descripcion, role = androidx.compose.ui.semantics.Role.Button, onClick = onClick)
            .semantics(mergeDescendants = true) { contentDescription = descripcion }.testTag(tag),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
    ) {
        Icon(icono, null, tint = GColors.TextPrimary, modifier = Modifier.size(20.dp))
        Text(etiquetaBoton, style = TextStyle(fontFamily = Inter, fontSize = 10.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, modifier = Modifier.padding(top = 3.dp))
    }
}

/** Tokens C2 usados por la carrera. */
private object GColorsC2 {
    val Panel get() = if (GColors.claro) Color(0xF2F3F3F7) else Color(0xF20C1322)
    val Linea get() = GColors.C2Linea
    val S2 get() = GColors.C2S2
    val Muted get() = GColors.C2Muted
    val Violeta get() = GColors.C2Violeta
    val Menta get() = GColors.C2Menta
    val Cielo get() = GColors.C2Cielo
}

private val etiqueta = TextStyle(fontFamily = Inter, fontSize = 10.sp, lineHeight = 14.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 0.05.em)

@Composable
private fun MetricaLado(titulo: String, valor: String, unidad: String, modifier: Modifier, color: Color = GColors.TextPrimary) {
    Column(modifier) {
        Text(titulo, style = etiqueta.copy(fontWeight = FontWeight.ExtraBold), color = K1.Secondary)
        Text(valor, style = TextStyle(fontFamily = num, fontStyle = androidx.compose.ui.text.font.FontStyle.Italic, fontSize = 18.sp, lineHeight = 24.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.015.em), color = color, maxLines = 1)
        if (unidad.isNotEmpty()) Text(unidad, style = TextStyle(fontFamily = Inter, fontSize = 10.sp, lineHeight = 13.sp, fontWeight = FontWeight.Medium), color = K1.Secondary)
    }
}

/** Chip C2 de cabecera: paralelogramo oscuro, texto en mayusculas cursiva y punto de estado opcional. */
@Composable
private fun ChipC2(texto: String, modifier: Modifier = Modifier, punto: Color? = null, tag: String) {
    Row(
        modifier.height(44.dp).vidrioC2(CircleShape).padding(horizontal = 14.dp).testTag(tag),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center,
    ) {
        if (punto != null) {
            Box(Modifier.size(8.dp).clip(CircleShape).background(punto))
            Spacer(Modifier.width(7.dp))
        }
        Text(texto, style = TextStyle(fontFamily = Inter, fontSize = 13.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 0.02.em), color = GColors.TextPrimary, maxLines = 1)
    }
}

/** Barras de parciales: una por km (alto segun velocidad), la del km en curso en menta. */
@Composable
private fun BarrasParciales(e: EstadoCarrera) {
    val km = e.parciales.filter { !it.manual }.takeLast(6)
    val ritmos = km.map { it.segundos / it.distanciaKm.coerceAtLeast(0.001) }
    val rapido = ritmos.minOrNull() ?: 1.0
    val lento = ritmos.maxOrNull() ?: 1.0
    Row(Modifier.fillMaxWidth().height(26.dp).testTag("barras-parciales"), horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.Bottom) {
        ritmos.forEach { r ->
            val f = if (lento - rapido < 1.0) 0.75f else (0.5f + 0.5f * ((lento - r) / (lento - rapido)).toFloat())
            Box(Modifier.weight(1f).fillMaxHeight(f).clip(RoundedCornerShape(2.dp)).background(Brush.verticalGradient(listOf(GColorsC2.Violeta, Color(0xFF7B1FA2)))))
        }
        Box(Modifier.weight(if (km.isEmpty()) 6f else 0.8f).fillMaxHeight(0.55f).clip(RoundedCornerShape(2.dp)).background(GColorsC2.Menta.copy(alpha = if (km.isEmpty()) 0.25f else 1f)))
    }
}

@Composable
private fun Chip(titulo: String, valor: String, punto: Color? = null, tag: String = "chip-$titulo") {
    Row(
        Modifier.shadow(4.dp, CircleShape).clip(CircleShape).background(K1.Tarjeta.copy(alpha = 0.92f)).border(1.dp, K1.b(0.10f), CircleShape)
            .padding(horizontal = 12.dp, vertical = 4.dp).testTag(tag),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (punto != null) {
            Box(Modifier.size(6.dp).shadow(3.dp, CircleShape, ambientColor = punto, spotColor = punto).clip(CircleShape).background(punto))
            Spacer(Modifier.width(6.dp))
        }
        Text(buildAnnotatedString {
            append("$titulo ")
            withStyle(SpanStyle(color = GColors.TextPrimary, fontWeight = FontWeight.SemiBold)) { append(valor) }
        }, style = TextStyle(fontFamily = Inter, fontSize = 11.sp, lineHeight = 16.sp, fontWeight = FontWeight.Medium), color = K1.Secondary, maxLines = 1)
    }
}

/** Tarjeta vertical con titulo corto que agrupa controles del mapa. */
@Composable
fun GrupoControlesC4(titulo: String, contenido: @Composable () -> Unit) {
    // Tablero: columna de vidrio morado con el rotulo del grupo en violeta.
    Column(Modifier.width(66.dp).vidrioC2(RoundedCornerShape(18.dp)).semantics { contentDescription = titulo }.padding(vertical = 6.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(titulo, style = TextStyle(fontFamily = Inter, fontSize = 11.sp, fontWeight = FontWeight.SemiBold), color = GColorsC2.Violeta, maxLines = 1, softWrap = false, modifier = Modifier.padding(top = 2.dp, bottom = 2.dp))
        contenido()
    }
}

/** Control con icono y texto debajo (la descripcion completa va para TalkBack). */
@Composable
fun ControlEtiquetadoC4(etiqueta: String, descripcion: String, onClick: () -> Unit, tag: String, activo: Boolean = false, icono: @Composable () -> Unit) {
    Column(
        Modifier.width(66.dp).height(54.dp).then(if (activo) Modifier.padding(horizontal = 5.dp).clip(RoundedCornerShape(12.dp)).background(com.gacelas.ui.components.GradienteC2) else Modifier)
            .clickable(onClickLabel = descripcion, role = androidx.compose.ui.semantics.Role.Button, onClick = onClick)
            .semantics(mergeDescendants = true) { contentDescription = descripcion }.testTag(tag),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
    ) {
        icono()
        Text(etiqueta, style = TextStyle(fontFamily = Inter, fontSize = com.gacelas.ui.components.spAcotado(11f, 1.05f), fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary, maxLines = 1, softWrap = false, modifier = Modifier.padding(top = 3.dp))
    }
}

/** Selector 2D / 3D: se ven las dos opciones y se resalta la que muestra el mapa. */
@Composable
fun SelectorVistaC4(vista3d: Boolean, onCambiar: (Boolean) -> Unit) {
    // Selector segmentado 3D | 2D con la vista actual escrita debajo.
    Column(Modifier.width(66.dp).padding(vertical = 4.dp).testTag("boton-3d").semantics { stateDescription = if (vista3d) "Vista 3D" else "Vista 2D" }, horizontalAlignment = Alignment.CenterHorizontally) {
        Row(Modifier.padding(horizontal = 6.dp).clip(RoundedCornerShape(10.dp)).background(GColors.TextPrimary.copy(alpha = 0.08f))) {
            listOf(true to "3D", false to "2D").forEach { (tresD, texto) ->
                val activa = vista3d == tresD
                Box(
                    Modifier.weight(1f).height(30.dp).clip(RoundedCornerShape(10.dp)).background(if (activa) com.gacelas.ui.components.GradienteC2 else androidx.compose.ui.graphics.SolidColor(Color.Transparent))
                        .clickable(onClickLabel = if (tresD) "Ver mapa en 3D" else "Ver mapa en 2D", role = androidx.compose.ui.semantics.Role.Button) { onCambiar(tresD) }
                        .semantics { selected = activa }.testTag(if (tresD) "vista-3d-on" else "vista-2d-on"),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(texto, style = TextStyle(fontFamily = num, fontSize = 13.sp), color = if (activa) GColors.TextPrimary else K1.Secondary)
                }
            }
        }
        Text("Vista ${if (vista3d) "3D" else "2D"}", style = TextStyle(fontFamily = Inter, fontSize = 11.sp, fontWeight = FontWeight.SemiBold), color = GColorsC2.Violeta, modifier = Modifier.padding(top = 4.dp))
    }
}

@Composable
private fun BotonMapa(descripcion: String, onClick: () -> Unit, tag: String, fondo: Color? = null, contenido: @Composable () -> Unit) {
    val forma = RoundedCornerShape(6.dp)
    Box(Modifier.size(42.dp).vidrio(forma, sombra = 6.dp).then(if (fondo != null) Modifier.background(fondo) else Modifier).clickable(onClickLabel = descripcion, onClick = onClick).testTag(tag), contentAlignment = Alignment.Center) {
        contenido()
    }
}

/** Panel lateral (85% del ancho, radio 28 a la izquierda): cronometro grande, Vuelta y parciales reales. */
@Composable
private fun PanelCronometro(e: EstadoCarrera, m: Boolean, bajo: Boolean, onVuelta: () -> Unit, onCerrar: () -> Unit, modifier: Modifier, onCompleto: (() -> Unit)? = null) {
    val forma = RoundedCornerShape(topStart = 28.dp, bottomStart = 28.dp)
    var arrastre by remember { mutableStateOf(0f) }
    Box(
        modifier.fillMaxHeight().shadow(24.dp, forma).clip(forma).background(com.gacelas.ui.components.Tablero.FondoHoja).border(1.dp, com.gacelas.ui.components.Tablero.VidrioBorde, forma)
            .pointerInput(Unit) {
                detectHorizontalDragGestures(onDragEnd = { if (arrastre > 80f) onCerrar(); arrastre = 0f }) { _, d -> arrastre += d }
            }
            .clickable(remember { MutableInteractionSource() }, indication = null) {}
            .testTag("panel-cronometro"),
    ) {
        Box(Modifier.align(Alignment.TopEnd).padding(start = 28.dp).fillMaxWidth().height(1.dp)
            .background(Brush.horizontalGradient(listOf(K1.b(0.25f), Color.Transparent))))
        Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().padding(start = 20.dp, end = 20.dp, top = 24.dp, bottom = 20.dp)) {
            Row(Modifier.fillMaxWidth().padding(bottom = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.Timer, null, tint = GColorsC2.Violeta, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(8.dp))
                Text("CRONÓMETRO Y PARCIALES", style = TextStyle(fontFamily = num, fontSize = 14.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.025.em), color = GColors.TextPrimary, modifier = Modifier.weight(1f), maxLines = 1)
                Box(Modifier.size(32.dp).clip(CircleShape).background(K1.b(0.05f)).border(1.dp, K1.b(0.10f), CircleShape).clickable(onClick = onCerrar).testTag("cerrar-cronometro"), contentAlignment = Alignment.Center) {
                    Icon(Icons.Filled.ChevronRight, "Cerrar panel", tint = K1.Secondary, modifier = Modifier.size(20.dp))
                }
            }
            Box(Modifier.fillMaxWidth().height(1.dp).background(K1.b(0.10f)))
            // Cronometro grande.
            Column(
                Modifier.padding(vertical = if (bajo) 12.dp else 20.dp).fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(if (GColors.claro) GColors.TextPrimary.copy(alpha = 0.05f) else Color.Black.copy(alpha = 0.25f))
                    .border(1.dp, K1.b(0.05f), RoundedCornerShape(16.dp)).padding(vertical = 16.dp, horizontal = 12.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text("TIEMPO DE CARRERA", style = etiqueta.copy(letterSpacing = 0.1.em), color = K1.Secondary)
                Spacer(Modifier.height(4.dp))
                val t = e.tiempoTexto
                Text(buildAnnotatedString {
                    append(t.dropLast(2))
                    withStyle(SpanStyle(color = K1.Naranja)) { append(t.takeLast(2)) }
                }, style = TextStyle(fontFamily = num, fontSize = 36.sp, lineHeight = 38.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.015.em), color = GColors.TextPrimary, modifier = Modifier.testTag("cronometro-grande"))
                Spacer(Modifier.height(12.dp))
                Text(buildAnnotatedString {
                    append("Ritmo prom: ")
                    withStyle(SpanStyle(color = GColors.TextPrimary, fontFamily = num, fontWeight = FontWeight.SemiBold)) { append(formatearRitmo(Unidades.ritmo(e.ritmoPromedioSegKm, m))) }
                    append("   ·   Dist: ")
                    withStyle(SpanStyle(color = GColors.TextPrimary, fontFamily = num, fontWeight = FontWeight.SemiBold)) { append("${Unidades.texto(e.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)}") }
                }, style = TextStyle(fontFamily = Inter, fontSize = 12.sp), color = K1.Secondary)
            }
            Row(
                Modifier.fillMaxWidth().height(46.dp).shadow(8.dp, CircleShape, spotColor = K1.Naranja.copy(alpha = 0.4f)).clip(CircleShape).background(K1.Naranja)
                    .clickable(onClick = onVuelta).testTag("boton-vuelta"),
                horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.Flag, null, tint = GColors.OnPrimary, modifier = Modifier.size(19.dp))
                Spacer(Modifier.width(8.dp))
                Text("Vuelta", style = TextStyle(fontFamily = Inter, fontSize = 14.sp, fontWeight = FontWeight.SemiBold), color = GColors.OnPrimary)
            }
            if (onCompleto != null) {
                Row(
                    Modifier.padding(top = 10.dp).fillMaxWidth().height(42.dp).clip(CircleShape).background(K1.b(0.05f)).border(1.dp, K1.b(0.10f), CircleShape)
                        .clickable(onClickLabel = "Abrir cronómetro completo", onClick = onCompleto).testTag("abrir-cronometro-completo"),
                    horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Filled.Timer, null, tint = GColorsC2.Violeta, modifier = Modifier.size(17.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("Intervalos, ritmo y metrónomo", style = TextStyle(fontFamily = Inter, fontSize = 13.sp, fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary)
                }
            }
            Spacer(Modifier.height(if (bajo) 14.dp else 24.dp))
            Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp).padding(bottom = 8.dp)) {
                val st = TextStyle(fontFamily = Inter, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 0.05.em)
                Text("PARCIAL / SPLIT", style = st, color = K1.Secondary, modifier = Modifier.weight(1.2f))
                Text("DISTANCIA", style = st, color = K1.Secondary, modifier = Modifier.weight(1f), textAlign = TextAlign.Center)
                Text("TIEMPO", style = st, color = K1.Secondary, modifier = Modifier.weight(0.8f), textAlign = TextAlign.End)
            }
            // Sin scroll: se muestran los parciales que caben (los mas recientes primero).
            BoxWithConstraints(Modifier.weight(1f).fillMaxWidth()) {
                val caben = ((maxHeight.value + 8f) / 50f).toInt().coerceAtLeast(0)
                val lista = e.parciales.reversed()
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (lista.isEmpty()) Text("Aún no hay parciales. Se agregan solos cada kilómetro o con Vuelta.", style = TextStyle(fontFamily = Inter, fontSize = 12.sp, lineHeight = 17.sp), color = K1.Secondary, modifier = Modifier.padding(horizontal = 4.dp))
                    lista.take(caben).forEachIndexed { i, p -> FilaParcial(p, m, actual = i == 0 && p.manual) }
                    if (lista.size > caben && caben > 0) Text("+${lista.size - caben} anteriores", style = TextStyle(fontFamily = Inter, fontSize = 11.sp), color = K1.Secondary.copy(alpha = 0.7f), modifier = Modifier.padding(horizontal = 4.dp))
                }
            }
            Row(
                Modifier.clip(CircleShape).background(K1.b(0.04f)).border(1.dp, K1.b(0.10f), CircleShape).padding(horizontal = 10.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                val gps = e.ultimaPrecisionM
                Box(Modifier.size(6.dp).clip(CircleShape).background(when { gps == null -> K1.Secondary; gps < 15f -> K1.Verde; else -> K1.Ambar }))
                Spacer(Modifier.width(6.dp))
                Text("GPS ${gps?.let { "±${it.toInt()} m" } ?: "--"}", style = TextStyle(fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace, fontSize = 11.sp), color = K1.Secondary)
            }
        }
    }
}

@Composable
private fun FilaParcial(p: Parcial, m: Boolean, actual: Boolean) {
    val forma = RoundedCornerShape(12.dp)
    Row(
        Modifier.fillMaxWidth().height(42.dp).clip(forma).background(if (actual) K1.b(0.04f) else if (GColors.claro) GColors.TextPrimary.copy(alpha = 0.04f) else Color.Black.copy(alpha = 0.20f))
            .border(1.dp, if (actual) K1.Naranja.copy(alpha = 0.30f) else K1.b(0.05f), forma).padding(horizontal = 12.dp).testTag("parcial"),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Row(Modifier.weight(1.2f), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(8.dp).clip(CircleShape).background(if (p.manual) K1.Naranja else K1.Magenta))
            Spacer(Modifier.width(8.dp))
            Text(if (p.manual) "Vuelta ${p.numero}" else "Km ${p.numero}", style = TextStyle(fontFamily = Inter, fontSize = 12.sp, fontWeight = if (actual) FontWeight.SemiBold else FontWeight.Medium), color = if (actual) K1.Naranja else GColors.TextPrimary)
        }
        Text("${Unidades.texto(p.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)}", style = TextStyle(fontFamily = num, fontSize = 12.sp, fontWeight = FontWeight.Medium), color = K1.b(0.9f), modifier = Modifier.weight(1f), textAlign = TextAlign.Center)
        Text(formatearMs(p.segundos), style = TextStyle(fontFamily = num, fontSize = 14.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.weight(0.8f), textAlign = TextAlign.End)
    }
}
