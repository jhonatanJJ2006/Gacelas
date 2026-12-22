package com.gacelas.comunidad.presentation.ui

import com.gacelas.ui.movimiento.entradaLista
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.CutCornerShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.horizontalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Lock
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.unit.sp
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material.icons.automirrored.filled.DirectionsRun
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Place
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.SearchOff
import androidx.compose.material.icons.filled.Speed
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import com.gacelas.comunidad.domain.reglas.estaLleno
import com.gacelas.ui.components.EsqueletoTarjetas
import com.gacelas.ui.components.BotonChipC2
import com.gacelas.ui.components.BotonSecundario
import com.gacelas.ui.components.EtiquetaC2
import com.gacelas.ui.components.FormaBotonC2
import com.gacelas.ui.components.FormaC2
import com.gacelas.ui.components.TituloSeccion
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.gacelas.comunidad.domain.modelo.BorradorClub
import com.gacelas.comunidad.domain.modelo.Club
import com.gacelas.comunidad.domain.modelo.NivelGrupo
import com.gacelas.comunidad.domain.modelo.TipoClub
import com.gacelas.comunidad.domain.reglas.DIAS_CORTOS
import com.gacelas.comunidad.domain.reglas.LIMITE_CREACION
import com.gacelas.comunidad.domain.reglas.LIMITE_DIARIO
import com.gacelas.comunidad.domain.reglas.filtrarClubes
import com.gacelas.comunidad.domain.reglas.textoHorario
import com.gacelas.comunidad.domain.reglas.textoRitmo
import com.gacelas.comunidad.presentation.ClubesViewModel
import com.gacelas.ui.components.BotonPrimario
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.EncabezadoAtras
import com.gacelas.ui.components.Interruptor
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

/** Selector de punto de encuentro de la plataforma: recibe el punto actual y devuelve el elegido. */
typealias SelectorPunto = @Composable (lat: Double?, lng: Double?, onElegir: (Double, Double) -> Unit) -> Unit

@Composable
internal fun SinServidorClubes() = com.gacelas.ui.components.WidgetC2("Clubes de Loja", Modifier.padding(16.dp).fillMaxWidth(), tag = "clubes-sin-servidor") {
    Text("Los grupos y comunidades necesitan conexión con el servidor.", style = GType.bodyMd, color = GColors.TextSecondary)
}

@Composable
private fun Chip(texto: String, activo: Boolean, modifier: Modifier = Modifier, compacto: Boolean = false, onClick: () -> Unit) {
    val forma = androidx.compose.foundation.shape.RoundedCornerShape(14.dp)
    Box(
        modifier.clip(forma).background(if (activo) GColors.Primary.copy(alpha = 0.35f) else GColors.SurfaceContainer)
            .border(1.dp, if (activo) GColors.Primary400 else GColors.BorderSubtle, forma).clickable(onClick = onClick).padding(horizontal = if (compacto) 2.dp else 12.dp, vertical = 8.dp),
        contentAlignment = Alignment.Center,
    ) { Text(texto, style = GType.labelMd, color = if (activo) GColors.TextPrimary else GColors.TextSecondary, maxLines = 1) }
}

@Composable
internal fun LogoClub(c: Club, tam: Int = 44) = Box(
    Modifier.size(tam.dp).clip(RoundedCornerShape(12.dp)).background(GColors.Primary.copy(alpha = 0.25f)),
    contentAlignment = Alignment.Center,
) {
    Text(c.nombre.split(" ").filter { it.isNotBlank() }.take(2).joinToString("") { it.take(1) }.uppercase(), style = GType.titleMd, color = GColors.Primary400)
}

