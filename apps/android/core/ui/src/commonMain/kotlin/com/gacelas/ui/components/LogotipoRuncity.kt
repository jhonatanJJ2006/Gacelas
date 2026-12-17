package com.gacelas.ui.components

import com.gacelas.ui.theme.GColors
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.gacelas.ui.intro.LOGO_ALTO
import com.gacelas.ui.intro.LOGO_ANCHO
import com.gacelas.ui.intro.Tinta
import com.gacelas.ui.intro.letras
import com.gacelas.ui.intro.simbolo

/**
 * Logotipo RUNCITY (docs/MARCA.md): la R es la cabeza de la gacela. [alto] incluye los cuernos; las
 * letras miden unos dos tercios. Sigue el modo claro u oscuro, salvo [sobreOscuro] (fondos siempre oscuros).
 */
@Composable
fun LogotipoRuncity(alto: Dp, modifier: Modifier = Modifier, sobreOscuro: Boolean = false) {
    val colorR = if (sobreOscuro) Tinta.VioletaClaro else GColors.C2Violeta
    val colorLetras = if (sobreOscuro) Color.White else GColors.TextPrimary
    Canvas(modifier.size(alto * (LOGO_ANCHO / LOGO_ALTO), alto).semantics { contentDescription = "Runcity" }) {
        val k = size.height / LOGO_ALTO
        withTransform({ scale(k, k, Offset.Zero) }) {
            drawPath(simbolo, colorR)
            letras.forEach { drawPath(it, colorLetras) }
        }
    }
}

/** Logotipo con un subtitulo opcional. */
@Composable
fun MarcaGacelasA(
    tam: Dp = 44.dp,
    subtitulo: String? = "LOJA, ECUADOR",
    modifier: Modifier = Modifier,
    tamTexto: Float = 20f,
) {
    Column(modifier, verticalArrangement = Arrangement.spacedBy(3.dp)) {
        LogotipoRuncity(tam)
        if (subtitulo != null) Text(subtitulo, style = TextStyle(fontSize = (tamTexto * .45f).sp, fontWeight = FontWeight.SemiBold, letterSpacing = .14.em), color = GColors.C2Violeta)
    }
}
