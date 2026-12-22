package com.gacelas.comunidad

import com.gacelas.comunidad.domain.modelo.BorradorClub
import com.gacelas.comunidad.domain.modelo.Club
import com.gacelas.comunidad.domain.modelo.TipoClub
import com.gacelas.comunidad.domain.reglas.FormularioClubReglas
import com.gacelas.comunidad.domain.reglas.PasoClub
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class FormularioClubTest {
    private val r = FormularioClubReglas

    @Test fun pasosYControles() {
        assertEquals(listOf(PasoClub.Quienes, PasoClub.Entrenamientos, PasoClub.Imagen), r.pasos(TipoClub.grupo))
        assertEquals(listOf(PasoClub.Quienes, PasoClub.Imagen), r.pasos(TipoClub.comunidad))
        assertEquals("5:45", r.ritmoCorto(r.ajustarRitmo(330, 15)))
        assertEquals(150, r.ajustarRitmo(150, -15))
        assertEquals(900, r.ajustarRitmo(895, 15))
        assertEquals(15, r.ajustarCupo(20, -5))
        assertEquals(2, r.ajustarCupo(3, -5))
        assertEquals(1000, r.ajustarCupo(998, 5))
        assertEquals(360, r.ritmoSeg(BorradorClub(ritmo = "6:00")))
        assertNull(r.ritmoSeg(BorradorClub()))
    }

    @Test fun cadaPasoRevisaLoSuyo() {
        val b = BorradorClub(nombre = "Trail Villonaco", hora = "25:00")
        assertEquals("El nombre debe tener al menos 3 letras", r.errorPaso(PasoClub.Quienes, b.copy(nombre = "ab"), emptyList()))
        assertEquals(
            "Ya existe un grupo con ese nombre",
            r.errorPaso(PasoClub.Quienes, b.copy(nombre = "trail  villonaco"), listOf(Club("x", "Trail Villonaco", "", "Loja", false, 1))),
        )
        assertNull(r.errorPaso(PasoClub.Quienes, b, emptyList()))
        assertEquals("Escribe la hora como 06:00", r.errorPaso(PasoClub.Entrenamientos, b, emptyList()))
        assertEquals("El contacto es demasiado largo", r.errorPaso(PasoClub.Imagen, b.copy(hora = "06:00", contacto = "x".repeat(201)), emptyList()))
    }
}
