import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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
  ExerciseId,
  ExerciseTarget,
  Phase,
  PhaseId,
} from '../../data/routine'
import { formatTarget } from '../../engine/format'
import {
  EQUIPMENT_STORAGE_KEY,
  saveEquipmentSelection,
} from '../../services/equipmentPreferences'
import {
  SAVED_WORKOUTS_STORAGE_KEY,
  loadSavedWorkouts,
} from '../../data/savedWorkouts'
import { WorkoutBuilder } from './WorkoutBuilder'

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

function targetFor(id: ExerciseId): ExerciseTarget {
  const exercise = catalog.find((item) => item.id === id)
  if (!exercise) {
    throw new Error(`Falta el ejercicio ${id} en el fixture`)
  }
  return exercise.targetsByPhase[phase.id]
}

const INITIAL_PLAN: readonly ExerciseId[] = [
  'sentadilla-goblet',
  'remo-una-mano',
  'press-suelo',
  'plancha-core',
  'calentamiento',
  'rueda-abdominal',
]

function renderBuilder(
  overrides: Partial<{
    disabled: boolean
  }> = {},
) {
  const onStart = vi.fn<(ids: readonly ExerciseId[]) => Promise<void>>()
  onStart.mockResolvedValue(undefined)

  render(
    <WorkoutBuilder
      catalog={catalog}
      phase={phase}
      onStart={onStart}
      disabled={overrides.disabled}
    />,
  )

  return { onStart }
}

function chooseEquipment(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function pressContinuar() {
  fireEvent.click(screen.getByRole('button', { name: 'Continuar →' }))
}

function chooseFullBody() {
  fireEvent.click(screen.getByRole('button', { name: 'Full Body (Cuerpo completo)' }))
}

function reachPlan() {
  chooseEquipment('Mancuernas')
  chooseEquipment('Peso corporal')
  chooseEquipment('Rueda abdominal')
  pressContinuar()
  chooseFullBody()
  pressContinuar()
}

function planList() {
  return screen.getByRole('list', { name: 'Ejercicios del entrenamiento' })
}

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
})

