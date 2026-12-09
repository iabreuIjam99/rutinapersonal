import { describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { MuscleId } from '../../data/routine'
import { MuscleSelector } from './MuscleSelector'

function renderSelector(
  selectedMuscles: readonly MuscleId[] = [],
  onToggle: (id: MuscleId) => void = vi.fn(),
) {
  render(<MuscleSelector selectedMuscles={selectedMuscles} onToggle={onToggle} />)
  return { onToggle }
}

describe('MuscleSelector', () => {
  test('muestra la vista frontal por defecto con nombres en español', () => {
    renderSelector()

    expect(screen.getByRole('heading', { name: 'Grupos musculares' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Frontal' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Posterior' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    for (const label of ['Pecho', 'Hombros', 'Bíceps', 'Abdominales', 'Cuádriceps']) {
      expect(screen.getByRole('button', { name: label })).toHaveAttribute('aria-pressed', 'false')
    }

    expect(screen.queryByRole('button', { name: 'Espalda' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tríceps' })).not.toBeInTheDocument()
  })

  test('marca el grupo seleccionado con aria-pressed y un indicador visible', () => {
    renderSelector(['chest'])

    const chest = screen.getByRole('button', { name: 'Pecho' })
    expect(chest).toHaveAttribute('aria-pressed', 'true')
    expect(chest).toHaveClass('border-ember-400')
    expect(chest.querySelector('[data-testid="muscle-selected-indicator"]')).not.toBeNull()

    const shoulders = screen.getByRole('button', { name: 'Hombros' })
    expect(shoulders).toHaveAttribute('aria-pressed', 'false')
    expect(shoulders.querySelector('[data-testid="muscle-selected-indicator"]')).toBeNull()
  })

  test('llama a onToggle con el id del músculo pulsado', () => {
    const { onToggle } = renderSelector()

    fireEvent.click(screen.getByRole('button', { name: 'Abdominales' }))
    expect(onToggle).toHaveBeenCalledWith('core')
  })

  test('cambia a la vista posterior y muestra sus grupos', () => {
    renderSelector()

    fireEvent.click(screen.getByRole('button', { name: 'Posterior' }))

    expect(screen.getByRole('button', { name: 'Posterior' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Frontal' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('button', { name: 'Espalda' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('button', { name: 'Tríceps' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('button', { name: 'Isquiotibiales y glúteos' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Bíceps' })).not.toBeInTheDocument()
  })

  test('refleja la selección y los toggles en la vista posterior', () => {
    const { onToggle } = renderSelector(['hamstrings-glutes'])

    fireEvent.click(screen.getByRole('button', { name: 'Posterior' }))

    const glutes = screen.getByRole('button', { name: 'Isquiotibiales y glúteos' })
    expect(glutes).toHaveAttribute('aria-pressed', 'true')
    expect(glutes).toHaveClass('border-ember-400')

    fireEvent.click(screen.getByRole('button', { name: 'Espalda' }))
    expect(onToggle).toHaveBeenCalledWith('back')
  })

  test('expone cada región de la silueta como botón accesible en español', () => {
    renderSelector()

    const map = screen.getByTestId('muscle-map')
    expect(map).not.toHaveAttribute('aria-hidden', 'true')
    expect(map).toHaveAttribute('role', 'group')
    expect(map).toHaveAccessibleName('Silueta frontal')

    for (const label of ['Pecho', 'Hombros', 'Bíceps', 'Abdominales', 'Cuádriceps']) {
      const region = screen.getByRole('button', { name: `${label}, silueta frontal` })
      expect(region).toHaveAttribute('aria-pressed', 'false')
      expect(region).toHaveAttribute('tabindex', '0')
      expect(region.getAttribute('class')).toMatch(/focus-visible:/)
      expect(region.querySelectorAll('path[data-hit="true"]').length).toBeGreaterThan(0)
    }
  })

  test('un clic sobre una región de la silueta alterna el músculo', () => {
    const { onToggle } = renderSelector()

    fireEvent.click(screen.getByRole('button', { name: 'Abdominales, silueta frontal' }))
    expect(onToggle).toHaveBeenCalledWith('core')
  })

  test('Enter sobre una región de la silueta alterna el músculo', () => {
    const { onToggle } = renderSelector()
    const region = screen.getByRole('button', { name: 'Bíceps, silueta frontal' })

    region.focus()
    expect(region).toHaveFocus()
    fireEvent.keyDown(region, { key: 'Enter' })
    expect(onToggle).toHaveBeenCalledWith('biceps')
  })

  test('Espacio sobre una región de la silueta alterna el músculo', () => {
    const { onToggle } = renderSelector()
    const region = screen.getByRole('button', { name: 'Cuádriceps, silueta frontal' })

    region.focus()
    fireEvent.keyDown(region, { key: ' ' })
    expect(onToggle).toHaveBeenCalledWith('quadriceps')
  })

  test('las regiones de la silueta reflejan la selección con aria-pressed', () => {
    renderSelector(['chest'])

    const chest = screen.getByRole('button', { name: 'Pecho, silueta frontal' })
    expect(chest).toHaveAttribute('aria-pressed', 'true')
    expect(chest).toHaveAttribute('data-state', 'selected')

    const shoulders = screen.getByRole('button', { name: 'Hombros, silueta frontal' })
    expect(shoulders).toHaveAttribute('aria-pressed', 'false')
    expect(shoulders).toHaveAttribute('data-state', 'idle')
  })

  test('la vista posterior expone sus regiones como botones accesibles', () => {
    const { onToggle } = renderSelector()

    fireEvent.click(screen.getByRole('button', { name: 'Posterior' }))

    expect(screen.getByTestId('muscle-map')).toHaveAccessibleName('Silueta posterior')
    const glutes = screen.getByRole('button', {
      name: 'Isquiotibiales y glúteos, silueta posterior',
    })
    expect(glutes).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(glutes)
    expect(onToggle).toHaveBeenCalledWith('hamstrings-glutes')

    fireEvent.keyDown(screen.getByRole('button', { name: 'Espalda, silueta posterior' }), {
      key: 'Enter',
    })
    expect(onToggle).toHaveBeenCalledWith('back')
  })

  test('la silueta y la lista comparten estado sin duplicar nombres accesibles', () => {
    const { onToggle } = renderSelector()

    const region = screen.getByRole('button', { name: 'Pecho, silueta frontal' })
    const listButton = screen.getByRole('button', { name: 'Pecho' })
    expect(region).not.toBe(listButton)

    fireEvent.click(listButton)
    expect(onToggle).toHaveBeenCalledWith('chest')
  })

  test('sincroniza el resaltado del mapa con la selección', () => {
    renderSelector(['chest'])

    const map = screen.getByTestId('muscle-map')
    expect(map).not.toHaveAttribute('aria-hidden', 'true')
    expect(map.querySelector('[data-muscle="chest"]')).toHaveAttribute('data-state', 'selected')
    expect(map.querySelector('[data-muscle="shoulders"]')).toHaveAttribute('data-state', 'idle')
    expect(screen.getByRole('button', { name: 'Pecho, silueta frontal' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})
