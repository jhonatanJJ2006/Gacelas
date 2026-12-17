package com.gacelas.correr

import androidx.compose.animation.core.animateFloat
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.animation.togetherWith
import com.gacelas.ui.movimiento.DestelloEncima
import com.gacelas.ui.movimiento.entradaEscalonada
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.AddAPhoto
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.sp
import com.gacelas.ui.components.Pastilla

import com.gacelas.ui.components.Mapas

import androidx.compose.material.icons.filled.MilitaryTech
import androidx.compose.material.icons.filled.Sensors
import com.gacelas.ui.components.MapaGacelas
import com.gacelas.ui.components.aLatLng
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.view.WindowManager
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.LocationOff
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.DirectionsRun
import androidx.compose.material.icons.automirrored.filled.ListAlt
import androidx.compose.material.icons.automirrored.filled.TrendingUp
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.GpsFixed
import androidx.compose.material.icons.filled.GpsOff
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Repeat
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.Speed
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.Straighten
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material.icons.filled.Timer3
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.foundation.layout.widthIn
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.gacelas.core.location.LocationService
import com.gacelas.ajustes.permisosCarrera
import com.gacelas.identidad.domain.modelo.ConfigIntervalos
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.tracking.Avisos
import com.gacelas.actividad.domain.EstadoCarrera
import com.gacelas.actividad.domain.FaseCarrera
import com.gacelas.tracking.FaseIntervalo
import com.gacelas.tracking.PlanIntervalos
import com.gacelas.actividad.domain.SesionCarrera
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearMs
import com.gacelas.tracking.formatearRitmo
import com.gacelas.tracking.intervaloMetronomoMs
import com.gacelas.ui.ajustesState
import com.gacelas.ui.aviso
import com.gacelas.ui.components.BotonPrimario
import com.gacelas.ui.components.EstadoC2
import com.gacelas.ui.components.BotonSecundario
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.IconoCirculo
import com.gacelas.ui.components.Interruptor
import com.gacelas.ui.components.Metrica
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.contenedor
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Inicia el seguimiento real: SesionCarrera + servicio de ubicacion en primer plano. */
fun empezarCarrera(context: Context, tracker: SesionCarrera) {
    if (!tracker.estado.value.activa) tracker.iniciar()
    LocationService.iniciar(context)
}

/** Detiene el servicio y deja la carrera lista para el resumen. */
private fun terminarEnVivo(context: Context) {
    val repo = (context.applicationContext as? com.gacelas.GacelasApp)?.contenedor?.enVivo ?: return
    if (repo.sesionId != null) kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.Dispatchers.IO).launch { repo.terminar() }
}

fun terminarCarrera(context: Context, tracker: SesionCarrera) {
    terminarEnVivo(context)
    tracker.finalizar()
    LocationService.detener(context)
}

fun descartarCarrera(context: Context, tracker: SesionCarrera) {
    terminarEnVivo(context)
    LocationService.detener(context)
    tracker.reiniciar()
}

/** Mantiene la pantalla encendida mientras la carrera esta visible. */
@Composable
fun MantenerPantallaEncendida() {
    val activity = LocalContext.current as? Activity ?: return
    DisposableEffect(activity) {
        activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        onDispose { activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }
    }
}

/** Actualiza el tiempo del tracker cada segundo mientras la carrera esta activa. */
@Composable
fun RelojCarrera(tracker: SesionCarrera, estado: EstadoCarrera) {
    LaunchedEffect(estado.fase) {
        while (estado.fase == FaseCarrera.Corriendo) {
            tracker.actualizarTiempo()
            delay(1000)
        }
    }
}

@Composable
private fun PantallaCompleta(content: @Composable () -> Unit) {
    Column(
        // Fondo C2 como Inicio: degradado morado arriba que baja al azul de marca (nunca negro).
        Modifier.fillMaxSize().background(androidx.compose.ui.graphics.Brush.verticalGradient(if (GColors.claro) listOf(Color(0xFFEADCF8), Color(0xFFF6F2FC), GColors.BgPrimary) else listOf(Color(0xFF2A0A3D), Color(0xFF1A0B2E), GColors.BgPrimary)))
            .statusBarsPadding().navigationBarsPadding()
            .verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) { content() }
}

/** Tarjeta con los colores C2 de Inicio (fondo #191F2F, borde #2C3446, esquina cortada). */
@Composable
private fun TarjetaC2(
    modifier: Modifier = Modifier,
    fondo: Color = GColors.C2Card,
    borde: Color? = GColors.C2Linea,
    onClick: (() -> Unit)? = null,
    padding: Dp = 16.dp,
    content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit,
) = com.gacelas.ui.components.Tarjeta(modifier, fondo = fondo, borde = borde, onClick = onClick, padding = padding, content = content)

@Composable
private fun BotonCerrar(onClick: () -> Unit) {
    IconButton(onClick = onClick, modifier = Modifier.clip(CircleShape).background(GColors.C2S2)) {
        Icon(Icons.Filled.Close, contentDescription = "Cerrar", tint = GColors.TextPrimary)
    }
}

@Composable
private fun BotonRedondo(icono: ImageVector, descripcion: String, color: Color, tamano: Dp, onClick: () -> Unit, tint: Color = GColors.TextPrimary) {
    Box(Modifier.size(tamano).clip(CircleShape).background(color).clickable(onClick = onClick), contentAlignment = Alignment.Center) {
        Icon(icono, contentDescription = descripcion, tint = tint, modifier = Modifier.size(tamano * 0.5f))
    }
}

@SuppressLint("MissingPermission")
@Composable
fun CorrerScreen(onCerrar: () -> Unit, onEmpezar: () -> Unit, onRuta: (String) -> Unit = {}, onPrivacidad: () -> Unit = {}) {
    val context = LocalContext.current
    val tracker = contenedor().tracker
    var permiso by remember { mutableStateOf(LocationService.tienePermiso(context)) }
    var permisoDenegado by remember { mutableStateOf(false) }
    if (permisoDenegado) com.gacelas.ui.components.ModalC2(
        icono = androidx.compose.material.icons.Icons.Filled.LocationOff, titulo = "Permiso de ubicación",
        texto = "Sin permiso de ubicación no se puede grabar la carrera. Actívalo en los ajustes del teléfono.",
        primario = "Abrir ajustes", onCerrar = { permisoDenegado = false }, secundario = "Ahora no", tag = "modal-permiso",
        onPrimario = {
            permisoDenegado = false
            context.startActivity(android.content.Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.fromParts("package", context.packageName, null)))
        },
    )
    var precision by remember { mutableStateOf<Float?>(null) }
    var posicion by remember { mutableStateOf<Pair<Double, Double>?>(null) }
    val notificaciones by com.gacelas.core.notificaciones.notificacionesPermitidasState()
    val activarNotificaciones = com.gacelas.core.notificaciones.rememberActivarNotificaciones()
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        permiso = LocationService.tienePermiso(context)
        if (!permiso) permisoDenegado = true
    }
    LaunchedEffect(permiso) {
        if (permiso) {
            runCatching {
                LocationServices.getFusedLocationProviderClient(context).getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, null)
                    .addOnSuccessListener { l -> precision = l?.accuracy; posicion = l?.let { it.latitude to it.longitude } }
            }
        }
    }
    val ajustesCorrer by ajustesState()
    var cuenta by remember { mutableStateOf<Int?>(null) }
    val consentimientos = contenedor().consentimientos
    val scopeGps = rememberCoroutineScope()
    var pedirGps by remember { mutableStateOf(false) }
    val iniciar = {
        if (ajustesCorrer.cuentaRegresivaSeg > 0) cuenta = ajustesCorrer.cuentaRegresivaSeg
        else { empezarCarrera(context, tracker); onEmpezar() }
    }
    if (pedirGps) com.gacelas.ui.components.ModalC2(
        icono = Icons.Filled.GpsFixed, titulo = "Usar tu ubicación durante la carrera",
        texto = "Runcity usa el GPS del teléfono solo mientras grabas una carrera, para medir distancia, ritmo y dibujar tu recorrido. La ruta se guarda en tu historial y solo se comparte si tú la publicas. Nadie te ve en el mapa en vivo salvo que actives ese permiso aparte. Puedes revocarlo cuando quieras en Ajustes, Privacidad.",
        primario = "Aceptar y empezar", secundario = "Ahora no", tag = "modal-consentimiento-gps",
        onCerrar = { pedirGps = false },
        onPrimario = {
            pedirGps = false
            scopeGps.launch { consentimientos.registrar(com.gacelas.legal.TipoConsentimiento.GpsCarrera, true); iniciar() }
        },
    )
    // [arrancada] evita arrancar dos veces si se toca "Empezar ya" justo cuando la cuenta llega a cero.
    var arrancada by remember { mutableStateOf(false) }
    // Centro del boton Empezar en coordenadas de la raiz: de ahi nace el circulo que abre la cuenta.
    var origenCuenta by remember { mutableStateOf<Offset?>(null) }
    val pedirPermisoOEmpezar = {
        if (!permiso) {
            launcher.launch(permisosCarrera())
        } else {
            if (!com.gacelas.core.notificaciones.PermisoNotificaciones.permitidas(context)) {
                context.aviso("Notificaciones bloqueadas: no verás la carrera en la barra de Android")
                if (com.gacelas.core.notificaciones.PermisoNotificaciones.sePuedePedir(context)) activarNotificaciones()
            }
            scopeGps.launch {
                // Se pregunta una sola vez: si no esta en el telefono (p. ej. tras reinstalar) se busca en el servidor.
                val gps = com.gacelas.legal.TipoConsentimiento.GpsCarrera
                if (consentimientos.otorgado(gps) || (consentimientos.sincronizar() && consentimientos.otorgado(gps))) iniciar() else pedirGps = true
            }
        }
        Unit
    }
    val pedirUbicacion = com.gacelas.ui.rememberPedirUbicacion { u ->
        permiso = true
        posicion = u
    }
    // La cuenta se dibuja encima de la pantalla (no la reemplaza): asi el circulo que sale del boton
    // la va descubriendo, y al terminar sigue tapando todo hasta que entra la carrera.
    Box(Modifier.fillMaxSize()) {
        ListoParaCorrer(
            permiso = permiso, precision = precision, posicion = posicion, notificaciones = notificaciones,
            onActivarNotificaciones = activarNotificaciones, onCerrar = onCerrar,
            onEmpezar = { origen -> origenCuenta = origen; pedirPermisoOEmpezar() },
            onUbicacion = pedirUbicacion, onRuta = onRuta, onPrivacidad = onPrivacidad,
        )
        cuenta?.let { total ->
            CuentaRegresivaC2(total, origen = origenCuenta, onTerminar = {
                if (!arrancada) { arrancada = true; empezarCarrera(context, tracker); onEmpezar() }
            })
        }
    }
}

/**
 * Antes de correr: una sola pantalla con el estado del GPS, los tres modos (Ruta del dia, Objetivo y
 * Libre) con su detalle debajo, Voz, En vivo y SOS, el efecto sobre la meta semanal, la cuenta
 * regresiva y EMPEZAR. Reemplaza el paso "Listo para correr" y el mapa con la hoja de modos. Usa el
 * fondo de la cuenta 3 2 1 (rayas finas y banda diagonal) para que el paso a la cuenta sea continuo.
 * Todo sale de datos reales: ajustes, historial y la ruta sugerida.
 */