/** Lista con pestañas Grupos / Comunidades, búsqueda y filtro de nivel; el + de la barra abre el registro. */
@Composable
fun ClubesContenido(
    vm: ClubesViewModel,
    conServidor: Boolean,
    onAtras: () -> Unit,
    onClub: (String) -> Unit,
    onAviso: (String) -> Unit,
    selectorPunto: SelectorPunto? = null,
    tipoInicial: TipoClub = TipoClub.grupo,
) {
    val datos by vm.datos.collectAsState()
    val error by vm.error.collectAsState()
    val solicitados by vm.solicitados.collectAsState()
    var tipo by remember { mutableStateOf(tipoInicial) }
    var q by remember { mutableStateOf("") }
    var nivel by remember { mutableStateOf<NivelGrupo?>(null) }
    var creando by remember { mutableStateOf<TipoClub?>(null) }
    creando?.let { t ->
        FormularioClubContenido(
            titulo = if (t == TipoClub.comunidad) "Registrar comunidad" else "Registrar grupo",
            inicial = BorradorClub(tipo = t),
            comunidades = datos?.first.orEmpty().filter { it.tipo == TipoClub.comunidad },
            permitirTipo = true,
            selectorPunto = selectorPunto,
            onCancelar = { creando = null },
            onGuardar = { b -> vm.crear(b, onCreado = { creando = null; onClub(it) }, onError = onAviso) },
        )
        return
    }
    val esGrupo = tipo == TipoClub.grupo
    val km by vm.km.collectAsState()
    val ahora = remember { com.gacelas.shared.ahoraMs() }
    Column(Modifier.fillMaxSize().background(GColors.C2Bg)) {
        // Cabecera C2: atras de cristal, CLUBES en Anton y "+ Crear" blanco (igual que la web).
        Row(
            Modifier.fillMaxWidth().statusBarsPadding().padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                Modifier.size(44.dp).clip(CircleShape).background(GColors.TextPrimary.copy(alpha = 0.06f))
                    .border(1.dp, GColors.TextPrimary.copy(alpha = 0.1f), CircleShape).clickable(onClick = onAtras)
                    .semantics { contentDescription = "Volver" },
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.AutoMirrored.Filled.ArrowBack, null, tint = GColors.TextPrimary) }
            Text(
                "CLUBES", style = GType.headlineXl.copy(fontSize = 30.sp, lineHeight = 32.sp, fontStyle = FontStyle.Normal),
                color = GColors.TextPrimary, modifier = Modifier.weight(1f).padding(start = 12.dp),
            )
            if (conServidor) Row(
                Modifier.clip(CircleShape).background(Color.White).clickable { creando = tipo }
                    .semantics { contentDescription = if (esGrupo) "Registrar grupo" else "Registrar comunidad" }
                    .padding(horizontal = 14.dp, vertical = 9.dp).testTag("crear-club"),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.Add, null, tint = Color.Black, modifier = Modifier.size(18.dp))
                Text("Crear", style = GType.labelLg, color = Color.Black)
            }
        }
        if (!conServidor) return SinServidorClubes()
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).navigationBarsPadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            val todos = datos?.first.orEmpty()
            Row(
                Modifier.fillMaxWidth().clip(CircleShape).background(GColors.C2Card).border(1.dp, GColors.TextPrimary.copy(alpha = 0.1f), CircleShape).padding(4.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                val nG = todos.count { it.tipo == TipoClub.grupo }
                val nC = todos.count { it.tipo == TipoClub.comunidad }
                Segmento(if (datos != null && nG > 0) "Grupos · $nG" else "Grupos", esGrupo, Modifier.weight(1f).testTag("pestana-grupos")) { tipo = TipoClub.grupo }
                Segmento(if (datos != null && nC > 0) "Comunidades · $nC" else "Comunidades", !esGrupo, Modifier.weight(1f).testTag("pestana-comunidades")) { tipo = TipoClub.comunidad }
            }
            CampoTexto(
                "Buscar", q, { q = it.take(60) }, mostrarEtiqueta = false,
                placeholder = if (esGrupo) "Nombre, lugar o ciudad" else "Buscar comunidades",
                inicio = { Icon(Icons.Filled.Search, null, tint = GColors.C2Muted) },
                trailing = if (q.isEmpty()) null else {
                    { IconButton(onClick = { q = "" }, modifier = Modifier.testTag("limpiar-busqueda")) { Icon(Icons.Filled.Close, "Limpiar búsqueda", tint = GColors.TextSecondary) } }
                },
            )
            val mios0 = datos?.second.orEmpty()
            val agenda = remember(todos, mios0) { com.gacelas.comunidad.domain.reglas.agendaGrupos(todos, mios0, ahora) }
            if (esGrupo && agenda.isNotEmpty()) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    EtiquetaC2("Tu agenda", Modifier.weight(1f))
                    Text("Próximas salidas", style = GType.bodySm, color = GColors.C2Muted)
                }
                Row(Modifier.horizontalScrollCompat().testTag("agenda-movil"), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    agenda.take(5).forEachIndexed { i, (c, ms) ->
                        val forma = RoundedCornerShape(18.dp)
                        Column(
                            Modifier.width(170.dp).clip(forma).background(if (i == 0) GColors.C2Morado.copy(alpha = 0.25f) else GColors.C2Card)
                                .border(1.dp, if (i == 0) GColors.C2Violeta.copy(alpha = 0.5f) else GColors.TextPrimary.copy(alpha = 0.08f), forma)
                                .clickable { onClub(c.id) }.padding(12.dp),
                        ) {
                            Text(com.gacelas.comunidad.domain.reglas.textoSalida(ms, ahora).uppercase(), style = GType.labelMd, color = GColors.C2Violeta)
                            Text(c.nombre, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                    }
                }
            }
            val ranking = remember(todos, km) { com.gacelas.comunidad.domain.reglas.rankingGrupos(todos, km) }
            if (!esGrupo && ranking.isNotEmpty()) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    EtiquetaC2("Ranking de grupos", Modifier.weight(1f))
                    Text("Últimas 4 semanas", style = GType.bodySm, color = GColors.C2Muted)
                }
                Column(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card)
                        .border(1.dp, GColors.TextPrimary.copy(alpha = 0.08f), RoundedCornerShape(20.dp)).padding(16.dp).testTag("ranking-movil"),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    val max = ranking.first().second
                    ranking.forEachIndexed { i, (c, k) ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("${i + 1}", style = GType.headlineXl.copy(fontSize = 24.sp, lineHeight = 26.sp, fontStyle = FontStyle.Normal), color = GColors.C2Violeta, modifier = Modifier.width(24.dp))
                            Column(Modifier.weight(1f).padding(start = 8.dp)) {
                                Row {
                                    Text(c.nombre, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                                    Text("${com.gacelas.shared.decimalEs(k, 0)} km", style = GType.labelLg, color = GColors.TextPrimary)
                                }
                                Box(Modifier.padding(top = 4.dp).fillMaxWidth().height(6.dp).clip(CircleShape).background(GColors.C2S2)) {
                                    Box(Modifier.fillMaxWidth((k / max).toFloat()).fillMaxHeight().clip(CircleShape).background(androidx.compose.ui.graphics.Brush.horizontalGradient(listOf(GColors.C2Morado, Color(0xFFD946EF)))))
                                }
                            }
                        }
                    }
                }
            }
            if (esGrupo) Row(Modifier.horizontalScrollCompat().testTag("filtros-nivel"), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                ChipRedondo("Todos", nivel == null) { nivel = null }
                NivelGrupo.entries.drop(1).forEach { n -> ChipRedondo(n.etiqueta, nivel == n) { nivel = if (nivel == n) null else n } }
            }
            error?.let { e -> return@Column ErrorClubes(e, vm::recargar) }
            val (_, mios) = datos ?: return@Column EsqueletoClubes()
            val lista = filtrarClubes(todos, tipo, q, if (esGrupo) nivel else null)
            val comunidades = todos.filter { it.tipo == TipoClub.comunidad }.associateBy { it.id }
            val gruposPorComunidad = todos.filter { it.comunidadId != null }.groupingBy { it.comunidadId!! }.eachCount()
            val propios = lista.filter { it.id in mios }
            val otros = lista.filter { it.id !in mios }
            val filtrando = q.isNotBlank() || (esGrupo && nivel != null)
            val tarjeta: @Composable (Club, Boolean) -> Unit = { c, mio ->
                TarjetaClub(
                    c, comunidades[c.comunidadId]?.nombre, grupos = gruposPorComunidad[c.id], mio = mio,
                    solicitado = c.id in solicitados, onUnirme = { vm.unirse(c, onAviso) },
                ) { onClub(c.id) }
            }
            if (propios.isNotEmpty()) {
                TituloSeccion(if (esGrupo) "Mis grupos" else "Mis comunidades")
                propios.forEachIndexed { i, c -> Box(Modifier.entradaLista(i)) { tarjeta(c, true) } }
            }
            when {
                lista.isEmpty() && filtrando -> VacioClubes(
                    Icons.Filled.SearchOff, "Sin resultados",
                    if (esGrupo) "No encontramos grupos con esa búsqueda o nivel." else "No encontramos comunidades con esa búsqueda.",
                    "Limpiar filtros", principal = false,
                ) { q = ""; nivel = null }
                todos.none { it.tipo == tipo } -> VacioClubes(
                    Icons.Filled.Groups,
                    if (esGrupo) "Aún no hay grupos" else "Aún no hay comunidades",
                    if (esGrupo) "Crea el primero: elige punto de encuentro, días, hora y nivel para que otros corredores se sumen."
                    else "Crea la primera para reunir a los grupos de tu ciudad en un solo lugar.",
                    if (esGrupo) "Crear grupo" else "Crear comunidad",
                ) { creando = tipo }
                otros.isNotEmpty() -> {
                    TituloSeccion(if (esGrupo) "Descubrir" else "Comunidades de Loja")
                    otros.forEachIndexed { i, c -> Box(Modifier.entradaLista(i)) { tarjeta(c, false) } }
                }
                else -> Text(
                    if (esGrupo) "Ya eres parte de todos los grupos. ¿Creas uno nuevo?" else "Ya eres parte de todas las comunidades.",
                    style = GType.bodySm, color = GColors.TextSecondary,
                )
            }
            if (todos.any { it.tipo == tipo }) Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Morado.copy(alpha = 0.15f))
                    .border(1.dp, GColors.C2Violeta.copy(alpha = 0.4f), RoundedCornerShape(20.dp)).padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f)) {
                    Text(if (esGrupo) "¿Tu grupo no está?" else "¿Tu comunidad no está?", style = GType.labelLg, color = GColors.TextPrimary)
                    Text(
                        if (esGrupo) "Regístralo: punto de encuentro, días y nivel" else "Regístrala para reunir a los grupos de tu ciudad",
                        style = GType.bodySm, color = GColors.C2Muted,
                    )
                }
                Text(
                    if (esGrupo) "Registrar grupo" else "Registrar comunidad", style = GType.labelLg, color = Color.Black,
                    modifier = Modifier.padding(start = 8.dp).clip(CircleShape).background(Color.White).clickable { creando = tipo }.padding(horizontal = 14.dp, vertical = 9.dp),
                )
            }
        }
    }
}

