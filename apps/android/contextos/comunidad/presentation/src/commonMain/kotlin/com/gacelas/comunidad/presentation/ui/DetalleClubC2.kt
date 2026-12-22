package com.gacelas.comunidad.presentation.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.EditNote
import androidx.compose.material.icons.filled.Event
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.HourglassTop
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Place
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.gacelas.comunidad.domain.modelo.Club
import com.gacelas.comunidad.domain.modelo.RolClub
import com.gacelas.comunidad.domain.modelo.TipoClub
import com.gacelas.comunidad.domain.reglas.ComunidadSemana
import com.gacelas.comunidad.domain.reglas.DetalleClubReglas
import com.gacelas.comunidad.domain.reglas.FilaRanking
import com.gacelas.comunidad.domain.reglas.accionClub
import com.gacelas.comunidad.domain.reglas.estaLleno
import com.gacelas.comunidad.domain.reglas.haceCuanto
import com.gacelas.comunidad.domain.reglas.textoHorario
import com.gacelas.comunidad.domain.reglas.textoRitmo
import com.gacelas.comunidad.presentation.DetalleClub
import com.gacelas.comunidad.presentation.DetalleClubViewModel
import com.gacelas.shared.ahoraMs
import com.gacelas.shared.decimalEs
import com.gacelas.ui.components.BotonGrandeC2
import com.gacelas.ui.components.PortadaC2
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.gacelas.ui.movimiento.entradaLista
import com.gacelas.ui.movimiento.entradaAlCambiar

private enum class PestanaClub(val nombre: String) { Muro("Muro"), Ranking("Ranking"), Eventos("Eventos"), Grupos("Grupos"), Miembros("Miembros") }

private val COLORES_AVATAR = listOf(0xFFC084FC, 0xFF68DBA9, 0xFF96CCFF, 0xFFFBBF24, 0xFFFB7185)
private val Oro = Color(0xFFFBBF24)
private val Bronce = Color(0xFFFB923C)

/**
 * Detalle de un grupo o comunidad (igual que la web, eventos/ui/DetalleClub.tsx): quien no es miembro ve
 * la presentacion, la proxima salida y el boton para unirse; quien es miembro ve las pestañas Muro,
 * Ranking, Eventos y Miembros (y Grupos en una comunidad). [galeria] pinta las fotos del club.
 */
@Composable
internal fun DetalleClubC2(
    id: String,
    c: Club,
    datos: DetalleClub,
    vm: DetalleClubViewModel,
    ranking: List<FilaRanking>,
    onAtras: () -> Unit,
    onEvento: (String) -> Unit,
    onCrearEvento: (String) -> Unit,
    onAviso: (String) -> Unit,
    onClub: (String) -> Unit,
    onReportar: ((Club) -> Unit)?,
    onEditar: () -> Unit,
    onEliminar: () -> Unit,
    galeria: @Composable () -> Unit,
) {
    val yo = datos.yo
    if (yo?.activo == true) MiembroClubC2(id, c, datos, vm, ranking, onAtras, onEvento, onCrearEvento, onAviso, onClub, onReportar, onEditar, onEliminar, galeria)
    else VisitanteClubC2(c, datos, vm, ranking, onAtras, onAviso, onClub, onReportar, galeria)
}

@Composable
private fun Avatar(nombre: String, i: Int, tam: Int = 36) {
    val color = Color(COLORES_AVATAR[i % COLORES_AVATAR.size])
    Box(
        Modifier.size(tam.dp).clip(CircleShape).background(GColors.C2Bg).border(2.dp, color, CircleShape),
        contentAlignment = Alignment.Center,
    ) { Text(DetalleClubReglas.iniciales(nombre), style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = color) }
}

