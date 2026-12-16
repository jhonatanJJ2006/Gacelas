package com.gacelas.rutas.domain.repositorio

import com.gacelas.rutas.domain.modelo.ResenaRuta
import com.gacelas.rutas.domain.modelo.Ruta
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/** Rutas de la comunidad (lectura y acciones sociales). La implementa data.ExplorarRepository. */
interface ExplorarRutas {
    /** null hasta cargar o si el servidor falla. */
    val rutas: StateFlow<List<Ruta>?>
    val meGusta: StateFlow<Set<String>>
    /** Ruta que siguio cada carrera del usuario (route_runs): id de carrera -> id de ruta. */
    val corridas: StateFlow<Map<String, String>> get() = SIN_CORRIDAS
    suspend fun refrescar()
    suspend fun cercanas(lat: Double, lng: Double): Map<String, Double>
    suspend fun resenas(id: String): List<ResenaRuta>
    suspend fun fotos(id: String): List<String>
    /** (nombre, veces) visibles y total de personas. */
    suspend fun corredores(id: String): Pair<List<Pair<String, Int>>, Int>
    suspend fun subirFoto(id: String, bytes: ByteArray, tipo: String)
    suspend fun alternarMeGusta(id: String)
    suspend fun resenar(id: String, estrellas: Int, comentario: String)
}

private val SIN_CORRIDAS: StateFlow<Map<String, String>> = MutableStateFlow(emptyMap())

/** Publicar rutas dibujadas (o de una actividad). La implementa data.SupabaseExplorarRepository. */
interface PublicadorRutas {
    suspend fun crear(
        nombre: String, descripcion: String, dificultad: com.gacelas.rutas.domain.modelo.Dificultad, etiquetas: List<String>,
        puntos: List<Pair<Double, Double>>, elevacionM: Int, actividadId: String?, perfil: List<Int> = emptyList(), origen: String = "actividad",
    ): String
    /** true si la ruta quedo en el celular esperando red. */
    suspend fun pendiente(id: String): Boolean
}

/** Puerto unificado de rutas de la comunidad. Lo implementa [com.gacelas.rutas.infrastructure.SupabaseExplorarRepository]. */
interface ExplorarRepository : ExplorarRutas, PublicadorRutas {
    suspend fun subirPendientes(): Int
    suspend fun registrarCorrida(rutaId: String, actividadId: String)
}
