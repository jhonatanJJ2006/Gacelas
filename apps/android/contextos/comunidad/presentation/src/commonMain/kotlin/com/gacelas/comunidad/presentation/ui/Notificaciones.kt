package com.gacelas.comunidad.presentation.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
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
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Event
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FiberManualRecord
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Payments
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material.icons.filled.Sensors
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.modelo.Notificacion
import com.gacelas.comunidad.domain.modelo.TipoNotificacion
import com.gacelas.comunidad.domain.reglas.AccionAviso
import com.gacelas.comunidad.domain.reglas.AvisoVista
import com.gacelas.comunidad.domain.reglas.BandejaAvisos
import com.gacelas.comunidad.presentation.NotificacionesViewModel
import com.gacelas.shared.ahoraMs
import com.gacelas.ui.movimiento.entradaLista
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

fun iconoNotificacion(tipo: TipoNotificacion): Pair<ImageVector, Color> = when (tipo) {
    TipoNotificacion.Like -> Icons.Filled.Favorite to GColors.Danger
    TipoNotificacion.Comentario -> Icons.AutoMirrored.Filled.Chat to GColors.Primary500
    TipoNotificacion.Seguidor -> Icons.Filled.PersonAdd to GColors.Secondary500
    TipoNotificacion.Evento -> Icons.Filled.Event to GColors.Tertiary
    TipoNotificacion.EnVivo -> Icons.Filled.Sensors to GColors.Secondary500
    TipoNotificacion.Racha -> Icons.Filled.LocalFireDepartment to GColors.Primary500
    TipoNotificacion.Reporte -> Icons.Filled.Flag to GColors.C2Violeta
    TipoNotificacion.Logro -> Icons.Filled.EmojiEvents to GColors.C2Menta
    TipoNotificacion.Pago -> Icons.Filled.Payments to GColors.C2Violeta
    TipoNotificacion.Club -> Icons.Filled.Groups to GColors.Secondary500
}

private val AmbarAviso = Color(0xFFFBBF24)
private val RosaAviso = Color(0xFFF43F5E)
private val CieloAviso = Color(0xFF0EA5E9)
private val VerdeAviso = Color(0xFF10B981)
private val NaranjaAviso = Color(0xFFF97316)
private val ANILLOS_AVISO = listOf(Color(0xFF34D399), AmbarAviso, Color(0xFF38BDF8), Color(0xFFFB7185), Color(0xFFA78BFA))
private fun anilloDe(nombre: String) = ANILLOS_AVISO[nombre.sumOf { it.code } % ANILLOS_AVISO.size]

/** Insignia del tipo sobre el avatar: icono y color de fondo. */
private fun insigniaAviso(t: TipoNotificacion): Pair<ImageVector, Color> = when (t) {
    TipoNotificacion.Like -> Icons.Filled.Favorite to RosaAviso
    TipoNotificacion.Comentario -> Icons.AutoMirrored.Filled.Chat to CieloAviso
    TipoNotificacion.Seguidor -> Icons.Filled.Add to VerdeAviso
    TipoNotificacion.Evento -> Icons.Filled.Event to AmbarAviso
    TipoNotificacion.Club -> Icons.Filled.Groups to AmbarAviso
    TipoNotificacion.Pago -> Icons.Filled.Payments to AmbarAviso
    TipoNotificacion.EnVivo -> Icons.Filled.FiberManualRecord to RosaAviso
    TipoNotificacion.Racha -> Icons.Filled.LocalFireDepartment to NaranjaAviso
    TipoNotificacion.Logro -> Icons.Filled.EmojiEvents to GColors.C2Menta
    TipoNotificacion.Reporte -> Icons.Filled.Flag to GColors.C2Violeta
}

private val TituloAvisos = GType.headlineXl.copy(fontSize = 42.sp, lineHeight = 44.sp)
private val EtiquetaAvisos = GType.labelMd.copy(fontSize = 13.sp, letterSpacing = 0.08.em, fontWeight = FontWeight.Bold)

/**
 * Bandeja de avisos C2 (igual que la web): filtros, grupos por dia, aplausos juntos, accion a un toque,
 * proximo evento en Eventos y estado al dia. Los ajustes no se repiten aqui: el engrane lleva a ellos.
 */