@Composable
private fun BotonRedondo(icono: androidx.compose.ui.graphics.vector.ImageVector, descripcion: String, tag: String? = null, onClick: () -> Unit) {
    Box(
        Modifier.size(44.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.45f)).border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape)
            .clickable(role = Role.Button, onClick = onClick).semantics { contentDescription = descripcion }
            .then(if (tag != null) Modifier.testTag(tag) else Modifier),
        contentAlignment = Alignment.Center,
    ) { Icon(icono, null, tint = Color.White) }
}

private fun textoMiembros(c: Club) =
    if (c.cupo != null) "${c.miembros}/${c.cupo}" to "miembros" else "${c.miembros}" to (if (c.miembros == 1) "miembro" else "miembros")

private fun km(v: Double, decimales: Int = 1) = if (decimales == 0) "${kotlin.math.round(v).toInt()}" else decimalEs(v)

@Composable
private fun TarjetaDetalle(modifier: Modifier = Modifier, tag: String? = null, content: @Composable ColumnScope.() -> Unit) = Column(
    modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(22.dp))
        .padding(16.dp).then(if (tag != null) Modifier.testTag(tag) else Modifier),
    verticalArrangement = Arrangement.spacedBy(10.dp),
    content = content,
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun TarjetaSalida(c: Club) {
    if (c.tipo != TipoClub.grupo) return
    val salida = remember(c.dias, c.hora) { DetalleClubReglas.proximaSalida(c.dias, c.hora, ahoraMs()) }
    val abrir = LocalUriHandler.current
    TarjetaDetalle(tag = "proxima-salida") {
        Text(if (salida != null) "PRÓXIMA SALIDA" else "CUÁNDO SALEN", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Violeta)
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            if (salida != null) Column(
                Modifier.width(62.dp).height(70.dp).clip(RoundedCornerShape(16.dp)).background(Color.White),
                horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
            ) {
                Text(salida.dia, style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = Color(0xFFA855F7))
                Text("${salida.numero}", style = GType.headlineMd.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Normal), color = Color(0xFF0B0813))
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    listOfNotNull(c.hora, c.lugarEncuentro.ifBlank { null }).joinToString(" · ").ifBlank { "Lugar y hora por definir" },
                    style = GType.titleMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary,
                )
                if (c.ciudad.isNotBlank()) Text(c.ciudad, style = GType.bodySm, color = GColors.C2Muted)
                FlowRow(Modifier.testTag("datos-grupo"), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf(c.nivel.etiqueta, textoRitmo(c.ritmoSegKm) ?: "Ritmo libre", textoHorario(c.dias, c.hora).ifBlank { "Días por definir" }).forEach {
                        Text(
                            it, style = GType.labelMd.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary,
                            modifier = Modifier.clip(CircleShape).background(GColors.C2S2).border(1.dp, Color.White.copy(alpha = 0.1f), CircleShape).padding(horizontal = 10.dp, vertical = 5.dp),
                        )
                    }
                }
            }
        }
        if ((c.lat != null && c.lng != null) || c.enlace != null) Row(verticalAlignment = Alignment.CenterVertically) {
            if (c.lat != null && c.lng != null) Row(
                Modifier.clip(CircleShape).clickable(role = Role.Button) { runCatching { abrir.openUri("https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}") } }.padding(vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.Place, null, tint = GColors.C2Violeta, modifier = Modifier.size(19.dp))
                Spacer(Modifier.width(6.dp))
                Text("Cómo llegar", style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.C2Violeta)
            }
            Spacer(Modifier.weight(1f))
            c.enlace?.let { url ->
                Row(
                    Modifier.clip(CircleShape).clickable(role = Role.Button) { runCatching { abrir.openUri(url) } }.padding(vertical = 6.dp).testTag("enlace-club"),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(if (url.contains("instagram.com")) "Instagram" else "Visitar sitio", style = GType.labelLg, color = GColors.C2Muted)
                    Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, null, tint = GColors.C2Muted)
                }
            }
        }
    }
}

