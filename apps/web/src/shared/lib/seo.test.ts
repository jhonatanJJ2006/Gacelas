import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { aplicarMeta, metaDeRuta, tituloCompleto, urlCanonica } from './seo'

describe('seo', () => {
  it('la portada usa su titulo completo y se indexa', () => {
    const m = metaDeRuta('/')
    expect(tituloCompleto(m)).toBe('Runcity: corre con la manada de Loja')
    expect(m.indexar).toBe(true)
  })

  it('las paginas publicas tienen titulo y descripcion propios', () => {
    for (const r of [
      '/bienvenida',
      '/inicio-sesion',
      '/registro',
      '/legal/terminos',
      '/legal/privacidad',
    ]) {
      const m = metaDeRuta(r)
      expect(m.indexar).toBe(true)
      expect(m.titulo).not.toBe('')
      expect(m.descripcion.length).toBeGreaterThan(50)
      expect(m.descripcion.length).toBeLessThanOrEqual(160)
    }
  })

  it('los enlaces privados y de un solo uso no se indexan', () => {
    for (const r of ['/sos/abc', '/seguir/X1', '/admin', '/admin/usuarios', '/nueva-contrasena'])
      expect(metaDeRuta(r).indexar).toBe(false)
  })

  it('las pantallas de la app tienen su titulo', () => {
    expect(metaDeRuta('/rutas/crear').titulo).toBe('Dibujar ruta')
    expect(metaDeRuta('/rutas/12').titulo).toBe('Detalle de la ruta')
    expect(metaDeRuta('/comunidad/eventos/7/en-vivo').titulo).toBe('Evento en vivo')
    expect(metaDeRuta('/comunidad/clubes/3/editar').titulo).toBe('Editar grupo')
    expect(metaDeRuta('/inicio').indexar).toBe(true)
  })

  it('una ruta desconocida es pagina no encontrada', () => {
    const m = metaDeRuta('/no-existe')
    expect(m.titulo).toBe('Página no encontrada')
    expect(m.indexar).toBe(false)
  })

  it('el canonico usa el dominio publico sin barra final', () => {
    expect(urlCanonica('/')).toBe('https://gacelas.vercel.app/')
    expect(urlCanonica('/legal/terminos/')).toBe('https://gacelas.vercel.app/legal/terminos')
  })

  it('aplica titulo, descripcion, robots y canonico al documento', () => {
    aplicarMeta('/registro')
    expect(document.title).toBe('Crear cuenta · Runcity')
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'index, follow'
    )
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://gacelas.vercel.app/registro'
    )
    aplicarMeta('/sos/abc')
    expect(document.title).toBe('Alerta SOS · Runcity')
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex, follow'
    )
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1)
  })

  it('el sitemap solo lista paginas que se indexan, con el mismo dominio que el canonico', () => {
    const xml = readFileSync(resolve(__dirname, '../../../public/sitemap.xml'), 'utf8')
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!)
    expect(urls.length).toBeGreaterThan(0)
    for (const u of urls) {
      const ruta = new URL(u).pathname
      expect(u).toBe(urlCanonica(ruta))
      expect(metaDeRuta(ruta).indexar).toBe(true)
    }
  })
})
