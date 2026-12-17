package com.gacelas.rutas

import com.gacelas.shared.decimalEs
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.testTag
import kotlin.math.roundToInt
import androidx.compose.ui.draw.rotate
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Draw
import androidx.compose.foundation.background
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.runtime.remember
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.platform.LocalContext
import com.gacelas.core.location.LocationService
import com.gacelas.correr.MantenerPantallaEncendida
import com.gacelas.correr.RelojCarrera
import com.gacelas.correr.descartarCarrera
import com.gacelas.correr.empezarCarrera
import com.gacelas.correr.terminarCarrera
import com.gacelas.rutas.domain.modelo.PestanaRutas
import com.gacelas.rutas.domain.reglas.filtrarRutas
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearMs
import com.gacelas.tracking.formatearRitmo
import com.gacelas.ui.ajustesState
import com.gacelas.ui.aviso
import com.gacelas.ui.contenedor
import kotlinx.coroutines.launch
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.TrendingUp
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material.icons.filled.RadioButtonUnchecked
import androidx.compose.material.icons.filled.Route
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Straighten
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.text.withStyle
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.NorthWest
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.gacelas.rutas.domain.modelo.Dificultad
import com.gacelas.data.mock.MockData
import com.gacelas.ui.components.BotonPrimario
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.IconoCirculo
import com.gacelas.ui.components.MapaGacelas
import com.gacelas.ui.components.MapaMat
import com.gacelas.ui.components.MapaPlaceholder
import com.gacelas.ui.components.Mapas
import com.gacelas.ui.components.aLatLng
import org.maplibre.android.geometry.LatLng
import com.gacelas.ui.components.Metrica
import com.gacelas.ui.components.Pantalla
import com.gacelas.ui.components.Pastilla
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.gacelas.ui.three.ClipCorredor
import com.gacelas.ui.three.Runner3D
import io.github.sceneview.math.Position

