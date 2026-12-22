package com.gacelas.administracion.presentation

import androidx.compose.foundation.background
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Menu
import androidx.compose.foundation.border
import androidx.compose.material.icons.filled.Event
import androidx.compose.material.icons.filled.Sos
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Insights
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.administracion.application.ConsultarAccesoAdmin
import com.gacelas.administracion.domain.AccesoAdmin
import com.gacelas.administracion.domain.AdminRepositorio
import com.gacelas.administracion.domain.EstadoReporte
import com.gacelas.administracion.domain.SeccionAdmin
import com.gacelas.ui.components.EsqueletoTarjetas
import com.gacelas.ui.navegacion.ItemNavColapsable
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.delay
import androidx.compose.ui.graphics.Color
import androidx.compose.animation.Crossfade
import com.gacelas.ui.movimiento.Mov
import com.gacelas.ui.movimiento.MovimientoC2

/**
 * Entrada del panel en movil (Android e iOS). Vuelve a preguntar el rol al servidor; si la sesion
 * no es admin ni moderador muestra "Acceso denegado" aunque se llegue por ruta directa.
 */
@Composable
fun PanelAdmin(repo: AdminRepositorio?, onAtras: () -> Unit) {
    if (repo == null) {
        MarcoAdmin("Administración", onAtras) { AccesoDenegado(onAtras, "El panel necesita conexión con el servidor.") }
        return
    }
    val acceso = consultarAcceso(repo)
    PanelAdminContenido(acceso, repo, onAtras)
}

@Composable
fun PanelAdminContenido(acceso: AccesoAdmin?, repo: AdminRepositorio, onAtras: () -> Unit, inicial: SeccionAdmin? = null, demo: Boolean = false) {
    var seccion by rememberSaveable { mutableStateOf(inicial?.name) }
    // Caso a mostrar al abrir Moderacion desde el Resumen ("Atender siguiente caso").
    var casoFoco by rememberSaveable { mutableStateOf<String?>(null) }
    // Eventos abre directo en Pagos cuando se llega desde "Revisar" del Inicio.
    var pagosAlEntrar by rememberSaveable { mutableStateOf(false) }
    when {
        acceso == null -> MarcoAdmin("Administración", onAtras) { Cargando() }
        !acceso.puedeEntrar -> MarcoAdmin("Administración", onAtras) { AccesoDenegado(onAtras) }
        else -> {
            // La seccion pedida solo cuenta si el rol la permite; si no, se abre la primera permitida.
            val actual = seccion?.let { s -> SeccionAdmin.entries.firstOrNull { it.name == s } }?.takeIf { it in acceso.secciones }
                ?: acceso.secciones.first()
            // Conteo real de casos pendientes para la insignia de Moderacion; se vuelve a pedir al cambiar de
            // seccion. Si falla, no se muestra insignia (nada inventado).
            val pendientes by produceState<Int?>(null, repo, actual) {
                value = try { repo.reportes(EstadoReporte.Pendiente, null).size } catch (e: kotlinx.coroutines.CancellationException) { throw e } catch (_: Exception) { null }
            }
            val items = acceso.secciones.map { it.itemNav() }
                .map { if (it.id == "moderacion") it.copy(insignia = pendientes) else it }
            Column(Modifier.fillMaxSize().background(Esc.Fondo).testTag("panel-admin")) {
                // Cambio de seccion con fundido corto (respeta la escala de animaciones del sistema).
                Crossfade(actual, Modifier.weight(1f), animationSpec = MovimientoC2.spec(MovimientoC2.MEDIO, Mov.escala), label = "seccion-admin") { visible ->
                    when (visible) {
                        SeccionAdmin.Dashboard -> ResumenAdmin(
                            repo, onAtras,
                            onAtender = { id ->
                                casoFoco = id
                                seccion = SeccionAdmin.Moderacion.name
                            },
                            onIr = { d ->
                                val destino = when (d) {
                                    DestinoInicio.Moderacion -> SeccionAdmin.Moderacion
                                    DestinoInicio.EnVivo -> SeccionAdmin.EnVivo
                                    DestinoInicio.Pagos, DestinoInicio.Eventos -> SeccionAdmin.Eventos
                                }
                                pagosAlEntrar = d == DestinoInicio.Pagos
                                casoFoco = null
                                if (destino in acceso.secciones) seccion = destino.name
                            },
                        )
                        SeccionAdmin.Usuarios -> UsuariosAdmin(repo, onAtras)
                        SeccionAdmin.Moderacion -> ModeracionAdmin(repo, onAtras, casoFoco)
                        SeccionAdmin.Estadisticas -> EstadisticasAdmin(repo, onAtras)
                        SeccionAdmin.EnVivo -> EnVivoAdmin(repo, onAtras)
                        SeccionAdmin.Rutas -> RutasAdmin(repo, onAtras)
                        SeccionAdmin.Eventos -> EventosAdmin(repo, onAtras, pagosAlEntrar) { pagosAlEntrar = false }
                        SeccionAdmin.Clubes -> ClubesAdmin(repo, onAtras)
                        SeccionAdmin.Ajustes -> AjustesAdmin(repo, onAtras)
                    }
                }
                // Modo demo: aviso fijo para que nadie confunda los datos de ejemplo con los reales.
                if (demo) {
                    Text(
                        "Datos de ejemplo · solo build de desarrollo",
                        style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto3,
                        modifier = Modifier.fillMaxWidth().background(Esc.Card).padding(vertical = 4.dp).testTag("admin-demo-aviso"),
                        textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                    )
                }
                // Con un solo destino (moderador) no hay a donde saltar: no se muestra la barra.
                if (items.size > 1) {
                    BarraSeccionesAdmin(
                        items = items,
                        seleccionado = actual.itemNav().id,
                        onElegir = { id ->
                            casoFoco = null
                            pagosAlEntrar = false
                            seccion = (acceso.secciones.firstOrNull { it.itemNav().id == id } ?: actual).name
                        },
                    )
                }
            }
        }
    }
}

