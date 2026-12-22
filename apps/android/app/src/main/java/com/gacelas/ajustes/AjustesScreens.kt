package com.gacelas.ajustes

import androidx.compose.foundation.layout.size
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.role
import com.gacelas.shared.decimalEs
import androidx.compose.material3.IconButton
import androidx.compose.material.icons.filled.Leaderboard
import androidx.compose.material.icons.filled.MonitorHeart
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Remove
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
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
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Straighten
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.gacelas.BuildConfig
import com.gacelas.identidad.domain.modelo.Ajustes
import com.gacelas.identidad.domain.modelo.Visibilidad
import com.gacelas.ui.ajustesState
import com.gacelas.ui.aviso
import com.gacelas.ui.components.EncabezadoAtras
import com.gacelas.ui.components.EtiquetaGrupo
import com.gacelas.ui.components.FilaAjuste
import com.gacelas.ui.components.FilaInterruptor
import com.gacelas.ui.components.Pantalla
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.contenedor
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

/** Devuelve una funcion que guarda un cambio de ajustes en DataStore. */
@Composable
private fun guardarAjuste(): ((Ajustes) -> Ajustes) -> Unit {
    val vm = com.gacelas.ui.ajustesViewModel()
    return { t -> vm.actualizar(t) }
}

@Composable
fun AjustesPreferenciasScreen(
    onAtras: () -> Unit,
    onEditarPerfil: () -> Unit,
    onPrivacidad: () -> Unit,
    onNotificaciones: () -> Unit,
    onCerrarSesion: () -> Unit,
    onMapasOffline: (() -> Unit)? = null,
    onBrujula: (() -> Unit)? = null,
    onLegal: ((Boolean) -> Unit)? = null,
    onAdmin: (() -> Unit)? = null,
    onAdminDemo: (() -> Unit)? = null,
) {
    val context = LocalContext.current
    val c = contenedor()
    val scope = rememberCoroutineScope()
    val a by ajustesState()
    // Se pregunta al servidor cada vez que se abre Ajustes; sin rol no hay entrada.
    val accesoAdmin = com.gacelas.administracion.presentation.accesoAdminActual(c.admin)
    AjustesContenido(
        a = a, version = com.gacelas.actualizacion.textoVersion(), guardar = guardarAjuste(),
        onAtras = onAtras, onEditarPerfil = onEditarPerfil, onPrivacidad = onPrivacidad, onNotificaciones = onNotificaciones,
        onSoporte = {
            val intent = Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:soporte@gacelas.app")).putExtra(Intent.EXTRA_SUBJECT, "Ayuda con Gacelas")
            runCatching { context.startActivity(intent) }.onFailure { context.aviso("No hay app de correo instalada") }
        },
        onCerrarSesion = { scope.launch { c.auth.cerrarSesion(); onCerrarSesion() } },
        onRecuperarDatos = {
            scope.launch {
                val ok = c.recuperarDatos()
                context.aviso(if (ok) "Historial descargado de nuevo" else "No se pudo descargar. Revisa la conexión.")
            }
        },
        mapaOffline = { MapaOfflineAjuste() },
        cabecera = { CabeceraAjustes(onEditarPerfil) },
        onMapasOffline = onMapasOffline,
        onBrujula = onBrujula,
        onLegal = onLegal,
        onAdmin = onAdmin.takeIf { accesoAdmin?.puedeEntrar == true },
        onAdminDemo = onAdminDemo.takeIf { com.gacelas.BuildConfig.DEBUG },
    )
}

@Composable
private fun CabeceraAjustes(onEditarPerfil: () -> Unit) {
    val perfil by com.gacelas.ui.sesionState()
    val carreras by com.gacelas.ui.carrerasState()
    val km = carreras.sumOf { it.distanciaKm }
    // La tarjeta entera abre Editar perfil (AjustesContenido pone la flecha).
    Row(verticalAlignment = Alignment.CenterVertically) {
        com.gacelas.perfil.FotoPerfil(perfil?.fotoPath, 52.dp)
        Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
            Text(perfil?.nombre ?: "Corredor", style = GType.titleMd, color = GColors.TextPrimary)
            val usuario = perfil?.username?.takeIf { it.isNotBlank() }?.let { "@$it · " } ?: ""
            Text(
                "$usuario${com.gacelas.tracking.Unidades.texto(km, true, 1)} km · Editar perfil",
                style = GType.bodySm, color = GColors.C2Violeta, modifier = Modifier.testTag("ajustes-km"),
            )
        }
    }
}

