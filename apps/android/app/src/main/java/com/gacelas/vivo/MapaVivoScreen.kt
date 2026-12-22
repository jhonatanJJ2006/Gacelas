package com.gacelas.vivo

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.DirectionsRun
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.LocationOff
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.gacelas.legal.TipoConsentimiento
import com.gacelas.ui.components.CirculoMapa
import com.gacelas.ui.components.MapaLibre
import com.gacelas.ui.components.Mapas
import com.gacelas.ui.components.ModalC2
import com.gacelas.ui.contenedor
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.delay
import org.maplibre.android.geometry.LatLng

private fun iniciales(n: String) = n.split(" ").filter { it.isNotBlank() }.take(2).joinToString("") { it.first().uppercase() }.ifEmpty { "?" }
private fun colorEstado(corriendo: Boolean) = if (corriendo) GColors.C2Menta else GColors.C2Cielo

/** Hace cuanto se actualizo la posicion, en texto corto. */
fun haceCuanto(ms: Long, ahora: Long): String {
    val s = ((ahora - ms) / 1000).coerceAtLeast(0)
    return if (s < 60) "hace $s s" else "hace ${s / 60} min"
}

/**
 * Mapa en vivo de corredores: solo se ven quienes activaron "Ubicación visible" y actualizaron
 * su posición en los últimos 2 minutos (lo garantiza la RLS de runner_positions). Sondea cada 10 s.
 */
