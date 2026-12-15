package com.gacelas.core.location

import android.annotation.SuppressLint
import android.os.Looper
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import com.gacelas.actividad.domain.PosicionVivo
import com.gacelas.actividad.domain.reglas.FiltroGps
import com.gacelas.actividad.domain.reglas.ReglasGps
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority

/** Lectura en vivo sin grabar: [vivo] filtrada para el mapa y [cruda] tal como llega del GPS. */
data class UbicacionEnVivo(val vivo: PosicionVivo, val cruda: PosicionVivo)

/**
 * Observa la posicion mientras [activa] es true, sin grabar nada (por ejemplo, mientras el corredor
 * camina al inicio de una ruta). Lecturas peores que [ReglasGps.PRECISION_VISTA_M] no mueven el punto.
 * Devuelve null si aun no hay lectura o no hay permiso de ubicacion.
 */
@SuppressLint("MissingPermission")
@Composable
fun rememberUbicacionEnVivo(activa: Boolean): State<UbicacionEnVivo?> {
    val context = LocalContext.current
    val estado = remember { mutableStateOf<UbicacionEnVivo?>(null) }
    DisposableEffect(activa) {
        if (!activa || !LocationService.tienePermiso(context)) return@DisposableEffect onDispose { }
        val filtro = FiltroGps()
        val cliente = LocationServices.getFusedLocationProviderClient(context)
        val callback = object : LocationCallback() {
            override fun onLocationResult(result: LocationResult) {
                val l = result.lastLocation ?: return
                if (l.hasAccuracy() && l.accuracy > ReglasGps.PRECISION_VISTA_M) return
                val precision = if (l.hasAccuracy()) l.accuracy else ReglasGps.PRECISION_VISTA_M
                val velocidad = if (l.hasSpeed()) l.speed.toDouble() else null
                val curso = if (l.hasBearing() && (velocidad ?: 0.0) >= 1.0) l.bearing else null
                val f = filtro.procesar(l.latitude, l.longitude, l.time, precision)
                estado.value = UbicacionEnVivo(
                    vivo = PosicionVivo(f.lat, f.lng, l.time, precision, velocidad, curso),
                    cruda = PosicionVivo(l.latitude, l.longitude, l.time, precision, velocidad, curso),
                )
            }
        }
        val pedido = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, LocationService.INTERVALO_MS)
            .setMinUpdateIntervalMillis(LocationService.INTERVALO_MS)
            .setWaitForAccurateLocation(false)
            .build()
        cliente.requestLocationUpdates(pedido, callback, Looper.getMainLooper())
        onDispose { cliente.removeLocationUpdates(callback) }
    }
    return estado
}
