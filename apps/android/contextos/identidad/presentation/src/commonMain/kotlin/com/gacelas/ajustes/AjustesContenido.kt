package com.gacelas.ajustes

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.contentDescription
import com.gacelas.ui.components.Pastilla
import com.gacelas.identidad.domain.modelo.ModoTema
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Contrast
import androidx.compose.material3.IconButton
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Remove
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.PauseCircle
import androidx.compose.material.icons.filled.RecordVoiceOver
import androidx.compose.material.icons.filled.Speed
import androidx.compose.material.icons.filled.Timer
import androidx.compose.ui.platform.testTag
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.automirrored.filled.Help
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.Event
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Mail
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.RadioButtonUnchecked
import androidx.compose.material.icons.filled.Sensors
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material.icons.filled.Sos
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Straighten
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Gavel
import androidx.compose.material.icons.filled.Policy
import androidx.compose.ui.unit.sp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.gacelas.identidad.domain.modelo.Ajustes
import com.gacelas.ui.components.EncabezadoAtras
import com.gacelas.ui.components.EtiquetaGrupo
import com.gacelas.ui.components.FilaAjuste
import com.gacelas.ui.components.FilaInterruptor
import com.gacelas.ui.components.Pantalla
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.tr
import com.gacelas.ui.theme.GType

@Composable
fun PantallaConEncabezado(titulo: String, onAtras: () -> Unit, content: @Composable () -> Unit) {
    Column(Modifier.fillMaxSize().background(GColors.C2Bg)) {
        CabeceraC2(titulo, onAtras)
        Pantalla(Modifier.weight(1f).navigationBarsPadding()) { content() }
    }
}

/**
 * Ajustes (compartido Android/iOS). [guardar] aplica un cambio a los ajustes; [onSoporte] abre el
 * correo de soporte; [onCerrarSesion] se llama tras confirmar; [mapaOffline] es la tarjeta del mapa.
 */
