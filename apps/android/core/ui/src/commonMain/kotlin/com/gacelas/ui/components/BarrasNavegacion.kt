package com.gacelas.ui.components

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.runtime.remember
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.ui.graphics.graphicsLayer
import com.gacelas.ui.movimiento.Mov
import com.gacelas.ui.movimiento.pulsacionC2
import com.gacelas.ui.movimiento.reboteActivo
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.automirrored.filled.DirectionsRun
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Map
import androidx.compose.material.icons.outlined.Person
import androidx.compose.foundation.border
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.unit.sp
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.runtime.getValue
import com.gacelas.navigation.Destinos
import com.gacelas.ui.LocalIdioma
import com.gacelas.ui.tr
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.navigationBars
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

data class ItemNav(val ruta: String, val etiqueta: String, val icono: ImageVector, val principal: Boolean = false)

val itemsNav = listOf(
    ItemNav(Destinos.INICIO, "Inicio", Icons.Outlined.Home),
    ItemNav(Destinos.RUTAS, "Rutas", Icons.Outlined.Map),
    ItemNav(Destinos.CORRER, "Correr", Icons.AutoMirrored.Filled.DirectionsRun, principal = true),
    ItemNav(Destinos.COMUNIDAD, "Comunidad", Icons.Outlined.Groups),
    ItemNav(Destinos.PERFIL, "Perfil", Icons.Outlined.Person),
)

@Composable
fun BarraSuperior(sinLeer: Int, onNotificaciones: () -> Unit, onPerfil: () -> Unit = {}) {
    // Tablero: cabecera transparente sobre el degradado, marca a la izquierda y botones de vidrio.
    Row(
        Modifier.fillMaxWidth().statusBarsPadding().height(62.dp).padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text("RUNCITY", style = GType.headlineSm.copy(fontWeight = FontWeight.Normal), color = GColors.TextPrimary, modifier = Modifier.weight(1f))
        BotonVidrio(Icons.Filled.Notifications, "Notificaciones", onNotificaciones, tag = "boton-notificaciones", tamano = 42.dp, punto = sinLeer > 0)
        Spacer(Modifier.width(8.dp))
        BotonVidrio(Icons.Filled.Person, "Perfil", onPerfil, tag = "boton-perfil-barra", tamano = 42.dp)
    }
}

@Composable
fun BarraInferior(rutaActual: String, onNavegar: (String) -> Unit) {
    // Maqueta 2026: dock flotante redondeado sobre el contenido, iconos de contorno con etiqueta pequena
    // y el boton de correr al centro como circulo con degradado. Respeta la barra de gestos.
    Box(Modifier.fillMaxWidth().navigationBarsPadding().padding(start = 16.dp, end = 16.dp, bottom = 12.dp)) {
        Row(
            Modifier.fillMaxWidth().height(62.dp).shadow(18.dp, RoundedCornerShape(24.dp), ambientColor = Color.Black, spotColor = Color.Black)
                .clip(RoundedCornerShape(24.dp)).background(GColors.C2Card.copy(alpha = 0.95f))
                .border(1.dp, GColors.TextPrimary.copy(alpha = 0.10f), RoundedCornerShape(24.dp)).padding(horizontal = 4.dp),
            horizontalArrangement = Arrangement.SpaceAround,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            itemsNav.forEach { item ->
                val interaccion = remember { MutableInteractionSource() }
                if (item.principal) {
                    Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
                        Box(
                            Modifier.size(50.dp).pulsacionC2(interaccion).shadow(10.dp, CircleShape, ambientColor = GColors.C2Morado, spotColor = GColors.C2Morado)
                                .clip(CircleShape).background(GradienteC2)
                                .clickable(interaccion, null, role = androidx.compose.ui.semantics.Role.Button) { onNavegar(item.ruta) }.testTag("nav-correr"),
                            contentAlignment = Alignment.Center,
                        ) { Icon(item.icono, contentDescription = item.etiqueta, tint = Color.White, modifier = Modifier.size(28.dp)) }
                    }
                } else {
                    val activo = rutaActual == item.ruta || (item.ruta == Destinos.COMUNIDAD && rutaActual == Destinos.EVENTOS)
                    val color by animateColorAsState(if (activo) GColors.C2Violeta else GColors.C2Muted, Mov.corto(), label = "pestana")
                    Column(
                        Modifier.weight(1f).pulsacionC2(interaccion).clickable(interaccion, null, role = androidx.compose.ui.semantics.Role.Tab) { onNavegar(item.ruta) }
                            .semantics { selected = activo }.testTag("nav-${item.ruta}").padding(vertical = 6.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Icon(item.icono, contentDescription = null, tint = color, modifier = Modifier.size(22.dp).reboteActivo(activo))
                        TextoAjustableC2(tr(LocalIdioma.current, item.etiqueta), GType.labelMd.copy(fontSize = 10.sp, fontWeight = if (activo) FontWeight.Bold else FontWeight.Medium), color,
                            Modifier.padding(top = 2.dp), minimo = 0.7f)
                    }
                }
            }
        }
    }
}

/** Espacio que el dock ocupa abajo; las pantallas que dibujan bajo el dock (mapa de Rutas) lo usan para no tapar botones. */
val LocalEspacioDock = androidx.compose.runtime.staticCompositionLocalOf { 0.dp }

/**
 * Scaffold de las pantallas principales (direccion A "Tablero"): fondo morado con degradado, dock
 * flotante con CORRER a la derecha y, salvo en Inicio y Rutas (el mapa llega al borde superior), la
 * barra superior. El contenido reserva el alto del dock para que nunca tape un boton; Rutas dibuja el
 * mapa por debajo y usa [LocalEspacioDock] para subir sus tarjetas.
 */
@Composable
fun ScaffoldPrincipal(rutaActual: String, sinLeer: Int, onNavegar: (String) -> Unit, content: @Composable () -> Unit) {
    val nav = androidx.compose.foundation.layout.WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
    val espacio = AltoDock + nav
    val bajoDock = rutaActual == Destinos.RUTAS
    Box(Modifier.fillMaxSize().background(Tablero.Fondo)) {
        Column(Modifier.fillMaxSize()) {
            when (rutaActual) {
                Destinos.INICIO, Destinos.RUTAS -> {}
                Destinos.COMUNIDAD -> Spacer(Modifier.fillMaxWidth().statusBarsPadding())
                else -> BarraSuperior(sinLeer, onNotificaciones = { onNavegar(Destinos.NOTIFICACIONES) }, onPerfil = { onNavegar(Destinos.PERFIL) })
            }
            Box(Modifier.fillMaxSize().padding(bottom = if (bajoDock) 0.dp else espacio)) {
                androidx.compose.runtime.CompositionLocalProvider(LocalEspacioDock provides if (bajoDock) espacio else 0.dp) { content() }
            }
        }
        // Dock flotante con Correr al centro, como en las maquetas de 2026.
        Box(Modifier.align(Alignment.BottomCenter)) { BarraInferior(rutaActual, onNavegar) }
    }
}
