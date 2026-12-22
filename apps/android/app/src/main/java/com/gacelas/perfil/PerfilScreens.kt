package com.gacelas.perfil

import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Remove
import androidx.compose.ui.unit.sp
import com.gacelas.ui.movimiento.entradaLista
import androidx.compose.foundation.horizontalScroll
import androidx.compose.material.icons.filled.DirectionsWalk
import androidx.compose.material.icons.filled.Checkroom
import androidx.compose.material.icons.filled.Face
import androidx.compose.material.icons.filled.BarChart
import com.gacelas.ui.components.TarjetaRacha
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import com.gacelas.identidad.domain.modelo.ConfigAvatar
import com.gacelas.actividad.domain.reglas.Estadisticas
import com.gacelas.actividad.domain.reglas.EstadisticasPerfil
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearHms
import com.gacelas.tracking.formatearMs
import com.gacelas.tracking.formatearRitmo
import com.gacelas.ui.ajustesState
import com.gacelas.ui.aviso
import com.gacelas.ui.carrerasState
import com.gacelas.ui.components.BotonPrimario
import com.gacelas.ui.contenedor
import com.gacelas.ui.sesionState
import kotlinx.coroutines.launch
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.ui.platform.testTag
import androidx.compose.foundation.layout.Arrangement
import kotlinx.coroutines.flow.first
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.DirectionsRun
import androidx.compose.material.icons.automirrored.filled.TrendingUp
import androidx.compose.material.icons.filled.ViewInAr
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Headphones
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.SelfImprovement
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Straighten
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.Watch
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.gacelas.data.mock.MockData
import com.gacelas.ui.components.AvatarCirculo
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.EncabezadoAtras
import com.gacelas.ui.components.EtiquetaGrupo
import com.gacelas.ui.components.FilaAjuste
import com.gacelas.ui.components.FilaInterruptor
import com.gacelas.ui.components.Metrica
import com.gacelas.ui.components.Pantalla
import com.gacelas.ui.components.Pastilla
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.gacelas.ui.three.ClipCorredor
import com.gacelas.ui.three.Runner3D
import io.github.sceneview.math.Position

/** Foto de perfil guardada en el dispositivo o avatar con degradado. */
@Composable
fun FotoPerfil(path: String?, tamano: androidx.compose.ui.unit.Dp) {
    // Coil la decodifica fuera del hilo principal y al tamano del circulo (antes, archivo completo en el hilo de UI).
    val archivo = remember(path) { path?.let(::File)?.takeIf { it.exists() } }
    if (archivo != null) {
        coil3.compose.AsyncImage(archivo, "Foto de perfil", Modifier.size(tamano).clip(CircleShape), contentScale = ContentScale.Crop)
    } else {
        AvatarCirculo(tamano, 0)
    }
}