/** Pestaña del segmentado Grupos / Comunidades (blanca la activa). */
@Composable
private fun Segmento(texto: String, activo: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit) = Box(
    modifier.clip(CircleShape).background(if (activo) Color.White else Color.Transparent).clickable(onClick = onClick)
        .semantics { selected = activo }.padding(vertical = 10.dp),
    contentAlignment = Alignment.Center,
) { Text(texto, style = GType.labelLg, color = if (activo) Color.Black else GColors.C2Muted, maxLines = 1) }

/** Chip redondo de filtro (igual que la web). */
@Composable
private fun ChipRedondo(texto: String, activo: Boolean, onClick: () -> Unit) = Text(
    texto, style = GType.labelLg, color = if (activo) GColors.TextPrimary else GColors.C2Muted, maxLines = 1,
    modifier = Modifier.clip(CircleShape).background(if (activo) GColors.C2Morado.copy(alpha = 0.25f) else GColors.C2Card)
        .border(1.dp, if (activo) GColors.C2Violeta else GColors.TextPrimary.copy(alpha = 0.1f), CircleShape)
        .clickable(onClick = onClick).semantics { selected = activo }.padding(horizontal = 14.dp, vertical = 8.dp),
)

@Composable
private fun Modifier.horizontalScrollCompat() = this.then(Modifier.horizontalScroll(rememberScrollState()))

