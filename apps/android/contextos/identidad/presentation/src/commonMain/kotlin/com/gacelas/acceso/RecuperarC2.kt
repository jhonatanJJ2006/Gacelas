package com.gacelas.acceso

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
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
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.LockReset
import androidx.compose.material.icons.filled.Mail
import androidx.compose.material.icons.filled.MarkEmailRead
import androidx.compose.material.icons.filled.RadioButtonUnchecked
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.identidad.domain.reglas.ReglasContrasena
import com.gacelas.ui.components.CampoTexto
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import com.gacelas.ui.movimiento.entradaEscalonada
import com.gacelas.ui.movimiento.entradaAlCambiar

/** Fondo con brillo morado y boton atras, comun a las pantallas de contrasena. */
@Composable
private fun PantallaClave(onAtras: (() -> Unit)?, content: @Composable ColumnScope.() -> Unit) {
    Box(Modifier.fillMaxSize().background(GColors.C2Bg)) {
        Box(
            Modifier.align(Alignment.TopCenter).padding(top = 90.dp).fillMaxWidth().height(300.dp)
                .blur(80.dp).background(GColors.C2Morado.copy(alpha = 0.28f), CircleShape),
        )
        Column(
            Modifier.fillMaxSize().cerrarTecladoAlTocarFuera().statusBarsPadding().navigationBarsPadding()
                .verticalScroll(rememberScrollState()),
        ) {
            Box(Modifier.height(64.dp).padding(start = 12.dp, top = 8.dp)) {
                if (onAtras != null) {
                    IconButton(
                        onClick = onAtras,
                        modifier = Modifier.size(44.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.3f))
                            .border(1.dp, Color.White.copy(alpha = 0.15f), CircleShape),
                    ) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Atrás", tint = Color.White) }
                }
            }
            Column(
                Modifier.fillMaxWidth().padding(horizontal = 20.dp).padding(bottom = 32.dp).entradaEscalonada(),
                horizontalAlignment = Alignment.CenterHorizontally,
                content = content,
            )
        }
    }
}

/** Icono grande con anillos encima del titulo. */
@Composable
private fun Emblema(icono: ImageVector, color: Color) {
    // El emblema vuelve a entrar cuando cambia (por ejemplo, al pasar a "Revisa tu correo").
    Box(Modifier.padding(top = 16.dp, bottom = 20.dp).size(128.dp).entradaAlCambiar(icono), contentAlignment = Alignment.Center) {
        listOf(0.dp to 0.2f, 12.dp to 0.4f, 24.dp to 0.7f).forEach { (margen, alfa) ->
            Box(Modifier.padding(margen).fillMaxSize().border(1.dp, color.copy(alpha = alfa), CircleShape))
        }
        Box(Modifier.padding(24.dp).fillMaxSize().clip(CircleShape).background(Color.Black.copy(alpha = 0.2f)))
        Icon(icono, contentDescription = null, tint = Color.White, modifier = Modifier.size(44.dp))
    }
}

@Composable
private fun TituloClave(texto: String) {
    Text(texto.uppercase(), style = GType.headlineXl.copy(fontSize = 34.sp, lineHeight = 36.sp, fontStyle = androidx.compose.ui.text.font.FontStyle.Normal),
        color = Color.White, textAlign = TextAlign.Center)
}

@Composable
private fun Parrafo(texto: String, modifier: Modifier = Modifier) {
    Text(texto, style = GType.bodyLg, color = GColors.C2Muted, textAlign = TextAlign.Center, modifier = modifier.padding(top = 12.dp))
}

