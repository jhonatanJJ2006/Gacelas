package com.gacelas.administracion.domain

import kotlinx.serialization.json.JsonElement

/**
 * Puerto del panel de administracion. La implementacion usa las mismas funciones y tablas que la
 * web (apps/web/src/contexts/admin/infrastructure/fuentes.ts); el servidor vuelve a comprobar el rol.
 */
interface AdminRepositorio {
    /** Rol de la sesion actual, preguntado al servidor cada vez (sin cache). */
    suspend fun rolActual(): RolAdmin?
    /** Nombre de quien entra al panel, para el saludo del Inicio; null si no se sabe. */
    suspend fun nombreActual(): String? = null
    suspend fun metricas(): MetricasAdmin
    suspend fun usuarios(): List<UsuarioAdmin>
    suspend fun suspender(id: String, suspender: Boolean)
    suspend fun cambiarRol(id: String, rol: RolAdmin?)
    suspend fun reportes(estado: EstadoReporte?, tipo: String?): List<ReporteAdmin>
    suspend fun moderar(reporteId: String, accion: AccionModeracion, nota: String)
    suspend fun estadisticas(desde: String, hasta: String): EstadisticasAdmin
    suspend fun eventos(): List<EventoAdmin>
    suspend fun guardarEvento(e: EventoAdmin)
    suspend fun rutas(): List<RutaAdmin>
    suspend fun borrarRuta(id: String)
    suspend fun clubes(): List<ClubAdmin>
    suspend fun borrarClub(id: String)
    /** Crea (id vacio) o actualiza una ruta. */
    suspend fun guardarRuta(r: RutaAdmin)
    /** Archivar oculta la ruta en la app (is_public = false) sin borrarla. */
    suspend fun archivarRuta(id: String, archivar: Boolean)
    /** Crea (id vacio) o actualiza un club. */
    suspend fun guardarClub(c: ClubAdmin)
    suspend fun archivarClub(id: String, archivar: Boolean)
    suspend fun perfilEditable(id: String): PerfilEditable
    /** RPC admin_editar_perfil (migracion 057). */
    suspend fun editarPerfil(id: String, p: PerfilEditable)
    suspend fun ajustes(): List<AjusteApp>
    suspend fun guardarAjuste(clave: String, valor: JsonElement)

    // Migracion 050 (docs/ADMIN.md, "Partes que faltaban").
    suspend fun cambiarPrioridad(reporteId: String, prioridad: Prioridad)
    suspend fun respuestasRapidas(): List<RespuestaRapida>
    suspend fun guardarRespuestaRapida(r: RespuestaRapida)
    suspend fun borrarRespuestaRapida(id: String)

    /** Corredores visibles, incidentes sin verificar y alertas SOS de las ultimas 24 h. */
    suspend fun escenarioVivo(): EscenarioVivo
    suspend fun versionesPublicadas(): List<VersionPublicada>
    suspend fun versionesEnUso(): List<VersionEnUso>
    suspend fun importacionesEcu(): List<ImportacionEcu>

    // Migracion 058: comprobantes de pago de eventos.
    /** admin_comprobantes(p_estado); estado null trae todos. */
    suspend fun comprobantes(estado: String?): List<ComprobanteAdmin> = emptyList()
    /** admin_revisar_comprobante: devuelve going, waitlist o rechazado. */
    suspend fun revisarComprobante(id: String, aprobar: Boolean, motivo: String?): String = ""
    /** URL firmada del archivo del comprobante (bucket privado comprobantes-pago). */
    suspend fun urlComprobante(path: String): String? = null

    // Pestanas Publicaciones y Rachas de Usuarios (igual que la web).
    /** Ultimas publicaciones de la comunidad (feed_comunidad). */
    suspend fun feed(): List<PublicacionAdmin> = emptyList()
    /** admin_rachas: vigentes y en riesgo. */
    suspend fun rachas(): RachasAdmin = RachasAdmin(emptyList(), emptyList())
    suspend fun borrarPublicacion(id: String) {}
}
