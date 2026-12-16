package com.gacelas.administracion.presentation

import kotlinx.coroutines.launch
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.gacelas.administracion.domain.AdminRepositorio
import com.gacelas.administracion.domain.ClubAdmin
import com.gacelas.administracion.domain.DIFICULTADES_RUTA
import com.gacelas.administracion.domain.ErroresAdmin
import com.gacelas.administracion.domain.EventoAdmin
import com.gacelas.administracion.domain.PaginaAdmin
import com.gacelas.administracion.domain.PerfilEditable
import com.gacelas.administracion.domain.RutaAdmin
import com.gacelas.administracion.domain.UsuarioAdmin
import com.gacelas.administracion.domain.coincideBusqueda
import com.gacelas.administracion.domain.paginar
import com.gacelas.administracion.domain.validarClub
import com.gacelas.administracion.domain.validarEvento
import com.gacelas.administracion.domain.validarPerfil
import com.gacelas.administracion.domain.validarRuta
import com.gacelas.ui.components.BotonChipC2
import com.gacelas.ui.components.BotonModalC2
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.DialogoC2
import com.gacelas.ui.components.PortadaC2
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.delay

/*
 * CRUD del panel en Android (paridad con apps/web/src/contexts/admin/ui/crud.tsx y editores.tsx):
 * busqueda sin tildes, paginacion, formularios que validan con los limites de las columnas,
 * eliminacion con confirmacion y "Deshacer" durante unos segundos, y archivo de rutas y clubes.
 */

/** Tiempo para deshacer una eliminacion antes de enviarla al servidor. */
internal const val MS_DESHACER = 5000L

/** Eliminacion pendiente: el elemento ya no se ve, pero no se borra hasta que pasa [MS_DESHACER]. */
internal data class Pendiente(val id: String, val texto: String, val accion: () -> Unit)

@Composable
internal fun BarraDeshacer(pendiente: Pendiente?, onDeshacer: () -> Unit, onVencer: () -> Unit) {
    if (pendiente == null) return
    LaunchedEffect(pendiente) {
        delay(MS_DESHACER)
        pendiente.accion()
        onVencer()
    }
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Esc.CardAlta).padding(horizontal = 14.dp, vertical = 8.dp).testTag("admin-deshacer"),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(pendiente.texto, style = GType.bodyMd, color = Esc.Texto, modifier = Modifier.weight(1f))
        BotonEsc("Deshacer", onDeshacer, tipo = TipoBoton.Secundario)
    }
}

/** Buscador y paginador comunes a las listas del CRUD. */
@Composable
internal fun <T> ListaCrud(
    lista: List<T>,
    busqueda: String,
    onBuscar: (String) -> Unit,
    placeholder: String,
    pagina: Int,
    onPagina: (Int) -> Unit,
    textoVacio: String,
    fila: @Composable (T) -> Unit,
) {
    CampoTexto("Buscar", busqueda, { onBuscar(it); onPagina(0) }, placeholder = placeholder)
    val p: PaginaAdmin<T> = paginar(lista, pagina)
    if (p.total == 0) Vacio(textoVacio) else p.items.forEach { fila(it) }
    if (p.paginas > 1) {
        Row(Modifier.fillMaxWidth().testTag("admin-paginador"), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            BotonEsc("Anterior", { onPagina(p.pagina - 1) }, Modifier.weight(1f), TipoBoton.Secundario, enabled = p.hayAnterior)
            Text("${p.pagina + 1} de ${p.paginas}", style = GType.labelLg, color = Esc.Texto2)
            BotonEsc("Siguiente", { onPagina(p.pagina + 1) }, Modifier.weight(1f), TipoBoton.Secundario, enabled = p.haySiguiente)
        }
    }
    Text("${p.total} en total", style = GType.bodySm, color = Esc.Texto3)
}

@Composable
private fun ErrorCampo(errores: ErroresAdmin, campo: String) {
    errores[campo]?.let { Text(it, style = GType.bodySm, color = Esc.Peligro, modifier = Modifier.testTag("error-${campo}")) }
}

