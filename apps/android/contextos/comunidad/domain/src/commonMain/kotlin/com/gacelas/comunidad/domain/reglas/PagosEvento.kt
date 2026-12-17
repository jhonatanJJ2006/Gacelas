package com.gacelas.comunidad.domain.reglas

import com.gacelas.comunidad.domain.modelo.DatosPago
import com.gacelas.comunidad.domain.modelo.PagoEvento

/** Pasos de la inscripcion pagada (igual que la web): transferir, subir la captura y la revision. */
enum class PasoPago(val nombre: String) { Transferir("Transferir"), Captura("Captura"), Revision("Revisión") }

/** Donde abre el flujo: con un comprobante pendiente o rechazado se ve su estado. */
fun pasoInicial(pago: PagoEvento?): PasoPago =
    if (pago?.estado == "pendiente" || pago?.estado == "rechazado") PasoPago.Revision else PasoPago.Transferir

private fun limpio(v: String?): String? = v?.trim()?.takeIf { it.isNotEmpty() }

/** Datos de pago desde los campos de la fila; null si el organizador no lleno ninguno. */
fun datosPago(banco: String?, tipo: String?, numero: String?, titular: String?, identificacion: String?): DatosPago? {
    val t = limpio(tipo)
    val d = DatosPago(
        banco = limpio(banco),
        tipoCuenta = t?.takeIf { it == "ahorros" || it == "corriente" },
        numeroCuenta = limpio(numero),
        titular = limpio(titular),
        identificacion = limpio(identificacion),
    )
    return if (listOf(d.banco, d.tipoCuenta, d.numeroCuenta, d.titular, d.identificacion).any { it != null }) d else null
}

/** Filas etiqueta y valor de la tarjeta "Datos para transferir", sin las vacias. */
fun filasDatosPago(d: DatosPago?): List<Pair<String, String>> {
    if (d == null) return emptyList()
    return listOfNotNull(
        d.banco?.let { "Banco" to it },
        d.tipoCuenta?.let { "Tipo" to if (it == "ahorros") "Cuenta de ahorros" else "Cuenta corriente" },
        d.numeroCuenta?.let { "Número" to it },
        d.titular?.let { "A nombre de" to it },
        d.identificacion?.let { "Cédula o RUC" to it },
    )
}

/** Texto para "Copiar todo": una linea por dato, listo para pegar en la app del banco. */
fun textoDatosPago(d: DatosPago?, monto: String? = null): String =
    (filasDatosPago(d).map { (e, v) -> "$e: $v" } + listOfNotNull(monto?.let { "Valor: $it" })).joinToString("\n")

/** El monto declarado coincide con el valor del evento (con tolerancia de un centavo). */
fun montoCoincide(monto: Double?, precio: Double?): Boolean =
    monto != null && precio != null && monto.isFinite() && kotlin.math.abs(monto - precio) < 0.01