@Composable
private fun ListoParaCorrer(
    permiso: Boolean, precision: Float?, posicion: Pair<Double, Double>?, notificaciones: Boolean,
    onActivarNotificaciones: () -> Unit, onCerrar: () -> Unit, onEmpezar: (Offset?) -> Unit, onUbicacion: () -> Unit,
    onRuta: (String) -> Unit, onPrivacidad: () -> Unit,
) {
    val c = contenedor()
    val ajustes by ajustesState()
    val ajustesVm = com.gacelas.ui.ajustesViewModel()
    val m = ajustes.unidadesMetricas
    val carreras by com.gacelas.ui.carrerasState()
    val ahora = remember { System.currentTimeMillis() }
    val semana = remember(carreras) { com.gacelas.actividad.domain.reglas.EstadisticasPerfil.totalesSemana(carreras, ahora) }
    val racha = com.gacelas.ui.rachaState()
    val ritmoMedio = remember(carreras) {
        val ultimas = carreras.sortedByDescending { it.inicioMs }.take(10).filter { it.distanciaKm > 0.2 }
        if (ultimas.isEmpty()) null else (ultimas.sumOf { it.segundos } / ultimas.sumOf { it.distanciaKm }).toInt()
    }
    val delDia by androidx.compose.runtime.produceState<com.gacelas.rutas.infrastructure.RutaDelDia?>(null, carreras.size) {
        value = runCatching {
            c.rutaSugerida.hoy(
                com.gacelas.data.mock.MockData.rutas,
                carreras.map { r -> com.gacelas.rutas.domain.reglas.CarreraSugerida(r.inicioMs, r.distanciaKm, r.puntos.firstOrNull()?.let { it.lat to it.lng }) },
                System.currentTimeMillis(), posicion,
            )
        }.getOrNull()
    }
    val ruta = (delDia as? com.gacelas.rutas.infrastructure.RutaDelDia.Ok)?.ruta
    val trazoRuta = remember(ruta) { ruta?.puntos?.ifEmpty { null } ?: ruta?.let { com.gacelas.rutas.infrastructure.TrazosRutas.puntos[it.id] }.orEmpty() }
    val objetivo = ObjetivoCarrera.de(ajustes.objetivoTipo, ajustes.objetivoValor)
    val elegir = { o: ObjetivoCarrera -> ajustesVm.actualizar { it.copy(objetivoTipo = o.tipo.clave, objetivoValor = o.valor) } }
    // Modo elegido: Ruta del dia (sigue la ruta segura), Objetivo (distancia, tiempo o ritmo) o Libre.
    // Sin eleccion explicita: la ruta del dia si existe; si no, el objetivo guardado o Libre.
    var modoElegido by rememberSaveable { mutableStateOf<String?>(null) }
    val modo = modoElegido ?: when { ruta != null -> "ruta"; objetivo.tipo != ObjetivoCarrera.Tipo.Libre -> "objetivo"; else -> "libre" }
    val conRuta = modo == "ruta" && ruta != null
    // Coordenadas del boton Empezar, para que el circulo de la cuenta nazca de su centro.
    val boton = remember { arrayOfNulls<androidx.compose.ui.layout.LayoutCoordinates>(1) }
    Box(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo).testTag("pantalla-correr")) {
        FondoAntesDeCorrer()
        Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
            Column(
                Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 18.dp).padding(top = 8.dp, bottom = 12.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    BotonCerrar(onCerrar)
                    Spacer(Modifier.weight(1f))
                    val (texto, color) = when {
                        !permiso -> "Activar ubicación" to GColors.C2Peligro
                        precision == null -> "Buscando señal GPS" to GColors.C2Muted
                        precision <= 30f -> "GPS listo · ± ${precision.toInt()} m" to GColors.C2Menta
                        else -> "GPS débil · ± ${precision.toInt()} m" to com.gacelas.ui.components.Tablero.Ambar
                    }
                    com.gacelas.ui.components.ChipVidrio(texto, onClick = { if (!permiso || precision == null) onUbicacion() }, punto = color, tag = "chip-gps-correr")
                }
                if (!notificaciones) com.gacelas.core.notificaciones.AvisoNotificacionesBloqueadas(
                    "Puedes correr igual, pero no verás la notificación con tiempo, distancia y los botones Pausar/Terminar.",
                    onActivarNotificaciones,
                )
                Column(Modifier.fillMaxWidth().testTag("listo-para-correr"), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        "PREPÁRATE",
                        style = GType.labelMd.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.ExtraBold, letterSpacing = androidx.compose.ui.unit.TextUnit(0.32f, androidx.compose.ui.unit.TextUnitType.Em)),
                        color = GColors.C2Violeta,
                    )
                    Text(
                        "¿LISTO PARA\nCORRER?",
                        style = androidx.compose.ui.text.TextStyle(
                            fontFamily = com.gacelas.ui.theme.SpaceGrotesk, fontStyle = androidx.compose.ui.text.font.FontStyle.Italic,
                            fontSize = 46.sp, lineHeight = 50.sp,
                        ),
                        color = GColors.TextPrimary,
                    )
                    Text("Elige cómo corres y arranca cuando quieras.", style = GType.bodyMd, color = com.gacelas.ui.components.Tablero.Texto2)
                }
                Row(Modifier.fillMaxWidth().height(androidx.compose.foundation.layout.IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    val objetivoVisible = if (objetivo.tipo == ObjetivoCarrera.Tipo.Libre) ObjetivoCarrera.predeterminado(ObjetivoCarrera.Tipo.Distancia, ritmoMedio) else objetivo
                    if (ruta != null) ModoCorrer("Ruta del día", "${Unidades.texto(ruta.distanciaKm, m, 1).replace('.', ',')} ${Unidades.etiquetaDistancia(m)} segura", Icons.Filled.Map, modo == "ruta", Modifier.weight(1f), "modo-ruta") {
                        modoElegido = "ruta"; elegir(ObjetivoCarrera(ObjetivoCarrera.Tipo.Distancia, (ruta.distanciaKm * 1000).toInt().coerceAtLeast(1000)))
                    }
                    ModoCorrer("Objetivo", "${objetivoVisible.tipo.titulo} ${objetivoVisible.valorTexto(m)}", Icons.Filled.Flag, modo == "objetivo", Modifier.weight(1f), "modo-objetivo") {
                        if (modo != "objetivo") { modoElegido = "objetivo"; elegir(objetivoVisible) }
                    }
                    ModoCorrer("Libre", "Sin meta", Icons.Filled.PlayArrow, modo == "libre", Modifier.weight(1f), "modo-libre") {
                        modoElegido = "libre"; elegir(ObjetivoCarrera(ObjetivoCarrera.Tipo.Libre, 0))
                    }
                }
                // Detalle del modo elegido, en el mismo lugar: cambia con un fundido corto.
                val escalaMov = com.gacelas.ui.movimiento.Mov.escala
                androidx.compose.animation.AnimatedContent(
                    targetState = if (conRuta) "ruta" else if (modo == "objetivo") "objetivo" else "libre",
                    transitionSpec = {
                        androidx.compose.animation.fadeIn(androidx.compose.animation.core.tween((220 * escalaMov).toInt().coerceAtLeast(1))) togetherWith
                            androidx.compose.animation.fadeOut(androidx.compose.animation.core.tween((140 * escalaMov).toInt().coerceAtLeast(1)))
                    },
                    label = "detalle-modo",
                ) { detalle ->
                    when (detalle) {
                        "ruta" -> if (ruta != null) PanelRutaCorrer(ruta.nombre, trazoRuta, ruta.distanciaKm, ritmoMedio, m) { onRuta(ruta.id) }
                        "objetivo" -> PanelObjetivoCorrer(objetivo, ritmoMedio, m) { elegir(it) }
                        else -> PanelLibreCorrer()
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    EstadoTablero("Voz", if (ajustes.anunciosVoz) "Cada km" else "Apagada", Icons.AutoMirrored.Filled.VolumeUp, ajustes.anunciosVoz, Modifier.weight(1f), "estado-voz") {
                        ajustesVm.actualizar { it.copy(anunciosVoz = !it.anunciosVoz) }
                    }
                    EstadoTablero("En vivo", when (ajustes.compartirEnVivo) { true -> "Seguidores"; false -> "No compartes"; null -> "Se pregunta" }, Icons.Filled.Sensors,
                        ajustes.compartirEnVivo == true, Modifier.weight(1f), "estado-en-vivo", onPrivacidad)
                    EstadoTablero("SOS", if (ajustes.contactosEmergencia.isEmpty()) "Solo 911" else "${ajustes.contactosEmergencia.size} contacto${if (ajustes.contactosEmergencia.size == 1) "" else "s"}",
                        Icons.Filled.Shield, true, Modifier.weight(1f), "estado-sos", onPrivacidad)
                }
                // Efecto real sobre la meta semanal y la racha.
                val meta = ajustes.metaKmSemana.toDouble()
                val corrioHoy = racha.ultimoDiaMs?.let { com.gacelas.actividad.domain.reglas.Rachas.inicioDia(it) == com.gacelas.actividad.domain.reglas.Rachas.inicioDia(ahora) } == true
                val sumaKm = if (modo != "libre" && objetivo.tipo == ObjetivoCarrera.Tipo.Distancia) objetivo.valor / 1000.0 else null
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(GColors.TextPrimary.copy(alpha = 0.06f)).border(1.dp, GColors.TextPrimary.copy(alpha = 0.1f), RoundedCornerShape(14.dp))
                        .padding(horizontal = 12.dp, vertical = 9.dp).testTag("efecto-meta"),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(Icons.Filled.EmojiEvents, null, tint = GColors.Alerta, modifier = Modifier.size(16.dp))
                    Text(
                        buildString {
                            if (sumaKm != null) append("Con ${Unidades.texto(sumaKm, m, 1)} ${Unidades.etiquetaDistancia(m)} llegas a ${Unidades.texto(semana.km + sumaKm, m, 1)} de ${Unidades.texto(meta, m, 0)} ${Unidades.etiquetaDistancia(m)} esta semana".replace('.', ','))
                            else append("Llevas ${Unidades.texto(semana.km, m, 1)} de ${Unidades.texto(meta, m, 0)} ${Unidades.etiquetaDistancia(m)} esta semana".replace('.', ','))
                            append(if (corrioHoy) ". Hoy ya sumaste a tu racha." else if (racha.diaria > 0) " y mantienes tu racha de ${racha.diaria} días." else ".")
                        },
                        style = GType.bodySm.copy(fontSize = 11.5.sp), color = GColors.TextPrimary.copy(alpha = 0.85f),
                    )
                }
            }
            // Abajo, siempre a la vista: la cuenta regresiva y EMPEZAR.
            val seg = ajustes.cuentaRegresivaSeg
            Row(
                Modifier.fillMaxWidth().padding(horizontal = 18.dp).padding(top = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically,
            ) {
                // Cuenta regresiva real (ajustes): tocar cambia entre 0, 3, 5 y 10 s.
                Column(
                    Modifier.size(64.dp).clip(RoundedCornerShape(18.dp)).background(GColors.TextPrimary.copy(alpha = 0.07f)).border(1.dp, GColors.TextPrimary.copy(alpha = 0.12f), RoundedCornerShape(18.dp))
                        .clickable(onClickLabel = "Cambiar cuenta regresiva") {
                            val siguiente = listOf(0, 3, 5, 10).let { l -> l[(l.indexOf(seg).coerceAtLeast(0) + 1) % l.size] }
                            ajustesVm.actualizar { it.copy(cuentaRegresivaSeg = siguiente) }
                        }.testTag("correr-cuenta"),
                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
                ) {
                    Text(if (seg == 0) "YA" else "$seg", style = androidx.compose.ui.text.TextStyle(fontFamily = com.gacelas.ui.theme.SpaceGrotesk, fontSize = 24.sp), color = GColors.TextPrimary)
                    Text(if (seg == 0) "SIN CUENTA" else "SEG", style = GType.labelMd.copy(fontSize = 8.5.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.ExtraBold), color = GColors.TextPrimary.copy(alpha = 0.6f), maxLines = 1)
                }
                val etiqueta = when {
                    !permiso -> "Dar permiso"
                    conRuta -> "Empezar ruta"
                    modo == "objetivo" && objetivo.activo -> "Empezar · ${objetivo.valorTexto(m)}"
                    else -> "Empezar"
                }
                BotonEmpezarCorrer(
                    etiqueta,
                    Modifier.weight(1f).onGloballyPositioned { boton[0] = it },
                ) { onEmpezar(boton[0]?.takeIf { it.isAttached }?.boundsInRoot()?.center) }
            }
            Text(
                "Toca la cuenta para cambiarla: sin cuenta, 3, 5 o 10 s",
                style = GType.bodySm.copy(fontSize = 11.sp), color = GColors.TextPrimary.copy(alpha = 0.5f),
                textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 8.dp, bottom = 10.dp),
            )
        }
    }
}

/** Fondo de "Antes de correr": el de la cuenta 3 2 1 (resplandor, rayas finas y banda diagonal tenue). */
@Composable
private fun FondoAntesDeCorrer() {
    val raya = GColors.TextPrimary.copy(alpha = if (GColors.claro) 0.05f else 0.035f)
    val violeta = GColors.C2Violeta
    Canvas(Modifier.fillMaxSize()) {
        drawRect(
            androidx.compose.ui.graphics.Brush.radialGradient(
                listOf(violeta.copy(alpha = 0.16f), Color.Transparent),
                center = Offset(size.width * 0.8f, size.height * 0.12f), radius = size.width * 0.9f,
            ),
        )
        val paso = 34.dp.toPx()
        val desvio = size.height * 0.40f
        var x = 0f
        while (x < size.width + desvio) {
            drawLine(raya, Offset(x, 0f), Offset(x - desvio, size.height), strokeWidth = 2.dp.toPx())
            x += paso
        }
        rotate(-18f) {
            drawRect(
                androidx.compose.ui.graphics.Brush.horizontalGradient(listOf(Color(0x147B1FA2), Color(0x14EC4899))),
                topLeft = Offset(-size.width * 0.4f, size.height * 0.58f),
                size = androidx.compose.ui.geometry.Size(size.width * 1.8f, 130.dp.toPx()),
            )
        }
    }
}

/** Superficie de los paneles de detalle del modo. */
@Composable
private fun PanelCorrer(tag: String, content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
    val forma = RoundedCornerShape(20.dp)
    Column(
        Modifier.fillMaxWidth().clip(forma).background(com.gacelas.ui.components.Tablero.FondoWidget)
            .border(1.dp, com.gacelas.ui.components.Tablero.WidgetBorde, forma).testTag(tag).padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp), content = content,
    )
}

