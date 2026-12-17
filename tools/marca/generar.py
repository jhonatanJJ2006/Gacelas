"""Genera los iconos y trazos de Runcity (logo "R gacela") para Android y web.

Fuente: assets/marca/logotipo.svg (simbolo y letras, cada trazo con su id) y
        assets/marca/simbolo-chico.svg (corte con ojo y hueco mas abiertos, para 16-48 px).
Salidas:
  Marca:   assets/marca/{icono,fondo,primer_plano,simbolo,logotipo-claro,logotipo-mono}.svg,
           assets/marca/play_store_512.png
  Android: drawable/ic_launcher_{background,foreground,monochrome}.xml, drawable/splash_icono.xml,
           mipmap-<densidad>/ic_launcher(_round).png, drawable-nodpi/compartir_logo.png,
           core/ui TrazosMarca.kt
  Web:     public/favicon.svg, favicon.ico, favicon-32.png, apple-touch-icon.png, icon-192.png,
           icon-512.png, icon-maskable-512.png, marca/logo-compartir.png, og-default.png,
           src/shared/ui/trazosMarca.ts
Uso (desde la raiz del repo): python3 tools/marca/generar.py
Requiere: python3, Pillow y Playwright (chromium) para rasterizar los SVG.
"""
import io
import math
import pathlib
import re

from PIL import Image
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
MARCA = RAIZ / "assets/marca"
RES = RAIZ / "apps/android/app/src/main/res"
WEB = RAIZ / "apps/web/public"
KT = RAIZ / "apps/android/core/ui/src/commonMain/kotlin/com/gacelas/ui/intro/TrazosMarca.kt"
TS = RAIZ / "apps/web/src/shared/ui/trazosMarca.ts"

MORADO, VIOLETA, NOCHE, BLANCO = "#7B1FA2", "#A855F7", "#0C1322", "#FFFFFF"
# Radio del circulo que encierra al simbolo, en el lienzo de 108 de cada pieza.
RADIO_ICONO, RADIO_ADAPTATIVO, RADIO_SPLASH = 40, 27, 30


def trazos(nombre):
    """Devuelve {id: d} de un SVG maestro."""
    return dict(re.findall(r'<path id="(\w+)"[^>]* d="([^"]+)"', (MARCA / nombre).read_text(encoding="utf-8")))


LOGO = trazos("logotipo.svg")
SIMBOLO, LETRAS = LOGO["simbolo"], [LOGO[i] for i in "uncity"]
CHICO = trazos("simbolo-chico.svg")["simbolo"]
ANCHO, ALTO = 933, 248  # viewBox de logotipo.svg


def colocar(d, radio, centro=54):
    """Escala y traslacion que inscriben el trazo en un circulo de `radio` centrado en el lienzo de 108."""
    n = [float(v) for v in re.findall(r"-?[\d.]+", d)]
    pts = list(zip(n[::2], n[1::2]))
    c = pts[0]
    for i in range(1, 4000):  # circulo minimo por aproximaciones (Badoiu-Clarkson)
        lejos = max(pts, key=lambda p: math.dist(p, c))
        c = tuple(a + (b - a) / (i + 1) for a, b in zip(c, lejos))
    k = radio / max(math.dist(p, c) for p in pts)
    return k, centro - c[0] * k, centro - c[1] * k


def escribir(ruta, texto):
    ruta.write_text(texto, encoding="utf-8", newline="\n")


# ---------- SVG ----------
def svg(ancho, alto, cuerpo):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ancho} {alto}" width="{ancho}" height="{alto}" role="img">\n'
            f"<title>Runcity</title>\n{cuerpo}\n</svg>\n")


def simbolo_svg(radio, color, d=SIMBOLO):
    k, x, y = colocar(d, radio)
    return f'<path fill="{color}" fill-rule="evenodd" transform="translate({x:.3f} {y:.3f}) scale({k:.5f})" d="{d}"/>'


def icono_svg(d=SIMBOLO, radio=RADIO_ICONO, esquina=0):
    rx = f' rx="{esquina}"' if esquina else ""
    return svg(108, 108, f'<rect width="108" height="108"{rx} fill="{MORADO}"/>\n{simbolo_svg(radio, BLANCO, d)}')


def logotipo_svg(color_r, color_letras):
    letras = "\n".join(f'<path fill="{color_letras}" d="{d}"/>' for d in LETRAS)
    return svg(ANCHO, ALTO, f'<path fill="{color_r}" fill-rule="evenodd" d="{SIMBOLO}"/>\n{letras}')


# ---------- VectorDrawable ----------
def vector(cuerpo):
    return ('<?xml version="1.0" encoding="utf-8"?>\n<!-- Generado por tools/marca/generar.py; no editar a mano. -->\n'
            '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" '
            f'android:viewportWidth="108" android:viewportHeight="108">\n{cuerpo}\n</vector>\n')


def simbolo_vector(radio, color):
    k, x, y = colocar(SIMBOLO, radio)
    return vector(f'<group android:scaleX="{k:.5f}" android:scaleY="{k:.5f}" android:translateX="{x:.3f}" android:translateY="{y:.3f}">\n'
                  f'<path android:fillColor="{color}" android:fillType="evenOdd" android:pathData="{SIMBOLO}"/>\n</group>')


