package com.gacelas.rutas

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.DirectionsRun
import androidx.compose.material.icons.filled.NearMe
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.rutas.domain.modelo.CategoriaRuta
import com.gacelas.rutas.domain.modelo.Dificultad
import com.gacelas.rutas.domain.modelo.Ruta
import com.gacelas.tracking.Unidades
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType

/*
 * Portada de la pestana Explorar (paridad con web ExplorarRutas.tsx): una ruta grande para hoy y
 * secciones con tarjetas distintas (carrusel vertical, mosaicos por tipo, retos anchos y rejilla de
 * 30 minutos) para que la lista no sea una fila de tarjetas iguales. Debajo sigue la lista completa.
 */

/** Ritmo por defecto (6:30/km) cuando aun no hay carreras guardadas. */
const val RITMO_BASE_SEG_KM = 390

/** Rutas con mas desnivel o dificiles, de la mas exigente a la menos. */
fun retosDeMontana(rutas: List<Ruta>): List<Ruta> =
    rutas.filter { it.dificultad == Dificultad.Dificil || it.elevacionM >= 300 }.sortedByDescending { it.elevacionM }

/** Las rutas que mas se acercan a 30 minutos al ritmo dado (segundos por km). */
fun rutasDeTreintaMin(rutas: List<Ruta>, ritmo: Int): List<Ruta> =
    rutas.sortedBy { kotlin.math.abs(it.distanciaKm * ritmo - 30 * 60) }

/** Mejor valoradas primero; con empate, las que tienen fotos y mas me gusta. */
fun rutasPopulares(rutas: List<Ruta>): List<Ruta> =
    rutas.sortedByDescending { (it.valoracion ?: 0.0) * 10 + it.resenas + it.meGusta + if (it.fotos.isNotEmpty()) 3 else 0 }

private fun km(v: Double, m: Boolean) = "${Unidades.texto(v, m, 1).replace('.', ',')} ${Unidades.etiquetaDistancia(m)}"

private val Oscuro = Color(0xFF05080F)

/** Chip de dificultad oscuro con punto de color: se lee igual sobre foto o sobre el trazo. */
@Composable
fun ChipDificultadC2(d: Dificultad, modifier: Modifier = Modifier) {
    Row(
        modifier.testTag("chip-dificultad").clip(CircleShape).background(Color.Black.copy(alpha = 0.6f))
            .border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape).padding(horizontal = 8.dp, vertical = 3.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Box(Modifier.size(6.dp).clip(CircleShape).background(colorDificultad(d)))
        Text(d.etiqueta.uppercase(), style = GType.labelMd.copy(fontSize = 10.sp), color = Color.White)
    }
}

/** Pastilla oscura para datos sobre la foto (distancia a ti, numero de fotos). */
@Composable
fun PastillaFoto(texto: String, modifier: Modifier = Modifier, icono: androidx.compose.ui.graphics.vector.ImageVector? = null, color: Color = Color.White) {
    Row(
        modifier.clip(CircleShape).background(Color.Black.copy(alpha = 0.6f)).padding(horizontal = 8.dp, vertical = 3.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        if (icono != null) Icon(icono, null, tint = color, modifier = Modifier.size(12.dp))
        Text(texto, style = GType.labelMd.copy(fontSize = 10.sp), color = color)
    }
}

/**
 * Portada de una ruta: su foto mas reciente cubriendo el recuadro, con degradados para que el texto
 * blanco se lea. Sin fotos (o sin cargador de imagenes), el trazo de la ruta en grande.
 */
@Composable
fun PortadaRutaC2(
    ruta: Ruta,
    imagen: (@Composable (String, Modifier) -> Unit)?,
    modifier: Modifier = Modifier,
    degradado: Boolean = true,
    contenido: @Composable BoxScope.() -> Unit = {},
) {
    val foto = ruta.fotos.firstOrNull()?.takeIf { imagen != null }
    Box(modifier.background(GColors.C2S2).testTag(if (foto != null) "portada-foto" else "portada-mapa")) {
        if (foto != null) imagen!!(foto, Modifier.fillMaxSize())
        else if (ruta.puntos.size >= 2) com.gacelas.ui.components.MiniTrazoC2(ruta.puntos, Modifier.fillMaxSize(), grosor = 4.dp)
        else Box(Modifier.fillMaxSize().background(Brush.linearGradient(listOf(GColors.C2S2, GColors.C2Bg))))
        if (degradado) Box(
            Modifier.fillMaxSize().background(
                Brush.verticalGradient(
                    0f to Oscuro.copy(alpha = 0.55f), 0.32f to Color.Transparent, 0.45f to Color.Transparent, 1f to Oscuro.copy(alpha = 0.9f),
                ),
            ),
        )
        contenido()
    }
}

/** Trazo de la ruta sobre vidrio oscuro, encima de la foto (solo si la portada es una foto). */
@Composable
fun TrazoVidrioC2(ruta: Ruta, imagen: (@Composable (String, Modifier) -> Unit)?, modifier: Modifier = Modifier) {
    if (imagen == null || ruta.fotos.isEmpty() || ruta.puntos.size < 2) return
    Box(modifier.clip(RoundedCornerShape(10.dp)).background(Color.Black.copy(alpha = 0.45f)).border(1.dp, Color.White.copy(alpha = 0.15f), RoundedCornerShape(10.dp)).padding(4.dp)) {
        com.gacelas.ui.components.MiniTrazoC2(ruta.puntos, Modifier.fillMaxSize(), cuadricula = false, grosor = 2.5.dp)
    }
}

@Composable
private fun TituloSeccion(titulo: String, accion: (@Composable () -> Unit)? = null) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text(titulo, style = GType.headlineSm, color = GColors.TextPrimary, modifier = Modifier.weight(1f))
        accion?.invoke()
    }
}

