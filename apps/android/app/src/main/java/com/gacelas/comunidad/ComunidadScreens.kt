package com.gacelas.comunidad

import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.graphics.asImageBitmap
import com.gacelas.comunidad.domain.reglas.yaPaso
import kotlinx.coroutines.launch
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.viewmodel.compose.viewModel
import com.gacelas.comunidad.infrastructure.EventoDeClub
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.presentation.ui.DetalleEventoContenido
import com.gacelas.comunidad.presentation.ui.EventosContenido
import com.gacelas.comunidad.presentation.ui.FeedContenido
import com.gacelas.comunidad.presentation.ui.TrazoEvento
import com.gacelas.comunidad.domain.reglas.ritmoMedio
import com.gacelas.data.mock.MockData
import com.gacelas.ui.aviso
import com.gacelas.ui.compartir
import com.gacelas.ui.contenedor
import kotlinx.coroutines.flow.combine

// Pantallas de comunidad: la UI vive en shared (comunidad/presentation/ui), aqui solo se conectan
// el contenedor, los avisos (Toast) y el menu de compartir de Android.

@Composable
fun FeedScreen(
    onEventos: () -> Unit, onEnVivo: () -> Unit = {}, onClubes: (() -> Unit)? = null, onEvento: (String) -> Unit = { onEventos() },
    onClub: (String) -> Unit = {}, onNotificaciones: (() -> Unit)? = null, onCorredores: (() -> Unit)? = null,
) {
    val alcance = androidx.compose.runtime.rememberCoroutineScope()
    val context = LocalContext.current
    val c = contenedor()
    val vm = viewModel { c.feedViewModel() }
    var fotosPara by remember { mutableStateOf<String?>(null) }
    val alcanceFotos = androidx.compose.runtime.rememberCoroutineScope()
    val selector = androidx.activity.compose.rememberLauncherForActivityResult(
        androidx.activity.result.contract.ActivityResultContracts.PickMultipleVisualMedia(6),
    ) { uris ->
        val id = fotosPara ?: return@rememberLauncherForActivityResult
        fotosPara = null
        // Se leen y reescalan (1600 px, JPEG 80, sin EXIF) fuera del hilo principal.
        alcanceFotos.launch {
            val fotos = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
                uris.mapNotNull { u -> com.gacelas.seguridad.ui.leerFoto(context, u)?.let { it to "image/jpeg" } }
            }
            if (fotos.isNotEmpty()) vm.subirFotos(id, fotos) { context.aviso(it) }
        }
    }
    val (eventos, inscritos) = eventosState()
    val creados by c.eventos.creados.collectAsState(initial = emptyList())
    val club = (if (c.feed != null) creados else eventos).filter { !it.yaPaso() }.minByOrNull { it.inicioMs ?: Long.MAX_VALUE }
    var reportando by androidx.compose.runtime.remember { androidx.compose.runtime.mutableStateOf<String?>(null) }
    reportando?.let { id -> com.gacelas.social.ModalReporte(id, c.social) { reportando = null } }
    // Datos del rediseño: quien corre ahora, rutas para reconocer la de cada carrera y tus clubes.
    val vivoVm = viewModel { c.listaEnVivoViewModel() }
    val sesiones by vivoVm.sesiones.collectAsState()
    val enVivo = remember(sesiones) { sesiones.orEmpty().filter { it.finMs == null } }
    val flujoRutas = remember(c) { c.explorar?.rutas ?: kotlinx.coroutines.flow.MutableStateFlow(null) }
    val remotas by flujoRutas.collectAsState()
    val rutas = remember(remotas) {
        com.gacelas.rutas.domain.modelo.RutasLoja.conOficiales(remotas.orEmpty()).map { r ->
            com.gacelas.comunidad.domain.reglas.RutaReferencia(r.id, r.nombre, r.distanciaKm, r.oficial, r.puntos.map { (la, ln) -> com.gacelas.comunidad.domain.modelo.Coordenada(la, ln) })
        }
    }
    val fotos = remember { mutableMapOf<String, String?>() }
    val datosClubes by produceState<Pair<List<com.gacelas.comunidad.domain.modelo.Club>, Set<String>>?>(null, c.clubes) {
        value = runCatching { c.clubes?.listar() }.getOrNull()
    }
    val proximos = remember(eventos, creados) { (if (c.feed != null) creados else eventos).filter { !it.yaPaso() }.sortedBy { it.inicioMs ?: Long.MAX_VALUE } }
    FeedContenido(
        vm, onEventos, onEnVivo, onCompartir = { context.compartir(it) }, onAviso = { context.aviso(it) }, onClubes = onClubes.takeIf { c.clubes != null },
        imagen = { url, mod -> FotoFeed(url, mod) },
        onAgregarFotos = { id ->
            fotosPara = id
            selector.launch(androidx.activity.result.PickVisualMediaRequest(androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia.ImageOnly))
        },
        onReportar = { reportando = it },
        eventoClub = club,
        inscritoClub = club?.id in inscritos,
        onAsistir = { club?.let { e -> alcance.launch { c.eventos.alternarInscripcion(e.id) } } },
        onEventoClub = { club?.let { onEvento(it.id) } },
        enVivo = enVivo,
        rutas = rutas,
        fotoRuta = { id ->
            if (id in fotos) fotos[id]
            else c.explorar?.let { ex -> runCatching { ex.fotos(id).firstOrNull() }.getOrNull() }.also { fotos[id] = it }
        },
        clubes = datosClubes?.first.orEmpty(),
        misClubes = datosClubes?.second.orEmpty(),
        eventos = proximos,
        inscritos = inscritos,
        onAsistirEvento = { e -> alcance.launch { c.eventos.alternarInscripcion(e.id) } },
        onEvento = onEvento,
        onClub = onClub,
        onNotificaciones = onNotificaciones,
        onCorredores = onCorredores,
    )
}