@Composable
private fun PieAcciones(c: Club, datos: DetalleClub, onReportar: ((Club) -> Unit)?, onEliminar: () -> Unit) {
    val yo = datos.yo
    Row(horizontalArrangement = Arrangement.spacedBy(16.dp), verticalAlignment = Alignment.CenterVertically) {
        if (onReportar != null && datos.yoId != null && yo?.rol != RolClub.owner) Row(
            Modifier.clip(CircleShape).clickable(role = Role.Button) { onReportar(c) }.padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(Icons.Filled.Flag, null, tint = GColors.C2Muted, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(4.dp))
            Text(if (c.tipo == TipoClub.comunidad) "Reportar comunidad" else "Reportar grupo", style = GType.bodySm, color = GColors.C2Muted)
        }
        if (yo?.rol == RolClub.owner) Row(
            Modifier.clip(CircleShape).clickable(role = Role.Button, onClick = onEliminar).padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(Icons.Filled.Delete, null, tint = GColors.C2Peligro, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(4.dp))
            Text(if (c.tipo == TipoClub.comunidad) "Eliminar comunidad" else "Eliminar grupo", style = GType.bodySm, color = GColors.C2Peligro)
        }
    }
}

@Composable
private fun ListaGrupos(datos: DetalleClub, onClub: (String) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Grupos (${datos.grupos.size})", style = GType.titleMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
        if (datos.grupos.isEmpty()) Text("Esta comunidad aún no tiene grupos.", style = GType.bodySm, color = GColors.C2Muted)
        datos.grupos.forEachIndexed { i, g -> Box(Modifier.entradaLista(i)) { TarjetaClub(g) { onClub(g.id) } } }
    }
}

