package com.gacelas.perfil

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
            EncabezadoAtras("Editar perfil", onAtras)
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
            username.trim().removePrefix("@").length < 3 -> error = "El usuario debe tener al menos 3 caracteres"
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
    Column(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo)) {
        EncabezadoAtras("Editar perfil", onAtras) {
            Text("Guardar", style = GType.labelLg, color = GColors.Primary500, modifier = Modifier.clickable(onClick = guardar).padding(12.dp))
        }
        Pantalla(Modifier.weight(1f).navigationBarsPadding()) {
            Column(Modifier.fillMaxWidth().clickable { selector.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }, horizontalAlignment = Alignment.CenterHorizontally) {
                Box {
                    FotoPerfil(foto, 104.dp)
                    Box(Modifier.align(Alignment.BottomEnd).size(34.dp).clip(CircleShape).background(GColors.Primary), contentAlignment = Alignment.Center) {
                        Icon(Icons.Filled.CameraAlt, null, tint = GColors.TextPrimary, modifier = Modifier.size(18.dp))
                    }
                }
                Text("Cambiar foto", style = GType.labelLg, color = GColors.Primary500, modifier = Modifier.padding(top = 8.dp))
            }
            CampoTexto("Nombre completo", nombre, { nombre = it; error = null })
            CampoTexto("Nombre de usuario", username, { username = it; error = null })
            CampoTexto("Ubicación", ubicacion, { ubicacion = it }, trailing = { Icon(Icons.Filled.LocationOn, null, tint = GColors.TextSecondary) })
            CampoTexto("Bio", bio, { if (it.length <= 150) bio = it }, "Cuéntanos sobre ti...", lineas = 4, ayuda = "${bio.length}/150 caracteres")
            EtiquetaGrupo("Información adicional")
            CampoTexto("Edad", edad, { edad = it.filter(Char::isDigit).take(3) }, "25", tipo = KeyboardType.Number)
            Text("Género", style = GType.labelLg, color = GColors.TextSecondary)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Masculino", "Femenino", "Otro").forEach { Pastilla(it, it == genero, { genero = it }) }
            }
            Pastilla("Prefiero no decir", genero == "Prefiero no decir", { genero = "Prefiero no decir" })
            Tarjeta(Modifier.clickable(onClick = onAvatar)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.ViewInAr, null, tint = GColors.Primary500)
                    Text("  Personalizar avatar 3D", style = GType.labelLg, color = GColors.TextPrimary)
                }
            }
            EtiquetaGrupo("Datos fisiológicos (Privado)")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(Modifier.weight(1f)) { CampoTexto("Peso (kg)", peso, { peso = it.filter { ch -> ch.isDigit() || ch == '.' }.take(5) }, "70", tipo = KeyboardType.Decimal) }
                Box(Modifier.weight(1f)) { CampoTexto("Altura (cm)", altura, { altura = it.filter(Char::isDigit).take(3) }, "170", tipo = KeyboardType.Number) }
            }
            EtiquetaGrupo("Perfil atlético")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("principiante" to "Principiante", "intermedio" to "Intermedio", "avanzado" to "Avanzado").forEach { (k, t) -> Pastilla(t, k == nivel, { nivel = k }) }
            }
            Text("Distancia favorita", style = GType.labelLg, color = GColors.TextSecondary)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("5K", "10K", "21K", "42K").forEach { d -> Pastilla(d, d == favorita, { favorita = d }) }
            }
            EtiquetaGrupo("Objetivos")
            Text("Meta semanal: $metaKm km", style = GType.labelLg, color = GColors.TextPrimary)
            androidx.compose.material3.Slider(metaKm.toFloat(), { metaKm = it.toInt() }, valueRange = 5f..150f, modifier = Modifier.testTag("meta-km"))
            Text("Días por semana", style = GType.labelLg, color = GColors.TextSecondary)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                (1..7).forEach { d ->
                    Box(
                        Modifier.size(38.dp).clip(CircleShape).background(if (d == dias) GColors.Primary else GColors.SurfaceContainer).clickable { dias = d },
                        contentAlignment = Alignment.Center,
                    ) { Text("$d", style = GType.labelLg, color = GColors.TextPrimary) }
                }
            }
            error?.let { Text(it, style = GType.bodyMd, color = GColors.Danger) }
            BotonPrimario("Guardar cambios", guardar, icono = null)
        }
    }
}

