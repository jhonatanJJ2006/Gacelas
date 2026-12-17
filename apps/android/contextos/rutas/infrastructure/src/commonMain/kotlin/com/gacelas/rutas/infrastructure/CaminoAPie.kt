package com.gacelas.rutas.infrastructure

import com.gacelas.rutas.domain.reglas.CaminoCalles
import com.gacelas.shared.fmt
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/**
 * Camino a pie por calles hasta el inicio de la ruta con el OSRM de FOSSGIS
 * (routing.openstreetmap.de, perfil a pie): gratis, sin clave, datos de OpenStreetMap (ODbL).
 * Es el mismo servicio con el que se trazaron las rutas oficiales (scripts/rutas-loja) y el mismo
 * que usa la web (caminoAPie.ts). Su uso justo pide pocas consultas (maximo una por segundo), por
 * eso solo se pide al empezar y cuando el corredor se aparta del camino (Guia.debePedirCamino).
 * Si falla, la pantalla vuelve a la linea recta.
 */
class CaminoAPie(
    /** Descarga el texto de una URL; en las pruebas se sustituye. */
    private val descargar: suspend (String) -> String = { com.gacelas.shared.Red.texto(it, cabeceras = mapOf("User-Agent" to AGENTE)) },
) {
    suspend fun buscar(desde: Pair<Double, Double>, hasta: Pair<Double, Double>): CaminoCalles? =
        runCatching { leer(descargar(url(desde, hasta))) }.getOrNull()
            ?.let { CaminoCalles(it, hasta) }

    companion object {
        const val URL_OSRM_A_PIE = "https://routing.openstreetmap.de/routed-foot/route/v1/foot/"
        /** El servicio pide un agente de usuario que identifique a la app. */
        const val AGENTE = "Gacelas-Android"
        /** Lo que el mapa debe mostrar cuando dibuja un camino del servicio. */
        const val ATRIBUCION = "Camino a pie: © OpenStreetMap, OSRM (FOSSGIS)"

        private fun coord(c: Pair<Double, Double>) = "%.6f,%.6f".fmt(c.second, c.first)

        fun url(desde: Pair<Double, Double>, hasta: Pair<Double, Double>) =
            URL_OSRM_A_PIE + coord(desde) + ";" + coord(hasta) + "?overview=full&geometries=geojson"

        /** Puntos (lat, lng) del camino en la respuesta de OSRM, o null si no hay un camino usable. */
        fun leer(json: String): List<Pair<Double, Double>>? {
            val r = runCatching { Json.parseToJsonElement(json).jsonObject }.getOrNull() ?: return null
            if (r["code"]?.jsonPrimitive?.content != "Ok") return null
            val coordenadas = runCatching {
                r["routes"]!!.jsonArray.first().jsonObject["geometry"]!!.jsonObject["coordinates"]!!.jsonArray
            }.getOrNull() ?: return null
            val puntos = coordenadas.mapNotNull { c ->
                val par = c as? JsonArray ?: return@mapNotNull null
                val lng = par.getOrNull(0)?.jsonPrimitive?.doubleOrNull
                val lat = par.getOrNull(1)?.jsonPrimitive?.doubleOrNull
                if (lat != null && lng != null && lat.isFinite() && lng.isFinite()) lat to lng else null
            }
            return puntos.takeIf { it.size >= 2 }
        }
    }
}
