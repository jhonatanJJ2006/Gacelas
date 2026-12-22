package com.gacelas.comunidad.presentation.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Place
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.gacelas.comunidad.domain.modelo.BorradorClub
import com.gacelas.comunidad.domain.modelo.Club
import com.gacelas.comunidad.domain.modelo.NivelGrupo
import com.gacelas.comunidad.domain.modelo.TipoClub
import com.gacelas.comunidad.domain.reglas.DIAS_CORTOS
import com.gacelas.comunidad.domain.reglas.FormularioClubReglas
import com.gacelas.comunidad.domain.reglas.LIMITE_CREACION
import com.gacelas.comunidad.domain.reglas.LIMITE_DIARIO
import com.gacelas.comunidad.domain.reglas.PasoClub
import com.gacelas.ui.components.BotonGrandeC2
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.components.Interruptor
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.gacelas.ui.movimiento.entradaAlCambiar
import com.gacelas.ui.movimiento.Mov
import androidx.compose.animation.animateColorAsState

private val NIVEL_CORTO = mapOf(
    NivelGrupo.todos to "Todos", NivelGrupo.principiante to "Principiante", NivelGrupo.intermedio to "Intermedio", NivelGrupo.avanzado to "Avanzado",
)

/**
 * Registro y edicion de comunidades y grupos en pasos (igual que la web, eventos/ui/FormularioClub.tsx):
 * quienes son, entrenamientos (solo grupos) e imagen y privacidad, con la tarjeta del club en vivo.
 * [comunidades] permite elegir a cual pertenece un grupo y [existentes] sirve para avisar un nombre repetido.
 */
@Composable
fun FormularioClubContenido(
    titulo: String,
    inicial: BorradorClub,
    comunidades: List<Club>,
    permitirTipo: Boolean,
    selectorPunto: SelectorPunto?,
    onCancelar: () -> Unit,
    onGuardar: (BorradorClub) -> Unit,
    textoGuardar: String = "Registrar",
    existentes: List<Club> = comunidades,
    editandoId: String? = null,
) {
    var b by remember { mutableStateOf(inicial) }
    var paso by remember { mutableStateOf(PasoClub.Quienes) }
    var error by remember { mutableStateOf<String?>(null) }
    var otraHora by remember { mutableStateOf(inicial.hora.isNotBlank() && inicial.hora !in FormularioClubReglas.HORAS) }
    val pasos = FormularioClubReglas.pasos(b.tipo)
    val indice = pasos.indexOf(paso).coerceAtLeast(0)
    val ultimo = indice == pasos.lastIndex
    val grupo = b.tipo == TipoClub.grupo

    fun irA(destino: PasoClub) {
        val hasta = pasos.indexOf(destino)
        for (i in 0 until hasta) {
            FormularioClubReglas.errorPaso(pasos[i], b, existentes, editandoId)?.let { paso = pasos[i]; error = it; return }
        }
        error = null
        paso = destino
    }

    val tituloVisible = when {
        paso == PasoClub.Quienes -> titulo
        else -> paso.titulo
    }
    val textoBoton = if (ultimo) {
        if (textoGuardar == "Registrar") (if (grupo) "Crear grupo" else "Crear comunidad") else textoGuardar
    } else "Siguiente: ${pasos[indice + 1].titulo.lowercase()}"

    Column(Modifier.fillMaxSize().background(GColors.C2Bg).imePadding()) {
        // Cabecera con el paso y la barra de avance (cada tramo lleva a su paso).
        Column(Modifier.fillMaxWidth().statusBarsPadding().padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.size(42.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.05f)).border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape)
                        .clickable(role = Role.Button) { if (indice > 0) paso = pasos[indice - 1] else onCancelar() }
                        .semantics { contentDescription = if (indice > 0) "Paso anterior" else "Cerrar" },
                    contentAlignment = Alignment.Center,
                ) { Icon(if (indice > 0) Icons.AutoMirrored.Filled.ArrowBack else Icons.Filled.Close, null, tint = GColors.TextPrimary) }
                Spacer(Modifier.width(12.dp))
                Text(tituloVisible, style = GType.headlineSm.copy(fontStyle = FontStyle.Normal, fontWeight = FontWeight.Bold), color = GColors.TextPrimary, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text("Paso ${indice + 1} de ${pasos.size}", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.testTag("paso-club"))
            }
            Spacer(Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                pasos.forEachIndexed { i, p ->
                    Box(
                        Modifier.weight(1f).height(16.dp).clickable(role = Role.Button) { irA(p) }.semantics { contentDescription = p.titulo },
                        contentAlignment = Alignment.Center,
                    ) {
                        val tramo by animateColorAsState(if (i <= indice) GColors.C2Violeta else Color.White.copy(alpha = 0.15f), Mov.medio(), label = "tramo-paso")
                        Box(Modifier.fillMaxWidth().height(4.dp).clip(CircleShape).background(tramo))
                    }
                }
            }
        }
        Column(
            Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 16.dp, vertical = 8.dp).entradaAlCambiar(paso),
            verticalArrangement = Arrangement.spacedBy(18.dp),
        ) {
            when (paso) {
                PasoClub.Quienes -> PasoQuienes(b, permitirTipo) { b = it }
                PasoClub.Entrenamientos -> PasoEntrenamientos(b, comunidades, selectorPunto, otraHora, { otraHora = it }) { b = it }
                PasoClub.Imagen -> PasoImagen(b, mostrarLimites = textoGuardar == "Registrar") { b = it }
            }
        }
        Column(
            Modifier.fillMaxWidth().background(GColors.C2Bg).navigationBarsPadding().padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            error?.let { Text(it, style = GType.bodySm, color = GColors.C2Peligro, modifier = Modifier.testTag("error-club")) }
            BotonGrandeC2(
                textoBoton,
                {
                    if (ultimo) {
                        val e = FormularioClubReglas.errorPaso(PasoClub.Imagen, b, existentes, editandoId)
                        if (e != null) error = e else { error = null; onGuardar(b) }
                    } else irA(pasos[indice + 1])
                },
                tag = if (ultimo) "guardar-club" else "siguiente-club",
                icono = { Icon(if (ultimo) Icons.Filled.CheckCircle else Icons.AutoMirrored.Filled.ArrowForward, null, tint = GColors.TextPrimary) },
            )
        }
    }
}