@Composable
fun NotificacionesContenido(
    vm: NotificacionesViewModel,
    onAtras: () -> Unit,
    onAbrir: (Notificacion) -> Unit,
    @Suppress("UNUSED_PARAMETER") extra: @Composable () -> Unit = {},
    onAjustes: () -> Unit = {},
    siguiendo: Set<String> = emptySet(),
    onSeguir: ((String) -> Unit)? = null,
    proximo: Evento? = null,
    onEvento: (String) -> Unit = {},
) {
    val filtro by vm.filtro.collectAsState()
    val lista by vm.lista.collectAsState()
    val visibles by vm.visibles.collectAsState()
    val nuevas = visibles.count { !it.leida }
    val hoy = BandejaAvisos.inicioDelDia(ahoraMs())
    val secciones = BandejaAvisos.agrupar(lista, hoy)
    val abrir = { a: AvisoVista ->
        vm.marcar(a.ids)
        onAbrir(a.principal)
    }
    var indice = 0
    Column(
        Modifier.fillMaxSize().background(GColors.C2Bg).statusBarsPadding().navigationBarsPadding()
            .verticalScroll(rememberScrollState()).padding(horizontal = 16.dp).padding(bottom = 24.dp),
    ) {
        Row(Modifier.fillMaxWidth().padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            BotonRedondoAvisos(Icons.AutoMirrored.Filled.ArrowBack, "Volver", "volver-avisos", onAtras)
            Spacer(Modifier.weight(1f))
            BotonRedondoAvisos(Icons.Filled.Settings, "Elegir qué avisos recibir", "ajustes-avisos", onAjustes)
        }
        Row(Modifier.fillMaxWidth().padding(top = 16.dp), verticalAlignment = Alignment.Bottom) {
            Text("AVISOS", style = TituloAvisos, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
            if (nuevas > 0) {
                Text(
                    "Marcar leídas", style = GType.labelLg.copy(fontSize = 15.sp, fontWeight = FontWeight.Bold), color = GColors.C2Violeta,
                    modifier = Modifier.clip(RoundedCornerShape(8.dp)).clickable { vm.marcarTodas() }.padding(6.dp).testTag("marcar-leidas"),
                )
            }
        }
        Row(Modifier.fillMaxWidth().padding(top = 16.dp).horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            BandejaAvisos.FILTROS.forEach { f ->
                val activo = f == filtro
                Box(
                    Modifier.height(40.dp).clip(CircleShape).background(if (activo) Color.White else GColors.C2Card)
                        .clickable { vm.filtro(f) }.padding(horizontal = 16.dp).testTag("filtro-$f"),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        if (f == "Sin leer" && nuevas > 0) "Sin leer · $nuevas" else f,
                        style = GType.labelLg.copy(fontSize = 15.sp), color = if (activo) GColors.C2Bg else GColors.TextPrimary,
                    )
                }
            }
        }

        val evento = proximo
        val inicio = evento?.inicioMs
        if (filtro == "Eventos" && evento != null && inicio != null) {
            Text("PRÓXIMOS", style = EtiquetaAvisos, color = GColors.C2Muted, modifier = Modifier.padding(top = 24.dp, bottom = 8.dp))
            val forma = RoundedCornerShape(24.dp)
            Column(
                Modifier.fillMaxWidth().clip(forma).background(GColors.C2Card).border(1.dp, AmbarAviso.copy(alpha = 0.5f), forma)
                    .clickable { onEvento(evento.id) }.testTag("proximo-evento"),
            ) {
                Box(Modifier.fillMaxWidth().height(96.dp).background(GColors.C2Violeta.copy(alpha = 0.12f)))
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    val (dia, numero) = BandejaAvisos.hojaCalendario(inicio)
                    Column(
                        Modifier.width(56.dp).height(64.dp).clip(RoundedCornerShape(16.dp)).background(Color.White),
                        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
                    ) {
                        Text(dia, style = GType.labelMd.copy(fontSize = 11.sp, fontWeight = FontWeight.Bold), color = GColors.C2Morado)
                        Text("$numero", style = GType.metricHuge.copy(fontSize = 28.sp, lineHeight = 30.sp, fontStyle = FontStyle.Normal), color = GColors.C2Bg)
                    }
                    Spacer(Modifier.width(16.dp))
                    Column(Modifier.weight(1f)) {
                        Text(evento.titulo, style = GType.labelLg.copy(fontSize = 17.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(
                            "${evento.hora} · ${evento.ubicacion} · ${if (evento.creadoPorUsuario) "lo organizas tú" else "vas inscrito"}",
                            style = GType.bodyMd, color = GColors.C2Muted, maxLines = 1, overflow = TextOverflow.Ellipsis,
                        )
                        BandejaAvisos.recordatorio(inicio, hoy)?.let {
                            Text(
                                it, style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = AmbarAviso,
                                modifier = Modifier.padding(top = 4.dp).clip(RoundedCornerShape(6.dp)).background(AmbarAviso.copy(alpha = 0.2f)).padding(horizontal = 8.dp, vertical = 2.dp),
                            )
                        }
                    }
                }
            }
        }

        if (secciones.isEmpty()) {
            val (titulo, texto) = BandejaAvisos.textoVacio(filtro)
            Column(Modifier.fillMaxWidth().padding(top = 48.dp).testTag("avisos-vacio"), horizontalAlignment = Alignment.CenterHorizontally) {
                Box(
                    Modifier.size(144.dp).clip(CircleShape).background(GColors.C2Card).border(2.dp, GColors.C2Violeta.copy(alpha = 0.5f), CircleShape),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Filled.CheckCircle, null, tint = GColors.C2Menta, modifier = Modifier.size(64.dp)) }
                Text(titulo.uppercase(), style = TituloAvisos.copy(fontSize = 32.sp, lineHeight = 36.sp), color = Color.White, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 28.dp))
                Text(texto, style = GType.bodyLg, color = GColors.C2Muted, textAlign = TextAlign.Center, modifier = Modifier.widthIn(max = 320.dp).padding(top = 10.dp))
            }
            val forma = RoundedCornerShape(24.dp)
            Row(
                Modifier.fillMaxWidth().padding(top = 36.dp).clip(forma).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.05f), forma)
                    .clickable(onClick = onAjustes).padding(16.dp).testTag("elegir-avisos"),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.Settings, null, tint = GColors.C2Violeta)
                Spacer(Modifier.width(16.dp))
                Column(Modifier.weight(1f)) {
                    Text("Elegir qué avisos recibir", style = GType.labelLg.copy(fontSize = 16.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                    Text("En Ajustes, Notificaciones", style = GType.bodySm.copy(fontSize = 13.sp), color = GColors.C2Muted)
                }
                Icon(Icons.Filled.ChevronRight, null, tint = GColors.C2Violeta)
            }
        }

        secciones.forEach { s ->
            Text(s.grupo.uppercase(), style = EtiquetaAvisos, color = GColors.C2Muted, modifier = Modifier.padding(top = 24.dp, bottom = 8.dp))
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                s.avisos.forEach { a -> FilaAviso(a, indice++, siguiendo, onSeguir, { abrir(a) }, { vm.marcar(a.ids) }) }
            }
        }
    }
}