@Composable
fun ListaRutasScreen(onBuscar: () -> Unit, onRuta: (String) -> Unit, onDibujar: () -> Unit = {}, onAtras: () -> Unit = {}, onCorrerRuta: () -> Unit = {}) {
    val c = contenedor()
    val context = LocalContext.current
    val repo = c.explorar
    val vm = androidx.lifecycle.viewmodel.compose.viewModel { c.listaRutasViewModel(MockData.ID_USUARIO, MockData.rutas) }
    val guardadas by vm.guardadas.collectAsState()
    val ajustes by ajustesState()
    val m = ajustes.unidadesMetricas
    val q by vm.consulta.collectAsState()
    val listaVm by vm.lista.collectAsState()
    // Rutas del catalogo local sin geometria: se completa con el trazo real empaquetado (TrazosRutas).
    // Del servidor pueden llegar sin path: primero el trazo del catalogo oficial y si no el de ejemplo.
    val lista = remember(listaVm) {
        listaVm.map { r ->
            if (r.puntos.isNotEmpty()) r
            else r.copy(puntos = com.gacelas.rutas.domain.modelo.RutasLoja.todas.firstOrNull { it.id == r.id }?.puntos
                ?: com.gacelas.rutas.infrastructure.TrazosRutas.puntos[r.id.removePrefix("ruta-")].orEmpty())
        }
    }
    val perfilSesion by com.gacelas.ui.sesionState()
    val remotas by (repo?.rutas ?: remember { kotlinx.coroutines.flow.MutableStateFlow(emptyList()) }).collectAsState()
    var leidas by remember { mutableStateOf(false) }
    LaunchedEffect(repo) { if (repo != null && remotas == null) runCatching { repo.refrescar() }; leidas = true }
    // Seguridad real por ruta (seguridad_rutas, migracion 040); sin servidor no se muestra.
    val seguridadReal by androidx.compose.runtime.produceState(emptyMap<String, com.gacelas.seguridad.domain.SeguridadRuta>(), c.incidentes) {
        value = c.incidentes?.seguridadRutas().orEmpty()
    }
    val seguridad = remember(seguridadReal) { seguridadReal.mapValues { it.value.texto } }
    val rutasSeguras = remember(seguridadReal) { seguridadReal.filterValues { it.nivel == com.gacelas.seguridad.domain.NivelSeguridad.Bajo }.keys }
    // Portada de Explorar: la misma ruta sugerida de Inicio (ruta_sugerida_hoy) y tu ritmo medio reciente.
    val carreras by com.gacelas.ui.carrerasState()
    val delDia by androidx.compose.runtime.produceState<com.gacelas.rutas.infrastructure.RutaDelDia?>(null, carreras.size) {
        value = runCatching {
            c.rutaSugerida.hoy(
                MockData.rutas,
                carreras.map { x -> com.gacelas.rutas.domain.reglas.CarreraSugerida(x.inicioMs, x.distanciaKm, x.puntos.firstOrNull()?.let { it.lat to it.lng }) },
                System.currentTimeMillis(),
            )
        }.getOrNull()
    }
    val paraHoy = (delDia as? com.gacelas.rutas.infrastructure.RutaDelDia.Ok)?.ruta?.let { s -> lista.firstOrNull { it.id == s.id } ?: s }
    val ritmo = remember(carreras) {
        val recientes = carreras.filter { it.distanciaKm > 0.5 && it.segundos > 0 }.sortedByDescending { it.inicioMs }.take(10)
        if (recientes.isEmpty()) null else (recientes.sumOf { it.segundos.toDouble() } / recientes.sumOf { it.distanciaKm }).toInt().takeIf { it in 150..900 }
    }
    // Rutas abre en Lista; el Mapa es la vista secundaria y "atras" desde el Mapa vuelve a la Lista.
    var comoLista by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(true) }
    val cargando = repo != null && remotas == null && !leidas && q.pestana == com.gacelas.rutas.domain.modelo.PestanaRutas.Explorar
    val pedirUbicacion = com.gacelas.ui.rememberPedirUbicacion { u -> vm.ordenarCerca(u.first, u.second) }
    val onCerca = {
        when {
            q.cerca != null -> vm.quitarCercania()
            repo == null -> context.aviso("Sin conexión con el servidor no podemos ordenar por cercanía")
            else -> pedirUbicacion()
        }
    }
    val alternarGuardada = { id: String, guardada: Boolean ->
        vm.alternarGuardada(id)
        context.aviso(if (guardada) "Ruta quitada de guardadas" else "Ruta guardada")
    }
    // Detalle de ruta en una hoja modal (paridad con la web, #276): tocar una ruta abre la hoja y desde
    // ahi se corre o se abre el detalle completo.
    var hojaRuta by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf<String?>(null) }
    val verHoja: (String) -> Unit = { hojaRuta = it }
    lista.firstOrNull { it.id == hojaRuta }?.let { r ->
        // Fotos completas y quien la corrio (sin servidor, solo las fotos que trae la lista).
        val fotos by androidx.compose.runtime.produceState(r.fotos, r.id, repo) { value = repo?.let { runCatching { it.fotos(r.id) }.getOrNull() }?.takeIf { it.isNotEmpty() } ?: r.fotos }
        val corredores by androidx.compose.runtime.produceState<Pair<List<Pair<String, Int>>, Int>?>(null, r.id, repo) { value = repo?.let { runCatching { it.corredores(r.id) }.getOrNull() } }
        HojaRuta(
            r, m, guardada = r.id in guardadas, seguridad = seguridad[r.id], fotos = fotos, corredores = corredores,
            onCerrar = { hojaRuta = null },
            onDetalle = { hojaRuta = null; onRuta(r.id) },
            onCorrer = { hojaRuta = null; com.gacelas.rutas.infrastructure.RutaActiva.id = r.id; onCorrerRuta() },
            onGuardar = { alternarGuardada(r.id, r.id in guardadas) },
        )
    }
    if (comoLista) {
        ListaRutasContenido(
            cargando = cargando,
            lista = lista, pestana = q.pestana, onPestana = vm::pestana, guardadas = guardadas,
            consulta = q.texto, onConsulta = vm::buscar, filtros = q.filtros, onFiltros = vm::filtrar,
            cerca = q.cerca, onCerca = onCerca,
            m = m, puedeDibujar = repo != null && perfilSesion != null,
            onBuscar = onBuscar, onRuta = verHoja, onDibujar = onDibujar,
            onAlternarGuardada = alternarGuardada,
            mapaRutas = { MapaRutasAgrupadas(lista, onRuta, it) },
            onVerMapa = { comoLista = false },
            imagen = { url, mod -> com.gacelas.ui.components.FotoRemotaC2(url, mod, "Foto de la ruta") },
            onCorrer = { id -> com.gacelas.rutas.infrastructure.RutaActiva.id = id; onCorrerRuta() },
            ritmoSegKm = ritmo, paraHoy = paraHoy, rutasSeguras = rutasSeguras,
        )
        return
    }
    val espacio = com.gacelas.ui.components.LocalEspacioDock.current
    androidx.activity.compose.BackHandler { comoLista = true }
    // Lo que tapan la cabecera y el carrusel (px): la ruta elegida se encuadra entera en la franja libre.
    var zonaLibre by remember { mutableStateOf<Pair<Float, Float>?>(null) }
    RutasTablero(
        lista = lista, guardadas = guardadas, consulta = q.texto, onConsulta = vm::buscar, filtros = q.filtros, onFiltros = vm::filtrar,
        cerca = q.cerca, onCerca = onCerca, m = m, puedeDibujar = repo != null && perfilSesion != null,
        onAtras = { comoLista = true }, onRuta = verHoja,
        onCorrerRuta = { id -> com.gacelas.rutas.infrastructure.RutaActiva.id = id; onCorrerRuta() },
        onDibujar = onDibujar, onAlternarGuardada = alternarGuardada, onVerLista = { comoLista = true },
        seguridad = seguridad, espacioInferior = espacio, cargando = cargando,
        mapa = { elegida, otras, alElegir -> MapaRutasTablero(elegida, otras, alElegir, zonaLibre) },
        alMedirZonaLibre = { arriba, abajo -> zonaLibre = arriba to abajo },
        imagen = { url, mod -> com.gacelas.ui.components.FotoRemotaC2(url, mod, "Foto de la ruta") },
    )
}

/**
 * Mapa del tablero de Rutas: cada ruta con el color de su dificultad (facil verde, media ambar,
 * dificil rojo), la elegida con brillo y pines como en el buscador de Inicio y la camara volando a
 * ella. Controles: Centrar (pide la ubicacion con el dialogo nativo) y Norte.
 */
