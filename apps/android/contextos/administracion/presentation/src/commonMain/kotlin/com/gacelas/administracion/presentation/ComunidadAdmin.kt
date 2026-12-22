package com.gacelas.administracion.presentation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.administracion.domain.AdminRepositorio
import com.gacelas.administracion.domain.PublicacionAdmin
import com.gacelas.administracion.domain.RachaAdmin
import com.gacelas.administracion.domain.RachasAdmin
import com.gacelas.ui.components.PortadaC2
import com.gacelas.ui.theme.GType
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/*
 * Pestanas Rachas y Publicaciones de Usuarios, como en el admin de la web (Comunidad.tsx): las
 * rachas vigentes con las que se cortan hoy arriba, y las ultimas publicaciones con opcion de borrar.
 */

private fun Throwable.textoError(): String = message?.takeIf { it.isNotBlank() } ?: "Algo salió mal. Intenta de nuevo."

/** Carga una vez por cada valor de [clave]; los errores quedan en Carga.Error. */
@Composable
private fun <T> cargar(clave: Int, bloque: suspend () -> T): Carga<T> {
    val carga by produceState<Carga<T>>(Carga.Cargando, clave) {
        value = Carga.Cargando
        value = try {
            Carga.Listo(bloque())
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Carga.Error(e.textoError())
        }
    }
    return carga
}

// ---------------------------------------------------------------- Rachas

@Composable
internal fun RachasVista(repo: AdminRepositorio) {
    var version by remember { mutableIntStateOf(0) }
    val carga = cargar(version) { repo.rachas() }
    SegunCarga(carga, { version++ }, { it.vigentes.isEmpty() && it.enRiesgo.isEmpty() }, "Nadie tiene una racha vigente") { r ->
        ContenidoRachas(r)
    }
}

@Composable
private fun ContenidoRachas(r: RachasAdmin) {
    val larga = r.vigentes.maxByOrNull { it.mejor }
    Row(Modifier.fillMaxWidth().testTag("rachas-kpis"), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        KpiEsc(r.vigentes.size.toString(), "Vigentes", Esc.Texto, Modifier.weight(1f))
        KpiEsc(r.enRiesgo.size.toString(), "Se cortan hoy", Esc.Ambar, Modifier.weight(1f))
        KpiEsc(larga?.mejor?.let { "$it d" } ?: "-", "Más larga", Esc.Violeta, Modifier.weight(1f))
    }
    if (r.enRiesgo.isNotEmpty()) {
        Text("Se cortan hoy si no corren", style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto)
        Column(Modifier.testTag("rachas-riesgo"), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            r.enRiesgo.forEach { c ->
                TarjetaEsc(fondo = Esc.Ambar.copy(alpha = 0.10f), borde = Esc.Ambar.copy(alpha = 0.45f)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        AvatarEsc(c.nombre.ifBlank { c.usuario })
                        Column(Modifier.weight(1f)) {
                            Text(c.nombre.ifBlank { "@" + c.usuario }, style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = Esc.Texto, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text("${c.actual} días · última ${fechaLocal(c.ultima)}", style = GType.bodySm, color = Esc.Texto2, maxLines = 1)
                        }
                        ChipEsc("${c.actual} d", Tono.Ambar)
                    }
                }
            }
        }
    }
    Text("Ranking de rachas", style = GType.bodyMd.copy(fontWeight = FontWeight.ExtraBold), color = Esc.Texto)
    val orden = r.vigentes.sortedByDescending { it.actual }
    val tope = orden.firstOrNull()?.actual?.coerceAtLeast(1) ?: 1
    TarjetaEsc(Modifier.testTag("rachas-ranking")) {
        orden.forEachIndexed { i, c -> FilaRacha(i + 1, c, tope) }
    }
}

