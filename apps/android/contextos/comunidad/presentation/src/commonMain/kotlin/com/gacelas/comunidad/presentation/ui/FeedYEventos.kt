package com.gacelas.comunidad.presentation.ui

import androidx.compose.ui.text.withStyle
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.ui.input.pointer.pointerInput
import com.gacelas.ui.movimiento.entradaLista
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.filled.Flag
import androidx.compose.ui.platform.testTag
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.DirectionsRun
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.imePadding
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.modelo.FiltroFeed
import com.gacelas.comunidad.domain.modelo.PestanaEventos
import com.gacelas.comunidad.domain.modelo.Publicacion
import com.gacelas.comunidad.domain.modelo.nivelCorredor
import androidx.compose.material.icons.automirrored.filled.Send
import com.gacelas.comunidad.domain.reglas.yaPaso
import com.gacelas.comunidad.presentation.DetalleEventoViewModel
import com.gacelas.comunidad.presentation.EventosViewModel
import com.gacelas.comunidad.presentation.FeedViewModel
import com.gacelas.correr.TrazadoRuta
import com.gacelas.shared.nuevoUuid
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearMs
import com.gacelas.tracking.formatearRitmo
import com.gacelas.ui.components.AvatarCirculo
import com.gacelas.ui.components.BotonPrimario
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.Metrica
import com.gacelas.ui.components.Pantalla
import com.gacelas.ui.components.Pastilla
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

// Pantallas de comunidad compartidas por Android e iOS (antes en apps/android/app/.../comunidad).