@Composable
private fun androidx.compose.foundation.layout.BoxScope.MapaRutasTablero(elegida: com.gacelas.rutas.domain.modelo.Ruta?, otras: List<com.gacelas.rutas.domain.modelo.Ruta>, alElegir: (String) -> Unit, zonaLibre: Pair<Float, Float>?) {
    val context = LocalContext.current
    val dens = androidx.compose.ui.platform.LocalDensity.current.density
    var mapa by remember { mutableStateOf<org.maplibre.android.maps.MapLibreMap?>(null) }
    var rumbo by remember { mutableStateOf(0f) }
    val principal = remember(elegida) { elegida?.let(::trazoRuta).orEmpty() }
    val resto = remember(otras) { otras.map { it to trazoRuta(it) }.filter { it.second.size >= 2 } }
    val salidas = remember(otras, elegida) {
        (listOfNotNull(elegida) + otras).mapNotNull { r -> trazoRuta(r).firstOrNull()?.let { com.gacelas.ui.components.CirculoMapa(it, 7f, com.gacelas.rutas.colorDificultad(r.dificultad), GColors.TextPrimary, 1.5f, id = r.id) } }
    }
    // Tu posicion (punto azul con halo) para saber donde estas respecto a las rutas.
    var yo by remember { mutableStateOf(ultimaUbicacion(context)?.let { LatLng(it.first, it.second) }) }
    val tuPunto = yo?.let { listOf(com.gacelas.ui.components.CirculoMapa(it, 18f, GColors.Info.copy(alpha = 0.25f), Color.Transparent, 0f), com.gacelas.ui.components.CirculoMapa(it, 8f, GColors.Info, GColors.OnPrimary, 3f)) }.orEmpty()
    val centrar = com.gacelas.ui.rememberPedirUbicacion { u ->
        yo = LatLng(u.first, u.second)
        mapa?.animateCamera(org.maplibre.android.camera.CameraUpdateFactory.newLatLngZoom(LatLng(u.first, u.second), 15.0), 900)
    }
    if (com.gacelas.ui.components.Mapas.configurado()) {
        com.gacelas.ui.components.MapaLibre(
            Modifier.fillMaxSize(),
            trazos = resto.map { (r, t) -> com.gacelas.ui.components.TrazoMapa(t, com.gacelas.rutas.colorDificultad(r.dificultad), 4f, 0.8f) } +
                (if (principal.size >= 2) com.gacelas.ui.components.trazoSeleccionado(principal, com.gacelas.rutas.colorDificultad(elegida!!.dificultad)) else emptyList()),
            circulos = salidas + (if (principal.size >= 2) com.gacelas.ui.components.pinesRuta(principal) else emptyList()) + tuPunto, zoom = 13.6,
            centro = principal.takeIf { it.isNotEmpty() }?.let { p -> LatLng(p.sumOf { it.latitude } / p.size, p.sumOf { it.longitude } / p.size) } ?: com.gacelas.ui.components.Mapas.CENTRO_LOJA,
            alTocarCirculo = alElegir,
            alMoverCamara = { rumbo = it.cameraPosition.bearing.toFloat() },
            alListo = { mapa = it },
        )
        // Encuadre animado de la ruta ENTERA en la franja libre entre la cabecera y el carrusel (medidas reales;
        // sin medir aun, los valores de siempre). Incluye tu posicion si estas cerca (unos 15 km); si estas lejos de
        // Loja, solo la ruta para no alejar el mapa.
        val cerca = yo?.takeIf { y -> principal.any { kotlin.math.abs(it.latitude - y.latitude) < 0.15 && kotlin.math.abs(it.longitude - y.longitude) < 0.15 } }
        com.gacelas.ui.components.EncuadrarRutaEfecto(
            mapa, principal + listOfNotNull(cerca),
            com.gacelas.mapa.EncuadreMapa.paddingDp(
                dens, arriba = zonaLibre?.let { it.first / dens + 16f } ?: 190f, abajo = zonaLibre?.let { it.second / dens + 16f } ?: 330f,
                izquierda = 40f, derecha = 90f,
            ),
            // Solo la ruta elegida decide cuando volar. Antes la clave incluia la franja libre medida, que
            // cambia mientras el carrusel se desplaza a la tarjeta nueva: cada cambio reiniciaba el vuelo
            // de la camara y se veia trabado. El padding se lee al encuadrar; se espera a tener la medida.
            clave = elegida?.id,
            activo = principal.isNotEmpty() && zonaLibre != null,
        )
    } else com.gacelas.ui.components.MapaEsquemaC2(
        elegida?.puntos.orEmpty(), Modifier.fillMaxSize(),
        otros = otras.take(8).map { it.puntos }.filter { it.size >= 2 },
        marcadores = (listOfNotNull(elegida) + otras.take(4)).mapNotNull { it.puntos.firstOrNull() },
        margenArriba = 130.dp, margenAbajo = 330.dp,
    )
    androidx.compose.foundation.layout.Column(
        // Debajo de la cabecera de RutasTablero: selector Lista | Mapa, buscador y chips.
        Modifier.align(Alignment.TopEnd).statusBarsPadding().padding(end = 12.dp, top = 180.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        com.gacelas.correr.GrupoControlesC4("Mapa") {
            com.gacelas.correr.ControlEtiquetadoC4("Centrar", "Centrar el mapa en tu posición", centrar, "boton-recentrar") {
                Icon(Icons.Filled.MyLocation, null, tint = GColors.TextPrimary, modifier = Modifier.size(20.dp))
            }
            com.gacelas.correr.ControlEtiquetadoC4("Norte", "Orientar el mapa al norte", {
                mapa?.let { mp -> mp.animateCamera(org.maplibre.android.camera.CameraUpdateFactory.newCameraPosition(org.maplibre.android.camera.CameraPosition.Builder(mp.cameraPosition).bearing(0.0).build())) }
                rumbo = 0f
            }, "boton-brujula") { Icon(Icons.Filled.Navigation, null, tint = GColors.TextPrimary, modifier = Modifier.size(20.dp).graphicsLayer { rotationZ = -rumbo }) }
        }
    }
}

/** Trazo de una ruta: el suyo, el del catalogo oficial o el de ejemplo empaquetado (las del servidor pueden llegar sin path). */
private fun trazoRuta(r: com.gacelas.rutas.domain.modelo.Ruta): List<LatLng> =
    r.puntos.ifEmpty { com.gacelas.rutas.domain.modelo.RutasLoja.todas.firstOrNull { it.id == r.id }?.puntos.orEmpty() }
        .map { LatLng(it.first, it.second) }
        .ifEmpty { com.gacelas.ui.components.Mapas.trazo(r.id) }

@Composable
fun BuscadorRutasScreen(onAtras: () -> Unit, onNavegar: () -> Unit) {
    val context = LocalContext.current
    var consulta by rememberSaveable { mutableStateOf("") }
    val c = contenedor()
    val remotas by (c.explorar?.rutas ?: remember { kotlinx.coroutines.flow.MutableStateFlow(null) }).collectAsState()
    val locales by c.rutasOffline.rutas.collectAsState(initial = emptyList())
    val guardadas by c.rutas.guardadas.collectAsState(initial = emptySet())
    LaunchedEffect(Unit) { c.explorar?.refrescar() }
    val elegida = remember { com.gacelas.rutas.infrastructure.RutaActiva.id }
    val todas = remember(remotas, locales, guardadas) { rutasNavegables(remotas, locales, guardadas, elegida) }
    var seleccion by rememberSaveable { mutableStateOf(elegida ?: com.gacelas.rutas.infrastructure.RutaActiva.navegarId ?: "primary") }
    val sugeridas = todas.filter { consulta.isBlank() || it.nombre.contains(consulta.trim(), ignoreCase = true) }.take(8)
    val trazoSeleccion = todas.firstOrNull { it.id == seleccion }?.trazo.orEmpty().map { org.maplibre.android.geometry.LatLng(it.first, it.second) }
    val scope = rememberCoroutineScope()
    val actual = todas.firstOrNull { it.id == seleccion }
    // Sugerencias al escribir: busquedas recientes, nombres de rutas y etiquetas.
    var recientes by remember { mutableStateOf(busquedasRecientes(context)) }
    var escribiendo by remember { mutableStateOf(false) }
    val candidatos = remember(todas) { todas.map { it.nombre } + com.gacelas.rutas.domain.modelo.ETIQUETAS_RUTA.values }
    val sugerencias = remember(consulta, candidatos, recientes) { com.gacelas.rutas.domain.reglas.SugerenciasBusqueda.sugerir(consulta, candidatos, recientes) }
    val foco = androidx.compose.ui.platform.LocalFocusManager.current
    val elegir = { texto: String ->
        consulta = texto
        todas.firstOrNull { it.nombre == texto }?.let { seleccion = it.id }
        recientes = guardarBusqueda(context, texto)
        escribiendo = false
        foco.clearFocus()
    }
    Box(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo)) {
        MapaGacelas(trazoSeleccion, Modifier.fillMaxSize(), zoom = 14f) { MapaPlaceholder(rutaPrincipal = seleccion == "primary") }
        Column(Modifier.statusBarsPadding().padding(12.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.PanelAlto).padding(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                IconButton(onClick = onAtras) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Atrás", tint = GColors.TextPrimary) }
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.MyLocation, null, tint = GColors.Primary500, modifier = Modifier.size(16.dp))
                        Text("  Mi ubicación GPS", style = GType.bodyMd, color = GColors.TextPrimary)
                    }
                    Box(Modifier.onFocusChanged { if (it.hasFocus) escribiendo = true }) { CampoTexto("Destino", consulta, { consulta = it; escribiendo = true }, "¿A dónde quieres correr?", trailing = {
                        if (consulta.isNotEmpty()) IconButton(onClick = { consulta = "" }) { Icon(Icons.Filled.Close, "Borrar destino", tint = GColors.TextSecondary) }
                        else Icon(Icons.Filled.Search, null, tint = GColors.TextSecondary)
                    }) }
                }
            }
            if (escribiendo && sugerencias.isNotEmpty()) ListaSugerencias(sugerencias, elegir) { consulta = it }
            else androidx.compose.foundation.lazy.LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(todas.take(4).size) { i ->
                    val r = todas[i]
                    com.gacelas.ui.components.Pastilla(r.nombre, consulta == r.nombre, { consulta = r.nombre; seleccion = r.id })
                }
            }
        }
        Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .background(GColors.PanelAlto).navigationBarsPadding().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Box(Modifier.align(Alignment.CenterHorizontally).width(40.dp).height(4.dp).clip(CircleShape).background(GColors.BorderSubtle))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Ruta seleccionada", style = GType.labelMd, color = GColors.TextSecondary)
                    Text(actual?.nombre ?: "Elige una ruta", style = GType.headlineSm, color = GColors.TextPrimary)
                }
                actual?.let { Text("${it.minutos} min estimado", style = GType.labelLg, color = GColors.Primary500) }
            }
            if (sugeridas.isEmpty()) Text("Sin rutas para \"$consulta\". Prueba con Jipiro o Universitaria.", style = GType.bodyMd, color = GColors.TextSecondary)
            androidx.compose.foundation.lazy.LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                items(sugeridas.size, key = { sugeridas[it].id }) { i ->
                    val r = sugeridas[i]
                    TarjetaOpcionRuta(r, etiquetaOpcion(r, sugeridas), seleccion == r.id) { seleccion = r.id; recientes = guardarBusqueda(context, r.nombre) }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.weight(1f)) {
                    BotonPrimario("Confirmar y comenzar navegación", {
                        com.gacelas.rutas.infrastructure.RutaActiva.navegarId = actual?.id
                        // Solo las rutas reales de la comunidad registran la corrida al guardar.
                        com.gacelas.rutas.infrastructure.RutaActiva.id = actual?.id?.takeIf { actual.real }
                        onNavegar()
                    }, icono = Icons.Filled.Navigation, enabled = sugeridas.any { it.id == seleccion })
                }
                val guardada = actual?.id in guardadas
                IconButton(
                    onClick = {
                        actual?.let { r ->
                            scope.launch { c.rutas.alternarGuardada(r.id) }
                            context.aviso(if (guardada) "Ruta quitada de guardadas" else "Ruta guardada")
                        }
                    },
                    modifier = Modifier.clip(CircleShape).background(GColors.BgSecondary).testTag("guardar-ruta"),
                ) { Icon(if (guardada) Icons.Filled.Bookmark else Icons.Filled.BookmarkBorder, if (guardada) "Quitar de guardadas" else "Guardar ruta", tint = GColors.Primary500) }
            }
        }
    }
}

