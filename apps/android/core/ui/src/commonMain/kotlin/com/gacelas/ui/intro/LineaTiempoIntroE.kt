package com.gacelas.ui.intro

import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin

/**
 * Linea de tiempo de la intro de marca (3,0 s): la R gacela se traza desde el suelo, abre el ojo,
 * se coloca como inicial y UNCITY sale corriendo detras. Copia exacta de escena_F en
 * tools/marca/render_intro_opciones.py (la que genera los videos): cambiar ambas a la vez.
 * Funciones puras de t (segundos), en el lienzo de referencia de 1080x1920.
 */
object LineaTiempoIntroE {
    const val DURACION_S = 3.0f
    const val ANCHO = 1080f
    const val ALTO = 1920f

    /** Fin del trazo del simbolo; desde aqui se dibuja entero y se abre el ojo. */
    const val T_ARMADO = 0.82f

    /** Logotipo final: 720 de ancho, para que quepa en 21:9 (el video se recorta por los lados). */
    const val ESCALA_FINAL = 720f / 933f
    const val LOGO_X = 180f
    const val LOGO_Y = 840f
    const val BASE_LETRAS = 246f
    private const val ESCALA_INICIAL = 1.9f

    /** Parte del simbolo: zona que le toca, linea central del trazo que la descubre, ancho y tiempos. */
    class Parte(val zona: String, val linea: String, val ancho: Float, val inicio: Float, val dura: Float)

    val PARTES = listOf(
        // Asta que sube y se vuelve cuerno trasero.
        Parte("M-12 10 L30 12 L70 28 L95 50 L105 93 L106 124 L86 180 L72 252 L-12 252 Z", "M43 252 L69 130 C78 85 50 45 -8 22", 92f, 0.04f, 0.52f),
        // Cabeza y hocico.
        Parte("M103 91 L152 84 L232 84 L232 160 L182 157 L162 176 L162 182 L82 182 L103 124 Z", "M84 130 L230 130", 104f, 0.28f, 0.34f),
        // Pata.
        Parte("M98 178 L166 168 L232 252 L120 252 Z", "M126 164 L188 271", 100f, 0.34f, 0.32f),
        // Cuerno delantero.
        Parte("M30 10 L62 -8 L162 -8 L162 88 L103 94 L95 50 L70 28 Z", "M134 96 C128 52 104 16 54 -6", 78f, 0.44f, 0.36f),
    )

    const val LEMA = "LOJA · ECUADOR"
    const val BASE_LEMA = 1116f
    const val TAM_LEMA = 32f

    // ---------- easing (los mismos de render_intro_opciones.py) ----------
    fun cl(v: Float, a: Float = 0f, b: Float = 1f) = max(a, min(b, v))
    fun eo(t: Float, p: Int = 3) = 1f - (1f - cl(t)).pow(p)
    fun eio(t: Float): Float { val x = cl(t); return if (x < 0.5f) 4f * x * x * x else 1f - (-2f * x + 2f).pow(3) / 2f }
    fun esin(t: Float) = 0.5f - 0.5f * cos(PI.toFloat() * cl(t))
    fun lerp(a: Float, b: Float, u: Float) = a + (b - a) * u

    // ---------- canales ----------
    /** Fraccion descubierta de la parte [i] del simbolo. */
    fun avanceParte(t: Float, i: Int): Float {
        val p = PARTES[i]; val u = (t - p.inicio) / p.dura
        return if (i == 0) esin(u) else eo(u)
    }

    /** Paso del simbolo de grande y centrado (0) a inicial del logotipo (1). */
    fun colocacion(t: Float) = eio((t - 1.06f) / 0.46f)
    private fun escalaGrande(t: Float) = ESCALA_INICIAL * (1.07f - 0.07f * eo((t - 0.06f) / 0.8f))
    fun escala(t: Float) = lerp(escalaGrande(t), ESCALA_FINAL, colocacion(t))
    fun x(t: Float) = lerp(540f - 113f * escalaGrande(t), LOGO_X, colocacion(t))
    fun y(t: Float) = lerp(940f - 123f * escalaGrande(t), LOGO_Y, colocacion(t))

    /** Apertura del ojo: se abre al terminar el trazo y parpadea una vez al final. */
    fun ojo(t: Float) = min(esin((t - T_ARMADO) / 0.14f), 1f - sin(PI.toFloat() * cl((t - 2.12f) / 0.18f)))

    /** Letra i de UNCITY: opacidad y frenada (1 = todavia atras e inclinada, 0 = en su sitio). */
    private fun progresoLetra(t: Float, i: Int) = cl((t - 1.40f - i * 0.045f) / 0.44f)
    fun alfaLetra(t: Float, i: Int) = eo(progresoLetra(t, i) / 0.3f, 2)
    fun retrasoLetra(t: Float, i: Int) = 1f - eo(progresoLetra(t, i), 4)

    /** Lema LOJA · ECUADOR: opacidad y espaciado extra que se cierra. */
    fun alfaLema(t: Float) = eo((t - 1.95f) / 0.3f)
    fun espaciadoLema(t: Float) = lerp(16f, 0f, eo((t - 1.95f) / 0.45f))

    /** Velo de fondo #0C1322 al entrar (1 en t=0) y al salir (1 en t=3,0). */
    fun velo(t: Float) = max(1f - esin(t / 0.06f), esin((t - 2.58f) / 0.38f))
}