@Composable
fun Avatar3DScreen(onAtras: () -> Unit, onGuardar: () -> Unit) {
    val c = contenedor()
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val ajustes by ajustesState()
    val guardado = ajustes.avatar
    var equipacion by remember(guardado) { mutableIntStateOf(guardado.equipacion) }
    var estilo by remember(guardado) { mutableStateOf(guardado.estilo) }
    var tonoPiel by remember(guardado) { mutableStateOf(guardado.tonoPiel) }
    var colorShorts by remember(guardado) { mutableStateOf(guardado.colorShorts) }
    var colorZapatillas by remember(guardado) { mutableStateOf(guardado.colorZapatillas) }
    // Vista previa en vivo: el corredor se repinta con cada eleccion (RecolorAvatar).
    val config = guardado.copy(equipacion = equipacion, estilo = estilo, tonoPiel = tonoPiel, colorShorts = colorShorts, colorZapatillas = colorZapatillas)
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
    Column(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo)) {
        EncabezadoAtras("Personalizar Avatar", onAtras) {
            Text("Guardar", style = GType.labelLg, color = GColors.Primary500, modifier = Modifier.clickable(onClick = guardar).padding(12.dp))
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).navigationBarsPadding()) {
            val fondo = com.gacelas.ui.three.RecolorAvatar.EQUIPACIONES.getOrNull(equipacion)?.let { Color(it) } ?: GColors.Primary
            Box(Modifier.fillMaxWidth().height(360.dp).background(Brush.verticalGradient(listOf(GColors.SurfaceLow, fondo.copy(alpha = 0.22f)))).testTag("avatar-vista")) {
                Runner3D(ClipCorredor.Idle, autoRotar = true, camara = Position(0f, 0.3f, 3.6f), avatar = config)
                Text(
                    "Arrastra para girarlo", style = GType.labelMd, color = GColors.C2Muted,
                    modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = 10.dp),
                )
            }
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                SelectorColor("Camiseta", Icons.Filled.Palette, com.gacelas.ui.three.RecolorAvatar.EQUIPACIONES, equipacion) { equipacion = it ?: 0 }
                SelectorColor("Tono de piel", Icons.Filled.Face, listOf<Int?>(null) + com.gacelas.ui.three.RecolorAvatar.TONOS_PIEL, tonoPiel?.plus(1) ?: 0) { tonoPiel = it?.minus(1)?.takeIf { v -> v >= 0 } }
                SelectorColor("Shorts", Icons.Filled.Checkroom, listOf<Int?>(null) + com.gacelas.ui.three.RecolorAvatar.COLORES_SHORTS, colorShorts?.plus(1) ?: 0) { colorShorts = it?.minus(1)?.takeIf { v -> v >= 0 } }
                SelectorColor("Zapatillas", Icons.Filled.DirectionsWalk, listOf<Int?>(null) + com.gacelas.ui.three.RecolorAvatar.COLORES_ZAPATILLAS, colorZapatillas?.plus(1) ?: 0) { colorZapatillas = it?.minus(1)?.takeIf { v -> v >= 0 } }
                EtiquetaGrupo("Estilo de carrera")
                Text("Cambia cómo se mueve tu corredor en Inicio y aquí.", style = GType.bodySm, color = GColors.C2Muted)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(
                        Triple("Dinámico", Icons.AutoMirrored.Filled.DirectionsRun, "Listo"),
                        Triple("Relajado", Icons.Filled.SelfImprovement, "Trote"),
                        Triple("Veloz", Icons.Filled.Bolt, "Carrera"),
                    ).forEach { (n, ic, mov) ->
                        val activo = n == estilo
                        Column(
                            Modifier.weight(1f).clip(RoundedCornerShape(16.dp)).background(if (activo) GColors.Primary.copy(alpha = 0.2f) else GColors.SurfaceContainer)
                                .border(2.dp, if (activo) GColors.Primary else GColors.BorderSubtle, RoundedCornerShape(16.dp)).clickable { estilo = n }.semantics { selected = activo }.padding(12.dp)
                                .testTag("estilo-$n"),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Icon(ic, null, tint = if (activo) GColors.Primary500 else GColors.TextSecondary)
                            Text(n, style = GType.labelMd, color = GColors.TextPrimary)
                            Text(mov, style = GType.bodySm, color = GColors.C2Muted)
                        }
                    }
                }
            }
        }
    }
}

/** Fila de muestras de color; la primera (null) es el color original del modelo. */
@Composable
private fun SelectorColor(titulo: String, icono: androidx.compose.ui.graphics.vector.ImageVector, colores: List<Int?>, elegido: Int, onElegir: (Int?) -> Unit) {
    Tarjeta(Modifier.testTag("selector-${titulo.lowercase().replace(' ', '-')}")) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(icono, null, tint = GColors.Primary500)
            Text("  $titulo", style = GType.titleMd, color = GColors.TextPrimary)
        }
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            colores.forEachIndexed { i, col ->
                val activo = i == elegido
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(
                        Modifier.size(44.dp).clip(CircleShape)
                            .background(if (col == null) Brush.sweepGradient(listOf(GColors.C2Violeta, Color(0xFFDB2777), GColors.C2Violeta)) else Brush.linearGradient(listOf(Color(col), Color(col))))
                            .border(3.dp, if (activo) GColors.TextPrimary else GColors.BorderSubtle, CircleShape)
                            .clickable { onElegir(if (col == null && i == 0) null else i) }
                            .semantics { contentDescription = "$titulo ${if (col == null) "original" else "color ${i + 1}"}"; selected = activo },
                    )
                    if (col == null) Text("Original", style = GType.labelMd, color = GColors.TextSecondary)
                }
            }
        }
    }
}
