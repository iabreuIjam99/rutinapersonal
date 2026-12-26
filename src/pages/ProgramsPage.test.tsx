import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import ProgramsPage from './ProgramsPage'
import { PROGRAMS } from '../data/programs'
import { EQUIPMENT_LABELS } from '../data/equipment'
import { enrollInProgram } from '../data/programProgress'
import { saveUserProfile } from '../data/userProfile'
import type { UserProfile } from '../data/userProfile'
import { LocaleProvider } from '../i18n/LocaleProvider'
import { LOCALE_STORAGE_KEY } from '../i18n/types'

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

function renderPageEnglish() {
  window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en')
  return render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/programs']}>
        <ProgramsPage />
      </MemoryRouter>
    </LocaleProvider>,
  )
}

function programLink(title: string) {
  return screen.getByRole('link', { name: new RegExp(title) })
}

describe('ProgramsPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('muestra la cabecera y las seis tarjetas de programa', () => {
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

  it('muestra el programa de banco con su equipo y métricas', () => {
    renderPage()

    const bench = programLink('Principiante con Banco')
    expect(within(bench).getByText('Principiante')).toBeInTheDocument()
    expect(
      within(bench).getByText('4 sem. · 25 min · 3x/sem.'),
    ).toBeInTheDocument()
    expect(
      within(bench).getByText('Banco ajustable · Mancuernas'),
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

  it('en inglés muestra cabecera, títulos, niveles, métricas y equipo traducidos', () => {
    renderPageEnglish()

    expect(
      screen.getByRole('heading', { name: 'Training programs' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Choose your challenge and get stronger'),
    ).toBeInTheDocument()

    const bodyweight = programLink('Full Body at Home')
    expect(within(bodyweight).getByText('Beginner')).toBeInTheDocument()
    expect(
      within(bodyweight).getByText('4 wk · 25 min · 3x/wk.'),
    ).toBeInTheDocument()
    expect(
      within(bodyweight).getByText('Dumbbells · Kettlebell · Bodyweight'),
    ).toBeInTheDocument()

    const bench = programLink('Beginner Bench Full Body')
    expect(
      within(bench).getByText('Adjustable bench · Dumbbells'),
    ).toBeInTheDocument()
  })

  it('en inglés traduce las insignias Recommended y In progress', () => {
    saveUserProfile(PROFILE_WITH_OVERWEIGHT)
    enrollInProgram('cuerpo-completo-casa')

    renderPageEnglish()

    expect(screen.getAllByText('Recommended')).toHaveLength(2)
    expect(screen.getByText('In progress')).toBeInTheDocument()
    expect(
      within(programLink('Full Body at Home')).getByText('In progress'),
    ).toBeInTheDocument()
  })
})

describe('EQUIPMENT_LABELS', () => {
  it('cubre los ocho equipos con sus etiquetas en español', () => {
    expect(EQUIPMENT_LABELS).toEqual({
      bodyweight: 'Peso corporal',
      dumbbell: 'Mancuernas',
      kettlebell: 'Kettlebell',
      bench: 'Banco ajustable',
      'pushup-board': 'Tabla de flexiones',
      'ab-roller': 'Rueda abdominal',
      barbell: 'Barra',
      band: 'Banda elástica',
    })
  })
})