/** Ruta del dia: miniatura del trazo, nombre, distancia, tiempo estimado a su ritmo y "Ver ruta". */
@Composable
private fun PanelRutaCorrer(nombre: String, trazo: List<Pair<Double, Double>>, km: Double, ritmoMedio: Int?, m: Boolean, onVer: () -> Unit) {
    PanelCorrer("panel-ruta") {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            com.gacelas.ui.components.MapaEsquemaC2(trazo, Modifier.size(88.dp).clip(RoundedCornerShape(14.dp)), grosor = 3.dp)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text("RUTA DEL DÍA", style = GType.labelMd.copy(fontSize = 10.5.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.ExtraBold), color = GColors.C2Violeta)
                Text(nombre, style = GType.titleMd.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold), color = GColors.TextPrimary, maxLines = 2, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                val minutos = (km * (ritmoMedio ?: 390) / 60.0).toInt().coerceAtLeast(1)
                Text(
                    "${Unidades.texto(km, m, 1).replace('.', ',')} ${Unidades.etiquetaDistancia(m)} · unos $minutos min a tu ritmo",
                    style = GType.bodySm, color = com.gacelas.ui.components.Tablero.Texto2,
                )
                Row(Modifier.padding(top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        "Ruta segura hoy", style = GType.labelMd.copy(fontSize = 10.5.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold), color = GColors.C2Menta,
                        modifier = Modifier.clip(CircleShape).background(GColors.C2Menta.copy(alpha = 0.14f)).padding(horizontal = 8.dp, vertical = 3.dp),
                    )
                    Spacer(Modifier.weight(1f))
                    Text(
                        "Ver ruta", style = GType.labelLg.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold), color = GColors.C2Violeta,
                        modifier = Modifier.clip(RoundedCornerShape(8.dp)).clickable(onClick = onVer).padding(horizontal = 6.dp, vertical = 4.dp).testTag("correr-ver-ruta"),
                    )
                }
            }
        }
    }
}

/** Objetivo: Distancia, Tiempo o Ritmo y el valor con menos y mas, sin hoja aparte. */
@Composable
private fun PanelObjetivoCorrer(objetivo: ObjetivoCarrera, ritmoMedio: Int?, m: Boolean, onCambiar: (ObjetivoCarrera) -> Unit) {
    val actual = if (objetivo.activo) objetivo else ObjetivoCarrera.predeterminado(ObjetivoCarrera.Tipo.Distancia, ritmoMedio)
    PanelCorrer("panel-objetivo") {
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(GColors.TextPrimary.copy(alpha = 0.06f)).padding(3.dp),
            horizontalArrangement = Arrangement.spacedBy(3.dp),
        ) {
            listOf(ObjetivoCarrera.Tipo.Distancia, ObjetivoCarrera.Tipo.Tiempo, ObjetivoCarrera.Tipo.Ritmo).forEach { t ->
                val elegido = actual.tipo == t
                Box(
                    Modifier.weight(1f).clip(RoundedCornerShape(11.dp))
                        .then(if (elegido) Modifier.background(com.gacelas.ui.components.GradienteC2) else Modifier)
                        .clickable(role = androidx.compose.ui.semantics.Role.Tab) { onCambiar(if (elegido) actual else ObjetivoCarrera.predeterminado(t, ritmoMedio)) }
                        .semantics { selected = elegido }.testTag("objetivo-${t.clave}").padding(vertical = 9.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        t.titulo, style = GType.labelLg.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold),
                        color = if (elegido) Color.White else GColors.TextPrimary.copy(alpha = 0.7f),
                    )
                }
            }
        }
        val (paso, min, max) = when (actual.tipo) {
            ObjetivoCarrera.Tipo.Distancia -> Triple(1000, 1000, 42_000)
            ObjetivoCarrera.Tipo.Tiempo -> Triple(5 * 60, 10 * 60, 300 * 60)
            ObjetivoCarrera.Tipo.Ritmo -> Triple(5, 150, 900)
            ObjetivoCarrera.Tipo.Libre -> Triple(0, 0, 0)
        }
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            BotonPasoObjetivo(Icons.Filled.Remove, "Menos", "objetivo-menos") { onCambiar(actual.copy(valor = (actual.valor - paso).coerceIn(min, max))) }
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    actual.valorTexto(m),
                    style = androidx.compose.ui.text.TextStyle(fontFamily = com.gacelas.ui.theme.SpaceGrotesk, fontStyle = androidx.compose.ui.text.font.FontStyle.Italic, fontSize = 40.sp, lineHeight = 46.sp),
                    color = GColors.TextPrimary, modifier = Modifier.testTag("objetivo-valor"),
                )
                Text(
                    when (actual.tipo) {
                        ObjetivoCarrera.Tipo.Ritmo -> "por ${Unidades.etiquetaDistancia(m)}, de media"
                        ObjetivoCarrera.Tipo.Tiempo -> "de carrera"
                        else -> "para hoy"
                    },
                    style = GType.bodySm, color = com.gacelas.ui.components.Tablero.Texto2,
                )
            }
            BotonPasoObjetivo(Icons.Filled.Add, "Más", "objetivo-mas") { onCambiar(actual.copy(valor = (actual.valor + paso).coerceIn(min, max))) }
        }
    }
}

@Composable
private fun BotonPasoObjetivo(icono: ImageVector, descripcion: String, tag: String, onClick: () -> Unit) {
    Box(
        Modifier.size(48.dp).clip(CircleShape).background(GColors.TextPrimary.copy(alpha = 0.08f)).border(1.dp, GColors.TextPrimary.copy(alpha = 0.14f), CircleShape)
            .clickable(onClickLabel = descripcion, role = androidx.compose.ui.semantics.Role.Button, onClick = onClick).testTag(tag),
        contentAlignment = Alignment.Center,
    ) { Icon(icono, contentDescription = descripcion, tint = GColors.TextPrimary, modifier = Modifier.size(22.dp)) }
}

/** Libre: sin meta, solo se graba. */
@Composable
private fun PanelLibreCorrer() {
    PanelCorrer("panel-libre") {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            com.gacelas.ui.components.IconoCirculo(Icons.Filled.Timer, GColors.C2Violeta.copy(alpha = 0.18f), GColors.C2Violeta, 44.dp)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text("Corre sin meta", style = GType.titleMd.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold), color = GColors.TextPrimary)
                Text("Se graban el tiempo, la distancia y el ritmo. Terminas cuando quieras.", style = GType.bodySm, color = com.gacelas.ui.components.Tablero.Texto2)
            }
        }
    }
}

/** EMPEZAR con las esquinas cortadas de la marca, en el degradado morado a magenta de la cuenta. */
@Composable
private fun BotonEmpezarCorrer(texto: String, modifier: Modifier, onClick: () -> Unit) {
    Box(
        modifier.height(64.dp)
            .shadow(14.dp, FormaCorteCuenta, ambientColor = GColors.C2Morado, spotColor = GColors.C2Morado)
            .clip(FormaCorteCuenta)
            .background(androidx.compose.ui.graphics.Brush.linearGradient(listOf(Color(0xFF7B1FA2), Color(0xFFA855F7), Color(0xFFEC4899))))
            .clickable(role = androidx.compose.ui.semantics.Role.Button, onClick = onClick).testTag("boton-empezar")
            .padding(horizontal = 14.dp),
        contentAlignment = Alignment.Center,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Icon(Icons.Filled.PlayArrow, null, tint = Color.White, modifier = Modifier.size(24.dp))
            com.gacelas.ui.components.TextoAjustableC2(
                texto.uppercase(),
                androidx.compose.ui.text.TextStyle(fontFamily = com.gacelas.ui.theme.SpaceGrotesk, fontStyle = androidx.compose.ui.text.font.FontStyle.Italic, fontSize = 24.sp, letterSpacing = 0.sp),
                Color.White, minimo = 0.5f,
            )
        }
    }
}