/** Destinos fijos de la barra flotante; el resto va en la hoja Mas. En vivo va al centro. */
private val PRINCIPALES = listOf("resumen", "moderacion", "envivo", "eventos")

/**
 * Barra flotante del panel, igual que el admin movil de la web: Inicio, Casos, En vivo (al centro,
 * redondo y con degradado), Eventos y Mas. Mas abre una hoja con el resto de secciones.
 */
@Composable
private fun BarraSeccionesAdmin(items: List<ItemNavColapsable>, seleccionado: String, onElegir: (String) -> Unit) {
    var hojaMas by rememberSaveable { mutableStateOf(false) }
    val fijos = PRINCIPALES.mapNotNull { id -> items.firstOrNull { it.id == id } }
    val resto = items.filter { it.id !in PRINCIPALES }
    val masActivo = resto.any { it.id == seleccionado }
    val forma = androidx.compose.foundation.shape.RoundedCornerShape(28.dp)
    Box(Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 12.dp, vertical = 8.dp)) {
        Row(
            Modifier.fillMaxWidth().height(64.dp).clip(forma).background(Esc.Card.copy(alpha = 0.97f))
                .border(1.dp, Color.White.copy(alpha = 0.10f), forma).testTag("admin-nav-barra"),
            horizontalArrangement = Arrangement.SpaceEvenly, verticalAlignment = Alignment.CenterVertically,
        ) {
            fijos.forEach { item ->
                if (item.id == "envivo") BotonCentroVivo(item, item.id == seleccionado) { onElegir(item.id) }
                else DestinoBarra(item, item.id == seleccionado) { onElegir(item.id) }
            }
            if (resto.isNotEmpty()) {
                DestinoBarra(ItemNavColapsable("mas", "Más", Icons.Filled.Menu), masActivo) { hojaMas = true }
            }
        }
    }
    if (hojaMas) {
        com.gacelas.ui.components.DialogoC2(
            onDismissRequest = { hojaMas = false },
            confirmButton = { com.gacelas.ui.components.BotonModalC2("Cerrar", { hojaMas = false }, secundario = true) },
            title = { Text("Más secciones") },
            text = {
                Column(Modifier.testTag("admin-nav-hoja"), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    resto.forEach { item ->
                        val activo = item.id == seleccionado
                        Row(
                            Modifier.fillMaxWidth().clip(androidx.compose.foundation.shape.RoundedCornerShape(14.dp))
                                .background(if (activo) Esc.Violeta.copy(alpha = 0.16f) else Esc.CardAlta)
                                .clickable { hojaMas = false; onElegir(item.id) }
                                .semantics(mergeDescendants = true) { selected = activo; contentDescription = descripcionNav(item) }
                                .padding(horizontal = 14.dp, vertical = 12.dp).testTag("admin-nav-" + item.id),
                            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            Icon(item.icono, null, tint = if (activo) Esc.Violeta else Esc.Texto2, modifier = Modifier.size(22.dp))
                            Text(item.etiqueta, style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = Esc.Texto, modifier = Modifier.weight(1f))
                            Insignia(item.insignia)
                        }
                    }
                }
            },
            containerColor = Esc.Card,
        )
    }
}

