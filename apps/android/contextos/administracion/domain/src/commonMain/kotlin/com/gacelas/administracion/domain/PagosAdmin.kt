package com.gacelas.administracion.domain

/*
 * Reglas de la pantalla de pagos del admin (paridad con apps/web/src/contexts/admin/ui/pagosAdmin.ts):
 * comparar lo que declaro el corredor con el valor del evento, agrupar por evento, motivos rapidos de
 * rechazo y lo recaudado en el mes.
 */

/** Monto corto como en la app: "$10" o "$12,50" en dolares; "10 EUR" en otras monedas. */
fun montoCorto(n: Double?, moneda: String = "USD"): String? {
    if (n == null) return null
    val centavos = kotlin.math.round(n * 100).toLong()
    val t = if (centavos % 100 == 0L) (centavos / 100).toString()
    else (centavos / 100).toString() + "," + (centavos % 100).toString().padStart(2, '0')
    return if (moneda == "USD") "\$" + t else "$t $moneda"
}

sealed interface Comparacion {
    object Coincide : Comparacion
    data class Falta(val diferencia: Double) : Comparacion
    data class Sobra(val diferencia: Double) : Comparacion
    object SinMonto : Comparacion
}

/** Lo que declaro el corredor frente al valor del evento (al centavo). */
fun compararPago(monto: Double?, precio: Double?): Comparacion {
    if (monto == null || precio == null) return Comparacion.SinMonto
    val d = kotlin.math.round((precio - monto) * 100) / 100
    return when {
        d == 0.0 -> Comparacion.Coincide
        d > 0 -> Comparacion.Falta(d)
        else -> Comparacion.Sobra(-d)
    }
}

fun textoComparacion(k: Comparacion, moneda: String = "USD"): String = when (k) {
    Comparacion.Coincide -> "Coincide"
    is Comparacion.Falta -> "Faltan " + montoCorto(k.diferencia, moneda)
    is Comparacion.Sobra -> "Sobran " + montoCorto(k.diferencia, moneda)
    Comparacion.SinMonto -> "Sin monto"
}

data class GrupoPagos(
    val eventId: String,
    val titulo: String,
    val evento: EventoAdmin?,
    val pagos: List<ComprobanteAdmin>,
) {
    val pendientes: Int get() = pagos.count { it.estado == "pendiente" }
}

/** Agrupa por evento: los pagos mas antiguos primero, y los grupos por su pago mas antiguo. */
fun agruparPorEvento(pagos: List<ComprobanteAdmin>, eventos: List<EventoAdmin> = emptyList()): List<GrupoPagos> =
    pagos.sortedBy { it.creadoEn.orEmpty() }
        .groupBy { it.eventId }
        .map { (id, l) -> GrupoPagos(id, l.first().evento, eventos.firstOrNull { it.id == id }, l) }

/** Orden en que se revisan: el mismo de la lista agrupada. */
fun ordenRevision(grupos: List<GrupoPagos>): List<ComprobanteAdmin> = grupos.flatMap { it.pagos }

val MOTIVOS_RAPIDOS = listOf("El monto no coincide", "No se lee la captura", "No llegó a la cuenta", "Otro motivo")

/** Texto que se propone al tocar un motivo rapido; el admin lo puede editar antes de enviar. */
fun textoMotivo(motivo: String, c: ComprobanteAdmin): String {
    val vale = montoCorto(c.precio, c.moneda)
    val declaro = montoCorto(c.monto, c.moneda)
    return when (motivo) {
        "El monto no coincide" ->
            if (declaro != null && vale != null) "La captura muestra $declaro y la inscripción vale $vale. Envía el comprobante completo."
            else "El monto de la captura no coincide con el valor de la inscripción" + (vale?.let { " ($it)" } ?: "") + ". Envía el comprobante completo."
        "No se lee la captura" -> "No se lee bien la captura. Envía una foto más clara donde se vean el monto y la fecha."
        "No llegó a la cuenta" -> "La transferencia todavía no aparece en la cuenta. Revisa con tu banco y envía otra captura."
        else -> ""
    }
}

data class ResumenMes(val total: Double, val aprobados: Int, val rechazados: Int)

/** Lo recaudado y revisado en el mes dado como "AAAA-MM" (por fecha de revision). */
fun resumenMes(pagos: List<ComprobanteAdmin>, mes: String): ResumenMes {
    val delMes = { c: ComprobanteAdmin -> c.revisadoEn?.startsWith(mes) == true }
    val aprobados = pagos.filter { it.estado == "aprobado" && delMes(it) }
    val rechazados = pagos.count { it.estado == "rechazado" && delMes(it) }
    return ResumenMes(aprobados.sumOf { it.monto ?: it.precio ?: 0.0 }, aprobados.size, rechazados)
}

fun primerNombre(nombre: String): String = nombre.trim().split(Regex("\\s+")).firstOrNull()?.takeIf { it.isNotEmpty() } ?: nombre

fun esPdf(path: String): Boolean = path.lowercase().let { it.endsWith(".pdf") || it.startsWith("data:application/pdf") }
