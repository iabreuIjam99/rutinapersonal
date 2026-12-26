import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { EquipmentPicker } from './EquipmentPicker'
import type { EquipmentId } from '../../data/routine'

const EQUIPMENT_NAMES = [
  'Peso corporal',
  'Mancuernas',
  'Kettlebell',
  'Tabla de flexiones',
  'Rueda abdominal',
  'Banco ajustable',
  'Barra (opcional)',
  'Banda elástica (opcional)',
] as const

function renderPicker(selectedEquipment: readonly EquipmentId[] = []) {
  const onToggle = vi.fn()
  render(
    <EquipmentPicker
      selectedEquipment={selectedEquipment}
      onToggle={onToggle}
    />,
  )
  return { onToggle }
}

describe('EquipmentPicker', () => {
  it('renderiza las ocho tarjetas como botones de selección múltiple', () => {
    renderPicker()

    expect(
      screen.getByRole('group', { name: 'Equipo disponible' }),
    ).toBeInTheDocument()

    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(8)
    for (const name of EQUIPMENT_NAMES) {
      const button = screen.getByRole('button', { name })
      expect(button).toHaveAttribute('aria-pressed')
      expect(button).toHaveAccessibleName(name)
    }
  })

  it('marca las tarjetas seleccionadas con aria-pressed y una señal textual', () => {
    renderPicker(['dumbbell', 'ab-roller'])

    expect(
      screen.getByRole('button', { name: 'Mancuernas' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('button', { name: 'Rueda abdominal' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('button', { name: 'Peso corporal' }),
    ).toHaveAttribute('aria-pressed', 'false')

    expect(screen.getAllByText('Elegido')).toHaveLength(2)
  })

  it('avisa del equipo pulsado con su identificador', () => {
    const { onToggle } = renderPicker(['dumbbell'])

    fireEvent.click(
      screen.getByRole('button', { name: 'Banda elástica (opcional)' }),
    )

    expect(onToggle).toHaveBeenCalledTimes(1)
    expect(onToggle).toHaveBeenCalledWith('band')
  })

  it('avisa del banco ajustable pulsado con su identificador', () => {
    const { onToggle } = renderPicker(['dumbbell'])

    const bench = screen.getByRole('button', { name: 'Banco ajustable' })
    expect(bench).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(bench)

    expect(onToggle).toHaveBeenCalledTimes(1)
    expect(onToggle).toHaveBeenCalledWith('bench')
  })

  it('marca barra y bandas como opcionales y las mantiene seleccionables', () => {
    const { onToggle } = renderPicker()

    const barbell = screen.getByRole('button', { name: 'Barra (opcional)' })
    const band = screen.getByRole('button', { name: 'Banda elástica (opcional)' })

    expect(barbell).toBeEnabled()
    expect(band).toBeEnabled()
    expect(screen.getAllByText('Opcional')).toHaveLength(2)

    fireEvent.click(band)

    expect(onToggle).toHaveBeenCalledWith('band')
  })

  it('usa una cuadrícula móvil con altura mínima táctil de 88px', () => {
    renderPicker()

    const grid = screen.getByRole('group', { name: 'Equipo disponible' })
    expect(grid).toHaveClass('grid')
    expect(grid).toHaveClass('grid-cols-2')

    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveClass('min-h-[88px]')
    }
  })
})