/** Opcion del buscador: todas iguales de ancho y alto; la elegida se ilumina y crece un poco. */
@Composable
private fun TarjetaOpcionRuta(r: RutaNavegable, etiqueta: String?, activa: Boolean, onElegir: () -> Unit) {
    val forma = RoundedCornerShape(16.dp)
    val fondo by androidx.compose.animation.animateColorAsState(if (activa) GColors.Primary.copy(alpha = 0.16f) else GColors.PanelOpcion, com.gacelas.ui.movimiento.Mov.medio(), label = "fondo-opcion")
    val borde by androidx.compose.animation.animateColorAsState(if (activa) GColors.Primary500 else GColors.BordeOpcion, com.gacelas.ui.movimiento.Mov.medio(), label = "borde-opcion")
    val escala by androidx.compose.animation.core.animateFloatAsState(if (activa) 1.03f else 1f, com.gacelas.ui.movimiento.Mov.medio(), label = "escala-opcion")
    Column(
        Modifier.width(200.dp).height(112.dp).graphicsLayer { scaleX = escala; scaleY = escala }.clip(forma).background(fondo)
            .border(2.dp, borde, forma).clickable(onClickLabel = "Elegir ruta", onClick = onElegir).padding(12.dp).testTag("opcion-ruta-${r.id}"),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        // La fila de etiqueta siempre ocupa su alto para que todas las tarjetas se lean igual.
        Text((etiqueta ?: "Ruta").uppercase(), style = GType.labelMd, color = if (activa) GColors.Primary500 else if (etiqueta != null) GColors.Secondary500 else GColors.C2Muted, maxLines = 1)
        Text(r.nombre, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 2, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("${decimalEs(r.distanciaKm)} km", style = GType.bodySm, color = GColors.TextSecondary)
            Text("${r.minutos} min", style = GType.bodySm, color = GColors.TextSecondary)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.AutoMirrored.Filled.TrendingUp, null, tint = GColors.TextSecondary, modifier = Modifier.size(14.dp))
                Text(" ${r.elevacionM} m", style = GType.bodySm, color = GColors.TextSecondary)
            }
        }
    }
}

