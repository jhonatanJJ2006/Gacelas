package com.gacelas.comunidad.domain.modelo

import com.gacelas.actividad.domain.modelo.PuntoGps
import com.gacelas.shared.ahoraMs
import kotlinx.serialization.Serializable

@Serializable
data class Evento(
    val id: String,
    val titulo: String,
    val descripcion: String,
    val fecha: String,
    val hora: String,
    val ubicacion: String,
    val participantes: Int,
    val distanciaKm: Int,
    val pasado: Boolean = false,
    val creadoPorUsuario: Boolean = false,
    val inicioMs: Long? = null,
    val cupo: Int? = null,
    val tipo: String = "grupal",
    val clubId: String? = null,
    /** Portada del evento (cover_url): URL publica o ruta del bucket; null sin foto. */
    val portada: String? = null,
    /** Migracion 058: eventos pagados (precio en [moneda]) con instrucciones de pago. */
    val esPagado: Boolean = false,
    val precio: Double? = null,
    val moneda: String = "USD",
    val pagoInstrucciones: String = "",
    /** Migracion 060: cuenta para transferir en campos separados; null si el organizador no la lleno. */
    val pagoDatos: DatosPago? = null,
    /** Ruta planificada del evento (route_id): de ella salen el mapa, el desnivel y el perfil. */
    val rutaId: String? = null,
    /** Migracion 061: evento oficial de Gacelas Running Team (solo el admin lo marca). */
    val oficial: Boolean = false,
    /** Publicacion de origen del evento (por ejemplo, el post de Instagram). */
    val fuenteUrl: String? = null,
) {
    /** "Gratis" o el precio con su moneda ("USD 12.00"). */
    fun precioTexto(): String = if (!esPagado || (precio ?: 0.0) <= 0.0) "Gratis" else {
        val p = precio ?: 0.0
        val c = kotlin.math.round(p * 100).toLong()
        val dec = (c % 100).toString().padStart(2, '0')
        (if (moneda == "USD") "$" else moneda + " ") + (c / 100) + "." + dec
    }
}

/** Cuenta para transferir de un evento pagado (events.pago_*, migracion 060). Todo es opcional. */
@Serializable
data class DatosPago(
    val banco: String? = null,
    /** "ahorros" o "corriente". */
    val tipoCuenta: String? = null,
    val numeroCuenta: String? = null,
    val titular: String? = null,
    /** Cedula o RUC del titular. */
    val identificacion: String? = null,
)

/** Comprobante de pago del usuario para un evento (event_payments). Estado: pendiente, aprobado o rechazado. */
data class PagoEvento(val id: String, val estado: String, val motivo: String? = null, val monto: Double? = null, val referencia: String? = null)

/** Imagen de la galeria de un club (club_images): al tocarla abre [enlace] si tiene. */
data class ImagenClub(val id: String, val url: String, val enlace: String? = null, val leyenda: String = "")

enum class TipoNotificacion { Like, Comentario, Seguidor, Evento, EnVivo, Racha, Reporte, Logro, Pago, Club }

data class Notificacion(
    val id: String, val tipo: TipoNotificacion, val usuario: String, val mensaje: String, val tiempo: String, val leida: Boolean, val link: String? = null,
    /** Momento del aviso (created_at), para agruparlo por dia. */
    val creadoMs: Long? = null,
    /** Quien lo genero (actor_id), por ejemplo para seguir de vuelta. */
    val actorId: String? = null,
)

enum class RolClub(val etiqueta: String) { owner("Fundador"), admin("Admin"), member("Miembro") }

enum class TipoClub(val clave: String, val etiqueta: String) { comunidad("comunidad", "Comunidad"), grupo("grupo", "Grupo de running") }

enum class NivelGrupo(val etiqueta: String) { todos("Todos los niveles"), principiante("Principiante"), intermedio("Intermedio"), avanzado("Avanzado") }

/**
 * Comunidad o grupo de running (tabla eventos.clubs, migracion 034). Los grupos pueden pertenecer
 * a una comunidad y tienen punto de encuentro, dias, hora, nivel, ritmo y cupo opcionales.
 */
data class Club(
    val id: String, val nombre: String, val descripcion: String, val ubicacion: String, val conAprobacion: Boolean, val miembros: Int,
    val tipo: TipoClub = TipoClub.grupo,
    val ciudad: String = "Loja",
    val comunidadId: String? = null,
    val logo: String? = null,
    val portada: String? = null,
    val contacto: String = "",
    val lugarEncuentro: String = "",
    val lat: Double? = null,
    val lng: Double? = null,
    val dias: List<Int> = emptyList(),
    val hora: String? = null,
    val nivel: NivelGrupo = NivelGrupo.todos,
    val ritmoSegKm: Int? = null,
    val cupo: Int? = null,
    val propietarioId: String? = null,
    /** Migracion 058: frase del club y enlace externo (pagina, Instagram). */
    val frase: String = "",
    val enlace: String? = null,
)