# ---------- Trazos para el codigo ----------
def kotlin():
    letras = "".join(f'    "{d}",\n' for d in LETRAS)
    return ("package com.gacelas.ui.intro\n\n"
            "// Generado por tools/marca/generar.py desde assets/marca/logotipo.svg; no editar a mano.\n\n"
            f"internal const val LOGO_ANCHO = {ANCHO}f\ninternal const val LOGO_ALTO = {ALTO}f\n\n"
            f'/** La R gacela (evenOdd: el ojo es un hueco). */\ninternal const val TRAZO_SIMBOLO =\n    "{SIMBOLO}"\n\n'
            f"/** U, N, C, I, T, Y en las coordenadas del logotipo. */\ninternal val TRAZOS_LETRAS = listOf(\n{letras})\n")


def typescript():
    letras = "".join(f"  '{d}',\n" for d in LETRAS)
    return ("// Generado por tools/marca/generar.py desde assets/marca/logotipo.svg; no editar a mano.\n\n"
            f"export const LOGO_ANCHO = {ANCHO}\nexport const LOGO_ALTO = {ALTO}\n\n"
            f"/** La R gacela (evenodd: el ojo es un hueco). */\nexport const TRAZO_SIMBOLO =\n  '{SIMBOLO}'\n\n"
            f"/** U, N, C, I, T, Y en las coordenadas del logotipo. */\nexport const TRAZOS_LETRAS = [\n{letras}]\n")


# ---------- PNG ----------
def png(pagina, s, tam, radio="0"):
    pagina.set_viewport_size({"width": tam, "height": tam})
    s = s.replace('width="108" height="108" role', f'width="{tam}" height="{tam}" role')
    pagina.set_content(f'<body style="margin:0;background:transparent"><div style="width:{tam}px;height:{tam}px;border-radius:{radio};overflow:hidden">{s}</div></body>')
    return Image.open(io.BytesIO(pagina.screenshot(omit_background=True))).convert("RGBA")


def main():
    icono, chico = icono_svg(), icono_svg(CHICO, 45)
    k, x, y = colocar(SIMBOLO, RADIO_ICONO)
    assert all(-.01 <= v for v in (x, y)) and 226 * k + x <= 108 and 246 * k + y <= 108, "el simbolo se sale del icono"

    escribir(MARCA / "icono.svg", icono)
    escribir(MARCA / "fondo.svg", svg(108, 108, f'<rect width="108" height="108" fill="{MORADO}"/>'))
    escribir(MARCA / "primer_plano.svg", svg(108, 108, simbolo_svg(RADIO_ADAPTATIVO, BLANCO)))
    escribir(MARCA / "simbolo.svg", svg(226, 246, f'<path fill="{MORADO}" fill-rule="evenodd" d="{SIMBOLO}"/>'))
    escribir(MARCA / "logotipo-claro.svg", logotipo_svg(MORADO, NOCHE))
    escribir(MARCA / "logotipo-mono.svg", logotipo_svg("#000000", "#000000"))

    dr = RES / "drawable"
    escribir(dr / "ic_launcher_background.xml", vector(f'<path android:fillColor="{MORADO}" android:pathData="M0,0 H108 V108 H0 Z"/>'))
    escribir(dr / "ic_launcher_foreground.xml", simbolo_vector(RADIO_ADAPTATIVO, BLANCO))
    escribir(dr / "ic_launcher_monochrome.xml", simbolo_vector(RADIO_ADAPTATIVO, BLANCO))
    # Icono del SplashScreen API (Android lo recorta a un circulo de 2/3 del lienzo).
    escribir(dr / "splash_icono.xml", simbolo_vector(RADIO_SPLASH, VIOLETA))
    escribir(KT, kotlin())
    escribir(TS, typescript())
    # La pestana del navegador usa el SVG a 16 px: lleva el corte chico.
    escribir(WEB / "favicon.svg", icono_svg(CHICO, 45, esquina=24))

    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        for nombre, tam in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
            d = RES / f"mipmap-{nombre}"
            png(pg, icono, tam, "22%").save(d / "ic_launcher.png", optimize=True)
            png(pg, icono_svg(radio=37), tam, "50%").save(d / "ic_launcher_round.png", optimize=True)
        png(pg, icono, 512).convert("RGB").save(MARCA / "play_store_512.png", optimize=True)
        png(pg, chico, 32, "22%").save(WEB / "favicon-32.png", optimize=True)
        png(pg, chico, 256, "22%").save(WEB / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
        png(pg, icono, 180).convert("RGB").save(WEB / "apple-touch-icon.png", optimize=True)
        png(pg, icono, 192, "22%").save(WEB / "icon-192.png", optimize=True)
        png(pg, icono, 512, "22%").save(WEB / "icon-512.png", optimize=True)
        png(pg, icono, 512).convert("RGB").save(WEB / "icon-maskable-512.png", optimize=True)
        # Logo interno para imagenes de compartir (Android y web) y tarjeta Open Graph.
        logo = png(pg, icono, 512, "22%")
        logo.save(RES / "drawable-nodpi/compartir_logo.png", optimize=True)
        logo.save(WEB / "marca/logo-compartir.png", optimize=True)
        pg.set_viewport_size({"width": 1200, "height": 630})
        s = logotipo_svg(VIOLETA, BLANCO).replace(f'width="{ANCHO}" height="{ALTO}"', 'width="860"')
        pg.set_content(
            '<body style="margin:0;width:1200px;height:630px;display:flex;flex-direction:column;align-items:center;'
            f'justify-content:center;gap:44px;background:{NOCHE}">{s}'
            '<div style="color:#C084FC;font:600 36px Inter,Arial,sans-serif">Rutas para correr en Loja</div></body>')
        Image.open(io.BytesIO(pg.screenshot())).convert("RGB").save(WEB / "og-default.png", optimize=True)
        b.close()
    print("Iconos generados.")


if __name__ == "__main__":
    main()
