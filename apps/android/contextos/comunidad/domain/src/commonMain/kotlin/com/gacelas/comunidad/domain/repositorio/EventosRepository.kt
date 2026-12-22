package com.gacelas.comunidad.domain.repositorio

import com.gacelas.comunidad.domain.modelo.BorradorClub
import com.gacelas.comunidad.domain.modelo.Club
import com.gacelas.comunidad.domain.modelo.ComentarioFeed
import com.gacelas.comunidad.domain.modelo.Publicacion
import com.gacelas.comunidad.domain.modelo.CorredorEvento
import com.gacelas.comunidad.domain.modelo.EstadoEvento
import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.modelo.MiembroClub
import com.gacelas.comunidad.domain.modelo.Notificacion
import com.gacelas.comunidad.domain.modelo.PostClub
import com.gacelas.comunidad.domain.modelo.RolClub
import com.gacelas.comunidad.domain.modelo.SesionEnVivo
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.StateFlow

/** Eventos creados por el usuario e inscripciones. Hoy local; preparado para Supabase. */
interface EventosRepository {
    val creados: Flow<List<Evento>>
    val inscritos: Flow<Set<String>>
    suspend fun crear(evento: Evento)
    suspend fun alternarInscripcion(id: String)
    /** Ultimo comprobante del usuario para un evento pagado; null si no envio ninguno. */
    suspend fun miPago(eventId: String): com.gacelas.comunidad.domain.modelo.PagoEvento? = null
    /** Sube el comprobante (imagen o PDF, hasta 5 MB) y llama a enviar_comprobante. */
    suspend fun enviarComprobante(eventId: String, bytes: ByteArray, tipo: String, extension: String, monto: Double?, referencia: String?) {
        throw UnsupportedOperationException("Necesitas conexión para enviar el comprobante")
    }
}

/** Notificaciones de la cuenta (servidor). La implementa data.SupabaseNotificacionesRepository. */
interface NotificacionesRepository {
    val lista: StateFlow<List<Notificacion>>
    suspend fun refrescar()
    suspend fun marcarLeidas(ids: Collection<String>)
}

/** Clubes: lista con los mios. La implementa data.SupabaseClubesRepository. */
interface ClubesRepository {
    suspend fun listar(): Pair<List<Club>, Set<String>>
    /** Km de los miembros de cada grupo en las ultimas [semanas] (RPC km_grupos, como la web). */
    suspend fun kmGrupos(semanas: Int): Map<String, Double> = emptyMap()
    suspend fun miId(): String? = null
    suspend fun crear(nombre: String, descripcion: String, ubicacion: String, conAprobacion: Boolean): String = throw UnsupportedOperationException()
    /** Registra una comunidad o grupo; el creador queda como owner (trigger de la base). */
    suspend fun crear(b: BorradorClub): String = crear(b.nombre, b.descripcion, b.ciudad, b.conAprobacion)
    suspend fun editar(id: String, b: BorradorClub) {}
    suspend fun eliminar(id: String) {}
    suspend fun detalle(id: String): Club? = null
    suspend fun miembros(id: String): List<MiembroClub> = emptyList()
    suspend fun unirse(id: String) {}
    suspend fun salir(id: String, usuario: String? = null) {}
    suspend fun aprobar(id: String, usuario: String) {}
    suspend fun cambiarRol(id: String, usuario: String, rol: RolClub) {}
    suspend fun posts(id: String): List<PostClub> = emptyList()
    suspend fun publicar(id: String, texto: String) {}
    /** Borra una publicacion del muro (la autora o un admin; la RLS lo comprueba). */
    suspend fun borrarPost(postId: String) {}
    suspend fun eventos(id: String): List<Evento> = emptyList()
    suspend fun evento(id: String): Evento? = null
    suspend fun estadoEvento(id: String): EstadoEvento? = null
    suspend fun corredores(id: String): List<CorredorEvento> = emptyList()
    /** Galeria del club (club_images), en orden. */
    suspend fun imagenes(id: String): List<com.gacelas.comunidad.domain.modelo.ImagenClub> = emptyList()
}

/** Carreras en vivo: compartir posicion y ver sesiones de otros. */
interface EnVivoRepository {
    var eventoId: String?
    val sesionId: String?
    /** Ultimo envio: true visible, false oculto cerca de casa, null sin envios. */
    val visible: Boolean?
    suspend fun iniciar(): String?
    suspend fun enviar(lat: Double, lng: Double, distanciaKm: Double, segundos: Int): Boolean
    suspend fun terminar()
    suspend fun listar(): List<SesionEnVivo>
    suspend fun leer(id: String): SesionEnVivo?
}

/** Feed social desde Supabase (RPC feed_comunidad, post_likes, post_comments, follows). */
interface FeedRepository {
    /** Publicaciones visibles para el usuario; null si no hay sesion o red. */
    suspend fun publicaciones(): List<Publicacion>?
    suspend fun alternarMeGusta(id: String, activo: Boolean)
    suspend fun comentarios(id: String): List<ComentarioFeed>
    suspend fun comentar(id: String, texto: String)
    suspend fun siguiendo(): Set<String>
    suspend fun alternarSeguir(id: String): Set<String>
    /** Numero de corredores que siguen al usuario. */
    suspend fun seguidores(): Int = 0
    /** Buscar corredores por nombre o usuario (vacio = sugeridos); sin sesion, lista vacia. */
    suspend fun buscarCorredores(consulta: String): List<com.gacelas.comunidad.domain.modelo.CorredorPublico> = emptyList()
    /** Compartir (repost) o dejar de compartir una carrera publica. */
    suspend fun alternarCompartida(id: String, activo: Boolean) {}
    /** Sube una foto a una carrera propia (post-images) y devuelve su URL publica. */
    suspend fun subirFoto(id: String, bytes: ByteArray, tipo: String, posicion: Int): String = throw UnsupportedOperationException()
}
