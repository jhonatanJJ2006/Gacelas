package com.gacelas.tracking

import com.gacelas.actividad.domain.modelo.Parcial
import com.gacelas.identidad.domain.modelo.ConfigIntervalos
import kotlin.math.abs

/** Vuelta comparada con la anterior del mismo tipo (positivo = mas lenta). */
data class VueltaComparada(val numero: Int, val segundos: Int, val distanciaKm: Double, val diferencia: Int?, val mejor: Boolean)

/** Vuelta o kilometro en curso; [progreso] llena el anillo (0..1). */
data class TramoEnCurso(val vuelta: Boolean, val numero: Int, val segundos: Int, val progreso: Float)

data class TramoIntervalo(val trabajo: Boolean, val segundos: Int)

enum class EstadoRitmo { SinDato, Dentro, Lento, Rapido }

/** [aguja]: -1 muy lento (izquierda), 0 en el objetivo, 1 muy rapido (derecha). */
data class LecturaRitmo(val estado: EstadoRitmo, val aguja: Float, val texto: String)

/** Reglas de la pantalla del cronometro (Libre, Intervalos y Ritmo), iguales en la web. */
object ReglasCronometro {
    const val MARGEN_RITMO_SEG = 10

    fun vueltasComparadas(parciales: List<Parcial>, manual: Boolean): List<VueltaComparada> {
        val propias = parciales.filter { it.manual == manual }
        val mejorSeg = if (propias.size >= 2) propias.minOf { it.segundos } else null
        return propias.mapIndexed { i, p ->
            VueltaComparada(p.numero, p.segundos, p.distanciaKm, if (i == 0) null else p.segundos - propias[i - 1].segundos, mejorSeg != null && p.segundos == mejorSeg)
        }
    }

    /** Vuelta en curso si ya se marco alguna; si no, kilometro en curso. Sin anterior da una vuelta por minuto. */
    fun tramoEnCurso(segundos: Int, parciales: List<Parcial>): TramoEnCurso {
        val manuales = parciales.filter { it.manual }
        val vuelta = manuales.isNotEmpty()
        val propios = if (vuelta) manuales else parciales.filter { !it.manual }
        val seg = (segundos - propios.sumOf { it.segundos }).coerceAtLeast(0)
        val referencia = propios.lastOrNull()?.segundos ?: 0
        val progreso = if (referencia > 0) (seg.toFloat() / referencia).coerceAtMost(1f) else (seg % 60) / 60f
        return TramoEnCurso(vuelta, propios.size + 1, seg, progreso)
    }

    private fun mmss(seg: Int): String {
        val s = abs(seg)
        return "${s / 60}:${(s % 60).toString().padStart(2, '0')}"
    }

    /** "+0:09", "-0:06" o "0:00". */
    fun textoDiferencia(seg: Int): String = if (seg == 0) "0:00" else "${if (seg > 0) "+" else "-"}${mmss(seg)}"

    fun tramos(c: ConfigIntervalos): List<TramoIntervalo> = buildList {
        for (r in 1..c.rondas) {
            add(TramoIntervalo(true, c.trabajoSeg))
            if (r < c.rondas && c.descansoSeg > 0) add(TramoIntervalo(false, c.descansoSeg))
        }
    }

    /** Indice del tramo en curso (igual a la cantidad de tramos cuando termino). */
    fun indiceTramo(c: ConfigIntervalos, transcurrido: Int): Int {
        var acumulado = 0
        tramos(c).forEachIndexed { i, t ->
            acumulado += t.segundos
            if (transcurrido < acumulado) return i
        }
        return tramos(c).size
    }

    /** Segundo en que empieza el tramo siguiente (boton Saltar). */
    fun inicioTramoSiguiente(c: ConfigIntervalos, transcurrido: Int): Int {
        val lista = tramos(c)
        return lista.take((indiceTramo(c, transcurrido) + 1).coerceAtMost(lista.size)).sumOf { it.segundos }
    }

    fun textoTramoSiguiente(c: ConfigIntervalos, transcurrido: Int): String {
        val sig = tramos(c).getOrNull(indiceTramo(c, transcurrido) + 1) ?: return "Último tramo: a darlo todo"
        return if (sig.trabajo) "Luego: trabajo ${mmss(sig.segundos)} fuerte" else "Luego: descanso ${mmss(sig.segundos)} trotando"
    }

    fun faltan(c: ConfigIntervalos, transcurrido: Int): Int = (PlanIntervalos(c).duracionTotalSeg - transcurrido).coerceAtLeast(0)

    /** "8 × 1:30 fuerte + 1:00 suave". */
    fun resumenEntreno(c: ConfigIntervalos): String =
        if (c.descansoSeg > 0) "${c.rondas} × ${mmss(c.trabajoSeg)} fuerte + ${mmss(c.descansoSeg)} suave"
        else "${c.rondas} × ${mmss(c.trabajoSeg)} fuerte sin descanso"

    fun textoAvisos(c: ConfigIntervalos): String = when {
        c.sonido && c.vibracion -> "Aviso con sonido y vibración al cambiar"
        c.sonido -> "Aviso con sonido al cambiar"
        c.vibracion -> "Aviso con vibración al cambiar"
        else -> "Sin avisos al cambiar"
    }

    fun ajustarTrabajo(c: ConfigIntervalos, d: Int) = (c.trabajoSeg + d).coerceIn(10, 1800)
    fun ajustarDescanso(c: ConfigIntervalos, d: Int) = (c.descansoSeg + d).coerceIn(0, 900)
    fun ajustarRondas(c: ConfigIntervalos, d: Int) = (c.rondas + d).coerceIn(1, 50)

    fun lecturaRitmo(actual: Int?, objetivo: Int): LecturaRitmo {
        if (actual == null) return LecturaRitmo(EstadoRitmo.SinDato, 0f, "Empieza a correr para medir tu ritmo")
        val d = actual - objetivo
        val aguja = (-d / 30f).coerceIn(-1f, 1f)
        val s = abs(d)
        return when {
            s <= MARGEN_RITMO_SEG -> LecturaRitmo(
                EstadoRitmo.Dentro, aguja,
                if (d == 0) "Vas justo en tu ritmo" else "Vas $s s más ${if (d > 0) "lento" else "rápido"}: dentro del margen",
            )
            d > 0 -> LecturaRitmo(EstadoRitmo.Lento, aguja, "Vas $s s más lento: sube un poco")
            else -> LecturaRitmo(EstadoRitmo.Rapido, aguja, "Vas $s s más rápido: baja un poco")
        }
    }

    fun ajustarObjetivoRitmo(o: Int, d: Int) = (o + d).coerceIn(150, 900)
    fun ajustarPasos(bpm: Int, d: Int) = (bpm + d).coerceIn(100, 220)

}
