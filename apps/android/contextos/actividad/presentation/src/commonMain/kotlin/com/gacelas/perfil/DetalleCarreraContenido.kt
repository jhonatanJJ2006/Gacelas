package com.gacelas.perfil

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.gacelas.actividad.domain.modelo.Carrera
import com.gacelas.tracking.Unidades
import com.gacelas.tracking.formatearMs
import com.gacelas.tracking.formatearRitmo
import com.gacelas.ui.components.BotonSecundario
import com.gacelas.ui.components.EncabezadoAtras
import com.gacelas.ui.components.Metrica
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

/**
 * Detalle de una carrera guardada (compartido Android/iOS). [fecha] ya formateada ("lunes 12 de
 * octubre, 18:30"); [mapa] dibuja el recorrido (MapLibre en Android); [onEliminar] tras confirmar.
 */
@Composable
fun DetalleCarreraContenido(
    c: Carrera?, fecha: String, m: Boolean, onAtras: () -> Unit, onEliminar: () -> Unit,
    onExportarTcx: ((Carrera) -> Unit)? = null,
    /** Todas las carreras del usuario, para "Frente a tu promedio". */
    todas: List<Carrera> = emptyList(),
    mapa: @Composable (Carrera) -> Unit,
) {
    var confirmar by remember { mutableStateOf(false) }
    Column(Modifier.fillMaxSize().background(com.gacelas.ui.components.Tablero.Fondo).testTag("detalle-carrera")) {
        EncabezadoAtras(c?.titulo ?: "Carrera", onAtras)
        if (c == null) {
            Text("Esta carrera ya no está.", style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.padding(16.dp))
            return
        }
        Column(Modifier.verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Text(fecha, style = GType.bodyMd, color = GColors.TextSecondary)
            if (c.puntos.size >= 2) {
                mapa(c)
            }
            // Cifras en 2x2 (paridad con la web, #276).
            val cifras = listOf(
                Triple(Unidades.texto(c.distanciaKm, m), Unidades.etiquetaDistancia(m), GColors.Primary500),
                Triple(formatearMs(c.segundos), "Tiempo", GColors.TextPrimary),
                Triple(formatearRitmo(Unidades.ritmo(c.ritmoSegKm, m)), Unidades.etiquetaRitmo(m), GColors.TextPrimary),
                Triple("${c.desnivelM} m", "Desnivel", GColors.TextPrimary),
            )
            Column(Modifier.testTag("cifras-carrera"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                cifras.chunked(2).forEach { fila ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        fila.forEach { (v, e, color) ->
                            Tarjeta(Modifier.weight(1f)) { Metrica(v, e, color = color) }
                        }
                    }
                }
            }
            com.gacelas.actividad.domain.reglas.Comparativa.conPromedio(c, todas)?.let { filas ->
                Tarjeta(Modifier.testTag("frente-promedio")) {
                    Text("Frente a tu promedio", style = GType.titleMd, color = GColors.TextPrimary)
                    Text("Comparada con tus últimas carreras", style = GType.bodySm, color = GColors.TextSecondary)
                    filas.forEach { f ->
                        val (nombre, valor, prom) = when (f.clave) {
                            com.gacelas.actividad.domain.reglas.FilaComparativa.Clave.Distancia -> Triple("Distancia", Unidades.texto(f.valor, m), Unidades.texto(f.promedio, m))
                            com.gacelas.actividad.domain.reglas.FilaComparativa.Clave.Ritmo -> Triple("Ritmo", formatearRitmo(Unidades.ritmo(f.valor.toInt(), m)), formatearRitmo(Unidades.ritmo(f.promedio.toInt(), m)))
                            com.gacelas.actividad.domain.reglas.FilaComparativa.Clave.Desnivel -> Triple("Desnivel", "${f.valor.toInt()} m", "${f.promedio.toInt()} m")
                        }
                        Row(Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
                            Column(Modifier.weight(1f)) {
                                Text(nombre, style = GType.bodyMd, color = GColors.TextPrimary)
                                Text("Hoy ${valor} · promedio ${prom}", style = GType.bodySm, color = GColors.TextSecondary)
                            }
                            Text(
                                (if (f.mejora > 0) "+" else "") + f.mejora + "%", style = GType.labelLg,
                                color = if (f.mejora > 0) GColors.C2Menta else if (f.mejora < 0) GColors.Rosa else GColors.TextSecondary,
                            )
                        }
                    }
                }
            }
            GraficoRitmo(c.parciales)
            GraficoElevacion(c.puntos)
            if (onExportarTcx != null && c.puntos.isNotEmpty()) {
                BotonSecundario("Descargar TCX", { onExportarTcx(c) }, Modifier.fillMaxWidth().testTag("descargar-tcx"))
            }
            if (c.parciales.isNotEmpty()) Tarjeta {
                Text("Parciales", style = GType.titleMd, color = GColors.TextPrimary)
                c.parciales.forEach { p ->
                    Row(Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
                        Text(if (p.manual) "Vuelta ${p.numero}" else "Km ${p.numero}", style = GType.bodyMd, color = GColors.TextSecondary, modifier = Modifier.weight(1f))
                        Text(formatearMs(p.segundos), style = GType.labelLg, color = GColors.TextPrimary)
                    }
                }
            }
            if (c.nota.isNotBlank()) Tarjeta { Text(c.nota, style = GType.bodyMd, color = GColors.TextPrimary) }
            Text(if (c.publica) "Pública" else "Privada", style = GType.bodySm, color = GColors.TextSecondary)
            BotonSecundario("Eliminar carrera", { confirmar = true }, Modifier.fillMaxWidth(), color = GColors.Danger)
        }
    }
    if (confirmar) com.gacelas.ui.components.DialogoC2(
        onDismissRequest = { confirmar = false },
        title = { Text("¿Eliminar esta carrera?") },
        text = { Text("Se quita de tu historial y de tu cuenta. No se puede deshacer.") },
        confirmButton = { com.gacelas.ui.components.BotonModalC2("Eliminar", { confirmar = false; onEliminar() }, peligro = true) },
        dismissButton = { com.gacelas.ui.components.BotonModalC2("Cancelar", { confirmar = false }, secundario = true) },
    )
}
