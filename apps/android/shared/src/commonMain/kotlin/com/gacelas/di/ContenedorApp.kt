package com.gacelas.di

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import com.gacelas.actividad.infrastructure.LocalCarrerasRepository
import com.gacelas.actividad.infrastructure.SupabaseCarrerasRepository
import com.gacelas.actividad.domain.SesionCarrera
import com.gacelas.actividad.domain.repositorio.CarrerasRepository
import com.gacelas.actividad.presentation.CarreraEnCursoViewModel
import com.gacelas.actividad.presentation.DetalleCarreraViewModel
import com.gacelas.actividad.presentation.HistorialCarrerasViewModel
import com.gacelas.comunidad.domain.repositorio.ClubesRepository
import com.gacelas.comunidad.domain.repositorio.EnVivoRepository
import com.gacelas.comunidad.domain.repositorio.NotificacionesRepository
import com.gacelas.comunidad.infrastructure.SupabaseEventosRepository
import com.gacelas.comunidad.domain.modelo.Notificacion
import com.gacelas.comunidad.domain.repositorio.EventosRepository
import com.gacelas.comunidad.presentation.ClubesViewModel
import com.gacelas.comunidad.presentation.EventosViewModel
import com.gacelas.comunidad.presentation.NotificacionesViewModel
import com.gacelas.identidad.infrastructure.LocalAjustesRepository
import com.gacelas.identidad.infrastructure.LocalAuthRepository
import com.gacelas.identidad.infrastructure.SupabaseAjustesRepository
import com.gacelas.identidad.infrastructure.SupabaseAuthRepository
import com.gacelas.identidad.domain.repositorio.AjustesRepository
import com.gacelas.identidad.domain.repositorio.AuthRepository
import com.gacelas.identidad.presentation.AccesoSocialViewModel
import com.gacelas.identidad.presentation.AjustesViewModel
import com.gacelas.identidad.presentation.LoginViewModel
import com.gacelas.identidad.presentation.RecuperarViewModel
import com.gacelas.identidad.presentation.RegistroViewModel
import com.gacelas.data.actualizacion.ActualizacionRepository
import com.gacelas.data.remoto.Backend
import com.gacelas.data.sync.MarcaSync
import com.gacelas.data.sync.MarcasSync
import com.gacelas.data.sync.ModoDescarga
import com.gacelas.data.sync.leerBorrados
import com.gacelas.data.sync.leerReloj
import com.gacelas.data.sync.marcaSiguiente
import com.gacelas.data.sync.modoDescarga
import com.gacelas.rutas.domain.repositorio.ExplorarRepository
import com.gacelas.rutas.infrastructure.LocalRutasRepository
import com.gacelas.rutas.infrastructure.RutasOffline
import com.gacelas.rutas.infrastructure.SupabaseRutasRepository
import com.gacelas.rutas.domain.modelo.Ruta
import com.gacelas.rutas.domain.repositorio.RutasRepository
import com.gacelas.rutas.presentation.DetalleRutaViewModel
import com.gacelas.rutas.presentation.ListaRutasViewModel

/**
 * Contenedor manual de dependencias compartido (Android e iOS), sin librerias de DI.
 *
 * Con [backend] usa los repositorios de Supabase (con DataStore como cache); sin el, todo queda
 * en el dispositivo. Las piezas de plataforma llegan por parametro: el [store] (DataStore),
 * el [backend] ya configurado, el aviso de [actualizacion] y [programarSincronizacion]
 * (WorkManager en Android). Tambien crea los ViewModels (fabricas `*ViewModel()`), asi las
 * pantallas no construyen dependencias por su cuenta.
 *
 * @param descargarAlEntrar si es true, al iniciar sesion en Supabase se descargan carreras,
 * rutas, ajustes y eventos. La primera vez es completa; los arranques siguientes solo piden
 * lo que cambio desde la ultima sync. iOS todavia no lo hace al arrancar.
 */
