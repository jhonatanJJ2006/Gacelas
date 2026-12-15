package com.gacelas.core.sensores

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalInspectionMode
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.gacelas.actividad.domain.reglas.PasosDiarios
import com.gacelas.actividad.domain.reglas.RegistroPasos
import com.gacelas.inicio.PasosInicio
import com.gacelas.shared.Fechas
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Pasos del dia con el contador de pasos del telefono (TYPE_STEP_COUNTER): un total acumulado desde el
 * ultimo reinicio que el hardware cuenta con muy poco consumo. Las reglas del dia (base, cambio de dia,
 * reinicio) estan en [PasosDiarios]; aqui solo se lee el sensor y se guarda el registro en el telefono.
 */
class ContadorPasos private constructor(context: Context) : SensorEventListener {
    private val gestor = context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
    private val sensor: Sensor? = gestor?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
    private val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private val _registro = MutableStateFlow(leer())
    val registro: StateFlow<RegistroPasos> = _registro.asStateFlow()
    private var activos = 0

    val disponible: Boolean get() = sensor != null

    @Synchronized fun iniciar() {
        if (sensor == null || activos++ > 0) return
        gestor?.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI)
    }

    @Synchronized fun detener() {
        if (activos == 0 || --activos > 0) return
        gestor?.unregisterListener(this)
    }

    override fun onSensorChanged(event: SensorEvent) {
        if (event.sensor.type != Sensor.TYPE_STEP_COUNTER) return
        val ahora = System.currentTimeMillis()
        val nuevo = PasosDiarios.registrar(
            _registro.value, event.values[0].toLong(),
            dia = PasosDiarios.claveDia(ahora), ayer = PasosDiarios.claveDia(Fechas.sumarDias(ahora, -1)),
        )
        if (nuevo != _registro.value) { _registro.value = nuevo; guardar(nuevo) }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

    private fun leer(): RegistroPasos = RegistroPasos(
        dia = prefs.getString("dia", "") ?: "",
        base = prefs.getLong("base", 0),
        ultimaLectura = prefs.getLong("ultima", -1),
        pasosHoy = prefs.getInt("hoy", 0),
        historial = (prefs.getString("historial", "") ?: "").split(';').mapNotNull { par ->
            val (k, v) = par.split('=').takeIf { it.size == 2 } ?: return@mapNotNull null
            v.toIntOrNull()?.let { k to it }
        }.toMap(),
    )

    private fun guardar(r: RegistroPasos) {
        prefs.edit()
            .putString("dia", r.dia).putLong("base", r.base).putLong("ultima", r.ultimaLectura).putInt("hoy", r.pasosHoy)
            .putString("historial", r.historial.entries.joinToString(";") { "${it.key}=${it.value}" })
            .apply()
    }

    companion object {
        private const val PREFS = "pasos_diarios"
        @Volatile private var instancia: ContadorPasos? = null
        fun de(context: Context): ContadorPasos =
            instancia ?: synchronized(this) { instancia ?: ContadorPasos(context.applicationContext).also { instancia = it } }

        /** ACTIVITY_RECOGNITION es permiso en tiempo de ejecucion desde Android 10. */
        fun tienePermiso(context: Context): Boolean =
            Build.VERSION.SDK_INT < Build.VERSION_CODES.Q ||
                ContextCompat.checkSelfPermission(context, Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED
    }
}

private fun Context.actividad(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.actividad()
    else -> null
}

/**
 * Estado de los pasos para la interfaz: [registro] es null mientras falta el permiso; [activar] lo pide.
 * pasosState() devuelve null cuando el telefono no tiene sensor de pasos (o en la vista previa).
 */
class EstadoPasos(val registro: RegistroPasos?, val activar: () -> Unit)

/** Lee el sensor mientras la pantalla que lo usa esta visible. */
@Composable
fun pasosState(): EstadoPasos? {
    val ctx = LocalContext.current
    val vista = LocalInspectionMode.current
    val contador = remember(ctx) { if (vista) null else ContadorPasos.de(ctx).takeIf { it.disponible } }
    val permiso = remember { mutableStateOf(ContadorPasos.tienePermiso(ctx)) }
    val owner = LocalLifecycleOwner.current
    // Se vuelve a leer al volver de los ajustes de Android.
    DisposableEffect(owner) {
        val obs = LifecycleEventObserver { _, e -> if (e == Lifecycle.Event.ON_RESUME) permiso.value = ContadorPasos.tienePermiso(ctx) }
        owner.lifecycle.addObserver(obs)
        onDispose { owner.lifecycle.removeObserver(obs) }
    }
    val pedir = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        permiso.value = ok
        // Rechazo permanente: Android ya no muestra el dialogo y solo quedan los ajustes de la app.
        val act = ctx.actividad()
        if (!ok && act != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q &&
            !ActivityCompat.shouldShowRequestPermissionRationale(act, Manifest.permission.ACTIVITY_RECOGNITION)
        ) ctx.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", ctx.packageName, null)))
    }
    DisposableEffect(contador, permiso.value) {
        val leyendo = contador?.takeIf { permiso.value }
        leyendo?.iniciar()
        onDispose { leyendo?.detener() }
    }
    val activar: () -> Unit = remember(pedir) {
        { if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) pedir.launch(Manifest.permission.ACTIVITY_RECOGNITION) }
    }
    if (contador == null) return null
    val registro by contador.registro.collectAsState()
    return EstadoPasos(if (permiso.value) registro else null, activar)
}

/** Pasos para la fila de resumen de Inicio, y la accion que pide el permiso. */
@Composable
fun pasosInicioState(): Pair<PasosInicio?, () -> Unit> {
    val estado = pasosState() ?: return null to {}
    val r = estado.registro ?: return PasosInicio(hoy = null) to estado.activar
    val ahora = System.currentTimeMillis()
    return PasosInicio(PasosDiarios.hoy(r, ahora), PasosDiarios.semana(r, ahora), Fechas.diaSemana(ahora)) to estado.activar
}
