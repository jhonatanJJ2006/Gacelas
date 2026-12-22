package com.gacelas.rutas

import com.gacelas.rutas.domain.modelo.Dificultad
import com.gacelas.rutas.domain.repositorio.PublicadorRutas
import com.gacelas.rutas.presentation.DibujarRutaViewModel
import com.gacelas.rutas.presentation.cerrarVuelta
import com.gacelas.rutas.presentation.dificultadSugerida
import com.gacelas.rutas.presentation.haversineKm
import com.gacelas.rutas.presentation.idaYVuelta
import com.gacelas.rutas.presentation.marcasKm
import com.gacelas.rutas.presentation.minutosARitmo
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

@OptIn(ExperimentalCoroutinesApi::class)
class DibujarRutaTest {
    @BeforeTest fun antes() = Dispatchers.setMain(UnconfinedTestDispatcher())
    @AfterTest fun despues() = Dispatchers.resetMain()

    @Test fun dibujaValidaYPublica() = runTest {
        var creada: List<Any?>? = null
        var falla = false
        val pub = object : PublicadorRutas {
            override suspend fun crear(nombre: String, descripcion: String, dificultad: Dificultad, etiquetas: List<String>, puntos: List<Pair<Double, Double>>, elevacionM: Int, actividadId: String?, perfil: List<Int>, origen: String): String {
                if (falla) error("sin red")
                creada = listOf(nombre, descripcion, dificultad, etiquetas, puntos.size, elevacionM, perfil, origen); return "r1"
            }
            override suspend fun pendiente(id: String) = id == "r1"
        }
        val vm = DibujarRutaViewModel(pub, { p -> p.map { 2000 + it.first.toInt() } }, { it.size * 10 })
        val avisos = mutableListOf<String>()
        val ids = mutableListOf<String>()
        vm.publicar({ avisos += it }, { ids += it })
        assertEquals("Ponle un nombre de al menos 3 letras", avisos.last())
        vm.nombre("  Jipiro  "); vm.publicar({ avisos += it }, { ids += it })
        assertEquals("Toca el mapa al menos dos veces", avisos.last())
        vm.agregar(-3.99, -79.20); vm.agregar(-3.98, -79.20); vm.agregar(0.0, 0.0); vm.deshacer()
        assertEquals(2, vm.estado.value.puntos.size)
        assertTrue(vm.estado.value.km in 1.10..1.12)
        vm.alternarEtiqueta("parque"); vm.alternarEtiqueta("x"); vm.alternarEtiqueta("x"); vm.dificultad(Dificultad.Facil)
        vm.publicar({ avisos += it }, { ids += it })
        assertEquals(listOf("r1"), ids)
        assertEquals("Sin conexión: la ruta quedó en el celular y se publicará al volver la red", avisos.last())
        assertEquals(listOf("Jipiro", "", Dificultad.Facil, listOf("parque"), 2, 20, listOf(1997, 1997), "dibujada"), creada)
        falla = true
        val vm2 = DibujarRutaViewModel(pub, { emptyList() }, { 0 })
        vm2.nombre("Ruta"); vm2.agregar(0.0, 0.0); vm2.agregar(0.0, 1.0)
        vm2.publicar({ avisos += it }, { ids += it })
        assertEquals("sin red", avisos.last()); assertFalse(vm2.estado.value.guardando)
        DibujarRutaViewModel(null, { emptyList() }, { 0 }).publicar({ avisos += it }, {})
        assertEquals("Inicia sesión para publicar rutas", avisos.last())
        assertEquals(111.19, haversineKm(0.0 to 0.0, 0.0 to 1.0), 0.01)
    }

    @Test fun deshaceRehaceYCierraLaVuelta() = runTest {
        val vm = DibujarRutaViewModel(null, { p -> p.map { 2000 } + listOf(2100) }, { 100 })
        vm.agregar(0.0, 0.0); vm.agregar(0.0, 0.01); vm.agregar(0.01, 0.01)
        vm.deshacer(); vm.deshacer()
        assertEquals(1, vm.estado.value.puntos.size)
        vm.rehacer()
        assertEquals(2, vm.estado.value.puntos.size)
        vm.cerrarVuelta()
        assertEquals(listOf(0.0 to 0.0, 0.0 to 0.01, 0.0 to 0.0), vm.estado.value.puntos)
        vm.deshacer(); vm.idaYVuelta()
        assertEquals(listOf(0.0 to 0.0, 0.0 to 0.01, 0.0 to 0.0), vm.estado.value.puntos)
        assertTrue(vm.estado.value.adelante.isEmpty())
        vm.borrar(); vm.deshacer()
        assertEquals(3, vm.estado.value.puntos.size)
        val avisos = mutableListOf<String>()
        vm.medirAltura()
        assertEquals(100, vm.estado.value.subidaM)
        vm.siguiente { avisos += it }
        assertEquals(2, vm.estado.value.paso)
        vm.volverAlMapa(); vm.borrar(); vm.siguiente { avisos += it }
        assertEquals(1, vm.estado.value.paso)
        assertEquals("Toca el mapa al menos dos veces para trazar la ruta", avisos.last())
    }

    @Test fun reglasDelDibujo() {
        val ida = listOf(0.0 to 0.0, 0.0 to 0.01)
        assertEquals(ida, cerrarVuelta(ida + (0.0 to 0.0001)).dropLast(1))
        assertEquals(ida + (0.0 to 0.0001), cerrarVuelta(ida + (0.0 to 0.0001)))
        assertEquals(listOf(0.0 to 0.0, 0.0 to 0.01, 0.0 to 0.0), idaYVuelta(ida))
        // 0,03 grados de longitud en el ecuador son unos 3,3 km: tres marcas.
        val marcas = marcasKm(listOf(0.0 to 0.0, 0.0 to 0.03))
        assertEquals(3, marcas.size)
        assertEquals(1.0, haversineKm(0.0 to 0.0, marcas[0]), 0.001)
        assertEquals(Dificultad.Facil, dificultadSugerida(4.0, 50))
        assertEquals(Dificultad.Moderado, dificultadSugerida(8.0, 50))
        assertEquals(Dificultad.Dificil, dificultadSugerida(5.0, 320))
        assertEquals(60, minutosARitmo(10.0, null))
        assertEquals(50, minutosARitmo(10.0, 300))
    }
}
