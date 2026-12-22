package com.gacelas.ajustes

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.gacelas.ui.movimiento.entradaEscalonada

/** Colores de los iconos de cada opcion (los mismos que en la web y en los avisos). */
object TonoAjuste {
    val violeta: Color get() = GColors.C2Violeta
    val menta: Color get() = GColors.C2Menta
    val cielo: Color get() = GColors.C2Cielo
    val ambar: Color get() = GColors.Alerta
    val rosa: Color get() = GColors.Rosa
    val indigo = Color(0xFF818CF8)
    val gris: Color get() = GColors.C2Muted
}

/** Cabecera C2: boton atras redondo y titulo grande en mayusculas visuales (Anton). */
@Composable
fun CabeceraC2(titulo: String, onAtras: () -> Unit, accion: (@Composable () -> Unit)? = null) {
    Row(
        Modifier.fillMaxWidth().statusBarsPadding().height(64.dp).padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        IconButton(
            onClick = onAtras,
            modifier = Modifier.size(44.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.3f))
                .border(1.dp, GColors.TextPrimary.copy(alpha = 0.15f), CircleShape),
        ) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Atrás", tint = GColors.TextPrimary) }
        Text(
            titulo, style = GType.headlineXl.copy(fontSize = 26.sp, lineHeight = 28.sp, fontStyle = FontStyle.Normal),
            color = GColors.TextPrimary, maxLines = 1, modifier = Modifier.weight(1f).padding(start = 12.dp),
        )
        accion?.invoke()
    }
}

/** Seccion de ajustes: etiqueta violeta en mayusculas y tarjeta redondeada con filas separadas. */
@Composable
fun SeccionC2(titulo: String, detalle: String? = null, modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    // Cada seccion de ajustes entra con un fundido y una subida corta.
    Column(modifier.entradaEscalonada().fillMaxWidth()) {
        Row(Modifier.fillMaxWidth().padding(start = 4.dp, end = 4.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(titulo.uppercase(), style = GType.labelMd.copy(fontSize = 11.sp, letterSpacing = 1.5.sp), color = GColors.C2Violeta, modifier = Modifier.weight(1f))
            if (detalle != null) Text(detalle, style = GType.bodySm, color = GColors.C2Muted)
        }
        Column(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card)
                .border(1.dp, GColors.TextPrimary.copy(alpha = 0.08f), RoundedCornerShape(20.dp)),
            content = content,
        )
    }
}

@Composable
fun DivisorC2() = HorizontalDivider(Modifier.padding(start = 62.dp), color = GColors.TextPrimary.copy(alpha = 0.06f))

/** Dos o mas opciones en una pastilla redonda (km/mi, 3D/2D). */
@Composable
fun SegmentadoC2(opciones: List<String>, activa: Int, onElegir: (Int) -> Unit, tag: String? = null, modifier: Modifier = Modifier) {
    Row(
        modifier.clip(CircleShape).background(GColors.C2S2).border(1.dp, GColors.TextPrimary.copy(alpha = 0.08f), CircleShape).padding(2.dp)
            .let { if (tag != null) it.testTag(tag) else it },
    ) {
        opciones.forEachIndexed { i, t ->
            val activo = i == activa
            Text(
                t, style = GType.labelMd, textAlign = TextAlign.Center,
                color = if (activo) GColors.C2Bg else GColors.C2Muted,
                modifier = Modifier.clip(CircleShape).background(if (activo) GColors.TextPrimary else Color.Transparent)
                    .semantics { selected = activo }
                    .clickable { onElegir(i) }.widthIn(min = 40.dp).padding(horizontal = 12.dp, vertical = 6.dp),
            )
        }
    }
}

/** Menos / valor / mas con botones redondos. */
@Composable
fun PasoC2(texto: String, tag: String, etiquetaMenos: String, etiquetaMas: String, menos: () -> Unit, mas: () -> Unit, grande: Boolean = false) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        BotonRedondoPaso(Icons.Filled.Remove, etiquetaMenos, menos)
        Box(Modifier.widthIn(min = if (grande) 28.dp else 64.dp), contentAlignment = Alignment.Center) {
            Text(
                texto,
                style = if (grande) GType.headlineXl.copy(fontSize = 24.sp, fontStyle = FontStyle.Normal) else GType.labelMd,
                color = GColors.TextPrimary, modifier = Modifier.testTag(tag),
            )
        }
        BotonRedondoPaso(Icons.Filled.Add, etiquetaMas, mas)
    }
}

@Composable
private fun BotonRedondoPaso(icono: androidx.compose.ui.graphics.vector.ImageVector, etiqueta: String, onClick: () -> Unit) {
    IconButton(onClick = onClick, modifier = Modifier.size(36.dp).clip(CircleShape).background(GColors.C2S2)) {
        Icon(icono, etiqueta, tint = GColors.TextPrimary, modifier = Modifier.size(18.dp))
    }
}