private fun Visibilidad.titulo() = when (this) { Visibilidad.Publico -> "Todos"; Visibilidad.Seguidores -> "Seguidores"; Visibilidad.Privado -> "Solo yo" }
private fun Visibilidad.descripcion() = when (this) {
    Visibilidad.Publico -> "Cualquiera ve tu perfil y tus carreras"
    Visibilidad.Seguidores -> "Solo seguidores aceptados ven tus carreras"
    Visibilidad.Privado -> "Nadie más ve tus carreras"
}
private fun Visibilidad.icono() = when (this) { Visibilidad.Publico -> Icons.Filled.Public; Visibilidad.Seguidores -> Icons.Filled.Group; Visibilidad.Privado -> Icons.Filled.Lock }

@Composable
private fun TarjetaVisibilidad(v: Visibilidad, activa: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val forma = RoundedCornerShape(18.dp)
    Column(
        modifier.clip(forma).background(if (activa) GColors.C2Morado.copy(alpha = 0.22f) else GColors.C2Card)
            .border(if (activa) 1.5.dp else 1.dp, if (activa) GColors.C2Violeta else GColors.TextPrimary.copy(alpha = 0.08f), forma)
            .clickable(onClick = onClick).padding(vertical = 14.dp, horizontal = 8.dp)
            .comoOpcion(activa).testTag("visibilidad-${v.name.lowercase()}"),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Icon(v.icono(), contentDescription = null, tint = if (activa) GColors.C2Violeta else GColors.C2Muted)
        Text(v.titulo(), style = GType.labelLg, color = if (activa) GColors.TextPrimary else GColors.C2Muted, modifier = Modifier.padding(top = 6.dp))
    }
}

private fun Modifier.comoOpcion(activa: Boolean) = this.then(
    Modifier.semantics { selected = activa; role = androidx.compose.ui.semantics.Role.RadioButton },
)

@Composable
private fun Divisor() = DivisorC2()

@Composable
private fun MapaZonaOculta(activa: Boolean, radio: Int) {
    androidx.compose.foundation.layout.Box(Modifier.fillMaxWidth().height(140.dp).clip(RoundedCornerShape(14.dp)).background(GColors.C2S2).testTag("zona-oculta-mapa")) {
        androidx.compose.foundation.Canvas(Modifier.fillMaxSize()) {
            val calle = GColors.C2Linea
            listOf(0.15f, 0.45f, 0.75f, 1f).forEach { y -> drawLine(calle, androidx.compose.ui.geometry.Offset(0f, size.height * y), androidx.compose.ui.geometry.Offset(size.width, size.height * y - 40f), 12f) }
            listOf(0.12f, 0.4f, 0.65f, 0.88f).forEach { x -> drawLine(calle, androidx.compose.ui.geometry.Offset(size.width * x, 0f), androidx.compose.ui.geometry.Offset(size.width * x + 40f, size.height), 10f) }
            val casa = androidx.compose.ui.geometry.Offset(size.width * 0.3f, size.height * 0.5f)
            // El circulo crece con el radio elegido (100 m a 1 km).
            val r = size.height * (0.16f + 0.3f * ((radio - 100).coerceIn(0, 900) / 900f))
            if (activa) {
                drawCircle(GColors.C2Morado.copy(alpha = 0.22f), r, casa)
                drawCircle(GColors.C2Violeta, r, casa, style = androidx.compose.ui.graphics.drawscope.Stroke(3f))
            }
            val ruta = androidx.compose.ui.graphics.Path().apply {
                moveTo(casa.x, casa.y)
                cubicTo(size.width * 0.35f, size.height * 0.85f, size.width * 0.55f, size.height * 0.9f, size.width * 0.72f, size.height * 0.7f)
                cubicTo(size.width * 0.88f, size.height * 0.5f, size.width * 0.82f, size.height * 0.2f, size.width * 0.62f, size.height * 0.15f)
            }
            drawPath(ruta, GColors.C2Violeta, style = androidx.compose.ui.graphics.drawscope.Stroke(8f))
            drawCircle(GColors.C2Morado, 12f, casa)
            drawCircle(GColors.C2Menta, 12f, androidx.compose.ui.geometry.Offset(size.width * 0.62f, size.height * 0.15f))
        }
        if (activa) Text(
            "Tu casa · ${if (radio >= 1000) "${radio / 1000} km" else "$radio m"}", style = GType.labelMd,
            color = GColors.TextPrimary,
            modifier = Modifier.padding(10.dp).clip(androidx.compose.foundation.shape.CircleShape).background(GColors.C2Bg.copy(alpha = 0.85f)).padding(horizontal = 10.dp, vertical = 4.dp),
        )
    }
}

