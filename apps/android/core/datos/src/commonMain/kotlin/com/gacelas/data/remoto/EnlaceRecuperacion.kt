package com.gacelas.data.remoto

/** Enlace del correo para crear una contrasena nueva (el mismo que usa la web). */
object EnlaceRecuperacion {
    const val URL = "https://gacelas.vercel.app/nueva-contrasena"

    /** True si el enlace abre la pantalla de contrasena nueva. */
    fun esDeRecuperacion(enlace: String?): Boolean =
        enlace != null && Regex("^https://gacelas\\.vercel\\.app/nueva-contrasena(?:[/?#]|$)").containsMatchIn(enlace.trim())

    /** Fragmento con la sesion (access_token, refresh_token, ...) si es un enlace de recuperacion; si no, null. */
    fun fragmento(enlace: String?): String? {
        if (!esDeRecuperacion(enlace)) return null
        val f = enlace!!.substringAfter('#', "")
        val partes = f.split('&').mapNotNull { p -> p.split('=', limit = 2).takeIf { it.size == 2 }?.let { it[0] to it[1] } }.toMap()
        val completo = partes["type"] == "recovery" && listOf("access_token", "refresh_token", "expires_in", "token_type").all { !partes[it].isNullOrBlank() }
        return f.takeIf { completo }
    }
}