@Composable
private fun FilaRacha(puesto: Int, c: RachaAdmin, tope: Int) {
    val medalla = when (puesto) { 1 -> Color(0xFFFBBF24); 2 -> Color(0xFFCBD5E1); 3 -> Color(0xFFD97706); else -> null }
    Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(
            Modifier.size(24.dp).clip(CircleShape).background(medalla ?: Esc.CardAlta),
            contentAlignment = Alignment.Center,
        ) { Text(puesto.toString(), style = GType.labelMd.copy(fontWeight = FontWeight.ExtraBold), color = if (medalla != null) Color(0xFF14111F) else Esc.Texto2) }
        AvatarEsc(c.nombre.ifBlank { c.usuario }, 32)
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(c.nombre.ifBlank { "@" + c.usuario }, style = GType.bodySm.copy(fontWeight = FontWeight.Bold), color = Esc.Texto, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                Text("${c.actual} días", style = GType.bodySm.copy(fontWeight = FontWeight.Bold), color = Esc.Texto2)
            }
            Box(Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(3.dp)).background(Esc.CardAlta)) {
                Box(
                    Modifier.fillMaxWidth(c.actual.toFloat() / tope).height(6.dp).clip(RoundedCornerShape(3.dp))
                        .background(Brush.horizontalGradient(listOf(Color(0xFFF97316), Color(0xFFFBBF24)))),
                )
            }
        }
    }
}

// ---------------------------------------------------------------- Publicaciones

@Composable
internal fun PublicacionesVista(repo: AdminRepositorio, onMensaje: (String) -> Unit) {
    var version by remember { mutableIntStateOf(0) }
    var borrando by remember { mutableStateOf<PublicacionAdmin?>(null) }
    val alcance = rememberCoroutineScope()
    val carga = cargar(version) { repo.feed() }
    SegunCarga(carga, { version++ }, { it.isEmpty() }, "No hay publicaciones recientes") { lista ->
        Row(Modifier.fillMaxWidth().testTag("publicaciones-resumen"), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            KpiEsc(lista.size.toString(), "Posts", Esc.Texto, Modifier.weight(1f))
            KpiEsc(lista.sumOf { it.likes }.toString(), "Me gusta", Esc.Violeta, Modifier.weight(1f))
            KpiEsc(kmTexto(lista.sumOf { it.km }), "Km", Esc.Menta, Modifier.weight(1f))
            KpiEsc(lista.map { it.usuarioId }.distinct().size.toString(), "Personas", Esc.Cielo, Modifier.weight(1f))
        }
        Column(Modifier.testTag("feed"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            lista.forEach { p -> TarjetaPublicacion(p) { borrando = p } }
        }
    }
    borrando?.let { p ->
        Confirmar("Borrar publicación", "Se borrará \"${p.titulo}\" de ${p.autor} para todos.", "Borrar", {
            borrando = null
            alcance.launch {
                try {
                    repo.borrarPublicacion(p.id)
                    onMensaje("Publicación borrada")
                } catch (e: CancellationException) {
                    throw e
                } catch (e: Exception) {
                    onMensaje(e.textoError())
                }
                version++
            }
        }) { borrando = null }
    }
}

@Composable
private fun TarjetaPublicacion(p: PublicacionAdmin, onBorrar: () -> Unit) {
    TarjetaEsc(Modifier.testTag("publicacion-${p.id}")) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
            AvatarEsc(p.autor, 34)
            Column(Modifier.weight(1f)) {
                Text(p.autor, style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = Esc.Texto, maxLines = 1)
                Text(haceCuanto(p.inicio), style = GType.bodySm, color = Esc.Texto2)
            }
        }
        PortadaC2(p.imagen, p.titulo, alto = 160.dp) {
            Column(Modifier.align(Alignment.BottomStart).padding(12.dp)) {
                Text("${kmTexto(p.km)} km", style = GType.headlineXl.copy(fontStyle = null, fontSize = 30.sp), color = Color.White)
                p.ritmoSeg?.let { Text("${it / 60}:${(it % 60).toString().padStart(2, '0')} /km", style = GType.bodySm.copy(fontWeight = FontWeight.Bold), color = Color.White) }
            }
        }
        Text(p.titulo, style = GType.bodyMd.copy(fontWeight = FontWeight.Bold), color = Esc.Texto, maxLines = 2, overflow = TextOverflow.Ellipsis)
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("${p.likes} me gusta", style = GType.bodySm, color = Esc.Texto2, modifier = Modifier.weight(1f))
            BotonEsc("Borrar", onBorrar, Modifier.width(110.dp).testTag("borrar-publicacion-${p.id}"), TipoBoton.Secundario)
        }
    }
}