@Composable
private fun FormRotulo(texto: String) = Text(texto.uppercase(), style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = GColors.C2Muted)

@Composable
private fun FormChip(texto: String, activo: Boolean, modifier: Modifier = Modifier, menta: Boolean = false, tag: String? = null, onClick: () -> Unit) {
    val color = if (menta) GColors.C2Menta else GColors.C2Violeta
    Box(
        modifier.heightIn(min = 44.dp).clip(CircleShape).background(if (activo) color.copy(alpha = 0.18f) else GColors.C2S2)
            .border(1.dp, if (activo) color else Color.White.copy(alpha = 0.1f), CircleShape)
            .clickable(role = Role.Button, onClick = onClick).semantics { selected = activo }.padding(horizontal = 14.dp)
            .then(if (tag != null) Modifier.testTag(tag) else Modifier),
        contentAlignment = Alignment.Center,
    ) { Text(texto, style = GType.labelLg.copy(fontWeight = FontWeight.SemiBold), color = GColors.TextPrimary, maxLines = 1) }
}

@Composable
private fun FormStepper(valor: String, unidad: String, menos: String, mas: String, tag: String, onMenos: () -> Unit, onMas: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(20.dp)).padding(8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        FormBotonCirculo("−", menos, onMenos)
        Row(Modifier.weight(1f).testTag(tag), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.Bottom) {
            Text(valor, style = GType.headlineLg.copy(fontWeight = FontWeight.Black, fontStyle = FontStyle.Normal), color = GColors.TextPrimary)
            if (unidad.isNotEmpty()) Text(" $unidad", style = GType.bodySm, color = GColors.C2Muted, modifier = Modifier.padding(bottom = 6.dp))
        }
        FormBotonCirculo("+", mas, onMas)
    }
}

