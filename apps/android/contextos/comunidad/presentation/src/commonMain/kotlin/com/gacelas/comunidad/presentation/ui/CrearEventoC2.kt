package com.gacelas.comunidad.presentation.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material3.Icon
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.reglas.BorradorEvento
import com.gacelas.comunidad.domain.reglas.DISTANCIAS_RAPIDAS
import com.gacelas.comunidad.domain.reglas.HORAS_RAPIDAS
import com.gacelas.comunidad.domain.reglas.ajustarCupo
import com.gacelas.comunidad.domain.reglas.ajustarDistancia
import com.gacelas.comunidad.domain.reglas.bloqueFecha
import com.gacelas.comunidad.domain.reglas.diasProximos
import com.gacelas.comunidad.domain.reglas.errorPaso
import com.gacelas.shared.ahoraMs
import com.gacelas.shared.fmt
import com.gacelas.shared.nuevoUuid
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.CapaHojaC2
import com.gacelas.ui.components.MapaEsquemaC2
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.gacelas.ui.movimiento.entradaAlCambiar
import com.gacelas.ui.movimiento.Mov
import androidx.compose.animation.animateColorAsState

/** Ruta que se puede elegir al crear un evento: nombre, cifras y trazo para la miniatura. */
data class RutaParaEvento(val id: String, val nombre: String, val distanciaKm: Double, val desnivelM: Int, val trazo: TrazoEvento?)

private val Campo = Color(0xFF1E2536)
private val Morado = Color(0xFFA855F7)
private val Fucsia = Color(0xFFD946EF)
private val Menta = Color(0xFF68DBA9)
private val Borde = Color(0x1FFFFFFF)

private val TIPOS = listOf(
    Triple("grupal", "Grupal", Icons.Filled.Groups),
    Triple("entrenamiento", "Entreno", Icons.Filled.Bolt),
    Triple("carrera", "Competencia", Icons.Filled.EmojiEvents),
)

private fun nombreTipo(t: String) = TIPOS.firstOrNull { it.first == t }?.second ?: "Grupal"

@Composable
private fun Etiqueta(texto: String) = Text(
    texto.uppercase(), style = GType.labelMd.copy(fontWeight = FontWeight.Bold, letterSpacing = 0.8.sp),
    color = GColors.C2Muted, modifier = Modifier.padding(bottom = 8.dp),
)

@Composable
private fun ChipC2(texto: String, activo: Boolean, onClick: () -> Unit, icono: ImageVector? = null, tag: String? = null) {
    Row(
        Modifier.height(38.dp).clip(CircleShape)
            .background(if (activo) Morado.copy(alpha = 0.2f) else GColors.C2S2)
            .border(1.dp, if (activo) Morado else Borde, CircleShape)
            .clickable(role = Role.Button, onClick = onClick)
            .semantics { selected = activo }
            .then(if (tag != null) Modifier.testTag(tag) else Modifier)
            .padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        if (icono != null) Icon(icono, null, tint = if (activo) Morado else GColors.TextPrimary, modifier = Modifier.size(18.dp))
        Text(texto, style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary)
    }
}

@Composable
private fun Stepper(valor: String, unidad: String, nombre: String, tag: String, onMenos: () -> Unit, onMas: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().height(56.dp).clip(RoundedCornerShape(18.dp)).background(Campo).border(1.dp, Borde, RoundedCornerShape(18.dp)).padding(horizontal = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        BotonRedondo(Icons.Filled.Remove, "Menos $nombre", onMenos)
        Row(Modifier.weight(1f).semantics(mergeDescendants = true) {}.testTag(tag), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.Bottom) {
            Text(valor, style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = Color.White)
            Text(" $unidad", style = GType.labelLg, color = GColors.C2Muted, modifier = Modifier.padding(bottom = 3.dp))
        }
        BotonRedondo(Icons.Filled.Add, "Más $nombre", onMas)
    }
}

