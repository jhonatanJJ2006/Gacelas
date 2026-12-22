import { PantallaAjustes } from './Comunes'

/** Mapas offline: en la web el mapa depende de la red; la descarga vive en la app Android. */
export function MapasOffline() {
  return (
    <PantallaAjustes titulo="Mapas offline" volverA="/ajustes">
      <section className="tarjeta-c2 p-4 space-y-2">
        <span className="etiqueta-c2">Almacenamiento</span>
        <p className="text-sm text-c2-muted">
          Los mapas descargados se guardan en el teléfono y sirven para correr sin señal.
        </p>
        <div className="h-1.5 w-full bg-c2-s2 rounded-full" />
      </section>
      <span className="etiqueta-c2">Descargados</span>
      <section className="tarjeta-c2 p-4 flex items-center gap-3">
        <span className="material-symbols-outlined text-c2-violeta">map</span>
        <div className="flex-1">
          <p className="font-semibold text-text-primary">Loja y alrededores</p>
          <p className="text-sm text-c2-muted">
            Descárgalo desde la app Android en Ajustes, Mapas offline. En la web el mapa necesita
            conexión.
          </p>
        </div>
      </section>
      <p className="text-sm text-c2-muted">
        Consejo: descarga la zona antes de salir a rutas de montaña como Podocarpus o Villonaco.
      </p>
    </PantallaAjustes>
  )
}