/** Lista de sugerencias bajo el campo: reloj para recientes, lupa para el resto, coincidencia en negrita y flecha para completar. */
@Composable
private fun ListaSugerencias(lista: List<com.gacelas.rutas.domain.reglas.Sugerencia>, onElegir: (String) -> Unit, onCompletar: (String) -> Unit) {
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.PanelAlto).padding(vertical = 6.dp).testTag("sugerencias-busqueda"),
    ) {
        lista.forEach { sg ->
            Row(
                Modifier.fillMaxWidth().clickable { onElegir(sg.texto) }.padding(start = 16.dp, end = 4.dp, top = 4.dp, bottom = 4.dp).testTag("sugerencia"),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Icon(if (sg.reciente) Icons.Filled.History else Icons.Filled.Search, null, tint = GColors.C2Muted, modifier = Modifier.size(20.dp))
                Text(
                    androidx.compose.ui.text.buildAnnotatedString {
                        val fin = (sg.desde + sg.largo).coerceAtMost(sg.texto.length)
                        append(sg.texto.substring(0, sg.desde))
                        withStyle(androidx.compose.ui.text.SpanStyle(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold, color = GColors.TextPrimary)) { append(sg.texto.substring(sg.desde, fin)) }
                        append(sg.texto.substring(fin))
                    },
                    style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.weight(1f), maxLines = 1,
                )
                IconButton(onClick = { onCompletar(sg.texto) }) {
                    Icon(Icons.Filled.NorthWest, "Completar con ${sg.texto}", tint = GColors.C2Muted, modifier = Modifier.size(18.dp))
                }
            }
        }
    }
}

private const val PREFS_BUSQUEDA = "busquedas_rutas"

/** Ultimas 8 busquedas (solo en este telefono). */
private fun busquedasRecientes(context: android.content.Context): List<String> =
    context.getSharedPreferences(PREFS_BUSQUEDA, android.content.Context.MODE_PRIVATE).getString("lista", null)?.split('\n')?.filter { it.isNotBlank() }.orEmpty()

private fun guardarBusqueda(context: android.content.Context, texto: String): List<String> {
    val lista = (listOf(texto.trim()) + busquedasRecientes(context).filterNot { it.equals(texto.trim(), ignoreCase = true) }).filter { it.isNotBlank() }.take(8)
    context.getSharedPreferences(PREFS_BUSQUEDA, android.content.Context.MODE_PRIVATE).edit().putString("lista", lista.joinToString("\n")).apply()
    return lista
}

/** Etiqueta de la alternativa: la mas corta es Optima, la de menos desnivel Plano y la de mas, Trail (igual que la web). */
internal fun etiquetaOpcion(o: RutaNavegable, todas: List<RutaNavegable>): String? {
    if (todas.size < 2) return null
    if (todas.minBy { it.distanciaKm } === o) return "Óptima"
    if (todas.minBy { it.elevacionM } === o) return "Plano"
    if (todas.maxBy { it.elevacionM } === o) return "Trail"
    return null
}

/** Ultimo pedido del camino a pie y si hay uno en curso (no es estado de la pantalla: no recompone). */
private class PedidosCamino {
    var ultimo: com.gacelas.rutas.domain.reglas.PedidoCamino? = null
    var enCurso = false
}

