import React from 'react'
import ReactDOM from 'react-dom/client'
import '../index.css'
import './pulso.css'
import { cerrarTecladoAlTocarFuera } from '../shared/lib/teclado'
import { esperarFinIntro } from '../shared/lib/intro'
import App from './App.tsx'
import { activarVistaPreviaSiCorresponde } from './modoVistaPrevia'

activarVistaPreviaSiCorresponde()

// La app se monta enseguida, debajo de la intro (igual que en Android, docs/MARCA.md): el video se
// decodifica por hardware y asi la pantalla ya esta pintada cuando la intro termina. Antes se
// esperaba al fin de la intro y Lighthouse no veia ningun contenido (sin LCP): la nota de
// rendimiento salia en error.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

cerrarTecladoAlTocarFuera()

// Los archivos de esta primera carga llegaron antes de que el service worker controlara la pagina:
// se guardan aqui en la misma cache para que la siguiente apertura funcione sin red.
async function guardarRecursosCargados() {
  await document.fonts.ready
  const cache = await caches.open('runcity-v1')
  const urls = performance
    .getEntriesByType('resource')
    .map((e) => new URL(e.name))
    .filter(
      (u) =>
        (u.origin === location.origin && /^\/(assets|models|marca|images)\//.test(u.pathname)) ||
        // Se excluye la raiz del origen: el preconnect aparece como recurso y pedirla con CORS falla.
        ((u.origin === 'https://fonts.googleapis.com' ||
          u.origin === 'https://fonts.gstatic.com') &&
          u.pathname !== '/')
    )
    .map((u) => u.href)
  // Las fuentes de Google se piden solo cuando se usan: se leen del CSS para guardarlas todas.
  for (const l of Array.from(
    // Solo las hojas de estilo: el preconnect al mismo origen no es un CSS y pedirlo con CORS falla
    // (error en la consola que Lighthouse resta en Buenas practicas).
    document.querySelectorAll<HTMLLinkElement>(
      'link[rel="stylesheet"][href^="https://fonts.googleapis.com"]'
    )
  )) {
    const css = await fetch(l.href, { mode: 'cors' })
      .then((r) => r.text())
      .catch(() => '')
    urls.push(l.href, ...(css.match(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g) ?? []))
  }
  await Promise.all(
    [...new Set(urls)].map(async (u) => {
      if (await cache.match(u, { ignoreVary: true })) return
      const propio = u.startsWith(location.origin)
      const r = await fetch(u, propio ? {} : { mode: 'cors' }).catch(() => null)
      if (r && (r.ok || r.type === 'opaque')) await cache.put(u, r)
    })
  )
}

/** Espera tras la intro antes de registrar el service worker (ver abajo). */
const ESPERA_SW_MS = 5_000

// Sin red: el service worker sirve la app y el modelo 3D guardados en la primera visita.
// Al instalarse descarga el modelo 3D y todos los chunks (varios MB): se registra cuando la
// intro termino y la pantalla ya se pinto, para no competir por la red con la primera carga
// (en 4G lento retrasaba el primer pintado varios segundos, medido con Lighthouse).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const registrar = () =>
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(guardarRecursosCargados)
      .catch(() => undefined)
  window.addEventListener('load', () => {
    void esperarFinIntro().then(() =>
      setTimeout(() => {
        if ('requestIdleCallback' in window) requestIdleCallback(registrar, { timeout: 10_000 })
        else registrar()
      }, ESPERA_SW_MS)
    )
  })
}