@Composable
fun AjustesContenido(
    a: Ajustes,
    version: String,
    guardar: ((Ajustes) -> Ajustes) -> Unit,
    onAtras: () -> Unit,
    onEditarPerfil: () -> Unit,
    onPrivacidad: () -> Unit,
    onNotificaciones: () -> Unit,
    onSoporte: () -> Unit,
    onCerrarSesion: () -> Unit,
    mapaOffline: @Composable () -> Unit,
    cabecera: @Composable () -> Unit = {},
    onMapasOffline: (() -> Unit)? = null,
    onBrujula: (() -> Unit)? = null,
    onLegal: ((terminos: Boolean) -> Unit)? = null,
    // Solo llega con valor si el servidor confirmo rol admin o moderador (docs/ADMIN.md).
    onAdmin: (() -> Unit)? = null,
    /** Panel con datos de ejemplo; solo llega con valor en la build debug. */
    onAdminDemo: (() -> Unit)? = null,
    /** Vuelve a bajar todo el historial. Null lo oculta (pantallas que no tienen servidor). */
    onRecuperarDatos: (() -> Unit)? = null,
) {
    var dialogo by remember { mutableStateOf<String?>(null) }
    val m = a.unidadesMetricas
    PantallaConEncabezado(tr(a.idioma, "Ajustes"), onAtras) {
        // Tu perfil arriba: toca para editarlo.
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp))
                .background(androidx.compose.ui.graphics.Brush.linearGradient(listOf(GColors.C2Morado.copy(alpha = 0.3f), GColors.C2Card)))
                .border(1.dp, GColors.C2Violeta.copy(alpha = 0.3f), RoundedCornerShape(22.dp))
                .clickable(onClick = onEditarPerfil).padding(16.dp).testTag("ajustes-cuenta"),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.weight(1f)) { cabecera() }
            Icon(Icons.Filled.ChevronRight, contentDescription = tr(a.idioma, "Editar perfil"), tint = GColors.C2Violeta)
        }
        SeccionC2(tr(a.idioma, "Tu cuenta")) {
            if (onAdmin != null || onAdminDemo != null) {
                Column(Modifier.testTag("ajustes-admin")) {
                    if (onAdmin != null) FilaAjuste(Icons.Filled.AdminPanelSettings, "Panel de administración", "Usuarios, moderación y métricas", colorIcono = TonoAjuste.ambar, onClick = onAdmin)
                    if (onAdminDemo != null) Box(Modifier.testTag("ajustes-admin-demo")) {
                        FilaAjuste(Icons.Filled.AdminPanelSettings, "Panel de administración (demo)", "Datos de ejemplo, sin servidor", colorIcono = TonoAjuste.ambar, onClick = onAdminDemo)
                    }
                }
                DivisorC2()
            }
            val quienVe = when (a.visibilidad) {
                com.gacelas.identidad.domain.modelo.Visibilidad.Privado -> "Solo tú ves tus carreras"
                com.gacelas.identidad.domain.modelo.Visibilidad.Seguidores -> "Tus seguidores ven tus carreras"
                else -> "Todos ven tus carreras"
            }
            FilaAjuste(Icons.Filled.Lock, tr(a.idioma, "Privacidad y ubicación"), quienVe + if (a.ocultarHogar) " · zona oculta" else "", colorIcono = TonoAjuste.menta, onClick = onPrivacidad)
            DivisorC2()
            val notif = listOf(a.notifLikes, a.notifComentarios, a.notifSeguidores, a.notifEnVivo, a.notifEventos, a.notifEmail)
            FilaAjuste(Icons.Filled.Notifications, tr(a.idioma, "Notificaciones"), "${notif.count { it }} de ${notif.size} activas", colorIcono = TonoAjuste.violeta, onClick = onNotificaciones)
            DivisorC2()
            FilaAjuste(Icons.Filled.Sos, "Contactos de emergencia",
                if (a.contactosEmergencia.isEmpty()) "Sin contactos: el SOS solo llama al 911" else "${a.contactosEmergencia.size} de 3 contactos",
                colorIcono = TonoAjuste.rosa, onClick = onPrivacidad)
            if (onRecuperarDatos != null) {
                DivisorC2()
                Box(Modifier.testTag("recuperar-datos")) {
                    FilaAjuste(Icons.Filled.Download, "Volver a descargar mis datos", "Trae de nuevo el historial si falta algo", colorIcono = TonoAjuste.cielo, onClick = onRecuperarDatos)
                }
            }
        }
        SeccionC2(tr(a.idioma, "Al correr")) {
            FilaAjuste(Icons.Filled.Straighten, tr(a.idioma, "Unidades de distancia"), colorIcono = TonoAjuste.ambar, trailing = {
                SegmentadoC2(listOf("km", "mi"), if (m) 0 else 1, { i -> guardar { it.copy(unidadesMetricas = i == 0) } }, tag = "unidades")
            })
            DivisorC2()
            FilaInterruptor(Icons.Filled.PauseCircle, tr(a.idioma, "Autopausa"), "Se detiene en semáforos y cruces", checked = a.autopausa, onChange = { v -> guardar { it.copy(autopausa = v) } }, colorIcono = TonoAjuste.menta)
            DivisorC2()
            FilaInterruptor(Icons.Filled.RecordVoiceOver, tr(a.idioma, "Anuncios de voz"), "Cada 1 ${if (m) "km" else "mi"}", checked = a.anunciosVoz, onChange = { v -> guardar { it.copy(anunciosVoz = v) } }, colorIcono = TonoAjuste.violeta)
            DivisorC2()
            FilaAjuste(Icons.Filled.Speed, tr(a.idioma, "Ritmo objetivo"), colorIcono = TonoAjuste.cielo, trailing = {
                PasoC2("${a.ritmoObjetivoSeg / 60}:${(a.ritmoObjetivoSeg % 60).toString().padStart(2, '0')} /${if (m) "km" else "mi"}", "ritmo",
                    "Bajar ritmo objetivo", "Subir ritmo objetivo",
                    { guardar { it.copy(ritmoObjetivoSeg = (it.ritmoObjetivoSeg - 15).coerceAtLeast(180)) } },
                    { guardar { it.copy(ritmoObjetivoSeg = (it.ritmoObjetivoSeg + 15).coerceAtMost(600)) } })
            })
            DivisorC2()
            FilaAjuste(Icons.Filled.Map, "Vista del mapa al correr", "Se recuerda la última que elegiste", colorIcono = TonoAjuste.menta, trailing = {
                SegmentadoC2(listOf("3D", "2D"), if (a.vistaMapa3d) 0 else 1, { i -> guardar { it.copy(vistaMapa3d = i == 0) } }, tag = "ajuste-vista-mapa")
            })
            DivisorC2()
            FilaAjuste(Icons.Filled.Timer, tr(a.idioma, "Cuenta regresiva"), colorIcono = TonoAjuste.rosa, trailing = {
                val opciones = listOf(0, 3, 5, 10)
                Text(if (a.cuentaRegresivaSeg == 0) "Sin cuenta" else "${a.cuentaRegresivaSeg} seg", style = GType.labelMd, color = GColors.TextPrimary,
                    modifier = Modifier.clip(androidx.compose.foundation.shape.CircleShape).background(GColors.C2S2)
                        .clickable { guardar { it.copy(cuentaRegresivaSeg = opciones[(opciones.indexOf(it.cuentaRegresivaSeg) + 1) % opciones.size]) } }
                        .padding(horizontal = 12.dp, vertical = 6.dp).testTag("cuenta-regresiva"))
            })
        }
        SeccionC2(tr(a.idioma, "App")) {
            SelectorTema(a.tema, a.idioma) { t -> guardar { it.copy(tema = t) } }
            onMapasOffline?.let { DivisorC2(); FilaAjuste(Icons.Filled.Map, tr(a.idioma, "Mapas sin conexión"), "Rutas de Loja sin conexión", colorIcono = TonoAjuste.menta, onClick = it) }
            onBrujula?.let { DivisorC2(); FilaAjuste(Icons.Filled.Explore, tr(a.idioma, "Brújula"), colorIcono = TonoAjuste.ambar, onClick = it) }
            DivisorC2()
            FilaAjuste(Icons.Filled.Language, tr(a.idioma, "Idioma de la aplicación"), colorIcono = TonoAjuste.cielo, onClick = { guardar { it.copy(idioma = if (it.idioma == "en") "es-EC" else "en") } }, trailing = {
                Text(if (a.idioma == "en") "English" else "Español", style = GType.labelMd, color = GColors.TextPrimary,
                    modifier = Modifier.clip(androidx.compose.foundation.shape.CircleShape).background(GColors.C2S2).padding(horizontal = 12.dp, vertical = 6.dp))
            })
        }
        mapaOffline()
        SeccionC2(tr(a.idioma, "Constancia")) {
            FilaAjuste(Icons.Filled.LocalFireDepartment, tr(a.idioma, "Carreras por semana"), tr(a.idioma, "Para mantener tu racha"), colorIcono = TonoAjuste.ambar, trailing = {
                PasoC2("${a.metaSemanal}", "meta-semanal", "Menos carreras por semana", "Más carreras por semana",
                    { guardar { it.copy(metaSemanal = (it.metaSemanal - 1).coerceAtLeast(1)) } },
                    { guardar { it.copy(metaSemanal = (it.metaSemanal + 1).coerceAtMost(7)) } }, grande = true)
            })
        }
        SeccionC2(tr(a.idioma, "Ayuda")) {
            FilaAjuste(Icons.AutoMirrored.Filled.Help, tr(a.idioma, "Ayuda y soporte"), colorIcono = TonoAjuste.violeta, onClick = { dialogo = "ayuda" })
            if (onLegal != null) {
                DivisorC2()
                FilaAjuste(Icons.Filled.Gavel, tr(a.idioma, "Términos y condiciones"), colorIcono = TonoAjuste.gris, onClick = { onLegal(true) })
                DivisorC2()
                FilaAjuste(Icons.Filled.Policy, tr(a.idioma, "Política de privacidad"), colorIcono = TonoAjuste.gris, onClick = { onLegal(false) })
            }
            DivisorC2()
            FilaAjuste(Icons.Filled.Info, tr(a.idioma, "Acerca de"), version, colorIcono = TonoAjuste.gris, onClick = { dialogo = "acerca" })
        }
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.Rosa.copy(alpha = 0.1f))
                .border(1.dp, GColors.Rosa.copy(alpha = 0.4f), RoundedCornerShape(18.dp))
                .clickable { dialogo = "salir" }.padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, tint = GColors.Rosa)
            Spacer(Modifier.width(12.dp))
            Text(tr(a.idioma, "Cerrar sesión"), style = GType.labelLg, color = GColors.Rosa)
        }
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(GColors.C2Card)
                .border(1.dp, GColors.TextPrimary.copy(alpha = 0.08f), RoundedCornerShape(22.dp)).padding(16.dp).testTag("acerca-gacelas"),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(44.dp).clip(androidx.compose.foundation.shape.CircleShape)
                .background(androidx.compose.ui.graphics.Brush.linearGradient(listOf(GColors.C2Morado, androidx.compose.ui.graphics.Color(0xFFD946EF)))),
                contentAlignment = Alignment.Center) {
                Text("GV", style = GType.headlineXl.copy(fontSize = 18.sp, fontStyle = androidx.compose.ui.text.font.FontStyle.Normal), color = androidx.compose.ui.graphics.Color.White)
            }
            Spacer(Modifier.width(12.dp))
            Column {
                Text("GACELAS", style = GType.headlineXl.copy(fontSize = 20.sp, lineHeight = 22.sp, fontStyle = androidx.compose.ui.text.font.FontStyle.Normal), color = GColors.TextPrimary)
                Text("$version · Hecha en Loja para correr Loja", style = GType.bodySm, color = GColors.C2Muted)
            }
        }
    }
    when (dialogo) {
        "acerca" -> com.gacelas.ui.components.DialogoC2(
            onDismissRequest = { dialogo = null },
            confirmButton = { com.gacelas.ui.components.BotonModalC2("Cerrar", { dialogo = null }) },
            title = { com.gacelas.ui.components.MarcaGacelasA(40.dp, "LOJA, ECUADOR", tamTexto = 18f) },
            text = { Text("${version}. Gacelas es la app de running de Loja, Ecuador. Graba tus carreras con GPS, descubre rutas y entrena con la comunidad.\n\nDatos del clima: Open-Meteo.com (CC BY 4.0).") },
            containerColor = GColors.BgSecondary,
        )
        "ayuda" -> com.gacelas.ui.components.DialogoC2(
            onDismissRequest = { dialogo = null },
            confirmButton = {
                com.gacelas.ui.components.BotonModalC2("Escribir a soporte", {
                    dialogo = null
                    onSoporte()
                })
            },
            dismissButton = { com.gacelas.ui.components.BotonModalC2("Cerrar", { dialogo = null }, secundario = true) },
            title = { Text("Ayuda y soporte") },
            text = { Text("Para grabar una carrera toca el botón central Correr y da permiso de ubicación. Las carreras se guardan en tu teléfono y aparecen en Perfil e Inicio.") },
            containerColor = GColors.BgSecondary,
        )
        "salir" -> com.gacelas.ui.components.DialogoC2(
            onDismissRequest = { dialogo = null },
            confirmButton = {
                com.gacelas.ui.components.BotonModalC2("Cerrar sesión", {
                    dialogo = null
                    onCerrarSesion()
                }, peligro = true)
            },
            dismissButton = { com.gacelas.ui.components.BotonModalC2("Cancelar", { dialogo = null }, secundario = true) },
            icon = { Icon(Icons.AutoMirrored.Filled.Logout, null) },
            title = { Text("¿Cerrar sesión?") },
            text = { Text("Tus carreras guardadas siguen en tu cuenta. Las que estén sin sincronizar se subirán la próxima vez que entres.") },
            containerColor = GColors.BgSecondary,
        )
    }
}