@Composable
fun PerfilScreen(onEditar: () -> Unit, onAvatar: () -> Unit, onAjustes: () -> Unit, onCarrera: (String) -> Unit = {}, onReportes: () -> Unit = {}, onLogros: () -> Unit = {}, onCorrer: () -> Unit = {}, onComparar: () -> Unit = {}) {
    val perfil by sesionState()
    val carreras by carrerasState()
    val ajustes by ajustesState()
    val m = ajustes.unidadesMetricas
    val social by com.gacelas.ui.socialState()
    val hist = remember(carreras) { EstadisticasPerfil.historico(carreras) }
    val meses = remember(carreras) { EstadisticasPerfil.kmMensual(carreras, System.currentTimeMillis()) }
    val pendientes by com.gacelas.ui.carrerasPendientesState()
    // Primer valor de la sesion y del historial (DataStore o Supabase): esqueleto mientras tanto.
    val cont = com.gacelas.ui.contenedor()
    val sesionLista by androidx.compose.runtime.produceState(false) { runCatching { kotlinx.coroutines.withTimeoutOrNull(5_000) { cont.auth.sesion.first() } }; value = true }
    val historialListo by androidx.compose.runtime.produceState(false) { runCatching { kotlinx.coroutines.withTimeoutOrNull(5_000) { cont.carreras.carreras.first() } }; value = true }
    // Ruta que seguiste en cada carrera (route_runs) y las rutas, para poner su foto en la tarjeta.
    val explorar = cont.explorar
    val sinCorridas = remember { kotlinx.coroutines.flow.MutableStateFlow(emptyMap<String, String>()) }
    val sinRutas = remember { kotlinx.coroutines.flow.MutableStateFlow<List<com.gacelas.rutas.domain.modelo.Ruta>?>(null) }
    val corridas by (explorar?.corridas ?: sinCorridas).collectAsState()
    val rutas by (explorar?.rutas ?: sinRutas).collectAsState()
    val racha = com.gacelas.ui.rachaState()
    var verRacha by rememberSaveable { mutableStateOf(false) }
    var verTarjeta by rememberSaveable { mutableStateOf(false) }
    var pestana by rememberSaveable { mutableIntStateOf(0) }
    Pantalla {
        if (!sesionLista) {
            com.gacelas.ui.components.BloqueEsqueleto(Modifier.fillMaxWidth(), alto = 176.dp, ancho = 1f, forma = RoundedCornerShape(22.dp))
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                com.gacelas.ui.components.BloqueEsqueleto(Modifier.size(80.dp), alto = 80.dp, ancho = 0.22f, forma = CircleShape)
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    com.gacelas.ui.components.BloqueEsqueleto(alto = 22.dp, ancho = 0.7f)
                    com.gacelas.ui.components.BloqueEsqueleto(alto = 12.dp, ancho = 0.5f)
                }
            }
        } else {
            CabeceraPerfilC3(
                nombre = perfil?.nombre, usuario = perfil?.username, ubicacion = perfil?.ubicacion, bio = perfil?.bio, fotoPath = perfil?.fotoPath,
                carreras = carreras, seguidores = social.seguidores, siguiendo = social.siguiendo, m = m,
                onEditar = onEditar, onAvatar = onAvatar, onAjustes = onAjustes, onQr = { verTarjeta = true }, onReportes = onReportes,
            )
        }
        com.gacelas.ui.AvisoCarrerasPendientes()
        SemanaPerfilC3(carreras, ajustes.metaKmSemana, racha, m, onRacha = { verRacha = true })
        if (historialListo) RecordsCarruselPerfil(carreras, m)
        PestanasPerfil(pestana) { pestana = it }
        when (pestana) {
            0 -> {
                if (historialListo) ResumenPeriodoPerfil(carreras, m)
                else {
                    com.gacelas.ui.components.EsqueletoMetricas()
                    com.gacelas.ui.components.EsqueletoTarjetas(2, etiqueta = "Cargando estadísticas")
                }
                TarjetaRacha(racha, carreras, onClick = { verRacha = true })
                EstadisticasHistoricas(hist, m)
                KilometrajeMensual(meses, m)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Últimas carreras", style = GType.titleMd, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
                    if (carreras.size > 5) Text(
                        "Ver las ${carreras.size}", style = GType.labelLg, color = GColors.C2Violeta,
                        modifier = Modifier.clip(RoundedCornerShape(50)).clickable { pestana = 1 }.padding(horizontal = 8.dp, vertical = 4.dp).testTag("ver-todas-carreras"),
                    )
                }
                if (carreras.isEmpty()) {
                    Tarjeta { Text("Todavía no guardas carreras. Toca el botón Correr para grabar la primera.", style = GType.bodyMd, color = GColors.TextSecondary) }
                }
                carreras.sortedByDescending { it.inicioMs }.take(5).forEachIndexed { indice, c ->
                    Box(Modifier.entradaLista(indice)) { FilaCarreraC3(c, c.id in pendientes, m) { onCarrera(c.id) } }
                }
                com.gacelas.social.ListaLogros(carreras, onVerTodos = { pestana = 2 })
            }
            1 -> CarrerasPestanaC3(carreras, pendientes, m, corridas, rutas.orEmpty(), onCarrera, onComparar)
            else -> com.gacelas.social.LogrosPestanaPerfil(carreras)
        }
        if (verTarjeta) perfil?.let { p ->
            TarjetaQrDialogo(
                p.nombre.ifBlank { p.username }, p.username,
                listOf(Unidades.texto(hist.km, m, 0) to Unidades.etiquetaDistancia(m), "${carreras.size}" to "carreras", "${social.seguidores}" to "seguidores"),
                onCerrar = { verTarjeta = false },
            )
        }
        if (verRacha) com.gacelas.ui.components.HojaRachaC2(racha, carreras, onCerrar = { verRacha = false }) { verRacha = false; onCorrer() }
    }
}

