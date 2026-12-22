package com.gacelas.comunidad.domain.reglas

import com.gacelas.comunidad.domain.modelo.BorradorClub
import com.gacelas.comunidad.domain.modelo.Club
import com.gacelas.comunidad.domain.modelo.TipoClub

/** Pasos del formulario de club (iguales que la web, eventos/domain/formularioClub.ts). */
enum class PasoClub(val titulo: String) { Quienes("Quiénes son"), Entrenamientos("Entrenamientos"), Imagen("Imagen y privacidad") }

/** Reglas del formulario de club en pasos. */
object FormularioClubReglas {
    /** Horas que se eligen con un toque; "Otra" deja escribirla. */
    val HORAS = listOf("05:30", "06:00", "06:30", "18:00")
    /** Ritmo con el que arranca el control al activarlo (5:30 /km). */
    const val RITMO_INICIAL = 330
    /** Cupo con el que arranca el interruptor al activarlo. */
    const val CUPO_INICIAL = 20

    /** Los grupos tienen entrenamientos; las comunidades no. */
    fun pasos(tipo: TipoClub): List<PasoClub> =
        if (tipo == TipoClub.grupo) listOf(PasoClub.Quienes, PasoClub.Entrenamientos, PasoClub.Imagen) else listOf(PasoClub.Quienes, PasoClub.Imagen)

    /** Sube o baja el ritmo de a 15 s, entre 2:30 y 15:00 /km. */
    fun ajustarRitmo(seg: Int, delta: Int): Int = (seg + delta).coerceIn(150, 900)

    /** Sube o baja el cupo de a 5, entre 2 y 1000 personas. */
    fun ajustarCupo(n: Int, delta: Int): Int = (n + delta).coerceIn(2, 1000)

    /** 330 -> "5:30" */
    fun ritmoCorto(seg: Int): String = "${seg / 60}:${(seg % 60).toString().padStart(2, '0')}"

    /** Segundos por km del borrador; null si va libre o no se lee. */
    fun ritmoSeg(b: BorradorClub): Int? = b.ritmo.takeIf { it.isNotBlank() }?.let { leerRitmo(it) }

    /**
     * Primer error de lo que se llena en ese paso (null si se puede seguir). Cada paso revisa tambien los
     * anteriores, para que un salto entre pasos al editar no deje pasar un dato malo.
     */
    fun errorPaso(paso: PasoClub, b: BorradorClub, existentes: List<Club>, editandoId: String? = null): String? = when (paso) {
        PasoClub.Quienes -> validarClub(b.copy(ritmo = "", cupo = "", hora = "", contacto = ""), existentes, editandoId)
        PasoClub.Entrenamientos -> validarClub(b.copy(contacto = ""), existentes, editandoId)
        PasoClub.Imagen -> validarClub(b, existentes, editandoId) ?: if (b.contacto.length > 200) "El contacto es demasiado largo" else null
    }
}