@Composable
private fun Formulario(
    titulo: String,
    errores: ErroresAdmin,
    intentado: Boolean,
    onGuardar: () -> Unit,
    onCancelar: () -> Unit,
    contenido: @Composable ColumnScope.(ErroresAdmin) -> Unit,
) {
    val visibles = if (intentado) errores else emptyMap()
    DialogoC2(
        onDismissRequest = onCancelar,
        confirmButton = { BotonModalC2("Guardar", onGuardar, Modifier.testTag("admin-form-guardar")) },
        dismissButton = { BotonModalC2("Cancelar", onCancelar, secundario = true) },
        title = { Text(titulo) },
        text = {
            Column(Modifier.heightIn(max = 520.dp).verticalScroll(rememberScrollState()).testTag("admin-formulario"), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                contenido(visibles)
                if (visibles.isNotEmpty()) Text("Revisa los campos marcados.", style = GType.bodySm, color = Esc.Peligro)
            }
        },
    )
}

private fun numero(s: String) = s.replace(',', '.').trim().toDoubleOrNull()

// ---------- En vivo ----------

@Composable
fun EnVivoAdmin(repo: AdminRepositorio, onSalir: () -> Unit) {
    val esc = viewModel { EscenarioAdminViewModel(repo) }
    val cola = viewModel { PendientesAdminViewModel(repo) }
    val vivo by esc.estado.collectAsState()
    val pendientes by cola.estado.collectAsState()
    val refresco = LocalRefrescoAdminMs.current
    if (refresco > 0) {
        LaunchedEffect(esc) {
            while (true) {
                delay(refresco)
                esc.refrescar()
            }
        }
    }
    MarcoAdmin("SOS y en vivo", onSalir, eyebrow = "Operación") {
        SegunCarga(vivo, esc::recargar) { escenario ->
            val abiertos = (pendientes as? Carga.Listo)?.datos?.size?.toString() ?: "-"
            MapaVivo(escenario, abiertos)
            Leyenda()
            AlertasSos(escenario.sos)
        }
    }
}

// ---------- Rutas ----------

@Composable
fun RutasAdmin(repo: AdminRepositorio, onSalir: () -> Unit) {
    val vm = viewModel { RutasAdminViewModel(repo) }
    val carga by vm.estado.collectAsState()
    val mensaje by vm.mensaje.collectAsState()
    var busqueda by rememberSaveable { mutableStateOf("") }
    var pagina by rememberSaveable { mutableIntStateOf(0) }
    var editando by remember { mutableStateOf<RutaAdmin?>(null) }
    var confirmar by remember { mutableStateOf<RutaAdmin?>(null) }
    var pendiente by remember { mutableStateOf<Pendiente?>(null) }
    MarcoAdmin("Rutas", onSalir, mensaje, vm::limpiarMensaje, "Comunidad") {
        BotonEsc("Nueva ruta", { editando = RutaAdmin("", "", 0.0, DIFICULTADES_RUTA.first()) }, Modifier.fillMaxWidth().testTag("admin-nueva-ruta"))
        BarraDeshacer(pendiente, { pendiente = null }, { pendiente = null })
        SegunCarga(carga, vm::recargar) { todas ->
            val lista = todas.filter { it.id != pendiente?.id && coincideBusqueda(busqueda, it.nombre, it.dificultad, it.descripcion) }
            ListaCrud(lista, busqueda, { busqueda = it }, "Nombre o dificultad", pagina, { pagina = it }, "No hay rutas con ese criterio") { r ->
                TarjetaEsc(Modifier.testTag("admin-ruta-${r.id}")) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(r.nombre, style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto, modifier = Modifier.weight(1f))
                        if (!r.publica) ChipEsc("Archivada", Tono.Neutro)
                        if (r.dificultad.isNotBlank()) ChipEsc(r.dificultad, Tono.Violeta)
                    }
                    Text("${kmTexto(r.distanciaKm)} km · ${r.desnivelM} m de desnivel", style = GType.bodySm, color = Esc.Texto2)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        BotonEsc("Editar", { editando = r }, Modifier.weight(1f), TipoBoton.Secundario)
                        BotonEsc(if (r.publica) "Archivar" else "Restaurar", { vm.archivar(r) }, Modifier.weight(1f), TipoBoton.Secundario)
                        BotonEsc("Eliminar", { confirmar = r }, Modifier.weight(1f), TipoBoton.Secundario)
                    }
                }
            }
        }
    }
    editando?.let { inicial -> EditorRuta(inicial, { vm.guardar(it); editando = null }, { editando = null }) }
    confirmar?.let { r ->
        Confirmar("Eliminar ruta", "Se eliminará \"${r.nombre}\" para todos. Podrás deshacerlo unos segundos.", "Eliminar", {
            pendiente = Pendiente(r.id, "Ruta eliminada") { vm.borrar(r) }
            confirmar = null
        }) { confirmar = null }
    }
}

