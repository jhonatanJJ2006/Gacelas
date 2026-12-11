import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Anillos, Cifra, Dona, LineaDia } from '../contexts/admin/ui/tablero'

describe('tablero del panel', () => {
  it('con reducir movimiento la cifra muestra el valor final al instante', () => {
    render(<Cifra valor={2418} testId="cifra" />)
    expect(screen.getByTestId('cifra')).toHaveTextContent('2.418')
  })

  it('los anillos se llenan valor / referencia con tope en 100 %', () => {
    render(
      <Anillos
        testId="anillos"
        datos={[
          { etiqueta: 'Km', valor: 50, referencia: 100, icono: 'route', tono: 'pri' },
          { etiqueta: 'Carreras', valor: 300, referencia: 100, icono: 'run', tono: 'bad' },
          { etiqueta: 'Nuevos', valor: 0, referencia: 0, icono: 'add', tono: 'info' },
        ]}
      />
    )
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Km: 50%, Carreras: 100%, Nuevos: 0%'
    )
  })

  it('la dona reparte los segmentos y muestra el total', () => {
    const { container } = render(
      <Dona
        testId="dona"
        total="5"
        unidad="casos"
        segmentos={[
          { etiqueta: 'Alta', valor: 3, tono: 'bad' },
          { etiqueta: 'Media', valor: 2, tono: 'pri' },
          { etiqueta: 'Baja', valor: 0, tono: 'info' },
        ]}
      />
    )
    expect(screen.getByTestId('dona')).toHaveTextContent('5casos')
    // Un arco por segmento con valor (Baja no se dibuja).
    expect(container.querySelectorAll('.adm-tb-arco')).toHaveLength(2)
  })

  it('la linea por dia dibuja un punto por dia y lee el maximo', () => {
    const { container } = render(
      <LineaDia
        testId="linea"
        datos={[
          { etiqueta: '01/12', valor: 3 },
          { etiqueta: '02/12', valor: 7 },
          { etiqueta: '03/12', valor: 5 },
        ]}
      />
    )
    expect(container.querySelectorAll('.adm-tb-punto')).toHaveLength(3)
    expect(screen.getByTestId('linea')).toHaveTextContent('Máximo 7')
  })
})
