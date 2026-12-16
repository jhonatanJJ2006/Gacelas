package com.gacelas.correr

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.min
import kotlin.math.sin

/**
 * Sonidos de la cuenta regresiva sintetizados en el telefono: no hay archivos de audio. Un tic corto
 * en cada numero y un silbato deportivo en el "¡YA!" (paridad con apps/web/.../sonidoCuenta.ts).
 * Las muestras se calculan aqui (puro Kotlin, se prueba en JVM) y [SonidoCuenta] las reproduce.
 */
internal object SintesisCuenta {
    const val FRECUENCIA_MUESTREO = 44_100

    const val TIC_HZ = 1600.0
    const val TIC_MS = 60

    const val SILBATO_HZ = 2900.0
    /** Trino del silbato: la bolita hace vibrar el tono unas 34 veces por segundo. */
    const val SILBATO_TRINO_HZ = 34.0
    const val SILBATO_PROFUNDIDAD_HZ = 220.0
    const val SILBATO_MS = 550

    fun muestras(ms: Int, fs: Int = FRECUENCIA_MUESTREO) = fs * ms / 1000

    /** Tic: tono triangular que baja un poco de frecuencia y se apaga rapido. */
    fun tic(fs: Int = FRECUENCIA_MUESTREO): ShortArray {
        val n = muestras(TIC_MS, fs)
        var fase = 0.0
        return ShortArray(n) { i ->
            val t = i.toDouble() / fs
            val f = TIC_HZ * (1.0 - 0.4 * i / n)
            fase += 2 * PI * f / fs
            val tri = 2.0 / PI * kotlin.math.asin(sin(fase))
            val env = min(1.0, t / 0.004) * exp(-t / 0.018)
            (tri * env * 0.5 * Short.MAX_VALUE).toInt().toShort()
        }
    }

    /** Silbato: seno agudo con trino rapido, un poco de soplido y entrada/salida suaves. */
    fun silbato(fs: Int = FRECUENCIA_MUESTREO, semilla: Int = 7): ShortArray {
        val n = muestras(SILBATO_MS, fs)
        val ataque = muestras(20, fs)
        val caida = muestras(90, fs)
        val ruido = kotlin.random.Random(semilla)
        var fase = 0.0
        var soplo = 0.0
        return ShortArray(n) { i ->
            val t = i.toDouble() / fs
            val f = SILBATO_HZ + SILBATO_PROFUNDIDAD_HZ * sin(2 * PI * SILBATO_TRINO_HZ * t)
            fase += 2 * PI * f / fs
            // Soplido: ruido suavizado (paso bajo de un polo), bastante por debajo del tono.
            soplo = soplo * 0.6 + (ruido.nextDouble() * 2 - 1) * 0.4
            val env = when {
                i < ataque -> i.toDouble() / ataque
                i > n - caida -> (n - i).toDouble() / caida
                else -> 1.0
            }
            ((sin(fase) * 0.85 + soplo * 0.15) * env * 0.45 * Short.MAX_VALUE).toInt().toShort()
        }
    }

    /** Vibracion: corta en cada numero, larga al arrancar. */
    fun vibracionMs(ya: Boolean): Long = if (ya) 400L else 30L
}

/** Reproduce el tic y el silbato y hace vibrar el telefono. Llamar a [liberar] al salir. */
internal class SonidoCuenta(context: Context) {
    private val tic: AudioTrack? = pista(SintesisCuenta.tic())
    private val silbato: AudioTrack? = pista(SintesisCuenta.silbato())
    private val vibrador: Vibrator? = if (Build.VERSION.SDK_INT >= 31) {
        (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
    } else {
        @Suppress("DEPRECATION")
        context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    }

    /** Numero de la cuenta: tic y vibracion corta. */
    fun numero() {
        reproducir(tic)
        vibrar(SintesisCuenta.vibracionMs(ya = false))
    }

    /** "¡YA!": silbato y vibracion larga. */
    fun ya() {
        reproducir(silbato)
        vibrar(SintesisCuenta.vibracionMs(ya = true))
    }

    fun liberar() {
        tic?.release()
        silbato?.release()
    }

    private fun reproducir(pista: AudioTrack?) {
        val p = pista ?: return
        runCatching {
            if (p.playState == AudioTrack.PLAYSTATE_PLAYING) p.stop()
            p.reloadStaticData()
            p.play()
        }
    }

    private fun vibrar(ms: Long) {
        val v = vibrador ?: return
        if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
        else @Suppress("DEPRECATION") v.vibrate(ms)
    }

    private fun pista(datos: ShortArray): AudioTrack? = runCatching {
        val pista = AudioTrack.Builder()
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build(),
            )
            .setAudioFormat(
                AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(SintesisCuenta.FRECUENCIA_MUESTREO)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                    .build(),
            )
            .setTransferMode(AudioTrack.MODE_STATIC)
            .setBufferSizeInBytes(datos.size * 2)
            .build()
        pista.write(datos, 0, datos.size)
        pista
    }.getOrNull()
}