private fun descripcionNav(item: ItemNavColapsable) =
    item.insignia?.takeIf { it > 0 }?.let { item.etiqueta + ", " + it + " pendientes" } ?: item.etiqueta

@Composable
private fun Insignia(n: Int?) {
    if (n == null || n <= 0) return
    Text(
        if (n > 99) "99+" else n.toString(), style = GType.labelMd, color = Color.White,
        modifier = Modifier.clip(androidx.compose.foundation.shape.CircleShape).background(RojoInsignia).padding(horizontal = 5.dp).testTag("navc-insignia"),
    )
}

@Composable
private fun DestinoBarra(item: ItemNavColapsable, activo: Boolean, onClick: () -> Unit) {
    Column(
        Modifier.clip(androidx.compose.foundation.shape.RoundedCornerShape(16.dp)).clickable(onClick = onClick)
            .semantics(mergeDescendants = true) { selected = activo; contentDescription = descripcionNav(item) }
            .padding(horizontal = 10.dp, vertical = 6.dp).testTag("admin-nav-" + item.id),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box {
            Icon(item.icono, contentDescription = null, tint = if (activo) Esc.Violeta else Esc.Texto2, modifier = Modifier.size(22.dp))
            Box(Modifier.align(Alignment.TopEnd).offset(x = 10.dp, y = (-6).dp)) { Insignia(item.insignia) }
        }
        Text(item.etiqueta, style = GType.labelMd.copy(fontSize = 11.sp, fontWeight = FontWeight.Bold), color = if (activo) Esc.Violeta else Esc.Texto2, maxLines = 1)
    }
}

/** En vivo al centro: circulo con degradado violeta a magenta, como el boton de correr de la app. */
@Composable
private fun BotonCentroVivo(item: ItemNavColapsable, activo: Boolean, onClick: () -> Unit) {
    Box(
        Modifier.size(52.dp).clip(androidx.compose.foundation.shape.CircleShape)
            .background(androidx.compose.ui.graphics.Brush.linearGradient(listOf(Color(0xFFA855F7), Color(0xFFD946EF))))
            .then(if (activo) Modifier.border(2.dp, Color.White, androidx.compose.foundation.shape.CircleShape) else Modifier)
            .clickable(onClick = onClick)
            .semantics(mergeDescendants = true) { selected = activo; contentDescription = descripcionNav(item) }
            .testTag("admin-nav-" + item.id),
        contentAlignment = Alignment.Center,
    ) {
        Icon(item.icono, contentDescription = null, tint = Color.White, modifier = Modifier.size(24.dp))
        Box(Modifier.align(Alignment.TopEnd)) { Insignia(item.insignia) }
    }
}

/** Destino de la barra de cada seccion: una entrada por seccion, en el orden de la web. */
private fun SeccionAdmin.itemNav(): ItemNavColapsable = when (this) {
    SeccionAdmin.Dashboard -> ItemNavColapsable("resumen", "Inicio", Icons.Filled.Home)
    SeccionAdmin.EnVivo -> ItemNavColapsable("envivo", "En vivo", Icons.Filled.Sos)
    SeccionAdmin.Moderacion -> ItemNavColapsable("moderacion", "Casos", Icons.Filled.Flag)
    SeccionAdmin.Usuarios -> ItemNavColapsable("usuarios", "Usuarios", Icons.Filled.Group)
    SeccionAdmin.Rutas -> ItemNavColapsable("rutas", "Rutas", Icons.Filled.Map)
    SeccionAdmin.Eventos -> ItemNavColapsable("eventos", "Eventos", Icons.Filled.Event)
    SeccionAdmin.Clubes -> ItemNavColapsable("clubes", "Clubes", Icons.Filled.Groups)
    SeccionAdmin.Estadisticas -> ItemNavColapsable("reportes", "Estadísticas", Icons.Filled.Insights)
    SeccionAdmin.Ajustes -> ItemNavColapsable("ajustes", "Ajustes", Icons.Filled.Tune)
}

/** Icono de la entrada "Administración" en Ajustes. */
val IconoAdmin = Icons.Filled.AdminPanelSettings

