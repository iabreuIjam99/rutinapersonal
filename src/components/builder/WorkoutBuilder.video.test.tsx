import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import {
  Activity,
  ArrowDownUp,
  Disc3,
  Dumbbell,
  Hand,
  MoveDownRight,
  Timer,
} from 'lucide-react'
import type {
  ExerciseDefinition,
  ExerciseTarget,
  Phase,
  PhaseId,
} from '../../data/routine'
import { WorkoutBuilder } from './WorkoutBuilder'

vi.mock('../../data/exerciseVideos', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../data/exerciseVideos')>()
  return {
    ...actual,
    getExerciseYoutubeId: (exerciseId: string): string | undefined =>
      exerciseId === 'sentadilla-goblet' ? 'dQw4w9WgXcQ' : undefined,
  }
})

function repsTargets(reps: number): Record<PhaseId, ExerciseTarget> {
  return {
    adaptacion: { kind: 'reps', sets: 2, reps },
    progresion: { kind: 'reps', sets: 3, reps: reps + 2 },
    intensidad: { kind: 'reps', sets: 3, reps: reps + 4 },
  }
}

function timeTargets(seconds: number): Record<PhaseId, ExerciseTarget> {
  return {
    adaptacion: { kind: 'time', sets: 2, seconds },
    progresion: { kind: 'time', sets: 3, seconds: seconds + 10 },
    intensidad: { kind: 'time', sets: 3, seconds: seconds + 20 },
  }
}

const catalog: readonly ExerciseDefinition[] = [
  {
    id: 'calentamiento',
    impact: 'low',
    name: 'Calentamiento',
    hint: 'Movilidad de hombros, cadera y rodillas',
    icon: Activity,
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['chest', 'back'],
    equipmentOptions: [['bodyweight']],
    targetsByPhase: repsTargets(10),
  },
  {
    id: 'sentadilla-goblet',
    impact: 'low',
    name: 'Sentadilla Goblet',
    hint: 'Peso al pecho, rodillas hacia fuera',
    icon: Dumbbell,
    primaryMuscle: 'quadriceps',
    secondaryMuscles: ['core', 'hamstrings-glutes'],
    equipmentOptions: [['dumbbell'], ['kettlebell']],
    targetsByPhase: repsTargets(8),
  },
  {
    id: 'remo-una-mano',
    impact: 'low',
    name: 'Remo a una mano',
    hint: 'Tira del peso hacia la cadera sin rotar',
    icon: MoveDownRight,
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps'],
    equipmentOptions: [['dumbbell'], ['kettlebell']],
    targetsByPhase: repsTargets(9),
  },
  {
    id: 'press-suelo',
    impact: 'low',
    name: 'Press de suelo',
    hint: 'Mancuernas sobre el pecho, codos a 45 grados',
    icon: ArrowDownUp,
    primaryMuscle: 'chest',
    secondaryMuscles: ['triceps', 'shoulders'],
    equipmentOptions: [['dumbbell']],
    targetsByPhase: repsTargets(11),
  },
  {
    id: 'flexiones-tabla',
    impact: 'moderate',
    name: 'Flexiones en tabla',
    hint: 'Cuerpo en línea, rodillas o manos elevadas',
    icon: Hand,
    primaryMuscle: 'chest',
    secondaryMuscles: ['triceps', 'core'],
    equipmentOptions: [['bodyweight'], ['pushup-board']],
    targetsByPhase: repsTargets(7),
  },
  {
    id: 'plancha-core',
    impact: 'low',
    name: 'Plancha de core',
    hint: 'Codos bajo los hombros y cuerpo recto',
    icon: Timer,
    primaryMuscle: 'core',
    secondaryMuscles: ['shoulders'],
    equipmentOptions: [['bodyweight']],
    targetsByPhase: timeTargets(20),
  },
  {
    id: 'rueda-abdominal',
    impact: 'moderate',
    name: 'Rueda abdominal',
    hint: 'Rango corto sin arquear la espalda',
    icon: Disc3,
    primaryMuscle: 'core',
    secondaryMuscles: ['shoulders'],
    equipmentOptions: [['ab-roller']],
    targetsByPhase: repsTargets(6),
  },
]

const phase: Phase = {
  id: 'adaptacion',
  order: 0,
  label: 'Adaptación',
  tagline: 'Técnica primero',
  restSeconds: 90,
}

function reachPlan(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Mancuernas' }))
  fireEvent.click(screen.getByRole('button', { name: 'Peso corporal' }))
  fireEvent.click(screen.getByRole('button', { name: 'Rueda abdominal' }))
  fireEvent.click(screen.getByRole('button', { name: 'Continuar →' }))
  fireEvent.click(screen.getByRole('button', { name: 'Full Body (Cuerpo completo)' }))
  fireEvent.click(screen.getByRole('button', { name: 'Continuar →' }))
}

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    get: () => true,
  })
})

afterEach(() => {
  Reflect.deleteProperty(window.navigator, 'onLine')
})

describe('WorkoutBuilder video thumbnails', () => {
  it('en el paso 3 muestra la miniatura de YouTube y abrir la técnica no monta iframe', () => {
    render(
      <WorkoutBuilder
        catalog={catalog}
        phase={phase}
        onStart={vi.fn(async () => {})}
      />,
    )

    reachPlan()

    expect(screen.getByText('3 Ejercicios')).toHaveAttribute('aria-current', 'step')

    const list = screen.getByRole('list', { name: 'Ejercicios del entrenamiento' })
    const thumbnails = within(list).getAllByTestId('youtube-thumbnail')
    expect(thumbnails).toHaveLength(1)
    expect(thumbnails[0]).toHaveAttribute(
      'src',
      'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    )
    expect(thumbnails[0]).toHaveAttribute('loading', 'lazy')
    expect(thumbnails[0]).toHaveClass('object-cover')
    expect(within(list).getAllByTestId('exercise-animator').length).toBeGreaterThan(0)
    expect(document.querySelector('iframe')).toBeNull()

    const thumbButton = screen.getByRole('button', {
      name: 'Ver técnica de Sentadilla Goblet',
    })
    expect(within(thumbButton).getByTestId('youtube-thumbnail')).toBeInTheDocument()

    fireEvent.click(thumbButton)

    const dialog = screen.getByRole('dialog', { name: 'Técnica: Sentadilla Goblet' })
    expect(dialog).toBeInTheDocument()
    expect(dialog.querySelector('iframe')).toBeNull()
    expect(document.querySelector('iframe')).toBeNull()
  })
})