@Composable
private fun Publicaciones(datos: DetalleClub, vm: DetalleClubViewModel, onAviso: (String) -> Unit) {
    val ahora = remember { ahoraMs() }
    Column(Modifier.testTag("posts-club"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        datos.posts.forEachIndexed { i, p ->
            TarjetaDetalle {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Avatar(p.nombre, i + 3)
                    Spacer(Modifier.width(10.dp))
                    Column(Modifier.weight(1f)) {
                        Text(p.nombre, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        if (p.creadoMs != null) Text(haceCuanto(p.creadoMs, ahora), style = GType.bodySm, color = GColors.C2Muted)
                    }
                    if (p.usuarioId == datos.yoId || datos.gestiono) Box(
                        Modifier.size(40.dp).clip(CircleShape).clickable(role = Role.Button) { vm.borrarPost(p.id, onAviso) }
                            .semantics { contentDescription = "Borrar publicación de ${p.nombre}" },
                        contentAlignment = Alignment.Center,
                    ) { Icon(Icons.Filled.Delete, null, tint = GColors.C2Muted, modifier = Modifier.size(19.dp)) }
                }
                Text(p.texto, style = GType.bodyMd, color = GColors.TextPrimary)
            }
        }
    }
}

// ---------- Quien no es miembro ----------

@Composable
private fun VisitanteClubC2(
    c: Club, datos: DetalleClub, vm: DetalleClubViewModel, ranking: List<FilaRanking>, onAtras: () -> Unit, onAviso: (String) -> Unit,
    onClub: (String) -> Unit, onReportar: ((Club) -> Unit)?, galeria: @Composable () -> Unit,
) {
    val yo = datos.yo
    val lleno = estaLleno(c)
    val accion = if (datos.yoId != null) accionClub(yo, c.conAprobacion, c.tipo, lleno) else null
    val activos = datos.miembros.filter { it.activo }
    val (cifra, etiqueta) = textoMiembros(c)
    Box(Modifier.fillMaxSize().background(GColors.C2Bg)) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(bottom = if (accion != null || datos.yoId == null) 150.dp else 32.dp)) {
            Box {
                PortadaC2(c.portada, c.nombre, alto = 300.dp, forma = RoundedCornerShape(0.dp))
                Box(Modifier.matchParentSize().background(Brush.verticalGradient(listOf(Color.Black.copy(alpha = 0.35f), Color.Transparent, GColors.C2Bg))))
                Row(Modifier.fillMaxWidth().statusBarsPadding().padding(16.dp)) {
                    BotonRedondo(Icons.AutoMirrored.Filled.ArrowBack, "Volver", onClick = onAtras)
                }
                Row(Modifier.align(Alignment.BottomStart).offset(y = 24.dp).padding(horizontal = 20.dp), verticalAlignment = Alignment.Bottom) {
                    Box(Modifier.clip(RoundedCornerShape(16.dp)).border(4.dp, GColors.C2Bg, RoundedCornerShape(16.dp))) { LogoClub(c, 72) }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.padding(bottom = 4.dp)) {
                        Text(
                            c.tipo.etiqueta.uppercase(), style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Menta,
                            modifier = Modifier.clip(CircleShape).background(GColors.C2Menta.copy(alpha = 0.15f)).border(1.dp, GColors.C2Menta.copy(alpha = 0.4f), CircleShape).padding(horizontal = 10.dp, vertical = 3.dp),
                        )
                        datos.comunidad?.let { co ->
                            Text("Parte de ${co.nombre} ›", style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.C2Violeta, modifier = Modifier.padding(top = 4.dp).clickable { onClub(co.id) })
                        }
                    }
                }
            }
            Column(Modifier.padding(start = 20.dp, end = 20.dp, top = 40.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(c.nombre.uppercase(), style = GType.headlineXl.copy(fontWeight = FontWeight.Black), color = GColors.TextPrimary)
                    if (c.frase.isNotBlank()) Text("“${c.frase}”", style = GType.titleMd.copy(fontStyle = FontStyle.Italic), color = GColors.C2Violeta, modifier = Modifier.testTag("frase-club"))
                    Text(c.descripcion.ifBlank { "Sin descripción." }, style = GType.bodyMd, color = GColors.C2Muted)
                }
                Row {
                    Cifra(cifra, etiqueta, GColors.TextPrimary, Modifier.weight(1f).testTag("miembros-club"), if (c.conAprobacion) "Privado" else "Público")
                    Cifra(km(DetalleClubReglas.kmSemana(ranking), 0), "km esta semana", GColors.C2Menta, Modifier.weight(1f))
                    if (c.tipo == TipoClub.grupo) Cifra("${c.dias.size}", "salidas por semana", GColors.C2Cielo, Modifier.weight(1f))
                    else Cifra("${datos.grupos.size}", "grupos", GColors.C2Cielo, Modifier.weight(1f))
                }
                TarjetaSalida(c)
                if (activos.isNotEmpty()) Row(verticalAlignment = Alignment.CenterVertically) {
                    Row(horizontalArrangement = Arrangement.spacedBy((-8).dp)) { activos.take(5).forEachIndexed { i, m -> Avatar(m.nombre, i) } }
                    Spacer(Modifier.width(10.dp))
                    Text(DetalleClubReglas.textoCorrenAqui(activos.map { it.nombre }, c.miembros), style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary)
                }
                if (c.contacto.isNotBlank()) Text("Contacto: ${c.contacto}", style = GType.bodySm, color = GColors.C2Muted)
                if (c.tipo == TipoClub.comunidad) ListaGrupos(datos, onClub)
                galeria()
                if (!c.conAprobacion && datos.posts.isNotEmpty()) {
                    Text("Del muro", style = GType.titleMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                    Publicaciones(datos, vm, onAviso)
                }
                if (datos.yoId != null && yo == null && lleno) Text("El grupo está lleno.", style = GType.bodySm, color = GColors.C2Muted)
                PieAcciones(c, datos, onReportar, onEliminar = {})
            }
        }
        if (accion != null || datos.yoId == null) Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().background(GColors.C2Bg.copy(alpha = 0.97f)).navigationBarsPadding().padding(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            if (accion == null) Text("Inicia sesión para unirte.", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.align(Alignment.CenterHorizontally))
            else {
                if (c.conAprobacion && yo == null) Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Lock, null, tint = GColors.C2Muted, modifier = Modifier.size(15.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("${if (c.tipo == TipoClub.comunidad) "Comunidad privada" else "Grupo privado"}: un admin aprueba tu solicitud", style = GType.bodySm, color = GColors.C2Muted)
                }
                BotonGrandeC2(
                    accion, { vm.accionPrincipal(onAviso) }, enabled = yo == null, tag = "accion-club",
                    icono = { Icon(if (yo != null) Icons.Filled.HourglassTop else Icons.Filled.CheckCircle, null, tint = GColors.TextPrimary) },
                )
            }
        }
    }
}

