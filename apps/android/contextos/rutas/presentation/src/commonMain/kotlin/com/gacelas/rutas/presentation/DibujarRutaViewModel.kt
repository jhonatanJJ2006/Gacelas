package com.gacelas.rutas.presentation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.gacelas.rutas.domain.modelo.Dificultad
import com.gacelas.rutas.domain.repositorio.PublicadorRutas
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/** Ritmo con el que se estima el tiempo cuando no hay carreras guardadas (6:00 /km), igual que la web. */
const val RITMO_DIBUJO_POR_DEFECTO = 360

/** Ruta que se esta dibujando punto a punto (lat, lng), con historial para deshacer y rehacer. */
data class DibujoRuta(
    val puntos: List<Pair<Double, Double>> = emptyList(),
    val atras: List<List<Pair<Double, Double>>> = emptyList(),
    val adelante: List<List<Pair<Double, Double>>> = emptyList(),
    /** Alturas (m) del trazo actual; vacio mientras no se han medido. */
    val alturas: List<Int> = emptyList(),
    val subidaM: Int = 0,
    /** Paso 1 = mapa, paso 2 = detalles y publicar. */
    val paso: Int = 1,
    val nombre: String = "",
    val descripcion: String = "",
    /** Dificultad que eligio la persona; null = se usa la sugerida. */
    val dificultadElegida: Dificultad? = null,
    val etiquetas: Set<String> = emptySet(),
    val guardando: Boolean = false,
) {
    val km: Double get() = puntos.zipWithNext().sumOf { (a, b) -> haversineKm(a, b) }
    val dificultad: Dificultad get() = dificultadElegida ?: dificultadSugerida(km, subidaM)
    val marcas: List<Pair<Double, Double>> get() = marcasKm(puntos)
}

/** Mismo calculo que tenia DibujarRuta en Android (radio 6371 km). */
fun haversineKm(a: Pair<Double, Double>, b: Pair<Double, Double>): Double {
    fun rad(g: Double) = g * PI / 180.0
    val dLat = rad(b.first - a.first); val dLng = rad(b.second - a.second)
    val h = sin(dLat / 2).let { it * it } + cos(rad(a.first)) * cos(rad(b.first)) * sin(dLng / 2).let { it * it }
    return 2 * 6371.0 * asin(sqrt(h))
}

/** Agrega la salida al final para cerrar la vuelta (si no esta cerrada ya, a menos de 15 m). */
fun cerrarVuelta(p: List<Pair<Double, Double>>): List<Pair<Double, Double>> =
    if (p.size < 2 || haversineKm(p.first(), p.last()) * 1000 < 15) p else p + p.first()

/** Vuelve por el mismo camino hasta la salida. */
fun idaYVuelta(p: List<Pair<Double, Double>>): List<Pair<Double, Double>> =
    if (p.size < 2) p else p + p.dropLast(1).reversed()

/** Puntos donde se cumple cada kilometro entero del trazo, para marcarlos en el mapa. */
fun marcasKm(p: List<Pair<Double, Double>>): List<Pair<Double, Double>> {
    val marcas = mutableListOf<Pair<Double, Double>>()
    var acumulado = 0.0
    for ((a, b) in p.zipWithNext()) {
        val tramo = haversineKm(a, b) * 1000
        while (tramo > 0 && acumulado + tramo >= (marcas.size + 1) * 1000.0) {
            val t = ((marcas.size + 1) * 1000.0 - acumulado) / tramo
            marcas += (a.first + (b.first - a.first) * t) to (a.second + (b.second - a.second) * t)
        }
        acumulado += tramo
    }
    return marcas
}

/** Dificultad que se sugiere por distancia y subida; la persona puede cambiarla. */
fun dificultadSugerida(km: Double, subidaM: Int): Dificultad = when {
    km > 12 || subidaM > 300 -> Dificultad.Dificil
    km < 6 && subidaM < 100 -> Dificultad.Facil
    else -> Dificultad.Moderado
}

/** Minutos que tomaria a un ritmo (s/km); sin ritmo, a 6:00 /km. */
fun minutosARitmo(km: Double, ritmoSegKm: Int?): Int =
    (km * (ritmoSegKm ?: RITMO_DIBUJO_POR_DEFECTO) / 60).roundToInt().coerceAtLeast(0)

/**
 * Dibujar y publicar una ruta. [publicador] es null sin sesion/servidor; [perfil] calcula la elevacion
 * de los puntos (data.Elevacion) y [desnivel] el desnivel positivo del perfil.
 */