@Composable
fun FeedContenido(
    vm: FeedViewModel,
    onEventos: () -> Unit,
    onEnVivo: () -> Unit,
    onCompartir: (String) -> Unit,
    onAviso: (String) -> Unit,
    onClubes: (() -> Unit)? = null,
    /** Foto remota (depende de la plataforma). */
    imagen: @Composable (url: String, modifier: Modifier) -> Unit = { _, mod -> Box(mod.background(GColors.SurfaceHigh)) },
    /** Abre el selector de fotos para una carrera propia; null si la plataforma no lo soporta. */
    onAgregarFotos: ((id: String) -> Unit)? = null,
    /** Reporta una publicacion ajena; null si no hay servidor. */
    onReportar: ((id: String) -> Unit)? = null,
    eventoClub: Evento? = null,
    inscritoClub: Boolean = false,
    onAsistir: () -> Unit = {},
    onEventoClub: () -> Unit = {},
    /** Quien corre ahora (historias, "salieron hoy" y el mapa en vivo de la semana). */
    enVivo: List<com.gacelas.comunidad.domain.modelo.SesionEnVivo> = emptyList(),
    /** Rutas oficiales y de la comunidad para reconocer la ruta de cada carrera. */
    rutas: List<com.gacelas.comunidad.domain.reglas.RutaReferencia> = emptyList(),
    /** Primera foto de una ruta (id); null si no tiene. */
    fotoRuta: suspend (String) -> String? = { null },
    /** Clubes y los ids de los tuyos (pestana Clubes). */
    clubes: List<com.gacelas.comunidad.domain.modelo.Club> = emptyList(),
    misClubes: Set<String> = emptySet(),
    /** Proximos encuentros con tu inscripcion (pestana Clubes). */
    eventos: List<Evento> = emptyList(),
    inscritos: Set<String> = emptySet(),
    onAsistirEvento: (Evento) -> Unit = {},
    onEvento: (String) -> Unit = {},
    onClub: (String) -> Unit = {},
    onNotificaciones: (() -> Unit)? = null,
) {
    val ajustes by vm.ajustes.collectAsState()
    val m = ajustes.unidadesMetricas
    val filtro by vm.filtro.collectAsState()
    val siguiendo by vm.siguiendo.collectAsState()
    var menuFiltro by remember { mutableStateOf(false) }
    var comentando by remember { mutableStateOf<Publicacion?>(null) }
    val lista by vm.publicaciones.collectAsState()
    val primeraCarga by vm.primeraCarga.collectAsState()
    val italica = androidx.compose.ui.text.font.FontStyle.Italic
    var enClubes by rememberSaveable { mutableStateOf(false) }
    val todas by vm.todas.collectAsState()
    val semana by vm.semana.collectAsState()
    val ahora = remember(todas) { com.gacelas.shared.ahoraMs() }
    val hoy = remember(todas, enVivo) { com.gacelas.comunidad.domain.reglas.ComunidadSemana.salieronHoy(todas, enVivo.map { it.nombre }, ahora) }
    val paraTi = filtro == FiltroFeed.Todos && !enClubes
    val publicar = { vm.filtro(FiltroFeed.Mias); enClubes = false; onAviso("Tus carreras se publican al guardarlas. Desde el menú de cada una puedes agregar fotos.") }
    // Comunidad C2 (rediseño de diciembre de 2026): cabecera con "salieron hoy", pestanas en pildora,
    // historias, el encuentro de tu club arriba, carreras con mapa por ritmo y la semana en Loja.
    Column(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo).verticalScroll(rememberScrollState()).testTag("feed-c2")) {
        Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 12.dp, top = 12.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text("COMUNIDAD", style = GType.headlineLg.copy(fontStyle = italica), color = GColors.TextPrimary)
                Text(
                    "Loja · " + (if (hoy == 1) "1 corredor salió hoy" else "$hoy corredores salieron hoy"),
                    style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.testTag("salieron-hoy"),
                )
            }
            Box {
                Box(
                    Modifier.size(40.dp).clip(CircleShape).background(GColors.C2Card).clickable { menuFiltro = true }.testTag("boton-buscar-feed"),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Filled.Search, "Buscar y filtrar", tint = GColors.TextPrimary, modifier = Modifier.size(20.dp)) }
                DropdownMenu(expanded = menuFiltro, onDismissRequest = { menuFiltro = false }) {
                    FiltroFeed.entries.forEach { f ->
                        DropdownMenuItem(text = { Text(f.etiqueta) }, onClick = { vm.filtro(f); enClubes = false; menuFiltro = false })
                    }
                    DropdownMenuItem(text = { Text("Corredores en vivo") }, onClick = { menuFiltro = false; onEnVivo() })
                    DropdownMenuItem(text = { Text("Eventos") }, onClick = { menuFiltro = false; onEventos() })
                    DropdownMenuItem(text = { Text("Actualizar") }, onClick = { menuFiltro = false; vm.refrescar() })
                }
            }
            if (onNotificaciones != null) {
                Spacer(Modifier.width(8.dp))
                Box(
                    Modifier.size(40.dp).clip(CircleShape).background(GColors.C2Card).clickable(onClick = onNotificaciones).testTag("boton-notificaciones-feed"),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Filled.Notifications, "Notificaciones", tint = GColors.TextPrimary, modifier = Modifier.size(20.dp)) }
            }
        }
        Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 6.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            @Composable
            fun Pildora(texto: String, activo: Boolean, onClick: () -> Unit) {
                Text(
                    texto, style = GType.labelLg.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold),
                    color = if (activo) GColors.SobreColor else GColors.TextPrimary,
                    modifier = Modifier.clip(CircleShape).background(if (activo) GColors.C2Violeta else GColors.C2Card)
                        .then(if (activo) Modifier else Modifier.border(1.dp, GColors.C2Linea, CircleShape))
                        .clickable(onClick = onClick).semantics { selected = activo }
                        .padding(horizontal = 16.dp, vertical = 8.dp).testTag("pestana-" + texto.lowercase().replace(" ", "-")),
                )
            }
            Pildora("Para ti", paraTi) { enClubes = false; vm.filtro(FiltroFeed.Todos) }
            Pildora("Siguiendo", filtro == FiltroFeed.Siguiendo && !enClubes) { enClubes = false; vm.filtro(FiltroFeed.Siguiendo) }
            Pildora("Clubes", enClubes) { enClubes = true }
        }
        if (enClubes) {
            PestanaClubes(
                clubes, misClubes, eventos.filter { !it.yaPaso() }, inscritos, onAsistirEvento, onEvento, onClub,
                onDescubrir = onClubes, onEventos = onEventos,
            )
        } else {
            HistoriasComunidad(enVivo, remember(todas) { todas.filter { !it.propia }.map { it.autor } }, publicar, onEnVivo)
            if (paraTi && eventoClub != null) TarjetaEncuentro(eventoClub, inscritoClub, onAsistir, onEventoClub, Modifier.padding(horizontal = 16.dp).padding(bottom = 12.dp))
            Box(Modifier.fillMaxWidth().height(1.dp).background(GColors.C2Linea))
            if (filtro == FiltroFeed.Comunidad || filtro == FiltroFeed.Mias) {
                Row(Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) { Pastilla(filtro.etiqueta, true, { vm.filtro(FiltroFeed.Todos) }) }
            }
            if (primeraCarga) Box(Modifier.padding(16.dp)) { com.gacelas.ui.components.EsqueletoTarjetas(3, etiqueta = "Cargando publicaciones", conImagen = true) }
            else if (lista.isEmpty()) {
                val sugeridos by vm.sugeridos.collectAsState()
                when (filtro) {
                    FiltroFeed.Siguiendo -> {
                        com.gacelas.ui.components.EstadoVacioC2(
                            Icons.Filled.PersonAdd, "Aún no sigues a nadie",
                            "Sigue a otros corredores de Loja para ver aquí sus carreras, rutas y fotos.",
                            accion = "Descubrir corredores".takeIf { sugeridos.isEmpty() }, onAccion = { vm.filtro(FiltroFeed.Todos) },
                            iconoAccion = Icons.Filled.Search, tag = "vacio-siguiendo",
                        )
                        if (sugeridos.isNotEmpty()) Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("Corredores para seguir", style = GType.titleMd, color = GColors.TextPrimary)
                            sugeridos.forEach { (id, nombre) ->
                                val sigo = id in siguiendo
                                Row(
                                    Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(GColors.C2Card).padding(12.dp).testTag("sugerido-$id"),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    AvatarLetra(nombre, 40.dp)
                                    Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                                        Text(nombre, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 1)
                                        Text(handle(nombre), style = GType.bodySm, color = GColors.C2Muted, maxLines = 1)
                                    }
                                    com.gacelas.ui.components.BotonChipC2(if (sigo) "Siguiendo" else "Seguir", { vm.alternarSeguir(id) }, activo = sigo)
                                }
                            }
                        }
                    }
                    FiltroFeed.Mias -> com.gacelas.ui.components.EstadoVacioC2(
                        Icons.AutoMirrored.Filled.DirectionsRun, "Aún no tienes carreras públicas",
                        "Cuando guardes una carrera aparecerá aquí con su ruta, sus datos y tus fotos.", tag = "vacio-mias",
                    )
                    else -> com.gacelas.ui.components.EstadoVacioC2(
                        Icons.Filled.Image, "Haz la primera publicación",
                        "Todavía nadie ha compartido nada. Sal a correr y comparte tu ruta con la comunidad.",
                        accion = "Publicar", onAccion = publicar, tag = "vacio-feed",
                    )
                }
            }
            // La semana en Loja: tabla completa, tu puesto y corredores que aun no sigues.
            val posicion = remember(semana) { com.gacelas.comunidad.domain.reglas.ComunidadSemana.posicion(semana) }
            val zona = remember(todas, siguiendo) {
                val desde = com.gacelas.actividad.domain.reglas.Estadisticas.inicioSemana(ahora)
                todas.filter { !it.propia && it.autorId != null && it.autorId !in siguiendo }.groupBy { it.autorId!! }
                    .map { (id, l) -> CorredorZona(id, l.first().autor, l.filter { it.inicioMs >= desde }.sumOf { it.distanciaKm }) }
                    .sortedByDescending { it.km }.take(8)
            }
            val rutaDe = remember(lista, rutas) { lista.associate { it.id to com.gacelas.comunidad.domain.reglas.ComunidadSemana.rutaDeCarrera(it.puntos, it.distanciaKm, rutas) } }
            val bloqueSemana: @Composable () -> Unit = {
                BloqueSemana(enVivo, semana, posicion, zona, siguiendo, { c ->
                    vm.alternarSeguir(c.id)
                    if (c.id !in siguiendo) com.gacelas.ui.components.AvisosC2.mostrar("Ahora sigues a ${c.nombre}", error = false)
                }, onEnVivo)
                Box(Modifier.fillMaxWidth().height(1.dp).background(GColors.C2Linea))
            }
            val kms = remember(lista) { lista.groupBy { if (it.propia) "yo" else it.autorId ?: it.autor }.mapValues { (_, l) -> l.sumOf { it.distanciaKm } } }
            (if (primeraCarga) emptyList() else lista).forEachIndexed { indice, p ->
                if (indice == 2 && paraTi) bloqueSemana()
                val gusta = if (p.remota) p.meGusta else p.id in ajustes.likes
                val likes = if (p.remota) p.likesBase else p.likesBase + if (gusta) 1 else 0
                val locales = if (p.remota) emptyList() else ajustes.comentarios[p.id].orEmpty()
                var menu by remember { mutableStateOf(false) }
                val texto = "${p.titulo}: ${Unidades.texto(p.distanciaKm, m)} ${Unidades.etiquetaDistancia(m)} en ${formatearMs(p.segundos)} con Runcity"
                val hilo = p.ultimoComentario != null
                // Publicacion estilo Instagram: cabecera con avatar, media a todo el ancho (doble toque = me gusta),
                // acciones debajo, me gusta en negrita y el pie con el autor y el titulo.
                var corazon by remember { mutableStateOf(0) }
                Column(Modifier.entradaLista(indice).fillMaxWidth().padding(bottom = 14.dp).testTag("post-c2")) {
                    Row(Modifier.fillMaxWidth().padding(start = 14.dp, end = 10.dp, top = 12.dp, bottom = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(40.dp).clip(CircleShape).background(androidx.compose.ui.graphics.Brush.linearGradient(listOf(androidx.compose.ui.graphics.Color(0xFFA855F7), androidx.compose.ui.graphics.Color(0xFFEC4899)))).padding(2.dp), contentAlignment = Alignment.Center) {
                            Box(Modifier.clip(CircleShape).background(GColors.C2Bg).padding(2.dp)) { AvatarLetra(p.autor, 32.dp) }
                        }
                        Spacer(Modifier.width(10.dp))
                        Column(Modifier.weight(1f)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(p.autor, style = GType.labelLg.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, modifier = Modifier.weight(1f, fill = false))
                                Spacer(Modifier.width(6.dp))
                                InsigniaNivel(nivelCorredor(p.autorKm ?: kms[if (p.propia) "yo" else p.autorId ?: p.autor] ?: 0.0))
                            }
                            Text((p.usuario?.let { "@" + it } ?: handle(p.autor)) + " · " + p.cuando, style = GType.bodySm, color = GColors.C2Muted, maxLines = 1)
                        }
                            Box {
                                Icon(Icons.Filled.MoreHoriz, "Más opciones", tint = GColors.C2Muted, modifier = Modifier.size(18.dp).clickable { menu = true })
                                DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                                    p.autorId?.let { autor ->
                                        val sigo = autor in siguiendo
                                        DropdownMenuItem(text = { Text(if (sigo) "Dejar de seguir" else "Seguir a ${p.autor}") }, onClick = {
                                            menu = false
                                            vm.alternarSeguir(autor)
                                            if (!sigo) com.gacelas.ui.components.AvisosC2.mostrar("Ahora sigues a ${p.autor}", error = false)
                                        })
                                    }
                                    DropdownMenuItem(text = { Text("Compartir") }, onClick = { menu = false; onCompartir(texto) })
                                    if (p.propia && p.remota && onAgregarFotos != null) {
                                        DropdownMenuItem(text = { Text("Agregar fotos") }, onClick = { menu = false; onAgregarFotos(p.id) })
                                    }
                                    DropdownMenuItem(text = { Text("Ocultar publicación") }, onClick = {
                                        menu = false
                                        vm.ocultar(p.id)
                                        onAviso("Publicación oculta")
                                    })
                                    if (!p.propia && onReportar != null) {
                                        DropdownMenuItem(text = { Text("Reportar publicación", color = GColors.C2Peligro) }, onClick = { menu = false; onReportar(p.id) })
                                    }
                                }
                            }
                    }
                    Box(
                        Modifier.fillMaxWidth().pointerInput(p.id, gusta) {
                            detectTapGestures(onDoubleTap = {
                                corazon++
                                if (!gusta) vm.alternarLike(p.id, onAviso)
                            })
                        }.testTag("media-doble-toque"),
                    ) {
                        if (p.imagenes.isEmpty() && p.distanciaKm > 0) MediaCarrera(p, m, rutaDe[p.id], fotoRuta)
                        else if (p.distanciaKm > 0 || p.imagenes.isNotEmpty()) MediaPost(p, imagen)
                        else Box(Modifier.fillMaxWidth().aspectRatio(1.25f).background(androidx.compose.ui.graphics.Brush.linearGradient(listOf(androidx.compose.ui.graphics.Color(0xFF2A0F45), androidx.compose.ui.graphics.Color(0xFF7B1FA2)))).padding(24.dp), contentAlignment = Alignment.Center) {
                            Text(p.titulo, style = GType.headlineSm.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Black), color = GColors.TextPrimary, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
                        }
                        CorazonDobleToque(corazon, Modifier.align(Alignment.Center))
                    }
                    Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 2.dp), verticalAlignment = Alignment.CenterVertically) {
                        @Composable
                        fun Accion(icono: androidx.compose.ui.graphics.vector.ImageVector, desc: String, color: androidx.compose.ui.graphics.Color, tag: String, cuenta: Int = 0, onClick: () -> Unit) {
                            Row(Modifier.height(44.dp).clip(CircleShape).clickable(onClick = onClick).padding(horizontal = 9.dp).testTag(tag), verticalAlignment = Alignment.CenterVertically) {
                                Icon(icono, desc, tint = color, modifier = Modifier.size(26.dp))
                                if (cuenta > 0) Text(cuenta.toString(), style = GType.labelLg.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold), color = GColors.TextPrimary, modifier = Modifier.padding(start = 5.dp).clearAndSetSemantics {})
                            }
                        }
                        Accion(if (gusta) Icons.Filled.Favorite else Icons.Outlined.FavoriteBorder, if (gusta) "Quitar me gusta" else "Me gusta", if (gusta) androidx.compose.ui.graphics.Color(0xFFEC4899) else GColors.TextPrimary, "accion-like", likes) { vm.alternarLike(p.id, onAviso) }
                        Accion(Icons.AutoMirrored.Outlined.Chat, "Comentar", GColors.TextPrimary, "accion-comentar", p.comentariosBase + locales.size) { comentando = p }
                        Accion(Icons.Filled.Repeat, if (p.compartida) "Dejar de compartir" else "Compartir en mi perfil", if (p.compartida) GColors.C2Menta else GColors.TextPrimary, "accion-repost") { vm.alternarCompartida(p.id, onAviso) }
                        Spacer(Modifier.weight(1f))
                        Accion(Icons.Filled.IosShare, "Compartir", GColors.TextPrimary, "accion-compartir") { onCompartir(texto) }
                    }
                    Column(Modifier.padding(horizontal = 14.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                        if (likes > 0) Text(if (likes == 1) "1 me gusta" else likes.toString() + " me gusta", style = GType.labelLg.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.testTag("post-likes"))
                        Text(
                            androidx.compose.ui.text.buildAnnotatedString {
                                withStyle(androidx.compose.ui.text.SpanStyle(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)) { append(p.usuario ?: handle(p.autor).removePrefix("@")) }
                                append("  " + p.titulo)
                            },
                            style = GType.bodyMd, color = GColors.TextPrimary,
                        )
                        if (p.distanciaKm > 0 && p.imagenes.isNotEmpty()) Text(
                            listOf(
                                Unidades.texto(p.distanciaKm, m, 1) + " " + Unidades.etiquetaDistancia(m),
                                formatearRitmo(Unidades.ritmo(p.ritmoSegKm, m)), formatearMs(p.segundos), "+" + p.desnivelM + " m",
                            ).joinToString("  ·  "),
                            style = GType.labelLg, color = GColors.C2Violeta, modifier = Modifier.testTag("metricas-post"),
                        )
                        val totalComentarios = p.comentariosBase + locales.size
                        if (totalComentarios > 1) Text("Ver los " + totalComentarios + " comentarios", style = GType.bodyMd, color = GColors.C2Muted, modifier = Modifier.clickable { comentando = p }.testTag("ver-comentarios"))
                        p.ultimoComentario?.let { (autor, cuerpo) ->
                            Text(
                                androidx.compose.ui.text.buildAnnotatedString {
                                    withStyle(androidx.compose.ui.text.SpanStyle(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)) { append(autor) }
                                    append("  " + cuerpo)
                                },
                                style = GType.bodyMd, color = GColors.TextPrimary, maxLines = 2, modifier = Modifier.clickable { comentando = p },
                            )
                        }
                        locales.takeLast(2).forEach { Text("Tú  " + it, style = GType.bodyMd, color = GColors.TextSecondary) }
                        if (totalComentarios == 0) Text("Añade un comentario...", style = GType.bodyMd, color = GColors.C2Muted, modifier = Modifier.clickable { comentando = p })
                    }
                }
                Box(Modifier.fillMaxWidth().height(1.dp).background(GColors.C2Linea))
            }
            if (paraTi && !primeraCarga && lista.size <= 2) bloqueSemana()
        }
        Spacer(Modifier.height(16.dp))
    }
    comentando?.let { p ->
        val locales = if (p.remota) emptyList() else ajustes.comentarios[p.id].orEmpty()
        HojaComentarios(p, vm, locales, onAviso) { comentando = null }
    }
}

