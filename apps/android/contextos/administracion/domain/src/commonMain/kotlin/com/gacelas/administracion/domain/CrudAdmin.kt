package com.gacelas.administracion.domain

/**
 * Reglas del CRUD del panel (paridad con apps/web/src/contexts/admin/ui/crud.tsx): validacion de los
 * formularios con los mismos limites que las columnas, busqueda sin tildes y paginacion.
 */

/** Errores por campo; vacio = formulario valido. */
typealias ErroresAdmin = Map<String, String>

/** Tamano de pagina de las listas del panel. */
const val TAM_PAGINA_ADMIN = 8

/** Dificultades que acepta routes.difficulty (igual que la web). */
val DIFICULTADES_RUTA = listOf("Fácil", "Moderado", "Difícil")

private val PATRON_USUARIO = Regex("^[a-z0-9._]{3,30}$")

data class PaginaAdmin<T>(val items: List<T>, val pagina: Int, val total: Int, val paginas: Int) {
    val hayAnterior: Boolean get() = pagina > 0
    val haySiguiente: Boolean get() = pagina < paginas - 1
}

/** Corta [lista] en paginas de [tam]; una pagina fuera de rango se ajusta a la ultima valida. */
fun <T> paginar(lista: List<T>, pagina: Int, tam: Int = TAM_PAGINA_ADMIN): PaginaAdmin<T> {
    val paginas = maxOf(1, (lista.size + tam - 1) / tam)
    val p = pagina.coerceIn(0, paginas - 1)
    return PaginaAdmin(lista.drop(p * tam).take(tam), p, lista.size, paginas)
}

private val TILDES = mapOf('á' to 'a', 'é' to 'e', 'í' to 'i', 'ó' to 'o', 'ú' to 'u', 'ü' to 'u', 'ñ' to 'n')

/** Minusculas y sin tildes, para buscar "jipiro" o "Jipíro" por igual. */
fun normalizarBusqueda(s: String): String = s.trim().lowercase().map { TILDES[it] ?: it }.joinToString("")

/** true si alguno de [campos] contiene la consulta (vacia = todo coincide). */
fun coincideBusqueda(consulta: String, vararg campos: String?): Boolean {
    val q = normalizarBusqueda(consulta)
    if (q.isEmpty()) return true
    return campos.any { it != null && normalizarBusqueda(it).contains(q) }
}

private fun largo(s: String?) = s?.trim()?.length ?: 0

fun validarRuta(r: RutaAdmin): ErroresAdmin = buildMap {
    if (largo(r.nombre) !in 3..80) put("nombre", "El nombre debe tener entre 3 y 80 caracteres.")
    if (!(r.distanciaKm > 0 && r.distanciaKm < 9999)) put("distancia", "La distancia debe ser mayor que 0 y menor que 9999 km.")
    if (r.dificultad !in DIFICULTADES_RUTA) put("dificultad", "Elige la dificultad.")
    if (r.desnivelM !in 0..9000) put("desnivel", "El desnivel debe estar entre 0 y 9000 m.")
    if (largo(r.descripcion) > 1000) put("descripcion", "La descripción admite hasta 1000 caracteres.")
}

fun validarClub(c: ClubAdmin): ErroresAdmin = buildMap {
    if (largo(c.nombre) !in 3..60) put("nombre", "El nombre debe tener entre 3 y 60 caracteres.")
    if (largo(c.descripcion) > 500) put("descripcion", "La descripción admite hasta 500 caracteres.")
    if (largo(c.ubicacion) > 80) put("ubicacion", "La zona admite hasta 80 caracteres.")
    if (largo(c.ciudad) > 60) put("ciudad", "La ciudad admite hasta 60 caracteres.")
    if (largo(c.puntoEncuentro) > 120) put("encuentro", "El punto de encuentro admite hasta 120 caracteres.")
}

fun validarEvento(e: EventoAdmin): ErroresAdmin = buildMap {
    if (largo(e.titulo) !in 3..120) put("titulo", "El título debe tener entre 3 y 120 caracteres.")
    if (largo(e.descripcion) > 2000) put("descripcion", "La descripción admite hasta 2000 caracteres.")
    if (largo(e.lugar) > 120) put("lugar", "El lugar admite hasta 120 caracteres.")
    if (e.publicado && largo(e.lugar) == 0) put("lugar", "Para publicar, indica el lugar.")
    if (e.publicado && e.iniciaEn.isNullOrBlank()) put("inicio", "Para publicar, indica la fecha y la hora.")
    val inicio = e.iniciaEn?.trim().orEmpty()
    if (inicio.isNotEmpty() && !Regex("^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}.*").matches(inicio)) put("inicio", "La fecha no es válida.")
    if (e.distanciaKm < 0 || e.distanciaKm > 500) put("distancia", "La distancia debe estar entre 0 y 500 km.")
    if (e.esPagado && (e.precio == null || e.precio <= 0.0)) put("precio", "Indica un precio mayor a 0.")
    if (e.esPagado && !Regex("^[A-Z]{3}$").matches(e.moneda)) put("moneda", "Usa un código de 3 letras, por ejemplo USD.")
    if (largo(e.pagoInstrucciones) > 1000) put("instrucciones", "Las notas de pago admiten hasta 1000 caracteres.")
    // Cuenta para transferir: mismas reglas que events_pago_datos_check (060). Solo cuenta si es pagado.
    if (e.esPagado) {
        if (largo(e.pagoBanco) > 80) put("banco", "El banco admite hasta 80 caracteres.")
        if (e.pagoTipoCuenta.isNotBlank() && e.pagoTipoCuenta !in setOf("ahorros", "corriente")) put("tipoCuenta", "Elige ahorros o corriente.")
        val numero = e.pagoNumeroCuenta.trim()
        if (numero.isNotEmpty() && !Regex("^[0-9 -]{4,30}$").matches(numero)) put("numeroCuenta", "El número de cuenta lleva de 4 a 30 dígitos, espacios o guiones.")
        if (largo(e.pagoTitular) > 120) put("titular", "El titular admite hasta 120 caracteres.")
        val id = e.pagoIdentificacion.trim()
        if (id.isNotEmpty() && !Regex("^[0-9]{10,13}$").matches(id)) put("identificacion", "La cédula o el RUC lleva de 10 a 13 dígitos.")
    }
}

fun validarPerfil(p: PerfilEditable): ErroresAdmin = buildMap {
    if (!PATRON_USUARIO.matches(p.username.trim())) put("username", "De 3 a 30 caracteres: minúsculas, números, punto o guion bajo.")
    if (largo(p.nombre) > 80) put("nombre", "El nombre admite hasta 80 caracteres.")
    if (largo(p.bio) > 300) put("bio", "La biografía admite hasta 300 caracteres.")
    if (largo(p.ubicacion) > 80) put("ubicacion", "La ubicación admite hasta 80 caracteres.")
}