@Composable
private fun BotonRedondo(icono: ImageVector, descripcion: String, onClick: () -> Unit) {
    Box(
        Modifier.size(36.dp).clip(CircleShape).background(GColors.C2S2).clickable(role = Role.Button, onClick = onClick)
            .semantics { contentDescription = descripcion },
        contentAlignment = Alignment.Center,
    ) { Icon(icono, null, tint = Color.White, modifier = Modifier.size(20.dp)) }
}

/** Portada del evento como quedará en la lista: mapa de la ruta o la portada de siempre. */
@Composable
private fun VistaPrevia(b: BorradorEvento, inicio: Long?, ruta: RutaParaEvento?, alto: Int) {
    val e = Evento(
        "vista-previa", b.titulo.ifBlank { "Tu evento" }, b.descripcion, "", b.hora, b.ubicacion, 0, b.distanciaKm,
        creadoPorUsuario = true, inicioMs = inicio, tipo = b.tipo,
    )
    FondoEvento(e, ruta?.trazo, alto.dp, modifier = Modifier.testTag("vista-previa-evento"), forma = RoundedCornerShape(22.dp)) {
        Row(Modifier.padding(12.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(
                "VISTA PREVIA", style = GType.labelMd.copy(fontWeight = FontWeight.Bold, fontSize = 10.sp), color = Color.White,
                modifier = Modifier.clip(CircleShape).background(Color(0x8C000000)).padding(horizontal = 8.dp, vertical = 3.dp),
            )
            Text(
                nombreTipo(b.tipo).uppercase(), style = GType.labelMd.copy(fontWeight = FontWeight.Bold, fontSize = 10.sp), color = Menta,
                modifier = Modifier.clip(CircleShape).background(Color(0x99000000)).padding(horizontal = 8.dp, vertical = 3.dp),
            )
        }
        Row(Modifier.align(Alignment.BottomStart).padding(14.dp), verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            if (inicio != null) {
                val (dia, numero) = bloqueFecha(inicio)
                Column(
                    Modifier.size(48.dp, 56.dp).clip(RoundedCornerShape(10.dp)).background(Color(0x8C000000)),
                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
                ) {
                    Text(dia, style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold), color = Color(0xFFDDD6FE))
                    Text(numero.toString(), style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = Color.White)
                }
            }
            Column {
                Text(
                    b.titulo.ifBlank { "Tu evento" }.uppercase(), maxLines = 1,
                    style = GType.headlineSm.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic), color = Color.White,
                )
                Text(
                    listOf(b.hora, b.ubicacion).filter { it.isNotBlank() }.joinToString(" · ").ifBlank { "Elige día, hora y lugar" },
                    style = GType.bodySm, color = Color.White.copy(alpha = 0.85f), maxLines = 1,
                )
            }
        }
    }
}

@Composable
private fun TarjetaRuta(r: RutaParaEvento, elegida: Boolean, onClick: () -> Unit) {
    Column(
        Modifier.width(150.dp).clip(RoundedCornerShape(18.dp))
            .background(if (elegida) Morado.copy(alpha = 0.15f) else GColors.C2Card)
            .border(1.dp, if (elegida) Morado else Borde, RoundedCornerShape(18.dp))
            .clickable(role = Role.Button, onClick = onClick).semantics { selected = elegida }
            .testTag("ruta-evento-${r.id}").padding(8.dp),
    ) {
        Box(Modifier.fillMaxWidth().height(82.dp).clip(RoundedCornerShape(12.dp)).background(Color(0xFF131926))) {
            val pts = r.trazo?.puntos.orEmpty()
            if (pts.size >= 2) MapaEsquemaC2(pts, Modifier.fillMaxSize(), marcadores = listOf(pts.first()))
        }
        Text(r.nombre, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = Color.White, maxLines = 1, modifier = Modifier.padding(top = 8.dp, start = 4.dp))
        Text("%.1f km · +%d m".fmt(r.distanciaKm, r.desnivelM), style = GType.labelMd, color = GColors.C2Muted, modifier = Modifier.padding(start = 4.dp))
    }
}