/** Estado vacío ilustrado con una acción principal (crear) o secundaria (limpiar filtros). */
@Composable
private fun VacioClubes(icono: ImageVector, titulo: String, texto: String, accion: String, principal: Boolean = true, onAccion: () -> Unit) =
    com.gacelas.ui.components.EstadoVacioC2(
        icono, titulo, texto, Modifier.padding(top = 16.dp),
        accion = accion.takeIf { principal }, onAccion = onAccion.takeIf { principal },
        secundaria = accion.takeIf { !principal }, onSecundaria = onAccion.takeIf { !principal },
        tag = "vacio-clubes",
    )

/** Error de carga con reintento. */
@Composable
private fun ErrorClubes(mensaje: String, onReintentar: () -> Unit) = Tarjeta(Modifier.testTag("error-clubes")) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Icon(Icons.Filled.CloudOff, null, tint = GColors.Danger, modifier = Modifier.size(32.dp))
        Text(mensaje, style = GType.bodyMd, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
    }
    BotonPrimario("Reintentar", onReintentar, Modifier.padding(top = 4.dp).testTag("reintentar-clubes"), icono = Icons.Filled.Refresh)
}

/** Esqueleto de carga con la forma de las tarjetas. */
@Composable
private fun EsqueletoClubes() {
    // Esqueleto C2 compartido (core/ui Esqueletos.kt), igual que rutas, feed y eventos.
    Box(Modifier.testTag("cargando-clubes")) { EsqueletoTarjetas(4, etiqueta = "Cargando grupos y comunidades") }
}