@Composable
private fun FilaEstadistica(icono: ImageVector, etiqueta: String, valor: String) {
    Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        Icon(icono, null, tint = GColors.Primary500, modifier = Modifier.size(20.dp))
        Text("  $etiqueta", style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.weight(1f))
        Text(valor, style = GType.labelLg, color = GColors.TextPrimary)
    }
}

@Composable
fun EditarPerfilScreen(onAtras: () -> Unit, onGuardar: () -> Unit, onAvatar: () -> Unit = {}) {
    val c = contenedor()
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val perfil by sesionState()
    val p = perfil
    if (p == null) {
        Column(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo)) {
            CabeceraPerfilC2("Editar perfil", onAtras)
            Text("Inicia sesión para editar tu perfil.", style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.padding(16.dp))
        }
        return
    }
    var nombre by rememberSaveable(p.email) { mutableStateOf(p.nombre) }
    var username by rememberSaveable(p.email) { mutableStateOf(p.username) }
    var ubicacion by rememberSaveable(p.email) { mutableStateOf(p.ubicacion) }
    var bio by rememberSaveable(p.email) { mutableStateOf(p.bio) }
    var edad by rememberSaveable(p.email) { mutableStateOf(p.edad) }
    var genero by rememberSaveable(p.email) { mutableStateOf(p.genero) }
    var foto by rememberSaveable(p.email) { mutableStateOf(p.fotoPath) }
    val ajustes by ajustesState()
    var peso by rememberSaveable(p.email) { mutableStateOf(ajustes.pesoKg?.let { it.toInt().toString() }.orEmpty()) }
    var altura by rememberSaveable(p.email) { mutableStateOf(ajustes.alturaCm?.toString().orEmpty()) }
    var nivel by rememberSaveable(p.email) { mutableStateOf(ajustes.nivelDeclarado) }
    var favorita by rememberSaveable(p.email) { mutableStateOf(ajustes.distanciaFavorita) }
    var metaKm by rememberSaveable(p.email) { mutableIntStateOf(ajustes.metaKmSemana) }
    var dias by rememberSaveable(p.email) { mutableIntStateOf(ajustes.metaSemanal) }
    var error by remember { mutableStateOf<String?>(null) }
    val selector = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) {
            // Se copia la imagen a la carpeta privada de la app para no depender del permiso del URI.
            val destino = File(context.filesDir, "foto_perfil_${System.currentTimeMillis()}.jpg")
            runCatching {
                context.contentResolver.openInputStream(uri)?.use { input -> destino.outputStream().use { input.copyTo(it) } }
                foto = destino.absolutePath
            }.onFailure { context.aviso("No se pudo cargar la foto") }
        }
    }
    val guardar: () -> Unit = {
        when {
            nombre.trim().length < 2 -> error = "Ingresa tu nombre"
            !Regex("^[a-zA-Z0-9_.]{3,20}$").matches(username.trim().removePrefix("@")) -> error = "El usuario debe tener de 3 a 20 letras, números, punto o guion bajo"
            else -> scope.launch {
                c.auth.actualizarPerfil(p.copy(nombre = nombre.trim(), username = username.trim().removePrefix("@"), ubicacion = ubicacion.trim(), bio = bio, edad = edad, genero = genero, fotoPath = foto))
                c.ajustes.actualizar {
                    it.copy(
                        pesoKg = peso.toDoubleOrNull()?.takeIf { v -> v in 25.0..250.0 }?.let { v -> kotlin.math.round(v) },
                        alturaCm = altura.toIntOrNull()?.takeIf { v -> v in 100..230 },
                        nivelDeclarado = nivel, distanciaFavorita = favorita, metaKmSemana = metaKm, metaSemanal = dias,
                    )
                }
                context.aviso("Perfil actualizado")
                onGuardar()
            }
        }
    }
    val usuarioVista = username.trim().removePrefix("@")
    val usuarioOk = Regex("^[a-zA-Z0-9_.]{3,20}$").matches(usuarioVista)
    val elegirFoto = { selector.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }
    Column(Modifier.fillMaxSize().background(GColors.C2Bg)) {
        CabeceraPerfilC2("Editar perfil", onAtras) { BotonBlancoC2("Guardar", guardar, tag = "guardar-perfil") }
        Pantalla(Modifier.weight(1f).navigationBarsPadding()) {
            // Vista previa en vivo: asi te ven los demas mientras escribes.
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp))
                    .background(Brush.linearGradient(listOf(GColors.C2Morado.copy(alpha = 0.3f), GColors.C2Card)))
                    .border(1.dp, GColors.C2Violeta.copy(alpha = 0.3f), RoundedCornerShape(24.dp)).padding(18.dp)
                    .testTag("vista-previa-perfil"),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.clickable(onClick = elegirFoto)) {
                        FotoPerfil(foto, 92.dp)
                        Box(
                            Modifier.align(Alignment.BottomEnd).size(34.dp).clip(CircleShape).background(GColors.C2Bg).border(2.dp, GColors.C2Violeta, CircleShape)
                                .semantics { contentDescription = "Elegir foto" },
                            contentAlignment = Alignment.Center,
                        ) { Icon(Icons.Filled.CameraAlt, null, tint = GColors.TextPrimary, modifier = Modifier.size(18.dp)) }
                    }
                    Column(Modifier.weight(1f).padding(start = 14.dp)) {
                        Text(
                            nombre.trim().ifBlank { "Tu nombre" }.uppercase(),
                            style = GType.headlineXl.copy(fontSize = 26.sp, lineHeight = 28.sp, fontStyle = androidx.compose.ui.text.font.FontStyle.Normal),
                            color = GColors.TextPrimary,
                        )
                        Text(
                            "@${usuarioVista.ifBlank { "usuario" }}" + (ubicacion.trim().takeIf { it.isNotBlank() }?.let { " · $it" } ?: ""),
                            style = GType.bodySm, color = GColors.C2Muted, maxLines = 1,
                        )
                    }
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        if (bio.isNotBlank()) "“${bio.trim()}”" else "Escribe algo sobre ti abajo",
                        style = GType.bodyMd.copy(fontStyle = androidx.compose.ui.text.font.FontStyle.Italic), color = GColors.C2Violeta,
                        maxLines = 1, modifier = Modifier.weight(1f),
                    )
                    Text("Así te ven", style = GType.labelMd, color = GColors.C2Muted,
                        modifier = Modifier.clip(CircleShape).background(GColors.TextPrimary.copy(alpha = 0.1f)).padding(horizontal = 10.dp, vertical = 4.dp))
                }
                Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    Text("Cambiar foto", style = GType.labelLg, color = GColors.C2Violeta, modifier = Modifier.clickable(onClick = elegirFoto).padding(vertical = 4.dp))
                    if (foto != null) Text("Quitar foto", style = GType.labelLg, color = GColors.C2Muted, modifier = Modifier.clickable { foto = null }.padding(vertical = 4.dp))
                }
            }
            TituloC2("Tú")
            CampoTexto("Nombre completo", nombre, { nombre = it; error = null })
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Usuario", style = GType.labelLg, color = GColors.C2Muted, modifier = Modifier.weight(1f))
                Text(
                    if (usuarioOk) "Formato válido" else "3 a 20 letras, números, punto o _",
                    style = GType.bodySm, color = if (usuarioOk) GColors.C2Menta else GColors.PeligroTexto,
                    modifier = Modifier.testTag("usuario-estado"),
                )
            }
            CampoTexto("Usuario", username, { username = it; error = null }, "@usuario", mostrarEtiqueta = false)
            CampoTexto("Ciudad", ubicacion, { ubicacion = it }, "Loja", trailing = { Icon(Icons.Filled.LocationOn, null, tint = GColors.C2Muted) })
            CampoTexto("Sobre ti", bio, { if (it.length <= 150) bio = it }, "Fondos de sábado en Jipiro.", lineas = 3, ayuda = "${bio.length}/150")

            TituloC2("Tu nivel")
            Row(Modifier.selectableGroup(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(Triple("principiante", "Principiante", "0 a 5 km"), Triple("intermedio", "Intermedio", "5 a 15 km"), Triple("avanzado", "Avanzado", "+15 km"))
                    .forEachIndexed { i, (k, t, d) ->
                        val activo = k == nivel
                        Column(
                            Modifier.weight(1f).clip(RoundedCornerShape(18.dp))
                                .background(if (activo) GColors.C2Morado.copy(alpha = 0.25f) else GColors.C2Card)
                                .border(1.dp, if (activo) GColors.C2Violeta else GColors.TextPrimary.copy(alpha = 0.1f), RoundedCornerShape(18.dp))
                                .selectable(activo, role = Role.RadioButton) { nivel = k }.padding(12.dp).testTag("nivel-$k"),
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Row(Modifier.height(20.dp), horizontalArrangement = Arrangement.spacedBy(3.dp), verticalAlignment = Alignment.Bottom) {
                                (1..3).forEach { b ->
                                    Box(Modifier.width(5.dp).fillMaxHeight(b / 3f).clip(RoundedCornerShape(2.dp))
                                        .background(if (b <= i + 1) GColors.C2Violeta else GColors.TextPrimary.copy(alpha = 0.15f)))
                                }
                            }
                            Text(t, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 1)
                            Text(d, style = GType.bodySm, color = GColors.C2Muted)
                        }
                    }
            }
            TituloC2("Distancia favorita")
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("5K", "10K", "21K", "42K", "Trail").forEach { d -> ChipC2(d, d == favorita, { favorita = d }) }
            }
            TituloC2("Meta semanal")
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card)
                    .border(1.dp, GColors.TextPrimary.copy(alpha = 0.1f), RoundedCornerShape(20.dp)).padding(10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                BotonRedondoPerfil(Icons.Filled.Remove, "Bajar meta de kilometraje") { metaKm = (metaKm - 5).coerceAtLeast(5) }
                Row(Modifier.weight(1f).testTag("meta-km"), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.Bottom) {
                    Text("$metaKm", style = GType.headlineXl.copy(fontSize = 34.sp, lineHeight = 36.sp, fontStyle = androidx.compose.ui.text.font.FontStyle.Normal), color = GColors.TextPrimary)
                    Text(" km por semana", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.padding(bottom = 6.dp))
                }
                BotonRedondoPerfil(Icons.Filled.Add, "Subir meta de kilometraje") { metaKm = (metaKm + 5).coerceAtMost(150) }
            }
            Text("Días que quieres correr cada semana", style = GType.bodySm, color = GColors.C2Muted)
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                (1..7).forEach { d ->
                    Box(
                        Modifier.size(40.dp).clip(CircleShape)
                            .background(if (d == dias) DegradadoC2 else Brush.linearGradient(listOf(if (d < dias) GColors.C2Morado.copy(alpha = 0.3f) else GColors.C2Card, if (d < dias) GColors.C2Morado.copy(alpha = 0.3f) else GColors.C2Card)))
                            .clickable { dias = d }.semantics { contentDescription = "$d días por semana"; selected = d == dias },
                        contentAlignment = Alignment.Center,
                    ) { Text("$d", style = GType.labelLg, color = if (d <= dias) GColors.TextPrimary else GColors.C2Muted) }
                }
            }
            TarjetaC2 {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(36.dp).clip(RoundedCornerShape(11.dp)).background(GColors.Alerta.copy(alpha = 0.15f)), contentAlignment = Alignment.Center) {
                        Icon(Icons.Filled.Lock, null, tint = GColors.Alerta, modifier = Modifier.size(19.dp))
                    }
                    Column(Modifier.padding(start = 12.dp)) {
                        Text("Solo para ti", style = GType.labelLg, color = GColors.TextPrimary)
                        Text("Calcula calorías y zonas; nadie más lo ve", style = GType.bodySm, color = GColors.C2Muted)
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(Modifier.weight(1f)) { CampoTexto("Peso (kg)", peso, { peso = it.filter { ch -> ch.isDigit() || ch == '.' }.take(5) }, "68", tipo = KeyboardType.Decimal) }
                    Box(Modifier.weight(1f)) { CampoTexto("Altura (cm)", altura, { altura = it.filter(Char::isDigit).take(3) }, "174", tipo = KeyboardType.Number) }
                    Box(Modifier.weight(1f)) { CampoTexto("Edad", edad, { edad = it.filter(Char::isDigit).take(3) }, "25", tipo = KeyboardType.Number) }
                }
                Text("Género", style = GType.labelLg, color = GColors.C2Muted)
                androidx.compose.foundation.layout.FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    // El valor guardado no cambia (perfiles existentes); solo el texto que se muestra.
                    listOf("Femenino" to "Mujer", "Masculino" to "Hombre", "Otro" to "Otro", "Prefiero no decir" to "Prefiero no decir")
                        .forEach { (v, t) -> ChipC2(t, v == genero, { genero = v }) }
                }
            }
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Morado.copy(alpha = 0.2f))
                    .border(1.dp, GColors.C2Violeta.copy(alpha = 0.4f), RoundedCornerShape(20.dp)).clickable(onClick = onAvatar).padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.ViewInAr, null, tint = GColors.C2Violeta)
                Text("Personalizar tu corredor 3D", style = GType.labelLg, color = GColors.TextPrimary, modifier = Modifier.weight(1f).padding(start = 12.dp))
                Icon(Icons.Filled.ChevronRight, null, tint = GColors.C2Violeta)
            }
            error?.let { Text(it, style = GType.bodyMd, color = GColors.PeligroTexto) }
        }
    }
}