/** Boton principal en degradado morado a fucsia, como en el resto del rediseno. */
@Composable
private fun BotonClave(texto: String, icono: ImageVector?, onClick: () -> Unit, enabled: Boolean = true, cargando: Boolean = false, tag: String? = null) {
    val forma = RoundedCornerShape(20.dp)
    Row(
        Modifier.fillMaxWidth().height(56.dp).clip(forma)
            .background(Brush.horizontalGradient(listOf(GColors.C2Morado, Color(0xFFD946EF))), alpha = if (enabled) 1f else 0.55f)
            .clickable(enabled = enabled && !cargando, onClick = onClick)
            .let { if (tag != null) it.testTag(tag) else it },
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (cargando) CircularProgressIndicator(Modifier.size(20.dp), color = Color.White, strokeWidth = 2.dp)
        else if (icono != null) Icon(icono, contentDescription = null, tint = Color.White, modifier = Modifier.size(22.dp))
        Spacer(Modifier.width(8.dp))
        Text(texto, style = GType.labelLg.copy(fontSize = 16.sp, fontWeight = FontWeight.Bold), color = Color.White)
    }
}

@Composable
private fun EnlaceClave(texto: String, onClick: () -> Unit, tag: String? = null) {
    Text(texto, style = GType.labelLg, color = GColors.C2Violeta,
        modifier = Modifier.padding(top = 8.dp).clip(RoundedCornerShape(8.dp)).clickable(onClick = onClick).padding(12.dp)
            .let { if (tag != null) it.testTag(tag) else it })
}

@Composable
private fun ErrorClave(texto: String?) {
    if (texto != null) Text(texto, style = GType.bodyMd, color = GColors.PeligroTexto, textAlign = TextAlign.Center,
        modifier = Modifier.fillMaxWidth().padding(top = 12.dp).testTag("error-acceso"))
}

/** Recuperar contraseña (compartida Android/iOS): pedir el enlace y luego "Revisa tu correo". */
@Composable
fun RecuperarContenido(
    email: String,
    enviado: Boolean,
    error: String?,
    onEmail: (String) -> Unit,
    onEnviar: () -> Unit,
    onAtras: () -> Unit,
    /** Abre la app de correo; null si la plataforma no puede. */
    onAbrirCorreo: (() -> Unit)? = null,
    onOtroCorreo: (() -> Unit)? = null,
) {
    var espera by remember { mutableStateOf(0) }
    LaunchedEffect(enviado) { if (enviado) espera = 45 }
    LaunchedEffect(espera) { if (espera > 0) { kotlinx.coroutines.delay(1000); espera -= 1 } }
    PantallaClave(onAtras) {
        if (enviado) {
            Emblema(Icons.Filled.MarkEmailRead, GColors.C2Menta)
            TituloClave("Revisa tu correo")
            Parrafo("Te enviamos el enlace a")
            Text(email.trim(), style = GType.bodyLg.copy(fontWeight = FontWeight.SemiBold), color = Color.White, textAlign = TextAlign.Center)
            Parrafo("Ábrelo desde este teléfono. Si no llega en un minuto, mira en spam.")
            Spacer(Modifier.height(28.dp))
            if (onAbrirCorreo != null) {
                BotonClave("Abrir mi correo", Icons.Filled.Mail, onAbrirCorreo, tag = "abrir-correo")
                Spacer(Modifier.height(12.dp))
            }
            Box(
                Modifier.fillMaxWidth().height(50.dp).clip(RoundedCornerShape(20.dp))
                    .border(BorderStroke(1.dp, Color.White.copy(alpha = 0.2f)), RoundedCornerShape(20.dp))
                    .background(Color.White.copy(alpha = 0.04f))
                    .clickable(enabled = espera == 0) { onEnviar(); espera = 45 }.testTag("reenviar"),
                contentAlignment = Alignment.Center,
            ) {
                Text(if (espera > 0) "Reenviar en 0:${espera.toString().padStart(2, '0')}" else "Reenviar el enlace",
                    style = GType.labelLg, color = if (espera > 0) GColors.C2Muted else Color.White)
            }
            ErrorClave(error)
            if (onOtroCorreo != null) EnlaceClave("Usar otro correo", onOtroCorreo, "otro-correo")
        } else {
            Emblema(Icons.Filled.LockReset, GColors.C2Violeta)
            TituloClave("¿Olvidaste tu contraseña?")
            Parrafo("Escribe el correo de tu cuenta y te mandamos un enlace para crear una nueva.")
            Spacer(Modifier.height(28.dp))
            Box(Modifier.fillMaxWidth()) {
                CampoTexto("Correo electrónico", email, onEmail, "tu@email.com", tipo = KeyboardType.Email, onListo = onEnviar)
            }
            ErrorClave(error)
            Spacer(Modifier.height(20.dp))
            BotonClave("Enviar enlace", Icons.Filled.Mail, onEnviar, tag = "enviar-enlace")
            EnlaceClave("Volver a iniciar sesión", onAtras)
        }
    }
}