@Composable
private fun EditorRuta(inicial: RutaAdmin, onGuardar: (RutaAdmin) -> Unit, onCancelar: () -> Unit) {
    var nombre by remember { mutableStateOf(inicial.nombre) }
    var distancia by remember { mutableStateOf(if (inicial.distanciaKm > 0) kmTexto(inicial.distanciaKm) else "") }
    var desnivel by remember { mutableStateOf(inicial.desnivelM.toString()) }
    var dificultad by remember { mutableStateOf(inicial.dificultad) }
    var descripcion by remember { mutableStateOf(inicial.descripcion) }
    var intentado by remember { mutableStateOf(false) }
    val ruta = inicial.copy(
        nombre = nombre, distanciaKm = numero(distancia) ?: 0.0, desnivelM = desnivel.trim().toIntOrNull() ?: -1,
        dificultad = dificultad, descripcion = descripcion,
    )
    val errores = validarRuta(ruta)
    Formulario(if (inicial.id.isBlank()) "Nueva ruta" else "Editar ruta", errores, intentado, {
        intentado = true
        if (errores.isEmpty()) onGuardar(ruta)
    }, onCancelar) { e ->
        CampoTexto("Nombre", nombre, { nombre = it })
        ErrorCampo(e, "nombre")
        CampoTexto("Distancia en km", distancia, { distancia = it }, tipo = KeyboardType.Decimal)
        ErrorCampo(e, "distancia")
        CampoTexto("Desnivel en m", desnivel, { desnivel = it }, tipo = KeyboardType.Number)
        ErrorCampo(e, "desnivel")
        Text("Dificultad", style = GType.labelLg, color = Esc.Texto2)
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            DIFICULTADES_RUTA.forEach { d -> BotonChipC2(d, { dificultad = d }, activo = d == dificultad) }
        }
        ErrorCampo(e, "dificultad")
        CampoTexto("Descripción", descripcion, { descripcion = it }, lineas = 3)
        ErrorCampo(e, "descripcion")
    }
}

// ---------- Eventos ----------

