package com.gacelas.comunidad.presentation.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarToday
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Straighten
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.ui.components.CapaHojaC2
import com.gacelas.ui.components.HojaC2
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.launch

/** Degradado de los botones principales de la inscripcion (igual que la web). */
private val DegradadoInscripcion = Brush.horizontalGradient(listOf(Color(0xFFA855F7), Color(0xFFD946EF)))

/** Boton principal de la inscripcion: degradado violeta a fucsia, esquinas de 18 dp. */
@Composable
fun BotonInscripcion(
    texto: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icono: ImageVector? = null,
    enabled: Boolean = true,
    cargando: Boolean = false,
) {
    val forma = RoundedCornerShape(18.dp)
    Row(
        modifier.fillMaxWidth().heightIn(min = 52.dp).clip(forma)
            .background(if (enabled) DegradadoInscripcion else Brush.horizontalGradient(listOf(GColors.C2S2, GColors.C2S2)))
            .clickable(enabled = enabled && !cargando, onClick = onClick).padding(horizontal = 16.dp),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        if (cargando) CircularProgressIndicator(Modifier.size(20.dp), color = Color.White, strokeWidth = 2.dp)
        else {
            if (icono != null) { Icon(icono, null, tint = Color.White); Spacer(Modifier.width(8.dp)) }
            Text(texto, style = GType.labelLg.copy(fontWeight = FontWeight.Black), color = if (enabled) Color.White else GColors.C2Muted)
        }
    }
}

/** Estado que muestra el pase. */
enum class EstadoPase(val texto: String) { Inscrito("Inscrito"), Espera("En lista de espera"), Revision("En revisión"), Rechazado("Pago rechazado") }

/** Pase del evento: portada, chip de estado, numero en la esquina y fecha, salida y distancia. */
@Composable
fun PaseEvento(
    e: Evento, trazo: TrazoEvento?, estado: EstadoPase, esquina: String, linea1: String, linea2: String,
    modifier: Modifier = Modifier,
) {
    val color = when (estado) {
        EstadoPase.Inscrito -> GColors.C2Menta
        EstadoPase.Espera -> GColors.Alerta
        EstadoPase.Revision -> GColors.C2Violeta
        EstadoPase.Rechazado -> GColors.C2Peligro
    }
    Column(
        modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(GColors.C2Card)
            .border(1.dp, color.copy(alpha = 0.45f), RoundedCornerShape(22.dp))
            .semantics { stateDescription = estado.texto }.testTag("pase-evento"),
    ) {
        FondoEvento(e, trazo, 150.dp, forma = RoundedCornerShape(0.dp)) {
            Row(Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(
                    estado.texto, style = GType.labelMd.copy(fontWeight = FontWeight.Black), color = GColors.SobreVioleta,
                    modifier = Modifier.clip(RoundedCornerShape(10.dp)).background(color).padding(horizontal = 10.dp, vertical = 4.dp).testTag("estado-pase"),
                )
                Spacer(Modifier.weight(1f))
                Text(esquina, style = GType.titleMd.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic), color = Color.White)
            }
            Text(
                e.titulo.uppercase(), style = GType.headlineSm.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic), color = Color.White,
                maxLines = 2, modifier = Modifier.align(Alignment.BottomStart).padding(12.dp),
            )
        }
        Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("Fecha" to e.fecha, "Salida" to e.hora, "Distancia" to "${e.distanciaKm} km").forEach { (t, v) ->
                Column(Modifier.weight(1f)) {
                    Text(t.uppercase(), style = GType.labelMd, color = GColors.C2Muted)
                    Text(v, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 1)
                }
            }
        }
        // Linea punteada del talon del pase.
        Box(Modifier.fillMaxWidth().padding(horizontal = 14.dp).height(1.dp).background(GColors.C2Linea))
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(linea1, style = GType.bodySm, color = GColors.TextPrimary)
            Text(linea2, style = GType.bodySm, color = GColors.C2Muted)
        }
    }
}

/** Resultado de inscribirse: lista de espera (con el puesto si se conoce) o lugar confirmado. */
data class ResultadoInscripcion(val espera: Boolean = false, val puesto: Int? = null)

@Composable
private fun FilaDato(icono: ImageVector, titulo: String, detalle: String, accion: (@Composable () -> Unit)? = null) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(36.dp).clip(RoundedCornerShape(12.dp)).background(GColors.C2Morado.copy(alpha = 0.18f)), contentAlignment = Alignment.Center) {
            Icon(icono, null, tint = GColors.C2Violeta, modifier = Modifier.size(18.dp))
        }
        Column(Modifier.weight(1f).padding(start = 12.dp)) {
            Text(titulo, style = GType.labelLg, color = GColors.TextPrimary)
            Text(detalle, style = GType.bodySm, color = GColors.C2Muted)
        }
        accion?.invoke()
    }
}

/**
 * Inscripcion a un evento gratis: hoja "Confirma tu lugar" (cuando, donde, distancia y cupos) y,
 * al confirmar, el pase "¡Estás dentro!" (o la lista de espera si ya no habia cupo).
 */
