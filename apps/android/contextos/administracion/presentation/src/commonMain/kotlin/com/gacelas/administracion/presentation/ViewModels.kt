package com.gacelas.administracion.presentation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.gacelas.administracion.application.GuardarEvento
import com.gacelas.administracion.application.GuardarRespuestaRapida
import com.gacelas.administracion.application.GuardarSla
import com.gacelas.administracion.domain.EscenarioVivo
import com.gacelas.administracion.domain.ImportacionEcu
import com.gacelas.administracion.domain.Prioridad
import com.gacelas.administracion.domain.RespuestaRapida
import com.gacelas.administracion.domain.SlaHoras
import com.gacelas.administracion.domain.VersionEnUso
import com.gacelas.administracion.domain.VersionPublicada
import com.gacelas.administracion.domain.ordenarPorSla
import com.gacelas.administracion.application.GuardarVersionMinima
import com.gacelas.administracion.application.ModerarReporte
import com.gacelas.administracion.domain.AccionModeracion
import com.gacelas.administracion.domain.AdminRepositorio
import com.gacelas.administracion.domain.AjusteApp
import com.gacelas.administracion.domain.ClubAdmin
import com.gacelas.administracion.domain.EstadisticasAdmin
import com.gacelas.administracion.domain.EstadoReporte
import com.gacelas.administracion.domain.EventoAdmin
import com.gacelas.administracion.domain.MetricasAdmin
import com.gacelas.administracion.domain.ReporteAdmin
import com.gacelas.administracion.domain.RolAdmin
import com.gacelas.administracion.domain.RutaAdmin
import com.gacelas.administracion.domain.UsuarioAdmin
import com.gacelas.administracion.domain.buscar
import com.gacelas.administracion.domain.siguienteCaso
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.datetime.Clock
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.minus
import kotlinx.datetime.todayIn
import kotlinx.serialization.json.JsonPrimitive

/** Estado de una carga remota: cargando, error con reintento o listo. */
sealed interface Carga<out T> {
    data object Cargando : Carga<Nothing>
    data class Error(val mensaje: String) : Carga<Nothing>
    data class Listo<T>(val datos: T) : Carga<T>
}

private fun Throwable.texto(): String = message?.takeIf { it.isNotBlank() } ?: "Algo salió mal. Intenta de nuevo."

/**
 * Base de las secciones: carga al crearse, permite reintentar y ejecuta acciones que recargan al
 * terminar. Los errores de acciones van a [mensaje] (toast) y no borran la lista.
 */
abstract class SeccionViewModel<T> : ViewModel() {
    private val _estado = MutableStateFlow<Carga<T>>(Carga.Cargando)
    val estado: StateFlow<Carga<T>> = _estado.asStateFlow()
    private val _mensaje = MutableStateFlow<String?>(null)
    val mensaje: StateFlow<String?> = _mensaje.asStateFlow()
    private val _ocupado = MutableStateFlow(false)
    val ocupado: StateFlow<Boolean> = _ocupado.asStateFlow()

    protected abstract suspend fun cargar(): T

    fun recargar() {
        _estado.value = Carga.Cargando
        viewModelScope.launch { _estado.value = intentar { Carga.Listo(cargar()) } }
    }

    fun limpiarMensaje() { _mensaje.value = null }

    /** Muestra un aviso de una accion que no pasa por esta seccion (por ejemplo, borrar una publicacion). */
    fun avisar(texto: String) { _mensaje.value = texto }

    /** Recarga sin pasar por "cargando" (refresco periodico); si falla se queda lo anterior. */
    fun refrescar() {
        if (_estado.value !is Carga.Listo) return
        viewModelScope.launch {
            try {
                _estado.value = Carga.Listo(cargar())
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
            }
        }
    }

    protected fun ejecutar(exito: String, accion: suspend () -> Unit) {
        if (_ocupado.value) return
        _ocupado.value = true
        viewModelScope.launch {
            try {
                accion()
                _mensaje.value = exito
                _estado.value = Carga.Listo(cargar())
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _mensaje.value = e.texto()
            } finally {
                _ocupado.value = false
            }
        }
    }

