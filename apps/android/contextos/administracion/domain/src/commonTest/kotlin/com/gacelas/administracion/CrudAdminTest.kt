package com.gacelas.administracion

import com.gacelas.administracion.domain.ClubAdmin
import com.gacelas.administracion.domain.EventoAdmin
import com.gacelas.administracion.domain.PerfilEditable
import com.gacelas.administracion.domain.RutaAdmin
import com.gacelas.administracion.domain.SeccionAdmin
import com.gacelas.administracion.domain.coincideBusqueda
import com.gacelas.administracion.domain.paginar
import com.gacelas.administracion.domain.validarClub
import com.gacelas.administracion.domain.validarEvento
import com.gacelas.administracion.domain.validarPerfil
import com.gacelas.administracion.domain.validarRuta
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class CrudAdminTest {
    @Test fun nueveSeccionesComoLaWeb() {
        assertEquals(
            listOf("Resumen", "SOS y en vivo", "Moderación", "Usuarios", "Rutas", "Eventos", "Clubes", "Estadísticas", "Ajustes"),
            SeccionAdmin.entries.map { it.titulo },
        )
    }

    @Test fun paginaAjustaElRango() {
        val p = paginar((1..19).toList(), 5, tam = 8)
        assertEquals(2, p.pagina)
        assertEquals(listOf(17, 18, 19), p.items)
        assertEquals(3, p.paginas)
        assertFalse(p.haySiguiente)
        assertTrue(paginar(emptyList<Int>(), 0).items.isEmpty())
    }

    @Test fun buscaSinTildes() {
        assertTrue(coincideBusqueda("jipíro", "Parque Jipiro"))
        assertTrue(coincideBusqueda("", "x"))
        assertFalse(coincideBusqueda("pavas", "Jipiro", null))
    }

    @Test fun validaRuta() {
        assertTrue(validarRuta(RutaAdmin("", "Jipiro", 3.2, "Fácil")).isEmpty())
        val e = validarRuta(RutaAdmin("", "J", 0.0, "Rara"))
        assertEquals(setOf("nombre", "distancia", "dificultad"), e.keys)
    }

    @Test fun validaClubEventoYPerfil() {
        assertEquals(setOf("nombre"), validarClub(ClubAdmin("", "Ab", "")).keys)
        assertTrue("lugar" in validarEvento(EventoAdmin(null, "Carrera 10K", publicado = true, iniciaEn = "2026-12-20T07:00")).keys)
        assertTrue(validarPerfil(PerfilEditable("ana.run")).isEmpty())
        assertTrue("username" in validarPerfil(PerfilEditable("Ana Run")).keys)
    }

    @Test fun eventoPagadoValidaLaCuentaParaTransferir() {
        val base = EventoAdmin(null, "Carrera 10K", lugar = "Parque", publicado = true, iniciaEn = "2026-12-20T07:00", esPagado = true, precio = 15.0, moneda = "USD")
        val bien = base.copy(pagoBanco = "Banco de Loja", pagoTipoCuenta = "ahorros", pagoNumeroCuenta = "2900 1234-56", pagoTitular = "Runcity", pagoIdentificacion = "1190012345001")
        assertTrue(listOf("banco", "tipoCuenta", "numeroCuenta", "titular", "identificacion").none { it in validarEvento(bien).keys })
        val mal = validarEvento(base.copy(pagoTipoCuenta = "nomina", pagoNumeroCuenta = "12a", pagoIdentificacion = "123"))
        assertTrue("tipoCuenta" in mal.keys)
        assertTrue("numeroCuenta" in mal.keys)
        assertTrue("identificacion" in mal.keys)
        // Un evento gratis no exige ni revisa la cuenta.
        assertFalse("numeroCuenta" in validarEvento(base.copy(esPagado = false, pagoNumeroCuenta = "12a")).keys)
    }
}