/** Marco comun: titulo Escenario con salida, contenido con scroll y toast opcional. */
@Composable
internal fun MarcoAdmin(
    titulo: String,
    onSalir: () -> Unit,
    mensaje: String? = null,
    onMensajeVisto: () -> Unit = {},
    eyebrow: String = "Administración",
    content: @Composable ColumnScope.() -> Unit,
) {
    Box(Modifier.fillMaxSize().background(Esc.Fondo)) {
        Column(
            Modifier.fillMaxSize().statusBarsPadding().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp).padding(top = 8.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                TituloEsc(eyebrow, titulo, Modifier.weight(1f))
                IconButton(onClick = onSalir, modifier = Modifier.testTag("admin-salir")) {
                    Icon(Icons.Filled.Close, contentDescription = "Salir del panel", tint = Esc.Texto2)
                }
            }
            content()
        }
        if (mensaje != null) {
            val error = !mensajeExito(mensaje)
            Box(Modifier.align(Alignment.BottomCenter).padding(16.dp)) {
                com.gacelas.ui.components.ToastC2(mensaje, error)
            }
            LaunchedEffect(mensaje) { delay(2500); onMensajeVisto() }
        }
    }
}

private val exitos = setOf(
    "Cuenta reactivada", "Cuenta suspendida", "Rol actualizado", "Caso actualizado", "Evento oculto", "Evento publicado",
    "Evento guardado", "Ruta eliminada", "Club eliminado", "Ruta guardada", "Ruta archivada", "Ruta restaurada",
    "Club guardado", "Club archivado", "Club restaurado", "Perfil actualizado", "Ajuste guardado", "Versión mínima guardada",
    "Prioridad actualizada", "Plazos guardados", "Respuesta guardada", "Respuesta eliminada", "CSV listo para compartir",
    "Comprobante rechazado", "Publicación borrada",
)

internal fun mensajeExito(m: String) = m in exitos

@Composable
internal fun Cargando() {
    Box(Modifier.fillMaxWidth().padding(vertical = 16.dp).testTag("admin-cargando")) {
        EsqueletoTarjetas(3, etiqueta = "Cargando datos del panel")
    }
}

@Composable
internal fun ErrorCarga(mensaje: String, onReintentar: () -> Unit) {
    Column(Modifier.fillMaxWidth().padding(vertical = 32.dp).testTag("admin-error"), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("No se pudo cargar", style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold, fontSize = 18.sp), color = Esc.Texto)
        Text(mensaje, style = GType.bodySm, color = Esc.Texto2)
        BotonEsc("Reintentar", onReintentar)
    }
}

@Composable
internal fun Vacio(texto: String) {
    Box(Modifier.fillMaxWidth().padding(vertical = 40.dp).testTag("admin-vacio"), contentAlignment = Alignment.Center) {
        Text(texto, style = GType.bodyMd, color = Esc.Texto2)
    }
}

@Composable
private fun AccesoDenegado(onAtras: () -> Unit, detalle: String = "Esta sección es solo para administradores y moderadores.") {
    Column(Modifier.fillMaxWidth().padding(vertical = 48.dp).testTag("admin-denegado"), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Icon(Icons.Filled.Lock, null, tint = Esc.Peligro, modifier = Modifier.size(40.dp))
        Text("Acceso denegado", style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold, fontSize = 20.sp), color = Esc.Texto)
        Text(detalle, style = GType.bodyMd, color = Esc.Texto2)
        Spacer(Modifier.height(8.dp))
        BotonEsc("Volver", onAtras)
    }
}

/** Contenido segun el estado de carga, con vacio y error con reintento. */
@Composable
internal fun <T> SegunCarga(carga: Carga<T>, onReintentar: () -> Unit, vacio: (T) -> Boolean = { false }, textoVacio: String = "Sin datos", listo: @Composable (T) -> Unit) {
    when (carga) {
        Carga.Cargando -> Cargando()
        is Carga.Error -> ErrorCarga(carga.mensaje, onReintentar)
        is Carga.Listo -> if (vacio(carga.datos)) Vacio(textoVacio) else listo(carga.datos)
    }
}

/**
 * Rol de la sesion para decidir si Ajustes muestra la entrada al panel. Se consulta al servidor cada
 * vez que se abre la pantalla (sin cache); null mientras responde o sin servidor.
 */
@Composable
fun accesoAdminActual(repo: AdminRepositorio?): AccesoAdmin? {
    if (repo == null) return null
    return consultarAcceso(repo)
}

/** Consulta nueva cada vez que la pantalla entra en composicion (sin ViewModel compartido ni cache). */
@Composable
private fun consultarAcceso(repo: AdminRepositorio): AccesoAdmin? {
    val acceso by produceState<AccesoAdmin?>(null, repo) { value = ConsultarAccesoAdmin(repo)() }
    return acceso
}
