package com.gacelas.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

/** Estado de una imagen remota mientras se descarga. */
enum class EstadoImagen { Cargando, Lista, Error }

/**
 * Pinta una imagen remota a pantalla completa de su caja. La app Android la provee con Coil
 * (MainActivity); sin proveedor (tests, iOS) las portadas usan el respaldo neon.
 */
fun interface ImagenRemota {
    @Composable
    fun Pintar(url: String, modifier: Modifier, onEstado: (EstadoImagen) -> Unit)
}

val LocalImagenRemota = staticCompositionLocalOf<ImagenRemota?> { null }

/**
 * Portada de evento o club (paridad con apps/web/src/shared/ui/Portada.tsx): esqueleto mientras carga,
 * la foto con un velo abajo para leer el texto encima, y un respaldo neon con la inicial cuando no hay
 * foto o falla la descarga.
 */
@Composable
fun PortadaC2(
    url: String?,
    titulo: String,
    modifier: Modifier = Modifier,
    alto: Dp = 148.dp,
    forma: Shape = RoundedCornerShape(18.dp),
    /** Velo claro: degradado suave para que el texto sobre la foto se lea. */
    velo: Boolean = true,
    encima: @Composable BoxScope.() -> Unit = {},
) {
    val proveedor = LocalImagenRemota.current
    val conFoto = !url.isNullOrBlank() && proveedor != null
    var estado by remember(url, conFoto) { mutableStateOf(if (conFoto) EstadoImagen.Cargando else EstadoImagen.Error) }
    Box(
        modifier.fillMaxWidth().height(alto).clip(forma).background(GColors.C2S2)
            .semantics { contentDescription = "Portada de ${titulo}" }
            .testTag(if (estado == EstadoImagen.Error) "portada-neon" else "portada-foto"),
    ) {
        if (conFoto && estado != EstadoImagen.Error) proveedor!!.Pintar(url!!, Modifier.fillMaxSize()) { estado = it }
        when (estado) {
            EstadoImagen.Cargando -> BloqueEsqueleto(Modifier.fillMaxSize(), alto = alto, forma = forma)
            EstadoImagen.Error -> PortadaNeon(titulo, Modifier.fillMaxSize())
            EstadoImagen.Lista -> Unit
        }
        if (velo && estado != EstadoImagen.Cargando) {
            Box(
                Modifier.fillMaxSize().background(
                    Brush.verticalGradient(0f to Color.Transparent, 0.45f to Color.Transparent, 1f to Color(0xD90B0813)),
                ),
            )
        }
        encima()
    }
}

/** Respaldo sin foto: fondo ciruela con halos violeta y magenta, lineas de pista y la inicial. */
@Composable
fun PortadaNeon(titulo: String, modifier: Modifier = Modifier) {
    val violeta = Color(0xFFA855F7)
    val magenta = Color(0xFFEC4899)
    Box(modifier.background(Color(0xFF140D22)), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            drawCircle(Brush.radialGradient(listOf(violeta.copy(alpha = 0.55f), Color.Transparent), center = Offset(size.width * 0.2f, size.height * 0.15f), radius = size.maxDimension * 0.55f), radius = size.maxDimension, center = Offset(size.width * 0.2f, size.height * 0.15f))
            drawCircle(Brush.radialGradient(listOf(magenta.copy(alpha = 0.45f), Color.Transparent), center = Offset(size.width * 0.9f, size.height), radius = size.maxDimension * 0.5f), radius = size.maxDimension, center = Offset(size.width * 0.9f, size.height))
            val paso = size.height / 5f
            for (i in 1..4) {
                val y = paso * i
                drawLine(Color.White.copy(alpha = 0.06f), Offset(0f, y + size.width * 0.12f), Offset(size.width, y - size.width * 0.12f), strokeWidth = 2f)
            }
            drawRoundRect(
                Brush.linearGradient(listOf(violeta, magenta)), style = Stroke(width = 3f),
                topLeft = Offset(8f, 8f), size = androidx.compose.ui.geometry.Size(size.width - 16f, size.height - 16f),
                cornerRadius = androidx.compose.ui.geometry.CornerRadius(28f, 28f), alpha = 0.55f,
            )
        }
        Text(
            titulo.trim().take(1).uppercase().ifBlank { "R" },
            style = GType.headlineLg.copy(fontWeight = FontWeight.Black),
            color = Color.White.copy(alpha = 0.9f),
            modifier = Modifier.padding(8.dp),
        )
    }
}