@Composable
private fun FormBotonCirculo(texto: String, descripcion: String, onClick: () -> Unit) {
    Box(
        Modifier.size(44.dp).clip(CircleShape).background(GColors.C2S2).clickable(role = Role.Button, onClick = onClick).semantics { contentDescription = descripcion },
        contentAlignment = Alignment.Center,
    ) { Text(texto, style = GType.headlineSm, color = GColors.TextPrimary) }
}

/** Tarjeta del club que se arma mientras se llena el formulario. */
@Composable
private fun FormVistaPrevia(b: BorradorClub) {
    val nombre = b.nombre.trim().ifBlank { if (b.tipo == TipoClub.grupo) "Tu grupo" else "Tu comunidad" }
    Box(
        Modifier.fillMaxWidth().height(160.dp).clip(RoundedCornerShape(22.dp))
            .background(Brush.linearGradient(listOf(Color(0xFF3B1D6E), Color(0xFF241339), Color(0xFF140C22))))
            .border(1.dp, GColors.C2Violeta.copy(alpha = 0.4f), RoundedCornerShape(22.dp)).testTag("vista-previa-club"),
    ) {
        Text(
            "VISTA PREVIA", style = GType.labelMd.copy(fontWeight = FontWeight.Bold), color = Color.White,
            modifier = Modifier.padding(12.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.6f)).padding(horizontal = 10.dp, vertical = 3.dp),
        )
        Row(Modifier.align(Alignment.BottomStart).padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(56.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFFA855F7), Color(0xFFD946EF)))),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    nombre.split(Regex("\\s+")).take(2).mapNotNull { it.firstOrNull()?.uppercaseChar() }.joinToString(""),
                    style = GType.headlineSm.copy(fontWeight = FontWeight.Black), color = Color.White,
                )
            }
            Spacer(Modifier.width(12.dp))
            Column {
                Text(nombre.uppercase(), style = GType.headlineMd.copy(fontWeight = FontWeight.Black), color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (b.frase.isNotBlank()) Text("“${b.frase.trim()}”", style = GType.bodySm, color = Color.White.copy(alpha = 0.85f), maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
    }
}

@Composable
private fun PasoQuienes(b: BorradorClub, permitirTipo: Boolean, cambiar: (BorradorClub) -> Unit) {
    if (permitirTipo) Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        FormRotulo("Qué quieres crear")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf(TipoClub.grupo, TipoClub.comunidad).forEach { t ->
                val activo = b.tipo == t
                Column(
                    Modifier.weight(1f).clip(RoundedCornerShape(20.dp)).background(if (activo) Color(0xFFA855F7).copy(alpha = 0.15f) else GColors.C2Card)
                        .border(1.dp, if (activo) GColors.C2Violeta else Color.White.copy(alpha = 0.1f), RoundedCornerShape(20.dp))
                        .clickable(role = Role.RadioButton) { cambiar(b.copy(tipo = t)) }.semantics { selected = activo }
                        .padding(14.dp).testTag("tipo-club-${t.clave}"),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Icon(if (t == TipoClub.grupo) Icons.Filled.Bolt else Icons.Filled.Groups, null, tint = GColors.C2Violeta)
                    Text(if (t == TipoClub.grupo) "Grupo" else "Comunidad", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                    Text(
                        if (t == TipoClub.grupo) "Entrenan juntos, con días, hora y lugar" else "Reúne varios grupos de una ciudad o institución",
                        style = GType.bodySm, color = GColors.C2Muted,
                    )
                }
            }
        }
    }
    FormVistaPrevia(b)
    CampoTexto("Nombre", b.nombre, { cambiar(b.copy(nombre = it.take(60))) }, if (b.tipo == TipoClub.grupo) "Gacelas del Jipiro" else "Runners Loja")
    CampoTexto("Frase (opcional)", b.frase, { cambiar(b.copy(frase = it.take(120))) }, "Nadie se queda atrás.")
    CampoTexto("Qué hacen", b.descripcion, { cambiar(b.copy(descripcion = it.take(500))) }, "Cuándo salen, a qué ritmo, a quién buscan", lineas = 3)
    CampoTexto("Ciudad o zona", b.ciudad, { cambiar(b.copy(ciudad = it.take(60))) }, "Loja")
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun PasoEntrenamientos(
    b: BorradorClub, comunidades: List<Club>, selectorPunto: SelectorPunto?, otraHora: Boolean, onOtraHora: (Boolean) -> Unit, cambiar: (BorradorClub) -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        FormRotulo("Días")
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            DIAS_CORTOS.forEachIndexed { i, d ->
                val dia = i + 1
                val activo = dia in b.dias
                Box(
                    Modifier.weight(1f).aspectRatio(1f).clip(CircleShape).background(if (activo) GColors.C2Violeta else GColors.C2S2)
                        .clickable(role = Role.Checkbox) { cambiar(b.copy(dias = if (activo) b.dias - dia else b.dias + dia)) }
                        .semantics { contentDescription = d; selected = activo }.testTag("dia-club-$dia"),
                    contentAlignment = Alignment.Center,
                ) { Text(d.take(1), style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = if (activo) Color(0xFF0B0813) else GColors.TextPrimary) }
            }
        }
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        FormRotulo("Hora")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            FormularioClubReglas.HORAS.forEach { h ->
                FormChip(h, b.hora == h && !otraHora, tag = "hora-club-$h") { onOtraHora(false); cambiar(b.copy(hora = if (b.hora == h) "" else h)) }
            }
            FormChip("Otra", otraHora) { onOtraHora(!otraHora) }
        }
        if (otraHora) CampoTexto("Hora", b.hora, { cambiar(b.copy(hora = it.take(5))) }, "06:00")
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        FormRotulo("Punto de encuentro")
        Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(22.dp))) {
            Column {
                if (selectorPunto != null) Box(Modifier.fillMaxWidth().height(190.dp).background(GColors.C2Card)) {
                    selectorPunto(b.lat, b.lng) { la, lo -> cambiar(b.copy(lat = la, lng = lo)) }
                }
                Row(Modifier.fillMaxWidth().background(GColors.C2Card).padding(start = 12.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Place, null, tint = GColors.C2Violeta, modifier = Modifier.size(20.dp))
                    Box(Modifier.weight(1f)) {
                        CampoTexto("Punto de encuentro", b.lugarEncuentro, { cambiar(b.copy(lugarEncuentro = it.take(120))) }, "Parque Jipiro, entrada principal", mostrarEtiqueta = false)
                    }
                }
            }
        }
        Text(if (b.lat != null) "Punto marcado en el mapa" else "Toca el mapa para marcar el punto", style = GType.bodySm, color = GColors.C2Muted)
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        FormRotulo("Nivel")
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            NivelGrupo.entries.forEach { n -> FormChip(NIVEL_CORTO[n] ?: n.etiqueta, b.nivel == n, menta = true, tag = "nivel-club-${n.name}") { cambiar(b.copy(nivel = n)) } }
        }
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        val seg = FormularioClubReglas.ritmoSeg(b)
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.weight(1f)) { FormRotulo("Ritmo del grupo") }
            FormChip("Libre", b.ritmo.isBlank(), tag = "ritmo-libre") {
                cambiar(b.copy(ritmo = if (b.ritmo.isBlank()) FormularioClubReglas.ritmoCorto(FormularioClubReglas.RITMO_INICIAL) else ""))
            }
        }
        if (b.ritmo.isNotBlank()) {
            val actual = seg ?: FormularioClubReglas.RITMO_INICIAL
            FormStepper(
                FormularioClubReglas.ritmoCorto(actual), "/km", "Ritmo más rápido", "Ritmo más lento", "ritmo-club",
                { cambiar(b.copy(ritmo = FormularioClubReglas.ritmoCorto(FormularioClubReglas.ajustarRitmo(actual, -15)))) },
                { cambiar(b.copy(ritmo = FormularioClubReglas.ritmoCorto(FormularioClubReglas.ajustarRitmo(actual, 15)))) },
            )
        }
        Text("Los botones suben o bajan 15 s. Déjalo en Libre si el grupo no tiene un ritmo fijo.", style = GType.bodySm, color = GColors.C2Muted)
    }
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(GColors.C2Card).border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(20.dp)).padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        val cupo = b.cupo.trim().toIntOrNull()
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(if (cupo != null) "Cupo de $cupo personas" else "Sin cupo", style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                Text(if (cupo != null) "Con el cupo lleno no entra nadie más" else "Puede unirse cualquier cantidad de personas", style = GType.bodySm, color = GColors.C2Muted)
            }
            Box(Modifier.testTag("cupo-interruptor-club")) {
                Interruptor(cupo != null) { cambiar(b.copy(cupo = if (it) "${FormularioClubReglas.CUPO_INICIAL}" else "")) }
            }
        }
        if (cupo != null) FormStepper(
            "$cupo", "", "Menos cupo", "Más cupo", "cupo-club",
            { cambiar(b.copy(cupo = "${FormularioClubReglas.ajustarCupo(cupo, -5)}")) },
            { cambiar(b.copy(cupo = "${FormularioClubReglas.ajustarCupo(cupo, 5)}")) },
        )
    }
    if (comunidades.isNotEmpty()) Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        FormRotulo("Parte de")
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            FormChip("Ninguna comunidad", b.comunidadId == null) { cambiar(b.copy(comunidadId = null)) }
            comunidades.forEach { c -> FormChip(c.nombre, b.comunidadId == c.id) { cambiar(b.copy(comunidadId = c.id)) } }
        }
    }
}