@Composable
fun MapaVivoScreen(onAtras: () -> Unit, onPrivacidad: () -> Unit, inicial: List<CorredorEnMapa>? = null, onCorrer: () -> Unit = {}) {
    val c = contenedor()
    val repo = c.mapaVivo
    var corredores by remember { mutableStateOf(inicial.orEmpty()) }
    var visible by remember { mutableStateOf<Boolean?>(null) }
    var elegido by remember { mutableStateOf<CorredorEnMapa?>(null) }
    var ahora by remember { mutableStateOf(com.gacelas.shared.ahoraMs()) }
    var soloSiguiendo by remember { mutableStateOf(false) }
    var siguiendo by remember { mutableStateOf<Set<String>>(emptySet()) }
    val ajustes by com.gacelas.ui.ajustesState()
    val alcance = androidx.compose.runtime.rememberCoroutineScope()
    val context = androidx.compose.ui.platform.LocalContext.current
    val incidentes = com.gacelas.seguridad.ui.incidentesRecientes(ejemplo = inicial != null)
    LaunchedEffect(Unit) { visible = c.consentimientos.otorgado(TipoConsentimiento.UbicacionVisible) }
    LaunchedEffect(Unit) { siguiendo = c.feed?.let { runCatching { it.siguiendo() }.getOrNull() }.orEmpty() }
    LaunchedEffect(repo) {
        while (inicial == null && repo != null) {
            corredores = repo.listar(); ahora = com.gacelas.shared.ahoraMs(); delay(10_000)
        }
    }
    val mostrados = if (soloSiguiendo) corredores.filter { it.userId in siguiendo } else corredores
    Column(Modifier.fillMaxSize().background(GColors.C2Bg).verticalScroll(rememberScrollState()).navigationBarsPadding()) {
        Box(Modifier.fillMaxWidth().height(470.dp).background(GColors.C2Card).testTag("mapa-vivo")) {
            if (Mapas.configurado() && !androidx.compose.ui.platform.LocalInspectionMode.current) {
                val centro = mostrados.firstOrNull()?.let { LatLng(it.lat, it.lng) } ?: Mapas.CENTRO_LOJA
                var mapaVivo by remember { mutableStateOf<org.maplibre.android.maps.MapLibreMap?>(null) }
                // Corredores e incidentes a la vista: se anima al cargar y cuando cambia cuantos hay (no sigue el movimiento).
                val puntos = mostrados.map { LatLng(it.lat, it.lng) } + incidentes.map { LatLng(it.lat, it.lng) }
                com.gacelas.ui.components.EncuadrarRutaEfecto(
                    mapaVivo, puntos,
                    com.gacelas.mapa.EncuadreMapa.paddingDp(androidx.compose.ui.platform.LocalDensity.current.density, arriba = 120f, abajo = 90f, izquierda = 40f, derecha = 40f),
                    clave = puntos.size, zoomUnPunto = 14.0,
                )
                MapaLibre(
                    Modifier.fillMaxWidth().height(470.dp),
                    circulos = incidentes.map { CirculoMapa(LatLng(it.lat, it.lng), 7f, com.gacelas.seguridad.ui.colorIncidente(it), GColors.C2Bg, 2f, id = "inc-" + it.id) } +
                        mostrados.map { CirculoMapa(LatLng(it.lat, it.lng), 11f, colorEstado(it.corriendo), GColors.TextPrimary, 3f, id = it.userId) },
                    centro = centro, zoom = 13.0,
                    alTocarCirculo = { id -> elegido = mostrados.firstOrNull { it.userId == id } },
                    alListo = { mapaVivo = it },
                )
            } else EsquemaCorredores(mostrados) { elegido = it }
            // Cabecera sobre el mapa: atras, "En vivo · N" y filtros.
            Column(
                Modifier.fillMaxWidth().background(androidx.compose.ui.graphics.Brush.verticalGradient(listOf(GColors.C2Bg.copy(alpha = 0.9f), Color.Transparent)))
                    .statusBarsPadding().padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        Modifier.size(44.dp).clip(CircleShape).background(GColors.C2Bg.copy(alpha = 0.85f)).border(1.dp, GColors.TextPrimary.copy(alpha = 0.1f), CircleShape)
                            .clickable(onClick = onAtras).semantics { contentDescription = "Volver" },
                        contentAlignment = Alignment.Center,
                    ) { Icon(Icons.AutoMirrored.Filled.ArrowBack, null, tint = GColors.TextPrimary) }
                    Spacer(Modifier.width(10.dp))
                    Row(
                        Modifier.clip(CircleShape).background(GColors.C2Bg.copy(alpha = 0.85f)).border(1.dp, GColors.TextPrimary.copy(alpha = 0.1f), CircleShape)
                            .padding(horizontal = 14.dp, vertical = 9.dp).testTag("titulo-en-vivo"),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Box(Modifier.size(9.dp).clip(CircleShape).background(GColors.C2Peligro))
                        Text("  EN VIVO", style = GType.headlineXl.copy(fontSize = 20.sp, lineHeight = 22.sp, fontStyle = FontStyle.Normal), color = GColors.TextPrimary)
                        Text("  · ${mostrados.size}", style = GType.bodySm, color = GColors.C2Muted)
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(false to "Todos", true to "Siguiendo").forEach { (v, t) ->
                        val activo = soloSiguiendo == v
                        Text(
                            t, style = GType.labelLg, color = if (activo) Color.Black else GColors.TextPrimary,
                            modifier = Modifier.clip(CircleShape).background(if (activo) Color.White else GColors.C2Bg.copy(alpha = 0.85f))
                                .border(1.dp, if (activo) Color.Transparent else GColors.TextPrimary.copy(alpha = 0.1f), CircleShape)
                                .clickable { soloSiguiendo = v }.semantics { selected = activo }
                                .padding(horizontal = 14.dp, vertical = 8.dp).testTag("filtro-mapa-$t"),
                        )
                    }
                }
            }
            com.gacelas.seguridad.ui.BotonReportarIncidente(Modifier.align(Alignment.TopEnd).statusBarsPadding().padding(16.dp)) {
                com.gacelas.rutas.ultimaUbicacion(context)
            }
        }
        Column(Modifier.offset(y = (-56).dp).padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (mostrados.isEmpty()) {
                Column(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(GColors.C2Card).border(1.dp, GColors.TextPrimary.copy(alpha = 0.1f), RoundedCornerShape(24.dp))
                        .padding(20.dp).testTag("nadie-en-vivo"),
                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Box(Modifier.size(60.dp).clip(CircleShape).border(1.dp, GColors.C2Menta.copy(alpha = 0.3f), CircleShape), contentAlignment = Alignment.Center) {
                        Box(Modifier.size(30.dp).clip(CircleShape).border(2.dp, GColors.C2Menta, CircleShape), contentAlignment = Alignment.Center) {
                            Box(Modifier.size(11.dp).clip(CircleShape).background(GColors.C2Menta))
                        }
                    }
                    Text(
                        (if (soloSiguiendo) "Nadie de los que sigues" else "Nadie corriendo ahora").uppercase(),
                        style = GType.headlineXl.copy(fontSize = 22.sp, lineHeight = 24.sp, fontStyle = FontStyle.Normal), color = GColors.TextPrimary, textAlign = TextAlign.Center,
                    )
                    Text("Cuando alguien que sigues salga a correr, aparecerá aquí en el mapa.", style = GType.bodySm, color = GColors.C2Muted, textAlign = TextAlign.Center)
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(GColors.C2S2).padding(horizontal = 14.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Avisarme cuando salgan", style = GType.labelLg, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
                        com.gacelas.ui.components.Interruptor(ajustes.notifEnVivo) { v -> alcance.launch { c.ajustes.actualizar { it.copy(notifEnVivo = v) } } }
                    }
                    Row(
                        Modifier.fillMaxWidth().clip(CircleShape)
                            .background(androidx.compose.ui.graphics.Brush.linearGradient(listOf(GColors.C2Morado, Color(0xFFD946EF))))
                            .clickable(onClick = onCorrer).padding(vertical = 14.dp).testTag("salir-a-correr"),
                        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.AutoMirrored.Filled.DirectionsRun, null, tint = Color.White)
                        Text("  Salir a correr", style = GType.labelLg, color = Color.White)
                    }
                }
            } else {
                Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    mostrados.forEach { r -> TarjetaCorredor(r, ahora) { elegido = r } }
                }
            }
            if (visible == false) Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(GColors.C2Card).border(1.dp, GColors.C2Linea, RoundedCornerShape(16.dp))
                    .clickable(onClick = onPrivacidad).padding(12.dp).testTag("aviso-no-visible"),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.LocationOff, null, tint = GColors.C2Violeta)
                Text("  No estás visible. Actívalo en Privacidad si quieres que otros te vean.", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.weight(1f))
            } else if (visible == true) Text(
                "●  Tú: visible mientras corres", style = GType.labelMd, color = GColors.C2Menta,
                modifier = Modifier.clip(CircleShape).background(GColors.C2Menta.copy(alpha = 0.15f)).padding(horizontal = 12.dp, vertical = 6.dp),
            )
            com.gacelas.seguridad.ui.ListaIncidentes(incidentes)
        }
    }
    elegido?.let { r ->
        ModalC2(
            icono = Icons.Filled.Person, titulo = r.nombre,
            texto = (if (r.corriendo) "Está corriendo" else "Visible, sin correr") + " · actualizado ${haceCuanto(r.actualizadoMs, ahora)}",
            primario = "Cerrar", onPrimario = { elegido = null }, onCerrar = { elegido = null }, tag = "perfil-corredor",
        )
    }
}

