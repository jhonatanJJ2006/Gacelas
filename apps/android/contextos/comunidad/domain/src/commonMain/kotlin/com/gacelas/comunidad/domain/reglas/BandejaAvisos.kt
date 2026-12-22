package com.gacelas.comunidad.domain.reglas

import com.gacelas.comunidad.domain.modelo.Evento
import com.gacelas.comunidad.domain.modelo.Notificacion
import com.gacelas.comunidad.domain.modelo.TipoNotificacion
import kotlinx.datetime.Instant
import kotlinx.datetime.TimeZone
import kotlinx.datetime.atStartOfDayIn
import kotlinx.datetime.toLocalDateTime

/** Aviso tal como se muestra: varios aplausos a la misma carrera se juntan en uno. */
data class AvisoVista(val ids: List<String>, val principal: Notificacion, val nombres: List<String>, val leida: Boolean)

data class SeccionAvisos(val grupo: String, val avisos: List<AvisoVista>)

enum class AccionAviso { Ver, Seguir }

/** Reglas de la bandeja de avisos, iguales en la web (avisos/domain/bandeja.ts). */
object BandejaAvisos {
    val FILTROS = listOf("Todas", "Sin leer", "Social", "Eventos", "En vivo")
    private const val DIA_MS = 86_400_000L

    fun esSocial(t: TipoNotificacion) = t == TipoNotificacion.Like || t == TipoNotificacion.Comentario || t == TipoNotificacion.Seguidor
    fun esEvento(t: TipoNotificacion) = t == TipoNotificacion.Evento || t == TipoNotificacion.Club || t == TipoNotificacion.Pago

    fun filtrar(lista: List<Notificacion>, filtro: String): List<Notificacion> = when (filtro) {
        "Sin leer" -> lista.filter { !it.leida }
        "Social" -> lista.filter { esSocial(it.tipo) }
        "Eventos" -> lista.filter { esEvento(it.tipo) }
        "En vivo" -> lista.filter { it.tipo == TipoNotificacion.EnVivo }
        else -> lista
    }

    /** "Hoy", "Ayer", "Esta semana", "Antes" o "Recientes" (sin fecha); [inicioHoyMs] es la medianoche local. */
    fun grupoDia(creadoMs: Long?, inicioHoyMs: Long): String = when {
        creadoMs == null -> "Recientes"
        creadoMs >= inicioHoyMs -> "Hoy"
        creadoMs >= inicioHoyMs - DIA_MS -> "Ayer"
        creadoMs >= inicioHoyMs - 6 * DIA_MS -> "Esta semana"
        else -> "Antes"
    }

    fun agrupar(lista: List<Notificacion>, inicioHoyMs: Long): List<SeccionAvisos> {
        val secciones = linkedMapOf<String, MutableList<AvisoVista>>()
        for (n in lista) {
            val avisos = secciones.getOrPut(grupoDia(n.creadoMs, inicioHoyMs)) { mutableListOf() }
            val clave = n.link ?: n.mensaje
            val i = if (n.tipo == TipoNotificacion.Like) avisos.indexOfFirst { it.principal.tipo == TipoNotificacion.Like && (it.principal.link ?: it.principal.mensaje) == clave } else -1
            if (i >= 0) {
                val p = avisos[i]
                avisos[i] = p.copy(ids = p.ids + n.id, nombres = if (n.usuario in p.nombres) p.nombres else p.nombres + n.usuario, leida = p.leida && n.leida)
            } else {
                avisos += AvisoVista(listOf(n.id), n, listOf(n.usuario), n.leida)
            }
        }
        return secciones.map { (g, a) -> SeccionAvisos(g, a) }
    }

    private fun primerNombre(n: String) = n.trim().split(Regex("\\s+")).firstOrNull()?.takeIf { it.isNotEmpty() } ?: n