@Composable
fun PrivacidadUbicacionScreen(onAtras: () -> Unit, onLegal: (Boolean) -> Unit = {}, onCuentaEliminada: () -> Unit = {}) {
    val scopePriv = rememberCoroutineScope()
    val contenedorPriv = contenedor()
    val a by ajustesState()
    val guardar = guardarAjuste()
    var radio by remember(a.radioHogarM) { mutableStateOf(a.radioHogarM.toFloat()) }
    PantallaConEncabezado("Privacidad", onAtras) {
        SeccionC2("Quién ve tus carreras") {
            Row(Modifier.padding(10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Visibilidad.entries.forEach { v ->
                    TarjetaVisibilidad(v, v == a.visibilidad, Modifier.weight(1f)) { guardar { it.copy(visibilidad = v) } }
                }
            }
            Text(a.visibilidad.descripcion(), style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.padding(start = 16.dp, end = 16.dp, bottom = 14.dp))
        }
        SeccionC2("Zona oculta") {
            FilaInterruptor(Icons.Filled.Home, "Ocultar ubicación de casa", "Ocultamos el inicio y fin de tus carreras", checked = a.ocultarHogar,
                onChange = { v -> guardar { it.copy(ocultarHogar = v) } }, colorIcono = TonoAjuste.violeta)
            Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                MapaZonaOculta(a.ocultarHogar, radio.roundToInt())
                if (a.ocultarHogar) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf(200, 500, 1000).forEach { r ->
                            androidx.compose.foundation.layout.Box(Modifier.testTag("radio-$r")) {
                                com.gacelas.ui.components.Pastilla(if (r >= 1000) "1 km" else "$r m", a.radioHogarM == r, { guardar { it.copy(radioHogarM = r) } })
                            }
                        }
                    }
                    Row {
                        Text("Radio de protección", style = GType.bodyMd, color = GColors.C2Muted, modifier = Modifier.weight(1f))
                        Text("${radio.roundToInt()} m", style = GType.labelLg, color = GColors.C2Violeta)
                    }
                    Slider(
                        value = radio, onValueChange = { radio = (it / 50f).roundToInt() * 50f }, valueRange = 100f..1000f, steps = 17,
                        onValueChangeFinished = { guardar { it.copy(radioHogarM = radio.roundToInt()) } },
                        colors = SliderDefaults.colors(thumbColor = GColors.C2Morado, activeTrackColor = GColors.C2Morado, inactiveTrackColor = GColors.C2Linea),
                    )
                } else {
                    Text("Actívala para no revelar dónde vives.", style = GType.bodySm, color = GColors.C2Muted)
                }
            }
        }
        SeccionC2("Al correr") {
            FilaInterruptor(Icons.Filled.Sensors, "Compartir en vivo al correr", "Tus seguidores ven tu posición; la zona de casa se oculta", checked = a.compartirEnVivo == true, onChange = { v ->
                guardar { it.copy(compartirEnVivo = v) }
                scopePriv.launch { contenedorPriv.consentimientos.registrar(com.gacelas.legal.TipoConsentimiento.UbicacionVisible, v) }
            }, colorIcono = TonoAjuste.menta)
            Divisor()
            FilaInterruptor(Icons.Filled.MyLocation, "Ubicación precisa", "GPS de alta precisión durante las carreras", checked = a.ubicacionPrecisa,
                onChange = { v -> guardar { it.copy(ubicacionPrecisa = v) } }, colorIcono = TonoAjuste.cielo)
            Divisor()
            FilaInterruptor(Icons.Filled.Leaderboard, "Aparecer en rankings", "Top semanal de distancia y altimetría de Loja", checked = a.aparecerRankings,
                onChange = { v -> guardar { it.copy(aparecerRankings = v) } }, colorIcono = TonoAjuste.ambar)
            Divisor()
            FilaInterruptor(Icons.Filled.MonitorHeart, "Ocultar datos biométricos", "Pulsaciones y cadencia fuera de los resúmenes públicos", checked = a.ocultarBiometricos,
                onChange = { v -> guardar { it.copy(ocultarBiometricos = v) } }, colorIcono = TonoAjuste.rosa)
            Divisor()
            FilaInterruptor(Icons.Filled.Shield, "Alertas de zona", "Avisa a menos de 200 m de un reporte de inseguridad reciente", checked = a.alertasZona,
                onChange = { v -> guardar { it.copy(alertasZona = v) } }, colorIcono = TonoAjuste.indigo)
        }
        com.gacelas.seguridad.ContactosEmergenciaC2(a.contactosEmergencia) { lista -> guardar { it.copy(contactosEmergencia = lista) } }
        com.gacelas.legal.SeccionConsentimientos(onLegal, onCuentaEliminada)
    }
}