    private suspend fun intentar(bloque: suspend () -> Carga<T>): Carga<T> = try {
        bloque()
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        Carga.Error(e.texto())
    }
}

class DashboardAdminViewModel(private val repo: AdminRepositorio) : SeccionViewModel<MetricasAdmin>() {
    init { recargar() }
    override suspend fun cargar() = repo.metricas()
}

/** Casos pendientes (Resumen: siguiente caso y cola corta). */
class PendientesAdminViewModel(private val repo: AdminRepositorio) : SeccionViewModel<List<ReporteAdmin>>() {
    init { recargar() }
    override suspend fun cargar() = repo.reportes(EstadoReporte.Pendiente, null)
}

class UsuariosAdminViewModel(private val repo: AdminRepositorio) : SeccionViewModel<List<UsuarioAdmin>>() {
    private val _busqueda = MutableStateFlow("")
    val busqueda: StateFlow<String> = _busqueda.asStateFlow()

    init { recargar() }
    override suspend fun cargar() = repo.usuarios()

    fun buscar(texto: String) { _busqueda.value = texto }
    fun filtrar(todos: List<UsuarioAdmin>): List<UsuarioAdmin> = todos.buscar(_busqueda.value)

    suspend fun perfil(id: String): com.gacelas.administracion.domain.PerfilEditable = repo.perfilEditable(id)
    fun editarPerfil(u: UsuarioAdmin, p: com.gacelas.administracion.domain.PerfilEditable) = ejecutar("Perfil actualizado") { repo.editarPerfil(u.id, p) }

    fun suspender(u: UsuarioAdmin) = ejecutar(if (u.suspendido) "Cuenta reactivada" else "Cuenta suspendida") {
        repo.suspender(u.id, !u.suspendido)
    }

    fun cambiarRol(u: UsuarioAdmin, rol: RolAdmin?) = ejecutar("Rol actualizado") { repo.cambiarRol(u.id, rol) }
}

class ModeracionAdminViewModel(
    private val repo: AdminRepositorio,
    private val moderarReporte: ModerarReporte = ModerarReporte(repo),
) : SeccionViewModel<List<ReporteAdmin>>() {
    private val _respuestas = MutableStateFlow<List<RespuestaRapida>>(emptyList())

    /** Respuestas rapidas para rellenar la nota; si no cargan, no se muestran (la nota sigue libre). */
    val respuestas: StateFlow<List<RespuestaRapida>> = _respuestas.asStateFlow()

    private val _filtroEstado = MutableStateFlow(EstadoReporte.Pendiente)
    val filtroEstado: StateFlow<EstadoReporte> = _filtroEstado.asStateFlow()
    private val _filtroTipo = MutableStateFlow<String?>(null)
    val filtroTipo: StateFlow<String?> = _filtroTipo.asStateFlow()
    private val _notas = MutableStateFlow<Map<String, String>>(emptyMap())
    val notas: StateFlow<Map<String, String>> = _notas.asStateFlow()

    init {
        recargar()
        viewModelScope.launch {
            _respuestas.value = try { repo.respuestasRapidas() } catch (e: CancellationException) { throw e } catch (_: Exception) { emptyList() }
        }
    }

    /** Abiertos primero, ordenados por vencimiento del plazo y prioridad. */
    override suspend fun cargar() = repo.reportes(_filtroEstado.value, _filtroTipo.value).ordenarPorSla()

    /** Pone el texto de una respuesta rapida en la nota del caso (se puede editar antes de enviar). */
    fun usarRespuesta(id: String, r: RespuestaRapida) = escribirNota(id, r.texto)

    fun cambiarPrioridad(r: ReporteAdmin, p: Prioridad) = ejecutar("Prioridad actualizada") { repo.cambiarPrioridad(r.id, p) }

    fun elegirEstado(e: EstadoReporte) { _filtroEstado.value = e; recargar() }
    fun elegirTipo(t: String?) { _filtroTipo.value = t; recargar() }
    fun escribirNota(id: String, nota: String) { _notas.update { it + (id to nota) } }

    fun moderar(r: ReporteAdmin, accion: AccionModeracion) = ejecutar("Caso actualizado") {
        moderarReporte(r, accion, _notas.value[r.id].orEmpty())
        _notas.update { it - r.id }
    }

    /**
     * "Asignarme el siguiente caso": toma el pendiente mas antiguo con la accion en_revision, que el
     * servidor registra con el moderador que la hizo (moderar_reporte). No hay esquema nuevo.
     */
    fun asignarmeSiguiente(): Boolean {
        val siguiente = (estado.value as? Carga.Listo)?.datos?.siguienteCaso() ?: return false
        moderar(siguiente, AccionModeracion.EnRevision)
        return true
    }
}

