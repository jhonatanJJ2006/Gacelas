package com.gacelas.comunidad.domain.reglas

import com.gacelas.comunidad.domain.modelo.CorredorPublico

/** Filtros de Buscar corredores (mismos que la web). */
enum class FiltroCorredores(val etiqueta: String) { Todos("Todos"), EnLoja("En Loja"), Siguiendo("Siguiendo") }

/**
 * Aplica el filtro y, sin texto de busqueda, pone primero a quienes aun no sigues (son las
 * sugerencias). Con busqueda se respeta el orden del servidor.
 */
fun filtrarCorredores(
    lista: List<CorredorPublico>, filtro: FiltroCorredores, siguiendo: Set<String>, consulta: String,
): List<CorredorPublico> {
    val filtrados = lista.filter {
        when (filtro) {
            FiltroCorredores.Todos -> true
            FiltroCorredores.EnLoja -> it.ubicacion.contains("loja", ignoreCase = true)
            FiltroCorredores.Siguiendo -> it.id in siguiendo
        }
    }
    return if (consulta.isBlank()) filtrados.sortedBy { it.id in siguiendo } else filtrados
}

/** Iniciales para el circulo del corredor sin foto ("Andrés Cueva" -> "AC"). */
fun inicialesCorredor(nombre: String): String {
    val partes = nombre.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
    return ((partes.getOrNull(0)?.take(1) ?: "") + (partes.getOrNull(1)?.take(1) ?: "")).uppercase().ifEmpty { "?" }
}
