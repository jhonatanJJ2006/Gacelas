package com.gacelas.analitica.presentation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.gacelas.analitica.application.ExportarReporte
import com.gacelas.analitica.application.FormatoExportacion
import com.gacelas.analitica.application.VerResumenPersonal
import com.gacelas.analitica.domain.PeriodoReporte
import com.gacelas.analitica.domain.ReportePersonal
import com.gacelas.analitica.domain.ReportesPersonales
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn

/** Estado de la pantalla de reportes personales. [reporte] es null mientras se calcula. */
data class EstadoReportes(val periodo: PeriodoReporte = PeriodoReporte.Semana, val reporte: ReportePersonal? = null, val atras: Int = 0)

/** Reportes personales del corredor: usa el caso de uso VerResumenPersonal y se actualiza con cada carrera. */
@OptIn(ExperimentalCoroutinesApi::class)
class ReportesPersonalesViewModel(
    private val ver: VerResumenPersonal,
    private val ahora: () -> Long,
) : ViewModel() {
    private val seleccion = MutableStateFlow(PeriodoReporte.Semana to 0)

    val estado: StateFlow<EstadoReportes> = seleccion
        .flatMapLatest { (p, a) -> ver(p, ReportesPersonales.referencia(p, ahora(), a)).map { EstadoReportes(p, it, a) } }
        .stateIn(viewModelScope, SharingStarted.Eagerly, EstadoReportes())

    fun elegir(p: PeriodoReporte) {
        seleccion.value = p to 0
    }

    /** Mueve el reporte un periodo hacia atras (+1) o hacia adelante (-1), sin pasar del actual. */
    fun mover(delta: Int) {
        val (p, a) = seleccion.value
        seleccion.value = p to (a + delta).coerceAtLeast(0)
    }

    /** Texto para compartir o CSV del reporte actual; null si aun no hay reporte. */
    fun exportar(formato: FormatoExportacion): String? = estado.value.reporte?.let { ExportarReporte(it, formato) }
}