/** Contraseña nueva tras abrir el enlace del correo (Android; la web tiene su propia pantalla). */
@Composable
fun NuevaContrasenaContenido(
    email: String,
    password: String,
    repetida: String,
    abriendo: Boolean,
    guardando: Boolean,
    enlaceInvalido: Boolean,
    error: String?,
    onPassword: (String) -> Unit,
    onRepetida: (String) -> Unit,
    onGuardar: () -> Unit,
    onPedirOtro: () -> Unit,
) {
    PantallaClave(onAtras = null) {
        Emblema(Icons.Filled.Shield, GColors.C2Violeta)
        TituloClave("Nueva contraseña")
        when {
            abriendo -> {
                Spacer(Modifier.height(24.dp))
                CircularProgressIndicator(color = GColors.C2Violeta)
                Parrafo("Abriendo tu enlace…")
            }
            enlaceInvalido -> {
                Parrafo(error ?: "Este enlace ya no sirve. Pide uno nuevo.")
                Spacer(Modifier.height(28.dp))
                BotonClave("Pedir otro enlace", Icons.Filled.Mail, onPedirOtro, tag = "pedir-otro")
            }
            else -> {
                if (email.isNotBlank()) Parrafo("Para $email")
                Spacer(Modifier.height(24.dp))
                val reglas = ReglasContrasena.reglas(password, email)
                val nivel = ReglasContrasena.nivel(password, email)
                Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    CampoTexto("Contraseña nueva", password, onPassword, password = true)
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        val color = when (nivel) { 1 -> Color(0xFFFB7185); 2 -> Color(0xFFFBBF24); else -> GColors.C2Menta }
                        (1..4).forEach { k ->
                            Box(Modifier.weight(1f).height(6.dp).clip(CircleShape).background(if (k <= nivel) color else Color.White.copy(alpha = 0.1f)))
                        }
                    }
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                        Column(Modifier.weight(1f).testTag("reglas-contrasena"), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            reglas.forEach { r ->
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(if (r.cumple) Icons.Filled.CheckCircle else Icons.Filled.RadioButtonUnchecked,
                                        contentDescription = if (r.cumple) "Cumple" else "Falta",
                                        tint = if (r.cumple) GColors.C2Menta else Color.White.copy(alpha = 0.3f), modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(8.dp))
                                    Text(r.texto, style = GType.bodyMd, color = if (r.cumple) Color.White else GColors.C2Muted)
                                }
                            }
                        }
                        if (nivel > 0) Text(ReglasContrasena.textoNivel(nivel), style = GType.labelMd, color = GColors.C2Menta,
                            modifier = Modifier.testTag("nivel-contrasena"))
                    }
                    Spacer(Modifier.height(4.dp))
                    CampoTexto("Repítela", repetida, onRepetida, password = true, onListo = onGuardar,
                        ayuda = if (repetida.isNotEmpty() && repetida == password) "Coinciden" else null)
                }
                ErrorClave(error)
                Spacer(Modifier.height(24.dp))
                BotonClave("Guardar y entrar", Icons.Filled.CheckCircle, onGuardar, cargando = guardando, tag = "guardar-contrasena")
            }
        }
    }
}
