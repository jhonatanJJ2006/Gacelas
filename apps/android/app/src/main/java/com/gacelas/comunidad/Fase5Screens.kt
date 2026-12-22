package com.gacelas.comunidad

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.collectAsState
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.foundation.layout.fillMaxSize
import androidx.lifecycle.viewmodel.compose.viewModel
import com.gacelas.comunidad.presentation.ui.ClubesContenido
import com.gacelas.comunidad.presentation.ui.DetalleClubContenido
import com.gacelas.comunidad.presentation.ui.EventoEnVivoContenido
import com.gacelas.ui.aviso
import com.gacelas.ui.components.CirculoMapa
import com.gacelas.ui.components.MapaLibre
import com.gacelas.ui.components.Mapas
import com.gacelas.ui.components.TrazoMapa
import com.gacelas.ui.contenedor
import org.maplibre.android.geometry.LatLng
import org.maplibre.android.maps.MapLibreMap

fun colorCorredor(i: Int) = com.gacelas.comunidad.presentation.ui.colorCorredor(i)

/** Mapa para marcar el punto de encuentro de un grupo (toque = punto). */
val selectorPuntoMapa: com.gacelas.comunidad.presentation.ui.SelectorPunto = { lat, lng, onElegir ->
    val punto = if (lat != null && lng != null) LatLng(lat, lng) else null
    MapaLibre(
        Modifier.fillMaxSize(),
        circulos = listOfNotNull(punto?.let { CirculoMapa(it, 9f, Color(0xFFA855F7)) }),
        centro = punto ?: Mapas.CENTRO_LOJA, zoom = 14.0,
        alTocar = { onElegir(it.latitude, it.longitude) },
    )
}

@Composable
fun ClubesScreen(onAtras: () -> Unit, onClub: (String) -> Unit) {
    val c = contenedor()
    val context = LocalContext.current
    val vm = viewModel { c.clubesViewModel() }
    ClubesContenido(vm, conServidor = c.clubes != null, onAtras = onAtras, onClub = onClub, onAviso = { context.aviso(it) }, selectorPunto = selectorPuntoMapa)
}

@Composable
fun DetalleClubScreen(id: String, onAtras: () -> Unit, onEvento: (String) -> Unit, onCrearEvento: (String) -> Unit, onClub: (String) -> Unit = {}) {
    val c = contenedor()
    val context = LocalContext.current
    val vm = viewModel(key = "detalle-club-$id") { c.detalleClubViewModel(id) }
    val datos by vm.estado.collectAsState()
    val carreras by com.gacelas.ui.carrerasState()
    val perfil by com.gacelas.ui.sesionState()
    val pubs by androidx.compose.runtime.produceState(emptyList<com.gacelas.comunidad.domain.modelo.Publicacion>(), c.feed) {
        value = c.feed?.publicaciones().orEmpty()
    }
    val ranking = androidx.compose.runtime.remember(pubs, carreras, datos.miembros, datos.yoId, perfil?.nombre) {
        com.gacelas.comunidad.domain.reglas.Ranking.club(carreras, perfil?.nombre ?: "Tú", datos.yoId, pubs, datos.miembros, System.currentTimeMillis())
    }
    var reportando by remember { mutableStateOf<com.gacelas.comunidad.domain.modelo.Club?>(null) }
    DetalleClubContenido(
        id, vm, conServidor = c.clubes != null, onAtras = onAtras, onEvento = onEvento, onCrearEvento = onCrearEvento, onAviso = { context.aviso(it) },
        onClub = onClub, onReportar = { reportando = it }, selectorPunto = selectorPuntoMapa, ranking = ranking,
    )
    reportando?.let { club ->
        val tipo = if (club.tipo == com.gacelas.comunidad.domain.modelo.TipoClub.comunidad) com.gacelas.social.TipoContenido.Comunidad else com.gacelas.social.TipoContenido.Grupo
        com.gacelas.social.ModalReporte(club.id, c.social, tipo) { reportando = null }
    }
}

/** Mapa en vivo de todos los corredores del evento, clasificacion y repeticion (MapLibre Android). */
@Composable
fun EventoEnVivoScreen(id: String, onAtras: () -> Unit, onCorrer: () -> Unit) {
    val c = contenedor()
    val vm = viewModel(key = "evento-en-vivo-$id") { c.eventoEnVivoViewModel(id) }
    // Nombre del evento para la cabecera (el mismo que muestra su detalle).
    val detalle = viewModel(key = "detalle-evento-$id") { c.detalleEventoViewModel(id) }
    val evento by detalle.evento.collectAsState()
    EventoEnVivoContenido(
        vm, onAtras, onCorrer,
        titulo = evento.takeIf { it.id == id }?.titulo ?: "Evento en vivo",
        mapa = if (!Mapas.configurado()) null else { trazos, circulos, encuadre ->
            var mapaEvento by remember { mutableStateOf<MapLibreMap?>(null) }
            // Todos los corredores a la vista: se anima al aparecer el primero y cuando cambia cuantos hay (el
            // movimiento en vivo no arrastra la camara).
            com.gacelas.ui.components.EncuadrarRutaEfecto(
                mapaEvento, encuadre.map { LatLng(it.lat, it.lng) },
                com.gacelas.mapa.EncuadreMapa.paddingDp(androidx.compose.ui.platform.LocalDensity.current.density, arriba = 48f, abajo = 48f, izquierda = 48f, derecha = 48f),
                clave = encuadre.size,
            )
            MapaLibre(
                Modifier.fillMaxSize().testTag("mapa-evento"),
                trazos = trazos.map { t -> TrazoMapa(t.puntos.map { LatLng(it.lat, it.lng) }, Color(t.argb), t.anchoDp, t.opacidad) },
                circulos = circulos.map { k -> CirculoMapa(LatLng(k.centro.lat, k.centro.lng), k.radioDp, Color(k.relleno), Color(k.borde), k.bordeDp, k.id) },
                alListo = { mapaEvento = it },
            )
        },
    )
}