/**
 * Crear evento en tres pasos (igual que la web): qué y cuándo con la portada armándose,
 * dónde y cuánto, y revisar antes de publicar.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CrearEventoC2(rutas: List<RutaParaEvento>, deClub: Boolean, onCerrar: () -> Unit, onCrear: (Evento) -> Unit) {
    var paso by remember { mutableIntStateOf(1) }
    var b by remember { mutableStateOf(BorradorEvento()) }
    var error by remember { mutableStateOf<String?>(null) }
    var otraHora by remember { mutableStateOf(false) }
    var otraFecha by remember { mutableStateOf(false) }
    val dias = remember { diasProximos(ahoraMs()) }
    val ruta = rutas.firstOrNull { it.id == b.rutaId }
    val inicio = if (b.fecha.isBlank() || b.hora.isBlank()) null else inicioEvento(b.fecha, b.hora)
    fun cambiar(n: BorradorEvento) { b = n; error = null }
    fun siguiente() {
        val e = errorPaso(paso, b) ?: if (inicio == null) "Revisa la fecha y la hora" else null
        if (e != null) { error = e; return }
        if (paso < 3) { paso++; return }
        onCrear(
            Evento(
                "u-${nuevoUuid()}", b.titulo.trim(), b.descripcion.trim().ifBlank { "Evento creado por la comunidad." },
                etiquetaFechaEvento(inicio!!), b.hora, b.ubicacion.trim(), 0, b.distanciaKm,
                creadoPorUsuario = true, inicioMs = inicio, cupo = if (b.conCupo) b.cupo else null, tipo = b.tipo, rutaId = b.rutaId,
            ),
        )
    }
    fun atras() {
        if (paso == 1) onCerrar() else paso -= 1
    }

    CapaHojaC2(onCerrar, velo = false) {
        Column(Modifier.fillMaxSize().background(GColors.C2Bg).statusBarsPadding().imePadding().testTag("crear-evento")) {
            Column(Modifier.padding(horizontal = 16.dp).padding(top = 10.dp, bottom = 12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Box(
                        Modifier.size(42.dp).clip(CircleShape).background(Color(0x0DFFFFFF)).border(1.dp, Color(0x26FFFFFF), CircleShape)
                            .clickable(role = Role.Button) { atras() }.semantics { contentDescription = if (paso == 1) "Cerrar" else "Volver" },
                        contentAlignment = Alignment.Center,
                    ) { Icon(if (paso == 1) Icons.Filled.Close else Icons.AutoMirrored.Filled.ArrowBack, null, tint = Color.White) }
                    Text(if (paso == 3) "Revisa y publica" else "Nuevo evento", style = GType.headlineSm, color = Color.White, modifier = Modifier.weight(1f))
                    Text("Paso $paso de 3", style = GType.labelMd, color = GColors.C2Muted, modifier = Modifier.testTag("paso-crear"))
                }
                Row(Modifier.padding(top = 12.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    (1..3).forEach { i ->
                        val tramo by animateColorAsState(if (i <= paso) Morado else Color(0x26FFFFFF), Mov.medio(), label = "tramo-paso")
                        Box(Modifier.weight(1f).height(4.dp).clip(CircleShape).background(tramo))
                    }
                }
            }
            Column(
                Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 16.dp).padding(bottom = 24.dp).entradaAlCambiar(paso),
                verticalArrangement = Arrangement.spacedBy(20.dp),
            ) {
                when (paso) {
                    1 -> {
                        VistaPrevia(b, inicio, ruta, 176)
                        CampoTexto("Nombre", b.titulo, { cambiar(b.copy(titulo = it.take(80))) }, "Fondo del sábado")
                        Column {
                            Etiqueta("Tipo")
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                TIPOS.forEach { (k, v, ic) -> ChipC2(v, b.tipo == k, { cambiar(b.copy(tipo = k)) }, ic) }
                            }
                        }
                        Column {
                            Etiqueta("Día")
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                dias.forEachIndexed { i, d ->
                                    val activo = b.fecha == d.fecha && !otraFecha
                                    Column(
                                        Modifier.weight(1f).height(62.dp).clip(RoundedCornerShape(16.dp))
                                            .background(if (activo) Morado else GColors.C2S2)
                                            .clickable(role = Role.Button) { otraFecha = false; cambiar(b.copy(fecha = d.fecha)) }
                                            .semantics { selected = activo; contentDescription = "${d.dia} ${d.numero}" }
                                            .testTag("dia-evento-$i"),
                                        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
                                    ) {
                                        Text(d.dia, style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold), color = if (activo) GColors.C2Bg else GColors.C2Muted)
                                        Text(d.numero.toString(), style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = if (activo) GColors.C2Bg else Color.White)
                                    }
                                }
                            }
                            Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                                ChipC2("Otra fecha", otraFecha, { otraFecha = !otraFecha }, Icons.Filled.CalendarMonth)
                            }
                            if (otraFecha) CampoTexto("Fecha (AAAA-MM-DD)", b.fecha, { cambiar(b.copy(fecha = it.take(10))) }, "2027-01-10")
                        }
                        Column {
                            Etiqueta("Hora")
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                HORAS_RAPIDAS.forEach { h -> ChipC2(h, b.hora == h && !otraHora, { otraHora = false; cambiar(b.copy(hora = h)) }, tag = "hora-$h") }
                                ChipC2("Otra", otraHora, { otraHora = !otraHora })
                            }
                            if (otraHora) CampoTexto("Hora (HH:MM)", b.hora, { cambiar(b.copy(hora = it.take(5))) }, "18:30")
                        }
                    }
                    2 -> {
                        CampoTexto("Punto de encuentro", b.ubicacion, { cambiar(b.copy(ubicacion = it)) }, "Parque Jipiro, entrada principal")
                        if (rutas.isNotEmpty()) Column {
                            Etiqueta("Ruta (opcional)")
                            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                rutas.forEach { r ->
                                    TarjetaRuta(r, b.rutaId == r.id) {
                                        cambiar(
                                            if (b.rutaId == r.id) b.copy(rutaId = null)
                                            else b.copy(rutaId = r.id, distanciaKm = kotlin.math.round(r.distanciaKm).toInt().coerceIn(1, 100)),
                                        )
                                    }
                                }
                            }
                            if (ruta != null) Row(
                                Modifier.padding(top = 8.dp).fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Menta.copy(alpha = 0.1f)).padding(horizontal = 12.dp, vertical = 8.dp),
                                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Icon(Icons.Filled.Check, null, tint = Menta, modifier = Modifier.size(17.dp))
                                Text("La distancia y el mapa salen de la ruta elegida", style = GType.labelMd.copy(fontWeight = FontWeight.SemiBold), color = Menta)
                            }
                        }
                        Column {
                            Etiqueta("Distancia")
                            Stepper(b.distanciaKm.toString(), "km", "distancia", "distancia-evento",
                                { cambiar(b.copy(distanciaKm = ajustarDistancia(b.distanciaKm, -1))) },
                                { cambiar(b.copy(distanciaKm = ajustarDistancia(b.distanciaKm, 1))) })
                            Row(Modifier.padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                DISTANCIAS_RAPIDAS.forEach { k -> ChipC2("$k km", b.distanciaKm == k, { cambiar(b.copy(distanciaKm = k)) }, tag = "km-$k") }
                            }
                        }
                        Column(
                            Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card).border(1.dp, Borde, RoundedCornerShape(20.dp)).padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Column(Modifier.weight(1f)) {
                                    Text("Poner cupo", style = GType.titleMd, color = Color.White)
                                    Text("Al llenarse, los demás van a lista de espera", style = GType.bodySm, color = GColors.C2Muted)
                                }
                                Switch(
                                    b.conCupo, { cambiar(b.copy(conCupo = it)) }, Modifier.testTag("cupo-interruptor"),
                                    colors = SwitchDefaults.colors(checkedTrackColor = Morado, checkedThumbColor = Color.White),
                                )
                            }
                            if (b.conCupo) Stepper(b.cupo.toString(), "personas", "cupo", "cupo-evento",
                                { cambiar(b.copy(cupo = ajustarCupo(b.cupo, -5))) },
                                { cambiar(b.copy(cupo = ajustarCupo(b.cupo, 5))) })
                        }
                    }
                    else -> {
                        VistaPrevia(b, inicio, ruta, 224)
                        val filas = listOf(
                            Triple("Cuándo", inicio?.let { etiquetaFechaEvento(it) + ", " + b.hora }.orEmpty(), 1),
                            Triple("Dónde", b.ubicacion, 2),
                            Triple("Ruta", ruta?.let { "${it.nombre} · %.1f km · +%d m".fmt(it.distanciaKm, it.desnivelM) } ?: "Sin ruta · ${b.distanciaKm} km", 2),
                            Triple("Cupo", if (b.conCupo) "${b.cupo} personas, luego lista de espera" else "Sin límite", 2),
                        )
                        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card).border(1.dp, Borde, RoundedCornerShape(20.dp)).padding(horizontal = 16.dp)) {
                            filas.forEachIndexed { i, (k, v, p) ->
                                Row(Modifier.fillMaxWidth().padding(vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Column(Modifier.weight(1f)) {
                                        Text(k.uppercase(), style = GType.labelMd.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold), color = GColors.C2Muted)
                                        Text(v, style = GType.bodyMd.copy(fontWeight = FontWeight.SemiBold), color = Color.White, maxLines = 1, modifier = Modifier.testTag("resumen-$k"))
                                    }
                                    Text(
                                        "Cambiar", style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = Color(0xFFC084FC),
                                        modifier = Modifier.clickable(role = Role.Button) { paso = p }.semantics { contentDescription = "Cambiar ${k.lowercase()}" }.padding(6.dp),
                                    )
                                }
                                if (i < filas.lastIndex) Box(Modifier.fillMaxWidth().height(1.dp).background(Borde))
                            }
                        }
                        CampoTexto("Descripción (opcional)", b.descripcion, { cambiar(b.copy(descripcion = it.take(1000))) }, "Ritmo, qué llevar, si hay café al final…", lineas = 3)
                        if (deClub) Text("Se publicará como evento del club.", style = GType.bodySm, color = GColors.C2Muted)
                    }
                }
            }
            Column(Modifier.fillMaxWidth().background(GColors.C2Bg).navigationBarsPadding().padding(horizontal = 16.dp, vertical = 12.dp)) {
                error?.let { Text(it, style = GType.bodySm, color = Color(0xFFFB7185), modifier = Modifier.padding(bottom = 8.dp).testTag("error-crear")) }
                Row(
                    Modifier.fillMaxWidth().height(58.dp).clip(RoundedCornerShape(20.dp))
                        .background(Brush.horizontalGradient(listOf(Morado, Fucsia)))
                        .clickable(role = Role.Button) { siguiente() }.testTag("crear-siguiente"),
                    horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(if (paso == 3) Icons.Filled.CheckCircle else Icons.AutoMirrored.Filled.ArrowForward, null, tint = Color.White)
                    Spacer(Modifier.width(8.dp))
                    Text(
                        when (paso) { 1 -> "Siguiente: dónde"; 2 -> "Siguiente: revisar"; else -> "Publicar evento" },
                        style = GType.titleMd, color = Color.White,
                    )
                }
            }
        }
    }
}
