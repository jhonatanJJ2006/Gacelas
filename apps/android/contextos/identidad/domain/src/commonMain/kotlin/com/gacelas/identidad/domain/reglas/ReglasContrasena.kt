package com.gacelas.identidad.domain.reglas

/** Regla que la pantalla de contrasena nueva marca mientras la persona escribe (igual que la web). */
data class ReglaContrasena(val texto: String, val cumple: Boolean)

object ReglasContrasena {
    /** Las mismas que exige [ValidacionAuth.password], mas evitar el propio correo. */
    fun reglas(password: String, email: String = ""): List<ReglaContrasena> {
        val usuario = email.substringBefore('@').trim().lowercase()
        val contieneCorreo = usuario.length >= 3 && password.lowercase().contains(usuario)
        return listOf(
            ReglaContrasena("Al menos 8 caracteres", password.length >= 8),
            ReglaContrasena("Letras y números", password.any { it.isLetter() } && password.any { it.isDigit() }),
            ReglaContrasena("No incluye tu correo", password.isNotEmpty() && !contieneCorreo),
        )
    }

    /** De 0 (vacia) a 4 (muy buena): largo, variedad de caracteres y sin el correo. */
    fun nivel(password: String, email: String = ""): Int {
        if (password.isEmpty()) return 0
        if (!reglas(password, email).all { it.cumple }) return 1
        val variedad = listOf<(Char) -> Boolean>({ it.isLowerCase() }, { it.isUpperCase() }, { it.isDigit() }, { !it.isLetterOrDigit() })
            .count { f -> password.any(f) }
        return when {
            password.length >= 12 && variedad >= 3 -> 4
            password.length >= 10 || variedad >= 3 -> 3
            else -> 2
        }
    }

    fun textoNivel(nivel: Int): String = when (nivel) {
        1 -> "Débil"
        2 -> "Aceptable"
        3 -> "Buena"
        4 -> "Muy buena"
        else -> ""
    }
}
