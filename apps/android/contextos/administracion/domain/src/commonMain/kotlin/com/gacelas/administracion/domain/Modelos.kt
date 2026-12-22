package com.gacelas.administracion.domain

/**
 * Rol de la sesion en el panel. Lo decide el servidor (public.is_admin y public.es_moderador,
 * migracion 020); el cliente solo lo usa para mostrar u ocultar la entrada.
 */
enum class RolAdmin(val clave: String, val etiqueta: String) {
    Admin("admin", "Administrador"),
    Moderador("moderador", "Moderador"),
    ;

    companion object {
        fun desde(clave: String?): RolAdmin? = entries.firstOrNull { it.clave == clave }
    }
}

/** Lo que la sesion actual puede hacer en el panel. Sin rol no hay entrada. */
data class AccesoAdmin(val rol: RolAdmin?) {
    val puedeEntrar: Boolean get() = rol != null
    val esAdmin: Boolean get() = rol == RolAdmin.Admin

    /** Secciones visibles: el moderador solo modera (como en el servidor, admin_cola_reportes). */
    val secciones: List<SeccionAdmin>
        get() = when (rol) {
            RolAdmin.Admin -> SeccionAdmin.entries
            RolAdmin.Moderador -> listOf(SeccionAdmin.Moderacion)
            null -> emptyList()
        }

    companion object {
        val Ninguno = AccesoAdmin(null)
    }
}

/** Secciones del panel, en el mismo orden que la web. */
enum class SeccionAdmin(val titulo: String, val descripcion: String) {
    Dashboard("Resumen", "Estado del panel y siguiente caso"),
    EnVivo("SOS y en vivo", "Mapa en vivo y alertas SOS"),
    Moderacion("Moderación", "Cola de reportes"),
    Usuarios("Usuarios", "Buscar, editar, suspender y cambiar rol"),
    Rutas("Rutas", "Crear, editar y archivar rutas"),
    Eventos("Eventos", "Publicar y editar eventos"),
    Clubes("Clubes", "Crear, editar y archivar clubes"),
    Estadisticas("Estadísticas", "Uso por rango de fechas"),
    Ajustes("Ajustes", "Versión mínima e interruptores"),
}

/** Resultado de admin_metricas(). */
data class MetricasAdmin(
    val usuarios: Long,
    val usuarios7d: Long,
    val carreras7d: Long,
    val km7d: Double,
    val reportesPendientes: Long,
    val eventosProximos: Long,
    val clubes: Long,
    val rutas: Long,
)

/** Fila de admin_usuarios(). */
data class UsuarioAdmin(
    val id: String,
    val username: String,
    val nombre: String?,
    val creadoEn: String,
    val suspendidoEn: String?,
    val rol: RolAdmin?,
    val carreras: Long,
    val km: Double,
    /** Ultimo acceso (inicio de sesion o apertura de la app, migracion 050); null si no consta. */
    val ultimoAcceso: String? = null,
    val plataforma: String? = null,
    val versionApp: String? = null,
) {
    val suspendido: Boolean get() = suspendidoEn != null
    val nombreVisible: String get() = nombre?.takeIf { it.isNotBlank() } ?: username
}

/** Busca por nombre o usuario sin distinguir mayusculas ni tildes. */
fun List<UsuarioAdmin>.buscar(texto: String): List<UsuarioAdmin> {
    val q = texto.trim().normalizar()
    if (q.isEmpty()) return this
    return filter { q in it.username.normalizar() || q in it.nombre.orEmpty().normalizar() }
}

internal fun String.normalizar(): String = lowercase()
    .replace('á', 'a').replace('é', 'e').replace('í', 'i').replace('ó', 'o').replace('ú', 'u').replace('ñ', 'n')