/** Tarjeta de modo de Antes de correr (activa en degradado). */
@Composable
private fun ModoCorrer(titulo: String, detalle: String, icono: ImageVector, activo: Boolean, modifier: Modifier, tag: String, onClick: () -> Unit) {
    val forma = RoundedCornerShape(20.dp)
    Column(
        modifier.fillMaxHeight().clip(forma)
            .then(if (activo) Modifier.background(com.gacelas.ui.components.GradienteC2).border(2.dp, GColors.OnPrimary.copy(alpha = 0.6f), forma) else Modifier.background(GColors.OnPrimary.copy(alpha = 0.06f)).border(1.dp, GColors.OnPrimary.copy(alpha = 0.1f), forma))
            .clickable(role = androidx.compose.ui.semantics.Role.RadioButton, onClick = onClick).semantics { selected = activo }.testTag(tag).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Icon(icono, null, tint = if (activo) GColors.OnPrimary else GColors.C2Violeta, modifier = Modifier.size(20.dp))
        com.gacelas.ui.components.TextoAjustableC2(titulo, GType.labelLg.copy(fontSize = 15.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.ExtraBold), GColors.TextPrimary, minimo = 0.7f)
        Text(detalle, style = GType.bodySm.copy(fontSize = 11.sp), color = GColors.TextPrimary.copy(alpha = if (activo) 0.9f else 0.6f), maxLines = 2, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
    }
}

/** Estado tocable (Voz, En vivo, SOS) de Antes de correr. */
@Composable
private fun EstadoTablero(titulo: String, detalle: String, icono: ImageVector, activo: Boolean, modifier: Modifier, tag: String, onClick: () -> Unit) {
    val forma = RoundedCornerShape(16.dp)
    Row(
        modifier.clip(forma).background(GColors.TextPrimary.copy(alpha = 0.06f)).border(1.dp, GColors.TextPrimary.copy(alpha = 0.1f), forma)
            .clickable(role = androidx.compose.ui.semantics.Role.Button, onClick = onClick).testTag(tag).padding(horizontal = 10.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Icon(icono, null, tint = if (activo) GColors.C2Menta else GColors.TextPrimary.copy(alpha = 0.5f), modifier = Modifier.size(18.dp))
        Column {
            com.gacelas.ui.components.TextoAjustableC2(titulo, GType.labelLg.copy(fontSize = 13.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold), GColors.TextPrimary, minimo = 0.6f)
            com.gacelas.ui.components.TextoAjustableC2(detalle, GType.bodySm.copy(fontSize = 10.5.sp), GColors.TextPrimary.copy(alpha = 0.6f), minimo = 0.6f)
        }
    }
}

/** Tipografia y tiempos de la cuenta regresiva: numeros a 200 sp y "¡YA!" a 120 sp, alto de linea holgado. */
internal object CuentaRegresivaTexto {
    const val TAMANO_NUMERO = 200f
    const val TAMANO_YA = 120f
    /** Alto de linea relativo al tamano: Anton es alta y con menos de ~1,2 el glifo sale de su caja. */
    const val ALTO_LINEA = 1.25f
    val MARGEN_CURSIVA = 12.dp

    /** Cuanto se queda el "¡YA!" en pantalla antes de arrancar. */
    const val MS_YA = 700L

    /** Duracion de la entrada del numero y de la salida del anterior. */
    const val MS_ENTRADA = 420

    fun tamano(n: Int) = if (n > 0) TAMANO_NUMERO else TAMANO_YA

    /** Numero visible a los [ms] desde el inicio: 3, 2, 1 y luego 0 ("¡YA!"). */
    fun numeroEn(total: Int, ms: Long): Int = (total - (ms.coerceAtLeast(0L) / 1000L).toInt()).coerceAtLeast(0)

    /**
     * Altura de la banda diagonal como fraccion de la pantalla: sube con cada numero (0,58 en el primero,
     * 0,42 en el ultimo) para que la cuenta se sienta como avance. Igual que alturaBanda() en la web.
     */
    fun bandaEn(total: Int, n: Int): Float {
        if (total <= 1) return 0.5f
        val avance = ((total - n).toFloat() / (total - 1)).coerceIn(0f, 1f)
        return kotlin.math.round(58f - avance * 16f) / 100f
    }

    /** Barras llenas debajo del numero: una por cada segundo que ya paso. */
    fun barrasLlenas(total: Int, n: Int): Int = (total - n).coerceIn(0, total)

    /** Lineas de velocidad detras del numero: y y x en fraccion de la escena, largo y grosor en dp, retraso en ms. */
    val LINEAS: List<FloatArray> = List(9) { i ->
        fun r(k: Int): Float { val v = kotlin.math.sin((i + 1) * 78.233 * k) * 43758.5453; return ((v % 1.0 + 1.0) % 1.0).toFloat() }
        floatArrayOf(0.32f + r(1) * 0.36f, 0.02f + r(2) * 0.30f, 50f + r(3) * 110f, 1f + kotlin.math.round(r(4) * 2f), r(5) * 160f)
    }

    fun estilo(n: Int): androidx.compose.ui.text.TextStyle {
        val t = tamano(n)
        return GType.headlineLg.copy(
            fontStyle = androidx.compose.ui.text.font.FontStyle.Italic,
            lineHeightStyle = androidx.compose.ui.text.style.LineHeightStyle(
                androidx.compose.ui.text.style.LineHeightStyle.Alignment.Center, androidx.compose.ui.text.style.LineHeightStyle.Trim.Both,
            ),
            fontSize = androidx.compose.ui.unit.TextUnit(t, androidx.compose.ui.unit.TextUnitType.Sp),
            lineHeight = androidx.compose.ui.unit.TextUnit(t * ALTO_LINEA, androidx.compose.ui.unit.TextUnitType.Sp),
            letterSpacing = 0.sp,
        )
    }

    /** Lo que tarda el circulo que sale del boton Empezar en cubrir la pantalla. */
    const val MS_REVELADO = 420

    /** Lo que tarda el morado del "¡YA!" en llenar la pantalla desde el centro. */
    const val MS_YA_ONDA = 460

    /**
     * Banda diagonal continua: baja de 0,58 a 0,42 de la pantalla a lo largo de toda la cuenta, sin
     * saltos por segundo (la web hace lo mismo con transform). Con un solo numero queda en 0,5.
     */
    fun bandaContinua(total: Int, ms: Long): Float {
        if (total <= 1) return 0.5f
        val avance = (ms.coerceAtLeast(0L) / 1000f / (total - 1)).coerceIn(0f, 1f)
        return 0.58f - avance * 0.16f
    }

    /** Llenado (0 a 1) de la barra [i]: se llena de forma continua durante su segundo, como una barra de progreso. */
    fun llenadoBarra(ms: Long, i: Int): Float = (ms.coerceAtLeast(0L) / 1000f - i).coerceIn(0f, 1f)

    /** Milisegundos desde que entro el numero visible (o el "¡YA!") a los [ms] desde el inicio. */
    fun msDelPaso(total: Int, ms: Long): Long {
        val t = ms.coerceAtLeast(0L)
        return if (t >= total * 1000L) t - total * 1000L else t % 1000L
    }

    /** Curva de salida rapida y llegada suave (cubica), para entradas y salidas sin tirones. */
    fun suave(x: Float): Float { val c = 1f - x.coerceIn(0f, 1f); return 1f - c * c * c }
}

private val CuentaOscuro = Color(0xFF0B0813)
private val CuentaVioleta = Color(0xFFC084FC)
private val CuentaGris = Color(0xFFA8A0BE)
private val CuentaMenta = Color(0xFF68DBA9)

/** Esquinas cortadas de la marca: arriba a la izquierda y abajo a la derecha. */
private val FormaCorteCuenta = androidx.compose.foundation.shape.CutCornerShape(topStart = 14.dp, bottomEnd = 14.dp)

/** Barra inclinada (paralelogramo) de la fila de segundos. */
private val FormaBarraCuenta = androidx.compose.foundation.shape.GenericShape { tam, _ ->
    val k = tam.height * 0.6f
    moveTo(k, 0f); lineTo(tam.width, 0f); lineTo(tam.width - k, tam.height); lineTo(0f, tam.height); close()
}

/**
 * Cuenta regresiva 3, 2, 1, ¡YA! (paridad con apps/web/.../CuentaRegresiva.tsx). Pantalla completa oscura
 * con las rayas de Gacelas. Se abre con un circulo que sale del boton Empezar ([origen], en coordenadas
 * de la raiz). Un solo reloj (withFrameNanos) mueve todo y el estado se lee en la fase de dibujo, asi
 * que nada recompone por cuadro: el numero entra desde la derecha y sigue deslizandose y achicandose
 * suave todo su segundo; el anterior sale por la izquierda sin desenfoque; la banda morada sube de
 * forma continua y las barras se llenan como una barra de progreso. En el "¡YA!" el morado llena la
 * pantalla desde el centro. Tic y vibracion corta por numero; silbato y vibracion larga al arrancar
 * (SonidoCuenta). El tiempo se mide desde el inicio (no se acumulan retrasos). Con animaciones
 * reducidas no hay circulo y los numeros cambian sin moverse.
 */
@Composable
internal fun CuentaRegresivaC2(total: Int, origen: Offset? = null, onTerminar: () -> Unit) {
    val escalaMov = com.gacelas.ui.movimiento.Mov.escala
    val mover = escalaMov > 0f
    val context = LocalContext.current
    val sonido = remember { SonidoCuenta(context) }
    DisposableEffect(Unit) { onDispose { sonido.liberar() } }
    val terminar by androidx.compose.runtime.rememberUpdatedState(onTerminar)
    val terminado = remember { java.util.concurrent.atomic.AtomicBoolean(false) }
    val cerrar = remember { { if (terminado.compareAndSet(false, true)) terminar() } }
    // Reloj unico de la cuenta (ms desde que empezo el 3) y avance del circulo de entrada (0 a 1).
    val reloj = remember { androidx.compose.runtime.mutableLongStateOf(0L) }
    val revelado = remember { androidx.compose.runtime.mutableFloatStateOf(if (mover && origen != null) 0f else 1f) }
    var n by remember { mutableStateOf(total) }
    LaunchedEffect(total) {
        if (revelado.floatValue < 1f) {
            val duracion = (CuentaRegresivaTexto.MS_REVELADO * escalaMov).coerceAtLeast(1f)
            var inicioRevelado = -1L
            while (true) {
                val ahora = androidx.compose.runtime.withFrameNanos { it }
                if (inicioRevelado < 0) inicioRevelado = ahora
                val x = (ahora - inicioRevelado) / 1_000_000f / duracion
                if (x >= 1f) { revelado.floatValue = 1f; break }
                revelado.floatValue = CuentaRegresivaTexto.suave(x)
            }
        }
        var inicioNs = -1L
        var ultimo = -1
        while (!terminado.get()) {
            val ahora = androidx.compose.runtime.withFrameNanos { it }
            if (inicioNs < 0) inicioNs = ahora
            val transcurridoMs = (ahora - inicioNs) / 1_000_000L
            reloj.longValue = transcurridoMs
            val paso = CuentaRegresivaTexto.numeroEn(total, transcurridoMs)
            if (paso != ultimo) {
                ultimo = paso
                n = paso
                if (paso > 0) sonido.numero() else sonido.ya()
            }
            if (transcurridoMs >= total * 1000L + CuentaRegresivaTexto.MS_YA) break
        }
        cerrar()
    }

    val ya = n <= 0
    // Avance de la onda morada del "¡YA!" (0 a 1), leido solo al dibujar.
    val ondaYa = {
        if (!ya) 0f else if (!mover) 1f
        else CuentaRegresivaTexto.suave(CuentaRegresivaTexto.msDelPaso(total, reloj.longValue) / (CuentaRegresivaTexto.MS_YA_ONDA * escalaMov))
    }
    val tinta = if (ya) CuentaOscuro else Color.White
    var raiz by remember { mutableStateOf(Offset.Zero) }

    Box(
        Modifier.fillMaxSize()
            .onGloballyPositioned { raiz = it.boundsInRoot().topLeft }
            .graphicsLayer {
                val r = revelado.floatValue
                if (r < 1f) {
                    clip = true
                    shape = CirculoRevelado(origen?.minus(raiz), r)
                }
            }
            .background(CuentaOscuro).testTag("capa-cuenta-regresiva")
            .semantics { stateDescription = if (ya) "ya" else "cuenta" },
    ) {
        // Resplandor, rayas finas, la onda morada del "¡YA!" y la banda diagonal de velocidad.
        Canvas(Modifier.fillMaxSize()) {
            val onda = ondaYa()
            drawRect(
                androidx.compose.ui.graphics.Brush.radialGradient(
                    listOf(Color(0x52A855F7), Color.Transparent),
                    center = Offset(size.width / 2f, size.height * 0.46f), radius = size.width * 0.85f,
                ),
            )
            if (onda > 0f) {
                val centro = Offset(size.width / 2f, size.height * 0.46f)
                val radio = kotlin.math.hypot(size.width / 2f, size.height * 0.54f) * onda
                drawCircle(
                    androidx.compose.ui.graphics.Brush.verticalGradient(listOf(Color(0xFFC478FF), Color(0xFFA855F7), Color(0xFF7B1FA2))),
                    radius = radio, center = centro,
                )
            }
            val raya = if (onda >= 1f) Color(0x170B0813) else Color(0x09FFFFFF)
            val paso = 34.dp.toPx()
            val desvio = size.height * 0.40f
            var x = 0f
            while (x < size.width + desvio) {
                drawLine(raya, Offset(x, 0f), Offset(x - desvio, size.height), strokeWidth = 2.dp.toPx())
                x += paso
            }
            val y = size.height * (if (ya) 0.42f else CuentaRegresivaTexto.bandaContinua(total, if (mover) reloj.longValue else (total - n) * 1000L))
            rotate(-18f) {
                drawRect(
                    if (onda >= 1f) Color.White.copy(alpha = 0.25f) else CuentaVioleta.copy(alpha = 0.45f),
                    topLeft = Offset(-size.width * 0.4f, y - 59.dp.toPx()),
                    size = androidx.compose.ui.geometry.Size(size.width * 1.8f, 3.dp.toPx()),
                )
                drawRect(
                    if (onda >= 1f) androidx.compose.ui.graphics.Brush.horizontalGradient(listOf(Color.White.copy(alpha = 0.10f), Color(0x38EC4899)))
                    else androidx.compose.ui.graphics.Brush.horizontalGradient(listOf(Color(0xCC7B1FA2), Color(0xCCEC4899))),
                    topLeft = Offset(-size.width * 0.4f, y),
                    size = androidx.compose.ui.geometry.Size(size.width * 1.8f, 150.dp.toPx()),
                )
            }
        }

        Column(
            Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().padding(horizontal = 24.dp).padding(top = 40.dp, bottom = 32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                if (ya) "EN MARCHA" else "PREPÁRATE",
                style = GType.labelMd.copy(letterSpacing = androidx.compose.ui.unit.TextUnit(0.32f, androidx.compose.ui.unit.TextUnitType.Em)),
                color = tinta, modifier = Modifier.graphicsLayer { if (ya) alpha = ondaYa() },
            )
            if (!ya) Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(8.dp).clip(CircleShape).background(CuentaMenta))
                Spacer(Modifier.width(8.dp))
                Text("GPS listo", style = GType.bodySm, color = CuentaGris)
            }

            // Escena del numero: todo se mueve en graphicsLayer/Canvas leyendo el reloj.
            Box(Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                if (!ya && mover) Canvas(Modifier.fillMaxSize()) {
                    val t = CuentaRegresivaTexto.msDelPaso(total, reloj.longValue).toFloat()
                    CuentaRegresivaTexto.LINEAS.forEach { (fy, fx, largo, grosor, retraso) ->
                        val p = ((t - retraso) / 700f).coerceIn(0f, 1f)
                        if (p <= 0f || p >= 1f) return@forEach
                        val alfa = if (p < 0.3f) p / 0.3f else (1f - p) / 0.7f
                        val dx = (70f - 160f * p).dp.toPx()
                        val inicio = Offset(size.width * fx + dx, size.height * fy)
                        rotate(-18f, pivot = inicio) {
                            drawLine(
                                Color.White.copy(alpha = 0.6f * alfa), inicio,
                                Offset(inicio.x + largo.dp.toPx(), inicio.y),
                                strokeWidth = grosor.dp.toPx(), cap = androidx.compose.ui.graphics.StrokeCap.Round,
                            )
                        }
                    }
                }
                val entrada = (CuentaRegresivaTexto.MS_ENTRADA * escalaMov).coerceAtLeast(1f)
                // Avance de la entrada del numero visible (0 a 1) y deriva lenta durante su segundo (0 a 1).
                fun entradaEn(ms: Long) = if (!mover) 1f else CuentaRegresivaTexto.suave(CuentaRegresivaTexto.msDelPaso(total, ms) / entrada)
                fun derivaEn(ms: Long) = if (!mover) 0f else (CuentaRegresivaTexto.msDelPaso(total, ms) / 1000f).coerceIn(0f, 1f)
                // El numero anterior sale por la izquierda mientras entra el nuevo (sin desenfoque).
                val anterior = n + 1
                if (mover && anterior <= total) NumeroCuenta(
                    anterior, CuentaVioleta, principal = false,
                    modifier = Modifier.graphicsLayer {
                        val e = entradaEn(reloj.longValue)
                        translationX = -size.width * (0.04f + 0.6f * e)
                        scaleX = 0.94f * (1f - 0.32f * e); scaleY = scaleX
                        alpha = 0.6f * (1f - e)
                    },
                )
                if (!ya) {
                    // Eco en contorno: estela del numero.
                    listOf(0.16f to 0.22f, 0.08f to 0.45f).forEach { (desfase, alfa) ->
                        NumeroCuenta(
                            n, CuentaVioleta.copy(alpha = alfa),
                            Modifier.graphicsLayer {
                                val a = entradaEn(reloj.longValue)
                                val d = derivaEn(reloj.longValue)
                                translationX = -size.width * (desfase + 0.03f * d) + size.width * 0.22f * (1f - a)
                                alpha = a * (1f - 0.4f * d)
                            },
                            contorno = true,
                        )
                    }
                    NumeroCuenta(
                        n, Color.White,
                        Modifier.graphicsLayer {
                            val a = entradaEn(reloj.longValue)
                            val d = derivaEn(reloj.longValue)
                            translationX = size.width * 0.22f * (1f - a) - size.width * 0.04f * d
                            scaleX = (1.18f - 0.18f * a) * (1f - 0.06f * d); scaleY = scaleX
                            alpha = a
                        },
                    )
                } else {
                    NumeroCuenta(
                        0, CuentaOscuro,
                        Modifier.graphicsLayer {
                            val a = if (!mover) 1f else (CuentaRegresivaTexto.msDelPaso(total, reloj.longValue) / entrada).coerceIn(0f, 1f)
                            val s = if (a < 0.6f) 1.6f - 0.64f * CuentaRegresivaTexto.suave(a / 0.6f) else 0.96f + 0.04f * ((a - 0.6f) / 0.4f)
                            scaleX = s; scaleY = s
                            alpha = (a / 0.45f).coerceAtMost(1f)
                        },
                    )
                }
            }

            Text(
                if (ya) "Cronómetro en marcha" else "Respira y arranca suave",
                style = GType.bodyLg, color = if (ya) CuentaOscuro else CuentaGris,
                modifier = Modifier.graphicsLayer { if (ya) alpha = ondaYa() },
            )
            Row(
                Modifier.padding(top = 32.dp).widthIn(max = 380.dp).fillMaxWidth().graphicsLayer { if (ya) alpha = ondaYa() }.testTag("barras-cuenta"),
                horizontalArrangement = Arrangement.spacedBy(12.dp, Alignment.CenterHorizontally),
            ) {
                repeat(total) { i ->
                    // Cada barra se llena de izquierda a derecha durante su segundo.
                    Canvas(Modifier.weight(1f).widthIn(max = 120.dp).height(10.dp).clip(FormaBarraCuenta)) {
                        if (ya) { drawRect(CuentaOscuro); return@Canvas }
                        drawRect(Color.White.copy(alpha = 0.15f))
                        val lleno = if (mover) CuentaRegresivaTexto.llenadoBarra(reloj.longValue, i)
                        else if (i < CuentaRegresivaTexto.barrasLlenas(total, n)) 1f else 0f
                        if (lleno > 0f) drawRect(CuentaVioleta, size = androidx.compose.ui.geometry.Size(size.width * lleno, size.height))
                    }
                }
            }
            val etiqueta = if (ya) "Ver carrera" else "Empezar ya"
            Box(
                Modifier.padding(top = 32.dp).graphicsLayer { if (ya) alpha = ondaYa() }.size(224.dp, 56.dp).clip(FormaCorteCuenta).background(CuentaOscuro)
                    .then(if (ya) Modifier else Modifier.border(2.dp, Color.White.copy(alpha = 0.45f), FormaCorteCuenta))
                    .clickable(onClickLabel = etiqueta) { cerrar() }.testTag(if (ya) "ver-carrera" else "empezar-ya"),
                contentAlignment = Alignment.Center,
            ) {
                Text(etiqueta, style = GType.labelLg, color = Color.White)
            }
        }
    }
}