/**
 * Comentarios como en Instagram: hoja desde abajo con la lista (avatar, nombre en negrita junto al
 * texto) y el campo fijo abajo sobre el teclado, en pildora, con "Publicar" que se activa al escribir.
 */
@Composable
private fun HojaComentarios(p: Publicacion, vm: FeedViewModel, locales: List<String>, onAviso: (String) -> Unit, onCerrar: () -> Unit) {
    var texto by remember(p.id) { mutableStateOf("") }
    var recarga by remember(p.id) { mutableStateOf(0) }
    val hilo by produceState(emptyList<com.gacelas.comunidad.domain.modelo.ComentarioFeed>(), p.id, recarga) { value = vm.comentarios(p.id) }
    val todos = hilo.map { it.autor to it.texto } + locales.map { "Tú" to it }
    com.gacelas.ui.components.HojaC2(onCerrar, Modifier.testTag("hoja-comentarios")) {
        Column(Modifier.fillMaxWidth().imePadding().navigationBarsPadding()) {
            Text(
                "Comentarios", style = GType.titleMd, color = GColors.TextPrimary, textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                modifier = Modifier.fillMaxWidth().padding(bottom = 10.dp),
            )
            Box(Modifier.fillMaxWidth().height(1.dp).background(GColors.C2Linea))
            if (todos.isEmpty()) Column(
                Modifier.fillMaxWidth().padding(vertical = 36.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text("Aún no hay comentarios", style = GType.headlineSm, color = GColors.TextPrimary)
                Text("Inicia la conversación.", style = GType.bodyMd, color = GColors.C2Muted)
            } else androidx.compose.foundation.lazy.LazyColumn(
                Modifier.fillMaxWidth().heightIn(max = 460.dp).testTag("lista-comentarios"),
                contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 16.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                items(todos.size) { i ->
                    val (autor, cuerpo) = todos[i]
                    Row(verticalAlignment = Alignment.Top) {
                        AvatarLetra(autor, 32.dp)
                        Spacer(Modifier.width(12.dp))
                        Text(
                            androidx.compose.ui.text.buildAnnotatedString {
                                pushStyle(androidx.compose.ui.text.SpanStyle(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold, color = GColors.TextPrimary))
                                append(autor); pop(); append("  "); append(cuerpo)
                            },
                            style = GType.bodyMd, color = GColors.TextPrimary, modifier = Modifier.weight(1f),
                        )
                    }
                }
            }
            Box(Modifier.fillMaxWidth().height(1.dp).background(GColors.C2Linea))
            Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                AvatarLetra("Tú", 36.dp)
                Spacer(Modifier.width(10.dp))
                Row(
                    Modifier.weight(1f).heightIn(min = 44.dp).clip(RoundedCornerShape(50)).border(1.dp, GColors.C2Linea, RoundedCornerShape(50))
                        .padding(start = 16.dp, end = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(Modifier.weight(1f).padding(vertical = 10.dp)) {
                        if (texto.isEmpty()) Text("Añade un comentario para ${p.autor}...", style = GType.bodyMd, color = GColors.C2Muted, maxLines = 1)
                        androidx.compose.foundation.text.BasicTextField(
                            texto, { texto = it }, maxLines = 4,
                            textStyle = GType.bodyMd.copy(color = GColors.TextPrimary),
                            cursorBrush = androidx.compose.ui.graphics.SolidColor(GColors.C2Violeta),
                            modifier = Modifier.fillMaxWidth().testTag("campo-comentario"),
                        )
                    }
                    TextButton(
                        enabled = texto.isNotBlank(),
                        onClick = { vm.comentar(p.id, texto, onAviso); texto = ""; recarga++ },
                        modifier = Modifier.testTag("publicar-comentario"),
                    ) { Text("Publicar", style = GType.labelLg, color = if (texto.isNotBlank()) GColors.C2Violeta else GColors.C2Muted.copy(alpha = 0.5f)) }
                }
            }
        }
    }
}

/**
 * Lista de eventos. [eventos] e [inscritos] son la lista base (ejemplo + creados); [clubId] abre el
 * dialogo de crear para ese club; [conClubes] muestra el acceso a Clubes (hay servidor).
 */
@Composable
fun EventosContenido(
    vm: EventosViewModel,
    eventos: List<Evento>,
    inscritos: Set<String>,
    conClubes: Boolean,
    clubId: String?,
    onEvento: (String) -> Unit,
    onClubes: () -> Unit,
    onAviso: (String) -> Unit,
    /** Primera lectura de eventos aun en curso: esqueleto en lugar de "No hay eventos". */
    cargando: Boolean = false,
) {
    val pestana by vm.pestana.collectAsState()
    var creando by remember { mutableStateOf(clubId != null) }
    var uniendo by remember { mutableStateOf<Evento?>(null) }
    var calendario by rememberSaveable { mutableStateOf(false) }
    var tipo by rememberSaveable { mutableStateOf<String?>(null) }
    val lista = vm.visibles(eventos, inscritos).filter { tipo == null || it.tipo == tipo }
    Pantalla {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("EVENTOS", style = GType.headlineLg.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Black), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
            if (conClubes) IconButton(onClick = onClubes) { Icon(Icons.Filled.Groups, "Clubes", tint = GColors.TextPrimary) }
            IconButton(onClick = { calendario = !calendario }) { Icon(Icons.Filled.CalendarMonth, if (calendario) "Ver lista" else "Ver calendario", tint = GColors.TextPrimary) }
            IconButton(onClick = { creando = true }, modifier = Modifier.clip(CircleShape).background(GColors.Primary)) {
                Icon(Icons.Filled.Add, "Crear evento", tint = GColors.TextPrimary)
            }
        }
        com.gacelas.ui.components.SelectorSegmentadoC2(
            PestanaEventos.entries.map { it.etiqueta }, PestanaEventos.entries.indexOf(pestana),
            { vm.pestana(PestanaEventos.entries[it]) }, tag = "pestanas-eventos",
        )
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            TIPOS_EVENTO.forEach { (k, v) ->
                val activo = tipo == k
                Text(v, style = GType.labelMd, color = if (activo) GColors.Primary500 else GColors.TextSecondary,
                    modifier = Modifier.clip(RoundedCornerShape(8.dp)).border(1.dp, if (activo) GColors.Primary else GColors.SurfaceHigh, RoundedCornerShape(8.dp))
                        .clickable { tipo = if (activo) null else k }.semantics { selected = activo }.padding(horizontal = 12.dp, vertical = 6.dp).testTag("tipo-$k"))
            }
        }
        if (calendario) CalendarioEventos(eventos, inscritos, onEvento)
        if (cargando && lista.isEmpty()) com.gacelas.ui.components.EsqueletoTarjetas(3, etiqueta = "Cargando eventos")
        else if (lista.isEmpty()) Tarjeta { Text(if (pestana == PestanaEventos.MisEventos) "Aún no te inscribes a ningún evento." else "No hay eventos.", style = GType.bodyMd, color = GColors.TextSecondary) }
        lista.forEachIndexed { i, e ->
            if (i == 1) Text("Más eventos locales", style = GType.titleMd, color = GColors.TextPrimary)
            val inscribir = {
                if (e.id in inscritos) { vm.alternarInscripcion(e.id); onAviso("Inscripción cancelada") }
                else if (e.esPagado) onEvento(e.id) // pagado: el detalle tiene el pago y el comprobante
                else uniendo = e
            }
            Box(Modifier.entradaLista(i)) {
                if (i == 0) EventoPrincipal(e, e.id in inscritos, onClick = { onEvento(e.id) }, onInscribir = inscribir)
                else TarjetaEvento(e, e.id in inscritos, onClick = { onEvento(e.id) }, onInscribir = inscribir)
            }
        }
    }
    uniendo?.let { e ->
        com.gacelas.ui.components.ModalC2(
            icono = Icons.Filled.Event, titulo = "Unirse al evento",
            texto = "${e.titulo} · ${e.fecha} ${e.hora} · ${e.ubicacion}",
            primario = "Inscribirme", onCerrar = { uniendo = null }, secundario = "Ahora no", tag = "modal-unirse",
            onPrimario = { uniendo = null; vm.alternarInscripcion(e.id); onAviso("Te inscribiste a ${e.titulo}") },
        ) {
            com.gacelas.ui.components.ResumenModalC2(listOf("${e.distanciaKm} km" to "Distancia", "${e.participantes}" to "Inscritos", (e.cupo?.toString() ?: "Libre") to "Cupo"))
        }
    }
    if (creando) {
        DialogoCrearEvento(onCerrar = { creando = false }) { base ->
            val nuevo = base.copy(clubId = clubId)
            vm.crear(nuevo)
            creando = false
            onAviso("Evento creado")
        }
    }
}

