package com.gacelas.administracion.infrastructure

import com.gacelas.administracion.domain.AccionReporte
import com.gacelas.administracion.domain.AlertaSos
import com.gacelas.administracion.domain.ClubAdmin
import com.gacelas.administracion.domain.DiaEstadistica
import com.gacelas.administracion.domain.EscenarioVivo
import com.gacelas.administracion.domain.EstadisticasAdmin
import com.gacelas.administracion.domain.EstadoReporte
import com.gacelas.administracion.domain.EventoAdmin
import com.gacelas.administracion.domain.ImportacionEcu
import com.gacelas.administracion.domain.MetricasAdmin
import com.gacelas.administracion.domain.PuntoGeo
import com.gacelas.administracion.domain.ReporteAdmin
import com.gacelas.administracion.domain.RolAdmin
import com.gacelas.administracion.domain.RutaAdmin
import com.gacelas.administracion.domain.UsuarioAdmin
import com.gacelas.administracion.domain.VersionEnUso
import com.gacelas.administracion.domain.VersionPublicada
import com.gacelas.administracion.domain.prioridadPorMotivo
import kotlinx.datetime.Clock
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.minus
import kotlinx.datetime.plus
import kotlinx.datetime.toInstant
import kotlinx.datetime.toLocalDateTime
import kotlin.time.Duration
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.minutes

private val LOJA = TimeZone.of("America/Guayaquil")
private val MESES = listOf(
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
)

/**
 * Panel de ejemplo para el modo demo de la build debug: los mismos datos que /admin?demo de la web,
 * con fechas relativas a [ahora] para que siempre haya un SOS activo, casos recientes, eventos
 * proximos, ultimos accesos e importaciones ECU 911 del mes anterior. Vive solo en memoria: no
 * llama al servidor ni escribe nada fuera del proceso.
 */
class AdminRepositorioDemo(private val ahora: Instant = Clock.System.now()) : AdminRepositorioMemoria(RolAdmin.Admin) {
    private val hoy: LocalDate = ahora.toLocalDateTime(LOJA).date

    private fun hace(d: Duration) = (ahora - d).toString()

    /** Fecha a las [hora]:[minuto] de Loja, [dias] desde hoy (negativo hacia atras). */
    private fun dia(dias: Int, hora: Int, minuto: Int = 0): String =
        LocalDateTime(hoy.plus(dias, DateTimeUnit.DAY), LocalTime(hora, minuto)).toInstant(LOJA).toString()

    private fun mes(atras: Int): LocalDate = LocalDate(hoy.year, hoy.monthNumber, 1).minus(atras, DateTimeUnit.MONTH)
    private fun periodo(m: LocalDate) = "${m.year}-${m.monthNumber.toString().padStart(2, '0')}"