    /** "Ana", "Ana y Luis", "Ana, Luis y Eva" o "Diego, Ana y 4 más". */
    fun textoNombres(nombres: List<String>): String {
        if (nombres.size <= 1) return nombres.firstOrNull().orEmpty()
        val c = nombres.map(::primerNombre)
        return when (c.size) {
            2 -> "${c[0]} y ${c[1]}"
            3 -> "${c[0]}, ${c[1]} y ${c[2]}"
            else -> "${c[0]}, ${c[1]} y ${c.size - 2} más"
        }
    }

    fun mensaje(mensaje: String, personas: Int): String = if (personas <= 1) mensaje else mensaje
        .replace(Regex("^le dio like a"), "dieron like a")
        .replace(Regex("^aplaudió"), "aplaudieron")
        .replace(Regex("^le gustó"), "les gustó")

    /** Avisos que se leen como una frase con el nombre delante (social y en vivo). */
    fun esFrase(t: TipoNotificacion) = esSocial(t) || t == TipoNotificacion.EnVivo

    fun iniciales(nombre: String): String {
        val partes = nombre.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
        if (partes.isEmpty()) return "?"
        return (partes[0].take(1) + (partes.getOrNull(1)?.take(1) ?: "")).uppercase()
    }

    fun accion(t: TipoNotificacion): AccionAviso? = when (t) {
        TipoNotificacion.Seguidor -> AccionAviso.Seguir
        TipoNotificacion.EnVivo, TipoNotificacion.Evento, TipoNotificacion.Club, TipoNotificacion.Pago -> AccionAviso.Ver
        else -> null
    }

    fun textoVacio(filtro: String): Pair<String, String> = when (filtro) {
        "Sin leer" -> "Estás al día" to "No tienes avisos sin leer. Te avisamos cuando alguien te aplauda, te siga o salga a correr en vivo."
        "Social" -> "Nada nuevo por aquí" to "Aquí verás aplausos, comentarios y seguidores."
        "Eventos" -> "Sin avisos de eventos" to "Aquí verás tus eventos, clubes y pagos."
        "En vivo" -> "Nadie corriendo ahora" to "Te avisamos cuando alguien que sigues salga a correr en vivo."
        else -> "Sin avisos todavía" to "Te avisamos cuando alguien te aplauda, te siga o salga a correr en vivo."
    }

    private val DIAS = listOf("LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM")

    /** Hoja de calendario del proximo evento: "SÁB" y 27 en hora local. */
    fun hojaCalendario(inicioMs: Long, zona: TimeZone = TimeZone.currentSystemDefault()): Pair<String, Int> {
        val f = Instant.fromEpochMilliseconds(inicioMs).toLocalDateTime(zona)
        return DIAS[f.dayOfWeek.ordinal] to f.dayOfMonth
    }

    fun inicioDelDia(ms: Long, zona: TimeZone = TimeZone.currentSystemDefault()): Long =
        Instant.fromEpochMilliseconds(ms).toLocalDateTime(zona).date.atStartOfDayIn(zona).toEpochMilliseconds()

    /** "Es hoy", "Es mañana" o null cuando aun falta. */
    fun recordatorio(inicioMs: Long, inicioHoyMs: Long): String? = when {
        inicioMs < inicioHoyMs -> null
        inicioMs < inicioHoyMs + DIA_MS -> "Es hoy"
        inicioMs < inicioHoyMs + 2 * DIA_MS -> "Es mañana"
        else -> null
    }

    /** Proximo evento al que vas (inscrito o creado por ti), si lo hay. */
    fun proximoEvento(eventos: List<Evento>, inscritos: Set<String>, ahora: Long): Evento? = eventos
        .filter { (it.id in inscritos || it.creadoPorUsuario) && (it.inicioMs ?: 0) > ahora - 3 * 3_600_000L && it.inicioMs != null }
        .minByOrNull { it.inicioMs ?: Long.MAX_VALUE }
}