@Composable
private fun DatoTarjeta(icono: ImageVector, texto: String) = Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
    Icon(icono, null, tint = GColors.C2Violeta, modifier = Modifier.size(16.dp))
    Text(texto, style = GType.bodySm, color = GColors.TextSecondary, maxLines = 1, overflow = TextOverflow.Ellipsis)
}

/**
 * Tarjeta C2 de grupo o comunidad: nombre, nivel, miembros, horario, ritmo y punto de encuentro
 * (solo los datos que tiene el club). [onUnirme] muestra el botón Unirme en los que no soy miembro.
 */
@Composable
internal fun TarjetaClub(
    c: Club,
    comunidad: String? = null,
    grupos: Int? = null,
    mio: Boolean = false,
    solicitado: Boolean = false,
    onUnirme: (() -> Unit)? = null,
    onClick: () -> Unit,
) {
    val esGrupo = c.tipo == TipoClub.grupo
    val accion: (@Composable () -> Unit)? = if (!mio && onUnirme != null) {
        {
            when {
                solicitado -> Text("Solicitud enviada", style = GType.bodySm, color = GColors.C2Muted)
                estaLleno(c) -> Text("Grupo lleno", style = GType.bodySm, color = GColors.C2Muted)
                else -> Text(
                    if (c.conAprobacion) "Solicitar" else "Unirme", style = GType.labelLg,
                    color = if (c.conAprobacion) GColors.TextPrimary else Color.White,
                    modifier = Modifier.clip(CircleShape)
                        .then(
                            if (c.conAprobacion) Modifier.border(1.dp, GColors.TextPrimary.copy(alpha = 0.25f), CircleShape)
                            else Modifier.background(androidx.compose.ui.graphics.Brush.horizontalGradient(listOf(GColors.C2Morado, Color(0xFFD946EF)))),
                        )
                        .clickable(onClick = onUnirme).padding(horizontal = 18.dp, vertical = 9.dp).testTag("unirme-club"),
                )
            }
        }
    } else null
    val forma = RoundedCornerShape(22.dp)
    if (!esGrupo) {
        // Comunidad: fila compacta con foto, grupos y ciudad.
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card)
                .border(1.dp, GColors.TextPrimary.copy(alpha = 0.08f), RoundedCornerShape(20.dp)).clickable(onClick = onClick).padding(12.dp).testTag("tarjeta-club"),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (c.portada != null) com.gacelas.ui.components.PortadaC2(c.portada, c.nombre, Modifier.size(64.dp), alto = 64.dp, forma = RoundedCornerShape(16.dp), velo = false)
            else LogoClub(c, 64)
            Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                Text(c.nombre, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text("${grupos ?: 0} ${if (grupos == 1) "grupo" else "grupos"} · ${c.ciudad.ifBlank { "Loja" }}", style = GType.bodySm, color = GColors.C2Muted, maxLines = 1)
            }
            if (mio) EtiquetaC2("Miembro", color = GColors.C2Menta)
            else accion?.invoke() ?: Text(
                "Ver", style = GType.labelLg, color = GColors.TextPrimary,
                modifier = Modifier.clip(CircleShape).border(1.dp, GColors.TextPrimary.copy(alpha = 0.25f), CircleShape).padding(horizontal = 18.dp, vertical = 9.dp),
            )
        }
        return
    }
    Column(
        Modifier.fillMaxWidth().clip(forma).background(GColors.C2Card).border(1.dp, GColors.TextPrimary.copy(alpha = 0.08f), forma)
            .clickable(onClick = onClick).testTag("tarjeta-club"),
    ) {
        Box {
            com.gacelas.ui.components.PortadaC2(c.portada, c.nombre, alto = 128.dp, forma = RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp))
            val (fondo, texto) = when (c.nivel) {
                NivelGrupo.principiante -> GColors.C2Menta to Color.Black
                NivelGrupo.intermedio -> GColors.Alerta to Color.Black
                NivelGrupo.avanzado -> GColors.C2Violeta to Color.Black
                else -> Color.White to Color.Black
            }
            Text(
                c.nivel.etiqueta.uppercase(), style = GType.labelMd, color = texto,
                modifier = Modifier.align(Alignment.TopEnd).padding(12.dp).clip(CircleShape).background(fondo).padding(horizontal = 10.dp, vertical = 4.dp),
            )
        }
        Column(Modifier.padding(start = 16.dp, end = 16.dp).offset(y = (-24).dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.Bottom) {
                Box(Modifier.clip(RoundedCornerShape(14.dp)).border(4.dp, GColors.C2Card, RoundedCornerShape(14.dp))) { LogoClub(c, 48) }
                Column(Modifier.weight(1f).padding(start = 12.dp)) {
                    Text(c.nombre, style = GType.titleMd, color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    comunidad?.let { Text(it, style = GType.bodySm, color = GColors.C2Muted, maxLines = 1) }
                }
                if (mio) EtiquetaC2("Miembro", color = GColors.C2Menta)
                else if (c.conAprobacion) Icon(Icons.Filled.Lock, "Privado", tint = GColors.C2Muted)
            }
            if (c.frase.isNotBlank()) Text("“" + c.frase + "”", style = GType.bodySm, color = GColors.C2Violeta, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.testTag("frase-club"))
            Text(
                listOfNotNull(
                    textoHorario(c.dias, c.hora).ifBlank { "Sin horario" },
                    c.lugarEncuentro.ifBlank { c.ciudad }.ifBlank { null },
                    textoRitmo(c.ritmoSegKm),
                    if (c.conAprobacion) "privado" else null,
                ).joinToString(" · "),
                style = GType.bodySm, color = GColors.C2Muted, maxLines = 1, overflow = TextOverflow.Ellipsis,
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                val miembros = if (c.cupo != null) "${c.miembros} de ${c.cupo} miembros" else "${c.miembros} ${if (c.miembros == 1) "miembro" else "miembros"}"
                Text(miembros, style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.weight(1f))
                accion?.invoke()
            }
        }
    }
}

