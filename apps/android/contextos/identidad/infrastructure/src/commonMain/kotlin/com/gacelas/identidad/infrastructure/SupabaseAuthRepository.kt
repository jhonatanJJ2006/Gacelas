package com.gacelas.identidad.infrastructure

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import com.gacelas.identidad.domain.modelo.Perfil
import com.gacelas.identidad.domain.modelo.ResultadoAuth
import com.gacelas.identidad.domain.reglas.ValidacionAuth
import com.gacelas.identidad.domain.repositorio.AuthRepository
import com.gacelas.data.ValorJson
import com.gacelas.data.remoto.Backend
import com.gacelas.data.remoto.ErrorRemoto
import com.gacelas.data.remoto.UsuarioRemoto
import com.gacelas.data.remoto.texto
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.nullable
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

fun perfilDesdeFila(fila: JsonObject?, u: UsuarioRemoto): Perfil {
    val nombre = fila?.texto("full_name") ?: u.meta.texto("full_name") ?: u.meta.texto("name") ?: u.email.substringBefore('@')
    return Perfil(
        email = u.email,
        nombre = nombre,
        username = fila?.texto("username") ?: ValidacionAuth.usernameDesde(nombre, u.email),
        bio = fila?.texto("bio").orEmpty(),
        ubicacion = fila?.texto("location") ?: "Loja, Ecuador",
        edad = fila?.texto("age").orEmpty(),
        genero = fila?.texto("gender") ?: "Prefiero no decir",
        fotoPath = fila?.texto("avatar_url") ?: u.meta.texto("avatar_url"),
    )
}

private const val ENLACE_VENCIDO = "Este enlace ya no sirve. Pide uno nuevo desde Recuperar contraseña."

/** Sesion actual: id de usuario remoto y perfil en cache. */
@Serializable
data class SesionRemota(val userId: String, val perfil: Perfil)

class SupabaseAuthRepository(
    private val backend: Backend,
    store: DataStore<Preferences>,
    private val alEntrar: suspend (String) -> Unit = {},
    /** Cierre real de sesion (el servidor dijo que no hay sesion, o la persona salio). */
    private val alSalir: suspend () -> Unit = {},
) : AuthRepository {
    private val valor = ValorJson(store, "sesion_remota", SesionRemota.serializer().nullable, null)
    override val sesion: Flow<Perfil?> = kotlinx.coroutines.flow.flow { valor.flujo.collect { emit(it?.perfil) } }

    suspend fun userId(): String? = valor.flujo.first()?.userId

    private suspend fun abrir(u: UsuarioRemoto): ResultadoAuth.Ok {
        val fila = runCatching { backend.select("profiles", mapOf("id" to u.id)).firstOrNull() }.getOrNull()
        val perfil = perfilDesdeFila(fila, u)
        valor.actualizar { SesionRemota(u.id, perfil) }
        runCatching { alEntrar(u.id) }
        return ResultadoAuth.Ok(perfil)
    }

    /** Al abrir la app: confirma la sesion guardada por supabase-kt y refresca el perfil. */
    suspend fun restaurar() {
        val u = runCatching { backend.usuarioActual() }.getOrNull()
        if (u == null) {
            // Sin red se mantiene la sesion en cache; si el servidor dice que no hay sesion, se cierra.
            if (runCatching { backend.usuarioActual() }.isSuccess) {
                valor.actualizar { null }
                alSalir()
            }
        } else abrir(u)
    }

    override suspend fun iniciarSesion(email: String, password: String): ResultadoAuth {
        ValidacionAuth.email(email)?.let { return ResultadoAuth.Error(it) }
        if (password.isEmpty()) return ResultadoAuth.Error("Ingresa tu contraseña")
        return try {
            abrir(backend.entrarConEmail(email.trim().lowercase(), password))
        } catch (e: ErrorRemoto) {
            ResultadoAuth.Error(e.message.orEmpty())
        }
    }

    override suspend fun registrar(nombre: String, email: String, password: String): ResultadoAuth {
        (ValidacionAuth.nombre(nombre) ?: ValidacionAuth.email(email) ?: ValidacionAuth.password(password))?.let { return ResultadoAuth.Error(it) }
        val clave = email.trim().lowercase()
        return try {
            val u = backend.registrar(clave, password, buildJsonObject {
                put("full_name", nombre.trim())
                put("username", ValidacionAuth.usernameDesde(nombre, clave))
            }) ?: return ResultadoAuth.Error("Te enviamos un correo para confirmar tu cuenta. Ábrelo y luego inicia sesión.")
            abrir(u)
        } catch (e: ErrorRemoto) {
            ResultadoAuth.Error(e.message.orEmpty())
        }
    }

    override suspend fun recuperarContrasena(email: String): ResultadoAuth {
        ValidacionAuth.email(email)?.let { return ResultadoAuth.Error(it) }
        val clave = email.trim().lowercase()
        return try {
            backend.recuperarContrasena(clave)
            ResultadoAuth.Ok(Perfil(clave, "", ""))
        } catch (e: ErrorRemoto) {
            // No se revela si el correo existe; solo se avisa del limite de envios.
            if (e.message.orEmpty().startsWith("Demasiados")) ResultadoAuth.Error(e.message.orEmpty()) else ResultadoAuth.Ok(Perfil(clave, "", ""))
        }
    }

    override suspend fun abrirEnlaceRecuperacion(enlace: String): ResultadoAuth = try {
        backend.abrirEnlaceRecuperacion(enlace)?.let { abrir(it) } ?: ResultadoAuth.Error(ENLACE_VENCIDO)
    } catch (e: ErrorRemoto) {
        ResultadoAuth.Error(ENLACE_VENCIDO)
    }

    override suspend fun cambiarContrasena(password: String): ResultadoAuth {
        ValidacionAuth.password(password)?.let { return ResultadoAuth.Error(it) }
        return try {
            backend.cambiarContrasena(password)
            valor.flujo.first()?.perfil?.let { ResultadoAuth.Ok(it) } ?: ResultadoAuth.Error(ENLACE_VENCIDO)
        } catch (e: ErrorRemoto) {
            ResultadoAuth.Error(e.message.orEmpty())
        }
    }

    override val googleDisponible: Boolean get() = true

    override suspend fun entrarConGoogle(idToken: String, nonce: String?): ResultadoAuth = try {
        abrir(backend.entrarConIdTokenGoogle(idToken, nonce))
    } catch (e: ErrorRemoto) {
        ResultadoAuth.Error(e.message.orEmpty())
    }

    override suspend fun entrarConApple(idToken: String, nonce: String?): ResultadoAuth = try {
        abrir(backend.entrarConIdTokenApple(idToken, nonce))
    } catch (e: ErrorRemoto) {
        ResultadoAuth.Error(e.message.orEmpty())
    }

    override suspend fun actualizarPerfil(perfil: Perfil) {
        val id = userId() ?: return
        valor.actualizar { it?.copy(perfil = perfil) }
        runCatching {
            backend.update("profiles", buildJsonObject {
                put("full_name", perfil.nombre)
                put("username", perfil.username)
                put("bio", perfil.bio)
                put("location", perfil.ubicacion)
                put("age", perfil.edad)
                put("gender", perfil.genero)
            }, mapOf("id" to id))
        }
    }

    override suspend fun cerrarSesion() {
        runCatching { backend.salir() }
        valor.actualizar { null }
        alSalir()
    }
}