/** Ejemplo de cómo se ve un aviso de Gacelas en el teléfono. */
@Composable
private fun EjemploAviso() {
    val forma = RoundedCornerShape(18.dp)
    Row(
        Modifier.fillMaxWidth().clip(forma).background(GColors.C2Card).border(1.dp, GColors.TextPrimary.copy(alpha = 0.08f), forma)
            .padding(14.dp).testTag("ejemplo-aviso"),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        androidx.compose.foundation.layout.Box(
            Modifier.size(38.dp).clip(RoundedCornerShape(10.dp))
                .background(androidx.compose.ui.graphics.Brush.linearGradient(listOf(GColors.C2Morado, androidx.compose.ui.graphics.Color(0xFFD946EF)))),
            contentAlignment = Alignment.Center,
        ) { Icon(Icons.Filled.Sensors, contentDescription = null, tint = androidx.compose.ui.graphics.Color.White) }
        Column(Modifier.weight(1f).padding(start = 12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("GACELAS", style = GType.labelMd, color = GColors.C2Muted, modifier = Modifier.weight(1f))
                Text("ahora", style = GType.bodySm, color = GColors.C2Muted)
            }
            Text("Ana está corriendo en vivo", style = GType.labelLg, color = GColors.TextPrimary)
            Text("5,2 km por el Parque Jipiro · Toca para seguirla", style = GType.bodySm, color = GColors.C2Muted)
        }
    }
}

