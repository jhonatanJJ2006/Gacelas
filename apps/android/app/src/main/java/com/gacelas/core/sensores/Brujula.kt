package com.gacelas.core.sensores

import android.content.Context
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.view.Surface
import android.view.WindowManager
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalInspectionMode
import kotlin.math.abs

/**
 * Rumbo del telefono con el sensor de orientacion (TYPE_ROTATION_VECTOR, fusion de giroscopio,
 * acelerometro y magnetometro). Entrega grados respecto al norte verdadero (0..360), corregidos
 * por la rotacion de la pantalla y la declinacion magnetica del lugar.
 */
class Brujula(context: Context) : SensorEventListener {
    private val gestor = context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
    private val sensor: Sensor? = gestor?.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
    @Suppress("DEPRECATION")
    private val ventana = context.getSystemService(Context.WINDOW_SERVICE) as? WindowManager
    private val matriz = FloatArray(9)
    private val remapeada = FloatArray(9)
    private var suavizado: Float? = null
    private var alCambiar: ((Float) -> Unit)? = null
    private var alPrecision: ((Int) -> Unit)? = null
    private var ultimaPrecision: Int? = null

    /** Declinacion (grados) para pasar de norte magnetico a verdadero. */
    @Volatile var declinacion: Float = 0f

    val disponible: Boolean get() = sensor != null

    fun actualizarDeclinacion(lat: Double, lng: Double, altitudM: Double = 0.0) {
        declinacion = GeomagneticField(lat.toFloat(), lng.toFloat(), altitudM.toFloat(), System.currentTimeMillis()).declination
    }

    fun iniciar(alCambiar: (Float) -> Unit) {
        this.alCambiar = alCambiar
        sensor?.let { gestor?.registerListener(this, it, SensorManager.SENSOR_DELAY_UI) }
    }

    /** Precision que informa el sensor (SensorManager.SENSOR_STATUS_*), solo cuando cambia. */
    fun escucharPrecision(alCambiar: (Int) -> Unit) {
        alPrecision = alCambiar
        ultimaPrecision?.let(alCambiar)
    }

    fun detener() {
        gestor?.unregisterListener(this)
        alCambiar = null
        alPrecision = null
        ultimaPrecision = null
        suavizado = null
    }

    override fun onSensorChanged(event: SensorEvent) {
        if (event.sensor.type != Sensor.TYPE_ROTATION_VECTOR) return
        nuevaPrecision(event.accuracy)
        SensorManager.getRotationMatrixFromVector(matriz, event.values)
        val (ejeX, ejeY) = when (rotacionPantalla()) {
            Surface.ROTATION_90 -> SensorManager.AXIS_Y to SensorManager.AXIS_MINUS_X
            Surface.ROTATION_180 -> SensorManager.AXIS_MINUS_X to SensorManager.AXIS_MINUS_Y
            Surface.ROTATION_270 -> SensorManager.AXIS_MINUS_Y to SensorManager.AXIS_X
            else -> SensorManager.AXIS_X to SensorManager.AXIS_Y
        }
        SensorManager.remapCoordinateSystem(matriz, ejeX, ejeY, remapeada)
        // getOrientation() se vuelve inestable con el telefono vertical (como se lleva al correr):
        // el azimut casi no cambia al girar. Se usa el rumbo robusto de Rumbo.deMatriz.
        val crudo = Rumbo.normalizar(Rumbo.deMatriz(remapeada) + declinacion)
        val nuevo = suavizado?.let { Rumbo.suavizar(it, crudo, 0.15f) } ?: crudo
        suavizado = nuevo
        alCambiar?.invoke(nuevo)
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = nuevaPrecision(accuracy)

    private fun nuevaPrecision(p: Int) {
        if (p == ultimaPrecision) return
        ultimaPrecision = p
        alPrecision?.invoke(p)
    }

    private fun rotacionPantalla(): Int =
        @Suppress("DEPRECATION")
        if (Build.VERSION.SDK_INT >= 30) runCatching { ventana?.defaultDisplay?.rotation }.getOrNull() ?: Surface.ROTATION_0
        else ventana?.defaultDisplay?.rotation ?: Surface.ROTATION_0
}

// object Rumbo vive en :shared (commonMain) para usarlo tambien en iOS.

/** Rumbo del sensor como estado de Compose; null si el telefono no tiene el sensor o [activo] es falso. */
@Composable
fun rumboSensorState(activo: Boolean, lat: Double? = null, lng: Double? = null): State<Float?> {
    val estado = remember { mutableStateOf<Float?>(null) }
    if (LocalInspectionMode.current) return estado
    val context = LocalContext.current
    val brujula = remember { Brujula(context.applicationContext) }
    val conPosicion = lat != null && lng != null
    DisposableEffect(activo, conPosicion) {
        if (lat != null && lng != null) brujula.actualizarDeclinacion(lat, lng)
        if (activo && brujula.disponible) brujula.iniciar { estado.value = it } else estado.value = null
        onDispose { brujula.detener() }
    }
    return estado
}

/** Lectura de la brujula para su pantalla: rumbo, precision del sensor y si el telefono lo tiene. */
data class LecturaBrujulaUi(val rumbo: Float? = null, val precision: Int? = null, val disponible: Boolean = true)

@Composable
fun lecturaBrujulaState(lat: Double? = null, lng: Double? = null): State<LecturaBrujulaUi> {
    val estado = remember { mutableStateOf(LecturaBrujulaUi()) }
    if (LocalInspectionMode.current) return estado
    val context = LocalContext.current
    val brujula = remember { Brujula(context.applicationContext) }
    val conPosicion = lat != null && lng != null
    DisposableEffect(conPosicion) {
        if (lat != null && lng != null) brujula.actualizarDeclinacion(lat, lng)
        if (brujula.disponible) {
            brujula.escucharPrecision { p -> estado.value = estado.value.copy(precision = p) }
            brujula.iniciar { g -> estado.value = estado.value.copy(rumbo = g) }
        } else {
            estado.value = LecturaBrujulaUi(disponible = false)
        }
        onDispose { brujula.detener() }
    }
    return estado
}
