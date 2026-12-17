package com.gacelas.ui.intro

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.vector.PathParser

/** Paleta de marca (docs/MARCA.md). */
internal object Tinta {
    val Morado = Color(0xFF7B1FA2)
    val Violeta = Color(0xFFA855F7)
    val VioletaClaro = Color(0xFFC084FC)
    val Fondo = Color(0xFF0C1322)
}

internal fun trazo(d: String): Path = PathParser().parsePathString(d).toPath()

/** La R gacela con el ojo en hueco. */
internal val simbolo: Path by lazy { trazo(TRAZO_SIMBOLO).apply { fillType = PathFillType.EvenOdd } }

/** U, N, C, I, T, Y en las coordenadas del logotipo. */
internal val letras: List<Path> by lazy { TRAZOS_LETRAS.map(::trazo) }