/** Tarjeta deslizable de un corredor bajo el mapa (borde del color de su estado). */
@Composable
private fun TarjetaCorredor(r: CorredorEnMapa, ahora: Long, onVer: () -> Unit) {
    val forma = RoundedCornerShape(22.dp)
    Column(
        Modifier.width(280.dp).clip(forma).background(GColors.C2Card).border(1.5.dp, colorEstado(r.corriendo), forma)
            .clickable(onClick = onVer).padding(16.dp).testTag("corredor-${r.userId}"),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            AvatarIniciales(r.nombre, r.corriendo)
            Column(Modifier.padding(start = 12.dp)) {
                Text(r.nombre, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 1)
                Text(if (r.corriendo) "Corriendo" else "Visible, sin correr", style = GType.bodySm, color = colorEstado(r.corriendo))
            }
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Actualizado ${haceCuanto(r.actualizadoMs, ahora)}", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.weight(1f))
            Text("Ver", style = GType.labelLg, color = Color.Black, modifier = Modifier.clip(CircleShape).background(Color.White).padding(horizontal = 16.dp, vertical = 6.dp))
        }
    }
}

@Composable
private fun AvatarIniciales(nombre: String, corriendo: Boolean) =
    Box(Modifier.size(40.dp).clip(CircleShape).background(GColors.C2S2).border(2.dp, colorEstado(corriendo), CircleShape), contentAlignment = Alignment.Center) {
        Text(iniciales(nombre), style = GType.labelLg, color = GColors.TextPrimary)
    }

/** Alternativa sin mapa (pruebas o sin clave): posiciones relativas sobre una rejilla. */
@Composable
private fun EsquemaCorredores(lista: List<CorredorEnMapa>, onTocar: (CorredorEnMapa) -> Unit) {
    Box(Modifier.fillMaxWidth().height(470.dp)) {
        com.gacelas.ui.components.MapaEsquemaC2(emptyList(), Modifier.fillMaxWidth().height(470.dp))
        val minLat = lista.minOfOrNull { it.lat } ?: 0.0; val maxLat = lista.maxOfOrNull { it.lat } ?: 0.0
        val minLng = lista.minOfOrNull { it.lng } ?: 0.0; val maxLng = lista.maxOfOrNull { it.lng } ?: 0.0
        lista.forEach { r ->
            val fx = if (maxLng > minLng) ((r.lng - minLng) / (maxLng - minLng)).toFloat() else 0.5f
            val fy = if (maxLat > minLat) (1 - (r.lat - minLat) / (maxLat - minLat)).toFloat() else 0.5f
            Box(
                Modifier.align(androidx.compose.ui.BiasAlignment(fx * 1.4f - 0.7f, fy * 1.0f - 0.2f)).clip(CircleShape)
                    .background(colorEstado(r.corriendo).copy(alpha = 0.18f)).clickable { onTocar(r) }.padding(6.dp)
                    .semantics { contentDescription = r.nombre + if (r.corriendo) ", corriendo" else ", visible, sin correr" }
                    .testTag("marcador-${r.userId}"),
            ) { AvatarIniciales(r.nombre, r.corriendo) }
        }
    }
}

/** Publica la posicion propia mientras la app esta abierta, solo con el consentimiento vigente. */
@Composable
fun PublicadorUbicacionVivo() {
    val c = contenedor()
    val repo = c.mapaVivo ?: return
    val context = LocalContext.current
    LaunchedEffect(repo) {
        while (true) {
            if (c.consentimientos.otorgado(TipoConsentimiento.UbicacionVisible)) {
                val e = c.tracker.estado.value
                val p = e.puntos.lastOrNull()?.takeIf { e.activa }?.let { it.lat to it.lng } ?: com.gacelas.rutas.ultimaUbicacion(context)
                if (p != null) runCatching { repo.publicar(p.first, p.second, e.fase == com.gacelas.actividad.domain.FaseCarrera.Corriendo) }
            }
            delay(5_000)
        }
    }
}
