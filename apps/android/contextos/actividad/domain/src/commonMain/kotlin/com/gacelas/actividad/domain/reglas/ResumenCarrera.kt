package com.gacelas.actividad.domain.reglas

import com.gacelas.actividad.domain.modelo.Parcial
import com.gacelas.actividad.domain.modelo.PuntoGps
import kotlin.math.abs
import kotlin.math.roundToInt

/** Un kilometro (o el tramo final) del resumen: ritmo, desnivel y lo rapido que fue. */
data class KmResumen(
    val numero: Int,
    val distanciaKm: Double,
    val segundos: Int,
    val ritmoSegKm: Double,
    val subidaM: Int,
    val bajadaM: Int,
    /** 0 es el kilometro mas rapido de la carrera y 1 el mas lento. */
    val lentitud: Double,
    val mejor: Boolean,
)

data class ElevacionResumen(val subidaM: Int, val bajadaM: Int, val maxM: Int, val minM: Int)

data class MarcaKm(val km: Int, val lat: Double, val lng: Double)

/** Como se sintio el corredor al terminar (1 muy mal a 5 genial). */
data class Sensacion(val valor: Int, val texto: String)

/**
 * Cuentas del resumen al terminar una carrera: cada kilometro con su ritmo y su desnivel,
 * el perfil de altura, la subida mas dura y donde cae cada kilometro en el mapa.
 * Misma regla que la web (apps/web/src/contexts/actividad/domain/resumen.ts).
 */
object ResumenCarrera {
    /** Cambios de altura menores que esto se toman como ruido del GPS. */
    const val UMBRAL_DESNIVEL_M = 2.0

    val SENSACIONES = listOf(
        Sensacion(1, "Muy mal"),
        Sensacion(2, "Mal"),
        Sensacion(3, "Normal"),
        Sensacion(4, "Bien"),
        Sensacion(5, "Genial"),
    )

    fun sensacionValida(v: Int?): Int? = v?.takeIf { it in 1..5 }

    private class Tramo(val metros: Double, val altitudM: Double?)

    private fun recorrido(puntos: List<PuntoGps>): List<Tramo> {
        var metros = 0.0
        return puntos.mapIndexed { i, p ->
            if (i > 0) metros += Geo.haversineM(puntos[i - 1], p)
            Tramo(metros, p.altitudM)
        }
    }

    /** Subida y bajada entre dos distancias, con histeresis para que el ruido no sume metros. */
    private fun desnivelEntre(tramos: List<Tramo>, desdeM: Double, hastaM: Double): Pair<Int, Int> {
        var subida = 0.0
        var bajada = 0.0
        var base: Double? = null
        for (t in tramos) {
            val alt = t.altitudM ?: continue
            if (t.metros < desdeM || t.metros > hastaM) continue
            val b = base
            if (b == null) {
                base = alt
                continue
            }
            val d = alt - b
            if (abs(d) < UMBRAL_DESNIVEL_M) continue
            if (d > 0) subida += d else bajada -= d
            base = alt
        }
        return subida.roundToInt() to bajada.roundToInt()
    }

    fun kilometros(parciales: List<Parcial>, puntos: List<PuntoGps>): List<KmResumen> {
        val km = AnalisisCarrera.parcialesPorKm(parciales)
        if (km.isEmpty()) return emptyList()
        val tramos = recorrido(puntos)
        val ritmos = km.map { it.segundos / it.distanciaKm }
        // El tramo final corto no compite por el mejor kilometro: su ritmo engana.
        val completos = km.indices.filter { km[it].distanciaKm >= 0.95 }.map { ritmos[it] }
        val rapido = (completos.ifEmpty { ritmos }).min()
        val lento = ritmos.max()
        var inicioM = 0.0
        return km.mapIndexed { i, p ->
            val finM = inicioM + p.distanciaKm * 1000
            val (subida, bajada) = desnivelEntre(tramos, inicioM, finM)
            inicioM = finM
            val r = ritmos[i]
            KmResumen(
                numero = p.numero,
                distanciaKm = p.distanciaKm,
                segundos = p.segundos,
                ritmoSegKm = r,
                subidaM = subida,
                bajadaM = bajada,
                lentitud = if (lento - rapido < 1) 0.0 else ((r - rapido) / (lento - rapido)).coerceIn(0.0, 1.0),
                mejor = r == rapido,
            )
        }
    }

    /** Subida y bajada de toda la carrera, y la altura maxima y minima. null sin alturas. */
    fun elevacion(puntos: List<PuntoGps>): ElevacionResumen? {
        val alturas = puntos.mapNotNull { it.altitudM }
        if (alturas.size < 2) return null
        val tramos = recorrido(puntos)
        val (subida, bajada) = desnivelEntre(tramos, 0.0, tramos.last().metros)
        return ElevacionResumen(subida, bajada, alturas.max().roundToInt(), alturas.min().roundToInt())
    }

    /** El kilometro con mas subida, si sube al menos 5 m. */
    fun subidaMasDura(kms: List<KmResumen>): KmResumen? =
        kms.filter { it.subidaM >= 5 }.maxByOrNull { it.subidaM }

    /** Donde termina cada kilometro completo, para marcarlo en el mapa. */
    fun marcasKm(puntos: List<PuntoGps>): List<MarcaKm> {
        val tramos = recorrido(puntos)
        val marcas = ArrayList<MarcaKm>()
        var siguiente = 1000.0
        for (i in 1 until puntos.size) {
            while (tramos[i].metros >= siguiente) {
                val a = tramos[i - 1].metros
                val t = if (tramos[i].metros == a) 0.0 else (siguiente - a) / (tramos[i].metros - a)
                marcas.add(
                    MarcaKm(
                        km = (siguiente / 1000).toInt(),
                        lat = puntos[i - 1].lat + (puntos[i].lat - puntos[i - 1].lat) * t,
                        lng = puntos[i - 1].lng + (puntos[i].lng - puntos[i - 1].lng) * t,
                    ),
                )
                siguiente += 1000
            }
        }
        return marcas
    }

    /** Los puntos del kilometro `numero` (el 1 va de 0 a 1000 m), para resaltarlo. */
    fun puntosDelKm(puntos: List<PuntoGps>, kms: List<KmResumen>, numero: Int): List<PuntoGps> {
        val i = kms.indexOfFirst { it.numero == numero }
        if (i < 0) return emptyList()
        val desdeM = kms.take(i).sumOf { it.distanciaKm * 1000 }
        val hastaM = desdeM + kms[i].distanciaKm * 1000
        val tramos = recorrido(puntos)
        return puntos.filterIndexed { j, _ -> tramos[j].metros >= desdeM - 1 && tramos[j].metros <= hastaM + 1 }
    }

    /** Diferencia de ritmo contra la media, en segundos por km (negativo es mas rapido). */
    fun contraMedia(ritmoSegKm: Double, mediaSegKm: Double): Int = (ritmoSegKm - mediaSegKm).roundToInt()

    /** Calorias estimadas: 1 kcal por kg y km, con 70 kg si no hay peso. */
    fun caloriasEstimadas(distanciaKm: Double, pesoKg: Double?): Int =
        (distanciaKm * (pesoKg?.takeIf { it > 0 } ?: 70.0)).roundToInt()
}