@Composable
fun EventosAdmin(repo: AdminRepositorio, onSalir: () -> Unit) {
    val vm = viewModel { EventosAdminViewModel(repo) }
    val carga by vm.estado.collectAsState()
    val mensaje by vm.mensaje.collectAsState()
    var busqueda by rememberSaveable { mutableStateOf("") }
    var pagina by rememberSaveable { mutableIntStateOf(0) }
    var editando by remember { mutableStateOf<EventoAdmin?>(null) }
    var viendoComprobantes by rememberSaveable { mutableStateOf(false) }
    if (viendoComprobantes) return ComprobantesAdmin(repo) { viendoComprobantes = false }
    MarcoAdmin("Eventos", onSalir, mensaje, vm::limpiarMensaje, "Comunidad") {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            BotonEsc("Nuevo evento", { editando = EventoAdmin(null, "") }, Modifier.weight(1f).testTag("admin-nuevo-evento"))
            BotonEsc("Comprobantes", { viendoComprobantes = true }, Modifier.weight(1f).testTag("admin-comprobantes"), TipoBoton.Secundario)
        }
        SegunCarga(carga, vm::recargar) { todos ->
            val ahora = LocalAhoraAdmin.current()
            val lista = ordenarEventos(todos, ahora).filter { coincideBusqueda(busqueda, it.titulo, it.lugar) }
            ListaCrud(lista, busqueda, { busqueda = it }, "Título o lugar", pagina, { pagina = it }, "No hay eventos con ese criterio") { e ->
                TarjetaEsc(Modifier.testTag("admin-evento-${e.id}")) {
                    // Flyer: la portada con velo claro y los estados encima.
                    PortadaC2(e.portadaUrl, e.titulo, alto = 120.dp) {
                        Row(Modifier.align(Alignment.BottomStart).padding(10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            ChipEsc(if (e.publicado) "Publicado" else "Borrador", if (e.publicado) Tono.Menta else Tono.Neutro)
                            ChipEsc(if (e.esPagado) precioAdmin(e.precio, e.moneda) else "Gratis", if (e.esPagado) Tono.Ambar else Tono.Cielo)
                            if (eventoPasado(e, ahora)) ChipEsc("Finalizado", Tono.Neutro)
                        }
                    }
                    Text(e.titulo, style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto)
                    Text("${fechaHoraLocal(e.iniciaEn)} · ${e.lugar} · ${kmTexto(e.distanciaKm)} km", style = GType.bodySm, color = Esc.Texto2)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        BotonEsc(if (e.publicado) "Despublicar" else "Publicar", { vm.publicar(e) }, Modifier.weight(1f), TipoBoton.Secundario)
                        BotonEsc("Editar", { editando = e }, Modifier.weight(1f), TipoBoton.Secundario)
                    }
                }
            }
        }
    }
    editando?.let { e -> EditorEvento(e, { vm.guardar(it); editando = null }, { editando = null }) }
}