@Composable
fun NavegacionRutaScreen(onCronometro: () -> Unit, onCerrar: (conCarrera: Boolean) -> Unit) {
    val context = LocalContext.current
    val tracker = contenedor().tracker
    val estado by tracker.estado.collectAsState()
    val ajustes by ajustesState()
    val m = ajustes.unidadesMetricas
    var vista3d by rememberSaveable { mutableStateOf(true) }
    // Con ruta, la carrera no se graba hasta llegar a su inicio (o hasta que el corredor decida
    // empezar donde esta). Si ya habia una carrera en curso, se sigue grabando.
    var irAlInicio by rememberSaveable { mutableStateOf(!tracker.estado.value.activa) }
    LaunchedEffect(irAlInicio) {
        if (!irAlInicio && !tracker.estado.value.activa && LocationService.tienePermiso(context)) empezarCarrera(context, tracker)
    }
    MantenerPantallaEncendida()
    RelojCarrera(tracker, estado)
    // La ruta elegida se lee de la copia local, asi la navegacion funciona sin red.
    val c = contenedor()
    val remotas by (c.explorar?.rutas ?: remember { kotlinx.coroutines.flow.MutableStateFlow(null) }).collectAsState()
    val locales by c.rutasOffline.rutas.collectAsState(initial = emptyList())
    val guardadas by c.rutas.guardadas.collectAsState(initial = emptySet())
    val idRuta = rememberSaveable { com.gacelas.rutas.infrastructure.RutaActiva.navegarId ?: "primary" }
    val ruta = remember(remotas, locales, guardadas) { rutasNavegables(remotas, locales, guardadas).firstOrNull { it.id == idRuta } }
    val trazo = ruta?.trazo.orEmpty()
    val plan = remember(trazo) { trazo.map { org.maplibre.android.geometry.LatLng(it.first, it.second) } }
    // Camino al inicio: solo se observa la posicion, sin grabar.
    val antes by com.gacelas.core.location.rememberUbicacionEnVivo(irAlInicio)
    // Camino a pie por calles hasta el inicio. Sin red o si el servicio falla, linea recta.
    val servicioCamino = remember { com.gacelas.rutas.infrastructure.CaminoAPie() }
    val pedidos = remember { PedidosCamino() }
    val alcanceCamino = rememberCoroutineScope()
    var calles by remember { mutableStateOf<com.gacelas.rutas.domain.reglas.CaminoCalles?>(null) }
    val posCruda = antes?.takeIf { irAlInicio }?.cruda?.let { it.lat to it.lng }
    val inicioRuta = trazo.firstOrNull()
    LaunchedEffect(posCruda, inicioRuta) {
        val p = posCruda ?: return@LaunchedEffect
        val inicio = inicioRuta ?: return@LaunchedEffect
        // En las pruebas JVM no hay mapa ni red: se queda la linea recta.
        if (pedidos.enCurso || !Mapas.configurado()) return@LaunchedEffect
        val ahora = com.gacelas.shared.relojMonotonoMs()
        if (!com.gacelas.rutas.domain.reglas.Guia.debePedirCamino(calles, inicio, p, pedidos.ultimo, ahora)) return@LaunchedEffect
        pedidos.enCurso = true
        pedidos.ultimo = com.gacelas.rutas.domain.reglas.PedidoCamino(ahora, false)
        // Fuera del efecto: una nueva lectura del GPS no debe cancelar el pedido en curso.
        alcanceCamino.launch {
            try {
                val c = servicioCamino.buscar(p, inicio)
                pedidos.ultimo = com.gacelas.rutas.domain.reglas.PedidoCamino(ahora, c == null)
                if (c != null) calles = c
            } finally {
                pedidos.enCurso = false
            }
        }
    }
    // Para decidir la llegada vale la lectura cruda (el filtro va unos metros por detras).
    val alInicio = posCruda?.let { com.gacelas.rutas.domain.reglas.Guia.caminoAlInicio(trazo, it, calles) }
    val llego = alInicio?.llegaste == true && (antes?.cruda?.precisionM ?: 99f) <= com.gacelas.actividad.domain.reglas.ReglasGps.PRECISION_MAX_M
    // Al llegar al inicio la carrera empieza sola.
    LaunchedEffect(llego) { if (llego) irAlInicio = false }
    // Posicion del corredor: la filtrada en vivo y, si aun no hay, el ultimo punto grabado.
    val ultimo = estado.posicion?.let { it.lat to it.lng } ?: estado.puntos.lastOrNull()?.let { it.lat to it.lng }
    val guia = remember(trazo, ultimo, irAlInicio) { if (irAlInicio) null else com.gacelas.rutas.domain.reglas.Guia.calcular(trazo, ultimo) }
    val fueraDeRuta = guia != null && ultimo != null && guia.desvioM > com.gacelas.rutas.domain.reglas.Guia.DESVIO_M
    val vivo = if (irAlInicio) antes?.vivo else estado.posicion
    Box(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo)) {
        val clip = MapaMat.clipPorRitmo(estado.ritmoActualSegKm)
        if (Mapas.configurado()) {
            // Estilo navegacion: mapa inclinado con el rumbo arriba, ruta brillante por delante y el corredor 3D en el mapa.
            val aqui = vivo?.let { org.maplibre.android.geometry.LatLng(it.lat, it.lng) }
            MapaGacelas(
                estado.puntos.aLatLng(), Modifier.fillMaxSize(), seguir = true, zoom = 17f, modo3d = vista3d && !irAlInicio,
                ritmoSegKm = estado.ritmoActualSegKm, plan = plan, adelanteM = 120.0,
                posicion = aqui, precisionM = vivo?.precisionM, rumboGpsVivo = vivo?.rumboGps, velocidadVivoMs = vivo?.velocidadMs,
                inicioPlan = true,
                lineaAlInicio = if (irAlInicio && aqui != null && alInicio != null) {
                    listOf(aqui) + alInicio.linea.drop(1).map { org.maplibre.android.geometry.LatLng(it.first, it.second) }
                } else emptyList(),
            ) { }
        } else {
            MapaPlaceholder(rutaPrincipal = true)
            Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color.Transparent, GColors.BgPrimary.copy(alpha = 0.6f)))))
            Box(Modifier.fillMaxWidth().height(420.dp).align(Alignment.Center)) {
                Runner3D(if (clip == ClipCorredor.Idle) ClipCorredor.Jog else clip, camara = Position(0f, 1.6f, 3.8f))
            }
        }
        Column(Modifier.statusBarsPadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            // Volver: igual que cerrar la navegacion; si hubo carrera se guarda y va al resumen (no se pierden datos).
            com.gacelas.ui.components.BotonVolverMapa({
                if (estado.segundos > 0) terminarCarrera(context, tracker) else descartarCarrera(context, tracker)
                onCerrar(estado.segundos > 0)
            })
            if (irAlInicio) Tarjeta(fondo = GColors.C2Card, borde = null) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    // La flecha apunta hacia el inicio (rumbo desde el norte).
                    Box(Modifier.rotate((alInicio?.rumbo ?: 0.0).toFloat())) {
                        IconoCirculo(Icons.Filled.Navigation, GColors.C2Menta.copy(alpha = 0.2f), GColors.C2Menta, 44.dp)
                    }
                    Spacer(Modifier.width(12.dp))
                    Column {
                        Text(
                            alInicio?.let { metrosTexto(it.distanciaM) } ?: "Ir al inicio",
                            style = GType.headlineSm, color = GColors.C2Menta, modifier = Modifier.testTag("distancia-inicio"),
                        )
                        Text(
                            when {
                                alInicio != null -> (if (alInicio.porCalles) "Sigue el camino" else "Camina") +
                                    " ${com.gacelas.rutas.domain.reglas.Guia.haciaDonde(alInicio.rumbo)} hasta el inicio · ${alInicio.minutosCaminando} min a pie"
                                !LocationService.tienePermiso(context) -> "Activa la ubicación para guiarte al inicio"
                                else -> "Buscando tu ubicación…"
                            },
                            style = GType.bodyMd, color = GColors.TextPrimary,
                        )
                    }
                }
            } else Tarjeta(fondo = GColors.Secondary700, borde = null) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconoCirculo(Icons.Filled.Navigation, GColors.TextPrimary.copy(alpha = 0.2f), GColors.TextPrimary, 44.dp)
                    Spacer(Modifier.width(12.dp))
                    Column {
                        Text(ruta?.nombre ?: "Ruta no disponible sin conexión", style = GType.labelMd, color = GColors.TextPrimary.copy(alpha = 0.8f), maxLines = 1)
                        Text(
                            when {
                                guia == null -> "--"
                                guia.llegada -> "Destino"
                                fueraDeRuta -> "Fuera de ruta"
                                else -> metrosTexto(guia.hastaGiroM)
                            },
                            style = GType.headlineSm, color = GColors.TextPrimary,
                        )
                    }
                }
                Text(
                    when {
                        guia == null -> "Elige una ruta guardada para navegar"
                        fueraDeRuta -> "Vuelve a la ruta, estás a ${guia.desvioM.toInt()} m"
                        guia.llegada -> guia.texto
                        else -> "${guia.texto}  ·  faltan ${Unidades.texto(guia.restanteM / 1000.0, m, 1)} ${Unidades.etiquetaDistancia(m)}"
                    },
                    style = GType.bodyMd, color = GColors.TextPrimary,
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (Mapas.configurado() && !irAlInicio) {
                    Pastilla("3D", vista3d, { vista3d = true })
                    Pastilla("2D", !vista3d, { vista3d = false })
                }
            }
        }
        if (irAlInicio) Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .background(GColors.BgSecondary.copy(alpha = 0.95f)).navigationBarsPadding().padding(16.dp).testTag("hoja-ir-al-inicio"),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Ir al inicio de la ruta", style = GType.headlineSm, color = GColors.TextPrimary)
            Text(
                (if (alInicio?.porCalles == true) "Sigue el camino punteado por las calles hasta el punto verde." else "Sigue la línea punteada hasta el punto verde.") +
                    " La carrera empieza sola cuando llegas al inicio.",
                style = GType.bodyMd, color = GColors.TextSecondary,
            )
            if (alInicio?.porCalles == true) {
                Text(com.gacelas.rutas.infrastructure.CaminoAPie.ATRIBUCION, style = GType.bodySm, color = GColors.TextSecondary.copy(alpha = 0.8f), modifier = Modifier.testTag("atribucion-camino"))
            }
            com.gacelas.ui.components.BotonPrimario("Empezar desde aquí", { irAlInicio = false }, Modifier.fillMaxWidth().testTag("empezar-desde-aqui"))
        } else Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .background(GColors.BgSecondary.copy(alpha = 0.95f)).navigationBarsPadding().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceAround) {
                Metrica(Unidades.texto(estado.distanciaKm, m), Unidades.etiquetaDistancia(m), grande = true, color = GColors.Primary500)
                Metrica(formatearMs(estado.segundos), "tiempo", grande = true)
                Metrica(formatearRitmo(Unidades.ritmo(estado.ritmoActualSegKm ?: estado.ritmoPromedioSegKm, m)), Unidades.etiquetaRitmo(m), grande = true, color = GColors.Secondary500)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                Button(
                    onClick = onCronometro, modifier = Modifier.weight(1f).height(52.dp), shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = GColors.Primary, contentColor = GColors.SobreColor),
                ) {
                    Icon(Icons.Filled.Timer, null)
                    Text("  Ver cronómetro", style = GType.labelLg)
                }
                IconButton(onClick = {
                    if (estado.segundos > 0) terminarCarrera(context, tracker) else descartarCarrera(context, tracker)
                    onCerrar(estado.segundos > 0)
                }, modifier = Modifier.size(52.dp).clip(CircleShape).background(GColors.Danger)) {
                    Icon(Icons.Filled.Close, "Terminar navegación", tint = GColors.TextPrimary)
                }
            }
        }
    }
}

