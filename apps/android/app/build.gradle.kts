import java.io.File
import java.security.KeyStore
import java.security.MessageDigest
import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.roborazzi)
}

val localProperties = Properties().apply {
    val file = rootProject.file("local.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}

fun localProp(name: String): String = localProperties.getProperty(name, "")

// Sin estas claves el APK queda sin servidor: sin Google, sin sincronizacion ni datos de la cuenta.
// Pasó en v0.6.0 (compilado sin SUPABASE_URL ni GOOGLE_WEB_CLIENT_ID). Ver docs/SUPABASE.md.
listOf("SUPABASE_URL", "SUPABASE_ANON_KEY", "GOOGLE_WEB_CLIENT_ID").filter { localProp(it).isBlank() }.takeIf { it.isNotEmpty() }?.let { faltan ->
    val msg = "local.properties no tiene ${faltan.joinToString()}: el APK no podra iniciar sesion con Google ni conectarse a Supabase."
    if (project.findProperty("gacelas.release") == "true") throw GradleException("$msg No se puede publicar asi.")
    logger.warn("ADVERTENCIA: $msg")
}

// Firma del APK: Google solo entrega el ID token si la SHA-1 del certificado esta registrada en un
// cliente OAuth Android (paquete com.gacelas) del proyecto de Google Cloud. Si no, el selector de
// cuentas se queda cargando o falla tras elegir la cuenta. Paso en v0.8.0 (firmado con F1:A2...
// cuando el cliente tenia 23:CF...). La lista vive en gradle.properties (gacelas.firmasGoogle).
// Ademas, desde v0.9.12 la actualizacion solo instala si el certificado es gacelas.firmaPublicacion.
// Ver docs/REGRESIONES.md.
fun sha1Keystore(archivo: File, alias: String, pass: String): String? = runCatching {
    // keystore.type.compat (activo por defecto) permite leer JKS y PKCS12 con el tipo por defecto.
    val ks = KeyStore.getInstance(KeyStore.getDefaultType()).apply { archivo.inputStream().use { load(it, pass.toCharArray()) } }
    MessageDigest.getInstance("SHA-1").digest(ks.getCertificate(alias).encoded).joinToString(":") { "%02X".format(it) }
}.getOrNull()

// El keystore de publicacion no esta en el repo. Ruta, alias y contrasenas salen de
// local.properties o de -P. Los valores por defecto son los del keystore documentado
// en docs/SUPABASE.md (alias y contrasena de un debug keystore). No se copia encima
// de ~/.android/debug.keystore.
fun propFirma(local: String, gradle: String, defecto: String): String {
    val deLocal = localProp(local)
    if (deLocal.isNotBlank()) return deLocal
    val deGradle = project.findProperty(gradle) as String?
    if (!deGradle.isNullOrBlank()) return deGradle
    return defecto
}

val keystorePublicacion = File(propFirma(
    "GACELAS_KEYSTORE",
    "gacelas.keystore",
    "C:/Users/ASUS/Documents/Gacelas-firma-android/runcity-publicacion.keystore",
))
val aliasPublicacion = propFirma("GACELAS_KEY_ALIAS", "gacelas.keyAlias", "androiddebugkey")
val passAlmacen = propFirma("GACELAS_STORE_PASSWORD", "gacelas.storePassword", "android")
val passClave = propFirma("GACELAS_KEY_PASSWORD", "gacelas.keyPassword", "android")

if (project.findProperty("gacelas.release") == "true") {
    val registradas = (project.findProperty("gacelas.firmasGoogle") as String?).orEmpty().split(',').map { it.trim().uppercase() }.filter { it.isNotEmpty() }
    val publicacion = (project.findProperty("gacelas.firmaPublicacion") as String?).orEmpty().trim().uppercase()
    if (!keystorePublicacion.isFile) throw GradleException(
        "No esta el keystore de publicacion en ${keystorePublicacion.path}. La ruta esta en docs/SUPABASE.md."
    )
    val sha1 = sha1Keystore(keystorePublicacion, aliasPublicacion, passAlmacen)
    if (sha1 == null || sha1 !in registradas) throw GradleException(
        "La firma del APK (SHA-1 ${sha1 ?: "desconocida"}) no esta en gacelas.firmasGoogle. Registrala en Google Cloud " +
            "(cliente OAuth Android com.gacelas) y agregala a gradle.properties, o Google se quedara cargando al iniciar sesion."
    )
    if (publicacion.isEmpty() || sha1 != publicacion) throw GradleException(
        "La firma del APK (SHA-1 $sha1) no es gacelas.firmaPublicacion ($publicacion). " +
            "Android no instala esa actualizacion encima de las publicadas desde v0.9.18. " +
            "Usa el keystore documentado en docs/SUPABASE.md."
    )
}

android {
    namespace = "com.gacelas"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.gacelas"
        minSdk = 24
        targetSdk = 35
        versionName = "1.1.0"
        // versionCode sale de versionName (0.6.4 -> 604): siempre sube con cada version y el aviso
        // de actualizacion lo compara con latest.json. Hasta 0.6.1 fue siempre 1.
        versionCode = versionName!!.split('.', '-').take(3).map { it.toIntOrNull() ?: 0 }.plus(listOf(0, 0, 0)).let { it[0] * 10000 + it[1] * 100 + it[2] }

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables { useSupportLibrary = true }

        buildConfigField("String", "SUPABASE_URL", "\"${localProp("SUPABASE_URL")}\"")
        buildConfigField("String", "SUPABASE_ANON_KEY", "\"${localProp("SUPABASE_ANON_KEY")}\"")
        buildConfigField("String", "GOOGLE_WEB_CLIENT_ID", "\"${localProp("GOOGLE_WEB_CLIENT_ID")}\"")
        // Instagram exige un Facebook App ID en las historias compartidas (vacio = se usa el paquete).
        buildConfigField("String", "FACEBOOK_APP_ID", "\"${localProp("FACEBOOK_APP_ID")}\"")
    }

    // APK mas liviano para un solo tipo de CPU: ./gradlew assembleDebug -Pgacelas.abi=arm64-v8a
    (project.findProperty("gacelas.abi") as String?)?.let { abi ->
        defaultConfig { ndk { abiFilters += abi.split(",") } }
    }

    signingConfigs {
        create("release") {
            storeFile = keystorePublicacion
            storePassword = passAlmacen
            keyAlias = aliasPublicacion
            keyPassword = passClave
        }
    }

    buildTypes {
        // Con -Pgacelas.minify=true el debug tambien pasa por R8 (quita iconos y clases sin uso).
        debug {
            if (project.findProperty("gacelas.minify") == "true") {
                isMinifyEnabled = true
                isShrinkResources = true
                proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            }
        }
        release {
            signingConfig = signingConfigs.getByName("release")
            // APK publicado: solo se quitan los iconos sin uso. Sin esto no cabe en el bucket
            // app-releases (limite de 50 MiB).
            isMinifyEnabled = true
            proguardFiles("proguard-iconos.pro")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    // Los modelos GLB no se deben comprimir para que Filament los lea directo desde assets.
    androidResources { noCompress += "glb" }

    packaging {
        resources { excludes += "/META-INF/{AL2.0,LGPL2.1}" }
    }

    testOptions {
        unitTests {
            isIncludeAndroidResources = true
            all {
                it.maxHeapSize = "2g"
                (project.findProperty("gacelas.shots") as String?)?.let { dir -> it.systemProperty("gacelas.shots", dir) }
                (project.findProperty("gacelas.frames") as String?)?.let { dir -> it.systemProperty("gacelas.frames", dir) }
            }
        }
    }

    lint {
        abortOnError = true
        warningsAsErrors = false
        checkDependencies = false
        disable += setOf("GradleDependency", "NewerVersionAvailable", "AndroidGradlePluginVersion", "OldTargetApi")
    }
}

dependencies {
    implementation(project(":shared"))
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.core.splashscreen)
    // Instala baseline-prof.txt en el dispositivo: arranque y primer cuadro de la intro precompilados.
    implementation(libs.androidx.profileinstaller)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)

    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.extended)
    implementation(libs.androidx.navigation.compose)
    debugImplementation(libs.androidx.compose.ui.tooling)
    debugImplementation(libs.androidx.compose.ui.test.manifest)

    implementation(libs.sceneview)
    implementation(libs.play.services.location)
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.androidx.work.runtime)
    implementation(libs.kotlinx.serialization.json)

    implementation(platform(libs.supabase.bom))
    implementation(libs.supabase.auth)
    implementation(libs.supabase.postgrest)
    implementation(libs.supabase.storage)
    implementation(libs.ktor.client.okhttp)
    implementation(libs.coil.compose)
    implementation(libs.zxing.core)
    implementation(libs.play.services.code.scanner)
    implementation(libs.coil.network.ktor3)
    implementation(libs.androidx.credentials)
    implementation(libs.androidx.credentials.play)
    implementation(libs.googleid)
    implementation(libs.maplibre.android)

    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.androidx.test.core)
    testImplementation(platform(libs.androidx.compose.bom))
    testImplementation(libs.androidx.compose.ui.test.junit4)
    testImplementation(libs.androidx.work.testing)
    testImplementation(libs.roborazzi)
    testImplementation(libs.roborazzi.compose)
    testImplementation(libs.roborazzi.junit.rule)
}

kotlin {
    compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) }
}
