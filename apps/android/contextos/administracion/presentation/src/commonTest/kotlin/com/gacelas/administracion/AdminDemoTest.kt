package com.gacelas.administracion

import com.gacelas.administracion.domain.EstadoReporte
import com.gacelas.administracion.domain.etiquetaMotivo
import com.gacelas.administracion.infrastructure.AdminRepositorioDemo
import kotlinx.coroutines.test.runTest
import kotlinx.datetime.Instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours

/** El modo demo debe verse lleno sin importar la fecha: todo se calcula desde "ahora". */
class AdminDemoTest {
    private val ahora = Instant.parse("2027-03-10T15:00:00Z")
    private val repo = AdminRepositorioDemo(ahora)

    @Test
    fun hayEventosProximosYLaMetricaLosCuenta() = runTest {
        val futuros = repo.eventos().filter { Instant.parse(it.iniciaEn!!) > ahora }
        assertTrue(futuros.isNotEmpty())
        assertEquals(futuros.count { it.publicado }.toLong(), repo.metricas().eventosProximos)
        assertEquals(6L, repo.metricas().rutas)
    }

    @Test
    fun sosActivoYAccesosRecientes() = runTest {
        val sos = repo.escenarioVivo().sos.first { it.activa }
        assertTrue(ahora - Instant.parse(sos.ultimaEn!!) < 1.hours)
        val accesos = repo.usuarios().mapNotNull { it.ultimoAcceso }.map { Instant.parse(it) }
        assertTrue(accesos.isNotEmpty() && accesos.all { ahora - it < 2.days })
        assertTrue(repo.reportes(EstadoReporte.Pendiente, null).isNotEmpty())
    }

    @Test
    fun importacionEcuDelMesAnteriorYVersionEstable() = runTest {
        assertEquals("2027-02", repo.importacionesEcu().first().periodo)
        assertEquals("1.0.2", repo.versionesPublicadas().first { it.estable }.versionName)
        assertEquals(30, repo.estadisticas("2027-02-09", "2027-03-10").serie.size)
    }

    @Test
    fun motivoSegunTipo() {
        assertEquals("Incidente falso o exagerado", etiquetaMotivo("incidente", "falso"))
        assertEquals("Spam o publicidad", etiquetaMotivo("post", "spam"))
    }
}

class FormatoAdminTest {
    @Test
    fun fechasEnHoraDeLoja() {
        // 19:00 en Loja es 00:00 UTC del dia siguiente: se muestra el dia de Loja.
        assertEquals("2026-12-01", com.gacelas.administracion.presentation.fechaLocal("2026-12-02T00:00:00+00:00"))
        assertEquals("2026-12-01 19:00", com.gacelas.administracion.presentation.fechaHoraLocal("2026-12-02T00:00:00Z"))
        assertEquals("2026-12-01T19:00", com.gacelas.administracion.presentation.entradaEvento("2026-12-02T00:00:00+00:00"))
    }

    @Test
    fun cifrasEsEc() {
        assertEquals("2.418", com.gacelas.administracion.presentation.cifra(2418))
        assertEquals("6.120,4", com.gacelas.administracion.presentation.kmTexto(6120.4))
        assertEquals("5,0", com.gacelas.administracion.presentation.kmTexto(5.0))
    }
}
