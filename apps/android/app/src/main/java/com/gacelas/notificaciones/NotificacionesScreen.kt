package com.gacelas.notificaciones

import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import kotlinx.coroutines.launch
import com.gacelas.comunidad.domain.modelo.Notificacion
import com.gacelas.comunidad.presentation.ui.NotificacionesContenido
import com.gacelas.data.mock.MockData
import com.gacelas.ui.contenedor

fun iconoNotificacion(tipo: com.gacelas.comunidad.domain.modelo.TipoNotificacion) = com.gacelas.comunidad.presentation.ui.iconoNotificacion(tipo)

@Composable
fun NotificacionesScreen(onAtras: () -> Unit, onAbrir: (Notificacion) -> Unit = {}, onAjustes: () -> Unit = {}, onEvento: (String) -> Unit = {}) {
    val c = contenedor()
    val vm = androidx.lifecycle.viewmodel.compose.viewModel { c.notificacionesViewModel(emptyList()) }
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    // Seguir de vuelta desde el aviso: la lista de seguidos sale del servidor (sin servidor no hay boton).
    var siguiendo by androidx.compose.runtime.remember { androidx.compose.runtime.mutableStateOf(emptySet<String>()) }
    val feed = c.feed
    androidx.compose.runtime.LaunchedEffect(feed) { if (feed != null) siguiendo = runCatching { feed.siguiendo() }.getOrDefault(emptySet()) }
    // Proximo evento al que vas, para el filtro Eventos.
    val (eventos, inscritos) = com.gacelas.comunidad.eventosState()
    val creados by c.eventos.creados.collectAsState(initial = emptyList())
    val proximo = androidx.compose.runtime.remember(eventos, creados, inscritos) {
        com.gacelas.comunidad.domain.reglas.BandejaAvisos.proximoEvento(if (feed != null) creados else eventos, inscritos, System.currentTimeMillis())
    }
    NotificacionesContenido(
        vm, onAtras, onAbrir,
        onAjustes = onAjustes,
        siguiendo = siguiendo,
        onSeguir = feed?.let { f -> { id: String -> scope.launch { siguiendo = runCatching { f.alternarSeguir(id) }.getOrDefault(siguiendo) }; Unit } },
        proximo = proximo,
        onEvento = onEvento,
    )
}

/** Notificaciones de la cuenta si hay servidor; sin servidor, ninguna (no se inventan). Se refrescan al mostrarse. */
@Composable
fun notificacionesBase(): androidx.compose.runtime.State<List<Notificacion>> {
    val repo = contenedor().notificaciones ?: return androidx.compose.runtime.remember { androidx.compose.runtime.mutableStateOf(emptyList<Notificacion>()) }
    androidx.compose.runtime.LaunchedEffect(repo) { repo.refrescar() }
    return repo.lista.collectAsState()
}
