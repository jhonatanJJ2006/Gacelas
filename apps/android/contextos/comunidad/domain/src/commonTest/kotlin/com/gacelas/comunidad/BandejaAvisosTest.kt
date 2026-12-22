package com.gacelas.comunidad

import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.modelo.Notificacion
import com.gacelas.comunidad.domain.modelo.TipoNotificacion
import com.gacelas.comunidad.domain.reglas.AccionAviso
import com.gacelas.comunidad.domain.reglas.BandejaAvisos
import kotlinx.datetime.TimeZone
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class BandejaAvisosTest {
    private val hoy = 1_766_379_600_000L // 2025-12-22 05:00 UTC
    private val h = 3_600_000L
    private fun n(id: String, tipo: TipoNotificacion, usuario: String, creado: Long? = hoy + h, link: String? = "/c/1", leida: Boolean = false) =
        Notificacion(id, tipo, usuario, "aplaudió tu carrera de 6,4 km", "", leida, link, creadoMs = creado)

    @Test fun agrupaPorDiaYJuntaAplausos() {
        assertEquals("Hoy", BandejaAvisos.grupoDia(hoy + 2 * h, hoy))
        assertEquals("Ayer", BandejaAvisos.grupoDia(hoy - 2 * h, hoy))
        assertEquals("Esta semana", BandejaAvisos.grupoDia(hoy - 4 * 24 * h, hoy))
        assertEquals("Antes", BandejaAvisos.grupoDia(hoy - 9 * 24 * h, hoy))
        assertEquals("Recientes", BandejaAvisos.grupoDia(null, hoy))
        val s = BandejaAvisos.agrupar(
            listOf(n("1", TipoNotificacion.Like, "Diego Vera"), n("2", TipoNotificacion.Seguidor, "Pablo Mora"), n("3", TipoNotificacion.Like, "Ana Torres", leida = true), n("4", TipoNotificacion.Like, "Luis Ruiz", creado = hoy - h)),
            hoy,
        )
        assertEquals(listOf("Hoy", "Ayer"), s.map { it.grupo })
        assertEquals(listOf("1", "3"), s[0].avisos[0].ids)
        assertEquals(false, s[0].avisos[0].leida)
        assertEquals(2, s[0].avisos.size)
        assertEquals("Diego, Ana y 4 más", BandejaAvisos.textoNombres(listOf("Diego Vera", "Ana Torres", "a", "b", "c", "d")))
        assertEquals("Diego y Ana", BandejaAvisos.textoNombres(listOf("Diego Vera", "Ana Torres")))
        assertEquals("aplaudieron tu carrera de 6,4 km", BandejaAvisos.mensaje("aplaudió tu carrera de 6,4 km", 2))
    }

    @Test fun filtrosAccionesYEventos() {
        val l = listOf(n("1", TipoNotificacion.Like, "A"), n("2", TipoNotificacion.Evento, "B", leida = true), n("3", TipoNotificacion.EnVivo, "C"), n("4", TipoNotificacion.Pago, "D"))
        assertEquals(listOf("1"), BandejaAvisos.filtrar(l, "Social").map { it.id })
        assertEquals(listOf("2", "4"), BandejaAvisos.filtrar(l, "Eventos").map { it.id })
        assertEquals(listOf("1", "3", "4"), BandejaAvisos.filtrar(l, "Sin leer").map { it.id })
        assertEquals(AccionAviso.Seguir, BandejaAvisos.accion(TipoNotificacion.Seguidor))
        assertNull(BandejaAvisos.accion(TipoNotificacion.Comentario))
        assertEquals("PM", BandejaAvisos.iniciales("Pablo Mora"))
        fun ev(id: String, ms: Long) = Evento(id, "E$id", "", "", "", "", 0, 5, inicioMs = ms)
        val evs = listOf(ev("a", hoy + 50 * h), ev("b", hoy + 30 * h), ev("c", hoy + 10 * h))
        assertEquals("b", BandejaAvisos.proximoEvento(evs, setOf("a", "b"), hoy)?.id)
        assertNull(BandejaAvisos.proximoEvento(evs, emptySet(), hoy))
        assertEquals("Es mañana", BandejaAvisos.recordatorio(hoy + 30 * h, hoy))
        assertEquals("Es hoy", BandejaAvisos.recordatorio(hoy + 3 * h, hoy))
        assertEquals("LUN" to 22, BandejaAvisos.hojaCalendario(hoy, TimeZone.UTC))
    }
}
