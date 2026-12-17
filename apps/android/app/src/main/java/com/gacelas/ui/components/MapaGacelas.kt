package com.gacelas.ui.components

import com.gacelas.ui.theme.GColors
import androidx.compose.ui.unit.sp
import androidx.compose.runtime.collectAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInspectionMode
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import com.gacelas.core.sensores.Rumbo
import com.gacelas.core.sensores.rumboSensorState
import com.gacelas.ui.theme.GType
import com.gacelas.ui.three.Runner3D
import com.gacelas.ui.three.soporta3D
import io.github.sceneview.math.Position
import org.maplibre.android.camera.CameraPosition
import org.maplibre.android.camera.CameraUpdateFactory
import org.maplibre.android.geometry.LatLng
import org.maplibre.android.maps.MapLibreMap

private val NARANJA get() = GColors.C2Violeta
private val MAGENTA = Color(0xFFD6338A)

/** Trazo de una ruta elegida: brillo ancho, contorno oscuro y linea de color (buscador de Inicio y modo mapa de Rutas). */
fun trazoSeleccionado(puntos: List<LatLng>, color: Color = NARANJA): List<TrazoMapa> = listOf(
    TrazoMapa(puntos, color, 14f, 0.18f),
    TrazoMapa(puntos, GColors.ContornoRuta, 9f),
    TrazoMapa(puntos, color, 5f),
)

/** Inclinacion de la camara 3D que sigue al corredor: se ve la calle sin que el horizonte se coma media pantalla. */
const val INCLINACION_3D = 50.0

/** Metros por punto de pantalla en MapLibre (teselas de 512) a una latitud y zoom. */
internal fun metrosPorDp(lat: Double, zoom: Double): Double = 78_271.517 * kotlin.math.cos(Math.toRadians(lat)) / Math.pow(2.0, zoom)

/**
 * Linea punteada entre [a] y [b] (p. ej. del corredor al inicio de la ruta), hecha de tramos cortos.
 * Como mucho 120 tramos: en distancias largas los tramos se alargan.
 */
fun trazoPunteado(a: LatLng, b: LatLng, color: Color, anchoDp: Float = 4f, tramoM: Double = 7.0): List<TrazoMapa> =
    caminoPunteado(listOf(a, b), color, anchoDp, tramoM)

/**
 * Linea punteada a lo largo de [puntos] (p. ej. el camino por calles hasta el inicio de la ruta):
 * los tramos siguen las esquinas del camino. Como mucho 120 tramos.
 */
fun caminoPunteado(puntos: List<LatLng>, color: Color, anchoDp: Float = 4f, tramoM: Double = 7.0): List<TrazoMapa> {
    if (puntos.size < 2) return emptyList()
    val acum = DoubleArray(puntos.size).also { for (i in 1 until puntos.size) it[i] = it[i - 1] + puntos[i - 1].distanceTo(puntos[i]) }
    val total = acum.last()
    if (total < 1.0) return emptyList()
    val paso = maxOf(tramoM * 2, total / 120.0)
    val lleno = paso / 2
    fun en(d: Double): LatLng {
        var i = 1
        while (i < puntos.lastIndex && acum[i] < d) i++
        val largo = acum[i] - acum[i - 1]
        val t = if (largo <= 0.0) 0.0 else ((d - acum[i - 1]) / largo).coerceIn(0.0, 1.0)
        val a = puntos[i - 1]; val b = puntos[i]
        return LatLng(a.latitude + (b.latitude - a.latitude) * t, a.longitude + (b.longitude - a.longitude) * t)
    }
    return generateSequence(0.0) { it + paso }.takeWhile { it < total }.map { d ->
        val fin = minOf(d + lleno, total)
        val trozo = buildList {
            add(en(d))
            for (i in puntos.indices) if (acum[i] > d && acum[i] < fin) add(puntos[i])
            add(en(fin))
        }
        TrazoMapa(trozo, color, anchoDp)
    }.toList()
}

/** Pines de inicio (verde) y meta (oscuro) de una ruta. */
fun pinesRuta(puntos: List<LatLng>): List<CirculoMapa> = listOf(
    CirculoMapa(puntos.first(), 7f, Color(0xFF10B981), bordeDp = 2.5f),
    CirculoMapa(puntos.last(), 7f, Color(0xFF111827), bordeDp = 2.5f),
)