@Composable
private fun DialogoCrearEvento(onCerrar: () -> Unit, onCrear: (Evento) -> Unit) {
    var titulo by remember { mutableStateOf("") }
    var fecha by remember { mutableStateOf("") }
    var hora by remember { mutableStateOf("06:00") }
    var cupo by remember { mutableStateOf("") }
    var tipo by remember { mutableStateOf("grupal") }
    var lugar by remember { mutableStateOf("") }
    var km by remember { mutableStateOf("5") }
    val inicio = remember(fecha, hora) { inicioEvento(fecha, hora) }
    val valido = titulo.isNotBlank() && inicio != null && lugar.isNotBlank() && km.toIntOrNull() != null
    com.gacelas.ui.components.DialogoC2(
        onDismissRequest = onCerrar,
        title = { Text("Nuevo evento") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                CampoTexto("Título", titulo, { titulo = it }, "Fondo del sábado")
                CampoTexto("Fecha (AAAA-MM-DD)", fecha, { fecha = it.take(10) }, "2026-10-18")
                CampoTexto("Hora (HH:MM)", hora, { hora = it.take(5) })
                CampoTexto("Cupo (opcional)", cupo, { cupo = it.filter(Char::isDigit).take(4) }, "Sin límite", tipo = KeyboardType.Number)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf("grupal" to "Grupal", "carrera" to "Competencia", "entrenamiento" to "Entreno").forEach { (k, v) -> Pastilla(v, k == tipo, { tipo = k }) }
                }
                CampoTexto("Lugar", lugar, { lugar = it }, "Parque Jipiro")
                CampoTexto("Distancia (km)", km, { km = it.filter(Char::isDigit) }, tipo = KeyboardType.Number)
            }
        },
        confirmButton = {
            TextButton(enabled = valido, onClick = {
                val etiqueta = etiquetaFechaEvento(inicio!!)
                onCrear(Evento("u-${nuevoUuid()}", titulo.trim(), "Evento creado por la comunidad Runcity.", etiqueta, hora.trim(), lugar.trim(), 1, km.toInt(),
                    creadoPorUsuario = true, inicioMs = inicio, cupo = cupo.toIntOrNull()?.coerceAtLeast(1), tipo = tipo))
            }) { Text("Crear") }
        },
        dismissButton = { com.gacelas.ui.components.BotonModalC2("Cancelar", onCerrar, secundario = true) },
        containerColor = GColors.BgSecondary,
    )
}