/**
 * Agrega a la lista las secciones de Explorar. [onVer] abre la vista previa, [onCorrer] (si hay)
 * corre la ruta de la portada y [onCategoria] filtra la lista por tipo.
 */
fun LazyListScope.seccionesExplorar(
    rutas: List<Ruta>,
    m: Boolean,
    cerca: Map<String, Double>?,
    ritmoSegKm: Int?,
    paraHoy: Ruta?,
    rutasSeguras: Set<String>,
    imagen: (@Composable (String, Modifier) -> Unit)?,
    onVer: (String) -> Unit,
    onCorrer: ((String) -> Unit)?,
    onCategoria: (CategoriaRuta) -> Unit,
    onCerca: () -> Unit,
) {
    val portada = paraHoy ?: rutasPopulares(rutas.filter { it.oficial }).firstOrNull() ?: rutas.firstOrNull() ?: return
    val seguraHoy = portada.id in rutasSeguras
    val paso = ritmoSegKm ?: RITMO_BASE_SEG_KM
    val minutos = { r: Ruta -> (r.distanciaKm * paso / 60).toInt() }
    val resto = rutas.filter { it.id != portada.id }
    val cercanas = (if (cerca != null) resto.filter { cerca[it.id] != null }.sortedBy { cerca[it.id] } else rutasPopulares(resto)).take(8)
    val tipos = CategoriaRuta.entries.mapNotNull { c ->
        val deTipo = rutas.filter { it.categoria == c }
        if (deTipo.isEmpty()) null else Triple(c, deTipo.size, deTipo.firstOrNull { it.fotos.isNotEmpty() } ?: deTipo.first())
    }
    val retos = retosDeMontana(resto).take(6)
    val treinta = rutasDeTreintaMin(resto, paso).take(4)

    item(key = "explorar-portada") {
        Box(Modifier.fillMaxWidth().testTag("portada-hoy")) {
            PortadaRutaC2(
                portada, imagen,
                Modifier.fillMaxWidth().height(300.dp).clip(RoundedCornerShape(20.dp))
                    .clickable(role = Role.Button, onClickLabel = "Vista previa de ${portada.nombre}") { onVer(portada.id) },
            ) {
                Row(Modifier.align(Alignment.TopStart).padding(16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "PARA HOY", style = GType.labelMd.copy(fontSize = 11.sp), color = Color(0xFF0B1220),
                        modifier = Modifier.clip(CircleShape).background(Color.White).padding(horizontal = 10.dp, vertical = 4.dp),
                    )
                    if (seguraHoy) PastillaFoto("Zona segura", icono = Icons.Filled.VerifiedUser, color = GColors.C2Menta)
                }
                TrazoVidrioC2(portada, imagen, Modifier.align(Alignment.TopEnd).padding(16.dp).size(width = 92.dp, height = 72.dp))
                Column(Modifier.align(Alignment.BottomStart).padding(16.dp).padding(end = 110.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        ChipDificultadC2(portada.dificultad)
                        if (portada.oficial) InsigniaOficial()
                    }
                    Text(portada.nombre.uppercase(), style = GType.headlineXl, color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Text("${km(portada.distanciaKm, m)} · +${portada.elevacionM} m · ${minutos(portada)} min", style = GType.labelLg, color = Color.White.copy(alpha = 0.85f))
                }
            }
            if (onCorrer != null) Row(
                Modifier.align(Alignment.BottomEnd).padding(16.dp).clip(CircleShape).background(Color.White)
                    .clickable(role = Role.Button) { onCorrer(portada.id) }.padding(horizontal = 16.dp, vertical = 10.dp).testTag("portada-correr"),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Icon(Icons.AutoMirrored.Filled.DirectionsRun, null, tint = Color(0xFF0B1220), modifier = Modifier.size(18.dp))
                Text("Correr", style = GType.labelLg, color = Color(0xFF0B1220))
            }
        }
    }

    if (cercanas.isNotEmpty()) item(key = "explorar-cercanas") {
        Column(Modifier.testTag("seccion-cercanas"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            TituloSeccion(if (cerca != null) "Cerca de ti" else "Populares en Loja") {
                if (cerca == null) Row(
                    Modifier.clip(CircleShape).clickable(role = Role.Button, onClick = onCerca).padding(6.dp),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Icon(Icons.Filled.NearMe, null, tint = GColors.C2Violeta, modifier = Modifier.size(16.dp))
                    Text("Ver cerca de mí", style = GType.labelMd, color = GColors.C2Violeta)
                }
            }
            LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                items(cercanas, key = { "c-${it.id}" }) { r ->
                    PortadaRutaC2(
                        r, imagen,
                        Modifier.width(150.dp).height(200.dp).clip(RoundedCornerShape(16.dp))
                            .clickable(role = Role.Button, onClickLabel = "Vista previa de ${r.nombre}") { onVer(r.id) },
                    ) {
                        cerca?.get(r.id)?.let { PastillaFoto("a ${km(it, m)}", Modifier.align(Alignment.TopStart).padding(8.dp), Icons.Filled.NearMe) }
                        Column(Modifier.align(Alignment.BottomStart).padding(10.dp)) {
                            Text(r.nombre, style = GType.labelLg, color = Color.White, maxLines = 2, overflow = TextOverflow.Ellipsis)
                            Text("${km(r.distanciaKm, m)} · +${r.elevacionM} m", style = GType.bodySm, color = Color.White.copy(alpha = 0.8f))
                        }
                    }
                }
            }
        }
    }

    if (tipos.size > 1) item(key = "explorar-tipos") {
        Column(Modifier.testTag("seccion-tipos"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            TituloSeccion("Por tipo")
            tipos.chunked(2).forEach { fila ->
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    fila.forEach { (c, total, r) ->
                        PortadaRutaC2(
                            r, imagen,
                            Modifier.weight(1f).height(100.dp).clip(RoundedCornerShape(14.dp))
                                .clickable(role = Role.Button, onClickLabel = "Ver rutas de ${c.etiqueta}") { onCategoria(c) },
                        ) {
                            Column(Modifier.align(Alignment.BottomStart).padding(12.dp)) {
                                Text(c.etiqueta, style = GType.labelLg, color = Color.White)
                                Text("$total ${if (total == 1) "ruta" else "rutas"}", style = GType.bodySm, color = Color.White.copy(alpha = 0.75f))
                            }
                        }
                    }
                    if (fila.size == 1) Box(Modifier.weight(1f))
                }
            }
        }
    }

    if (retos.isNotEmpty()) item(key = "explorar-retos") {
        Column(Modifier.testTag("seccion-retos"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            TituloSeccion("Retos de montaña")
            LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                items(retos, key = { "r-${it.id}" }) { r ->
                    PortadaRutaC2(
                        r, imagen,
                        Modifier.width(290.dp).height(176.dp).clip(RoundedCornerShape(16.dp))
                            .clickable(role = Role.Button, onClickLabel = "Vista previa de ${r.nombre}") { onVer(r.id) },
                    ) {
                        ChipDificultadC2(r.dificultad, Modifier.align(Alignment.TopStart).padding(12.dp))
                        Text("+${r.elevacionM} m", style = GType.headlineSm, color = GColors.Alerta, modifier = Modifier.align(Alignment.TopEnd).padding(12.dp))
                        Column(Modifier.align(Alignment.BottomStart).fillMaxWidth().padding(12.dp)) {
                            if (r.perfilElevacion.size > 2) com.gacelas.ui.components.LineaC2(r.perfilElevacion.map { it.toFloat() }, Modifier.height(28.dp), color = Color.White)
                            Text(r.nombre, style = GType.labelLg, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text("${km(r.distanciaKm, m)} · ${minutos(r)} min", style = GType.bodySm, color = Color.White.copy(alpha = 0.8f))
                        }
                    }
                }
            }
        }
    }

    if (treinta.isNotEmpty()) item(key = "explorar-treinta") {
        Column(Modifier.testTag("seccion-treinta"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            TituloSeccion(if (ritmoSegKm != null) "30 min a tu ritmo" else "30 min a 6:30/km")
            treinta.chunked(2).forEach { fila ->
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    fila.forEach { r ->
                        Column(
                            Modifier.weight(1f).clip(RoundedCornerShape(14.dp)).background(GColors.C2Card)
                                .border(1.dp, GColors.C2Linea, RoundedCornerShape(14.dp))
                                .clickable(role = Role.Button, onClickLabel = "Vista previa de ${r.nombre}") { onVer(r.id) },
                        ) {
                            PortadaRutaC2(r, imagen, Modifier.fillMaxWidth().height(104.dp), degradado = false) {
                                TrazoVidrioC2(r, imagen, Modifier.align(Alignment.BottomEnd).padding(8.dp).size(width = 52.dp, height = 40.dp))
                            }
                            Column(Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text(r.nombre, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                                Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Text("${minutos(r)} min", style = GType.titleMd, color = GColors.C2Violeta)
                                    Text(km(r.distanciaKm, m), style = GType.bodySm, color = GColors.C2Muted)
                                }
                            }
                        }
                    }
                    if (fila.size == 1) Box(Modifier.weight(1f))
                }
            }
        }
    }

    item(key = "explorar-todas") {
        Text("Todas las rutas", style = GType.headlineSm, color = GColors.TextPrimary, modifier = Modifier.padding(PaddingValues(top = 4.dp)))
    }
}