class DibujarRutaViewModel(
    private val publicador: PublicadorRutas?,
    private val perfil: suspend (List<Pair<Double, Double>>) -> List<Int>,
    private val desnivel: (List<Int>) -> Int,
) : ViewModel() {
    private val _estado = MutableStateFlow(DibujoRuta())
    val estado: StateFlow<DibujoRuta> = _estado.asStateFlow()
    private inline fun cambiar(f: (DibujoRuta) -> DibujoRuta) { _estado.value = f(_estado.value) }

    /** Cambia el trazo guardando el anterior para deshacer; borra lo que se podia rehacer. */
    private fun reemplazar(nuevos: List<Pair<Double, Double>>) = cambiar {
        if (nuevos == it.puntos) it
        else it.copy(puntos = nuevos, atras = it.atras + listOf(it.puntos), adelante = emptyList(), alturas = emptyList(), subidaM = if (nuevos.size < 2) 0 else it.subidaM)
    }

    fun agregar(lat: Double, lng: Double) = reemplazar(_estado.value.puntos + (lat to lng))
    fun borrar() = reemplazar(emptyList())
    fun cerrarVuelta() = reemplazar(com.gacelas.rutas.presentation.cerrarVuelta(_estado.value.puntos))
    fun idaYVuelta() = reemplazar(com.gacelas.rutas.presentation.idaYVuelta(_estado.value.puntos))
    fun deshacer() = cambiar {
        if (it.atras.isEmpty()) it
        else it.copy(puntos = it.atras.last(), atras = it.atras.dropLast(1), adelante = it.adelante + listOf(it.puntos), alturas = emptyList(), subidaM = if (it.atras.last().size < 2) 0 else it.subidaM)
    }
    fun rehacer() = cambiar {
        if (it.adelante.isEmpty()) it
        else it.copy(puntos = it.adelante.last(), adelante = it.adelante.dropLast(1), atras = it.atras + listOf(it.puntos), alturas = emptyList(), subidaM = if (it.adelante.last().size < 2) 0 else it.subidaM)
    }

    /** Mide la altura del trazo actual (la pantalla la llama con una espera corta tras cada cambio). */
    fun medirAltura() {
        val puntos = _estado.value.puntos
        if (puntos.size < 2) return
        viewModelScope.launch {
            val alturas = runCatching { perfil(puntos) }.getOrDefault(emptyList())
            cambiar { if (it.puntos == puntos) it.copy(alturas = alturas, subidaM = desnivel(alturas)) else it }
        }
    }

    /** Pasa a los detalles; con menos de dos puntos avisa y se queda en el mapa. */
    fun siguiente(onAviso: (String) -> Unit) {
        if (_estado.value.puntos.size < 2) onAviso("Toca el mapa al menos dos veces para trazar la ruta")
        else cambiar { it.copy(paso = 2) }
    }
    fun volverAlMapa() = cambiar { it.copy(paso = 1) }

    fun nombre(t: String) = cambiar { it.copy(nombre = t.take(80)) }
    fun descripcion(t: String) = cambiar { it.copy(descripcion = t.take(500)) }
    fun dificultad(d: Dificultad) = cambiar { it.copy(dificultadElegida = d) }
    fun alternarEtiqueta(k: String) = cambiar { it.copy(etiquetas = if (k in it.etiquetas) it.etiquetas - k else it.etiquetas + k) }

    /** Valida y publica; [onAviso] recibe el mensaje y [onCreada] el id de la ruta nueva. */
    fun publicar(onAviso: (String) -> Unit, onCreada: (String) -> Unit) {
        val e = _estado.value
        val p = publicador
        when {
            p == null -> onAviso("Inicia sesión para publicar rutas")
            e.nombre.trim().length < 3 -> onAviso("Ponle un nombre de al menos 3 letras")
            e.puntos.size < 2 -> onAviso("Toca el mapa al menos dos veces")
            else -> {
                cambiar { it.copy(guardando = true) }
                viewModelScope.launch {
                    val alturas = e.alturas.ifEmpty { runCatching { perfil(e.puntos) }.getOrDefault(emptyList()) }
                    runCatching { p.crear(e.nombre.trim(), e.descripcion.trim(), e.dificultad, e.etiquetas.toList(), e.puntos, desnivel(alturas), null, alturas, "dibujada") }
                        .onSuccess { onAviso(if (p.pendiente(it)) "Sin conexión: la ruta quedó en el celular y se publicará al volver la red" else "Ruta publicada"); onCreada(it) }
                        .onFailure { onAviso(it.message ?: "No se pudo publicar"); cambiar { s -> s.copy(guardando = false) } }
                }
            }
        }
    }
}