/** Selector de tema de tres valores (Claro, Oscuro, Sistema); se guarda en Ajustes.tema. */
@androidx.compose.runtime.Composable
internal fun SelectorTema(actual: ModoTema, idioma: String, alElegir: (ModoTema) -> Unit) {
    Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 14.dp).testTag("selector-tema")) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(34.dp).clip(RoundedCornerShape(4.dp)).background(GColors.C2S2), contentAlignment = Alignment.Center) {
                Icon(Icons.Filled.DarkMode, contentDescription = null, tint = GColors.Primary500, modifier = Modifier.size(18.dp))
            }
            Spacer(Modifier.width(12.dp))
            Column {
                Text(tr(idioma, "Tema"), style = GType.bodyMd.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary)
                Text(tr(idioma, "Claro, oscuro o el del sistema"), style = GType.bodySm, color = GColors.TextSecondary)
            }
        }
        Spacer(Modifier.height(12.dp))
        Row(Modifier.fillMaxWidth().semantics { contentDescription = tr(idioma, "Tema") }, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf(
                Triple(ModoTema.Claro, "Claro", Icons.Filled.LightMode),
                Triple(ModoTema.Oscuro, "Oscuro", Icons.Filled.DarkMode),
                Triple(ModoTema.Sistema, "Sistema", Icons.Filled.Contrast),
            ).forEach { (modo, texto, icono) ->
                Pastilla(tr(idioma, texto), actual == modo, { alElegir(modo) }, icono, relleno = 8.dp, modifier = Modifier.weight(1f).testTag("tema-${modo.name.lowercase()}"))
            }
        }
    }
}