private val TIPOS_EVENTO = listOf("grupal" to "Carrera grupal", "carrera" to "Competencia", "entrenamiento" to "Entrenamiento")
private fun tipoTexto(t: String) = TIPOS_EVENTO.firstOrNull { it.first == t }?.second ?: "Carrera grupal"

@Composable
private fun EventoPrincipal(e: Evento, inscrito: Boolean, onClick: () -> Unit, onInscribir: () -> Unit) {
    val total = e.participantes + if (inscrito && !e.creadoPorUsuario) 1 else 0
    val lleno = e.cupo != null && total >= e.cupo!!
    Tarjeta(padding = 0.dp, onClick = onClick, fondo = GColors.C2Card) {
        com.gacelas.ui.components.PortadaC2(e.portada, e.titulo, alto = 200.dp, forma = RoundedCornerShape(0.dp)) {
            CapasEvento(e)
        }
        Column(Modifier.padding(16.dp).testTag("evento-principal"), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Evento principal", style = GType.labelMd, color = GColors.Primary500, modifier = Modifier.weight(1f))
                Text(if (e.yaPaso()) "Finalizado" else if (lleno) "Lista de espera" else "Inscripción abierta", style = GType.labelMd, color = GColors.Secondary500)
            }
            Text(e.titulo.uppercase(), style = GType.headlineMd.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Black), color = GColors.TextPrimary)
            // Cuenta regresiva real desde la fecha del evento.
            e.inicioMs?.let { ini ->
                val dias = ((ini - com.gacelas.shared.ahoraMs()) / 86_400_000L).toInt()
                if (!e.yaPaso()) com.gacelas.ui.components.ChipParalelogramo(
                    when { dias <= 0 -> "Es hoy"; dias == 1 -> "Falta 1 día"; else -> "Faltan $dias días" },
                    color = GColors.C2Menta, punto = GColors.C2Menta, tag = "cuenta-evento",
                )
            }
            if (e.creadoPorUsuario) Text("Organizas tú", style = GType.labelMd, color = GColors.Primary500)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.CalendarToday, null, tint = GColors.Primary500, modifier = Modifier.size(14.dp))
                Text(" ${e.fecha} • ${e.hora}", style = GType.bodySm, color = GColors.TextSecondary)
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.LocationOn, null, tint = GColors.Primary500, modifier = Modifier.size(14.dp))
                Text(" ${e.ubicacion}", style = GType.bodySm, color = GColors.TextSecondary)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Distancia" to "${e.distanciaKm} km", "Tipo" to tipoTexto(e.tipo), "Cupo" to (e.cupo?.let { "$total/$it" } ?: "Libre")).forEach { (t, v) ->
                    Column(Modifier.weight(1f).clip(RoundedCornerShape(4.dp)).background(GColors.C2S2).padding(8.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(t.uppercase(), style = GType.labelMd.copy(fontSize = androidx.compose.ui.unit.TextUnit(10f, androidx.compose.ui.unit.TextUnitType.Sp)), color = GColors.C2Muted)
                        Text(v, style = GType.labelLg, color = GColors.C2Violeta, maxLines = 1, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
                    }
                }
            }
            e.cupo?.let { cupo -> com.gacelas.ui.components.BarraProgresoC2(total.toFloat() / cupo.coerceAtLeast(1)) }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("$total participantes", style = GType.labelMd, color = GColors.TextSecondary, modifier = Modifier.weight(1f))
                if (!e.yaPaso()) com.gacelas.ui.components.BotonChipC2(if (inscrito) "Inscrito" else "Inscribirse", onInscribir, activo = inscrito)
            }
        }
    }
}