class EventosAdminViewModel(
    private val repo: AdminRepositorio,
    private val guardarEvento: GuardarEvento = GuardarEvento(repo),
) : SeccionViewModel<List<EventoAdmin>>() {
    init { recargar() }
    override suspend fun cargar() = repo.eventos()

    fun publicar(e: EventoAdmin) = ejecutar(if (e.publicado) "Evento oculto" else "Evento publicado") {
        repo.guardarEvento(e.copy(publicado = !e.publicado))
    }

    fun guardar(e: EventoAdmin) = ejecutar("Evento guardado") { guardarEvento(e) }
}

class RutasAdminViewModel(private val repo: AdminRepositorio) : SeccionViewModel<List<RutaAdmin>>() {
    init { recargar() }
    override suspend fun cargar() = repo.rutas()
    fun guardar(r: RutaAdmin) = ejecutar("Ruta guardada") { repo.guardarRuta(r) }
    fun archivar(r: RutaAdmin) = ejecutar(if (r.publica) "Ruta archivada" else "Ruta restaurada") { repo.archivarRuta(r.id, r.publica) }
    fun borrar(r: RutaAdmin) = ejecutar("Ruta eliminada") { repo.borrarRuta(r.id) }
}

class ClubesAdminViewModel(private val repo: AdminRepositorio) : SeccionViewModel<List<ClubAdmin>>() {
    init { recargar() }
    override suspend fun cargar() = repo.clubes()
    fun guardar(c: ClubAdmin) = ejecutar("Club guardado") { repo.guardarClub(c) }
    fun archivar(c: ClubAdmin) = ejecutar(if (c.archivado) "Club restaurado" else "Club archivado") { repo.archivarClub(c.id, !c.archivado) }
    fun borrar(c: ClubAdmin) = ejecutar("Club eliminado") { repo.borrarClub(c.id) }
}

class AjustesAdminViewModel(
    private val repo: AdminRepositorio,
    private val guardarVersion: GuardarVersionMinima = GuardarVersionMinima(repo),
) : SeccionViewModel<List<AjusteApp>>() {
    init { recargar() }
    override suspend fun cargar() = repo.ajustes()
    fun alternar(a: AjusteApp, valor: Boolean) = ejecutar("Ajuste guardado") { repo.guardarAjuste(a.clave, JsonPrimitive(valor)) }
    fun guardarVersionMinima(v: String) = ejecutar("Versión mínima guardada") { guardarVersion(v) }
    fun guardarSla(sla: SlaHoras) = ejecutar("Plazos guardados") { GuardarSla(repo)(sla) }
}

/** Respuestas rapidas (Ajustes): las edita el administrador. */
class RespuestasAdminViewModel(
    private val repo: AdminRepositorio,
    private val guardarRespuesta: GuardarRespuestaRapida = GuardarRespuestaRapida(repo),
) : SeccionViewModel<List<RespuestaRapida>>() {
    init { recargar() }
    override suspend fun cargar() = repo.respuestasRapidas()
    fun guardar(r: RespuestaRapida) = ejecutar("Respuesta guardada") { guardarRespuesta(r) }
    fun borrar(r: RespuestaRapida) = ejecutar("Respuesta eliminada") { repo.borrarRespuestaRapida(r.id ?: return@ejecutar) }
}