/** Foto remota del feed. */
@Composable
private fun FotoFeed(url: String, modifier: Modifier) =
    com.gacelas.ui.components.FotoRemotaC2(url, modifier, "Foto de la publicación")

/** Eventos creados (de la base con servidor, o los del usuario sin el). No se muestran eventos de ejemplo. */
@Composable
fun eventosState(): Pair<List<Evento>, Set<String>> {
    val c = contenedor()
    val flujo = remember(c) { combine(c.eventos.creados, c.eventos.inscritos) { cr, ins -> com.gacelas.comunidad.domain.reglas.unirEventos(cr, emptyList()) to ins } }
    val estado by flujo.collectAsState(initial = emptyList<Evento>() to emptySet())
    return estado
}

@Composable
fun EventosScreen(onEvento: (String) -> Unit, onClubes: () -> Unit = {}) {
    val c = contenedor()
    val context = LocalContext.current
    val (unidos, inscritos) = eventosState()
    val creados by c.eventos.creados.collectAsState(initial = emptyList())
    // Con Supabase la lista sale solo de la base; los de ejemplo quedan para el modo sin backend.
    val eventos = if (c.feed != null) creados else unidos
    val vm = viewModel { c.eventosViewModel() }
    val clubId = remember { EventoDeClub.id.also { EventoDeClub.id = null } }
    // Esqueleto mientras se leen los eventos de la base al abrir (solo con servidor y lista vacia).
    var leyendo by remember { mutableStateOf(c.feed != null) }
    androidx.compose.runtime.LaunchedEffect(Unit) {
        runCatching { c.sincronizarDatos() }
        leyendo = false
    }
    EventosContenido(
        vm, eventos, inscritos, conClubes = c.clubes != null, clubId = clubId, onEvento = onEvento, onClubes = onClubes, onAviso = { context.aviso(it) },
        cargando = leyendo, trazoRuta = trazosDeRutas(), onCompartir = { context.compartir(it) },
        rutasEvento = rutasParaEvento(),
    )
}

/** Rutas para elegir al crear un evento: las del servidor (si hay) y las oficiales de Loja. */
@Composable
private fun rutasParaEvento(): List<com.gacelas.comunidad.presentation.ui.RutaParaEvento> {
    val c = contenedor()
    val vacias = remember { kotlinx.coroutines.flow.MutableStateFlow<List<com.gacelas.rutas.domain.modelo.Ruta>?>(null) }
    val remotas by (c.explorar?.rutas ?: vacias).collectAsState()
    return remember(remotas) {
        (com.gacelas.rutas.domain.modelo.RutasLoja.todas + remotas.orEmpty()).distinctBy { it.id }.take(20).map { r ->
            com.gacelas.comunidad.presentation.ui.RutaParaEvento(
                r.id, r.nombre, r.distanciaKm, r.elevacionM, TrazoEvento(r.puntos, r.elevacionM, r.perfilElevacion),
            )
        }
    }
}

/** Trazo de la ruta planificada de un evento: rutas del servidor (si hay) y las oficiales de Loja. */
@Composable
private fun trazosDeRutas(): (String) -> TrazoEvento? {
    val c = contenedor()
    val vacias = remember { kotlinx.coroutines.flow.MutableStateFlow<List<com.gacelas.rutas.domain.modelo.Ruta>?>(null) }
    val remotas by (c.explorar?.rutas ?: vacias).collectAsState()
    return remember(remotas) {
        val porId = (com.gacelas.rutas.domain.modelo.RutasLoja.todas + remotas.orEmpty()).associateBy { it.id }
        val trazo: (String) -> TrazoEvento? = { id -> porId[id]?.let { r -> TrazoEvento(r.puntos, r.elevacionM, r.perfilElevacion) } }
        trazo
    }
}

@Composable
fun DetalleEventoScreen(id: String, onAtras: () -> Unit, onEnVivo: () -> Unit = {}) {
    val c = contenedor()
    val context = LocalContext.current
    val vm = viewModel(key = "detalle-evento-$id") { c.detalleEventoViewModel(id) }
    var reportando by remember { mutableStateOf<String?>(null) }
    val carreras by com.gacelas.ui.carrerasState()
    DetalleEventoContenido(
        vm, onAtras, onEnVivo, onCompartir = { context.compartir(it) }, onAviso = { context.aviso(it) }, onReportar = { reportando = it },
        flujoPago = { e, pago, cerrar, enviado, cancelar -> FlujoPagoEvento(e, pago, c.eventos, cerrar, enviado, cancelar) },
        trazoRuta = trazosDeRutas(),
        ritmoSegKm = androidx.compose.runtime.remember(carreras) { ritmoMedio(carreras.map { it.segundos to it.distanciaKm }) },
    )
    reportando?.let { eid -> com.gacelas.social.ModalReporte(eid, c.social, com.gacelas.social.TipoContenido.Evento) { reportando = null } }
}
