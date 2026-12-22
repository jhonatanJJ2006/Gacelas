package com.gacelas.rutas

import androidx.compose.ui.unit.sp
import androidx.compose.foundation.border
import com.gacelas.shared.decimalEs
import com.gacelas.ui.movimiento.entradaEscalonada
import androidx.compose.material.icons.filled.Share
import com.gacelas.rutas.domain.modelo.RutasLoja
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.foundation.horizontalScroll
import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.LocationManager
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.ui.platform.testTag
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.DirectionsRun
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.StarBorder
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.data.mock.MockData
import com.gacelas.rutas.domain.modelo.ETIQUETAS_RUTA
import com.gacelas.rutas.domain.modelo.ResenaRuta
import com.gacelas.correr.TrazadoRuta
import com.gacelas.ui.ajustesState
import com.gacelas.ui.components.BotonPrimario
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.EncabezadoAtras
import com.gacelas.ui.components.MapaGacelas
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.aviso
import com.gacelas.ui.contenedor
import com.gacelas.ui.sesionState
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.gacelas.tracking.Unidades
import org.maplibre.android.geometry.LatLng
import kotlinx.coroutines.launch

/** Ultima ubicacion conocida (para "Cerca de mí"); null sin permiso. */
@SuppressLint("MissingPermission")
fun ultimaUbicacion(context: Context): Pair<Double, Double>? {
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED &&
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED
    ) return null
    val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return null
    return lm.getProviders(true).mapNotNull { runCatching { lm.getLastKnownLocation(it) }.getOrNull() }
        .maxByOrNull { it.time }?.let { it.latitude to it.longitude }
}

@Composable
fun Estrellas(valor: Double, tamano: Int = 18) {
    Row(Modifier.semantics { contentDescription = "${decimalEs(valor)} de 5 estrellas" }) {
        (1..5).forEach { i -> Icon(if (valor >= i - 0.25) Icons.Filled.Star else Icons.Filled.StarBorder, null, tint = GColors.Primary400, modifier = Modifier.size(tamano.dp)) }
    }
}

@OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
@Composable
fun DetalleRutaScreen(id: String, onAtras: () -> Unit, onCorrer: () -> Unit) {
    val c = contenedor()
    val repo = c.explorar
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val remotas by (repo?.rutas ?: remember { kotlinx.coroutines.flow.MutableStateFlow(null) }).collectAsState()
    val meGusta by (repo?.meGusta ?: remember { kotlinx.coroutines.flow.MutableStateFlow(emptySet<String>()) }).collectAsState()
    val ruta = RutasLoja.conOficiales(remotas ?: MockData.rutas).firstOrNull { it.id == id }
        ?.let { r -> if (r.puntos.isNotEmpty()) r else r.copy(puntos = RutasLoja.todas.firstOrNull { it.id == r.id }?.puntos ?: com.gacelas.rutas.infrastructure.TrazosRutas.puntos[r.id.removePrefix("ruta-")].orEmpty()) }
    var reportando by remember { mutableStateOf(false) }
    val perfil by sesionState()
    val ajustes by ajustesState()
    val m = ajustes.unidadesMetricas
    val vm = androidx.lifecycle.viewmodel.compose.viewModel(key = "ruta-$id") { c.detalleRutaViewModel(id) }
    val resenas by vm.resenas.collectAsState()
    var estrellas by remember { mutableIntStateOf(0) }
    var comentario by remember { mutableStateOf("") }
    val sociales = repo != null && remotas != null
    val fotos by vm.fotos.collectAsState()
    val corredores by vm.corredores.collectAsState()
    var subiendo by remember { mutableStateOf(false) }
    var compartiendo by remember { mutableStateOf(false) }
    val carrerasRacha by com.gacelas.ui.carrerasState()
    val rachaDias = remember(carrerasRacha, ajustes.metaSemanal) { com.gacelas.actividad.domain.reglas.Rachas.calcular(carrerasRacha, System.currentTimeMillis(), ajustes.metaSemanal).diaria }
    LaunchedEffect(id, sociales) {
        if (!sociales) return@LaunchedEffect
        vm.cargar()
    }
    val elegirFoto = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri == null || repo == null) return@rememberLauncherForActivityResult
        subiendo = true
        scope.launch {
            runCatching {
                val bytes = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { com.gacelas.seguridad.ui.leerFoto(context, uri) }
                    ?: error("No se pudo leer la foto")
                repo.subirFoto(id, bytes, "image/jpeg")
                vm.recargarFotos()
            }.onSuccess { context.aviso("Foto subida") }.onFailure { context.aviso(it.message ?: "No se pudo subir la foto") }
            subiendo = false
        }
    }

    // Tus carreras en esta ruta: salida a menos de 250 m del inicio y distancia parecida (+-20 %). Datos reales del historial.
    val tusCarreras = remember(carrerasRacha, ruta?.id) {
        val r = ruta ?: return@remember emptyList()
        val ini = r.puntos.firstOrNull() ?: return@remember emptyList()
        carrerasRacha.filter { cr ->
            val p = cr.puntos.firstOrNull() ?: return@filter false
            val dy = (p.lat - ini.first) * 111_320.0
            val dx = (p.lng - ini.second) * 111_320.0 * kotlin.math.cos(Math.toRadians(ini.first))
            kotlin.math.sqrt(dx * dx + dy * dy) < 250 && kotlin.math.abs(cr.distanciaKm - r.distanciaKm) <= r.distanciaKm * 0.2
        }
    }
    val ritmoMedio = remember(carrerasRacha) {
        val u = carrerasRacha.sortedByDescending { it.inicioMs }.take(10).filter { it.distanciaKm > 0.2 }
        if (u.isEmpty()) null else (u.sumOf { it.segundos } / u.sumOf { it.distanciaKm }).toInt()
    }
    Box(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo)) {
        if (ruta == null) {
            Column { EncabezadoAtras("Ruta", onAtras); Text("Ruta no encontrada", style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.padding(16.dp)) }
            return@Box
        }
        if (reportando) com.gacelas.seguridad.ui.HojaReportarIncidente(ultimaUbicacion(context), onCerrar = { reportando = false })
        if (compartiendo) com.gacelas.compartir.CompartirDialogo(
            com.gacelas.compartir.DatosCompartir(
                com.gacelas.compartir.DatosCompartir.Tipo.Ruta, ruta.nombre, ruta.puntos, ruta.distanciaKm,
                desnivelM = ruta.elevacionM, rachaDias = rachaDias, enlace = com.gacelas.compartir.enlaceRuta(ruta.id),
            ),
        ) { compartiendo = false }
        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(bottom = 92.dp).navigationBarsPadding(),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            val puntos = ruta.puntos.map { PuntoGps(it.first, it.second, 0) }
            // Con fotos: galeria arriba y el mapa con la ruta justo debajo. Sin fotos: el mapa encabeza.
            val galeria = fotos.ifEmpty { ruta.fotos }
            val botones: @Composable androidx.compose.foundation.layout.BoxScope.() -> Unit = {
                Row(Modifier.fillMaxWidth().statusBarsPadding().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    com.gacelas.ui.components.BotonVolverMapa(onAtras)
                    Spacer(Modifier.weight(1f))
                    com.gacelas.ui.components.BotonVidrio(Icons.Filled.Share, "Compartir ruta", { compartiendo = true }, tag = "detalle-compartir")
                }
            }
            if (galeria.isNotEmpty()) Box(Modifier.fillMaxWidth().height(300.dp)) {
                com.gacelas.ui.components.GaleriaC2(galeria.size, alto = 300.dp, forma = androidx.compose.ui.graphics.RectangleShape, tag = "galeria-detalle") { i ->
                    com.gacelas.ui.components.FotoRemotaC2(galeria[i], Modifier.fillMaxSize(), "Foto ${i + 1} de la ruta", ancho = 1080)
                }
                Box(Modifier.fillMaxWidth().height(110.dp).background(androidx.compose.ui.graphics.Brush.verticalGradient(listOf(com.gacelas.ui.components.Tablero.Noche.copy(alpha = 0.8f), androidx.compose.ui.graphics.Color.Transparent))))
                botones()
            }
            Box(Modifier.fillMaxWidth().height(if (galeria.isNotEmpty()) 260.dp else 340.dp).testTag("mapa-detalle-ruta")) {
                // Los botones quedan arriba (70 dp) y el degradado abajo (40 dp): la ruta se ve entera entre ambos.
                MapaGacelas(puntos.map { LatLng(it.lat, it.lng) }, Modifier.fillMaxSize(), zoom = 14f,
                    paddingEncuadre = com.gacelas.mapa.EncuadreMapa.paddingDp(androidx.compose.ui.platform.LocalDensity.current.density, arriba = 76f, abajo = 44f, izquierda = 36f, derecha = 36f)) {
                    com.gacelas.ui.components.MapaEsquemaC2(ruta.puntos, Modifier.fillMaxSize(), yo = null,
                        marcadores = listOfNotNull(ruta.puntos.firstOrNull()), margenArriba = 70.dp, margenAbajo = 40.dp)
                }
                Box(Modifier.fillMaxWidth().height(90.dp).align(Alignment.BottomCenter).background(androidx.compose.ui.graphics.Brush.verticalGradient(listOf(androidx.compose.ui.graphics.Color.Transparent, com.gacelas.ui.components.Tablero.Noche))))
                if (galeria.isEmpty()) botones()
                Box(Modifier.align(Alignment.BottomEnd).padding(end = 14.dp, bottom = 22.dp)) {
                    com.gacelas.ui.components.BotonReportarMapa(onClick = { reportando = true })
                }
            }
            Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                androidx.compose.foundation.layout.FlowRow(Modifier.entradaEscalonada(0), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (ruta.oficial) com.gacelas.ui.components.ChipParalelogramo("Oficial", tag = "insignia-oficial")
                    com.gacelas.ui.components.ChipParalelogramo(ruta.dificultad.etiqueta, color = GColors.C2Menta)
                    ruta.categoria?.let { com.gacelas.ui.components.ChipParalelogramo(it.etiqueta, color = GColors.C2Cielo) }
                    ruta.superficie?.let { com.gacelas.ui.components.ChipParalelogramo(it, color = GColors.C2Muted) }
                    ruta.valoracion?.let { v ->
                        Text("★ ${decimalEs(v)} · ${ruta.resenas} ${if (ruta.resenas == 1) "reseña" else "reseñas"}", style = GType.labelLg, color = GColors.TextPrimary, modifier = Modifier.testTag("valoracion-cabecera"))
                    }
                }
                Text(ruta.nombre.uppercase(), style = GType.headlineLg, color = GColors.TextPrimary, modifier = Modifier.entradaEscalonada(1))
                if (ruta.descripcion.isNotBlank()) Text(ruta.descripcion, style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.entradaEscalonada(2))
                val mejor = tusCarreras.minByOrNull { it.segundos }
                // Tres cifras en fila, como la web: km, desnivel y minutos a tu ritmo (tus ultimas carreras o tu ritmo objetivo).
                val minutos = ((ritmoMedio ?: ajustes.ritmoObjetivoSeg) * ruta.distanciaKm / 60).toInt()
                Row(Modifier.fillMaxWidth().entradaEscalonada(3).testTag("cifras-ruta"), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    CifraRuta(Unidades.texto(ruta.distanciaKm, m, 1).replace('.', ','), Unidades.etiquetaDistancia(m), GColors.C2Violeta, Modifier.weight(1f))
                    CifraRuta("+${ruta.elevacionM}", "m desnivel", GColors.C2Cielo, Modifier.weight(1f))
                    CifraRuta("$minutos", "min a tu ritmo", GColors.TextPrimary, Modifier.weight(1f))
                }
                mejor?.let { Text("Tu mejor tiempo aquí: ${com.gacelas.tracking.formatearMs(it.segundos)}", style = GType.bodySm, color = GColors.C2Menta) }
                if (ruta.perfilElevacion.size > 1) Column(Modifier.entradaEscalonada(5), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    com.gacelas.ui.components.EtiquetaC2("Subidas y bajadas")
                    PerfilElevacion(ruta.perfilElevacion, ruta.distanciaKm)
                }
                Box(Modifier.entradaEscalonada(4)) { com.gacelas.seguridad.ui.TarjetaSeguridad(id) }
                if (ruta.etiquetas.isNotEmpty()) Text(ruta.etiquetas.joinToString("  ") { "#" + (ETIQUETAS_RUTA[it] ?: it) }, style = GType.labelLg, color = GColors.TextPrimary)
                ruta.fuente?.let { Text("Trazado: $it. Datos (c) colaboradores de OpenStreetMap.", style = GType.labelMd, color = GColors.C2Muted) }
                ruta.autorNombre?.let { Text("Creada por $it", style = GType.bodySm, color = GColors.TextSecondary) }
                if (sociales) {
                    val activo = id in meGusta
                    Row(
                        Modifier.clip(CircleShape).background(GColors.SurfaceContainer).clickable {
                            if (perfil == null) context.aviso("Inicia sesión para dar me gusta")
                            else scope.launch { runCatching { repo!!.alternarMeGusta(id) }.onFailure { context.aviso(it.message ?: "Error") } }
                        }.padding(horizontal = 16.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(if (activo) Icons.Filled.Favorite else Icons.Filled.FavoriteBorder, if (activo) "Quitar me gusta" else "Me gusta", tint = if (activo) GColors.Danger else GColors.TextPrimary)
                        Text(" ${ruta.meGusta}", style = GType.labelLg, color = GColors.TextPrimary)
                    }
                }
            if (sociales) {
                com.gacelas.ui.components.EtiquetaC2("La han corrido")
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.testTag("total-corredores")) {
                    if (corredores.first.isNotEmpty()) Box(Modifier.padding(end = 12.dp)) {
                        corredores.first.take(5).forEachIndexed { i, (n, _) ->
                            Box(
                                Modifier.padding(start = (i * 26).dp).size(40.dp).clip(CircleShape).background(GColors.C2Morado.copy(alpha = 0.45f))
                                    .border(2.dp, GColors.C2Bg, CircleShape),
                                contentAlignment = Alignment.Center,
                            ) { Text(n.split(" ").filter { it.isNotBlank() }.take(2).joinToString("") { it.take(1).uppercase() }, style = GType.labelMd, color = GColors.TextPrimary) }
                        }
                    }
                    if (corredores.second == 0) Text("Nadie la ha corrido todavía. ¡Sé el primero!", style = GType.bodySm, color = GColors.TextSecondary)
                    else Column {
                        Text("${corredores.second} ${if (corredores.second == 1) "corredor" else "corredores"}", style = GType.labelLg, color = GColors.TextPrimary)
                        val total = corredores.first.sumOf { it.second }
                        Text("$total ${if (total == 1) "carrera" else "carreras"} en total", style = GType.bodySm, color = GColors.C2Muted)
                    }
                }
                corredores.first.forEach { (n, v) ->
                    Row { Text(n, style = GType.bodyMd, color = GColors.TextPrimary, modifier = Modifier.weight(1f)); Text("$v ${if (v == 1) "vez" else "veces"}", style = GType.bodySm, color = GColors.C2Muted) }
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    com.gacelas.ui.components.EtiquetaC2("Fotos de corredores", Modifier.weight(1f))
                    if (perfil != null) androidx.compose.material3.TextButton(onClick = {
                        elegirFoto.launch(androidx.activity.result.PickVisualMediaRequest(androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia.ImageOnly))
                    }, enabled = !subiendo) { Text(if (subiendo) "Subiendo..." else "Añadir foto", color = GColors.C2Violeta) }
                }
                if (fotos.isEmpty()) Text("Aún no hay fotos de esta ruta.", style = GType.bodySm, color = GColors.C2Muted)
                else Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) { fotos.forEach { FotoRemota(it) } }
                com.gacelas.ui.components.EtiquetaC2("Reseñas")
                Row(verticalAlignment = Alignment.CenterVertically) {
                    ruta.valoracion?.let { v ->
                        Text(decimalEs(v), style = GType.headlineXl.copy(fontSize = 42.sp, lineHeight = 44.sp, fontStyle = androidx.compose.ui.text.font.FontStyle.Normal), color = GColors.TextPrimary)
                        Column(Modifier.padding(start = 12.dp)) {
                            Estrellas(v)
                            Text("${ruta.resenas} ${if (ruta.resenas == 1) "reseña" else "reseñas"}", style = GType.bodySm, color = GColors.C2Muted)
                        }
                    } ?: Text("Aún sin valoración", style = GType.bodySm, color = GColors.C2Muted)
                }
                if (perfil != null) {
                    Tarjeta {
                        Row {
                            (1..5).forEach { i ->
                                IconButton(onClick = { estrellas = i }) {
                                    Icon(if (i <= estrellas) Icons.Filled.Star else Icons.Filled.StarBorder, "$i ${if (i == 1) "estrella" else "estrellas"}", tint = GColors.Primary400, modifier = Modifier.size(30.dp))
                                }
                            }
                        }
                        CampoTexto("Comentario", comentario, { comentario = it.take(500) }, "¿Qué tal la ruta? (opcional)", lineas = 2)
                        BotonPrimario("Publicar reseña", {
                            if (estrellas == 0) context.aviso("Elige de 1 a 5 estrellas")
                            else scope.launch {
                                runCatching { repo!!.resenar(id, estrellas, comentario) }
                                    .onSuccess { comentario = ""; vm.recargarResenas(); context.aviso("¡Gracias por tu reseña!") }
                                    .onFailure { context.aviso(it.message ?: "No se pudo enviar") }
                            }
                        }, icono = null)
                    }
                } else Text("Inicia sesión para dejar una reseña.", style = GType.bodyMd, color = GColors.TextSecondary)
                if (resenas.isEmpty()) Text("Aún no hay reseñas.", style = GType.bodySm, color = GColors.TextSecondary)
                resenas.forEach { r ->
                    Tarjeta(padding = 12.dp) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(r.nombre, style = GType.labelLg, color = GColors.TextPrimary, modifier = Modifier.weight(1f), maxLines = 1)
                            Estrellas(r.estrellas.toDouble(), 16)
                        }
                        if (r.comentario.isNotBlank()) Text(r.comentario, style = GType.bodySm, color = GColors.TextSecondary)
                    }
                }
            }
            }
        }
        // Barra inferior fija: tiempo estimado a tu ritmo real y "Correr esta ruta".
        Row(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().background(GColors.C2Bg).navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 10.dp).testTag("barra-correr-ruta"),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Column {
                com.gacelas.ui.components.EtiquetaC2(if (ritmoMedio != null) "A tu ritmo" else "Distancia", color = GColors.C2Muted)
                Text(
                    ritmoMedio?.let { "~${(it * ruta.distanciaKm / 60).toInt()} min" } ?: "${Unidades.texto(ruta.distanciaKm, m, 1)} ${Unidades.etiquetaDistancia(m)}",
                    style = GType.headlineSm, color = GColors.TextPrimary,
                )
            }
            com.gacelas.ui.components.BotonGrandeC2("Correr esta ruta", { com.gacelas.rutas.infrastructure.RutaActiva.id = id; onCorrer() }, Modifier.weight(1f),
                icono = { Icon(Icons.AutoMirrored.Filled.DirectionsRun, null, tint = GColors.TextPrimary) }, tag = "boton-correr-ruta")
        }
    }
}

