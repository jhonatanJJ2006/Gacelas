/** Props para que un elemento que no es boton se active con clic, Enter o espacio. */
export function clicTeclado(accion: () => void) {
  return {
    role: 'button' as const,
    tabIndex: 0,
    onClick: accion,
    onKeyDown: (e: { key: string; preventDefault: () => void }) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        accion()
      }
    },
  }
}
