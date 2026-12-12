package com.gacelas.notificaciones

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.platform.LocalContext
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import com.gacelas.MainActivity
import com.gacelas.R
import com.gacelas.comunidad.domain.modelo.Notificacion
import com.gacelas.comunidad.domain.modelo.TipoNotificacion
import com.gacelas.tracking.DestinoPendiente
import com.gacelas.ui.contenedor
import kotlinx.coroutines.delay

/**
 * notifications no esta en Realtime (migracion 058): mientras la app esta visible se consulta al abrir y
 * cada 60 s. Las nuevas sin leer se muestran como aviso del sistema que abre la lista de notificaciones.
 */
@Composable
fun SondeoNotificaciones(intervaloMs: Long = 60_000L) {
    val repo = contenedor().notificaciones ?: return
    val context = LocalContext.current
    val ciclo = LocalLifecycleOwner.current.lifecycle
    LaunchedEffect(repo) {
        var vistos: Set<String>? = null
        ciclo.repeatOnLifecycle(Lifecycle.State.STARTED) {
            while (true) {
                runCatching { repo.refrescar() }
                val lista = repo.lista.value
                val previos = vistos
                if (previos != null) AvisoNotificacion.nuevas(lista, previos).forEach { AvisoNotificacion.mostrar(context, it) }
                vistos = lista.map { it.id }.toSet()
                delay(intervaloMs)
            }
        }
    }
}

object AvisoNotificacion {
    const val CANAL = "avisos_comunidad"

    /** Notificaciones sin leer que no estaban en la consulta anterior (como mucho 3 por vuelta). */
    fun nuevas(lista: List<Notificacion>, previos: Set<String>): List<Notificacion> =
        lista.filter { !it.leida && it.id !in previos }.take(3)

    fun titulo(n: Notificacion): String = when (n.tipo) {
        TipoNotificacion.Like -> "Nuevo me gusta"
        TipoNotificacion.Comentario -> "Nuevo comentario"
        TipoNotificacion.Seguidor -> "Nuevo seguidor"
        TipoNotificacion.Evento -> "Evento"
        TipoNotificacion.EnVivo -> "Corredor en vivo"
        TipoNotificacion.Racha -> "Tu racha"
        TipoNotificacion.Reporte -> "Moderación"
        TipoNotificacion.Logro -> "Logro desbloqueado"
        TipoNotificacion.Pago -> "Pago de evento"
        TipoNotificacion.Club -> "Tu club"
    }

    fun mostrar(context: Context, n: Notificacion) {
        val gestor = NotificationManagerCompat.from(context)
        if (!gestor.areNotificationsEnabled()) return
        if (Build.VERSION.SDK_INT >= 26) {
            context.getSystemService(NotificationManager::class.java)?.createNotificationChannel(
                NotificationChannel(CANAL, "Comunidad", NotificationManager.IMPORTANCE_DEFAULT).apply { description = "Me gusta, seguidores, logros y pagos" },
            )
        }
        val abrir = PendingIntent.getActivity(
            context, n.id.hashCode(),
            Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra(DestinoPendiente.EXTRA, com.gacelas.navigation.Destinos.NOTIFICACIONES),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val texto = listOf(n.usuario, n.mensaje).filter { it.isNotBlank() }.joinToString(" ")
        val aviso = NotificationCompat.Builder(context, CANAL)
            .setSmallIcon(R.drawable.ic_launcher_monochrome)
            .setContentTitle(titulo(n))
            .setContentText(texto)
            .setStyle(NotificationCompat.BigTextStyle().bigText(texto))
            .setAutoCancel(true)
            .setContentIntent(abrir)
            .build()
        runCatching { gestor.notify(CANAL, n.id.hashCode(), aviso) }
    }
}