@Composable
private fun EditorEvento(inicial: EventoAdmin, onGuardar: (EventoAdmin) -> Unit, onCancelar: () -> Unit) {
    var titulo by remember { mutableStateOf(inicial.titulo) }
    var descripcion by remember { mutableStateOf(inicial.descripcion) }
    var inicio by remember { mutableStateOf(entradaEvento(inicial.iniciaEn)) }
    var lugar by remember { mutableStateOf(inicial.lugar) }
    var distancia by remember { mutableStateOf(if (inicial.distanciaKm > 0) kmTexto(inicial.distanciaKm) else "") }
    var pagado by remember { mutableStateOf(inicial.esPagado) }
    var precio by remember { mutableStateOf(inicial.precio?.let { kmTexto(it) } ?: "") }
    var moneda by remember { mutableStateOf(inicial.moneda) }
    var instrucciones by remember { mutableStateOf(inicial.pagoInstrucciones) }
    var banco by remember { mutableStateOf(inicial.pagoBanco) }
    var tipoCuenta by remember { mutableStateOf(inicial.pagoTipoCuenta) }
    var numeroCuenta by remember { mutableStateOf(inicial.pagoNumeroCuenta) }
    var titular by remember { mutableStateOf(inicial.pagoTitular) }
    var identificacion by remember { mutableStateOf(inicial.pagoIdentificacion) }
    var intentado by remember { mutableStateOf(false) }
    val evento = inicial.copy(
        esPagado = pagado, precio = if (pagado) numero(precio) else null, moneda = moneda.trim().uppercase().ifBlank { "USD" },
        pagoInstrucciones = if (pagado) instrucciones else "",
        pagoBanco = if (pagado) banco else "", pagoTipoCuenta = if (pagado) tipoCuenta else "",
        pagoNumeroCuenta = if (pagado) numeroCuenta else "", pagoTitular = if (pagado) titular else "",
        pagoIdentificacion = if (pagado) identificacion else "",
        titulo = titulo, descripcion = descripcion, lugar = lugar,
        iniciaEn = inicio.trim().ifBlank { null }?.let { if (it.length == 16) "${it}:00-05:00" else it },
        distanciaKm = numero(distancia) ?: if (distancia.isBlank()) 0.0 else -1.0,
    )
    val errores = validarEvento(evento)
    Formulario(if (inicial.id == null) "Nuevo evento" else "Editar evento", errores, intentado, {
        intentado = true
        if (errores.isEmpty()) onGuardar(evento)
    }, onCancelar) { e ->
        CampoTexto("Título", titulo, { titulo = it })
        ErrorCampo(e, "titulo")
        CampoTexto("Descripción", descripcion, { descripcion = it }, lineas = 3)
        ErrorCampo(e, "descripcion")
        CampoTexto("Inicio", inicio, { inicio = it }, placeholder = "2026-11-15T07:00", ayuda = "Fecha y hora de Ecuador (AAAA-MM-DDTHH:MM)")
        ErrorCampo(e, "inicio")
        CampoTexto("Lugar", lugar, { lugar = it })
        ErrorCampo(e, "lugar")
        CampoTexto("Distancia (km)", distancia, { distancia = it }, tipo = KeyboardType.Decimal)
        ErrorCampo(e, "distancia")
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Evento pagado", style = GType.bodyMd, color = Esc.Texto, modifier = Modifier.weight(1f))
            androidx.compose.material3.Switch(pagado, { pagado = it }, Modifier.testTag("admin-evento-pagado"))
        }
        if (pagado) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(Modifier.weight(2f)) { CampoTexto("Precio", precio, { precio = it }, tipo = KeyboardType.Decimal) }
                Box(Modifier.weight(1f)) { CampoTexto("Moneda", moneda, { moneda = it.take(3).uppercase() }) }
            }
            ErrorCampo(e, "precio")
            ErrorCampo(e, "moneda")
            Text("Cuenta para transferir", style = GType.labelLg, color = Esc.Texto)
            CampoTexto("Banco", banco, { banco = it.take(80) }, placeholder = "Banco de Loja")
            ErrorCampo(e, "banco")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically, modifier = Modifier.testTag("admin-tipo-cuenta")) {
                Text("Tipo", style = GType.bodyMd, color = Esc.Texto, modifier = Modifier.weight(1f))
                listOf("ahorros" to "Ahorros", "corriente" to "Corriente").forEach { (k, t) ->
                    androidx.compose.material3.FilterChip(tipoCuenta == k, { tipoCuenta = if (tipoCuenta == k) "" else k }, { Text(t) })
                }
            }
            CampoTexto("Número de cuenta", numeroCuenta, { numeroCuenta = it.take(30) }, tipo = KeyboardType.Number)
            ErrorCampo(e, "numeroCuenta")
            CampoTexto("A nombre de", titular, { titular = it.take(120) })
            ErrorCampo(e, "titular")
            CampoTexto("Cédula o RUC", identificacion, { identificacion = it.take(13) }, tipo = KeyboardType.Number)
            ErrorCampo(e, "identificacion")
            CampoTexto("Notas para pagar (opcional)", instrucciones, { instrucciones = it.take(1000) }, lineas = 2, placeholder = "Por ejemplo: pon tu nombre en la descripción")
            ErrorCampo(e, "instrucciones")
        }
    }
}

// ---------- Clubes ----------