/** Datos del formulario de registro o edicion. */
data class BorradorClub(
    val tipo: TipoClub = TipoClub.grupo,
    val nombre: String = "",
    val descripcion: String = "",
    val ciudad: String = "Loja",
    val contacto: String = "",
    val conAprobacion: Boolean = false,
    val comunidadId: String? = null,
    val lugarEncuentro: String = "",
    val lat: Double? = null,
    val lng: Double? = null,
    val dias: List<Int> = emptyList(),
    val hora: String = "",
    val nivel: NivelGrupo = NivelGrupo.todos,
    val ritmo: String = "",
    val cupo: String = "",
    /** Frase del club y enlace externo (058). */
    val frase: String = "",
    val enlace: String = "",
)

data class MiembroClub(val usuarioId: String, val nombre: String, val rol: RolClub, val activo: Boolean)

data class PostClub(val id: String, val usuarioId: String, val nombre: String, val texto: String, val creadoMs: Long? = null)

data class EstadoEvento(val inscritos: Int, val enEspera: Int, val cupo: Int?, val miEstado: String?, val miPosicion: Int?)

data class CorredorEvento(
    val usuarioId: String, val nombre: String, val distanciaM: Double, val segundos: Int,
    val lat: Double?, val lng: Double?, val oculto: Boolean, val terminado: Boolean, val puntos: List<Pair<Double, Double>>,
)

data class DiaCalendario(val dia: Int, val delMes: Boolean, val eventos: List<Evento>, val inicioMs: Long)

@Serializable
enum class PestanaEventos(val etiqueta: String) { Proximos("Próximos"), MisEventos("Mis eventos"), Pasados("Pasados") }

data class Coordenada(val lat: Double, val lng: Double)

/** Sesion en vivo tal como la ve un espectador (misma forma que la web, lib/enVivo.ts). */
data class SesionEnVivo(
    val id: String,
    val userId: String,
    val nombre: String,
    val publica: Boolean,
    val inicioMs: Long,
    val finMs: Long?,
    /** Posicion oculta mientras esta cerca de casa. */
    val oculta: Boolean,
    val ultimaMs: Long?,
    val posicion: Coordenada?,
    val puntos: List<Coordenada>,
    val distanciaKm: Double,
    val segundos: Int,
) {
    fun activa(ahoraMs: Long = ahoraMs()) = finMs == null && ahoraMs - (ultimaMs ?: inicioMs) < 15 * 60_000L
}

/** Publicacion del feed: actividad de la comunidad o carrera publica propia. */
data class Publicacion(
    val id: String,
    val autor: String,
    val propia: Boolean,
    val indice: Int,
    val cuando: String,
    val titulo: String,
    val distanciaKm: Double,
    val segundos: Int,
    val ritmoSegKm: Int?,
    val likesBase: Int,
    val comentariosBase: Int,
    val puntos: List<PuntoGps> = emptyList(),
    /** Id del autor en Supabase (publicaciones reales). */
    val autorId: String? = null,
    /** true si viene de la base: likes y comentarios se guardan en post_likes/post_comments. */
    val remota: Boolean = false,
    /** Me gusta del usuario actual (solo remotas). */
    val meGusta: Boolean = false,
    val inicioMs: Long = 0L,
    val clienteId: String? = null,
    /** Desnivel positivo (m). */
    val desnivelM: Int = 0,
    /** URLs publicas de las fotos. */
    val imagenes: List<String> = emptyList(),
    val compartidos: Int = 0,
    val compartida: Boolean = false,
    /** Km publicos acumulados del autor (nivel); null si no viene del servidor. */
    val autorKm: Double? = null,
    /** Ultimo comentario (autor, texto) para la vista previa. */
    val ultimoComentario: Pair<String, String>? = null,
    /** Nombre de usuario real del autor (profiles.username), sin arroba; null si no se conoce. */
    val usuario: String? = null,
)

/** Nivel del corredor segun km acumulados (misma regla que la web nivelCorredor). */
fun nivelCorredor(km: Double): String = when {
    km >= 500 -> "Gacela Élite"
    km >= 150 -> "Gacela Avanzada"
    km >= 30 -> "Gacela Intermedia"
    else -> "Gacela Principiante"
}

/** Comentario de una publicacion del feed (post_comments). */
data class ComentarioFeed(val id: String, val autorId: String, val autor: String, val texto: String)

enum class FiltroFeed(val etiqueta: String) { Todos("Para ti"), Siguiendo("Siguiendo"), Comunidad("Comunidad"), Mias("Mis carreras") }

/** Corredor que aparece en Buscar corredores (columnas publicas de profiles, igual que la web). */
data class CorredorPublico(
    val id: String,
    val nombre: String,
    val username: String,
    val foto: String? = null,
    val ubicacion: String = "",
    val frase: String = "",
)
