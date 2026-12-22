package com.gacelas

import com.gacelas.navigation.Destinos
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class DestinosTest {
    @Test
    fun hay42PantallasUnicas() {
        assertEquals(42, Destinos.todas.size)
        assertEquals(Destinos.todas.size, Destinos.todas.toSet().size)
    }

    @Test
    fun rutasCoincidenConLaWeb() {
        val web = listOf(
            "bienvenida", "inicio-sesion", "registro", "recuperar-contrasena", "nueva-contrasena", "permisos-ubicacion",
            "inicio", "rutas", "comunidad", "comunidad/eventos", "perfil",
            "correr", "correr/en-curso", "correr/cronometro", "correr/resumen",
            "rutas/buscar", "rutas/navegacion", "comunidad/eventos/{id}", "comunidad/en-vivo", "comunidad/en-vivo/{id}", "rutas/detalle/{id}", "rutas/crear", "comunidad/clubes", "comunidad/corredores", "comunidad/clubes/{id}", "comunidad/eventos/{id}/en-vivo",
            "perfil/editar", "perfil/avatar", "ajustes", "ajustes/privacidad", "ajustes/notificaciones", "notificaciones", "ajustes/brujula", "ajustes/mapas-offline",
            "comunidad/mapa", "legal/terminos", "legal/privacidad",
        )
        // Pantallas propias de la app movil (vistas de Inicio y Perfil), aun sin ruta en la web.
        val soloMovil = setOf("inicio/semana", "inicio/pasos", "inicio/clima", "inicio/seguridad", "perfil/logros")
        assertEquals(web.toSet() + soloMovil, Destinos.todas.toSet())
    }

    @Test
    fun accesoQuedaFueraDeLaBarraInferior() {
        assertTrue(Destinos.acceso.none { it in Destinos.conBarraInferior })
        assertEquals("comunidad/eventos/7", Destinos.detalleEvento("7"))
    }
}