@Composable
fun ClubesAdmin(repo: AdminRepositorio, onSalir: () -> Unit) {
    val vm = viewModel { ClubesAdminViewModel(repo) }
    val carga by vm.estado.collectAsState()
    val mensaje by vm.mensaje.collectAsState()
    var busqueda by rememberSaveable { mutableStateOf("") }
    var pagina by rememberSaveable { mutableIntStateOf(0) }
    var editando by remember { mutableStateOf<ClubAdmin?>(null) }
    var confirmar by remember { mutableStateOf<ClubAdmin?>(null) }
    var pendiente by remember { mutableStateOf<Pendiente?>(null) }
    MarcoAdmin("Clubes", onSalir, mensaje, vm::limpiarMensaje, "Comunidad") {
        BotonEsc("Nuevo club", { editando = ClubAdmin("", "", "") }, Modifier.fillMaxWidth().testTag("admin-nuevo-club"))
        BarraDeshacer(pendiente, { pendiente = null }, { pendiente = null })
        SegunCarga(carga, vm::recargar) { todos ->
            val lista = todos.filter { it.id != pendiente?.id && coincideBusqueda(busqueda, it.nombre, it.descripcion, it.ciudad, it.ubicacion) }
            ListaCrud(lista, busqueda, { busqueda = it }, "Nombre, zona o ciudad", pagina, { pagina = it }, "No hay clubes con ese criterio") { c ->
                TarjetaEsc(Modifier.testTag("admin-club-${c.id}")) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(c.nombre, style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto, modifier = Modifier.weight(1f))
                        if (c.archivado) ChipEsc("Archivado", Tono.Neutro) else ChipEsc("Activo", Tono.Menta)
                    }
                    if (c.descripcion.isNotBlank()) Text(c.descripcion, style = GType.bodySm, color = Esc.Texto2, maxLines = 2)
                    val donde = listOf(c.ubicacion, c.ciudad).filter { it.isNotBlank() }.joinToString(" · ")
                    if (donde.isNotBlank()) Text(donde, style = GType.bodySm, color = Esc.Texto3)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        BotonEsc("Editar", { editando = c }, Modifier.weight(1f), TipoBoton.Secundario)
                        BotonEsc(if (c.archivado) "Restaurar" else "Archivar", { vm.archivar(c) }, Modifier.weight(1f), TipoBoton.Secundario)
                        BotonEsc("Eliminar", { confirmar = c }, Modifier.weight(1f), TipoBoton.Secundario)
                    }
                }
            }
        }
    }
    editando?.let { inicial -> EditorClub(inicial, { vm.guardar(it); editando = null }, { editando = null }) }
    confirmar?.let { c ->
        Confirmar("Eliminar club", "Se eliminará \"${c.nombre}\" y sus miembros dejarán de verlo. Podrás deshacerlo unos segundos.", "Eliminar", {
            pendiente = Pendiente(c.id, "Club eliminado") { vm.borrar(c) }
            confirmar = null
        }) { confirmar = null }
    }
}

@Composable
private fun EditorClub(inicial: ClubAdmin, onGuardar: (ClubAdmin) -> Unit, onCancelar: () -> Unit) {
    var nombre by remember { mutableStateOf(inicial.nombre) }
    var descripcion by remember { mutableStateOf(inicial.descripcion) }
    var ciudad by remember { mutableStateOf(inicial.ciudad) }
    var zona by remember { mutableStateOf(inicial.ubicacion) }
    var encuentro by remember { mutableStateOf(inicial.puntoEncuentro) }
    var frase by remember { mutableStateOf(inicial.frase) }
    var enlace by remember { mutableStateOf(inicial.enlace) }
    var intentado by remember { mutableStateOf(false) }
    val club = inicial.copy(nombre = nombre, descripcion = descripcion, ciudad = ciudad, ubicacion = zona, puntoEncuentro = encuentro, frase = frase, enlace = enlace)
    val errores = validarClub(club)
    Formulario(if (inicial.id.isBlank()) "Nuevo club" else "Editar club", errores, intentado, {
        intentado = true
        if (errores.isEmpty()) onGuardar(club)
    }, onCancelar) { e ->
        CampoTexto("Nombre", nombre, { nombre = it })
        ErrorCampo(e, "nombre")
        CampoTexto("Descripción", descripcion, { descripcion = it }, lineas = 3)
        ErrorCampo(e, "descripcion")
        CampoTexto("Ciudad", ciudad, { ciudad = it })
        ErrorCampo(e, "ciudad")
        CampoTexto("Zona", zona, { zona = it })
        ErrorCampo(e, "ubicacion")
        CampoTexto("Punto de encuentro", encuentro, { encuentro = it })
        ErrorCampo(e, "encuentro")
        CampoTexto("Frase del club", frase, { frase = it.take(120) }, placeholder = "Corremos juntos cada amanecer")
        CampoTexto("Enlace (web o Instagram)", enlace, { enlace = it.take(300) }, placeholder = "https://instagram.com/club")
    }
}