/**
 * Mapa estilo Runcity (MapLibre + OpenStreetMap, funciona sin red en las zonas descargadas):
 * trazo con contorno y brillo, pines de inicio y meta, "estas aqui" con halo y controles propios.
 * Con [seguir] la camara sigue al corredor; con [modo3d] se inclina con el rumbo hacia arriba,
 * acerca el zoom segun la velocidad (ver [ZoomNavegacion]) y dibuja el corredor 3D encima.
 * En pruebas JVM se muestra [alternativa].
 */
@Composable
fun MapaGacelas(
    puntos: List<LatLng>,
    modifier: Modifier = Modifier,
    seguir: Boolean = false,
    oscuro: Boolean = !com.gacelas.ui.theme.GColors.claro,
    zoom: Float = 15f,
    modo3d: Boolean = false,
    ritmoSegKm: Int? = null,
    plan: List<LatLng> = emptyList(),
    adelanteM: Double = 120.0,
    controles: Boolean = true,
    /** Ruta recorrida en magenta (#D6338A, diseño C4 de la carrera) en vez de naranja. */
    rutaMagenta: Boolean = false,
    /** Distancia desde arriba del aviso "sin conexion" (para no quedar bajo tarjetas superpuestas). */
    avisoArriba: androidx.compose.ui.unit.Dp = 8.dp,
    /** Controles propios (recentrar, orientar al norte, rumbo de camara); sustituyen a los de serie y al chip "recentrar". */
    controlesPropios: (@Composable androidx.compose.foundation.layout.BoxScope.(recentrar: () -> Unit, norte: () -> Unit, rumbo: Float, siguiendo: Boolean) -> Unit)? = null,
    /** Falso oculta el corredor 3D (p. ej. con un panel abierto encima). */
    corredorVisible: Boolean = true,
    /** Espacio (px) que tapan botones o paneles sobre el mapa; la ruta se encuadra entera en la franja libre. Por defecto, 80 px de aire. */
    paddingEncuadre: com.gacelas.mapa.PaddingPx = com.gacelas.mapa.PaddingPx.todos(80f),
    /**
     * Donde esta el corredor ahora (posicion filtrada). Mueve el punto y la camara aunque la lectura
     * no sume distancia; sin ella se usa el ultimo punto del recorrido.
     */
    posicion: LatLng? = null,
    /** Precision del GPS en metros: el halo del punto se dibuja a escala. */
    precisionM: Float? = null,
    /** Curso y velocidad que mide el propio GPS; mas fieles que los calculados entre puntos. */
    rumboGpsVivo: Float? = null,
    velocidadVivoMs: Double? = null,
    /** Marca el inicio de [plan] con su pin verde. */
    inicioPlan: Boolean = false,
    /** Linea punteada del corredor al inicio de la ruta (fase "ir al inicio"): recta o por calles. */
    lineaAlInicio: List<LatLng> = emptyList(),
    alternativa: @Composable () -> Unit,
) {
    if (!Mapas.configurado() || LocalInspectionMode.current) {
        alternativa()
        return
    }
    val context = LocalContext.current
    val con3d = modo3d && seguir
    var mapa by remember { mutableStateOf<MapLibreMap?>(null) }
    var siguiendo by remember { mutableStateOf(true) }
    // Tras arrastrar el mapa se deja de seguir; vuelve solo a los SEGUIR_DE_NUEVO_MS sin tocarlo.
    var gestos by remember { mutableStateOf(0) }
    LaunchedEffect(gestos) { if (gestos > 0) { kotlinx.coroutines.delay(MapaCompacto.SEGUIR_DE_NUEVO_MS); siguiendo = true } }
    var rumboCamara by remember { mutableFloatStateOf(0f) }
    var zoomCamara by remember { mutableFloatStateOf(zoom) }
    var pantalla by remember { mutableStateOf<Offset?>(null) }
    val ultimo = posicion ?: puntos.lastOrNull()
    val ultimoActual by rememberUpdatedState(ultimo)
    val velocidadMs = velocidadVivoMs ?: ritmoSegKm?.takeIf { it in 1..1800 }?.let { 1000.0 / it } ?: 0.0
    // Rumbo: sensor de orientacion quieto o lento, GPS al correr, mezcla gradual (Rumbo.combinar).
    // El curso del propio GPS es mas fiel que el calculado con los ultimos 15 m.
    val rumboRecorrido = remember(puntos.size) { MapaMat.rumboReciente(puntos) }
    val rumboGps = rumboGpsVivo ?: rumboRecorrido
    // La brujula tambien en 2D: la flecha del punto muestra hacia donde mira el telefono.
    val rumboSensor by rumboSensorState(seguir, ultimo?.latitude, ultimo?.longitude)
    val rumboCombinado = Rumbo.combinar(rumboSensor, rumboGps, velocidadMs)
    var rumbo by remember { mutableStateOf<Float?>(null) }
    LaunchedEffect(rumboCombinado) { if (Rumbo.cambioRelevante(rumbo, rumboCombinado)) rumbo = rumboCombinado }
    var ultimoAnimado by remember { mutableStateOf<LatLng?>(null) }
    // Alto del mapa: en la tarjeta pequena de la pantalla de carrera el corredor se cortaba abajo.
    var altoPx by remember { mutableStateOf(0) }
    val densidadMapa = LocalDensity.current
    val compacto = altoPx > 0 && with(densidadMapa) { altoPx.toDp() } < MapaCompacto.ALTO_MAX

    // Al cambiar 2D/3D la vista cambia en el acto, aunque aun no haya punto GPS o se hubiera arrastrado
    // el mapa: antes solo se inclinaba si ya se seguia al corredor y parecia que el boton hacia lo contrario.
    var modoPrevio by remember { mutableStateOf(modo3d) }
    LaunchedEffect(mapa, modo3d) {
        val m = mapa ?: return@LaunchedEffect
        if (modoPrevio == modo3d) return@LaunchedEffect
        modoPrevio = modo3d
        siguiendo = true
        gestos = 0
        runCatching {
            val actual = m.cameraPosition
            val b = CameraPosition.Builder(actual).tilt(if (modo3d) INCLINACION_3D else 0.0)
            if (!modo3d) b.bearing(0.0)
            if (ultimo == null) m.animateCamera(CameraUpdateFactory.newCameraPosition(b.build()), 600)
        }
    }
    // Ultima ruta estatica encuadrada (tamano y ultimo punto): el efecto de abajo tambien se relanza al medir el
    // mapa (compacto) o al cambiar el rumbo, y volver a encuadrar la misma ruta reiniciaba el vuelo de la camara.
    var encuadrada by remember { mutableStateOf<Any?>(null) }
    LaunchedEffect(mapa, puntos.size, ultimo, modo3d, siguiendo, rumbo, compacto) {
        val m = mapa ?: return@LaunchedEffect
        runCatching {
            when {
                ultimo == null -> {
                    val firma = Triple("plan", plan.size, plan.lastOrNull())
                    // Se marca al arrancar el vuelo (si el efecto se cancela mientras espera el tamano, se reintenta).
                    if (plan.isNotEmpty() && firma != encuadrada && m.encuadrarRuta(context, plan, paddingEncuadre, zoomUnPunto = zoom.toDouble())) encuadrada = firma
                }
                seguir && !siguiendo -> Unit
                seguir && modo3d -> {
                    val r = (rumbo ?: m.cameraPosition.bearing.toFloat()).toDouble()
                    val z = ZoomNavegacion.para(velocidadMs)
                    // En mapa compacto el punto va en el tercio inferior con padding de camara (sin desplazar el centro).
                    val centro = if (compacto) ultimo else MapaMat.desplazar(ultimo, r, adelanteM * Math.pow(2.0, 18.0 - z))
                    val arriba = if (compacto) altoPx * MapaCompacto.PADDING_ARRIBA else 0.0
                    // Punto GPS nuevo (1 por segundo): animacion lineal de 1 s hasta el siguiente (avance continuo). Solo giro: 500 ms.
                    val nuevoPunto = ultimo != ultimoAnimado
                    ultimoAnimado = ultimo
                    m.easeCamera(CameraUpdateFactory.newCameraPosition(CameraPosition.Builder().target(centro).zoom(z).tilt(INCLINACION_3D).bearing(r).padding(0.0, arriba, 0.0, 0.0).build()), if (nuevoPunto) MapaCompacto.ANIMACION_PUNTO_MS else 500, !nuevoPunto)
                }
                seguir -> m.animateCamera(CameraUpdateFactory.newCameraPosition(CameraPosition.Builder().target(ultimo).zoom(zoom.toDouble()).tilt(0.0).bearing(0.0).build()), 900)
                // Ruta entera (un punto: centrada con el zoom pedido), animada y dentro de la franja libre.
                else -> {
                    val firma = Triple("ruta", puntos.size, ultimo)
                    if (firma != encuadrada && m.encuadrarRuta(context, puntos, paddingEncuadre, zoomUnPunto = zoom.toDouble())) encuadrada = firma
                }
            }
        }
    }

    val trazos = buildList {
        if (lineaAlInicio.size >= 2) addAll(caminoPunteado(lineaAlInicio, Color(0xFF68DBA9)))
        if (plan.size >= 2) {
            add(TrazoMapa(plan, NARANJA, 22f, 0.22f))
            add(TrazoMapa(plan, Color(0xFFFFD2B3), 6f, 0.55f))
        }
        if (puntos.size >= 2 && rutaMagenta) {
            add(TrazoMapa(puntos, MAGENTA, 16f, 0.25f))
            add(TrazoMapa(puntos, MAGENTA, 5f))
        } else if (puntos.size >= 2) addAll(trazoSeleccionado(puntos))
    }
    val circulos = buildList {
        if (puntos.size >= 2 && !seguir) addAll(pinesRuta(puntos))
        if (inicioPlan && plan.size >= 2) add(CirculoMapa(plan.first(), 8f, Color(0xFF10B981), bordeDp = 3f))
        if (seguir && !con3d && ultimo != null) {
            // Halo a escala de la precision del GPS (entre 16 y 80 dp).
            val halo = precisionM?.let { (it / metrosPorDp(ultimo.latitude, zoomCamara.toDouble())).toFloat().coerceIn(16f, 80f) } ?: 16f
            add(CirculoMapa(ultimo, halo, NARANJA.copy(alpha = 0.15f), NARANJA.copy(alpha = 0.4f), 1f))
            // Sin proyeccion aun, el punto se dibuja en el mapa; luego lo dibuja PuntoConFlecha.
            if (pantalla == null) add(CirculoMapa(ultimo, 7f, NARANJA, bordeDp = 3f))
        }
    }
    // La proyeccion del punto tambien cambia si llega una posicion nueva con la camara quieta.
    LaunchedEffect(mapa, ultimo) {
        val m = mapa ?: return@LaunchedEffect
        pantalla = ultimo?.let { runCatching { m.projection.toScreenLocation(it) }.getOrNull()?.let { p -> Offset(p.x, p.y) } }
    }

    Box(modifier.onSizeChanged { altoPx = it.height }) {
        MapaLibre(
            Modifier.fillMaxSize().testTag("mapa-gacelas"),
            trazos = trazos,
            circulos = circulos,
            oscuro = oscuro,
            centro = ultimo ?: plan.firstOrNull() ?: Mapas.CENTRO_LOJA,
            zoom = zoom.toDouble(),
            alGesto = { if (seguir) { siguiendo = false; gestos++ } },
            alMoverCamara = { m ->
                rumboCamara = m.cameraPosition.bearing.toFloat()
                zoomCamara = m.cameraPosition.zoom.toFloat()
                pantalla = ultimoActual?.let { m.projection.toScreenLocation(it).let { p -> Offset(p.x, p.y) } }
            },
            alListo = { mapa = it },
        )
        // Esqueleto hasta que el estilo del mapa termina de cargar (tope de 10 s: sin red queda el aviso).
        var esperandoMapa by remember { mutableStateOf(true) }
        LaunchedEffect(Unit) { kotlinx.coroutines.delay(10_000); esperandoMapa = false }
        if (mapa == null && esperandoMapa) com.gacelas.ui.components.EsqueletoMapa(Modifier.matchParentSize())
        if (con3d && ultimo != null && corredorVisible) {
            // Corredor 3D anclado al punto proyectado del usuario (la camara gira con el rumbo).
            val px = pantalla
            val densidad = LocalDensity.current
            if (px != null) {
                val lado = if (compacto) MapaCompacto.ladoCorredor(with(densidad) { altoPx.toDp() }) else 190.dp
                val ladoPx = with(densidad) { lado.toPx() }
                Box(Modifier.offset { IntOffset((px.x - ladoPx / 2).toInt(), (px.y - ladoPx * MapaCompacto.PIES).toInt()) }.size(lado).testTag("corredor-3d-mapa")) {
                    // Corriendo mira hacia su curso GPS; la camara ya sigue ese rumbo, asi que el giro relativo es ~0.
                    val haciaDonde = if (Rumbo.pesoGps(velocidadMs) > 0f) rumboGps else null
                    Runner3D(MapaMat.clipPorRitmo(ritmoSegKm), camara = Position(0f, 1.1f, -3.6f), rumboRelativo = Rumbo.relativo(haciaDonde, rumboCamara))
                }
            }
        }
        if (seguir && !con3d && ultimo != null) pantalla?.let { px ->
            // "Estas aqui" en 2D: punto con una flecha pegada (sin cola) hacia donde mira el corredor.
            val densidad = LocalDensity.current
            val ladoPx = with(densidad) { PuntoFlecha.LADO.toPx() }
            PuntoConFlecha(
                rumbo?.let { it - rumboCamara },
                Modifier.offset { IntOffset((px.x - ladoPx / 2).toInt(), (px.y - ladoPx / 2).toInt()) }.size(PuntoFlecha.LADO),
            )
        }
        if (controlesPropios != null) controlesPropios(
            { siguiendo = true; gestos = 0 },
            { mapa?.let { m -> m.animateCamera(CameraUpdateFactory.newCameraPosition(CameraPosition.Builder(m.cameraPosition).bearing(0.0).build())) } },
            rumboCamara,
            siguiendo,
        ) else if (controles) ControlesMapa(mapa, rumboCamara, Modifier.align(Alignment.CenterEnd).padding(end = 12.dp))
        // Sin red y sin Loja descargada no hay teselas: se avisa en vez de dejar el mapa vacio sin explicacion.
        val descarga by MapaOffline.estado.collectAsState()
        val conRed = remember(puntos.size / 10) { ReglasDescarga.conRed(context) }
        if (!conRed && descarga !is EstadoDescarga.Lista) {
            Text(
                "Sin conexión · descarga el mapa de Loja en Ajustes",
                color = GColors.TextPrimary, fontSize = 11.sp,
                modifier = Modifier.align(Alignment.TopCenter).padding(top = avisoArriba).clip(CircleShape).background(GColors.Vidrio)
                    .padding(horizontal = 10.dp, vertical = 4.dp).testTag("aviso-sin-mapa"),
            )
        }
        if (seguir && !siguiendo && controlesPropios == null) {
            Row(
                Modifier.align(Alignment.BottomCenter).padding(bottom = 16.dp).clip(CircleShape).background(GColors.VidrioFuerte)
                    .clickable { siguiendo = true }.padding(horizontal = 16.dp, vertical = 10.dp).testTag("recentrar"),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.MyLocation, null, tint = NARANJA)
                Text("  Recentrar", color = GColors.TextPrimary, style = GType.labelLg)
            }
        }
    }
}