/** Registro y edicion de comunidades y grupos (mismos campos que la web). */
@Composable
fun FormularioClubContenido(
    titulo: String,
    inicial: BorradorClub,
    comunidades: List<Club>,
    permitirTipo: Boolean,
    selectorPunto: SelectorPunto?,
    onCancelar: () -> Unit,
    onGuardar: (BorradorClub) -> Unit,
    textoGuardar: String = "Registrar",
) {
    var b by remember { mutableStateOf(inicial) }
    Column(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo)) {
        EncabezadoAtras(titulo, onCancelar)
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).navigationBarsPadding().imePadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            if (permitirTipo) Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Chip("Grupo de running", b.tipo == TipoClub.grupo, Modifier.weight(1f)) { b = b.copy(tipo = TipoClub.grupo) }
                Chip("Comunidad", b.tipo == TipoClub.comunidad, Modifier.weight(1f)) { b = b.copy(tipo = TipoClub.comunidad) }
            }
            CampoTexto("Nombre", b.nombre, { b = b.copy(nombre = it.take(60)) }, if (b.tipo == TipoClub.grupo) "Gacelas del Jipiro" else "Runners Loja")
            CampoTexto("Descripción", b.descripcion, { b = b.copy(descripcion = it.take(500)) }, "¿Quiénes son y cómo entrenan?", lineas = 3)
            CampoTexto("Ciudad o zona", b.ciudad, { b = b.copy(ciudad = it.take(80)) }, "Loja")
            CampoTexto("Contacto (opcional)", b.contacto, { b = b.copy(contacto = it.take(200)) }, "@usuario, WhatsApp o web")
            CampoTexto("Frase (opcional)", b.frase, { b = b.copy(frase = it.take(120)) }, "Corremos juntos cada amanecer")
            CampoTexto("Enlace (opcional)", b.enlace, { b = b.copy(enlace = it.take(300)) }, "https://instagram.com/tuclub")
            if (b.tipo == TipoClub.grupo) {
                if (comunidades.isNotEmpty()) {
                    Text("Comunidad (opcional)", style = GType.labelMd, color = GColors.TextSecondary)
                    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Chip("Ninguna", b.comunidadId == null) { b = b.copy(comunidadId = null) }
                        comunidades.forEach { c -> Chip(c.nombre, b.comunidadId == c.id) { b = b.copy(comunidadId = c.id) } }
                    }
                }
                CampoTexto("Punto de encuentro", b.lugarEncuentro, { b = b.copy(lugarEncuentro = it.take(120)) }, "Parque Jipiro, entrada principal")
                if (selectorPunto != null) Box(Modifier.fillMaxWidth().height(200.dp).clip(RoundedCornerShape(16.dp)).background(GColors.SurfaceContainer)) {
                    selectorPunto(b.lat, b.lng) { la, lo -> b = b.copy(lat = la, lng = lo) }
                }
                Text(if (b.lat != null) "Punto marcado en el mapa" else "Toca el mapa para marcar el punto", style = GType.bodySm, color = GColors.TextSecondary)
                Text("Días", style = GType.labelMd, color = GColors.TextSecondary)
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    DIAS_CORTOS.forEachIndexed { i, d ->
                        val dia = i + 1
                        Chip(d, dia in b.dias, Modifier.weight(1f), compacto = true) { b = b.copy(dias = if (dia in b.dias) b.dias - dia else b.dias + dia) }
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(Modifier.weight(1f)) { CampoTexto("Hora", b.hora, { b = b.copy(hora = it.take(5)) }, "06:00") }
                    Box(Modifier.weight(1f)) { CampoTexto("Ritmo (min/km)", b.ritmo, { b = b.copy(ritmo = it.take(5)) }, "6:30") }
                }
                Text("Nivel", style = GType.labelMd, color = GColors.TextSecondary)
                Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    NivelGrupo.entries.forEach { n -> Chip(n.etiqueta, b.nivel == n) { b = b.copy(nivel = n) } }
                }
                CampoTexto("Cupo (opcional)", b.cupo, { b = b.copy(cupo = it.filter(Char::isDigit).take(4)) }, "Sin límite", tipo = KeyboardType.Number)
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Privado, con solicitud", color = GColors.TextPrimary)
                    Text("Apruebas a cada persona antes de que entre", style = GType.bodySm, color = GColors.TextSecondary)
                }
                Interruptor(b.conAprobacion) { b = b.copy(conAprobacion = it) }
            }
            Text(
                "Puedes registrar hasta ${LIMITE_CREACION[TipoClub.comunidad]} comunidades y ${LIMITE_CREACION[TipoClub.grupo]} grupos, y $LIMITE_DIARIO por día. Quedas como fundador y administrador.",
                style = GType.bodySm, color = GColors.TextSecondary,
            )
            BotonPrimario(textoGuardar, { onGuardar(b) }, Modifier.testTag("guardar-club"), icono = null)
        }
    }
}