@Composable
private fun TarjetaEvento(e: Evento, inscrito: Boolean, onClick: () -> Unit, onInscribir: () -> Unit) {
    // C2: bloque de fecha, titular Anton en cursiva, datos en una linea y boton inclinado.
    val total = e.participantes + if (inscrito && !e.creadoPorUsuario) 1 else 0
    Tarjeta(onClick = onClick, fondo = GColors.C2Card, padding = 14.dp) {
        com.gacelas.ui.components.PortadaC2(e.portada, e.titulo, alto = 132.dp, forma = RoundedCornerShape(14.dp)) {
            CapasEvento(e)
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            val dm = e.inicioMs?.let { com.gacelas.actividad.domain.reglas.EstadisticasPerfil.diaYMes(it) }
            com.gacelas.ui.components.FechaC2("${dm?.first ?: "--"}", dm?.second ?: "")
            Column(Modifier.weight(1f).padding(start = 12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(e.titulo, style = GType.titleMd.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Black), color = GColors.TextPrimary, maxLines = 2)
                Text("${e.hora} · ${e.ubicacion}", style = GType.bodySm, color = GColors.C2Muted, maxLines = 1)
                Text(
                    "${e.distanciaKm} km · ${tipoTexto(e.tipo)} · " +
                        (e.cupo?.let { "${minOf(total, it)}/$it cupos" } ?: "$total participantes") +
                        if (e.creadoPorUsuario) " · Organizas tú" else "",
                    style = GType.bodySm, color = GColors.C2Muted, maxLines = 1,
                )
            }
            Spacer(Modifier.width(8.dp))
            if (!e.yaPaso()) com.gacelas.ui.components.BotonChipC2(if (inscrito) "Inscrito" else "Inscribirse", onInscribir, activo = inscrito)
            else Text("Finalizado", style = GType.labelMd, color = GColors.C2Muted)
        }
        e.cupo?.let { cupo ->
            Box(Modifier.fillMaxWidth().height(3.dp).background(GColors.C2S2)) {
                Box(Modifier.fillMaxWidth((total.toFloat() / cupo).coerceIn(0f, 1f)).height(3.dp).background(GColors.C2Violeta))
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DetalleEventoContenido(
    vm: DetalleEventoViewModel, onAtras: () -> Unit, onEnVivo: () -> Unit, onCompartir: (String) -> Unit, onAviso: (String) -> Unit,
    onReportar: ((String) -> Unit)? = null,
    /** Bloque de pago de los eventos pagados (precio, instrucciones y comprobante); lo da la app. */
    pago: (@Composable (Evento) -> Unit)? = null,
) {
    val (_, inscritos) = vm.datos.collectAsState().value
    val e by vm.evento.collectAsState()
    val inscrito = e.id in inscritos
    val estado by vm.estado.collectAsState()
    // Mismo total que la tarjeta de la lista (personas ya sumadas + yo) y que la linea de cupos.
    val participantes = e.participantes + if (inscrito && !e.creadoPorUsuario) 1 else 0
    val enEspera = estado?.miEstado == "waitlist"
    Column(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo)) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            Box(Modifier.fillMaxWidth().height(220.dp).background(Brush.verticalGradient(listOf(GColors.Primary700, GColors.BgPrimary)))) {
                com.gacelas.ui.components.PortadaC2(e.portada, e.titulo, alto = 220.dp, forma = RoundedCornerShape(0.dp))
                Row(Modifier.fillMaxWidth().statusBarsPadding().padding(12.dp)) {
                    IconButton(onClick = onAtras, modifier = Modifier.clip(CircleShape).background(GColors.BgPrimary.copy(alpha = 0.6f))) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, "Atrás", tint = GColors.TextPrimary)
                    }
                    Spacer(Modifier.weight(1f))
                    IconButton(onClick = { onCompartir("${e.titulo} - ${e.fecha}, ${e.hora} en ${e.ubicacion}. Corre con Runcity.") }, modifier = Modifier.clip(CircleShape).background(GColors.BgPrimary.copy(alpha = 0.6f))) {
                        Icon(Icons.Filled.Share, "Compartir evento", tint = GColors.TextPrimary)
                    }
                    if (onReportar != null && !e.creadoPorUsuario) {
                        Spacer(Modifier.width(8.dp))
                        IconButton(onClick = { onReportar(e.id) }, modifier = Modifier.clip(CircleShape).background(GColors.BgPrimary.copy(alpha = 0.6f)).testTag("reportar-evento")) {
                            Icon(Icons.Filled.Flag, "Reportar evento", tint = GColors.TextPrimary)
                        }
                    }
                }
                Row(Modifier.align(Alignment.BottomStart).padding(16.dp).clip(CircleShape).background(GColors.Primary).padding(horizontal = 10.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.AutoMirrored.Filled.DirectionsRun, null, tint = GColors.TextPrimary, modifier = Modifier.size(14.dp))
                    Text(" ${e.distanciaKm} km", style = GType.labelMd, color = GColors.TextPrimary)
                }
            }
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Text(e.titulo, style = GType.headlineLg, color = GColors.TextPrimary)
                Tarjeta {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.CalendarToday, null, tint = GColors.Primary500)
                        Column(Modifier.padding(start = 12.dp)) {
                            Text(if (e.fecha.any(Char::isDigit) && !e.fecha.contains("20")) "${e.fecha}, 2026" else e.fecha, style = GType.labelLg, color = GColors.TextPrimary)
                            Text(e.hora, style = GType.bodySm, color = GColors.TextSecondary)
                        }
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.LocationOn, null, tint = GColors.Primary500)
                        Column(Modifier.padding(start = 12.dp)) {
                            Text(e.ubicacion, style = GType.labelLg, color = GColors.TextPrimary)
                            Text("Loja, Ecuador", style = GType.bodySm, color = GColors.TextSecondary)
                        }
                    }
                }
                if (e.esPagado && pago != null) pago(e)
                Text("Descripción", style = GType.titleMd, color = GColors.TextPrimary)
                Text(e.descripcion, style = GType.bodyMd, color = GColors.TextSecondary)
                androidx.compose.material3.TextButton(onClick = onEnVivo) { Icon(Icons.Filled.Sensors, null, tint = GColors.Danger); Text(if (e.yaPaso()) " Repetición del evento" else " Ver evento en vivo", color = GColors.Danger) }
                Text("Participantes ($participantes)", style = GType.titleMd, color = GColors.TextPrimary)
                estado?.let { Text(com.gacelas.comunidad.domain.reglas.textoCupo(it.copy(inscritos = participantes)) + if (enEspera) " · estás en la lista de espera (puesto ${it.miPosicion})" else "", style = GType.bodySm, color = GColors.TextSecondary) }
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    repeat(minOf(participantes, 30)) { AvatarCirculo(36.dp, it) }
                }
                Tarjeta {
                    Text("Detalles de la ruta", style = GType.titleMd, color = GColors.TextPrimary)
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceAround) {
                        Metrica("${e.distanciaKm}", "km", color = GColors.Primary500)
                        Metrica(if (e.distanciaKm > 10) "Media" else "Fácil", "dificultad", color = GColors.Secondary500)
                    }
                }
            }
        }
        Box(Modifier.background(GColors.BgSecondary).navigationBarsPadding().padding(16.dp)) {
            if (e.yaPaso()) {
                BotonPrimario("Evento finalizado", {}, icono = null, enabled = false)
            } else if (e.esPagado && !inscrito) {
                BotonPrimario("Evento pagado · " + e.precioTexto() + " · envía tu comprobante arriba", {}, icono = null, enabled = false)
            } else if (e.esPagado && estado?.miEstado == "pending") {
                BotonPrimario("Inscripción pendiente de pago (toca para cancelar)", { vm.alternarInscripcion(onAviso) }, icono = null, color = GColors.Secondary)
            } else {
                val lleno = estado?.let { it.cupo.let { c -> c != null && it.inscritos >= c } } == true
                BotonPrimario(if (inscrito) (if (enEspera) "En lista de espera (toca para salir)" else "Inscrito (toca para cancelar)") else if (lleno) "Unirme a la lista de espera" else "Inscribirme al evento", {
                    vm.alternarInscripcion(onAviso)
                }, icono = Icons.Filled.CheckCircle, color = if (inscrito) GColors.Secondary else GColors.Primary)
            }
        }
    }
}

