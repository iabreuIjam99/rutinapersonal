import type { LucideIcon } from 'lucide-react'

export type BaseExerciseId =
  | 'calentamiento'
  | 'sentadilla-goblet'
  | 'remo-una-mano'
  | 'press-suelo'
  | 'flexiones-tabla'
  | 'plancha-core'
  | 'rueda-abdominal'

export type ExerciseId =
  | BaseExerciseId
  | 'flexion-inclinada'
  | 'flexion-abierta'
  | 'remo-inclinado'
  | 'remo-kettlebell'
  | 'superman'
  | 'press-militar'
  | 'elevacion-lateral'
  | 'elevacion-escapular'
  | 'rotacion-externa'
  | 'apertura-banda'
  | 'curl-biceps'
  | 'curl-martillo'
  | 'curl-alterno'
  | 'flexion-cerrada'
  | 'extension-triceps'
  | 'patada-triceps'
  | 'extension-triceps-tumbado'
  | 'cocoon'
  | 'bicho-muerto'
  | 'crunch-inverso'
  | 'bicicleta'
  | 'giro-ruso'
  | 'inclinacion-lateral'
  | 'sentadilla'
  | 'sentadilla-mancuernas'
  | 'zancadas'
  | 'sentadilla-bulgara'
  | 'subida-rodilla'
  | 'peso-muerto-rumano'
  | 'puente-una-pierna'
  | 'puente-gluteo'
  | 'extension-cadera-banda'
  | 'buenos-dias-banda'
  | 'press-inclinado-banco'
  | 'remo-una-mano-banco'
  | 'press-hombros-sentado-banco'
  | 'curl-predicador-banco'
  | 'extension-triceps-sentado-banco'
  | 'sentadilla-banco-copa'

export type PhaseId = 'adaptacion' | 'progresion' | 'intensidad'
export type WorkoutKind = 'base' | 'builder' | 'program'
export type ImpactLevel = 'low' | 'moderate' | 'high'
export type ExerciseMediaKind = 'frames' | 'diagram' | 'svg'

export type EquipmentId =
  | 'bodyweight'
  | 'dumbbell'
  | 'kettlebell'
  | 'pushup-board'
  | 'ab-roller'
  | 'bench'
  | 'barbell'
  | 'band'

export type MuscleId =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'quadriceps'
  | 'hamstrings-glutes'

export const FULL_BODY_MUSCLES: readonly MuscleId[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'core',
  'quadriceps',
  'hamstrings-glutes',
]

export type ExerciseTarget =
  | { kind: 'reps'; sets: number; reps: number }
  | { kind: 'time'; sets: number; seconds: number }

export interface BuilderExercise {
  id: ExerciseId
  primaryMuscle: MuscleId
  equipmentOptions: readonly (readonly EquipmentId[])[]
  builderEligible?: boolean
  impact?: ImpactLevel
}

export interface Exercise {
  id: ExerciseId
  name: string
  hint: string
  icon: LucideIcon
}

export interface ExerciseDefinition extends Exercise, BuilderExercise {
  secondaryMuscles: readonly MuscleId[]
  targetsByPhase: Record<PhaseId, ExerciseTarget>
  datasetId?: string
  media?: ExerciseMediaKind
  diagramFile?: string
  impact: ImpactLevel
}

export interface Phase {
  id: PhaseId
  order: 0 | 1 | 2
  label: string
  tagline: string
  restSeconds: number
}

export const SESSIONS_PER_PHASE = 8

export const BASE_ROUTINE_IDS: readonly BaseExerciseId[] = [
  'calentamiento',
  'sentadilla-goblet',
  'remo-una-mano',
  'press-suelo',
  'flexiones-tabla',
  'plancha-core',
  'rueda-abdominal',
]

export const PHASES: readonly Phase[] = [
  {
    id: 'adaptacion',
    order: 0,
    label: 'Adaptación',
    tagline: 'Aprende la técnica con equipo',
    restSeconds: 90,
  },
  {
    id: 'progresion',
    order: 1,
    label: 'Progresión',
    tagline: 'Más series, misma calidad',
    restSeconds: 75,
  },
  {
    id: 'intensidad',
    order: 2,
    label: 'Intensidad',
    tagline: 'Consolida fuerza y control',
    restSeconds: 60,
  },
]