// ---------- Perfil (Usuarios) ----------

@Composable
internal fun EditorPerfil(u: UsuarioAdmin, vm: UsuariosAdminViewModel, onCerrar: () -> Unit) {
    var inicial by remember(u.id) { mutableStateOf<PerfilEditable?>(null) }
    var error by remember(u.id) { mutableStateOf<String?>(null) }
    LaunchedEffect(u.id) {
        try { inicial = vm.perfil(u.id) } catch (e: kotlinx.coroutines.CancellationException) { throw e } catch (e: Exception) { error = e.message ?: "No se pudo leer el perfil." }
    }
    val p = inicial
    if (p == null) {
        DialogoC2(
            onDismissRequest = onCerrar,
            confirmButton = { BotonModalC2("Cerrar", onCerrar, secundario = true) },
            title = { Text("Editar perfil") },
            text = { Text(error ?: "Cargando perfil...") },
        )
        return
    }
    var username by remember(p) { mutableStateOf(p.username) }
    var nombre by remember(p) { mutableStateOf(p.nombre) }
    var bio by remember(p) { mutableStateOf(p.bio) }
    var ubicacion by remember(p) { mutableStateOf(p.ubicacion) }
    var intentado by remember(p) { mutableStateOf(false) }
    val editado = PerfilEditable(username, nombre, bio, ubicacion)
    val errores = validarPerfil(editado)
    Formulario("Editar perfil", errores, intentado, {
        intentado = true
        if (errores.isEmpty()) { vm.editarPerfil(u, editado); onCerrar() }
    }, onCerrar) { e ->
        CampoTexto("Nombre de usuario", username, { username = it.lowercase() })
        ErrorCampo(e, "username")
        CampoTexto("Nombre completo", nombre, { nombre = it })
        ErrorCampo(e, "nombre")
        CampoTexto("Biografía", bio, { bio = it }, lineas = 3)
        ErrorCampo(e, "bio")
        CampoTexto("Ubicación", ubicacion, { ubicacion = it })
        ErrorCampo(e, "ubicacion")
    }
}

/** Color del punto de la barra de secciones cuando hay pendientes. */
internal val RojoInsignia = Color(0xFFEF4444)


internal fun precioAdmin(precio: Double?, moneda: String): String {
    val c = kotlin.math.round((precio ?: 0.0) * 100).toLong()
    return (if (moneda == "USD") "$" else moneda + " ") + (c / 100) + "." + (c % 100).toString().padStart(2, '0')
}

/**
 * Revision de comprobantes de pago (admin_comprobantes y admin_revisar_comprobante, 058): filtro por
 * estado, ver el archivo con URL firmada, aprobar o rechazar con motivo.
 */