/** Insignia de nivel C2: etiqueta corta en violeta, cursiva y con corte diagonal (misma regla que la web). */
@Composable
fun InsigniaNivel(nivel: String) {
    val corto = when {
        nivel.contains("lite") -> "ÉLITE"
        nivel.contains("Avanzada") -> "NV 3"
        nivel.contains("Intermedia") -> "NV 2"
        else -> "NV 1"
    }
    Text(
        corto, style = GType.labelMd.copy(fontStyle = androidx.compose.ui.text.font.FontStyle.Italic, fontWeight = androidx.compose.ui.text.font.FontWeight.Black),
        color = GColors.C2Violeta, maxLines = 1,
        modifier = Modifier.clip(com.gacelas.ui.components.FormaBotonC2).background(GColors.C2Violeta.copy(alpha = 0.18f)).padding(horizontal = 6.dp, vertical = 1.dp).testTag("insignia-nivel"),
    )
}

/** Avatar C2: circulo violeta con la inicial. */
@Composable
internal fun AvatarLetra(nombre: String, tamano: androidx.compose.ui.unit.Dp) {
    Box(Modifier.size(tamano).clip(CircleShape).background(GColors.C2Violeta), contentAlignment = Alignment.Center) {
        Text(nombre.trim().firstOrNull()?.uppercase() ?: "G", style = GType.labelLg.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Black), color = GColors.C2Bg)
    }
}

