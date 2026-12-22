import type { Ajustes } from '../../../../shared/kernel/tipos'
import { useIdentidad } from '../../application/estado'
import { FilaC2, GrupoC2, PantallaAjustes, type TonoAjuste } from './Comunes'

type ClaveNotif =
  | 'notifLikes'
  | 'notifComentarios'
  | 'notifSeguidores'
  | 'notifEnVivo'
  | 'notifEventos'
  | 'notifEmail'

/** Cada tipo con el mismo icono y color que su aviso en la bandeja. */
const PUSH: {
  clave: ClaveNotif
  titulo: string
  descripcion?: string
  icono: string
  tono: TonoAjuste
}[] = [
  {
    clave: 'notifEnVivo',
    titulo: 'Amigos en vivo',
    descripcion: 'Cuando alguien te comparte su carrera',
    icono: 'sensors',
    tono: 'rosa',
  },
  { clave: 'notifLikes', titulo: 'Me gusta', icono: 'favorite', tono: 'rosa' },
  { clave: 'notifComentarios', titulo: 'Comentarios', icono: 'chat_bubble', tono: 'violeta' },
  { clave: 'notifSeguidores', titulo: 'Nuevos seguidores', icono: 'person_add', tono: 'cielo' },
  {
    clave: 'notifEventos',
    titulo: 'Eventos y clubes',
    descripcion: 'Salidas, cambios y recordatorios',
    icono: 'event',
    tono: 'ambar',
  },
]

/** Ajustes de notificaciones: un aviso de ejemplo arriba y cada tipo con su icono. */
export function ConfiguracionNotificaciones() {
  const ajustes = useIdentidad((s) => s.ajustes)
  const actualizar = useIdentidad((s) => s.actualizarAjustes)
  const cambiar = (clave: ClaveNotif, v: boolean) =>
    void actualizar({ [clave]: v } as Partial<Ajustes>)

  return (
    <PantallaAjustes titulo="Notificaciones" volverA="/ajustes">
      <div
        aria-hidden="true"
        className="flex items-center gap-3 rounded-[20px] border border-white/15 bg-white/[0.06] p-3.5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.8)]"
        data-testid="ejemplo-aviso"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-c2-morado to-fuchsia-500 font-display text-[14px] text-white">
          GV
        </span>
        <div className="min-w-0">
          <p className="text-[10.5px] font-bold uppercase tracking-wide text-c2-muted">
            Gacelas · ahora
          </p>
          <p className="truncate text-[13.5px] font-semibold text-text-primary">
            María López está corriendo en Jipiro
          </p>
          <p className="text-[12px] text-c2-muted">Toca para verla en el mapa</p>
        </div>
      </div>
      <GrupoC2 titulo="En el teléfono">
        {PUSH.map((n) => (
          <FilaC2
            key={n.clave}
            icono={n.icono}
            tono={n.tono}
            titulo={n.titulo}
            descripcion={n.descripcion}
            activo={ajustes[n.clave]}
            onCambiar={(v) => cambiar(n.clave, v)}
          />
        ))}
      </GrupoC2>
      <GrupoC2 titulo="Por correo">
        <FilaC2
          icono="mail"
          tono="violeta"
          titulo="Resumen semanal"
          descripcion="Tu actividad de la semana, cada lunes"
          activo={ajustes.notifEmail}
          onCambiar={(v) => cambiar('notifEmail', v)}
        />
      </GrupoC2>
      <p className="px-1 text-[12.5px] text-c2-muted">
        Los me gusta se agrupan para evitar avisos excesivos. Lo que desactives deja de aparecer en
        tu bandeja.
      </p>
    </PantallaAjustes>
  )
}
