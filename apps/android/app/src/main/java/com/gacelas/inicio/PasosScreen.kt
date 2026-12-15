package com.gacelas.inicio

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.DirectionsWalk
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Info
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.gacelas.actividad.domain.reglas.DiaPasos
import com.gacelas.actividad.domain.reglas.PasosDiarios
import com.gacelas.core.sensores.pasosState
import com.gacelas.shared.Fechas
import com.gacelas.ui.components.AnilloC2
import com.gacelas.ui.components.CeldaTablero
import com.gacelas.ui.components.CifraTablero
import com.gacelas.ui.components.EncabezadoAtras
import com.gacelas.ui.components.EstadoVacioC2
import com.gacelas.ui.components.Pantalla
import com.gacelas.ui.components.Tarjeta
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

private val DIAS_CORTOS = listOf("L", "M", "X", "J", "V", "S", "D")
private val DIAS_LARGOS = listOf("Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo")
private val MESES = listOf("ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic")

/** "Pasos": detalle de los pasos de hoy, la semana y los ultimos dias, contados con el sensor del telefono. */
@Composable
fun PasosScreen(onAtras: () -> Unit) {
    val estado = pasosState()
    Column(Modifier.background(com.gacelas.ui.components.Tablero.Fondo)) {
        EncabezadoAtras("Pasos", onAtras)
        Pantalla(padding = PaddingValues(16.dp)) {
            when {
                estado == null -> Tarjeta(modifier = Modifier.testTag("pasos-sin-sensor")) {
                    EstadoVacioC2(
                        Icons.AutoMirrored.Filled.DirectionsWalk, "Sin contador de pasos",
                        "Este teléfono no tiene sensor de pasos, así que Gacelas no puede contarlos.", compacto = true,
                    )
                }
                estado.registro == null -> Tarjeta(modifier = Modifier.testTag("pasos-sin-permiso")) {
                    EstadoVacioC2(
                        Icons.AutoMirrored.Filled.DirectionsWalk, "Activa el conteo de pasos",
                        "Gacelas usa el sensor del teléfono para contar tus pasos del día. Solo necesita el permiso de actividad física.",
                        accion = "Activar", onAccion = estado.activar, iconoAccion = null, compacto = true,
                    )
                }
                else -> DetallePasos(estado.registro)
            }
        }
    }
}