@Composable
private fun Cifra(valor: String, etiqueta: String, color: Color, modifier: Modifier = Modifier, detalle: String? = null) {
    Column(modifier) {
        Text(valor, style = GType.headlineLg.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Normal), color = color, maxLines = 1)
        Text(etiqueta, style = GType.bodySm, color = GColors.C2Muted)
        if (detalle != null) Text(detalle, style = GType.bodySm, color = GColors.C2Muted)
    }
}

// ---------- Miembro ----------

@Composable
private fun MiembroClubC2(
    id: String, c: Club, datos: DetalleClub, vm: DetalleClubViewModel, ranking: List<FilaRanking>, onAtras: () -> Unit, onEvento: (String) -> Unit,
    onCrearEvento: (String) -> Unit, onAviso: (String) -> Unit, onClub: (String) -> Unit, onReportar: ((Club) -> Unit)?, onEditar: () -> Unit,
    onEliminar: () -> Unit, galeria: @Composable () -> Unit,
) {
    val yo = datos.yo ?: return
    var pestana by remember { mutableStateOf(PestanaClub.Muro) }
    val pestanas = PestanaClub.entries.filter { it != PestanaClub.Grupos || c.tipo == TipoClub.comunidad }
    val pendientes = datos.miembros.filter { !it.activo }
    val (cifra, etiqueta) = textoMiembros(c)
    Column(Modifier.fillMaxSize().background(GColors.C2Bg)) {
        Box {
            PortadaC2(c.portada, c.nombre, alto = 176.dp, forma = RoundedCornerShape(0.dp))
            Box(Modifier.matchParentSize().background(Brush.verticalGradient(listOf(Color.Black.copy(alpha = 0.5f), Color.Black.copy(alpha = 0.35f), GColors.C2Bg))))
            Row(Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                BotonRedondo(Icons.AutoMirrored.Filled.ArrowBack, "Volver", onClick = onAtras)
                Spacer(Modifier.width(10.dp))
                LogoClub(c, 44)
                Spacer(Modifier.width(10.dp))
                Column(Modifier.weight(1f)) {
                    Text(c.nombre.uppercase(), style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(
                        "$cifra $etiqueta · ${DetalleClubReglas.textoMiRol(yo.rol, c.tipo)}", style = GType.bodySm, color = Color.White.copy(alpha = 0.8f),
                        maxLines = 1, modifier = Modifier.testTag("miembros-club"),
                    )
                }
                if (datos.gestiono) BotonRedondo(Icons.Filled.Edit, "Editar", tag = "editar-club", onClick = onEditar)
            }
            Row(
                Modifier.align(Alignment.BottomCenter).padding(horizontal = 16.dp).fillMaxWidth().clip(CircleShape).background(GColors.C2Card.copy(alpha = 0.95f))
                    .border(1.dp, Color.White.copy(alpha = 0.1f), CircleShape).horizontalScroll(rememberScrollState()).padding(4.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                pestanas.forEach { p ->
                    val activa = p == pestana
                    Box(
                        Modifier.widthIn(min = 76.dp).height(40.dp).clip(CircleShape)
                            .background(if (activa) Brush.horizontalGradient(listOf(Color(0xFFA855F7), Color(0xFFD946EF))) else Brush.horizontalGradient(listOf(Color.Transparent, Color.Transparent)))
                            .clickable(role = Role.Tab) { pestana = p }.semantics { selected = activa }.testTag("pestana-club-${p.name}").padding(horizontal = 12.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(p.nombre, style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = if (activa) Color.White else GColors.C2Muted)
                            if (p == PestanaClub.Muro && datos.gestiono && pendientes.isNotEmpty()) {
                                Spacer(Modifier.width(4.dp)); Box(Modifier.size(7.dp).clip(CircleShape).background(Oro))
                            }
                        }
                    }
                }
            }
        }
        Column(
            // El contenido de cada pestana entra con un fundido corto al cambiar de pestana.
            Modifier.weight(1f).verticalScroll(rememberScrollState()).navigationBarsPadding().padding(start = 16.dp, end = 16.dp, top = 16.dp, bottom = 24.dp)
                .entradaAlCambiar(pestana),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            when (pestana) {
                PestanaClub.Muro -> Muro(c, datos, vm, onAviso, galeria)
                PestanaClub.Ranking -> RankingClub(ranking)
                PestanaClub.Eventos -> EventosClub(id, datos, onEvento, onCrearEvento)
                PestanaClub.Grupos -> ListaGrupos(datos, onClub)
                PestanaClub.Miembros -> MiembrosClub(c, datos, vm, onAviso, onReportar, onEliminar)
            }
        }
    }
}

@Composable
private fun Muro(c: Club, datos: DetalleClub, vm: DetalleClubViewModel, onAviso: (String) -> Unit, galeria: @Composable () -> Unit) {
    val texto by vm.texto.collectAsState()
    val pendientes = datos.miembros.filter { !it.activo }
    if (datos.gestiono && pendientes.isNotEmpty()) Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(Oro.copy(alpha = 0.06f)).border(1.dp, Oro.copy(alpha = 0.4f), RoundedCornerShape(22.dp))
            .padding(16.dp).testTag("solicitudes"),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Text(
            "${pendientes.size} ${if (pendientes.size == 1) "SOLICITUD PARA UNIRSE" else "SOLICITUDES PARA UNIRSE"}",
            style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = Oro,
        )
        pendientes.forEachIndexed { i, m ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                Avatar(m.nombre, i + 2, 32)
                Spacer(Modifier.width(10.dp))
                Text(m.nombre, style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                Pildora("Rechazar", GColors.C2S2, GColors.TextPrimary) { vm.rechazar(m.usuarioId, onAviso) }
                Spacer(Modifier.width(6.dp))
                Pildora("Aprobar", GColors.C2Menta, Color(0xFF0B0813)) { vm.aprobar(m.usuarioId, onAviso) }
            }
        }
    }
    TarjetaSalida(c)
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.weight(1f)) {
            com.gacelas.ui.components.CampoTexto(
                if (c.tipo == TipoClub.comunidad) "Escribe algo a la comunidad…" else "Escribe algo al grupo…", texto, vm::escribir,
                mostrarEtiqueta = false, onListo = { vm.publicar(onAviso) },
            )
        }
        Spacer(Modifier.width(8.dp))
        Pildora("Publicar", GColors.C2Violeta, Color(0xFF0B0813), tag = "publicar-club") { vm.publicar(onAviso) }
    }
    if (datos.posts.isEmpty()) com.gacelas.ui.components.EstadoVacioC2(
        Icons.Filled.EditNote, "Sé el primero en publicar",
        "Todavía nadie escribió aquí. Propón una salida, comparte una ruta o saluda.", compacto = true, tag = "vacio-posts-club",
    ) else Publicaciones(datos, vm, onAviso)
    galeria()
}

