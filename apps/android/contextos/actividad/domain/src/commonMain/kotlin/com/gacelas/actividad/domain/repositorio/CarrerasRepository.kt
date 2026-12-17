package com.gacelas.actividad.domain.repositorio

import com.gacelas.actividad.domain.modelo.Carrera
import kotlinx.coroutines.flow.Flow

/** Historial de carreras (puerto del dominio). Lo implementan LocalCarrerasRepository y SupabaseCarrerasRepository. */
interface CarrerasRepository {
    val carreras: Flow<List<Carrera>>
    suspend fun guardar(carrera: Carrera)
    suspend fun eliminar(id: String)

    /** Sube la foto del resumen de una carrera ya guardada en el servidor. False si no se pudo. */
    suspend fun subirFoto(id: String, bytes: ByteArray, tipo: String): Boolean = false
}