@Composable
private fun BotonRedondoPerfil(icono: androidx.compose.ui.graphics.vector.ImageVector, etiqueta: String, onClick: () -> Unit) {
    Box(
        Modifier.size(40.dp).clip(CircleShape).background(GColors.TextPrimary.copy(alpha = 0.08f)).clickable(onClick = onClick)
            .semantics { contentDescription = etiqueta; role = Role.Button },
        contentAlignment = Alignment.Center,
    ) { Icon(icono, null, tint = GColors.TextPrimary) }
}

@Composable
fun Avatar3DScreen(onAtras: () -> Unit, onGuardar: () -> Unit) {
    val c = contenedor()
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val ajustes by ajustesState()
    val guardado = ajustes.avatar
    var config by remember(guardado) { mutableStateOf(guardado) }
    var pestana by rememberSaveable { mutableStateOf("Ropa") }
    val guardar: () -> Unit = {
        scope.launch {
            c.ajustes.actualizar { it.copy(avatar = config) }
            // Volver siempre en el hilo principal: la navegacion no admite otro hilo.
            kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Main.immediate) {
                context.aviso("Avatar guardado")
                onGuardar()
            }
        }
    }
    Column(Modifier.fillMaxSize().background(GColors.C2Bg)) {
        CabeceraPerfilC2("Tu corredor", onAtras) { BotonBlancoC2("Guardar", guardar, tag = "guardar-avatar") }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).navigationBarsPadding()) {
            Box(
                Modifier.fillMaxWidth().height(380.dp)
                    .background(Brush.radialGradient(listOf(GColors.C2Morado.copy(alpha = 0.35f), Color.Transparent)))
                    .testTag("avatar-vista"),
            ) {
                // Vista previa en vivo: el corredor se repinta con cada eleccion (RecolorAvatar).
                Runner3D(ClipCorredor.Idle, autoRotar = true, camara = Position(0f, 0.3f, 3.6f), avatar = config)
                Text(
                    "Arrastra para girarlo", style = GType.labelMd, color = GColors.C2Muted,
                    modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = 22.dp),
                )
            }
            // Hoja inferior con pestañas, como en la web.
            Column(
                Modifier.fillMaxWidth().offset(y = (-12).dp).clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                    .background(GColors.C2Card).padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Box(Modifier.align(Alignment.CenterHorizontally).size(width = 40.dp, height = 4.dp).clip(CircleShape).background(GColors.TextPrimary.copy(alpha = 0.2f)))
                Row(Modifier.horizontalScroll(rememberScrollState()).selectableGroup(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("Cuerpo", "Pelo", "Ropa", "Extras").forEach { p ->
                        val activa = p == pestana
                        Text(
                            p, style = GType.labelLg, color = if (activa) Color.Black else GColors.C2Muted,
                            modifier = Modifier.clip(CircleShape).background(if (activa) Color.White else GColors.C2S2)
                                .selectable(activa, role = Role.Tab) { pestana = p }.padding(horizontal = 16.dp, vertical = 10.dp)
                                .testTag("pestana-$p"),
                        )
                    }
                }
                when (pestana) {
                    "Cuerpo" -> {
                        TituloC2("Complexión")
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf("hombre" to "Hombre", "mujer" to "Mujer").forEach { (k, t) ->
                                ChipC2(t, (config.complexion ?: "hombre") == k, { config = config.copy(complexion = k) })
                            }
                        }
                        TituloC2("Tono de piel")
                        FilaMuestras("Tono de piel", com.gacelas.ui.three.RecolorAvatar.TONOS_PIEL, config.tonoPiel) { config = config.copy(tonoPiel = it) }
                    }
                    "Pelo" -> {
                        TituloC2("Peinado")
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf("corto" to "Corto runner", "coleta" to "Coleta", "rapado" to "Rapado").forEach { (k, t) ->
                                ChipC2(t, (config.peinado ?: "corto") == k, { config = config.copy(peinado = k) })
                            }
                        }
                        Text("El peinado se guarda y se ve en la web; el modelo de Android aún no lo dibuja.", style = GType.bodySm, color = GColors.C2Muted)
                    }
                    "Ropa" -> {
                        TituloC2("Camiseta")
                        // EQUIPACIONES empieza con null (original): el indice 0 guardado es el original.
                        FilaMuestras("Camiseta", com.gacelas.ui.three.RecolorAvatar.EQUIPACIONES.filterNotNull(), config.equipacion.takeIf { it > 0 }?.minus(1)) { config = config.copy(equipacion = it?.plus(1) ?: 0) }
                        TituloC2("Shorts")
                        FilaMuestras("Shorts", com.gacelas.ui.three.RecolorAvatar.COLORES_SHORTS, config.colorShorts) { config = config.copy(colorShorts = it) }
                        TituloC2("Zapatillas")
                        FilaMuestras("Zapatillas", com.gacelas.ui.three.RecolorAvatar.COLORES_ZAPATILLAS, config.colorZapatillas) { config = config.copy(colorZapatillas = it) }
                        TituloC2("Estilo al correr")
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf("Dinámico", "Relajado", "Veloz").forEach { n ->
                                ChipC2(n, n == config.estilo, { config = config.copy(estilo = n) }, Modifier.testTag("estilo-$n"))
                            }
                        }
                    }
                    else -> TarjetaC2(padding = 4) {
                        listOf(
                            Triple("Lentes deportivos", Icons.Filled.Visibility, config.lentes),
                            Triple("Reloj GPS", Icons.Filled.Watch, config.reloj),
                            Triple("Audífonos", Icons.Filled.Headphones, config.audifonos),
                        ).forEach { (t, ic, v) ->
                            com.gacelas.ui.components.FilaInterruptor(ic, t, checked = v, onChange = { nuevo ->
                                config = when (t) {
                                    "Lentes deportivos" -> config.copy(lentes = nuevo)
                                    "Reloj GPS" -> config.copy(reloj = nuevo)
                                    else -> config.copy(audifonos = nuevo)
                                }
                            }, colorIcono = GColors.C2Violeta)
                        }
                    }
                }
                Text("Se ve en tu Inicio y en tu tarjeta para compartir", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.align(Alignment.CenterHorizontally))
            }
        }
    }
}

/** Muestras de color; la primera (null) es el color original del modelo. */
@Composable
private fun FilaMuestras(titulo: String, colores: List<Int>, elegido: Int?, onElegir: (Int?) -> Unit) {
    Row(
        Modifier.horizontalScroll(rememberScrollState()).testTag("selector-${titulo.lowercase().replace(' ', '-')}"),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        MuestraColor(
            Brush.sweepGradient(listOf(GColors.C2Violeta, Color(0xFFDB2777), GColors.C2Violeta)), elegido == null, "$titulo original",
        ) { onElegir(null) }
        colores.forEachIndexed { i, col ->
            MuestraColor(Brush.linearGradient(listOf(Color(col), Color(col))), elegido == i, "$titulo color ${i + 1}") { onElegir(i) }
        }
    }
}