@Composable
private fun Pildora(texto: String, fondo: Color, color: Color, tag: String? = null, onClick: () -> Unit) {
    Box(
        Modifier.heightIn(min = 40.dp).clip(CircleShape).background(fondo).clickable(role = Role.Button, onClick = onClick).padding(horizontal = 14.dp)
            .then(if (tag != null) Modifier.testTag(tag) else Modifier),
        contentAlignment = Alignment.Center,
    ) { Text(texto, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = color) }
}

@Composable
private fun RankingClub(ranking: List<FilaRanking>) {
    Column(Modifier.testTag("ranking-club"), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Row(verticalAlignment = Alignment.Bottom) {
            Text("ESTA SEMANA", style = GType.headlineMd.copy(fontWeight = FontWeight.Black), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
            Text("${km(DetalleClubReglas.kmSemana(ranking))} km entre todos", style = GType.bodySm, color = GColors.C2Muted)
        }
        if (ranking.isEmpty()) {
            Text("Nadie ha registrado carreras esta semana. Sal a correr y abre la tabla.", style = GType.bodyMd, color = GColors.C2Muted)
        } else {
            val podio = listOf(1, 0, 2).mapNotNull { i -> ranking.getOrNull(i)?.let { i to it } }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.Bottom) {
                podio.forEach { (i, f) ->
                    val puesto = i + 1
                    val (alto, color) = when (puesto) { 1 -> 148 to Oro; 2 -> 124 to GColors.TextPrimary; else -> 104 to Bronce }
                    Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Avatar(f.nombre, puesto, 42)
                        Column(
                            Modifier.fillMaxWidth().height(alto.dp).clip(RoundedCornerShape(16.dp)).background(color.copy(alpha = 0.08f))
                                .border(1.dp, color.copy(alpha = 0.5f), RoundedCornerShape(16.dp)).padding(top = 10.dp, start = 4.dp, end = 4.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Text("$puesto", style = GType.headlineLg.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Normal), color = color)
                            Text(if (f.propio) "Tú" else f.nombre.substringBefore(' '), style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text("${km(f.km)} km", style = GType.bodySm, color = GColors.C2Muted)
                        }
                    }
                }
                repeat(3 - podio.size) { Spacer(Modifier.weight(1f)) }
            }
            val maxKm = ranking.maxOf { it.km }.coerceAtLeast(1.0)
            ranking.drop(3).forEachIndexed { i, f ->
                Row(
                    Modifier.entradaLista(i).fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(if (f.propio) Color(0xFFA855F7).copy(alpha = 0.15f) else GColors.C2Card)
                        .border(1.dp, if (f.propio) GColors.C2Violeta.copy(alpha = 0.6f) else Color.White.copy(alpha = 0.1f), RoundedCornerShape(16.dp)).padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("${i + 4}", style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = GColors.C2Muted, modifier = Modifier.width(26.dp))
                    Avatar(f.nombre, i)
                    Spacer(Modifier.width(10.dp))
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                        Text(if (f.propio) "Tú" else f.nombre, style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Box(Modifier.fillMaxWidth().height(6.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.1f))) {
                            Box(Modifier.fillMaxWidth((f.km / maxKm).toFloat().coerceIn(0f, 1f)).height(6.dp).clip(CircleShape).background(if (f.propio) GColors.C2Menta else GColors.C2Violeta))
                        }
                    }
                    Spacer(Modifier.width(10.dp))
                    Text("${km(f.km)} km", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                }
            }
            ComunidadSemana.posicion(ranking)?.takeIf { it.siguiente != null }?.let { p ->
                Column(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(GColors.C2Menta.copy(alpha = 0.1f)).border(1.dp, GColors.C2Menta.copy(alpha = 0.3f), RoundedCornerShape(16.dp))
                        .padding(14.dp).testTag("te-faltan"),
                ) {
                    Text("Te faltan ${km(p.faltaKm)} km para pasar a ${p.siguiente!!.substringBefore(' ')}", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.C2Menta)
                    Text("Si lo logras antes del domingo, subes al ${p.puesto - 1}.º puesto", style = GType.bodySm, color = GColors.C2Muted)
                }
            }
        }
        Text("Cuenta los km que cada miembro registra en Gacelas.", style = GType.bodySm, color = GColors.C2Muted)
    }
}