/** Usuario visible tipo @nombre a partir del nombre del autor. */
internal fun handle(nombre: String): String {
    val base = nombre.lowercase().map { c -> when (c) { 'á' -> 'a'; 'é' -> 'e'; 'í' -> 'i'; 'ó' -> 'o'; 'ú', 'ü' -> 'u'; 'ñ' -> 'n'; else -> c } }
        .filter { it.isLetterOrDigit() }.joinToString("")
    return "@" + base.take(14).ifEmpty { "gacela" }
}

/** Media del post (max 200 dp): ruta a la izquierda y hasta dos fotos apiladas a la derecha, como el frame C2. */
@Composable
private fun MediaPost(p: Publicacion, imagen: @Composable (String, Modifier) -> Unit) {
    val forma = androidx.compose.ui.graphics.RectangleShape
    val conRuta = p.puntos.size >= 2 || p.imagenes.isEmpty()
    val paginas = (if (conRuta) 1 else 0) + p.imagenes.size
    androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxWidth().testTag("media-post")) {
        // Foto grande como Instagram: 4:5 con fotos, 1:1 si solo hay ruta.
        val alto = if (p.imagenes.isEmpty()) maxWidth else maxWidth * 1.25f
        com.gacelas.ui.components.GaleriaC2(paginas, alto = alto, forma = forma, tag = "galeria-post") { i ->
            if (conRuta && i == 0) Box(Modifier.fillMaxSize().background(GColors.C2Card)) {
                if (p.puntos.size >= 2) com.gacelas.ui.components.MapaEsquemaC2(p.puntos.map { it.lat to it.lng }, Modifier.fillMaxSize(), marcadores = listOf(p.puntos.first().let { it.lat to it.lng }), grosor = 3.dp)
                else Icon(Icons.Filled.Route, null, tint = GColors.C2Violeta, modifier = Modifier.align(Alignment.Center).size(48.dp))
                Text("RUTA", style = GType.labelMd.copy(fontStyle = androidx.compose.ui.text.font.FontStyle.Italic, fontWeight = androidx.compose.ui.text.font.FontWeight.Black), color = GColors.TextPrimary, modifier = Modifier.align(Alignment.BottomStart).padding(10.dp))
            } else imagen(p.imagenes[i - if (conRuta) 1 else 0], Modifier.fillMaxSize())
        }
    }
}

/** Corazon que aparece y se desvanece al dar doble toque en la foto. */
@Composable
private fun CorazonDobleToque(disparo: Int, modifier: Modifier = Modifier) {
    val escala = remember { androidx.compose.animation.core.Animatable(0f) }
    val alfa = remember { androidx.compose.animation.core.Animatable(0f) }
    androidx.compose.runtime.LaunchedEffect(disparo) {
        if (disparo == 0) return@LaunchedEffect
        alfa.snapTo(1f)
        escala.snapTo(0.3f)
        escala.animateTo(1f, androidx.compose.animation.core.spring(dampingRatio = 0.45f, stiffness = 380f))
        kotlinx.coroutines.delay(380)
        alfa.animateTo(0f, androidx.compose.animation.core.tween(260))
    }
    if (alfa.value > 0f) Icon(
        Icons.Filled.Favorite, null, tint = androidx.compose.ui.graphics.Color.White,
        modifier = modifier.size(110.dp).graphicsLayer { scaleX = escala.value; scaleY = escala.value; this.alpha = alfa.value; shadowElevation = 12f }.testTag("corazon-doble-toque"),
    )
}


/**
 * Capas sobre la portada del evento (como en el panel admin): tipo, precio o "Gratis" arriba y el
 * titulo con un velo oscuro abajo para que se lea sobre cualquier foto.
 */
@Composable
private fun androidx.compose.foundation.layout.BoxScope.CapasEvento(e: Evento) {
    Row(Modifier.align(Alignment.TopStart).padding(10.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        com.gacelas.ui.components.ChipParalelogramo(tipoTexto(e.tipo), color = androidx.compose.ui.graphics.Color.White, fondo = androidx.compose.ui.graphics.Color(0xCC0B0813))
        com.gacelas.ui.components.ChipParalelogramo(
            e.precioTexto(), color = if (e.esPagado) androidx.compose.ui.graphics.Color(0xFF0B0813) else androidx.compose.ui.graphics.Color.White,
            fondo = if (e.esPagado) androidx.compose.ui.graphics.Color(0xFFFFD166) else androidx.compose.ui.graphics.Color(0xCC09714F), tag = "chip-precio",
        )
    }
    Box(
        Modifier.align(Alignment.BottomStart).fillMaxWidth()
            .background(Brush.verticalGradient(listOf(androidx.compose.ui.graphics.Color.Transparent, androidx.compose.ui.graphics.Color(0xD90B0813))))
            .padding(start = 12.dp, end = 12.dp, top = 24.dp, bottom = 10.dp),
    ) {
        Text(
            e.titulo.uppercase(), style = GType.titleMd.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Black, fontStyle = androidx.compose.ui.text.font.FontStyle.Italic),
            color = androidx.compose.ui.graphics.Color.White, maxLines = 2,
        )
    }
}