    init {
        usuarios.clear()
        usuarios += listOf(
            Triple("Andrea Montaño", "andre.mont", 214.0), Triple("Kevin Jaramillo", "kevin.jaramillo", 66.0),
            Triple("Daniela Cueva", "dani.cueva", 412.0), Triple("Luis Ordóñez", "luiso.trail", 1020.0),
            Triple("Jhonatan Jara", "jhonatan", 880.0), Triple("Sofía Paredes", "sofi.paredes", 138.0),
            Triple("Mateo Castillo", "mateo.cas", 47.0), Triple("Valeria Guamán", "vale.guaman", 305.0),
        ).mapIndexed { i, (nombre, usuario, km) ->
            UsuarioAdmin(
                id = "u$i", username = usuario, nombre = nombre,
                creadoEn = dia(-(9 + i * 6), 10),
                suspendidoEn = if (usuario == "mateo.cas") dia(-2, 9) else null,
                rol = when (usuario) { "dani.cueva" -> RolAdmin.Moderador; "jhonatan" -> RolAdmin.Admin; else -> null },
                carreras = (km / 6).toLong(), km = km,
                ultimoAcceso = if (i == 6) null else hace((25 + i * 150).minutes),
                plataforma = if (i == 6) null else if (i % 3 == 1) "web" else "android",
                versionApp = if (i == 6) null else if (i % 3 == 1) "" else if (i == 5) "1.0.1" else "1.0.2",
            )
        }
        reportes.clear()
        reportes += listOf(
            listOf("post", "p1", "ofensivo", "Insulta a otro club en la descripción.", "Fondo de domingo", "pendiente", "2"),
            listOf("post", "p2", "falso", "Ruta que empieza y termina en un domicilio.", "42 km en 1 hora", "en_revision", "1"),
            listOf("usuario", "u9", "suplantacion", "Usa el nombre y la foto de un atleta conocido.", "Richard Carapaz", "pendiente", "3"),
            listOf("comentario", "c4", "acoso", "Comentarios repetidos contra la misma corredora.", "Eres lentísima, deja de publicar", "pendiente", "1"),
            listOf("evento", "e3", "peligroso", "Convoca a correr de noche por la vía a Cuenca sin permisos.", "Reto nocturno vía a Cuenca", "pendiente", "2"),
            listOf("incidente", "i2", "falso", "La foto es de otra ciudad y nadie más lo confirmó.", "Robo en la Av. Universitaria: me quitaron el celular", "pendiente", "2"),
            listOf("post", "p3", "spam", "Zapatillas a mitad de precio, escribe al número.", "Oferta zapatillas", "resuelto", "4"),
            listOf("comentario", "c7", "otro", "No me gustó.", "Buen ritmo", "descartado", "1"),
        ).mapIndexed { i, f ->
            val (tipo, objetivo, motivo, detalle, resumen) = f
            val estado = f[5]
            val total = f[6]
            val prioridad = prioridadPorMotivo(motivo)
            val sla = when (prioridad.clave) { "alta" -> 4; "baja" -> 72; else -> 24 }
            ReporteAdmin(
                id = "r$i", tipo = tipo, objetivoId = objetivo, motivo = motivo, detalle = detalle,
                estado = EstadoReporte.desde(estado), creadoEn = hace((i + 1).hours),
                reportante = listOf("Andrea Montaño", "Kevin Jaramillo", "Luis Ordóñez")[i % 3],
                resumen = resumen, totalReportes = total.toLong(),
                acciones = if (estado == "pendiente") emptyList() else listOf(
                    AccionReporte(
                        if (estado == "resuelto") "ocultar_contenido" else estado,
                        if (estado == "descartado") "No incumple las normas." else "Revisando el trazado.",
                        hace((i * 30).minutes), "Daniela Cueva",
                    ),
                ),
                prioridad = prioridad, venceEn = hace((i + 1 - sla).hours),
            )
        }
        eventos.clear()
        eventos += listOf(
            EventoAdmin("e3", "Nocturna Puerta de la Ciudad", "Recorrido urbano de 5 km con luces, para todos los niveles.", dia(2, 19), "Puerta de la Ciudad", 5.0, true),
            EventoAdmin("e2", "Trail Podocarpus", "Salida grupal de montaña.", dia(6, 6, 30), "Cajanuma", 18.0, false),
            EventoAdmin("e4", "Media Maratón de Loja", "Circuito por la ciudad con hidratación cada 5 km.", dia(20, 6), "Estadio Reina del Cisne", 21.1, true, oficial = true),
            EventoAdmin("e1", "10K Ciudad de Loja", "Carrera urbana por el centro histórico.", dia(-14, 7), "Parque Central", 10.0, true),
        )
        rutas.clear()
        rutas += listOf(
            RutaAdmin("loja-jipiro", "Parque Recreacional Jipiro", 3.2, "Fácil", oficial = true),
            RutaAdmin("loja-la-tebaida", "Parque Lineal La Tebaida", 4.6, "Fácil", oficial = true),
            RutaAdmin("loja-orillas-zamora", "Orillas del Zamora", 6.1, "Moderada"),
            RutaAdmin("loja-villonaco", "Subida al Villonaco", 9.4, "Difícil"),
            RutaAdmin("loja-pucara", "Parque Pucará Podocarpus", 5.3, "Moderada"),
            RutaAdmin("r-pavas", "Mirador Las Pavas", 7.8, "Difícil"),
        )
        clubes.clear()
        clubes += listOf(
            ClubAdmin("c1", "Club Gacelas Loja", "Club principal."),
            ClubAdmin("c2", "Runners UNL", "Universitarios."),
            ClubAdmin("c3", "Trail Podocarpus", "Salidas de montaña los domingos."),
            ClubAdmin("c4", "Madrugadores Jipiro", "Rodajes suaves a las 06:00."),
        )
        escenario = escenario.copy(
            sos = listOf(
                AlertaSos("s1", "Andrea Montaño", true, hace(12.minutes), null, hace(1.minutes), PuntoGeo(-3.9931, -79.2042), 14),
                AlertaSos("s2", "Kevin Jaramillo", false, hace(5.hours + 40.minutes), hace(5.hours), hace(5.hours + 1.minutes), null, 21),
            ),
        )
        versiones.clear()
        versiones += listOf(
            VersionPublicada("1.0.2", 10002, "estable", hace(1.days), 47215360),
            VersionPublicada("1.0.1", 10001, "prerelease", hace(7.days), 39876927),
        )
        enUso.clear()
        enUso += listOf(VersionEnUso("android", "1.0.2", 10002, 4), VersionEnUso("android", "1.0.1", 10001, 1), VersionEnUso("web", "", null, 2))
        importaciones.clear()
        importaciones += listOf(1, 2).map { atras ->
            val m = mes(atras)
            val nombre = MESES[m.monthNumber - 1]
            val agregados = if (atras == 1) 843 else 816
            ImportacionEcu(
                periodo(m), "incidentes_${nombre}_${m.year}.csv", if (atras == 1) 454099 else 438512,
                if (atras == 1) 9997 else 9640, true, "Periodos: ${periodo(m)}; agregados: $agregados",
                LocalDateTime(m.plus(1, DateTimeUnit.MONTH).plus(8, DateTimeUnit.DAY), LocalTime(9, 22)).toInstant(LOJA).toString(),
            )
        }
    }

    private fun proximos() = eventos.count { e -> e.publicado && e.iniciaEn?.let { Instant.parse(it) > ahora } == true }.toLong()

    override suspend fun metricas(): MetricasAdmin =
        super.metricas().copy(eventosProximos = proximos(), clubes = clubes.size.toLong(), rutas = rutas.size.toLong())

    /** Serie diaria determinista entre [desde] y [hasta] (formato aaaa-mm-dd). */
    override suspend fun estadisticas(desde: String, hasta: String): EstadisticasAdmin {
        val base = super.estadisticas(desde, hasta)
        val inicio = runCatching { LocalDate.parse(desde) }.getOrDefault(hoy.minus(29, DateTimeUnit.DAY))
        val fin = runCatching { LocalDate.parse(hasta) }.getOrDefault(hoy)
        val serie = generateSequence(inicio) { it.plus(1, DateTimeUnit.DAY) }.takeWhile { it <= fin }.take(400).mapIndexed { i, d ->
            val ola = (i * 37 % 11).toDouble()
            DiaEstadistica(d.toString(), 2.0 + ola % 5, 30.0 + ola * 2, 28.0 + ola * 3, 160.0 + ola * 17.5)
        }.toList()
        return base.copy(serie = serie)
    }
}