@Composable
private fun EventosClub(id: String, datos: DetalleClub, onEvento: (String) -> Unit, onCrearEvento: (String) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text("Próximos eventos", style = GType.titleMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
        if (datos.gestiono) Text(
            "+ Crear", style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.C2Violeta,
            modifier = Modifier.clip(CircleShape).clickable(role = Role.Button) { onCrearEvento(id) }.padding(8.dp).testTag("crear-evento-club"),
        )
    }
    if (datos.eventos.isEmpty()) Text("Sin eventos programados.", style = GType.bodyMd, color = GColors.C2Muted)
    datos.eventos.forEachIndexed { i, e ->
        Row(
            Modifier.entradaLista(i).fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(18.dp))
                .clickable(role = Role.Button) { onEvento(e.id) }.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(Color(0xFFA855F7).copy(alpha = 0.2f)), contentAlignment = Alignment.Center) {
                Icon(Icons.Filled.Event, null, tint = GColors.C2Violeta)
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(e.titulo, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text("${e.fecha} · ${e.hora}", style = GType.bodySm, color = GColors.C2Muted)
            }
            Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, null, tint = GColors.C2Muted)
        }
    }
}

@Composable
private fun MiembrosClub(c: Club, datos: DetalleClub, vm: DetalleClubViewModel, onAviso: (String) -> Unit, onReportar: ((Club) -> Unit)?, onEliminar: () -> Unit) {
    val yo = datos.yo
    val activos = datos.miembros.filter { it.activo }
    Text("${activos.size} ${if (activos.size == 1) "miembro" else "miembros"}", style = GType.titleMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
    Column(Modifier.testTag("lista-miembros"), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        activos.forEachIndexed { i, m ->
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(18.dp)).padding(12.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Avatar(m.nombre, i)
                Spacer(Modifier.width(10.dp))
                Text(if (m.usuarioId == datos.yoId) "${m.nombre} (tú)" else m.nombre, style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(m.rol.etiqueta, style = GType.labelMd, color = GColors.C2Muted, modifier = Modifier.clip(CircleShape).background(GColors.C2S2).padding(horizontal = 8.dp, vertical = 4.dp))
                if (yo?.rol == RolClub.owner && m.rol != RolClub.owner) Text(
                    if (m.rol == RolClub.admin) "Quitar admin" else "Hacer admin", style = GType.labelMd.copy(fontWeight = FontWeight.SemiBold), color = GColors.C2Violeta,
                    modifier = Modifier.clip(CircleShape).clickable(role = Role.Button) { vm.alternarAdmin(m, onAviso) }.padding(8.dp),
                )
                if (datos.gestiono && m.rol == RolClub.member && m.usuarioId != datos.yoId) Text(
                    "Expulsar", style = GType.labelMd.copy(fontWeight = FontWeight.SemiBold), color = GColors.C2Peligro,
                    modifier = Modifier.clip(CircleShape).clickable(role = Role.Button) { vm.expulsar(m.usuarioId, onAviso) }.padding(8.dp),
                )
            }
        }
    }
    if (c.contacto.isNotBlank()) Text("Contacto: ${c.contacto}", style = GType.bodySm, color = GColors.C2Muted)
    accionClub(yo, c.conAprobacion, c.tipo, estaLleno(c))?.let { a ->
        Pildora(a, GColors.C2S2, GColors.TextPrimary, tag = "accion-club") { vm.accionPrincipal(onAviso) }
    }
    PieAcciones(c, datos, onReportar, onEliminar)
}