class ContenedorApp(
    val store: DataStore<Preferences>,
    private val backend: Backend? = null,
    val actualizacion: ActualizacionRepository? = null,
    descargarAlEntrar: Boolean = true,
    /** Ultima ubicacion conocida si ya hay permiso (Android); null usa Loja (iOS por ahora). */
    ubicacionAproximada: suspend () -> com.gacelas.clima.domain.Coordenadas? = { null },
    /** Geocodificacion inversa de la plataforma; null muestra "Tu zona" fuera de Loja. */
    nombreLugar: suspend (com.gacelas.clima.domain.Coordenadas) -> String? = { null },
    programarSincronizacion: () -> Unit = {},
) {
    val auth: AuthRepository
    val carreras: CarrerasRepository
    val rutas: RutasRepository
    val ajustes: AjustesRepository
    val eventos: EventosRepository

    /** Ajustes solo en el dispositivo (iOS los guarda asi por ahora). */
    val ajustesLocales: AjustesRepository by lazy { LocalAjustesRepository(store) }

    /** Carrera en curso (una por app). */
    val tracker = SesionCarrera()

    /** Mapa en vivo de corredores; null sin servidor. */
    val mapaVivo: com.gacelas.vivo.MapaVivoRepositorio?
    /** Incidentes (ECU 911 + reportes de corredores); null sin backend: la UI muestra el ejemplo. */
    val incidentes: com.gacelas.seguridad.domain.IncidentesRepositorio?

    /** Alertas SOS (039_sos.sql); null sin servidor: la hoja ofrece igual llamar al 911. */
    val sos: com.gacelas.seguridad.infrastructure.SosRepositorio?

    /** Consentimientos legales (terminos, privacidad, ubicacion). */
    val consentimientos: com.gacelas.legal.ConsentimientosRepository

    /** Logros y reportes de publicaciones. */
    val social: com.gacelas.social.SocialRepository

    /** Seguimiento en vivo; null sin servidor. */
    val enVivo: EnVivoRepository?

    /** Notificaciones reales; null sin servidor (se muestran las de ejemplo). */
    val notificaciones: NotificacionesRepository?

    /** Rutas de la comunidad (Fase 4); null sin servidor. */
    val explorar: ExplorarRepository?

    /** Clubes y eventos de Fase 5; null sin servidor. */
    val clubes: ClubesRepository?
    /** Id del usuario con sesion (para su QR); null sin sesion o sin backend. */
    suspend fun miId(): String? = backend?.usuarioActual()?.id

    /** Frase y codigo QR del usuario (profiles.frase, profiles.qr_code; migracion 058). */
    suspend fun miTarjeta(): Pair<String, String?> {
        val b = backend ?: return "" to null
        val id = b.usuarioActual()?.id ?: return "" to null
        val f = runCatching { b.select("profiles", mapOf("id" to id)).firstOrNull() }.getOrNull() ?: return "" to null
        fun t(k: String) = (f[k] as? kotlinx.serialization.json.JsonPrimitive)?.takeUnless { it is kotlinx.serialization.json.JsonNull }?.content
        return t("frase").orEmpty() to t("qr_code")
    }

    suspend fun guardarFrase(frase: String) {
        val b = backend ?: error("Necesitas conexión")
        val id = b.usuarioActual()?.id ?: error("La sesión expiró")
        val valor = frase.trim().take(120)
        b.update("profiles", kotlinx.serialization.json.JsonObject(mapOf("frase" to if (valor.isEmpty()) kotlinx.serialization.json.JsonNull else kotlinx.serialization.json.JsonPrimitive(valor))), mapOf("id" to id))
    }

    /** Vista previa del corredor de un QR: username, full_name y frase (RPC perfil_por_qr). */
    suspend fun perfilPorQr(codigo: String): Map<String, String>? {
        val b = backend ?: return null
        val r = runCatching { b.rpc("perfil_por_qr", kotlinx.serialization.json.JsonObject(mapOf("p_codigo" to kotlinx.serialization.json.JsonPrimitive(codigo)))) }.getOrNull()
        val f = ((r as? kotlinx.serialization.json.JsonArray)?.firstOrNull() ?: r) as? kotlinx.serialization.json.JsonObject ?: return null
        return f.mapNotNull { (k, v) -> (v as? kotlinx.serialization.json.JsonPrimitive)?.takeUnless { it is kotlinx.serialization.json.JsonNull }?.let { k to it.content } }.toMap()
    }

    /** Sigue al dueno del codigo (RPC seguir_por_qr, idempotente) y devuelve su id. */
    suspend fun seguirPorQr(codigo: String): String {
        val b = backend ?: error("Necesitas conexión para seguir")
        val r = b.rpc("seguir_por_qr", kotlinx.serialization.json.JsonObject(mapOf("p_codigo" to kotlinx.serialization.json.JsonPrimitive(codigo))))
        return (r as? kotlinx.serialization.json.JsonPrimitive)?.content.orEmpty()
    }

    /** Cambia el codigo QR del usuario e invalida el anterior (RPC regenerar_qr). */
    suspend fun regenerarQr(): String? {
        val b = backend ?: return null
        return (b.rpc("regenerar_qr", kotlinx.serialization.json.JsonObject(emptyMap())) as? kotlinx.serialization.json.JsonPrimitive)?.content
    }
    val feed: com.gacelas.comunidad.domain.repositorio.FeedRepository?

    /** Panel de administracion (mismas RPC que la web); null sin servidor. El servidor valida el rol. */
    val admin: com.gacelas.administracion.domain.AdminRepositorio?

    /** Confirma la sesion y baja lo que cambio desde la ultima sync. No hace nada sin servidor. */
    val sincronizar: suspend () -> Unit

    /** Igual que el arranque, sin volver a preguntar la sesion. Lo usa la pantalla de eventos. */
    val sincronizarDatos: suspend () -> Boolean

    /**
     * Vuelve a bajar todo el historial. Es la recuperacion manual: tambien corre la primera
     * vez y despues de cerrar sesion, porque ahi no hay marca.
     */
    val recuperarDatos: suspend () -> Boolean

    /** Ruta sugerida para hoy (migracion 035); sin servidor solo usa la cache local. */
    val rutaSugerida = com.gacelas.rutas.infrastructure.RutaSugeridaRepository(backend, store)

    /** Clima del chip de Inicio (Open-Meteo con cache local); ver docs/ARQUITECTURA.md. */
    val clima: com.gacelas.clima.domain.ClimaRepositorio = com.gacelas.clima.infrastructure.ClimaRepositorioOpenMeteo(
        com.gacelas.clima.infrastructure.OpenMeteoFuenteClima(),
        com.gacelas.clima.infrastructure.CacheClimaDataStore(store),
        ubicacionAproximada,
        nombreLugar,
    )

    /** Rutas guardadas en el celular y cambios pendientes. */
    val rutasOffline = RutasOffline(store)

    /** Sube carreras y rutas pendientes; devuelve cuantas operaciones quedan (lo usa SincronizacionWorker). */
    val subirPendientes: suspend () -> Int

    /** Ids de carreras grabadas que aun no se subieron a Supabase (aviso en Inicio y Perfil). */
    val carrerasPendientes: kotlinx.coroutines.flow.Flow<Set<String>>

    init {
        if (backend == null) {
            auth = LocalAuthRepository(store)
            carreras = LocalCarrerasRepository(store)
            rutas = LocalRutasRepository(store)
            ajustes = LocalAjustesRepository(store)
            eventos = ModuloComunidad.eventosLocal(store)
            sincronizar = {}
            sincronizarDatos = { false }
            recuperarDatos = { false }
            subirPendientes = { 0 }
            carrerasPendientes = kotlinx.coroutines.flow.flowOf(emptySet())
            enVivo = null
            mapaVivo = null
            incidentes = null
            sos = null
            consentimientos = com.gacelas.legal.ConsentimientosRepository(store)
            social = com.gacelas.social.SocialRepository(store)
            notificaciones = null
            explorar = null
            clubes = null
            feed = null
            admin = null
        } else {
            lateinit var remotoAuth: SupabaseAuthRepository
            val uid: suspend () -> String? = { remotoAuth.userId() }
            val c = SupabaseCarrerasRepository(backend, store, uid, programarSincronizacion)
            val r = SupabaseRutasRepository(backend, store, uid, rutasOffline, programarSincronizacion)
            val a = SupabaseAjustesRepository(backend, store, uid)
            val e = ModuloComunidad.eventosRemoto(backend, store, uid)
            val cons = com.gacelas.legal.ConsentimientosRepository(store, backend, uid)
            val marcas = MarcasSync(store)
            val descargarTodo: suspend (Boolean) -> Boolean = descargarTodo@{ forzar ->
                val id = remotoAuth.userId() ?: return@descargarTodo false
                val previa = marcas.leer()
                val completa = modoDescarga(previa, id, forzar) == ModoDescarga.COMPLETA
                val desde = if (completa) null else previa?.marca
                val borrados = if (desde == null) emptyList() else leerBorrados(backend, id, desde) ?: return@descargarTodo false
                val ok = c.descargar(desde, borrados) && r.descargar(desde, borrados) && a.descargar(desde, borrados) &&
                    e.descargar(desde, borrados) && cons.sincronizar(desde)
                if (!ok) return@descargarTodo false
                val marca = marcaSiguiente(leerReloj(backend))
                if (marca != null) marcas.guardar(MarcaSync(id, marca))
                true
            }
            remotoAuth = if (descargarAlEntrar) {
                SupabaseAuthRepository(backend, store, alEntrar = { descargarTodo(false) }, alSalir = { marcas.borrar() })
            } else {
                SupabaseAuthRepository(backend, store, alSalir = { marcas.borrar() })
            }
            auth = remotoAuth
            carreras = c
            rutas = r
            ajustes = a
            eventos = e
            sincronizar = { remotoAuth.restaurar() }
            sincronizarDatos = { descargarTodo(false) }
            recuperarDatos = { marcas.borrar(); descargarTodo(true) }
            enVivo = ModuloComunidad.enVivo(backend, uid)
            mapaVivo = com.gacelas.vivo.MapaVivoRepository(backend, uid)
            incidentes = com.gacelas.seguridad.infrastructure.SupabaseIncidentesRepositorio(backend)
            sos = com.gacelas.seguridad.infrastructure.SosRepositorio(backend)
            consentimientos = cons
            social = com.gacelas.social.SocialRepository(store, backend, uid)
            notificaciones = ModuloComunidad.notificaciones(backend, uid)
            val ex = ModuloRutas.explorar(backend, rutasOffline, programarSincronizacion, uid)
            explorar = ex
            subirPendientes = { c.sincronizar() + ex.subirPendientes() }
            carrerasPendientes = c.pendientesDeSubir
            clubes = ModuloComunidad.clubes(backend, uid)
            feed = com.gacelas.comunidad.infrastructure.SupabaseFeedRepository(backend, uid)
            admin = com.gacelas.administracion.infrastructure.SupabaseAdminRepositorio(backend)
        }
    }

    // Fabricas de ViewModels (presentation). Se usan dentro de viewModel { ... } de lifecycle.

    fun loginViewModel(a: AuthRepository = auth) = LoginViewModel(a)
    fun registroViewModel(a: AuthRepository = auth) = RegistroViewModel(a)
    fun recuperarViewModel(enviadoInicial: Boolean = false, a: AuthRepository = auth) = RecuperarViewModel(a, enviadoInicial)
    fun accesoSocialViewModel(a: AuthRepository = auth) = AccesoSocialViewModel(a)
    fun ajustesViewModel(repo: AjustesRepository = ajustes) = AjustesViewModel(repo)
    fun historialCarrerasViewModel() = HistorialCarrerasViewModel(carreras)
    fun reportesPersonalesViewModel(inicios: () -> List<com.gacelas.analitica.domain.InicioRuta>, ahora: () -> Long) =
        com.gacelas.analitica.presentation.ReportesPersonalesViewModel(
            com.gacelas.analitica.application.VerResumenPersonal(com.gacelas.analitica.infrastructure.ConsultaAnaliticaCarreras(carreras, inicios)),
            ahora,
        )
    fun detalleCarreraViewModel(id: String) = DetalleCarreraViewModel(id, carreras)
    fun carreraEnCursoViewModel(sesion: SesionCarrera = tracker) = CarreraEnCursoViewModel(sesion)
    fun listaRutasViewModel(idUsuario: String, ejemplo: List<Ruta>) = ListaRutasViewModel(explorar, rutas, idUsuario, ejemplo)
    fun dibujarRutaViewModel() = com.gacelas.rutas.presentation.DibujarRutaViewModel(
        explorar, { com.gacelas.rutas.infrastructure.Elevacion.perfil(it) }, { com.gacelas.rutas.infrastructure.Elevacion.desnivelPositivo(it) },
    )
    fun detalleRutaViewModel(id: String) = DetalleRutaViewModel(id, explorar)
    fun climaInicioViewModel(ahora: () -> Long) = com.gacelas.inicio.ClimaInicioViewModel(clima, ahora)
    fun eventosViewModel() = EventosViewModel(eventos)
    fun clubesViewModel() = ClubesViewModel(clubes)
    fun feedViewModel(ajustesRepo: AjustesRepository = ajustes) = com.gacelas.comunidad.presentation.FeedViewModel(carreras, auth, ajustesRepo, feed = feed)
    fun detalleEventoViewModel(id: String) = com.gacelas.comunidad.presentation.DetalleEventoViewModel(id, eventos, clubes)
    fun detalleClubViewModel(id: String) = com.gacelas.comunidad.presentation.DetalleClubViewModel(id, clubes)
    fun eventoEnVivoViewModel(id: String) = com.gacelas.comunidad.presentation.EventoEnVivoViewModel(id, clubes, enVivo)
    fun corredoresViewModel(consulta: String = "") = com.gacelas.comunidad.presentation.CorredoresViewModel(feed, consulta)
    fun listaEnVivoViewModel() = com.gacelas.comunidad.presentation.ListaEnVivoViewModel(enVivo)
    fun detalleEnVivoViewModel(id: String) = com.gacelas.comunidad.presentation.DetalleEnVivoViewModel(id, enVivo)
    fun notificacionesViewModel(ejemplo: List<Notificacion>, ajustesRepo: AjustesRepository = ajustes) = NotificacionesViewModel(notificaciones, ajustesRepo, ejemplo)

    /**
     * Registra en el servidor la plataforma y la version con la que se abre la app (migracion 050,
     * registrar_uso_app). Alimenta "ultimo acceso" y "versiones en uso" del panel. Sin sesion o sin
     * red no hace nada: es un dato de operacion, nunca bloquea ni muestra errores.
     */
    suspend fun registrarUsoApp(plataforma: String, versionName: String, versionCode: Int?) {
        val b = backend ?: return
        try {
            if (b.usuarioActual() == null) return
            b.rpc(
                "registrar_uso_app",
                kotlinx.serialization.json.buildJsonObject {
                    put("p_plataforma", kotlinx.serialization.json.JsonPrimitive(plataforma))
                    put("p_version_name", kotlinx.serialization.json.JsonPrimitive(versionName))
                    put("p_version_code", versionCode?.let { kotlinx.serialization.json.JsonPrimitive(it) } ?: kotlinx.serialization.json.JsonNull)
                },
            )
        } catch (e: kotlinx.coroutines.CancellationException) {
            throw e
        } catch (_: Exception) {
        }
    }
}
