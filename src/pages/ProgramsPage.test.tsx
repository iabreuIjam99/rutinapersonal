import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import ProgramsPage from './ProgramsPage'
import { PROGRAMS } from '../data/programs'
import { EQUIPMENT_LABELS } from '../data/equipment'
import { enrollInProgram } from '../data/programProgress'
import { saveUserProfile } from '../data/userProfile'
import type { UserProfile } from '../data/userProfile'

const PROFILE_WITH_OVERWEIGHT: UserProfile = {
  firstName: 'Ana',
  lastName: 'Lopez',
  age: 30,
  weight: { unit: 'kg', value: 80 },
  height: { unit: 'cm', cm: 170 },
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/programs']}>
      <ProgramsPage />
    </MemoryRouter>,
  )
}

function programLink(title: string) {
  return screen.getByRole('link', { name: new RegExp(title) })
}

describe('ProgramsPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('muestra la cabecera y las cinco tarjetas de programa', () => {
    renderPage()

    expect(
      screen.getByRole('heading', { name: 'Programas de entrenamiento' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Elige tu desafío y hazte más fuerte'),
    ).toBeInTheDocument()

    for (const program of PROGRAMS) {
      expect(programLink(program.title)).toBeInTheDocument()
    }
  })

  it('no muestra la insignia Recomendado cuando no hay perfil', () => {
    renderPage()

    expect(screen.queryAllByText('Recomendado')).toHaveLength(0)
  })

  it('recomienda solo los programas de impacto medio para un IMC de sobrepeso', () => {
    saveUserProfile(PROFILE_WITH_OVERWEIGHT)

    renderPage()

    expect(screen.getAllByText('Recomendado')).toHaveLength(2)

    for (const program of PROGRAMS) {
      const link = programLink(program.title)
      if (program.impact === 'moderate') {
        expect(within(link).getByText('Recomendado')).toBeInTheDocument()
      } else {
        expect(within(link).queryByText('Recomendado')).toBeNull()
      }
    }
  })

  it('marca En curso el programa inscrito', () => {
    enrollInProgram('cuerpo-completo-casa')

    renderPage()

    expect(screen.getAllByText('En curso')).toHaveLength(1)
    expect(
      within(programLink('Cuerpo Completo en Casa')).getByText('En curso'),
    ).toBeInTheDocument()
  })

  it('muestra las métricas y el equipo de cada programa', () => {
    renderPage()

    const bodyweight = programLink('Cuerpo Completo en Casa')
    expect(
      within(bodyweight).getByText('4 sem. · 25 min · 3x/sem.'),
    ).toBeInTheDocument()
    expect(
      within(bodyweight).getByText('Mancuernas · Kettlebell · Peso corporal'),
    ).toBeInTheDocument()

    const titan = programLink('Titan Core y Espalda Fuerte')
    expect(
      within(titan).getByText('4 sem. · 20 min · 3x/sem.'),
    ).toBeInTheDocument()
    expect(
      within(titan).getByText('Rueda abdominal · Peso corporal · Mancuernas'),
    ).toBeInTheDocument()
  })

  it('enlaza cada tarjeta con su ruta de detalle', () => {
    renderPage()

    for (const program of PROGRAMS) {
      expect(programLink(program.title)).toHaveAttribute(
        'href',
        `/programs/${program.id}`,
      )
    }
  })

  it('mantiene un área táctil mínima de 48 px en cada tarjeta', () => {
    renderPage()

    for (const program of PROGRAMS) {
      expect(programLink(program.title)).toHaveClass('min-h-[48px]')
    }
  })
})

describe('EQUIPMENT_LABELS', () => {
  it('cubre los siete equipos con sus etiquetas en español', () => {
    expect(EQUIPMENT_LABELS).toEqual({
      bodyweight: 'Peso corporal',
      dumbbell: 'Mancuernas',
      kettlebell: 'Kettlebell',
      'pushup-board': 'Tabla de flexiones',
      'ab-roller': 'Rueda abdominal',
      barbell: 'Barra',
      band: 'Banda elástica',
    })
  })
})