/** Zoom y brujula propios (estilo Runcity). */
@Composable
private fun ControlesMapa(mapa: MapLibreMap?, rumbo: Float, modifier: Modifier) {
    Column(modifier, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Column(Modifier.clip(RoundedCornerShape(16.dp)).background(GColors.Vidrio)) {
            IconButton(onClick = { mapa?.animateCamera(CameraUpdateFactory.zoomIn()) }) { Icon(Icons.Filled.Add, "Acercar", tint = GColors.TextPrimary) }
            IconButton(onClick = { mapa?.animateCamera(CameraUpdateFactory.zoomOut()) }) { Icon(Icons.Filled.Remove, "Alejar", tint = GColors.TextPrimary) }
        }
        IconButton(
            onClick = { mapa?.let { m -> m.animateCamera(CameraUpdateFactory.newCameraPosition(CameraPosition.Builder(m.cameraPosition).bearing(0.0).tilt(0.0).build())) } },
            modifier = Modifier.clip(CircleShape).background(GColors.Vidrio),
        ) { Icon(Icons.Filled.Navigation, "Orientar al norte", tint = NARANJA, modifier = Modifier.rotate(-rumbo)) }
    }
}

/** Ajustes del mapa 3D cuando es una tarjeta pequena (pantalla de carrera). */
object MapaCompacto {
    /** Tras arrastrar el mapa, la camara vuelve a seguir al corredor pasados estos ms. */
    const val SEGUIR_DE_NUEVO_MS = 8_000L
    /** Duracion de la animacion entre dos posiciones GPS (una por segundo). */
    const val ANIMACION_PUNTO_MS = 1_000
    val ALTO_MAX = 480.dp
    /** Padding superior relativo: el foco queda a (1 + 0.45) / 2 = 72 % del alto, en el tercio inferior. */
    const val PADDING_ARRIBA = 0.45
    /** Altura de los pies dentro del cuadro del corredor 3D (medido en el emulador: 0.86 lo dejaba ~22 dp por encima de su punto). */
    const val PIES = 0.745f
    /** El corredor ocupa como maximo la mitad del alto, para que entre completo sobre su punto. */
    fun ladoCorredor(alto: androidx.compose.ui.unit.Dp) = minOf(190.dp, alto * 0.5f)
    /** Fraccion vertical [arriba, abajo] que ocupa el corredor (pies en el foco). */
    fun franjaCorredor(alto: Float, lado: Float): Pair<Float, Float> {
        val foco = alto * (1 + PADDING_ARRIBA.toFloat()) / 2
        return (foco - lado * PIES) / alto to (foco + lado * (1 - PIES)) / alto
    }
}
