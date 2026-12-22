package com.gacelas.perfil

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

/** Piezas C2 de Perfil (Editar perfil, Tu corredor y Corredores), iguales a la web. */
internal val DegradadoC2 = Brush.linearGradient(listOf(GColors.C2Morado, Color(0xFFD946EF)))

/** Cabecera: boton atras de cristal, titulo en Anton y accion opcional (p. ej. Guardar). */
@Composable
internal fun CabeceraPerfilC2(titulo: String, onAtras: () -> Unit, accion: (@Composable () -> Unit)? = null) {
    Row(
        Modifier.fillMaxWidth().statusBarsPadding().padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier.size(44.dp).clip(CircleShape).background(GColors.TextPrimary.copy(alpha = 0.06f))
                .border(1.dp, GColors.TextPrimary.copy(alpha = 0.1f), CircleShape).clickable(onClick = onAtras)
                .semantics { contentDescription = "Volver"; role = Role.Button },
            contentAlignment = Alignment.Center,
        ) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null, tint = GColors.TextPrimary) }
        Spacer(Modifier.width(12.dp))
        Text(
            titulo.uppercase(), style = GType.headlineXl.copy(fontSize = 28.sp, lineHeight = 30.sp, fontStyle = FontStyle.Normal),
            color = GColors.TextPrimary, modifier = Modifier.weight(1f),
        )
        accion?.invoke()
    }
}

/** Boton blanco redondeado de la cabecera. */
@Composable
internal fun BotonBlancoC2(texto: String, onClick: () -> Unit, tag: String? = null) {
    Text(
        texto, style = GType.labelLg, color = Color.Black,
        modifier = Modifier.clip(CircleShape).background(Color.White).clickable(onClick = onClick)
            .padding(horizontal = 18.dp, vertical = 10.dp).then(if (tag != null) Modifier.testTag(tag) else Modifier),
    )
}

/** Titulo de seccion pequeño en violeta. */
@Composable
internal fun TituloC2(texto: String, modifier: Modifier = Modifier, derecha: String? = null) {
    Row(modifier.fillMaxWidth().padding(horizontal = 2.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(texto.uppercase(), style = GType.labelMd.copy(fontSize = 11.sp, letterSpacing = 1.5.sp), color = GColors.C2Violeta, modifier = Modifier.weight(1f))
        if (derecha != null) Text(derecha, style = GType.bodySm, color = GColors.C2Muted)
    }
}

/** Tarjeta oscura con borde fino. */
@Composable
internal fun TarjetaC2(modifier: Modifier = Modifier, padding: Int = 16, content: @Composable ColumnScope.() -> Unit) {
    Column(
        modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card)
            .border(1.dp, GColors.TextPrimary.copy(alpha = 0.08f), RoundedCornerShape(20.dp)).padding(padding.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp), content = content,
    )
}

/** Chip redondo seleccionable (mismo aspecto que pastilla-c2 de la web, sin mayusculas). */
@Composable
internal fun ChipC2(texto: String, activo: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    Text(
        texto, style = GType.labelLg, color = if (activo) GColors.TextPrimary else GColors.C2Muted,
        modifier = modifier.clip(CircleShape)
            .background(if (activo) GColors.C2Morado.copy(alpha = 0.28f) else GColors.C2S2)
            .border(1.dp, if (activo) GColors.C2Violeta else Color.Transparent, CircleShape)
            .clickable(onClick = onClick).semantics { selected = activo }
            .padding(horizontal = 14.dp, vertical = 9.dp),
    )
}

/** Circulo de color para elegir; blanco al elegirlo. */
@Composable
internal fun MuestraColor(color: Brush, activo: Boolean, descripcion: String, onClick: () -> Unit) {
    Box(
        Modifier.size(44.dp).clip(CircleShape).background(color)
            .border(3.dp, if (activo) Color.White else Color.Transparent, CircleShape)
            .clickable(onClick = onClick)
            .semantics { contentDescription = descripcion; selected = activo; role = Role.Button },
    )
}

/** Espacio vertical corto. */
@Composable
internal fun HuecoC2(alto: Int = 4) = Spacer(Modifier.height(alto.dp))

/** Cabecera de Corredores (sin accion). */
@Composable
internal fun CabeceraCorredores(onAtras: () -> Unit) = CabeceraPerfilC2("Corredores", onAtras)