@Composable
fun ConfiguracionNotificacionesScreen(onAtras: () -> Unit) {
    val a by ajustesState()
    val g = guardarAjuste()
    val sistema by com.gacelas.core.notificaciones.notificacionesPermitidasState()
    val activar = com.gacelas.core.notificaciones.rememberActivarNotificaciones()
    PantallaConEncabezado("Notificaciones", onAtras) {
        EjemploAviso()
        SeccionC2("En este teléfono") {
            // Refleja el estado REAL de Android (permiso + canal), no un ajuste guardado.
            FilaInterruptor(Icons.Filled.Notifications, "Notificaciones de Gacelas",
                if (sistema) "Activadas en Android" else "Bloqueadas en Android: no verás la carrera en la barra",
                checked = sistema, onChange = { activar() }, colorIcono = TonoAjuste.violeta)
        }
        if (!sistema) com.gacelas.core.notificaciones.AvisoNotificacionesBloqueadas(
            "Android tiene bloqueadas las notificaciones de Gacelas. Actívalas para ver el tiempo y la distancia de tu carrera y los avisos de la comunidad.",
            activar,
        )
        SeccionC2("Avisos de la comunidad") {
            FilaInterruptor(Icons.Filled.Sensors, "Amigos en vivo", "Cuando alguien te comparte su carrera", checked = a.notifEnVivo, onChange = { v -> g { it.copy(notifEnVivo = v) } }, colorIcono = TonoAjuste.menta)
            Divisor()
            FilaInterruptor(Icons.Filled.Favorite, "Me gusta", "Se agrupan para no llenarte de avisos", checked = a.notifLikes, onChange = { v -> g { it.copy(notifLikes = v) } }, colorIcono = TonoAjuste.rosa)
            Divisor()
            FilaInterruptor(Icons.AutoMirrored.Filled.Chat, "Comentarios", checked = a.notifComentarios, onChange = { v -> g { it.copy(notifComentarios = v) } }, colorIcono = TonoAjuste.cielo)
            Divisor()
            FilaInterruptor(Icons.Filled.PersonAdd, "Nuevos seguidores", checked = a.notifSeguidores, onChange = { v -> g { it.copy(notifSeguidores = v) } }, colorIcono = TonoAjuste.violeta)
            Divisor()
            FilaInterruptor(Icons.Filled.Event, "Eventos y clubes", "Salidas de tus grupos y carreras de Loja", checked = a.notifEventos, onChange = { v -> g { it.copy(notifEventos = v) } }, colorIcono = TonoAjuste.ambar)
        }
        SeccionC2("Por correo") {
            FilaInterruptor(Icons.Filled.Mail, "Resumen semanal", "Tu actividad de la semana, cada lunes", checked = a.notifEmail, onChange = { v -> g { it.copy(notifEmail = v) } }, colorIcono = TonoAjuste.gris)
        }
    }
}



/** Reto mensual y preferencias de alertas dentro de la bandeja de notificaciones (Stitch). */
@Composable
fun ExtraNotificaciones() {
    val a by ajustesState()
    val guardar = guardarAjuste()
    val carreras by com.gacelas.ui.carrerasState()
    val reto = remember(carreras) { com.gacelas.actividad.domain.reglas.EstadisticasPerfil.retoMes(carreras, System.currentTimeMillis()) }
    val pct = (reto.km / reto.metaKm).coerceIn(0.0, 1.0)
    EtiquetaGrupo("Esta semana")
    Tarjeta(modifier = Modifier.testTag("reto-notificacion")) {
        Text("Progreso de reto mensual", style = GType.titleMd, color = GColors.TextPrimary)
        Text(reto.titulo, style = GType.bodySm, color = GColors.TextSecondary)
        Row {
            Text("${decimalEs(reto.km)} de ${reto.metaKm.roundToInt()} km acumulados", style = GType.labelMd, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
            Text("${(pct * 100).roundToInt()}%", style = GType.labelMd, color = GColors.Primary500)
        }
        androidx.compose.material3.LinearProgressIndicator(progress = { pct.toFloat() }, modifier = Modifier.fillMaxWidth(), color = GColors.Primary, trackColor = GColors.SurfaceHigh)
        Text(
            if (reto.km >= reto.metaKm) "Reto completado. Buen trabajo." else "Cierra en ${reto.diasRestantes} días",
            style = GType.bodySm, color = GColors.TextSecondary, modifier = Modifier.testTag("aviso-reto"),
        )
    }
    EtiquetaGrupo("Preferencias de alertas")
    Tarjeta(padding = 0.dp) {
        FilaInterruptor(Icons.Filled.Event, "Eventos del club", "Quedadas en Jipiro, Vilcabamba y Zamora", a.notifEventos, { v -> guardar { it.copy(notifEventos = v) } })
        FilaInterruptor(Icons.Filled.Favorite, "Comentarios y aplausos", "Interacción social de compañeros de ruta", a.notifComentarios && a.notifLikes, { v -> guardar { it.copy(notifComentarios = v, notifLikes = v) } })
        FilaInterruptor(Icons.Filled.PersonAdd, "Nuevos seguidores", "Corredores que empiezan a seguirte", a.notifSeguidores, { v -> guardar { it.copy(notifSeguidores = v) } })
        FilaInterruptor(Icons.Filled.Sensors, "Corredores en vivo", "Aviso cuando alguien que sigues sale a correr", a.notifEnVivo, { v -> guardar { it.copy(notifEnVivo = v) } })
    }
}