/** Grafica del perfil de elevacion (Canvas). */
/** Una cifra del detalle de ruta (numero grande y su unidad). */
@Composable
private fun CifraRuta(valor: String, etiqueta: String, color: androidx.compose.ui.graphics.Color, modifier: Modifier) = Column(
    modifier.clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).border(1.dp, GColors.TextPrimary.copy(alpha = 0.08f), RoundedCornerShape(18.dp)).padding(vertical = 12.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
) {
    Text(valor, style = GType.headlineXl.copy(fontSize = 28.sp, lineHeight = 30.sp, fontStyle = androidx.compose.ui.text.font.FontStyle.Normal), color = color, maxLines = 1)
    Text(etiqueta, style = GType.bodySm, color = GColors.C2Muted, maxLines = 1)
}

@Composable
fun PerfilElevacion(alturas: List<Int>, distanciaKm: Double) {
    val min = alturas.min(); val max = alturas.max(); val rango = maxOf(max - min, 10).toFloat()
    Tarjeta(padding = 12.dp) {
        Row {
            Text("Perfil de elevación", style = GType.labelLg, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
            Text("$min–$max m · ${decimalEs(distanciaKm)} km", style = GType.bodySm, color = GColors.TextSecondary)
        }
        androidx.compose.foundation.Canvas(Modifier.fillMaxWidth().height(110.dp).semantics { contentDescription = "Elevación entre $min y $max metros" }) {
            val pts = alturas.mapIndexed { i, h -> androidx.compose.ui.geometry.Offset(i * size.width / (alturas.size - 1), size.height - 4f - (h - min) / rango * (size.height - 12f)) }
            val linea = androidx.compose.ui.graphics.Path().apply { pts.forEachIndexed { i, o -> if (i == 0) moveTo(o.x, o.y) else lineTo(o.x, o.y) } }
            val area = androidx.compose.ui.graphics.Path().apply { addPath(linea); lineTo(size.width, size.height); lineTo(0f, size.height); close() }
            drawPath(area, androidx.compose.ui.graphics.Brush.verticalGradient(listOf(GColors.Primary500.copy(alpha = 0.45f), androidx.compose.ui.graphics.Color.Transparent)))
            drawPath(linea, GColors.Primary500, style = androidx.compose.ui.graphics.drawscope.Stroke(width = 5f))
        }
    }
}

/** Miniatura de una foto de la ruta. */
@Composable
private fun FotoRemota(url: String) =
    com.gacelas.ui.components.FotoRemotaC2(url, Modifier.size(110.dp).clip(RoundedCornerShape(12.dp)), "Foto de la ruta", ancho = 256)
