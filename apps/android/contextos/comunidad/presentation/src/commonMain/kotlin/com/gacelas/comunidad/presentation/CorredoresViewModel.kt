package com.gacelas.comunidad.presentation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.gacelas.comunidad.domain.modelo.CorredorPublico
import com.gacelas.comunidad.domain.reglas.FiltroCorredores
import com.gacelas.comunidad.domain.reglas.filtrarCorredores
import com.gacelas.comunidad.domain.repositorio.FeedRepository
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

/** Buscar corredores (igual que /comunidad/corredores en la web): una consulta al servidor por busqueda. */
class CorredoresViewModel(private val feed: FeedRepository?, consultaInicial: String = "") : ViewModel() {
    private val _consulta = MutableStateFlow(consultaInicial)
    val consulta: StateFlow<String> = _consulta.asStateFlow()
    private val _filtro = MutableStateFlow(FiltroCorredores.Todos)
    val filtro: StateFlow<FiltroCorredores> = _filtro.asStateFlow()
    private val _siguiendo = MutableStateFlow<Set<String>>(emptySet())
    val siguiendo: StateFlow<Set<String>> = _siguiendo.asStateFlow()

    /** null mientras carga. */
    private val _resultados = MutableStateFlow<List<CorredorPublico>?>(null)
    val lista: StateFlow<List<CorredorPublico>?> = combine(_resultados, _filtro, _siguiendo, _consulta) { r, f, s, q ->
        r?.let { filtrarCorredores(it, f, s, q) }
    }.stateIn(viewModelScope, SharingStarted.Eagerly, null)

    private var busqueda: Job? = null

    init {
        viewModelScope.launch { _siguiendo.value = feed?.let { runCatching { it.siguiendo() }.getOrNull() }.orEmpty() }
        buscarAhora(0)
    }

    fun consulta(texto: String) {
        _consulta.value = texto
        buscarAhora(250)
    }

    fun filtro(f: FiltroCorredores) { _filtro.value = f }

    fun alternarSeguir(id: String) {
        val f = feed ?: return
        val antes = _siguiendo.value
        _siguiendo.value = if (id in antes) antes - id else antes + id
        viewModelScope.launch { runCatching { f.alternarSeguir(id) }.onSuccess { _siguiendo.value = it }.onFailure { _siguiendo.value = antes } }
    }

    private fun buscarAhora(espera: Long) {
        busqueda?.cancel()
        _resultados.value = null
        busqueda = viewModelScope.launch {
            if (espera > 0) delay(espera)
            _resultados.value = feed?.let { runCatching { it.buscarCorredores(_consulta.value) }.getOrNull() }.orEmpty()
        }
    }
}
