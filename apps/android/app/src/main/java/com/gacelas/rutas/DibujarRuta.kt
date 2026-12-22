package com.gacelas.rutas

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.gacelas.rutas.domain.modelo.Dificultad
import com.gacelas.rutas.domain.modelo.Ruta
import com.gacelas.rutas.domain.modelo.ETIQUETAS_RUTA
import com.gacelas.rutas.infrastructure.Elevacion
import com.gacelas.ui.components.BotonPrimario
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.EncabezadoAtras
import com.gacelas.ui.components.Mapas
import com.gacelas.ui.components.Pastilla
import com.gacelas.ui.components.CirculoMapa
import com.gacelas.ui.components.MapaLibre
import com.gacelas.ui.components.TrazoMapa
import com.gacelas.ui.aviso
import com.gacelas.ui.contenedor
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import org.maplibre.android.geometry.LatLng
import kotlinx.coroutines.launch

/** Salidas de las rutas en el mapa; al tocar una se abre su detalle. */
@Composable
fun MapaRutasAgrupadas(rutas: List<Ruta>, onRuta: (String) -> Unit, modifier: Modifier = Modifier) {
    if (!Mapas.configurado()) {
        Text("El mapa no está disponible en este dispositivo.", style = GType.bodyMd, color = GColors.TextSecondary)
        return
    }
    val salidas = remember(rutas) {
        rutas.filter { it.puntos.isNotEmpty() }.map { CirculoMapa(LatLng(it.puntos.first().first, it.puntos.first().second), 9f, Color(0xFFC084FC), bordeDp = 2.5f, id = it.id) }
    }
    var mapa by remember { mutableStateOf<org.maplibre.android.maps.MapLibreMap?>(null) }
    // Todas las salidas a la vista (animado) al abrir el mapa y cuando cambian las rutas visibles.
    com.gacelas.ui.components.EncuadrarRutaEfecto(
        mapa, salidas.map { it.centro },
        com.gacelas.mapa.EncuadreMapa.paddingDp(androidx.compose.ui.platform.LocalDensity.current.density),
        clave = salidas.map { it.id }, zoomUnPunto = 14.0,
    )
    MapaLibre(modifier, circulos = salidas, zoom = 12.0, alTocarCirculo = onRuta, alListo = { mapa = it })
}

/** Crear una ruta tocando el mapa punto a punto (UI compartida en shared, MapLibre Android). */
@Composable
fun DibujarRutaScreen(onAtras: () -> Unit, onCreada: (String) -> Unit) {
    val c = contenedor()
    val context = LocalContext.current
    val vm = androidx.lifecycle.viewmodel.compose.viewModel { c.dibujarRutaViewModel() }
    // Ritmo real de las ultimas 10 carreras para estimar el tiempo (como en el detalle de una ruta).
    val carreras by com.gacelas.ui.carrerasState()
    val ritmo = remember(carreras) {
        val u = carreras.sortedByDescending { it.inicioMs }.take(10).filter { it.distanciaKm > 0.2 }
        if (u.isEmpty()) null else (u.sumOf { it.segundos } / u.sumOf { it.distanciaKm }).toInt()
    }
    val empezarAqui = com.gacelas.ui.rememberPedirUbicacion { (lat, lng) -> vm.agregar(lat, lng) }
    com.gacelas.rutas.presentation.ui.DibujarRutaContenido(
        vm, onAtras, onCreada, onAviso = { context.aviso(it) },
        mapa = if (!Mapas.configurado()) null else { trazos, circulos, alTocar ->
            MapaLibre(
                Modifier.fillMaxSize(),
                trazos = trazos.map { t -> TrazoMapa(t.puntos.map { LatLng(it.lat, it.lng) }, Color(t.argb), t.anchoDp, t.opacidad) },
                circulos = circulos.map { k -> CirculoMapa(LatLng(k.centro.lat, k.centro.lng), k.radioDp, Color(k.relleno), Color(k.borde), k.bordeDp, k.id) },
                centro = vm.estado.value.puntos.firstOrNull()?.let { LatLng(it.first, it.second) } ?: Mapas.CENTRO_LOJA,
                zoom = 15.0,
                alTocar = { alTocar(com.gacelas.mapa.Coord(it.latitude, it.longitude)) },
            )
        },
        ritmoSegKm = ritmo,
        empezarAqui = empezarAqui,
    )
}
