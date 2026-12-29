package com.gacelas.comunidad

import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.MoreHoriz
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.gacelas.comunidad.domain.modelo.CorredorPublico
import com.gacelas.comunidad.domain.reglas.FiltroCorredores
import com.gacelas.comunidad.domain.reglas.inicialesCorredor
import com.gacelas.comunidad.presentation.CorredoresViewModel
import com.gacelas.ui.contenedor
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import androidx.compose.foundation.lazy.itemsIndexed
import com.gacelas.ui.movimiento.entradaLista

/** Buscar corredores (nueva en Android, igual que /comunidad/corredores de la web). */
@Composable
fun CorredoresScreen(onAtras: () -> Unit, consultaInicial: String = "") {
    val c = contenedor()
    val context = LocalContext.current
    val vm = viewModel { c.corredoresViewModel(consultaInicial) }
    var reportando by remember { mutableStateOf<String?>(null) }
    reportando?.let { id -> com.gacelas.social.ModalReporte(id, c.social, com.gacelas.social.TipoContenido.Usuario) { reportando = null } }
    CorredoresContenido(vm, onAtras, onReportar = { reportando = it }, onEscanear = { com.gacelas.perfil.escanearQr(context) })
}

@Composable
fun CorredoresContenido(vm: CorredoresViewModel, onAtras: () -> Unit, onReportar: (String) -> Unit, onEscanear: () -> Unit) {
    val consulta by vm.consulta.collectAsState()
    val filtro by vm.filtro.collectAsState()
    val lista by vm.lista.collectAsState()
    val siguiendo by vm.siguiendo.collectAsState()
    val sinBuscar = consulta.isBlank()
    Column(Modifier.fillMaxSize().background(GColors.C2Bg).navigationBarsPadding().testTag("corredores")) {
        com.gacelas.perfil.CabeceraCorredores(onAtras)
        Row(
            Modifier.padding(horizontal = 16.dp).fillMaxWidth().clip(CircleShape).background(GColors.C2Card)
                .border(1.dp, GColors.C2Violeta.copy(alpha = 0.4f), CircleShape).padding(horizontal = 16.dp, vertical = 13.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(Icons.Filled.Search, contentDescription = null, tint = GColors.C2Violeta)
            Box(Modifier.weight(1f).padding(start = 10.dp)) {
                if (consulta.isEmpty()) Text("Nombre o usuario", style = GType.bodyMd, color = GColors.C2Muted)
                BasicTextField(
                    consulta, vm::consulta, singleLine = true,
                    textStyle = GType.bodyMd.copy(color = GColors.TextPrimary), cursorBrush = SolidColor(GColors.C2Violeta),
                    modifier = Modifier.fillMaxWidth().testTag("buscar-corredores").semantics { contentDescription = "Buscar corredores" },
                )
            }
        }
        LazyRow(Modifier.padding(top = 12.dp), contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(FiltroCorredores.entries) { f ->
                com.gacelas.perfil.ChipC2(f.etiqueta, f == filtro, { vm.filtro(f) }, Modifier.testTag("filtro-${f.name}"))
            }
        }
        LazyColumn(
            Modifier.weight(1f), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            val l = lista
            when {
                l == null -> item { Text("Buscando corredores…", style = GType.bodyMd, color = GColors.C2Muted, modifier = Modifier.testTag("cargando-corredores")) }
                l.isEmpty() -> item {
                    Column(Modifier.fillMaxWidth().padding(vertical = 24.dp).testTag("corredores-vacio"), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            when {
                                !sinBuscar -> "No encontramos corredores con ese nombre."
                                filtro == FiltroCorredores.Todos -> "Aún no hay otros corredores."
                                else -> "Nadie coincide con este filtro."
                            },
                            style = GType.labelLg, color = GColors.TextPrimary,
                        )
                        Text("Prueba con otro nombre o usuario, o invita a tu grupo de running a Gacelas.", style = GType.bodySm, color = GColors.C2Muted)
                    }
                }
                else -> {
                    item {
                        com.gacelas.perfil.TituloC2(if (sinBuscar) "Sugeridos para ti" else "Resultados · ${l.size}")
                    }
                    itemsIndexed(l, key = { _, it -> it.id }) { i, corredor ->
                        Box(Modifier.entradaLista(i)) {
                            FilaCorredor(corredor, corredor.id in siguiendo, { vm.alternarSeguir(corredor.id) }, { onReportar(corredor.id) })
                        }
                    }
                }
            }
            item {
                Row(
                    Modifier.padding(top = 12.dp).fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card)
                        .border(1.dp, GColors.TextPrimary.copy(alpha = 0.08f), RoundedCornerShape(20.dp)).padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("¿Corriste con alguien?", style = GType.labelLg, color = GColors.TextPrimary)
                        Text("Escanea su QR para seguirlo al instante", style = GType.bodySm, color = GColors.C2Muted)
                    }
                    com.gacelas.perfil.BotonBlancoC2("Escanear", onEscanear, tag = "escanear-qr")
                }
            }
        }
    }
}

