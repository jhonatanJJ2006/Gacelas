package com.gacelas.comunidad.domain.reglas

import com.gacelas.comunidad.domain.modelo.Evento

/** Mismas reglas que la web (contexts/eventos/domain/oficiales.ts): los eventos de Gacelas primero. */
object EquipoGacelas {
    const val NOMBRE = "Gacelas Running Team"
    const val USUARIO = "gacelasrunningteam"
    const val INSTAGRAM = "https://www.instagram.com/gacelasrunningteam/"
}

/** Separa los eventos oficiales de Gacelas de los de la comunidad, sin cambiar su orden. */
fun separarOficiales(eventos: List<Evento>): Pair<List<Evento>, List<Evento>> = eventos.partition { it.oficial }

/** Enlace a la publicacion original; solo https para no abrir enlaces raros. */
fun enlaceFuente(e: Evento): String? = e.fuenteUrl?.trim()?.takeIf { it.startsWith("https://", ignoreCase = true) }