/** Mapa del Resumen: corredores, incidentes y SOS. Se refresca cada 30 s mientras esta a la vista. */
class EscenarioAdminViewModel(private val repo: AdminRepositorio) : SeccionViewModel<EscenarioVivo>() {
    init { recargar() }
    override suspend fun cargar() = repo.escenarioVivo()
}

/** Datos de operacion de la app en Reportes: versiones e importaciones del ECU 911. */
data class OperacionApp(
    val publicadas: List<VersionPublicada>,
    val enUso: List<VersionEnUso>,
    val importaciones: List<ImportacionEcu>,
    val versionMinima: String?,
)

class OperacionAdminViewModel(private val repo: AdminRepositorio) : SeccionViewModel<OperacionApp>() {
    init { recargar() }
    override suspend fun cargar(): OperacionApp {
        val minima = repo.ajustes().firstOrNull { it.clave == com.gacelas.administracion.domain.CLAVE_VERSION_MINIMA }
            ?.let { (it.valor as? JsonPrimitive)?.content }
        return OperacionApp(repo.versionesPublicadas(), repo.versionesEnUso(), repo.importacionesEcu(), minima)
    }
}

/** Rangos de estadisticas que ofrece el panel (en dias hacia atras desde hoy). */
enum class RangoEstadisticas(val dias: Int, val etiqueta: String) { Semana(7, "7 días"), Mes(30, "30 días"), Trimestre(90, "90 días") }

class EstadisticasAdminViewModel(
    private val repo: AdminRepositorio,
    private val hoy: () -> LocalDate = { Clock.System.todayIn(TimeZone.currentSystemDefault()) },
) : SeccionViewModel<EstadisticasAdmin>() {
    private val _rango = MutableStateFlow(RangoEstadisticas.Mes)
    val rango: StateFlow<RangoEstadisticas> = _rango.asStateFlow()

    init { recargar() }

    override suspend fun cargar(): EstadisticasAdmin {
        val hasta = hoy()
        val desde = hasta.minus(DatePeriod(days = _rango.value.dias))
        return repo.estadisticas(desde.toString(), hasta.toString())
    }

    fun elegir(r: RangoEstadisticas) { _rango.value = r; recargar() }
}

/** Lo que el Inicio lee ademas de las metricas: saludo, 14 dias de cifras, eventos y pagos por revisar. */
data class ExtrasInicio(
    val nombre: String?,
    val serie: List<com.gacelas.administracion.domain.DiaEstadistica>?,
    val eventos: List<EventoAdmin>,
    val pagos: List<com.gacelas.administracion.domain.ComprobanteAdmin>,
)

/** Cada parte se pide por separado: si una falla, el Inicio sigue y esa parte lo dice (sin inventar datos). */
class InicioAdminViewModel(
    private val repo: AdminRepositorio,
    private val hoy: () -> LocalDate = { Clock.System.todayIn(TimeZone.of("America/Guayaquil")) },
) : SeccionViewModel<ExtrasInicio>() {
    init { recargar() }

    private suspend fun <R> oNulo(bloque: suspend () -> R): R? = try {
        bloque()
    } catch (e: CancellationException) {
        throw e
    } catch (_: Exception) {
        null
    }

    override suspend fun cargar(): ExtrasInicio {
        val hasta = hoy()
        val desde = hasta.minus(DatePeriod(days = 13))
        return ExtrasInicio(
            nombre = oNulo { repo.nombreActual() },
            serie = oNulo { repo.estadisticas(desde.toString(), hasta.toString()).serie },
            eventos = oNulo { repo.eventos() }.orEmpty(),
            pagos = oNulo { repo.comprobantes("pendiente") }.orEmpty(),
        )
    }
}