@Composable
fun HojaInscripcion(
    e: Evento,
    trazo: TrazoEvento?,
    inscritos: Int,
    onCerrar: () -> Unit,
    onConfirmar: suspend () -> ResultadoInscripcion,
    onCompartir: (String) -> Unit,
    onVerEvento: (() -> Unit)? = null,
    /** Minutos estimados al ritmo del usuario; null sin carreras. */
    minutos: Int? = null,
) {
    val scope = rememberCoroutineScope()
    var enviando by remember(e.id) { mutableStateOf(false) }
    var listo by remember(e.id) { mutableStateOf<Pair<ResultadoInscripcion, Int>?>(null) }
    val lleno = e.cupo != null && inscritos >= e.cupo!!
    val resultado = listo
    if (resultado != null) {
        PaseListo(e, trazo, resultado.first, resultado.second, onCerrar, onCompartir, onVerEvento)
        return
    }
    HojaC2(onCerrar, Modifier.testTag("inscripcion-confirmar")) {
        Column(Modifier.verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).navigationBarsPadding().padding(bottom = 16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Text("Confirma tu lugar", style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = GColors.TextPrimary)
            Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
                FondoEvento(e, trazo, 60.dp, Modifier.width(60.dp), forma = RoundedCornerShape(14.dp), velo = false)
                Column(Modifier.weight(1f).padding(start = 12.dp)) {
                    Text(e.titulo, style = GType.titleMd.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, maxLines = 2)
                    Text("${e.fecha} · ${e.hora}", style = GType.bodySm, color = GColors.C2Muted, maxLines = 1)
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.padding(top = 4.dp)) { ChipTipo(e.tipo); ChipPrecio(e) }
                }
            }
            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).padding(14.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("LO QUE NECESITAS SABER", style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = GColors.C2Muted)
                FilaDato(Icons.Filled.CalendarToday, "${e.fecha} · ${e.hora}", "Llega 30 min antes de la salida")
                val abrir = LocalUriHandler.current
                FilaDato(Icons.Filled.LocationOn, e.ubicacion, "Loja, Ecuador") {
                    androidx.compose.material3.TextButton(onClick = { runCatching { abrir.openUri(enlaceComoLlegar(e.ubicacion + ", Loja")) } }) {
                        Text("Cómo llegar", color = GColors.C2Violeta)
                    }
                }
                FilaDato(Icons.Filled.Straighten, "${e.distanciaKm} km", minutos?.let { "Unos $it min a tu ritmo" } ?: "Distancia del recorrido")
            }
            if (e.cupo != null) {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(GColors.C2Card).padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row {
                        Text("Cupos", style = GType.labelLg, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
                        Text(
                            if (lleno) "Lleno" else "Quedan ${e.cupo!! - inscritos} de ${e.cupo}",
                            style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = if (lleno) GColors.Alerta else GColors.C2Menta,
                        )
                    }
                    BarraCupo(minOf(inscritos, e.cupo!!), e.cupo, e.tipo, alto = 6.dp)
                }
            }
            BotonInscripcion(
                if (lleno) "Unirme a la lista de espera" else "Confirmar inscripción",
                {
                    val numero = inscritos + 1
                    enviando = true
                    scope.launch {
                        val r = runCatching { onConfirmar() }
                        enviando = false
                        r.onSuccess { listo = it to numero }
                    }
                },
                Modifier.testTag("confirmar-inscripcion"),
                icono = Icons.Filled.CheckCircle, cargando = enviando,
            )
            Text("Gratis · Puedes cancelar desde el evento", style = GType.bodySm, color = GColors.C2Muted, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        }
    }
}

/** Pantalla "¡Estás dentro!" o "Estás en la lista de espera" con el pase y para compartirlo. */
@Composable
private fun PaseListo(
    e: Evento, trazo: TrazoEvento?, r: ResultadoInscripcion, numero: Int,
    onCerrar: () -> Unit, onCompartir: (String) -> Unit, onVerEvento: (() -> Unit)?,
) {
    CapaHojaC2(onCerrar) {
        Column(
            Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo)
                .background(Brush.radialGradient(listOf(GColors.C2Morado.copy(alpha = 0.35f), Color.Transparent), radius = 900f))
                .statusBarsPadding().navigationBarsPadding().verticalScroll(rememberScrollState()).padding(20.dp)
                .testTag("inscripcion-lista"),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                IconButton(onClick = onCerrar, modifier = Modifier.clip(CircleShape).background(GColors.C2S2)) {
                    Icon(Icons.Filled.Close, "Cerrar", tint = GColors.TextPrimary)
                }
            }
            Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    if (r.espera) "EN LISTA DE ESPERA" else "¡ESTÁS DENTRO!",
                    style = GType.headlineLg.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic, fontSize = 34.sp), color = GColors.TextPrimary,
                    textAlign = TextAlign.Center,
                )
                Text(
                    if (r.espera) r.puesto?.let { "El evento está lleno. Tu puesto en la lista es el $it." } ?: "El evento está lleno. Te avisamos si se libera un lugar."
                    else "Tu lugar está guardado. Nos vemos en la salida.",
                    style = GType.bodyMd, color = GColors.C2Muted, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 6.dp),
                )
            }
            PaseEvento(
                e, trazo, if (r.espera) EstadoPase.Espera else EstadoPase.Inscrito,
                if (r.espera) r.puesto?.let { "#$it en espera" } ?: "En espera" else "#$numero",
                "${e.ubicacion} · llega 30 min antes", "Lo encuentras siempre en Mis eventos",
            )
            Spacer(Modifier.weight(1f, fill = false))
            BotonInscripcion(
                "Compartir mi inscripción",
                { onCompartir("Me inscribí a ${e.titulo}: ${e.fecha}, ${e.hora} en ${e.ubicacion}. ¿Vienes?") },
                icono = Icons.Filled.Share,
            )
            if (onVerEvento != null) {
                Text(
                    "Ver el evento", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary, textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(26.dp)).background(GColors.C2S2).clickable { onCerrar(); onVerEvento() }.padding(14.dp),
                )
            }
        }
    }
}