/** Circulo que crece desde [centro] (relativo a la capa) hasta cubrirla; [avance] de 0 a 1. */
private class CirculoRevelado(private val centro: Offset?, private val avance: Float) : androidx.compose.ui.graphics.Shape {
    override fun createOutline(
        size: androidx.compose.ui.geometry.Size, layoutDirection: androidx.compose.ui.unit.LayoutDirection, density: androidx.compose.ui.unit.Density,
    ): androidx.compose.ui.graphics.Outline {
        val c = centro ?: Offset(size.width / 2f, size.height * 0.85f)
        val esquinas = listOf(Offset.Zero, Offset(size.width, 0f), Offset(0f, size.height), Offset(size.width, size.height))
        val radio = esquinas.maxOf { (it - c).getDistance() } * avance.coerceIn(0f, 1f)
        return androidx.compose.ui.graphics.Outline.Generic(Path().apply { addOval(androidx.compose.ui.geometry.Rect(c, radio)) })
    }
}

/** Numero (o "¡YA!") gigante de la cuenta. [contorno] lo dibuja solo con el borde, para el eco; [principal] lleva la etiqueta de pruebas. */
@Composable
private fun NumeroCuenta(valor: Int, color: Color, modifier: Modifier = Modifier, contorno: Boolean = false, principal: Boolean = true) {
    // La caja ocupa toda la escena y centra el texto; el alto de linea recorta el interlineado
    // (LineHeightStyle Center/Both) para que el glifo quede en el centro real. Ver CuentaRegresivaTexto.
    Box(modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        val estilo = CuentaRegresivaTexto.estilo(valor)
        Text(
            if (valor > 0) "$valor" else "¡YA!",
            style = if (contorno) estilo.copy(drawStyle = androidx.compose.ui.graphics.drawscope.Stroke(width = 4f)) else estilo,
            color = color,
            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
            maxLines = 1, softWrap = false, overflow = androidx.compose.ui.text.style.TextOverflow.Visible,
            modifier = Modifier.wrapContentSize(unbounded = true).then(if (contorno || !principal) Modifier else Modifier.testTag("cuenta-regresiva")),
        )
    }
}

@Composable
private fun DialogoDescartar(onConfirmar: () -> Unit, onCancelar: () -> Unit) {
    com.gacelas.ui.components.ModalC2(
        icono = androidx.compose.material.icons.Icons.Filled.Delete, titulo = "¿Descartar la carrera?",
        texto = "Se perderá el recorrido grabado hasta ahora. Esta acción no se puede deshacer.",
        primario = "Descartar", onPrimario = onConfirmar, onCerrar = onCancelar,
        secundario = "Seguir corriendo", peligro = true, tag = "modal-descartar",
    )
}

@Composable
fun CarreraEnCursoScreen(onCerrar: () -> Unit, onFinalizar: () -> Unit, @Suppress("UNUSED_PARAMETER") onCronometro: () -> Unit) {
    // Diseño V1 "Barra superior" (Stitch): el cronometro ahora es un panel lateral dentro de la pantalla.
    CarreraEnCursoC4(onCerrar, onFinalizar)
}

@Composable
internal fun DialogoDescartarCarrera(onConfirmar: () -> Unit, onCancelar: () -> Unit) = DialogoDescartar(onConfirmar, onCancelar)

private enum class PestanaCrono(val etiqueta: String, val icono: ImageVector) {
    Splits("Splits", Icons.AutoMirrored.Filled.ListAlt),
    Intervalos("Intervalos", Icons.Filled.Repeat),
    Metronomo("Metrónomo", Icons.Filled.GraphicEq),
}

private enum class ModoCrono(val etiqueta: String, val icono: ImageVector) {
    Libre("Modo Libre", Icons.AutoMirrored.Filled.DirectionsRun),
    Fartlek("Fartlek", Icons.Filled.Timer3),
    Pacer("Ritmo Pacer", Icons.Filled.Speed),
}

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
    var pestana by rememberSaveable { mutableStateOf(PestanaCrono.Splits) }
    var modo by rememberSaveable { mutableStateOf(ModoCrono.Libre) }
    MantenerPantallaEncendida()
    RelojCarrera(tracker, estado)
    val objetivoSeg = ajustes.ritmoObjetivoSeg
    val ritmo = estado.ritmoActualSegKm ?: estado.ritmoPromedioSegKm
    val progreso = (estado.segundos / 3600f).coerceIn(0f, 1f)
    PantallaCompleta {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onAtras) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Atrás", tint = GColors.TextPrimary) }
            Text("CRONÓMETRO", style = GType.headlineLg, color = GColors.TextPrimary)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            ModoCrono.entries.forEach { mo ->
                ChipModo(mo.icono, mo.etiqueta, mo == modo, Modifier.weight(1f)) {
                    modo = mo
                    if (mo == ModoCrono.Fartlek) pestana = PestanaCrono.Intervalos
                }
            }
        }
        if (modo == ModoCrono.Pacer) {
            val dif = ritmo?.let { it - objetivoSeg }
            TarjetaC2(padding = 12.dp) {
                Text("Objetivo Pacer: ${formatearRitmo(Unidades.ritmo(objetivoSeg, m))} ${Unidades.etiquetaRitmo(m)}", style = GType.labelLg, color = GColors.TextPrimary)
                Text(
                    when {
                        dif == null -> "Empieza a moverte para comparar tu ritmo"
                        dif <= 0 -> "${-dif}s más rápido que el objetivo"
                        else -> "${dif}s más lento que el objetivo"
                    },
                    style = GType.bodySm, color = if (dif != null && dif > 0) GColors.Primary500 else GColors.Secondary500,
                )
            }
        }
        Box(Modifier.fillMaxWidth().height(260.dp), contentAlignment = Alignment.Center) {
            Canvas(Modifier.size(240.dp)) {
                drawCircle(GColors.C2S2, style = Stroke(6.dp.toPx()))
                drawArc(
                    androidx.compose.ui.graphics.Brush.sweepGradient(listOf(Color(0xFF7B1FA2), GColors.C2Violeta, Color(0xFF7B1FA2))),
                    -90f, 360f * progreso, false, style = Stroke(8.dp.toPx(), cap = StrokeCap.Round),
                )
            }
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    when (estado.fase) {
                        FaseCarrera.Corriendo -> "En Marcha  •  ${ajustes.metronomoBpm} spm"
                        FaseCarrera.Pausada -> "En Pausa"
                        else -> "Sin carrera activa"
                    },
                    style = GType.labelMd, color = GColors.C2Menta,
                )
                Text(formatearMs(estado.segundos), style = GType.metricHuge, color = GColors.TextPrimary)
                val kmActual = estado.distanciaKm.toInt() + 1
                val segKm = estado.segundos - estado.parciales.filter { !it.manual }.sumOf { it.segundos }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Flag, null, tint = GColors.C2Violeta, modifier = Modifier.size(14.dp))
                    Text(" Km $kmActual en curso: ${formatearMs(segKm)}", style = GType.labelMd, color = GColors.TextSecondary)
                }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            CeldaMetrica(Icons.Filled.Straighten, "Distancia Total", "${Unidades.texto(estado.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)}", Modifier.weight(1f))
            CeldaMetrica(Icons.Filled.Speed, "Ritmo Actual", "${formatearRitmo(Unidades.ritmo(estado.ritmoActualSegKm, m))} ${Unidades.etiquetaRitmo(m)}", Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            CeldaMetrica(Icons.AutoMirrored.Filled.TrendingUp, "Ritmo Promedio", "${formatearRitmo(Unidades.ritmo(estado.ritmoPromedioSegKm, m))} ${Unidades.etiquetaRitmo(m)}", Modifier.weight(1f))
            CeldaMetrica(Icons.Filled.Favorite, "Desnivel", "${estado.desnivelM.toInt()} m", Modifier.weight(1f), GColors.Danger)
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly, verticalAlignment = Alignment.CenterVertically) {
            BotonRedondo(Icons.Filled.Flag, "Vuelta", GColors.C2S2, 64.dp, {
                if (estado.activa) tracker.vuelta() else context.aviso("Inicia una carrera para marcar vueltas")
            })
            BotonRedondo(
                if (estado.fase == FaseCarrera.Corriendo) Icons.Filled.Pause else Icons.Filled.PlayArrow, if (estado.fase == FaseCarrera.Corriendo) "Pausar" else "Reanudar", Color(0xFF7B1FA2), 88.dp,
                {
                    if (estado.activa) tracker.alternarPausa() else if (LocationService.tienePermiso(context)) empezarCarrera(context, tracker) else context.aviso("Da permiso de ubicación desde Correr")
                },
            )
            Box(
                Modifier.size(64.dp).clip(CircleShape).background(GColors.Danger).combinedClickable(
                    onClick = { context.aviso("Mantén presionado Fin para guardar") },
                    onLongClick = {
                        if (estado.activa) {
                            terminarCarrera(context, tracker)
                            onFin()
                        } else {
                            context.aviso("No hay una carrera activa")
                        }
                    },
                ),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Filled.Stop, "Fin", tint = GColors.TextPrimary, modifier = Modifier.size(32.dp)) }
        }
        Text("Mantén presionado Fin por 2 seg para guardar tu sesión.", style = GType.bodySm, color = GColors.TextSecondary, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        Row(Modifier.fillMaxWidth().clip(com.gacelas.ui.components.FormaC2).background(GColors.C2Card).border(1.dp, GColors.C2Linea, com.gacelas.ui.components.FormaC2).padding(4.dp)) {
            PestanaCrono.entries.forEach { p ->
                Row(
                    Modifier.weight(1f).clip(RoundedCornerShape(4.dp)).background(if (p == pestana) GColors.C2S2 else Color.Transparent)
                        .clickable { pestana = p }.padding(vertical = 8.dp),
                    horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(p.icono, null, tint = if (p == pestana) GColors.C2Violeta else GColors.C2Muted, modifier = Modifier.size(16.dp))
                    Text(" ${p.etiqueta}", style = GType.labelMd, color = if (p == pestana) GColors.TextPrimary else GColors.C2Muted)
                }
            }
        }
        when (pestana) {
            PestanaCrono.Splits -> TablaParciales(estado, m)
            PestanaCrono.Intervalos -> PanelIntervalos(ajustes.intervalos, avisos) { nuevo -> scope.launch { c.ajustes.actualizar { it.copy(intervalos = nuevo) } } }
            PestanaCrono.Metronomo -> PanelMetronomo(ajustes.metronomoBpm, avisos) { bpm -> scope.launch { c.ajustes.actualizar { it.copy(metronomoBpm = bpm) } } }
        }
    }
}

@Composable
private fun TablaParciales(estado: EstadoCarrera, metricas: Boolean) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(Modifier.padding(horizontal = 8.dp)) {
            Text("PARCIAL / DISTANCIA", style = GType.labelMd, color = GColors.TextSecondary, modifier = Modifier.weight(1f))
            Text("RITMO    TIEMPO", style = GType.labelMd, color = GColors.TextSecondary)
        }
        if (estado.parciales.isEmpty()) {
            TarjetaC2 { Text("Aún no hay parciales. Se agregan solos cada kilómetro o con el botón Vuelta.", style = GType.bodyMd, color = GColors.TextSecondary) }
        }
        estado.parciales.reversed().forEach { s ->
            val ritmo = if (s.distanciaKm > 0.01) (s.segundos / s.distanciaKm).toInt() else null
            Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(GColors.SurfaceLow).padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(24.dp).clip(CircleShape).background(if (s.manual) GColors.PrimaryContainer else GColors.SurfaceHigh), contentAlignment = Alignment.Center) {
                    Text("${s.numero}", style = GType.labelMd, color = GColors.OnSurface)
                }
                Spacer(Modifier.width(10.dp))
                Column(Modifier.weight(1f)) {
                    Text("${Unidades.texto(s.distanciaKm, metricas)} ${Unidades.etiquetaDistancia(metricas)}", style = GType.labelLg, color = GColors.TextPrimary)
                    Text(if (s.manual) "Vuelta manual" else "Kilómetro ${s.numero}", style = GType.bodySm, color = GColors.TextSecondary)
                }
                Text(formatearRitmo(Unidades.ritmo(ritmo, metricas)), style = GType.labelLg, color = GColors.TextPrimary)
                Spacer(Modifier.width(20.dp))
                Text(formatearMs(s.segundos), style = GType.labelLg, color = GColors.TextSecondary)
            }
        }
    }
}