@Composable
internal fun ComprobantesAdmin(repo: AdminRepositorio, onVolver: () -> Unit) {
    var estado by rememberSaveable { mutableStateOf<String?>("pendiente") }
    var lista by remember { mutableStateOf<List<com.gacelas.administracion.domain.ComprobanteAdmin>?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var mensaje by remember { mutableStateOf<String?>(null) }
    var recarga by remember { mutableIntStateOf(0) }
    var rechazando by remember { mutableStateOf<com.gacelas.administracion.domain.ComprobanteAdmin?>(null) }
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    val abrir = androidx.compose.ui.platform.LocalUriHandler.current
    androidx.compose.runtime.LaunchedEffect(estado, recarga) {
        lista = null
        error = null
        try { lista = repo.comprobantes(estado) } catch (e: kotlinx.coroutines.CancellationException) { throw e } catch (e: Exception) { error = e.message ?: "No se pudo cargar" }
    }
    fun revisar(c: com.gacelas.administracion.domain.ComprobanteAdmin, aprobar: Boolean, motivo: String?) {
        scope.launch {
            try {
                val r = repo.revisarComprobante(c.id, aprobar, motivo)
                mensaje = when (r) { "going" -> "Pago aprobado: inscrito"; "waitlist" -> "Pago aprobado: en lista de espera"; else -> if (aprobar) "Pago aprobado" else "Comprobante rechazado" }
                recarga++
            } catch (e: kotlinx.coroutines.CancellationException) { throw e } catch (e: Exception) { mensaje = e.message ?: "No se pudo revisar" }
        }
    }
    MarcoAdmin("Comprobantes de pago", onVolver, mensaje, { mensaje = null }, "Eventos") {
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("pendiente" to "Pendientes", "aprobado" to "Aprobados", "rechazado" to "Rechazados", null to "Todos").forEach { (k, t) ->
                BotonEsc(t, { estado = k }, Modifier.testTag("comprobantes-" + (k ?: "todos")), if (estado == k) TipoBoton.Primario else TipoBoton.Secundario)
            }
        }
        val l = lista
        when {
            error != null -> Text(error.orEmpty(), style = GType.bodyMd, color = Esc.Texto2)
            l == null -> Text("Cargando comprobantes...", style = GType.bodyMd, color = Esc.Texto2)
            l.isEmpty() -> Text("No hay comprobantes en este estado.", style = GType.bodyMd, color = Esc.Texto2, modifier = Modifier.testTag("comprobantes-vacio"))
            else -> l.forEach { c ->
                TarjetaEsc(Modifier.testTag("comprobante-" + c.id)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(c.evento, style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto, modifier = Modifier.weight(1f))
                        ChipEsc(
                            when (c.estado) { "aprobado" -> "Aprobado"; "rechazado" -> "Rechazado"; else -> "Pendiente" },
                            when (c.estado) { "aprobado" -> Tono.Menta; "rechazado" -> Tono.Peligro; else -> Tono.Ambar },
                        )
                    }
                    Text((c.nombre.ifBlank { c.usuario }) + (if (c.usuario.isNotBlank()) " · @" + c.usuario else ""), style = GType.bodySm, color = Esc.Texto2)
                    Text(
                        "Precio " + precioAdmin(c.precio, c.moneda) + " · declarado " + (c.monto?.let { precioAdmin(it, c.moneda) } ?: "sin monto") +
                            (c.referencia?.takeIf { it.isNotBlank() }?.let { " · ref. " + it } ?: ""),
                        style = GType.bodySm, color = Esc.Texto2,
                    )
                    c.motivo?.takeIf { it.isNotBlank() }?.let { Text("Motivo: " + it, style = GType.bodySm, color = Esc.Texto3) }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        BotonEsc("Ver archivo", {
                            scope.launch { repo.urlComprobante(c.path)?.let { runCatching { abrir.openUri(it) } } ?: run { mensaje = "No se pudo abrir el comprobante" } }
                        }, Modifier.weight(1f), TipoBoton.Secundario)
                        if (c.estado == "pendiente") {
                            BotonEsc("Aprobar", { revisar(c, true, null) }, Modifier.weight(1f).testTag("aprobar-" + c.id), TipoBoton.Ok)
                            BotonEsc("Rechazar", { rechazando = c }, Modifier.weight(1f).testTag("rechazar-" + c.id), TipoBoton.Peligro)
                        }
                    }
                }
            }
        }
    }
    rechazando?.let { c ->
        var motivo by remember(c.id) { mutableStateOf("") }
        Formulario("Rechazar comprobante", emptyMap(), false, { rechazando = null; revisar(c, false, motivo) }, { rechazando = null }) {
            Text("El corredor recibirá una notificación con el motivo y podrá enviar otro comprobante.", style = GType.bodySm, color = Esc.Texto2)
            CampoTexto("Motivo", motivo, { motivo = it.take(300) }, lineas = 3, placeholder = "El monto no coincide con el precio")
        }
    }
}
