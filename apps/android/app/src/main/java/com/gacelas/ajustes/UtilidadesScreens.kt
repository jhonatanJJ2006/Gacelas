package com.gacelas.ajustes

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gacelas.core.sensores.rumboSensorState
import com.gacelas.ui.components.BotonModalC2
import com.gacelas.ui.components.BotonPrimario
import com.gacelas.ui.components.DialogoC2
import com.gacelas.ui.components.EtiquetaC2
import com.gacelas.ui.components.FormaC2
import com.gacelas.ui.components.MetricaC2
import com.gacelas.ui.theme.GColors
import com.gacelas.ui.theme.GType
import kotlin.math.roundToInt

/** Mapas offline C2: almacenamiento usado y la tarjeta de descarga del mapa de Loja. */
@Composable
fun MapasOfflineScreen(onAtras: () -> Unit) {
    PantallaConEncabezado("Mapas offline", onAtras) {
        Column(Modifier.fillMaxWidth().clip(FormaC2).background(GColors.C2Card).border(1.dp, GColors.C2Linea, FormaC2).padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            EtiquetaC2("Almacenamiento")
            Text("Los mapas descargados se guardan en el teléfono y sirven para correr sin señal.", style = GType.bodySm, color = GColors.C2Muted)
            Box(Modifier.fillMaxWidth().height(6.dp).clip(CircleShape).background(GColors.C2S2))
        }
        EtiquetaC2("Descargados", Modifier.padding(top = 8.dp))
        MapaOfflineAjuste()
        Text("Consejo: descarga la zona antes de salir a rutas de montaña como Podocarpus o Villonaco.", style = GType.bodySm, color = GColors.C2Muted)
    }
}