@Composable
private fun Paso(etiqueta: String, valor: String, onMenos: () -> Unit, onMas: () -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text(etiqueta, style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.weight(1f))
        IconButton(onClick = onMenos) { Icon(Icons.Filled.Remove, "Menos $etiqueta", tint = GColors.TextPrimary) }
        Text(valor, style = GType.labelLg, color = GColors.TextPrimary, modifier = Modifier.width(56.dp), textAlign = TextAlign.Center)
        IconButton(onClick = onMas) { Icon(Icons.Filled.Add, "Más $etiqueta", tint = GColors.TextPrimary) }
    }
}

@Composable
private fun PanelIntervalos(config: ConfigIntervalos, avisos: Avisos, onCambio: (ConfigIntervalos) -> Unit) {
    var activo by rememberSaveable { mutableStateOf(false) }
    var transcurrido by rememberSaveable { mutableIntStateOf(0) }
    val plan = remember(config) { PlanIntervalos(config) }
    val estado = plan.estado(transcurrido)
    LaunchedEffect(activo, config) {
        var faseAnterior = plan.estado(transcurrido).fase
        while (activo) {
            delay(1000)
            transcurrido++
            val nueva = plan.estado(transcurrido).fase
            if (nueva != faseAnterior) {
                avisos.cambioFase(config.sonido, config.vibracion)
                faseAnterior = nueva
            }
            if (nueva == FaseIntervalo.Terminado) activo = false
        }
    }
    TarjetaC2 {
        val color = when (estado.fase) {
            FaseIntervalo.Trabajo -> GColors.Primary500
            FaseIntervalo.Descanso -> GColors.Secondary500
            FaseIntervalo.Terminado -> GColors.TextSecondary
        }
        Text(
            when {
                !activo && transcurrido == 0 -> "Listo: ${config.rondas} rondas de ${formatearMs(config.trabajoSeg)} / ${formatearMs(config.descansoSeg)}"
                estado.fase == FaseIntervalo.Terminado -> "Entrenamiento completado"
                else -> "${if (estado.fase == FaseIntervalo.Trabajo) "Trabajo" else "Descanso"}  ·  Ronda ${estado.ronda} de ${config.rondas}"
            },
            style = GType.titleMd, color = color,
        )
        if (transcurrido > 0 && estado.fase != FaseIntervalo.Terminado) Text(formatearMs(estado.restanteSeg), style = GType.headlineXl, color = GColors.TextPrimary)
        Paso("Trabajo", formatearMs(config.trabajoSeg), { onCambio(config.copy(trabajoSeg = (config.trabajoSeg - 15).coerceAtLeast(15))) }, { onCambio(config.copy(trabajoSeg = config.trabajoSeg + 15)) })
        Paso("Descanso", formatearMs(config.descansoSeg), { onCambio(config.copy(descansoSeg = (config.descansoSeg - 15).coerceAtLeast(0))) }, { onCambio(config.copy(descansoSeg = config.descansoSeg + 15)) })
        Paso("Rondas", "${config.rondas}", { onCambio(config.copy(rondas = (config.rondas - 1).coerceAtLeast(1))) }, { onCambio(config.copy(rondas = config.rondas + 1)) })
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Vibración", style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.weight(1f))
            Interruptor(config.vibracion) { onCambio(config.copy(vibracion = it)) }
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Sonido", style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.weight(1f))
            Interruptor(config.sonido) { onCambio(config.copy(sonido = it)) }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            BotonPrimario(if (activo) "Pausar" else if (transcurrido > 0 && estado.fase != FaseIntervalo.Terminado) "Continuar" else "Iniciar", {
                if (estado.fase == FaseIntervalo.Terminado) transcurrido = 0
                if (!activo && transcurrido == 0) avisos.cambioFase(config.sonido, config.vibracion)
                activo = !activo
            }, Modifier.weight(1f), icono = if (activo) Icons.Filled.Pause else Icons.Filled.PlayArrow)
            BotonSecundario("Reiniciar", { activo = false; transcurrido = 0 }, Modifier.weight(1f))
        }
    }
}

@Composable
private fun PanelMetronomo(bpm: Int, avisos: Avisos, onBpm: (Int) -> Unit) {
    var sonando by rememberSaveable { mutableStateOf(false) }
    var pulso by remember { mutableStateOf(false) }
    LaunchedEffect(sonando, bpm) {
        while (sonando) {
            avisos.tick()
            pulso = !pulso
            delay(intervaloMetronomoMs(bpm))
        }
    }
    TarjetaC2 {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(16.dp).clip(CircleShape).background(if (sonando && pulso) GColors.Primary500 else GColors.SurfaceHigh))
            Text("  $bpm pasos por minuto", style = GType.titleMd, color = GColors.TextPrimary)
        }
        Slider(
            value = bpm.toFloat(), onValueChange = { onBpm(it.toInt()) }, valueRange = 120f..200f,
            colors = SliderDefaults.colors(thumbColor = GColors.Primary, activeTrackColor = GColors.Primary, inactiveTrackColor = GColors.SurfaceHigh),
        )
        Paso("Ajuste fino", "$bpm", { onBpm((bpm - 1).coerceAtLeast(120)) }, { onBpm((bpm + 1).coerceAtMost(200)) })
        Text("Una cadencia de 170 a 180 pasos por minuto ayuda a reducir el impacto en las rodillas.", style = GType.bodySm, color = GColors.TextSecondary)
        BotonPrimario(if (sonando) "Detener metrónomo" else "Iniciar metrónomo", { sonando = !sonando }, icono = if (sonando) Icons.Filled.Stop else Icons.Filled.PlayArrow)
    }
}

@Composable
private fun ChipModo(icono: ImageVector, texto: String, activo: Boolean, modifier: Modifier, onClick: () -> Unit) {
    Row(
        modifier.clip(com.gacelas.ui.components.FormaBotonC2).background(if (activo) Color(0xFF7B1FA2) else GColors.C2Card)
            .border(1.dp, if (activo) GColors.C2Violeta else GColors.C2Linea, com.gacelas.ui.components.FormaBotonC2).clickable(onClick = onClick).padding(vertical = 8.dp, horizontal = 8.dp),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icono, null, tint = if (activo) GColors.TextPrimary else GColors.C2Violeta, modifier = Modifier.size(16.dp))
        Text(" $texto", style = GType.labelMd, color = if (activo) GColors.TextPrimary else GColors.C2Muted, maxLines = 1)
    }
}

@Composable
private fun CeldaMetrica(icono: ImageVector, etiqueta: String, valor: String, modifier: Modifier, color: Color = GColors.C2Violeta) {
    Column(modifier.clip(com.gacelas.ui.components.FormaC2).background(GColors.C2Card).border(1.dp, GColors.C2Linea, com.gacelas.ui.components.FormaC2).padding(12.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(icono, null, tint = color, modifier = Modifier.size(16.dp))
            Text(" ${etiqueta.uppercase()}", style = GType.labelMd, color = GColors.C2Muted)
        }
        Text(valor, style = GType.headlineSm, color = GColors.TextPrimary)
    }
}

@OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
@Composable
fun ResumenPostCarreraScreen(onCerrar: () -> Unit, onGuardar: () -> Unit, onDescartar: () -> Unit) {
    val context = LocalContext.current
    val c = contenedor()
    val tracker = c.tracker
    val estado by tracker.estado.collectAsState()
    val ajustes by ajustesState()
    val m = ajustes.unidadesMetricas
    val scope = rememberCoroutineScope()
    var titulo by rememberSaveable { mutableStateOf("") }
    var nota by rememberSaveable { mutableStateOf("") }
    var publica by rememberSaveable { mutableStateOf(ajustes.visibilidad != com.gacelas.identidad.domain.modelo.Visibilidad.Privado) }
    var sensacion by rememberSaveable { mutableStateOf<Int?>(null) }
    var kmElegido by rememberSaveable { mutableStateOf<Int?>(null) }
    var foto by remember { mutableStateOf<android.graphics.Bitmap?>(null) }
    val elegirFoto = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) foto = com.gacelas.compartir.leerFoto(context, uri, 1600) ?: run { context.aviso("No se pudo abrir la foto"); null }
    }
    var guardando by remember { mutableStateOf(false) }
    val carrerasPrevias by com.gacelas.ui.carrerasState()
    val rachaAntes = remember(carrerasPrevias, ajustes.metaSemanal) { com.gacelas.actividad.domain.reglas.Rachas.calcular(carrerasPrevias, System.currentTimeMillis(), ajustes.metaSemanal) }
    val rachaDespues = remember(carrerasPrevias, ajustes.metaSemanal) {
        val ahora = System.currentTimeMillis()
        com.gacelas.actividad.domain.reglas.Rachas.calcular(carrerasPrevias + com.gacelas.actividad.domain.modelo.Carrera(id = "nueva", titulo = "", inicioMs = ahora, segundos = 0, distanciaKm = 0.0), ahora, ajustes.metaSemanal)
    }
    val salirSinGuardar = {
        descartarCarrera(context, tracker)
        onDescartar()
    }
    val record = remember(carrerasPrevias, estado.segundos) {
        if (estado.segundos > 0) com.gacelas.actividad.domain.reglas.EstadisticasPerfil.nuevoRecord(carrerasPrevias,
            com.gacelas.actividad.domain.modelo.Carrera(id = "nueva", titulo = "", inicioMs = estado.inicioMs, segundos = estado.segundos, distanciaKm = estado.distanciaKm, parciales = estado.parciales)) else null
    }
    val explorar = c.explorar
    val perfilActual by com.gacelas.ui.sesionState()
    var comoRuta by rememberSaveable { mutableStateOf(false) }
    var dificultadRuta by rememberSaveable { mutableStateOf(com.gacelas.rutas.domain.modelo.Dificultad.Moderado) }
    var etiquetasRuta by rememberSaveable { mutableStateOf(listOf<String>()) }
    val puedeSerRuta = explorar != null && perfilActual != null && estado.puntos.size >= 2 && estado.distanciaKm >= 0.3
    var compartiendo by remember { mutableStateOf(false) }
    // Ruta que se siguio (Correr esta ruta): se lee antes de guardar, que la limpia.
    val rutaSeguida = remember { com.gacelas.rutas.infrastructure.RutaActiva.id?.let { id -> explorar?.rutas?.value?.firstOrNull { it.id == id } } }
    val guardar = {
        if (estado.segundos == 0) {
            context.aviso("No hay una carrera para guardar")
            salirSinGuardar()
        } else {
            guardando = true
            scope.launch {
                val carrera = tracker.aCarrera(titulo, nota, publica).copy(sensacion = sensacion)
                c.carreras.guardar(carrera)
                com.gacelas.rutas.infrastructure.RutaActiva.id?.let { r ->
                    com.gacelas.rutas.infrastructure.RutaActiva.id = null
                    explorar?.registrarCorrida(r, carrera.id)
                }
                if (comoRuta && puedeSerRuta) {
                    runCatching {
                        val trazo = com.gacelas.rutas.domain.reglas.trazoParaRuta(estado.puntos.map { it.lat to it.lng })
                        val perfil = com.gacelas.rutas.infrastructure.Elevacion.perfil(trazo)
                        explorar!!.crear(
                            titulo.ifBlank { carrera.titulo }, nota, dificultadRuta, etiquetasRuta,
                            estado.puntos.map { it.lat to it.lng },
                            if (perfil.size > 1) com.gacelas.rutas.infrastructure.Elevacion.desnivelPositivo(perfil) else estado.desnivelM.toInt(), carrera.id, perfil,
                        )
                    }.onSuccess { context.aviso("Ruta publicada") }.onFailure { context.aviso("No se pudo publicar la ruta: ${it.message}") }
                }
                val fotoSubida = foto?.let { b -> c.carreras.subirFoto(carrera.id, jpegResumen(b), "image/jpeg") } ?: true
                tracker.reiniciar()
                context.aviso(if (fotoSubida) "Carrera guardada" else "Carrera guardada. La foto no se pudo subir: necesitas sesión y conexión.")
                onGuardar()
            }
        }
        Unit
    }
    val objetivo = ObjetivoCarrera.de(ajustes.objetivoTipo, ajustes.objetivoValor)
    val ahora = remember { System.currentTimeMillis() }
    // Media real de tus ultimas 10 carreras (para comparar el ritmo de hoy).
    val ritmoMedio = remember(carrerasPrevias) {
        val ultimas = carrerasPrevias.sortedByDescending { it.inicioMs }.take(10).filter { it.distanciaKm > 0.2 }
        if (ultimas.isEmpty()) null else (ultimas.sumOf { it.segundos } / ultimas.sumOf { it.distanciaKm }).toInt()
    }
    val semana = remember(carrerasPrevias) { com.gacelas.actividad.domain.reglas.EstadisticasPerfil.totalesSemana(carrerasPrevias, ahora) }
    val horaTexto = remember(estado.inicioMs) {
        val ms = if (estado.inicioMs > 0) estado.inicioMs else ahora
        java.text.SimpleDateFormat("EEEE d MMM · HH:mm", java.util.Locale("es", "EC")).format(java.util.Date(ms))
    }
    var vista3d by rememberSaveable { mutableStateOf(false) }
    val kms = remember(estado.parciales, estado.puntos.size) { com.gacelas.actividad.domain.reglas.ResumenCarrera.kilometros(estado.parciales, estado.puntos) }
    val elev = remember(estado.puntos.size) { com.gacelas.actividad.domain.reglas.ResumenCarrera.elevacion(estado.puntos) }
    val kmVisto = kms.firstOrNull { it.numero == kmElegido }
    val negrita = androidx.compose.ui.text.font.FontWeight.Bold
    Box(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo).testTag("pantalla-resumen")) {
        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(bottom = 96.dp).navigationBarsPadding(),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            // Portada inmersiva: el recorrido coloreado por ritmo, y encima titulo, fecha y las tres cifras.
            Box(Modifier.fillMaxWidth().height(470.dp).testTag("resumen-mapa")) {
                val resaltado = remember(kmElegido, kms) { kmElegido?.let { com.gacelas.actividad.domain.reglas.ResumenCarrera.puntosDelKm(estado.puntos, kms, it) }.orEmpty() }
                val trazado: @Composable () -> Unit = {
                    Box(Modifier.fillMaxSize().graphicsLayer { if (vista3d) { rotationX = 38f; cameraDistance = 12f * density } }) {
                        com.gacelas.ui.components.MapaEsquemaC2(emptyList(), Modifier.fillMaxSize())
                        TrazadoResumenC2(estado.puntos, kms, kmElegido, Modifier.fillMaxSize(), margenArribaDp = 70f, margenAbajoDp = 230f)
                    }
                }
                if (estado.puntos.size >= 2) MapaGacelas(
                    estado.puntos.aLatLng(), Modifier.fillMaxSize(), controles = false, seguir = vista3d, modo3d = vista3d,
                    plan = resaltado.aLatLng(), paddingEncuadre = com.gacelas.mapa.EncuadreMapa.paddingDp(androidx.compose.ui.platform.LocalDensity.current.density, arriba = 76f, abajo = 240f, izquierda = 28f, derecha = 28f),
                ) { trazado() } else com.gacelas.ui.components.MapaEsquemaC2(emptyList(), Modifier.fillMaxSize())
                Box(Modifier.fillMaxWidth().height(300.dp).align(Alignment.BottomCenter).background(androidx.compose.ui.graphics.Brush.verticalGradient(listOf(Color.Transparent, com.gacelas.ui.components.Tablero.Noche.copy(alpha = 0.92f), com.gacelas.ui.components.Tablero.Noche))))
                Box(Modifier.fillMaxWidth().height(110.dp).background(androidx.compose.ui.graphics.Brush.verticalGradient(listOf(Color(0x99000000), Color.Transparent))))
                // Maqueta 2026: cerrar a la izquierda, 3D y compartir redondos a la derecha, y la leyenda debajo.
                Column(Modifier.fillMaxWidth().statusBarsPadding().padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        com.gacelas.ui.components.BotonVolverMapa({ descartarCarrera(context, tracker); onCerrar() })
                        Spacer(Modifier.weight(1f))
                        if (estado.puntos.size >= 2) Box(
                            Modifier.height(42.dp).width(60.dp).vidrioResumen(androidx.compose.foundation.shape.CircleShape).clickable(onClickLabel = if (vista3d) "Ver en 2D" else "Ver en 3D") { vista3d = !vista3d }.testTag("resumen-3d"),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(if (vista3d) "2D" else "3D", style = GType.labelLg.copy(fontWeight = negrita), color = GColors.TextPrimary)
                        }
                        if (estado.segundos > 0) Box(
                            Modifier.size(42.dp).vidrioResumen(androidx.compose.foundation.shape.CircleShape).clickable(onClickLabel = "Compartir carrera") { compartiendo = true }.testTag("resumen-compartir-arriba"),
                            contentAlignment = Alignment.Center,
                        ) { Icon(Icons.Filled.Share, "Compartir carrera", tint = GColors.TextPrimary, modifier = Modifier.size(18.dp)) }
                    }
                    if (kms.size >= 2) LeyendaRitmoC2()
                }
                if (estado.puntos.size < 2) Text("Sin recorrido GPS", style = GType.labelLg, color = GColors.C2Muted, modifier = Modifier.align(Alignment.Center))
                Column(Modifier.align(Alignment.BottomStart).fillMaxWidth().padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    androidx.compose.foundation.layout.FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        if (estado.segundos == 0) ChipLogro("Sin datos", GColors.C2Muted, "chip-sin-datos", contorno = true)
                        if (objetivo.activo && objetivo.cumplido(estado)) ChipLogro("Objetivo cumplido", GColors.C2Menta, "chip-objetivo-cumplido", contorno = true)
                        record?.let { ChipLogro("Récord ${it.etiqueta}", com.gacelas.ui.components.Tablero.Ambar, "nuevo-record") }
                    }
                    Text(
                        titulo.ifBlank { if (estado.segundos > 0) tituloSugerido(estado.inicioMs.takeIf { it > 0 } ?: ahora) else "Carrera completada" }.uppercase(),
                        style = GType.headlineLg.copy(fontSize = 34.sp, lineHeight = 36.sp, fontStyle = androidx.compose.ui.text.font.FontStyle.Normal), color = GColors.TextPrimary, maxLines = 2,
                    )
                    Text(if (estado.segundos > 0) horaTexto.replaceFirstChar { it.uppercase() } else "No hay datos de carrera para guardar", style = GType.bodySm, color = GColors.TextPrimary.copy(alpha = 0.7f))
                    // Maqueta 2026: distancia grande a la izquierda; ritmo y tiempo apilados a la derecha.
                    Row(Modifier.fillMaxWidth().padding(top = 8.dp, bottom = 6.dp).testTag("resumen-principal"), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.Top) {
                        CifraPortada("Distancia", Modifier.weight(1f)) {
                            com.gacelas.ui.movimiento.CifraAnimada(estado.distanciaKm, { Unidades.texto(it, m).replace('.', ',') }, androidx.compose.ui.text.TextStyle(fontFamily = com.gacelas.ui.theme.SpaceGrotesk, fontSize = 64.sp, lineHeight = 64.sp), GColors.TextPrimary)
                            Text(" ${Unidades.etiquetaDistancia(m)}", style = GType.labelLg, color = GColors.C2Muted, modifier = Modifier.padding(bottom = 8.dp))
                        }
                        Column(Modifier.width(130.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            CifraPortada("Ritmo", Modifier.testTag("resumen-ritmo-medio")) {
                                Text(formatearRitmo(Unidades.ritmo(estado.ritmoPromedioSegKm, m)), style = androidx.compose.ui.text.TextStyle(fontFamily = com.gacelas.ui.theme.SpaceGrotesk, fontSize = 30.sp), color = GColors.C2Menta, maxLines = 1)
                                Text(" ${Unidades.etiquetaRitmo(m)}", style = GType.labelMd.copy(fontSize = 11.sp), color = GColors.C2Muted, maxLines = 1, modifier = Modifier.padding(bottom = 4.dp))
                            }
                            CifraPortada("Tiempo", Modifier) {
                                Text(if (estado.segundos < 3600) formatearMs(estado.segundos) else com.gacelas.tracking.formatearHms(estado.segundos), style = androidx.compose.ui.text.TextStyle(fontFamily = com.gacelas.ui.theme.SpaceGrotesk, fontSize = 30.sp), color = GColors.TextPrimary, maxLines = 1, modifier = Modifier.testTag("resumen-tiempo"))
                            }
                        }
                    }
                }
                // Destello y confeti al batir un record personal (no interceptan toques).
                if (record != null) DestelloEncima(true)
                if (record != null) com.gacelas.ui.movimiento.ConfetiC2(record.etiqueta)
            }
            // Racha tras la carrera: celebracion si sube y boton que abre la vista de racha.
            if (estado.segundos > 0) Column(Modifier.padding(horizontal = 14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                var verRachaResumen by rememberSaveable { mutableStateOf(false) }
                com.gacelas.ui.components.CelebracionRacha(rachaAntes, rachaDespues)
                com.gacelas.ui.components.BotonRacha(rachaDespues) { verRachaResumen = true }
                if (verRachaResumen) {
                    val conNueva = remember(carrerasPrevias) {
                        carrerasPrevias + com.gacelas.actividad.domain.modelo.Carrera(id = "nueva", titulo = "", inicioMs = System.currentTimeMillis(), segundos = estado.segundos, distanciaKm = estado.distanciaKm)
                    }
                    com.gacelas.ui.components.HojaRachaC2(rachaDespues, conNueva, onCerrar = { verRachaResumen = false }) { verRachaResumen = false }
                }
            }
            if (estado.segundos > 0) LogrosHoyC2 {
                record?.let { r ->
                    LogroHoyC2("Récord", "logro-record", acento = com.gacelas.ui.components.Tablero.Ambar) {
                        Icon(Icons.Filled.EmojiEvents, null, tint = com.gacelas.ui.components.Tablero.Ambar, modifier = Modifier.size(28.dp))
                        Text(r.etiqueta, style = GType.labelLg.copy(fontWeight = negrita), color = GColors.TextPrimary)
                        Text("Tu mejor marca hasta hoy", style = GType.bodySm.copy(fontSize = 11.sp), color = GColors.TextPrimary.copy(alpha = 0.6f))
                    }
                }
                kms.firstOrNull { it.mejor }?.takeIf { kms.size >= 2 }?.let { k ->
                    LogroHoyC2("Mejor km", "logro-mejor-km", acento = GColors.C2Menta) {
                        com.gacelas.ui.components.CifraTablero("Km ${k.numero}", tamano = 24, color = GColors.C2Menta)
                        Text("${formatearRitmo(Unidades.ritmo(k.ritmoSegKm.toInt(), m))} ${Unidades.etiquetaRitmo(m)}", style = GType.labelLg.copy(fontWeight = negrita), color = GColors.TextPrimary)
                    }
                }
                val hoyRitmo = estado.ritmoPromedioSegKm
                if (hoyRitmo != null && ritmoMedio != null) LogroHoyC2("Tu ritmo", "logro-ritmo", acento = GColors.C2Cielo) {
                    val d = ritmoMedio - hoyRitmo
                    com.gacelas.ui.components.CifraTablero(formatearRitmo(Unidades.ritmo(hoyRitmo, m)), Unidades.etiquetaRitmo(m), tamano = 24)
                    Text(
                        when { d > 0 -> "${formatearMs(d)} más rápido que tu media"; d < 0 -> "${formatearMs(-d)} más lento que tu media"; else -> "Igual que tu media" },
                        style = GType.bodySm.copy(fontSize = 11.5.sp), color = if (d >= 0) GColors.C2Menta else GColors.TextPrimary.copy(alpha = 0.6f), modifier = Modifier.testTag("ritmo-vs-media"),
                    )
                }
                val meta = ajustes.metaKmSemana.toDouble().coerceAtLeast(1.0)
                val total = semana.km + estado.distanciaKm
                LogroHoyC2("Meta semanal", "resumen-meta") {
                    com.gacelas.ui.components.AnilloC2((total / meta).toFloat().coerceIn(0f, 1f), tamano = 58.dp, grosor = 7.dp) {
                        Text("${((total / meta) * 100).toInt().coerceAtMost(999)}%", style = GType.labelLg.copy(fontWeight = negrita), color = GColors.TextPrimary)
                    }
                    Text(
                        if (total >= meta) "Meta cumplida" else "Faltan ${Unidades.texto(meta - total, m, 1).replace('.', ',')} ${Unidades.etiquetaDistancia(m)}",
                        style = GType.bodySm.copy(fontSize = 11.sp), color = GColors.TextPrimary.copy(alpha = 0.7f),
                    )
                }
                LogroHoyC2("Energía", "resumen-energia", acento = com.gacelas.ui.components.Tablero.Ambar) {
                    com.gacelas.ui.components.CifraTablero("${com.gacelas.actividad.domain.reglas.ResumenCarrera.caloriasEstimadas(estado.distanciaKm, ajustes.pesoKg)}", "kcal", tamano = 24)
                    Text(if (ajustes.pesoKg != null) "Estimadas con tu peso" else "Estimadas", style = GType.bodySm.copy(fontSize = 11.sp), color = GColors.TextPrimary.copy(alpha = 0.6f))
                }
            }
            Column(Modifier.padding(horizontal = 14.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (kmVisto != null) DetalleKmC2(kmVisto, estado.ritmoPromedioSegKm, m)
                if (kms.isNotEmpty()) TablaParcialesC2(kms, kmElegido, m, { kmElegido = it })
                if (elev != null) PerfilAlturaC2(estado.puntos, kms, elev, kmElegido, { kmElegido = it })
                com.gacelas.ui.components.WidgetC2("Cuéntalo", Modifier.fillMaxWidth(), tag = "resumen-cuentalo") {
                    Row(Modifier.fillMaxWidth().height(130.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        rutaSeguida?.let { ruta ->
                            Box(Modifier.weight(1f).fillMaxHeight().clip(RoundedCornerShape(16.dp)).testTag("resumen-ruta-seguida")) {
                                val portada = ruta.fotos.firstOrNull()
                                if (portada != null) com.gacelas.ui.components.FotoRemotaC2(portada, Modifier.fillMaxSize(), descripcion = ruta.nombre)
                                else com.gacelas.ui.components.MiniTrazoC2(ruta.puntos, Modifier.fillMaxSize(), grosor = 3.dp)
                                Box(Modifier.fillMaxSize().background(androidx.compose.ui.graphics.Brush.verticalGradient(listOf(Color.Transparent, Color(0xCC000000)))))
                                Column(Modifier.align(Alignment.BottomStart).padding(10.dp)) {
                                    Text("Ruta que seguiste", style = GType.labelMd.copy(fontSize = 10.sp), color = Color.White.copy(alpha = 0.75f))
                                    Text(ruta.nombre, style = GType.labelLg.copy(fontWeight = negrita), color = Color.White, maxLines = 2)
                                }
                            }
                        }
                        Box(
                            Modifier.weight(1f).fillMaxHeight().clip(RoundedCornerShape(16.dp)).background(GColors.TextPrimary.copy(alpha = 0.06f))
                                .border(1.dp, GColors.C2Violeta.copy(alpha = 0.4f), RoundedCornerShape(16.dp))
                                .clickable(onClickLabel = if (foto == null) "Añadir foto de la carrera" else "Cambiar la foto") {
                                    elegirFoto.launch(androidx.activity.result.PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                                }.testTag("resumen-foto"),
                            contentAlignment = Alignment.Center,
                        ) {
                            val f = foto
                            if (f != null) {
                                androidx.compose.foundation.Image(f.asImageBitmap(), "Foto de la carrera", Modifier.fillMaxSize(), contentScale = androidx.compose.ui.layout.ContentScale.Crop)
                                Box(
                                    Modifier.align(Alignment.TopEnd).padding(6.dp).size(32.dp).clip(CircleShape).background(Color(0x99000000))
                                        .clickable(onClickLabel = "Quitar la foto") { foto = null }.testTag("quitar-foto"),
                                    contentAlignment = Alignment.Center,
                                ) { Icon(Icons.Filled.Close, "Quitar la foto", tint = Color.White, modifier = Modifier.size(18.dp)) }
                            } else Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Icon(Icons.Filled.AddAPhoto, null, tint = GColors.C2Violeta, modifier = Modifier.size(28.dp))
                                Text("Añade una foto", style = GType.labelLg.copy(fontWeight = negrita), color = GColors.TextPrimary)
                                Text("Sale en tu carrera", style = GType.bodySm.copy(fontSize = 11.sp), color = GColors.TextPrimary.copy(alpha = 0.55f))
                            }
                        }
                    }
                    ElegirSensacionC2(sensacion, { sensacion = it })
                    CampoTexto("Título", titulo, { titulo = it }, "Título de la carrera (opcional)")
                    CampoTexto("Notas", nota, { nota = it }, "¿Cómo te fue? Comparte tus pensamientos...", lineas = 3)
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text("Pública en Comunidad", style = GType.bodyMd, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
                        Interruptor(publica) { publica = it }
                    }
                    if (puedeSerRuta) {
                        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                            Text("Publicar como ruta", style = GType.bodyMd, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
                            Interruptor(comoRuta) { comoRuta = it }
                        }
                        if (comoRuta) Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            com.gacelas.rutas.domain.modelo.Dificultad.entries.forEach { d -> com.gacelas.ui.components.Pastilla(d.etiqueta, d == dificultadRuta, { dificultadRuta = d }) }
                        }
                        if (comoRuta) androidx.compose.foundation.layout.FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            com.gacelas.rutas.domain.modelo.ETIQUETAS_RUTA.forEach { (k, v) ->
                                com.gacelas.ui.components.Pastilla("#$v", k in etiquetasRuta, { etiquetasRuta = if (k in etiquetasRuta) etiquetasRuta - k else etiquetasRuta + k })
                            }
                        }
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    if (estado.puntos.isNotEmpty()) Box(
                        Modifier.weight(1f).height(48.dp).clip(RoundedCornerShape(14.dp)).background(GColors.TextPrimary.copy(alpha = 0.07f))
                            .clickable {
                                com.gacelas.perfil.compartirTcx(
                                    context,
                                    titulo.ifBlank { tituloSugerido(estado.inicioMs.takeIf { it > 0 } ?: ahora) },
                                    estado.inicioMs, estado.segundos, estado.distanciaKm, estado.puntos,
                                )
                            }.testTag("descargar-tcx"),
                        contentAlignment = Alignment.Center,
                    ) { Text("Descargar TCX", style = GType.labelLg.copy(fontWeight = negrita), color = GColors.TextPrimary, maxLines = 1) }
                    Box(
                        Modifier.weight(1f).height(48.dp).clip(RoundedCornerShape(14.dp)).background(Color(0x33BE185D)).clickable(onClick = salirSinGuardar).testTag("resumen-descartar"),
                        contentAlignment = Alignment.Center,
                    ) { Text("Descartar carrera", style = GType.labelLg.copy(fontWeight = negrita), color = GColors.RosaSuave, maxLines = 1) }
                }
            }
        }
        // Barra inferior fija: Compartir y GUARDAR Y PUBLICAR. El fundido acaba antes de los botones para
        // que las tarjetas que pasan por debajo no asomen entre ellos.
        Row(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth()
                .background(androidx.compose.ui.graphics.Brush.verticalGradient(0f to Color.Transparent, 0.3f to com.gacelas.ui.components.Tablero.Noche3))
                .navigationBarsPadding().padding(start = 14.dp, end = 14.dp, top = 28.dp, bottom = 10.dp).testTag("barra-guardar"),
            horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically,
        ) {
            if (estado.segundos > 0) Row(
                Modifier.height(58.dp).clip(RoundedCornerShape(18.dp)).background(GColors.PanelSuave).border(1.dp, GColors.TextPrimary.copy(alpha = 0.12f), RoundedCornerShape(18.dp))
                    .clickable(onClickLabel = "Compartir historia") { compartiendo = true }.padding(horizontal = 16.dp).testTag("boton-compartir"),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.Share, null, tint = GColors.TextPrimary, modifier = Modifier.size(18.dp))
                Text("  Compartir", style = GType.labelLg.copy(fontWeight = negrita), color = GColors.TextPrimary)
            }
            com.gacelas.ui.components.BotonTablero(
                if (guardando) "Guardando..." else if (publica) "Guardar y publicar" else "Guardar carrera", guardar,
                Modifier.weight(1f), icono = Icons.Filled.Check, enabled = !guardando, tag = "boton-guardar",
            )
        }
    }
    if (compartiendo) com.gacelas.compartir.CompartirDialogo(
        com.gacelas.compartir.DatosCompartir(
            com.gacelas.compartir.DatosCompartir.Tipo.Carrera,
            titulo.ifBlank { "Mi carrera" },
            // Privacidad: oculta los puntos dentro de 300 m de la salida y llegada.
            com.gacelas.compartir.Compartir.recortarExtremos(estado.puntos.map { it.lat to it.lng }),
            estado.distanciaKm, estado.segundos, estado.ritmoPromedioSegKm, estado.desnivelM.toInt(), rachaDespues.diaria,
            fechaMs = com.gacelas.compartir.Compartir.fechaPlantillaMs(estado.inicioMs, System.currentTimeMillis() - estado.segundos * 1000L),
            recordLabel = record?.etiqueta,
            handle = perfilActual?.username?.trim()?.takeIf { it.isNotBlank() }?.let { "@${it.removePrefix("@")}" }
                ?: com.gacelas.compartir.HANDLE_RUNCITY,
        ),
    ) { compartiendo = false }
}