@Composable
private fun BotonRedondoAvisos(icono: ImageVector, descripcion: String, tag: String, onClick: () -> Unit) {
    Box(
        Modifier.size(44.dp).clip(CircleShape).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), CircleShape)
            .clickable(onClick = onClick).testTag(tag),
        contentAlignment = Alignment.Center,
    ) { Icon(icono, descripcion, tint = GColors.TextPrimary) }
}

@Composable
private fun FilaAviso(a: AvisoVista, indice: Int, siguiendo: Set<String>, onSeguir: ((String) -> Unit)?, onAbrir: () -> Unit, onMarcar: () -> Unit) {
    val n = a.principal
    val forma = RoundedCornerShape(24.dp)
    val nombres = BandejaAvisos.textoNombres(a.nombres)
    val mensaje = BandejaAvisos.mensaje(n.mensaje, a.nombres.size)
    Box(Modifier.entradaLista(indice).fillMaxWidth().clip(forma).background(if (a.leida) Color.Transparent else GColors.C2Card)) {
        Row(
            Modifier.fillMaxWidth().clickable(onClick = onAbrir).padding(12.dp).testTag("notificacion"),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            AvatarAviso(a)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                if (BandejaAvisos.esFrase(n.tipo)) {
                    Text(
                        buildAnnotatedString {
                            withStyle(SpanStyle(fontWeight = FontWeight.Bold, color = GColors.TextPrimary)) { append(nombres) }
                            append(" $mensaje")
                        },
                        style = GType.bodyLg.copy(fontSize = 15.sp, lineHeight = 20.sp), color = GColors.TextPrimary.copy(alpha = 0.9f),
                    )
                } else {
                    Text(nombres, style = GType.labelLg.copy(fontSize = 15.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(mensaje, style = GType.bodyMd, color = GColors.TextPrimary.copy(alpha = 0.85f))
                }
                Text(n.tiempo, style = GType.bodySm.copy(fontSize = 13.sp), color = GColors.C2Muted, modifier = Modifier.padding(top = 2.dp))
            }
            when (BandejaAvisos.accion(n.tipo)) {
                AccionAviso.Ver -> PildoraAviso("Ver", destacada = !a.leida, tag = "ver-aviso", onClick = onAbrir)
                AccionAviso.Seguir -> {
                    val actor = n.actorId
                    if (actor != null && onSeguir != null) {
                        val ya = actor in siguiendo
                        PildoraAviso(if (ya) "Siguiendo" else "Seguir", destacada = false, tag = "seguir-aviso", apagada = ya, seguir = ya) {
                            if (!ya) onSeguir(actor)
                            onMarcar()
                        }
                    }
                }
                null -> Unit
            }
        }
        if (!a.leida) {
            Box(Modifier.align(Alignment.TopEnd).padding(top = 10.dp, end = 10.dp).size(10.dp).clip(CircleShape).background(GColors.C2Violeta).semantics { contentDescription = "Sin leer" })
        }
    }
}

@Composable
private fun PildoraAviso(
    texto: String, destacada: Boolean, tag: String, apagada: Boolean = false,
    /** Si no es null, la pildora es Seguir / Siguiendo y el cambio se anima (EtiquetaSeguirC2). */
    seguir: Boolean? = null,
    onClick: () -> Unit,
) {
    Box(
        Modifier.padding(start = 8.dp).height(36.dp).clip(CircleShape).background(if (destacada) Color.White else GColors.C2S2)
            .clickable(enabled = !apagada, onClick = onClick).padding(horizontal = 16.dp).testTag(tag),
        contentAlignment = Alignment.Center,
    ) {
        val color = when {
            apagada -> GColors.C2Muted
            destacada -> GColors.C2Bg
            else -> GColors.TextPrimary
        }
        if (seguir != null) com.gacelas.ui.components.EtiquetaSeguirC2(seguir, GType.labelLg.copy(fontWeight = FontWeight.Bold), color)
        else Text(texto, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = color)
    }
}

@Composable
private fun AvatarAviso(a: AvisoVista) {
    val (icono, fondo) = insigniaAviso(a.principal.tipo)
    Box(Modifier.size(48.dp)) {
        if (a.nombres.size > 1) {
            CirculoIniciales(a.nombres[0], 36, Modifier)
            CirculoIniciales(a.nombres[1], 36, Modifier.offset(x = 12.dp, y = 12.dp))
        } else {
            CirculoIniciales(a.principal.usuario, 48, Modifier)
        }
        Box(
            Modifier.align(Alignment.BottomEnd).offset(x = 4.dp, y = 4.dp).size(20.dp).clip(CircleShape).background(GColors.C2Bg).padding(2.dp).clip(CircleShape).background(fondo),
            contentAlignment = Alignment.Center,
        ) { Icon(icono, null, tint = Color.White, modifier = Modifier.size(11.dp)) }
    }
}

@Composable
private fun CirculoIniciales(nombre: String, tamano: Int, modifier: Modifier) {
    Box(
        modifier.size(tamano.dp).clip(CircleShape).background(GColors.C2S2).border(2.dp, anilloDe(nombre), CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        Text(BandejaAvisos.iniciales(nombre), style = GType.labelLg.copy(fontSize = if (tamano > 40) 16.sp else 12.sp, fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
    }
}