@Composable
private fun PasoImagen(b: BorradorClub, mostrarLimites: Boolean, cambiar: (BorradorClub) -> Unit) {
    FormVistaPrevia(b)
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        FormRotulo("Quién puede entrar")
        listOf(false to ("Cualquiera" to "Se unen con un toque"), true to ("Con solicitud" to "Tú o un admin aprueban a cada persona")).forEach { (valor, textos) ->
            val activo = b.conAprobacion == valor
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(if (activo) Color(0xFFA855F7).copy(alpha = 0.15f) else GColors.C2Card)
                    .border(1.dp, if (activo) GColors.C2Violeta else Color.White.copy(alpha = 0.1f), RoundedCornerShape(20.dp))
                    .clickable(role = Role.RadioButton) { cambiar(b.copy(conAprobacion = valor)) }.semantics { selected = activo }
                    .padding(14.dp).testTag(if (valor) "privacidad-solicitud" else "privacidad-cualquiera"),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    Modifier.size(20.dp).clip(CircleShape).border(if (activo) 6.dp else 2.dp, if (activo) GColors.C2Violeta else Color.White.copy(alpha = 0.3f), CircleShape),
                )
                Spacer(Modifier.width(12.dp))
                Column {
                    Text(textos.first, style = GType.labelLg.copy(fontWeight = FontWeight.Bold), color = GColors.TextPrimary)
                    Text(textos.second, style = GType.bodySm, color = GColors.C2Muted)
                }
            }
        }
    }
    CampoTexto("Enlace (opcional)", b.enlace, { cambiar(b.copy(enlace = it.take(300))) }, "instagram.com/tuclub o tu página web")
    CampoTexto("Contacto (opcional)", b.contacto, { cambiar(b.copy(contacto = it.take(200))) }, "WhatsApp o correo")
    Text(
        if (mostrarLimites) "Puedes cambiar todo esto después desde Editar. Puedes registrar hasta ${LIMITE_CREACION[TipoClub.comunidad]} comunidades y " +
            "${LIMITE_CREACION[TipoClub.grupo]} grupos, y $LIMITE_DIARIO por día. Quedas como fundador y administrador."
        else "Los cambios se ven apenas los guardas.",
        style = GType.bodySm, color = GColors.C2Muted,
    )
}
