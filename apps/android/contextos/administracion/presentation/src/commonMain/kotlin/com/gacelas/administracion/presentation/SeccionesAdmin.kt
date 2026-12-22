package com.gacelas.administracion.presentation

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.gacelas.administracion.domain.AccionModeracion
import com.gacelas.administracion.domain.AdminRepositorio
import com.gacelas.administracion.domain.AjusteApp
import com.gacelas.administracion.domain.CLAVE_VERSION_MINIMA
import com.gacelas.administracion.domain.EstadoReporte
import com.gacelas.administracion.domain.EventoAdmin
import com.gacelas.administracion.domain.ReporteAdmin
import com.gacelas.administracion.domain.RolAdmin
import com.gacelas.administracion.domain.UsuarioAdmin
import com.gacelas.administracion.domain.accionesPermitidas
import com.gacelas.administracion.domain.destructiva
import com.gacelas.administracion.domain.etiquetaAccion
import com.gacelas.administracion.domain.etiquetaTipo
import com.gacelas.administracion.domain.csvEstadisticas
import com.gacelas.administracion.domain.idCorto
import com.gacelas.administracion.domain.nombreCsvEstadisticas
import com.gacelas.administracion.domain.siguienteCaso
import com.gacelas.ui.components.BotonModalC2
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.DialogoC2
import com.gacelas.ui.components.FilaInterruptor
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.delay
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull


private fun km(v: Double): String = ((v * 10).toLong() / 10.0).toString()
private fun fecha(iso: String?): String = fechaLocal(iso)

@Composable
private fun <T> Marco(titulo: String, vm: SeccionViewModel<T>, onSalir: () -> Unit, eyebrow: String = "Administración", content: @Composable ColumnScope.() -> Unit) {
    val mensaje by vm.mensaje.collectAsState()
    MarcoAdmin(titulo, onSalir, mensaje, vm::limpiarMensaje, eyebrow, content)
}

/** Mosaicos de cifras en filas de [porFila]. */
@Composable
private fun Mosaicos(items: List<Triple<String, String, Color>>, porFila: Int = 2) {
    items.chunked(porFila).forEach { fila ->
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            fila.forEach { (valor, etiqueta, color) -> KpiEsc(valor, etiqueta, color, Modifier.weight(1f)) }
            repeat(porFila - fila.size) { Box(Modifier.weight(1f)) }
        }
    }
}

/** Confirmacion C2 para acciones peligrosas o irreversibles. */
@Composable
internal fun Confirmar(titulo: String, texto: String, confirmar: String, onConfirmar: () -> Unit, onCancelar: () -> Unit) {
    DialogoC2(
        onDismissRequest = onCancelar,
        confirmButton = { BotonModalC2(confirmar, { onConfirmar(); onCancelar() }, peligro = true) },
        dismissButton = { BotonModalC2("Cancelar", onCancelar, secundario = true) },
        title = { Text(titulo) },
        text = { Text(texto) },
    )
}

// ---------- Resumen: ver InicioAdmin.kt ----------

// ---------- Usuarios ----------

private enum class FiltroUsuarios(val etiqueta: String) { Todos("Todos"), Activos("Activos"), Suspendidos("Suspendidos"), Equipo("Equipo") }

private fun FiltroUsuarios.incluye(u: UsuarioAdmin) = when (this) {
    FiltroUsuarios.Todos -> true
    FiltroUsuarios.Activos -> !u.suspendido
    FiltroUsuarios.Suspendidos -> u.suspendido
    FiltroUsuarios.Equipo -> u.rol != null
}

private enum class VistaUsuarios(val etiqueta: String) { Cuentas("Cuentas"), Rachas("Rachas"), Publicaciones("Publicaciones") }