/** Evento tal como lo edita el panel (tabla events). */
data class EventoAdmin(
    val id: String?,
    val titulo: String,
    val descripcion: String = "",
    val iniciaEn: String? = null,
    val lugar: String = "",
    val distanciaKm: Double = 0.0,
    val publicado: Boolean = false,
    /** Portada del evento (cover_url); null sin foto. */
    val portadaUrl: String? = null,
    /** Migracion 058: evento pagado con precio, moneda e instrucciones de pago. */
    val esPagado: Boolean = false,
    val precio: Double? = null,
    val moneda: String = "USD",
    val pagoInstrucciones: String = "",
    /** Migracion 060: cuenta para transferir en campos separados (todos opcionales). */
    val pagoBanco: String = "",
    /** "ahorros", "corriente" o vacio. */
    val pagoTipoCuenta: String = "",
    val pagoNumeroCuenta: String = "",
    val pagoTitular: String = "",
    /** Cedula o RUC del titular. */
    val pagoIdentificacion: String = "",
    /** Migracion 061: evento oficial de Gacelas Running Team; sale primero en la app. */
    val oficial: Boolean = false,
    /** Publicacion de origen (por ejemplo, el post de Instagram); solo cuenta si es oficial. */
    val fuenteUrl: String = "",
)

/** Fila de admin_comprobantes (058): comprobante de pago de un corredor para un evento. */
data class ComprobanteAdmin(
    val id: String,
    val eventId: String,
    val evento: String,
    val precio: Double?,
    val moneda: String,
    val usuario: String,
    val nombre: String,
    val path: String,
    val monto: Double?,
    val referencia: String?,
    val estado: String,
    val motivo: String?,
    val creadoEn: String?,
    /** Cuando se aprobo o rechazo (revisado_at); null si sigue pendiente. */
    val revisadoEn: String? = null,
    val avatarUrl: String? = null,
)

data class RutaAdmin(
    val id: String,
    val nombre: String,
    val distanciaKm: Double,
    val dificultad: String,
    val descripcion: String = "",
    val desnivelM: Int = 0,
    /** false: archivada (no se ve en la app). */
    val publica: Boolean = true,
    /** Ruta oficial de Gacelas (is_official): sin autor y con origen "oficial". */
    val oficial: Boolean = false,
    /** Trazado de la ruta (routes.path) para dibujarla en su tarjeta; vacio si no tiene. */
    val trazado: List<PuntoGeo> = emptyList(),
)

data class ClubAdmin(
    val id: String,
    val nombre: String,
    val descripcion: String,
    val ubicacion: String = "",
    val ciudad: String = "",
    val puntoEncuentro: String = "",
    /** Fecha en que se archivo (oculto en la app); null si esta activo. */
    val archivadoEn: String? = null,
    /** Frase y enlace externo del club (058). */
    val frase: String = "",
    val enlace: String = "",
) {
    val archivado: Boolean get() = archivadoEn != null
}

/** Datos del perfil que un admin puede corregir (RPC admin_editar_perfil, migracion 057). */
data class PerfilEditable(val username: String, val nombre: String = "", val bio: String = "", val ubicacion: String = "")

/** Ajuste de app_settings. [valor] es el JSON tal cual (booleano, texto o numero). */
data class AjusteApp(val clave: String, val valor: kotlinx.serialization.json.JsonElement)

/** Resultado de admin_estadisticas(desde, hasta): totales del rango y serie por dia. */
data class EstadisticasAdmin(
    val desde: String,
    val hasta: String,
    val totales: Map<String, Double>,
    val serie: List<DiaEstadistica> = emptyList(),
)

/** Un dia de la serie de admin_estadisticas. */
data class DiaEstadistica(val dia: String, val nuevos: Double, val activos: Double, val carreras: Double, val km: Double)

const val CLAVE_VERSION_MINIMA = "version_minima_android"

/** Valida una version semantica simple (1.2.3). */
fun versionValida(v: String): Boolean = Regex("""^\d+\.\d+\.\d+$""").matches(v.trim())

/** Publicacion de la comunidad para revisar en el panel (feed_comunidad, como la web). */
data class PublicacionAdmin(
    val id: String,
    val usuarioId: String,
    val autor: String,
    val titulo: String,
    val inicio: String,
    val km: Double,
    val ritmoSeg: Int?,
    val likes: Int,
    val imagen: String?,
)

/** Racha de un corredor (admin_rachas). */
data class RachaAdmin(
    val id: String,
    val nombre: String,
    val usuario: String,
    val avatarUrl: String?,
    val actual: Int,
    val mejor: Int,
    val ultima: String?,
)

/** Rachas vigentes y las que se cortan hoy si no corren. */
data class RachasAdmin(val vigentes: List<RachaAdmin>, val enRiesgo: List<RachaAdmin>)