/** "250 m" (redondeado a 10 m) o "1,6 km", como el banner de la web. */
internal fun metrosTexto(m: Double): String =
    if (m < 1000) "${((m / 10).roundToInt() * 10)} m" else "${((m / 100).roundToInt() / 10.0).toString().replace('.', ',')} km"

/** Hoja modal con el resumen de la ruta: cifras, descripcion y acciones (correr, guardar, detalle completo). */
@OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)
@Composable
private fun HojaRuta(
    r: com.gacelas.rutas.domain.modelo.Ruta, m: Boolean, guardada: Boolean, seguridad: String?,
    onCerrar: () -> Unit, onDetalle: () -> Unit, onCorrer: () -> Unit, onGuardar: () -> Unit,
    fotos: List<String> = r.fotos, corredores: Pair<List<Pair<String, Int>>, Int>? = null,
) {
    val estado = androidx.compose.material3.rememberModalBottomSheetState(skipPartiallyExpanded = true)
    androidx.compose.material3.ModalBottomSheet(
        onDismissRequest = onCerrar, sheetState = estado,
        containerColor = com.gacelas.ui.theme.GColors.C2Card,
        modifier = Modifier.testTag("hoja-ruta"),
    ) {
        // Cabecera: galeria de fotos con el mini mapa encima; sin fotos, el trazo en grande (paridad con la web).
        androidx.compose.foundation.layout.Box(Modifier.fillMaxWidth().padding(horizontal = 12.dp)) {
            if (fotos.isNotEmpty()) {
                com.gacelas.ui.components.GaleriaC2(fotos.size, alto = 240.dp, tag = "galeria-hoja-ruta") { i ->
                    com.gacelas.ui.components.FotoRemotaC2(fotos[i], Modifier.fillMaxSize(), "Foto ${i + 1} de ${r.nombre}")
                }
                if (r.puntos.size >= 2) com.gacelas.ui.components.MiniTrazoC2(
                    r.puntos,
                    Modifier.align(androidx.compose.ui.Alignment.BottomEnd).padding(10.dp).size(width = 104.dp, height = 76.dp)
                        .clip(androidx.compose.foundation.shape.RoundedCornerShape(10.dp)),
                    grosor = 2.5.dp,
                )
            } else if (r.puntos.size >= 2) com.gacelas.ui.components.MiniTrazoC2(
                r.puntos, Modifier.fillMaxWidth().height(200.dp).clip(androidx.compose.foundation.shape.RoundedCornerShape(14.dp)), grosor = 4.dp,
            )
        }
        androidx.compose.foundation.layout.Column(
            Modifier.fillMaxWidth().padding(horizontal = 20.dp).padding(top = 12.dp, bottom = 24.dp).navigationBarsPadding(),
            verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(12.dp),
        ) {
            androidx.compose.foundation.layout.Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp)) {
                ChipDificultadC2(r.dificultad)
                if (r.oficial) InsigniaOficial()
                if (fotos.isNotEmpty()) androidx.compose.material3.Text("${fotos.size} ${if (fotos.size == 1) "foto" else "fotos"}", style = com.gacelas.ui.theme.GType.labelMd, color = com.gacelas.ui.theme.GColors.C2Muted)
            }
            androidx.compose.material3.Text(r.nombre, style = com.gacelas.ui.theme.GType.headlineSm, color = com.gacelas.ui.theme.GColors.TextPrimary)
            androidx.compose.foundation.layout.Row(Modifier.fillMaxWidth(), horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp)) {
                listOf(
                    com.gacelas.tracking.Unidades.texto(r.distanciaKm, m) + " " + com.gacelas.tracking.Unidades.etiquetaDistancia(m) to "Distancia",
                    "${r.elevacionM} m" to "Desnivel",
                    (r.valoracion?.let { ((it * 10).toInt() / 10.0).toString() } ?: "-") to "Valoración",
                ).forEach { (v, t) ->
                    androidx.compose.foundation.layout.Column(
                        Modifier.weight(1f).clip(androidx.compose.foundation.shape.RoundedCornerShape(14.dp)).background(com.gacelas.ui.theme.GColors.C2S2).padding(10.dp),
                    ) {
                        androidx.compose.material3.Text(v, style = com.gacelas.ui.theme.GType.titleMd, color = com.gacelas.ui.theme.GColors.TextPrimary, maxLines = 1)
                        androidx.compose.material3.Text(t, style = com.gacelas.ui.theme.GType.labelMd, color = com.gacelas.ui.theme.GColors.C2Muted)
                    }
                }
            }
            corredores?.takeIf { it.second > 0 }?.let { (visibles, total) ->
                androidx.compose.foundation.layout.Row(
                    Modifier.testTag("hoja-ruta-corredores"),
                    verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(10.dp),
                ) {
                    androidx.compose.foundation.layout.Row(horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy((-8).dp)) {
                        visibles.take(5).forEach { (nombre, _) ->
                            androidx.compose.foundation.layout.Box(
                                Modifier.size(32.dp).clip(androidx.compose.foundation.shape.CircleShape).background(com.gacelas.ui.theme.GColors.C2Morado.copy(alpha = 0.5f)),
                                contentAlignment = androidx.compose.ui.Alignment.Center,
                            ) {
                                androidx.compose.material3.Text(
                                    nombre.split(' ').filter { it.isNotBlank() }.take(2).joinToString("") { it.first().uppercase() },
                                    style = com.gacelas.ui.theme.GType.labelMd, color = Color.White,
                                )
                            }
                        }
                    }
                    androidx.compose.material3.Text("La corrieron $total ${if (total == 1) "corredor" else "corredores"}", style = com.gacelas.ui.theme.GType.labelLg, color = com.gacelas.ui.theme.GColors.TextPrimary)
                }
            }
            seguridad?.let { androidx.compose.material3.Text("Seguridad: " + it, style = com.gacelas.ui.theme.GType.bodySm, color = com.gacelas.ui.theme.GColors.C2Muted) }
            if (r.descripcion.isNotBlank()) androidx.compose.material3.Text(r.descripcion, style = com.gacelas.ui.theme.GType.bodyMd, color = com.gacelas.ui.theme.GColors.TextSecondary, maxLines = 4)
            com.gacelas.ui.components.BotonPrimario("Correr esta ruta", onCorrer, Modifier.fillMaxWidth().testTag("hoja-ruta-correr"))
            androidx.compose.foundation.layout.Row(horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp)) {
                com.gacelas.ui.components.BotonSecundario(if (guardada) "Guardada" else "Guardar", onGuardar, Modifier.weight(1f))
                com.gacelas.ui.components.BotonSecundario("Ver detalle completo", onDetalle, Modifier.weight(1f).testTag("hoja-ruta-detalle"))
            }
        }
    }
}