/** Cifra de la portada del resumen (rotulo arriba, valor grande). */
@Composable
private fun CifraPortada(rotulo: String, modifier: Modifier, valor: @Composable androidx.compose.foundation.layout.RowScope.() -> Unit) {
    Column(modifier) {
        Text(rotulo.uppercase(), style = GType.labelMd.copy(fontSize = 10.sp, letterSpacing = 1.sp), color = GColors.TextPrimary.copy(alpha = 0.6f))
        Row(verticalAlignment = Alignment.Bottom, content = valor)
    }
}

/** Foto del resumen en JPEG, bajo el limite de 5 MB del bucket post-images. */
private fun jpegResumen(b: android.graphics.Bitmap): ByteArray {
    var calidad = 85
    while (true) {
        val salida = java.io.ByteArrayOutputStream()
        b.compress(android.graphics.Bitmap.CompressFormat.JPEG, calidad, salida)
        if (salida.size() <= 4_800_000 || calidad <= 40) return salida.toByteArray()
        calidad -= 15
    }
}

/**
 * Compartir en vivo sin boton en el mapa: la primera vez que se abre la carrera se pregunta con un modal
 * y la respuesta queda en Ajustes (sincronizada en user_settings.prefs). Se cambia desde Privacidad.
 */
@Composable
internal fun CompartirEnVivoAutomatico(tracker: com.gacelas.actividad.domain.SesionCarrera) {
    val c = contenedor()
    val repo = c.enVivo ?: return
    val perfil by com.gacelas.ui.sesionState()
    if (perfil == null) return
    // null mientras DataStore no responde: evita mostrar el modal a quien ya contesto.
    val cargados by c.ajustes.ajustes.collectAsState(initial = null)
    val ajustesVm = com.gacelas.ui.ajustesViewModel()
    val a = cargados ?: return
    val decision = a.compartirEnVivo
    val scope = rememberCoroutineScope()
    val visible = com.gacelas.legal.TipoConsentimiento.UbicacionVisible
    // Sin decision en Ajustes (p. ej. tras reinstalar): antes de preguntar se busca la respuesta ya
    // dada en este u otro dispositivo (consentimiento ubicacion_visible en el servidor).
    var buscando by remember { mutableStateOf(true) }
    LaunchedEffect(decision) {
        if (decision != null) { buscando = false; return@LaunchedEffect }
        val previa = c.consentimientos.decision(visible)
            ?: run { c.consentimientos.sincronizar(); c.consentimientos.decision(visible) }
        if (previa != null) ajustesVm.actualizar { it.copy(compartirEnVivo = previa) }
        buscando = false
    }
    if (decision == null) {
        if (buscando) return
        val responder = { v: Boolean ->
            ajustesVm.actualizar { it.copy(compartirEnVivo = v) }
            scope.launch { c.consentimientos.registrar(visible, v) }
            Unit
        }
        ModalCompartirEnVivo(onSi = { responder(true) }, onNo = { responder(false) })
        return
    }
    val estado by tracker.estado.collectAsState()
    var activo by remember { mutableStateOf(repo.sesionId != null) }
    LaunchedEffect(decision) {
        if (decision && !activo) activo = repo.iniciar() != null
        if (!decision && activo) { repo.terminar(); activo = false }
    }
    LaunchedEffect(activo, estado.puntos.size, estado.pausada) {
        val p = estado.puntos.lastOrNull()
        if (activo && !estado.pausada && p != null) repo.enviar(p.lat, p.lng, estado.distanciaKm, estado.segundos)
    }
}

@Composable
internal fun ModalCompartirEnVivo(onSi: () -> Unit, onNo: () -> Unit) {
    com.gacelas.ui.components.ModalC2(
        icono = Icons.Filled.Sensors, titulo = "¿Compartir tu carrera en vivo?",
        texto = "Tus seguidores podrán ver tu posición mientras corres. La zona de tu casa siempre se oculta. Puedes cambiarlo cuando quieras en Configuración > Privacidad.",
        primario = "Sí, compartir", onPrimario = onSi, onCerrar = onNo,
        secundario = "No, gracias", tag = "modal-compartir-en-vivo",
    )
}


/** Chip de logro del resumen (objetivo cumplido, record). */
@Composable
private fun ChipLogro(texto: String, color: Color, tag: String, contorno: Boolean = false) {
    // Maqueta 2026: el record va relleno en ambar y el objetivo cumplido con borde menta sobre fondo oscuro.
    val forma = androidx.compose.foundation.shape.CircleShape
    Text(texto, style = GType.labelMd.copy(fontSize = 10.5.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold), color = if (contorno) color else Color(0xFF3C2400),
        modifier = Modifier.clip(forma).background(if (contorno) Color(0xD90A1E1A) else color)
            .then(if (contorno) Modifier.border(1.dp, color.copy(alpha = 0.55f), forma) else Modifier).padding(horizontal = 9.dp, vertical = 5.dp).testTag(tag))
}

private fun Modifier.vidrioResumen(forma: androidx.compose.ui.graphics.Shape = RoundedCornerShape(16.dp)): Modifier =
    with(com.gacelas.ui.components.Tablero) { this@vidrioResumen.clip(forma).background(Vidrio).border(1.dp, VidrioBorde, forma) }

/** "Mañana en Loja", "Tarde en Loja" o "Noche en Loja" segun la hora de inicio. */
internal fun tituloSugerido(inicioMs: Long): String {
    val h = java.util.Calendar.getInstance().apply { timeInMillis = inicioMs }.get(java.util.Calendar.HOUR_OF_DAY)
    return when (h) { in 5..11 -> "Mañana en Loja"; in 12..18 -> "Tarde en Loja"; else -> "Noche en Loja" }
}