@Composable
fun UsuariosAdmin(repo: AdminRepositorio, onSalir: () -> Unit) {
    val vm = viewModel { UsuariosAdminViewModel(repo) }
    val carga by vm.estado.collectAsState()
    val busqueda by vm.busqueda.collectAsState()
    var detalle by remember { mutableStateOf<String?>(null) }
    var filtro by rememberSaveable { mutableStateOf(FiltroUsuarios.Todos) }
    val ahora = LocalAhoraAdmin.current()
    var vista by rememberSaveable { mutableStateOf(VistaUsuarios.Cuentas) }
    val sel = (carga as? Carga.Listo)?.datos?.firstOrNull { it.id == detalle }
    if (sel != null) return PerfilUsuario(sel, vm, onCerrar = { detalle = null })
    Marco("Usuarios", vm, onSalir, eyebrow = "Comunidad") {
        val lista0 = (carga as? Carga.Listo)?.datos.orEmpty()
        val nuevos = lista0.count { u -> msDe(u.creadoEn)?.let { ahora.toEpochMilliseconds() - it <= 7 * 86_400_000L } == true }
        Text("${lista0.size} corredores · $nuevos ${if (nuevos == 1) "nuevo" else "nuevos"} en 7 días", style = GType.bodyMd, color = Esc.Texto2)
        // Cuentas, Rachas y Publicaciones, como el submenu de Usuarios en la web.
        PestanasEsc(VistaUsuarios.entries, vista, { it.etiqueta }, { vista = it }, Modifier.testTag("usuarios-subnav"))
        when (vista) {
            VistaUsuarios.Rachas -> RachasVista(repo)
            VistaUsuarios.Publicaciones -> PublicacionesVista(repo, vm::avisar)
            VistaUsuarios.Cuentas -> {
                CampoTexto("Buscar", busqueda, vm::buscar, placeholder = "Nombre o usuario")
                FiltrosEsc(FiltroUsuarios.entries, filtro, { f -> "${f.etiqueta} ${lista0.count { f.incluye(it) }}" }, { filtro = it })
                SegunCarga(carga, vm::recargar, { visibles(vm, it, filtro).isEmpty() }, "No hay usuarios con ese criterio") { todos ->
                    visibles(vm, todos, filtro).forEach { u ->
                        TarjetaEsc(Modifier.testTag("admin-usuario-${u.id}"), onClick = { detalle = u.id }) {
                            // Cada cuenta como un perfil de la app: foto, nombre, rol, km y su estado.
                            Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                                AvatarEsc(u.nombreVisible, tam = 44)
                                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Text(u.nombreVisible, style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = Esc.Texto, maxLines = 1, modifier = Modifier.weight(1f, fill = false))
                                        u.rol?.let { ChipEsc(it.etiqueta, Tono.Violeta) }
                                    }
                                    Text("@${u.username}", style = GType.bodySm, color = Esc.Texto2, maxLines = 1)
                                    Text(textoAcceso(u, ahora), style = GType.bodySm, color = Esc.Texto3, maxLines = 1, modifier = Modifier.testTag("acceso-${u.id}"))
                                }
                                Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Row(verticalAlignment = Alignment.Bottom) {
                                        Text(kmTexto(u.km).substringBefore(','), style = GType.headlineXl.copy(fontStyle = null, fontSize = 22.sp, lineHeight = 24.sp, fontWeight = FontWeight.Normal), color = Esc.Texto)
                                        Text(" km", style = GType.bodySm, color = Esc.Texto3)
                                    }
                                    if (u.suspendido) ChipEsc("Suspendido", Tono.Peligro) else ChipEsc("Activo", Tono.Menta)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/** "Último acceso hace 2 h · Android 1.0.2" o "Sin registro de acceso". */
internal fun textoAcceso(u: UsuarioAdmin, ahora: kotlinx.datetime.Instant): String {
    val cuando = haceCuanto(u.ultimoAcceso, ahora)
    if (cuando.isEmpty()) return "Sin registro de acceso"
    val app = listOf(com.gacelas.administracion.domain.etiquetaPlataforma(u.plataforma), u.versionApp.orEmpty()).filter { it.isNotBlank() }.joinToString(" ")
    return "Último acceso $cuando" + if (app.isNotEmpty()) " · $app" else ""
}

private fun visibles(vm: UsuariosAdminViewModel, todos: List<UsuarioAdmin>, f: FiltroUsuarios) =
    vm.filtrar(todos).filter { f.incluye(it) }

/** Perfil de la cuenta a pantalla completa, como en la app: cabecera con la foto, cifras, datos, rol y acciones abajo. */
@Composable
private fun PerfilUsuario(u: UsuarioAdmin, vm: UsuariosAdminViewModel, onCerrar: () -> Unit) {
    var confirmar by remember { mutableStateOf(false) }
    var editar by remember { mutableStateOf(false) }
    val mensaje by vm.mensaje.collectAsState()
    val ahora = LocalAhoraAdmin.current()
    MarcoAdmin(u.nombreVisible, onCerrar, mensaje, vm::limpiarMensaje, "Perfil") {
        Box(Modifier.fillMaxWidth().height(150.dp).clip(RoundedCornerShape(22.dp)).background(Brush.linearGradient(listOf(Color(0xFF7B1FA2), Color(0xFFD946EF)))).testTag("perfil-usuario")) {
            Box(Modifier.align(Alignment.Center)) { AvatarEsc(u.nombreVisible, tam = 84) }
            Box(Modifier.align(Alignment.TopEnd).padding(10.dp)) {
                if (u.suspendido) ChipEsc("Suspendida", Tono.Peligro) else ChipEsc("Activa", Tono.Menta)
            }
        }
        Text("@${u.username} · ${u.rol?.etiqueta ?: "Corredor"} · alta ${fecha(u.creadoEn)}", style = GType.bodyMd, color = Esc.Texto2)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            KpiEsc(cifra(u.carreras), "Carreras", Esc.Texto, Modifier.weight(1f))
            KpiEsc(kmTexto(u.km), "Km", Esc.Texto, Modifier.weight(1f))
        }
        TarjetaEsc {
            FilaDatoPerfil("Km por carrera", if (u.carreras > 0) kmTexto(u.km / u.carreras) else "-")
            FilaDatoPerfil("Plataforma", listOfNotNull(u.plataforma?.replaceFirstChar { it.uppercase() }, u.versionApp).joinToString(" ").ifBlank { "-" })
            Text(textoAcceso(u, ahora), style = GType.bodySm, color = Esc.Texto3)
            if (u.suspendido) Text("Suspendida desde ${fecha(u.suspendidoEn)}", style = GType.bodySm, color = Esc.Peligro)
        }
        Text("ROL", style = GType.labelMd.copy(fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 1.sp), color = Esc.Texto3)
        FiltrosEsc(listOf<RolAdmin?>(null, RolAdmin.Moderador, RolAdmin.Admin), u.rol, { it?.etiqueta ?: "Corredor" }, { r -> if (r != u.rol) vm.cambiarRol(u, r) })
        Row(Modifier.fillMaxWidth().padding(top = 6.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(
                "Editar perfil", style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Color.Black, textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                modifier = Modifier.weight(1f).clip(RoundedCornerShape(50)).background(Color.White).clickable(role = androidx.compose.ui.semantics.Role.Button) { editar = true }
                    .padding(vertical = 14.dp).testTag("admin-editar-perfil"),
            )
            Text(
                if (u.suspendido) "Reactivar" else "Suspender", style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold),
                color = if (u.suspendido) Esc.Menta else Esc.Peligro, textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                modifier = Modifier.weight(1f).clip(RoundedCornerShape(50)).border(androidx.compose.foundation.BorderStroke(1.dp, if (u.suspendido) Esc.Menta else Esc.Peligro), RoundedCornerShape(50))
                    .clickable(role = androidx.compose.ui.semantics.Role.Button) { confirmar = true }.padding(vertical = 14.dp).testTag("admin-suspender"),
            )
        }
    }
    if (editar) EditorPerfil(u, vm) { editar = false }
    if (confirmar) {
        Confirmar(
            if (u.suspendido) "Reactivar cuenta" else "Suspender cuenta",
            if (u.suspendido) "${u.nombreVisible} podrá volver a usar la app." else "${u.nombreVisible} no podrá entrar ni publicar hasta que lo reactives.",
            if (u.suspendido) "Reactivar" else "Suspender",
            { vm.suspender(u) }, { confirmar = false },
        )
    }
}

@Composable
private fun FilaDatoPerfil(titulo: String, valor: String) {
    Row(Modifier.fillMaxWidth()) {
        Text(titulo, style = GType.bodyMd, color = Esc.Texto2, modifier = Modifier.weight(1f))
        Text(valor, style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = Esc.Texto)
    }
}

// ---------- Moderacion ----------

private val tiposFiltro = listOf<String?>(null, "post", "usuario", "comentario", "evento", "incidente", "comunidad", "grupo")

@Composable
fun ModeracionAdmin(repo: AdminRepositorio, onSalir: () -> Unit, casoFoco: String? = null) {
    val vm = viewModel { ModeracionAdminViewModel(repo) }
    val carga by vm.estado.collectAsState()
    val estado by vm.filtroEstado.collectAsState()
    val tipo by vm.filtroTipo.collectAsState()
    val notas by vm.notas.collectAsState()
    val ocupado by vm.ocupado.collectAsState()
    val respuestas by vm.respuestas.collectAsState()
    var pendiente by remember { mutableStateOf<Pair<ReporteAdmin, AccionModeracion>?>(null) }
    var elegido by rememberSaveable { mutableStateOf(casoFoco) }
    Marco("Moderación", vm, onSalir, eyebrow = "Cola de reportes") {
        PestanasEsc(EstadoReporte.entries, estado, { it.etiqueta }, vm::elegirEstado)
        FiltrosEsc(tiposFiltro, tipo, { it?.let(::etiquetaTipo) ?: "Todos" }, vm::elegirTipo)
        SegunCarga(carga, vm::recargar, { it.isEmpty() }, "No hay casos ${estado.etiqueta.lowercase()}") { casos ->
            val siguiente = casos.siguienteCaso()
            val ahoraMs = LocalAhoraAdmin.current().toEpochMilliseconds()
            val pronto = casos.count {
                com.gacelas.administracion.domain.estadoSla(msDe(it.creadoEn), msDe(it.venceEn), ahoraMs, it.estado.abierto)
                    .let { e -> e is com.gacelas.administracion.domain.EstadoSla.Vencido || e is com.gacelas.administracion.domain.EstadoSla.PorVencer }
            }
            Text(
                "${casos.size} ${estado.etiqueta.lowercase()}" + (if (pronto > 0) " · $pronto ${if (pronto == 1) "vence" else "vencen"} pronto" else ""),
                style = GType.bodyMd, color = Esc.Texto2, modifier = Modifier.testTag("moderacion-resumen"),
            )
            if (siguiente != null) {
                // Boton grande con degradado, como "Tomar el siguiente" del admin movil de la web.
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(50))
                        .background(Brush.linearGradient(listOf(Color(0xFFA855F7), Color(0xFFD946EF))))
                        .clickable(enabled = !ocupado, role = androidx.compose.ui.semantics.Role.Button) { elegido = siguiente.id; vm.asignarmeSiguiente() }
                        .padding(vertical = 15.dp).testTag("asignarme-siguiente"),
                    horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Tomar el siguiente · ${idCorto(siguiente.id)}", style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Color.White)
                    Icon(Icons.AutoMirrored.Filled.ArrowForward, null, tint = Color.White, modifier = Modifier.padding(start = 6.dp).size(18.dp))
                }
            }
            val activo = casos.firstOrNull { it.id == elegido } ?: casos.first()
            casos.forEach { r ->
                CasoModeracion(
                    r, r.id == activo.id, notas[r.id].orEmpty(), ocupado, { elegido = r.id }, { vm.escribirNota(r.id, it) },
                    respuestas = respuestas, onRespuesta = { vm.usarRespuesta(r.id, it) }, onPrioridad = { vm.cambiarPrioridad(r, it) },
                ) { accion ->
                    if (accion.destructiva) pendiente = r to accion else vm.moderar(r, accion)
                }
            }
        }
    }
    pendiente?.let { (r, a) ->
        Confirmar(etiquetaAccion(a, r.tipo), "Se aplicará sobre \"${r.resumen}\" y quedará en el historial.", "Confirmar", { vm.moderar(r, a) }, { pendiente = null })
    }
}

@Composable
private fun CasoModeracion(
    r: ReporteAdmin, activo: Boolean, nota: String, ocupado: Boolean,
    onElegir: () -> Unit, onNota: (String) -> Unit,
    respuestas: List<com.gacelas.administracion.domain.RespuestaRapida> = emptyList(),
    onRespuesta: (com.gacelas.administracion.domain.RespuestaRapida) -> Unit = {},
    onPrioridad: (com.gacelas.administracion.domain.Prioridad) -> Unit = {},
    onAccion: (AccionModeracion) -> Unit,
) {
    val colorPrioridad = colorTono(tonoPrioridad(r.prioridad))
    TarjetaEsc(
        Modifier.testTag("admin-caso-${r.id}").drawWithContent {
            drawContent()
            // Franja del color de la prioridad, como la cola de la web (dentro de las esquinas redondas).
            val m = 16.dp.toPx()
            drawRect(colorPrioridad, topLeft = Offset(0f, m), size = androidx.compose.ui.geometry.Size(4.dp.toPx(), (size.height - 2 * m).coerceAtLeast(0f)))
        },
        borde = if (activo) Esc.Violeta.copy(alpha = 0.6f) else Esc.Borde,
        fondo = if (activo) Esc.CardAlta else Esc.Card,
        onClick = if (activo) null else onElegir,
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(idCorto(r.id), style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto3)
            ChipEsc(etiquetaTipo(r.tipo), Tono.Violeta)
            if (r.totalReportes > 1) ChipEsc("${r.totalReportes} reportes", Tono.Peligro)
            Box(Modifier.weight(1f))
            Text(haceCuanto(r.creadoEn, LocalAhoraAdmin.current()), style = GType.bodySm, color = Esc.Texto3)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) { ChipsSla(r) }
        Text(r.resumen.ifBlank { r.objetivoId }, style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto, maxLines = if (activo) 4 else 1)
        Text("Motivo: ${com.gacelas.administracion.domain.etiquetaMotivo(r.tipo, r.motivo)}", style = GType.bodySm, color = Esc.Texto2)
        if (!activo) return@TarjetaEsc
        if (r.detalle.isNotBlank()) Text(r.detalle, style = GType.bodyMd, color = Esc.Texto)
        Text("${r.reportante.ifBlank { "Anónimo" }} · ${fecha(r.creadoEn)}", style = GType.bodySm, color = Esc.Texto3)
        if (r.acciones.isNotEmpty()) {
            Text("Historial", style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Violeta)
            r.acciones.forEach { a ->
                Text("${a.moderador}: ${a.texto}${if (a.nota.isNotBlank()) " · ${a.nota}" else ""} (${fecha(a.fecha)})", style = GType.bodySm, color = Esc.Texto2)
            }
        }
        if (r.estado.abierto) SelectorPrioridad(r, ocupado, onPrioridad)
        RespuestasRapidasCaso(respuestas, onRespuesta)
        CampoTexto("Nota", nota, onNota, placeholder = "Nota para el historial y el reportante")
        accionesPermitidas(r, nota.isNotBlank()).forEach { a ->
            val tipo = when {
                a.destructiva -> TipoBoton.Peligro
                a == AccionModeracion.Nota || a == AccionModeracion.Descartado -> TipoBoton.Secundario
                a == AccionModeracion.EnRevision -> TipoBoton.Ok
                else -> TipoBoton.Primario
            }
            BotonEsc(etiquetaAccion(a, r.tipo), { onAccion(a) }, Modifier.fillMaxWidth(), tipo, enabled = !ocupado)
        }
    }
}

// ---------- Reportes (estadisticas) ----------

private val nombresEstadisticas = listOf(
    "usuarios_total" to "Usuarios totales", "usuarios_nuevos" to "Nuevos", "usuarios_activos" to "Activos",
    "carreras" to "Carreras", "km" to "Km", "eventos" to "Eventos", "inscripciones" to "Inscripciones", "reportes" to "Reportes",
)

@Composable
fun EstadisticasAdmin(repo: AdminRepositorio, onSalir: () -> Unit) {
    val vm = viewModel { EstadisticasAdminViewModel(repo) }
    val carga by vm.estado.collectAsState()
    val rango by vm.rango.collectAsState()
    val op = viewModel { OperacionAdminViewModel(repo) }
    val cargaOp by op.estado.collectAsState()
    val exportar = LocalExportarAdmin.current
    Marco("Reportes", vm, onSalir, eyebrow = "Estadísticas") {
        PestanasEsc(RangoEstadisticas.entries, rango, { it.etiqueta }, vm::elegir)
        SegunCarga(carga, vm::recargar, { it.totales.isEmpty() }, "Sin datos en el rango") { e ->
            Text("Del ${e.desde} al ${e.hasta}", style = GType.bodySm, color = Esc.Texto2)
            Mosaicos(nombresEstadisticas.map { (k, n) ->
                Triple(e.totales[k]?.let { if (k == "km") kmTexto(it) else cifra(it.toLong()) } ?: "0", n, if (k == "reportes") Esc.Peligro else Esc.Violeta)
            })
            if (exportar != null) {
                BotonEsc(
                    "Exportar CSV",
                    { exportar(nombreCsvEstadisticas(e), "text/csv", csvEstadisticas(e)) },
                    Modifier.fillMaxWidth().testTag("exportar-csv"), TipoBoton.Secundario,
                )
                Text("Serie por día del rango, el mismo archivo que exporta la web.", style = GType.bodySm, color = Esc.Texto3)
            }
        }
        SegunCarga(cargaOp, op::recargar) { d ->
            VersionesApp(d)
            ImportacionesEcu(d.importaciones)
        }
    }
}

// ---------- Ajustes ----------

@Composable
fun AjustesAdmin(repo: AdminRepositorio, onSalir: () -> Unit) {
    val vm = viewModel { AjustesAdminViewModel(repo) }
    val resp = viewModel { RespuestasAdminViewModel(repo) }
    val carga by vm.estado.collectAsState()
    val cargaResp by resp.estado.collectAsState()
    val ocupado by vm.ocupado.collectAsState()
    val ocupadoResp by resp.ocupado.collectAsState()
    val msgResp by resp.mensaje.collectAsState()
    val msgAjustes by vm.mensaje.collectAsState()
    MarcoAdmin("Ajustes", onSalir, msgAjustes ?: msgResp, { vm.limpiarMensaje(); resp.limpiarMensaje() }) {
        SegunCarga(carga, vm::recargar, { it.isEmpty() }, "No hay ajustes") { lista ->
            val version = lista.firstOrNull { it.clave == CLAVE_VERSION_MINIMA }
            var texto by remember(version) { mutableStateOf((version?.valor as? JsonPrimitive)?.contentOrNull.orEmpty()) }
            Etiqueta("Versión mínima de Android")
            TarjetaEsc {
                CampoTexto("Versión mínima", texto, { texto = it }, placeholder = "1.2.3", ayuda = "Las versiones anteriores deberán actualizar")
                BotonEsc("Guardar versión", { vm.guardarVersionMinima(texto) }, Modifier.fillMaxWidth())
            }
            Etiqueta("Interruptores")
            lista.filter { it.esInterruptor() }.forEach { a ->
                FilaInterruptor(Icons.Filled.Settings, etiquetaAjuste(a.clave), a.clave, a.activo(), { vm.alternar(a, it) })
            }
            AjustesSla(com.gacelas.administracion.domain.SlaHoras.desde(lista), ocupado, vm::guardarSla)
            val otros = lista.filter { !it.esInterruptor() && it.clave != CLAVE_VERSION_MINIMA && it.clave != com.gacelas.administracion.domain.CLAVE_SLA }
            if (otros.isNotEmpty()) {
                Etiqueta("Otros (solo lectura)")
                otros.forEach { Text("${it.clave}: ${it.valor}", style = GType.bodySm, color = Esc.Texto2) }
            }
        }
        SegunCarga(cargaResp, resp::recargar) { lista ->
            AjustesRespuestas(lista, ocupadoResp, resp::guardar, resp::borrar)
        }
    }
}

@Composable
private fun Etiqueta(texto: String) =
    Text(texto.uppercase(), style = GType.labelMd.copy(fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 1.sp), color = Esc.Texto3)

/** Clave de ajuste en frase: "registro_abierto" -> "Registro abierto". */
internal fun etiquetaAjuste(clave: String) = clave.replace('_', ' ').replaceFirstChar { it.uppercase() }

private fun AjusteApp.esInterruptor() = (valor as? JsonPrimitive)?.let { !it.isString && it.booleanOrNull != null } == true
private fun AjusteApp.activo() = (valor as? JsonPrimitive)?.booleanOrNull == true
