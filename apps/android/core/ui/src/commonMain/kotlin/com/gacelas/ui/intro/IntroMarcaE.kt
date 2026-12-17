package com.gacelas.ui.intro

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Matrix
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import com.gacelas.ui.theme.Inter
import com.gacelas.ui.intro.LineaTiempoIntroE as E

/**
 * Intro de marca (ver [LineaTiempoIntroE]) con UN solo reloj: un bucle de withFrameNanos lleva t de 0 a 3,0 s en un
 * estado de punto flotante que solo lee la fase de dibujo (no recompone por cuadro). Al llegar a
 * 3,0 s llama [alTerminar] una vez (el reloj empieza cuando [activa] es true). Sirve en Android e iOS (commonMain).
 */
@Composable
fun IntroMarcaEAnimada(
    modifier: Modifier = Modifier,
    activa: Boolean = true,
    alTerminar: () -> Unit = {},
) {
    val t = remember { mutableFloatStateOf(0f) }
    val fin = rememberUpdatedState(alTerminar)
    // [activa] permite al anfitrion arrancar el reloj con el primer dibujo real (no al componer).
    LaunchedEffect(activa) {
        if (!activa) return@LaunchedEffect
        // Se acumula el delta de cada cuadro con tope de 100 ms: un tiron (o un reloj que salta,
        // como en Robolectric) no se come la animacion; el tope duro de IntroArranque sigue vigente.
        var previo = withFrameNanos { it }
        var s = 0f
        while (true) {
            val ahora = withFrameNanos { it }
            s += ((ahora - previo) / 1_000_000_000f).coerceIn(0f, 0.1f)
            previo = ahora
            t.floatValue = s.coerceAtMost(E.DURACION_S)
            if (s >= E.DURACION_S) break
        }
        fin.value()
    }
    IntroMarcaE(tiempo = { t.floatValue }, modifier = modifier)
}

/** Dibuja el cuadro de la intro en el instante [tiempo] (segundos). Sin estado: util para capturas. */
@Composable
fun IntroMarcaE(tiempo: () -> Float, modifier: Modifier = Modifier) {
    val medidor = rememberTextMeasurer(cacheSize = 32)
    Spacer(
        modifier.fillMaxSize().drawWithCache {
            // Lienzo de referencia 1080x1920 centrado y ajustado (sin recortar nada).
            val s = minOf(size.width / E.ANCHO, size.height / E.ALTO)
            val ox = (size.width - E.ANCHO * s) / 2f
            val oy = (size.height - E.ALTO * s) / 2f
            // El ojo es el segundo contorno del trazo: se dibuja aparte para poder abrirlo.
            val corte = TRAZO_SIMBOLO.lastIndexOf('M')
            val macizo = trazo(TRAZO_SIMBOLO.substring(0, corte))
            val ojo = trazo(TRAZO_SIMBOLO.substring(corte))
            val partes = E.PARTES.map { ParteLista(trazo(it.zona), PathMeasure().apply { setPath(trazo(it.linea), false) }, it.ancho) }
            val segmento = Path()
            val lema = E.LEMA.map { medidor.measure(it.toString(), TextStyle(fontFamily = Inter, fontSize = (E.TAM_LEMA * s).toSp(), color = Tinta.VioletaClaro)) }

            onDrawBehind {
                val t = tiempo().coerceIn(0f, E.DURACION_S)
                drawRect(Tinta.Fondo)
                withTransform({ translate(ox, oy); scale(s, s, Offset.Zero) }) {
                    uncity(t)
                    withTransform({ translate(E.x(t), E.y(t)); scale(E.escala(t), E.escala(t), Offset.Zero) }) {
                        simbolo(t, macizo, ojo, partes, segmento)
                    }
                }
                val aLema = E.alfaLema(t)
                if (aLema > 0f) {
                    val sp = (10f + E.espaciadoLema(t)) * s
                    var x = size.width / 2f - (lema.sumOf { it.size.width }.toFloat() + sp * (lema.size - 1)) / 2f
                    val yBase = oy + E.BASE_LEMA * s
                    lema.forEach { l -> drawText(l, topLeft = Offset(x, yBase - l.firstBaseline), alpha = aLema); x += l.size.width + sp }
                }
                val velo = E.velo(t)
                if (velo > 0f) drawRect(Tinta.Fondo, alpha = velo)
            }
        },
    )
}

private class ParteLista(val zona: Path, val linea: PathMeasure, val ancho: Float)

/** Las letras salen de detras del hocico, inclinadas hacia delante, y frenan en su sitio. */
private fun DrawScope.uncity(t: Float) = withTransform({
    translate(E.LOGO_X, E.LOGO_Y); scale(E.ESCALA_FINAL, E.ESCALA_FINAL, Offset.Zero)
}) {
    letras.forEachIndexed { i, letra ->
        val a = E.alfaLetra(t, i)
        if (a > 0f) {
            val r = E.retrasoLetra(t, i)
            withTransform({
                translate(-90f * r, E.BASE_LETRAS)
                transform(Matrix().apply { values[Matrix.SkewX] = -0.5f * r })
                translate(0f, -E.BASE_LETRAS)
            }) { drawPath(letra, Color.White, alpha = a) }
        }
    }
}

private fun DrawScope.simbolo(t: Float, macizo: Path, ojo: Path, partes: List<ParteLista>, segmento: Path) {
    if (t < E.T_ARMADO) {
        clipPath(macizo) {
            partes.forEachIndexed { i, p ->
                val k = E.avanceParte(t, i)
                if (k > 0f) {
                    segmento.rewind()
                    p.linea.getSegment(0f, p.linea.length * k, segmento, true)
                    clipPath(p.zona) { drawPath(segmento, Tinta.Violeta, style = Stroke(p.ancho)) }
                }
            }
        }
    } else {
        drawPath(macizo, Tinta.Violeta)
    }
    val abierto = 25f * E.ojo(t)
    if (abierto > 0f) clipPath(ojo) { drawRect(Tinta.Fondo, Offset(90f, 147f - abierto), Size(80f, abierto)) }
}