@Composable
private fun FilaCorredor(c: CorredorPublico, sigo: Boolean, onSeguir: () -> Unit, onReportar: () -> Unit) {
    var menu by remember { mutableStateOf(false) }
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card)
            .border(1.dp, GColors.TextPrimary.copy(alpha = 0.08f), RoundedCornerShape(20.dp)).padding(12.dp).testTag("corredor"),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        val foto = c.foto
        if (foto != null) com.gacelas.ui.components.FotoRemotaC2(foto, Modifier.size(48.dp).clip(CircleShape), null, ancho = 160)
        else Box(
            Modifier.size(48.dp).clip(CircleShape).background(GColors.C2Morado.copy(alpha = 0.25f)).border(1.dp, GColors.C2Violeta.copy(alpha = 0.5f), CircleShape),
            contentAlignment = Alignment.Center,
        ) { Text(inicialesCorredor(c.nombre), style = GType.labelLg, color = GColors.TextPrimary) }
        Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
            Text(c.nombre, style = GType.labelLg, color = GColors.TextPrimary, maxLines = 1)
            Text("@${c.username}" + (c.ubicacion.takeIf { it.isNotBlank() }?.let { " · $it" } ?: ""), style = GType.bodySm, color = GColors.C2Muted, maxLines = 1)
            if (c.frase.isNotBlank()) Text("“${c.frase}”", style = GType.bodySm.copy(fontStyle = FontStyle.Italic), color = GColors.C2Muted, maxLines = 1)
        }
        Box(
            modifier = Modifier.widthIn(min = 124.dp).clip(CircleShape)
                .background(if (sigo) Brush.linearGradient(listOf(Color.Transparent, Color.Transparent)) else com.gacelas.perfil.DegradadoC2)
                .then(if (sigo) Modifier.border(1.dp, GColors.TextPrimary.copy(alpha = 0.2f), CircleShape) else Modifier)
                .clickable(onClick = onSeguir)
                .semantics { contentDescription = "${if (sigo) "Dejar de seguir" else "Seguir"} a ${c.nombre}"; selected = sigo }
                .padding(horizontal = 16.dp, vertical = 9.dp).testTag("seguir-${c.id}"),
            contentAlignment = Alignment.Center,
        ) {
            com.gacelas.ui.components.EtiquetaSeguirC2(sigo, GType.labelLg.copy(fontSize = 14.sp), if (sigo) GColors.TextPrimary else Color.White)
        }
        Box {
            Box(
                Modifier.size(36.dp).clip(CircleShape).clickable { menu = true }.semantics { contentDescription = "Más opciones de ${c.nombre}" },
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Filled.MoreHoriz, null, tint = GColors.C2Muted) }
            DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                DropdownMenuItem(
                    text = { Text("Reportar", color = GColors.PeligroTexto) },
                    leadingIcon = { Icon(Icons.Filled.Flag, null, tint = GColors.PeligroTexto) },
                    onClick = { menu = false; onReportar() },
                )
            }
        }
    }
}
