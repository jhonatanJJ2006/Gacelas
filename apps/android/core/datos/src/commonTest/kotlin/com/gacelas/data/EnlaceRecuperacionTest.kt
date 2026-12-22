package com.gacelas.data

import com.gacelas.data.remoto.EnlaceRecuperacion
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class EnlaceRecuperacionTest {
    private val sesion = "access_token=a.b.c&expires_in=3600&refresh_token=r1&token_type=bearer&type=recovery"

    @Test fun reconoceSoloElEnlaceDeLaWeb() {
        assertTrue(EnlaceRecuperacion.esDeRecuperacion(EnlaceRecuperacion.URL + "#" + sesion))
        assertFalse(EnlaceRecuperacion.esDeRecuperacion("https://gacelas.vercel.app/seguir/abc123"))
        assertFalse(EnlaceRecuperacion.esDeRecuperacion("https://gacelas.vercel.app.otro.com/nueva-contrasena#$sesion"))
        assertFalse(EnlaceRecuperacion.esDeRecuperacion(null))
    }

    @Test fun devuelveElFragmentoSoloSiEsDeRecuperacionYCompleto() {
        assertEquals(sesion, EnlaceRecuperacion.fragmento(EnlaceRecuperacion.URL + "#" + sesion))
        assertNull(EnlaceRecuperacion.fragmento(EnlaceRecuperacion.URL + "#" + sesion.replace("recovery", "signup")))
        assertNull(EnlaceRecuperacion.fragmento(EnlaceRecuperacion.URL + "#error=access_denied&error_code=otp_expired"))
        assertNull(EnlaceRecuperacion.fragmento(EnlaceRecuperacion.URL))
    }
}