@Composable
private fun DetallePasos(r: com.gacelas.actividad.domain.reglas.RegistroPasos) {
    val ahora = remember { System.currentTimeMillis() }
    val meta = PasosDiarios.META
    val hoy = PasosDiarios.hoy(r, ahora)
    val semana = PasosDiarios.semana(r, ahora)
    val diaHoy = Fechas.diaSemana(ahora)
    val resumen = PasosDiarios.resumenSemana(r, ahora, meta)
    val dias = PasosDiarios.ultimosDias(r, ahora)

    // Hoy: anillo grande con la meta.
    Tarjeta(modifier = Modifier.testTag("pasos-hoy-detalle")) {
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
            val p = (hoy.toFloat() / meta).coerceIn(0f, 1f)
            AnilloC2(p, tamano = 190.dp, grosor = 16.dp, color = GColors.C2Menta) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(Icons.AutoMirrored.Filled.DirectionsWalk, null, tint = GColors.C2Menta, modifier = Modifier.size(22.dp))
                    CifraTablero(PasosDiarios.texto(hoy), tamano = 40, tag = "pasos-detalle-hoy")
                    Text("de ${PasosDiarios.texto(meta)}", style = GType.bodySm, color = GColors.C2Muted)
                }
            }
            Text(
                if (hoy >= meta) "Meta del día cumplida" else "Te faltan ${PasosDiarios.texto(meta - hoy)} pasos para la meta",
                style = GType.titleMd, color = GColors.TextPrimary, textAlign = TextAlign.Center,
            )
        }
    }

    // Esta semana: cuatro cifras.
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        CeldaTablero("Total semana", PasosDiarios.texto(resumen.total), Modifier.weight(1f), color = GColors.C2Menta, tamano = 20, tag = "pasos-total-semana")
        CeldaTablero("Promedio diario", PasosDiarios.texto(resumen.promedio), Modifier.weight(1f), tamano = 20)
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        CeldaTablero(
            "Mejor día", resumen.mejor?.let { PasosDiarios.texto(it.pasos) } ?: "—", Modifier.weight(1f), tamano = 20,
            extra = resumen.mejor?.let { DIAS_LARGOS[Fechas.diaSemana(it.inicioMs)] },
        )
        CeldaTablero("Días con meta", "${resumen.diasMeta}", Modifier.weight(1f), unidad = "de ${diaHoy + 1}", tamano = 20)
    }

    // Grafico de la semana, de lunes a domingo.
    Tarjeta(modifier = Modifier.testTag("pasos-grafico")) {
        Text("Esta semana", style = GType.titleMd, color = GColors.TextPrimary)
        val tope = maxOf(meta, semana.maxOrNull() ?: 0).coerceAtLeast(1)
        Row(Modifier.fillMaxWidth().height(150.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.Bottom) {
            semana.forEachIndexed { i, v ->
                Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    if (v > 0) Text(miles(v), style = GType.labelMd, color = if (i == diaHoy) GColors.C2Menta else GColors.C2Muted, maxLines = 1)
                    Box(
                        Modifier.fillMaxWidth().height((110f * v / tope).coerceAtLeast(4f).dp).clip(RoundedCornerShape(6.dp))
                            .background(
                                when {
                                    i == diaHoy -> GColors.C2Menta
                                    v >= meta -> GColors.C2Menta.copy(alpha = 0.6f)
                                    i < diaHoy -> GColors.TextPrimary.copy(alpha = 0.3f)
                                    else -> GColors.TextPrimary.copy(alpha = 0.08f)
                                },
                            )
                            .semantics { contentDescription = "${DIAS_LARGOS[i]}: ${PasosDiarios.texto(v)} pasos" },
                    )
                    Text(DIAS_CORTOS[i], style = GType.labelMd.copy(fontWeight = if (i == diaHoy) FontWeight.Black else FontWeight.SemiBold), color = if (i == diaHoy) GColors.TextPrimary else GColors.C2Muted)
                }
            }
        }
    }

    // Ultimos dias, de hoy hacia atras.
    Tarjeta(modifier = Modifier.testTag("pasos-historial")) {
        Text("Últimos días", style = GType.titleMd, color = GColors.TextPrimary)
        dias.forEachIndexed { i, d -> FilaDiaPasos(d, i == 0, meta) }
    }

    Row(verticalAlignment = Alignment.Top, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Icon(Icons.Filled.Info, null, tint = GColors.C2Muted, modifier = Modifier.size(16.dp))
        Text(
            "Los pasos los cuenta el sensor del teléfono, incluso con Gacelas cerrada, y el conteo vuelve a cero a medianoche.",
            style = GType.bodySm, color = GColors.C2Muted,
        )
    }
}

@Composable
private fun FilaDiaPasos(d: DiaPasos, esHoy: Boolean, meta: Int) {
    val f = Fechas.fecha(d.inicioMs)
    val nombre = if (esHoy) "Hoy" else "${DIAS_LARGOS[Fechas.diaSemana(d.inicioMs)]} ${f.dayOfMonth} ${MESES[f.monthNumber - 1]}"
    Row(Modifier.fillMaxWidth().testTag("pasos-dia-${d.clave}"), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Icon(
            if (d.pasos >= meta) Icons.Filled.CheckCircle else Icons.AutoMirrored.Filled.DirectionsWalk, null,
            tint = if (d.pasos >= meta) GColors.C2Menta else GColors.C2Muted, modifier = Modifier.size(18.dp),
        )
        Text(nombre, style = GType.bodyMd, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
        Text(PasosDiarios.texto(d.pasos), style = GType.labelLg, color = if (d.pasos >= meta) GColors.C2Menta else GColors.TextPrimary)
    }
}

/** "12,4k" para que las cifras quepan sobre las barras. */
private fun miles(v: Int): String = if (v < 1000) "$v" else {
    val d = (v + 50) / 100
    "${d / 10}" + (if (d % 10 != 0) ",${d % 10}" else "") + "k"
}