describe('WorkoutBuilder', () => {
  it('muestra los tres pasos y exige equipo antes de continuar', () => {
    renderBuilder()

    expect(screen.getByText('1 Equipo')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('2 Músculos')).not.toHaveAttribute('aria-current')
    expect(screen.getByText('3 Ejercicios')).not.toHaveAttribute('aria-current')

    expect(screen.getByRole('heading', { name: 'Equipo disponible' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Equipo disponible' })).toBeInTheDocument()

    const continuar = screen.getByRole('button', { name: 'Continuar →' })
    expect(continuar).toBeDisabled()
    expect(continuar).toHaveClass('min-h-[88px]')
    expect(
      screen.getByText('Selecciona al menos un equipo para continuar.'),
    ).toBeInTheDocument()

    chooseEquipment('Mancuernas')

    expect(continuar).toBeEnabled()
    expect(
      JSON.parse(localStorage.getItem(EQUIPMENT_STORAGE_KEY) ?? '[]'),
    ).toEqual(['dumbbell'])
  })

  it('permite combinar mancuernas con banco ajustable y lo persiste', () => {
    renderBuilder()

    chooseEquipment('Mancuernas')
    chooseEquipment('Banco ajustable')

    expect(screen.getByRole('button', { name: 'Banco ajustable' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      JSON.parse(localStorage.getItem(EQUIPMENT_STORAGE_KEY) ?? '[]'),
    ).toEqual(['dumbbell', 'bench'])
  })

  it('restaura el equipo guardado y persiste cada cambio', () => {
    saveEquipmentSelection(['dumbbell'])
    renderBuilder()

    expect(screen.getByRole('button', { name: 'Mancuernas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Continuar →' })).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Banda elástica (opcional)' }))

    expect(
      JSON.parse(localStorage.getItem(EQUIPMENT_STORAGE_KEY) ?? '[]'),
    ).toEqual(['dumbbell', 'band'])

    fireEvent.click(screen.getByRole('button', { name: 'Mancuernas' }))

    expect(
      JSON.parse(localStorage.getItem(EQUIPMENT_STORAGE_KEY) ?? '[]'),
    ).toEqual(['band'])
  })

  it('permite alternar los ocho grupos musculares con Full Body', () => {
    renderBuilder()
    chooseEquipment('Mancuernas')
    pressContinuar()

    expect(screen.getByText('2 Músculos')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByRole('button', { name: 'Continuar →' })).toBeDisabled()

    chooseFullBody()

    expect(screen.getByRole('button', { name: 'Full Body (Cuerpo completo)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByText('8 seleccionados')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar →' })).toBeEnabled()

    chooseFullBody()

    expect(screen.getByRole('button', { name: 'Full Body (Cuerpo completo)' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByText('0 seleccionados')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar →' })).toBeDisabled()
  })

  it('genera un plan balanceado de 5 a 7 ejercicios y muestra fase, descanso y objetivos', () => {
    renderBuilder()
    reachPlan()

    expect(screen.getByText('3 Ejercicios')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByRole('heading', { name: 'Ejercicios' })).toBeInTheDocument()
    expect(screen.getByText('6 de 10 ejercicios')).toBeInTheDocument()
    expect(screen.getByText('Descanso 90 s entre series')).toBeInTheDocument()

    const items = within(planList()).getAllByRole('listitem')
    expect(items.length).toBeGreaterThanOrEqual(5)
    expect(items.length).toBeLessThanOrEqual(7)
    expect(items).toHaveLength(INITIAL_PLAN.length)

    const sentadilla = screen.getByText('Sentadilla Goblet')
    expect(sentadilla).toBeInTheDocument()
    expect(screen.getByText('Cuádriceps')).toBeInTheDocument()
    expect(
      screen.getByText(formatTarget(targetFor('sentadilla-goblet'))),
    ).toBeInTheDocument()
    expect(screen.getAllByText('2 series')).toHaveLength(INITIAL_PLAN.length)
    expect(
      screen.getByText(formatTarget(targetFor('plancha-core'))),
    ).toBeInTheDocument()
  })

  it('guarda la rutina como favorita desde el paso 3', () => {
    renderBuilder()
    reachPlan()

    fireEvent.click(
      screen.getByRole('button', { name: 'Guardar como favorita' }),
    )
    fireEvent.change(screen.getByLabelText('Nombre de la rutina'), {
      target: { value: 'Mi rutina' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rutina' }))

    expect(screen.getByText('Rutina guardada.')).toBeInTheDocument()
    expect(localStorage.getItem(SAVED_WORKOUTS_STORAGE_KEY)).not.toBeNull()
    expect(loadSavedWorkouts()).toHaveLength(1)
    expect(loadSavedWorkouts()[0]!.name).toBe('Mi rutina')
  })

  it('navega hacia atrás conservando equipo y músculos', () => {
    renderBuilder()
    reachPlan()

    fireEvent.click(screen.getByRole('button', { name: '← Anterior' }))
    expect(screen.getByText('2 Músculos')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('8 seleccionados')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '← Anterior' }))
    expect(screen.getByText('1 Equipo')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByRole('button', { name: 'Mancuernas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('explica el estado insuficiente y no avanza sin cinco ejercicios compatibles', () => {
    renderBuilder()
    chooseEquipment('Rueda abdominal')
    pressContinuar()
    chooseFullBody()
    pressContinuar()

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('No hay suficientes ejercicios compatibles')
    expect(alert).toHaveTextContent('solo hay 1 ejercicio')
    expect(screen.getByText('2 Músculos')).toHaveAttribute('aria-current', 'step')
    expect(
      screen.queryByRole('list', { name: 'Ejercicios del entrenamiento' }),
    ).not.toBeInTheDocument()
  })

  it('mueve ejercicios con controles accesibles y respeta los límites', async () => {
    const { onStart } = renderBuilder()
    reachPlan()

    const subirPrimero = screen.getByRole('button', { name: 'Subir Sentadilla Goblet' })
    const bajarUltimo = screen.getByRole('button', { name: 'Bajar Rueda abdominal' })
    expect(subirPrimero).toBeDisabled()
    expect(bajarUltimo).toBeDisabled()
    expect(subirPrimero).toHaveClass('min-h-[48px]')

    fireEvent.click(screen.getByRole('button', { name: 'Bajar Sentadilla Goblet' }))
    expect(screen.getByRole('button', { name: 'Subir Sentadilla Goblet' })).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Empezar entrenamiento' }))

    await waitFor(() => expect(onStart).toHaveBeenCalledTimes(1))
    expect(onStart).toHaveBeenCalledWith([
      'remo-una-mano',
      'sentadilla-goblet',
      'press-suelo',
      'plancha-core',
      'calentamiento',
      'rueda-abdominal',
    ])
  })

  it('elimina ejercicios y bloquea el borrado al llegar al mínimo de tres', async () => {
    const { onStart } = renderBuilder()
    reachPlan()

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Sentadilla Goblet' }))
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Remo a una mano' }))
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Press de suelo' }))

    const items = within(planList()).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(screen.getByText('3 de 10 ejercicios')).toBeInTheDocument()

    for (const button of within(planList()).getAllByRole('button', {
      name: /^Eliminar /,
    })) {
      expect(button).toBeDisabled()
    }

    fireEvent.click(screen.getByRole('button', { name: 'Empezar entrenamiento' }))

    await waitFor(() => expect(onStart).toHaveBeenCalledTimes(1))
    expect(onStart).toHaveBeenCalledWith([
      'plancha-core',
      'calentamiento',
      'rueda-abdominal',
    ])
  })

  it('solo ofrece sustitutos no usados del mismo músculo principal', async () => {
    const { onStart } = renderBuilder()
    reachPlan()

    // Cuádriceps solo tiene un ejercicio compatible en el fixture: sin alternativa.
    expect(screen.getByRole('button', { name: 'Cambiar Sentadilla Goblet' })).toBeDisabled()

    const changeButton = screen.getByRole('button', { name: 'Cambiar Press de suelo' })
    expect(changeButton).toBeEnabled()
    fireEvent.click(changeButton)

    expect(within(planList()).getAllByRole('listitem')).toHaveLength(6)
    expect(within(planList()).getByText('Flexiones en tabla')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Empezar entrenamiento' }))

    await waitFor(() => expect(onStart).toHaveBeenCalledTimes(1))
    expect(onStart).toHaveBeenCalledWith([
      'sentadilla-goblet',
      'remo-una-mano',
      'flexiones-tabla',
      'plancha-core',
      'calentamiento',
      'rueda-abdominal',
    ])
  })

  it('añade ejercicios compatibles no usados y se desactiva al no quedar opciones', () => {
    renderBuilder()
    reachPlan()

    const add = screen.getByRole('combobox', { name: 'Añadir ejercicio compatible' })
    expect(
      within(add).queryByRole('option', { name: 'Press de suelo' }),
    ).toBeNull()
    expect(
      within(add).getByRole('option', { name: 'Flexiones en tabla' }),
    ).toBeInTheDocument()

    fireEvent.change(add, { target: { value: 'flexiones-tabla' } })

    expect(within(planList()).getAllByRole('listitem')).toHaveLength(7)
    expect(screen.getByText('7 de 10 ejercicios')).toBeInTheDocument()
    expect(add).toBeDisabled()
  })

  it('bloquea la incorporación al alcanzar diez ejercicios', () => {
    const extras: ExerciseDefinition[] = [
      {
        id: 'flexion-inclinada',
        impact: 'low',
        name: 'Flexión inclinada',
        hint: 'Manos elevadas',
        icon: Hand,
        primaryMuscle: 'chest',
        secondaryMuscles: [],
        equipmentOptions: [['bodyweight']],
        targetsByPhase: repsTargets(8),
      },
      {
        id: 'apertura-banda',
        impact: 'low',
        name: 'Apertura con banda',
        hint: 'Separa la banda',
        icon: Activity,
        primaryMuscle: 'shoulders',
        secondaryMuscles: [],
        equipmentOptions: [['band']],
        targetsByPhase: repsTargets(10),
      },
      {
        id: 'curl-biceps',
        impact: 'low',
        name: 'Curl de bíceps',
        hint: 'Codos junto al torso',
        icon: Dumbbell,
        primaryMuscle: 'biceps',
        secondaryMuscles: [],
        equipmentOptions: [['dumbbell']],
        targetsByPhase: repsTargets(10),
      },
      {
        id: 'extension-triceps',
        impact: 'low',
        name: 'Extensión de tríceps',
        hint: 'Extiende los codos',
        icon: ArrowDownUp,
        primaryMuscle: 'triceps',
        secondaryMuscles: [],
        equipmentOptions: [['dumbbell']],
        targetsByPhase: repsTargets(10),
      },
      {
        id: 'puente-gluteo',
        impact: 'low',
        name: 'Puente de glúteo',
        hint: 'Eleva la cadera',
        icon: Activity,
        primaryMuscle: 'hamstrings-glutes',
        secondaryMuscles: [],
        equipmentOptions: [['bodyweight']],
        targetsByPhase: repsTargets(12),
      },
      {
        id: 'sentadilla',
        impact: 'low',
        name: 'Sentadilla',
        hint: 'Baja con control',
        icon: Activity,
        primaryMuscle: 'quadriceps',
        secondaryMuscles: [],
        equipmentOptions: [['bodyweight']],
        targetsByPhase: repsTargets(12),
      },
    ]

    const onStart = vi.fn<(ids: readonly ExerciseId[]) => Promise<void>>()
    onStart.mockResolvedValue(undefined)
    render(
      <WorkoutBuilder
        catalog={[...catalog, ...extras]}
        phase={phase}
        onStart={onStart}
      />,
    )

    chooseEquipment('Mancuernas')
    chooseEquipment('Peso corporal')
    chooseEquipment('Rueda abdominal')
    chooseEquipment('Banda elástica (opcional)')
    pressContinuar()
    chooseFullBody()
    pressContinuar()

    for (let index = 0; index < 4; index += 1) {
      const add = screen.getByRole('combobox', { name: 'Añadir ejercicio compatible' })
      const next = within(add)
        .getAllByRole('option')
        .find((option) => option.getAttribute('value') !== '')
      expect(next).toBeDefined()
      fireEvent.change(add, { target: { value: next!.getAttribute('value') } })
    }

    expect(screen.getByText('10 de 10 ejercicios')).toBeInTheDocument()
    const add = screen.getByRole('combobox', { name: 'Añadir ejercicio compatible' })
    expect(add).toBeDisabled()
    expect(
      within(add).getByRole('option', { name: 'Máximo de 10 ejercicios alcanzado' }),
    ).toBeInTheDocument()
  })

  it('abre la técnica al tocar la miniatura animada de cada ejercicio', () => {
    renderBuilder()
    reachPlan()

    fireEvent.click(
      screen.getByRole('button', { name: 'Ver técnica de Sentadilla Goblet' }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Técnica: Sentadilla Goblet' })
    expect(dialog).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Reproducir video' }),
    ).toBeInTheDocument()
    expect(document.querySelector('iframe')).toBeNull()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('deshabilita Empezar cuando la prop disabled está activa', () => {
    renderBuilder({ disabled: true })
    reachPlan()

    const start = screen.getByRole('button', { name: 'Empezar entrenamiento' })
    expect(start).toBeDisabled()
    expect(start).toHaveClass('min-h-[88px]')
  })

  it('no muestra Empezar antes de tener un plan', () => {
    renderBuilder()

    expect(screen.queryByRole('button', { name: 'Empezar entrenamiento' })).not.toBeInTheDocument()

    chooseEquipment('Mancuernas')
    pressContinuar()

    expect(screen.queryByRole('button', { name: 'Empezar entrenamiento' })).not.toBeInTheDocument()
  })

  it('muestra selector de impacto preseleccionado con la recomendación', () => {
    render(
      <WorkoutBuilder
        catalog={catalog}
        phase={phase}
        onStart={vi.fn(async () => {})}
        recommendedImpact="low"
      />,
    )

    reachPlan()

    const group = screen.getByRole('group', { name: 'Nivel de impacto' })
    expect(within(group).getByRole('button', { name: 'Bajo impacto' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(group).getByRole('button', { name: 'Impacto medio' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText(/Recomendado según tu perfil: Bajo impacto/)).toBeInTheDocument()
  })

  it('respeta el techo de impacto al añadir y cambiar ejercicios', () => {
    const extraChest: ExerciseDefinition = {
      id: 'flexion-inclinada',
      name: 'Flexión inclinada',
      hint: 'Manos elevadas',
      icon: Hand,
      primaryMuscle: 'chest',
      secondaryMuscles: [],
      equipmentOptions: [['bodyweight']],
      impact: 'moderate',
      targetsByPhase: repsTargets(8),
    }
    const impactCatalog = [...catalog, extraChest].map((e) => ({
      ...e,
      impact:
        e.id === 'flexion-inclinada' ? 'moderate'
        : e.id === 'rueda-abdominal' ? 'moderate'
        : 'low',
    })) as ExerciseDefinition[]

    render(
      <WorkoutBuilder
        catalog={impactCatalog}
        phase={phase}
        onStart={vi.fn(async () => {})}
        recommendedImpact="low"
      />,
    )

    chooseEquipment('Mancuernas')
    chooseEquipment('Peso corporal')
    chooseEquipment('Rueda abdominal')
    pressContinuar()
    chooseFullBody()
    pressContinuar()

    // low ceiling: moderate alternatives must not be offered
    const add = screen.getByRole('combobox', { name: 'Añadir ejercicio compatible' })
    expect(within(add).queryByRole('option', { name: 'Flexión inclinada' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Cambiar Press de suelo' })).toBeDisabled()

    // switch to moderate makes moderate option available
    fireEvent.click(screen.getByRole('button', { name: 'Impacto medio' }))
    const add2 = screen.getByRole('combobox', { name: 'Añadir ejercicio compatible' })
    expect(within(add2).getByRole('option', { name: 'Flexión inclinada' })).toBeInTheDocument()
  })

  it('al cambiar a bajo impacto recalcula y elimina ejercicios por encima del techo', () => {
    const impactCatalog = catalog.map((e) => ({
      ...e,
      impact: e.id === 'flexiones-tabla' || e.id === 'rueda-abdominal' ? 'moderate' : 'low',
    })) as typeof catalog

    render(
      <WorkoutBuilder
        catalog={impactCatalog}
        phase={phase}
        onStart={vi.fn(async () => {})}
        recommendedImpact="moderate"
      />,
    )

    chooseEquipment('Mancuernas')
    chooseEquipment('Peso corporal')
    chooseEquipment('Rueda abdominal')
    pressContinuar()
    chooseFullBody()
    pressContinuar()

    expect(within(planList()).getByText('Rueda abdominal')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Bajo impacto' }))

    expect(within(planList()).queryByText('Rueda abdominal')).not.toBeInTheDocument()
    expect(within(planList()).queryByText('Flexiones en tabla')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    const group = screen.getByRole('group', { name: 'Nivel de impacto' })
    expect(within(group).getByRole('button', { name: 'Bajo impacto' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('muestra aviso y no cambia el nivel cuando el techo no deja 5 ejercicios', () => {
    // make only 4 low items eligible
    const impactCatalog = catalog.map((e) => ({
      ...e,
      impact:
        e.id === 'sentadilla-goblet' ? 'low'
        : e.id === 'remo-una-mano' ? 'low'
        : e.id === 'press-suelo' ? 'low'
        : e.id === 'plancha-core' ? 'low'
        : 'moderate',
    })) as typeof catalog

    render(
      <WorkoutBuilder
        catalog={impactCatalog}
        phase={phase}
        onStart={vi.fn(async () => {})}
        recommendedImpact="moderate"
      />,
    )

    chooseEquipment('Mancuernas')
    chooseEquipment('Peso corporal')
    chooseEquipment('Rueda abdominal')
    pressContinuar()
    chooseFullBody()
    pressContinuar()

    fireEvent.click(screen.getByRole('button', { name: 'Bajo impacto' }))

    expect(screen.getByRole('alert')).toHaveTextContent('No hay suficientes ejercicios compatibles')
    const group = screen.getByRole('group', { name: 'Nivel de impacto' })
    expect(within(group).getByRole('button', { name: 'Impacto medio' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('actualiza el nivel preseleccionado cuando cambia la recomendación del perfil', () => {
    const onStart = vi.fn<(ids: readonly ExerciseId[]) => Promise<void>>()
    onStart.mockResolvedValue(undefined)

    const { rerender } = render(
      <WorkoutBuilder
        catalog={catalog}
        phase={phase}
        onStart={onStart}
        recommendedImpact="moderate"
      />,
    )

    reachPlan()
    expect(within(planList()).getByText('Rueda abdominal')).toBeInTheDocument()

    rerender(
      <WorkoutBuilder
        catalog={catalog}
        phase={phase}
        onStart={onStart}
        recommendedImpact="low"
      />,
    )

    const group = screen.getByRole('group', { name: 'Nivel de impacto' })
    expect(within(group).getByRole('button', { name: 'Bajo impacto' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(planList()).queryByText('Rueda abdominal')).not.toBeInTheDocument()
    expect(within(planList()).queryByText('Flexiones en tabla')).not.toBeInTheDocument()
  })
})
