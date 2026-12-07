import {
  Activity,
  ArrowDownUp,
  Disc3,
  Dumbbell,
  Hand,
  MoveDownRight,
  Timer,
  type LucideIcon,
} from 'lucide-react'

export type ExerciseId =
  | 'calentamiento'
  | 'sentadilla-goblet'
  | 'remo-una-mano'
  | 'press-suelo'
  | 'flexiones-tabla'
  | 'plancha-core'
  | 'rueda-abdominal'

export type PhaseId = 'adaptacion' | 'progresion' | 'intensidad'

export type ExerciseTarget =
  | { kind: 'reps'; sets: number; reps: number }
  | { kind: 'time'; sets: number; seconds: number }

export interface Exercise {
  id: ExerciseId
  name: string
  hint: string
  icon: LucideIcon
}

export interface Phase {
  id: PhaseId
  order: 0 | 1 | 2
  label: string
  tagline: string
  restSeconds: number
  targets: Record<ExerciseId, ExerciseTarget>
}

export const SESSIONS_PER_PHASE = 8

export const EXERCISES: readonly Exercise[] = [
  {
    id: 'calentamiento',
    name: 'Calentamiento (hombros, cadera, rodillas)',
    hint: 'Movilidad de hombros, cadera y rodillas antes de cargar',
    icon: Activity,
  },
  {
    id: 'sentadilla-goblet',
    name: 'Sentadilla Goblet (mancuerna/kettlebell)',
    hint: 'Peso frente al pecho, rodillas hacia fuera, baja hasta paralelo',
    icon: Dumbbell,
  },
  {
    id: 'remo-una-mano',
    name: 'Remo a una mano (por lado)',
    hint: 'Apoya una mano, tira del peso hacia la cadera sin rotar el torso',
    icon: MoveDownRight,
  },
  {
    id: 'press-suelo',
    name: 'Press de suelo (mancuernas)',
    hint: 'Mancuernas sobre el pecho, codos a 45 grados, empuja sin arquear',
    icon: ArrowDownUp,
  },
  {
    id: 'flexiones-tabla',
    name: 'Flexiones en tabla (rodillas/inclinadas)',
    hint: 'Cuerpo en línea, rodillas o manos elevadas si hace falta',
    icon: Hand,
  },
  {
    id: 'plancha-core',
    name: 'Plancha de core',
    hint: 'Codos bajo los hombros, cuerpo recto, contrae el abdomen',
    icon: Timer,
  },
  {
    id: 'rueda-abdominal',
    name: 'Rueda abdominal (rango corto)',
    hint: 'Rango corto, rueda sin arquear la espalda, vuelve con el core',
    icon: Disc3,
  },
]

export const PHASES: readonly Phase[] = [
  {
    id: 'adaptacion',
    order: 0,
    label: 'Adaptación',
    tagline: 'Aprende la técnica con equipo',
    restSeconds: 90,
    targets: {
      calentamiento: { kind: 'reps', sets: 1, reps: 10 },
      'sentadilla-goblet': { kind: 'reps', sets: 2, reps: 8 },
      'remo-una-mano': { kind: 'reps', sets: 2, reps: 8 },
      'press-suelo': { kind: 'reps', sets: 2, reps: 8 },
      'flexiones-tabla': { kind: 'reps', sets: 2, reps: 6 },
      'plancha-core': { kind: 'time', sets: 2, seconds: 20 },
      'rueda-abdominal': { kind: 'reps', sets: 2, reps: 5 },
    },
  },
  {
    id: 'progresion',
    order: 1,
    label: 'Progresión',
    tagline: 'Más series, misma calidad',
    restSeconds: 75,
    targets: {
      calentamiento: { kind: 'reps', sets: 1, reps: 10 },
      'sentadilla-goblet': { kind: 'reps', sets: 3, reps: 10 },
      'remo-una-mano': { kind: 'reps', sets: 3, reps: 10 },
      'press-suelo': { kind: 'reps', sets: 3, reps: 10 },
      'flexiones-tabla': { kind: 'reps', sets: 3, reps: 8 },
      'plancha-core': { kind: 'time', sets: 3, seconds: 30 },
      'rueda-abdominal': { kind: 'reps', sets: 3, reps: 6 },
    },
  },
  {
    id: 'intensidad',
    order: 2,
    label: 'Intensidad',
    tagline: 'Consolida fuerza y control',
    restSeconds: 60,
    targets: {
      calentamiento: { kind: 'reps', sets: 1, reps: 10 },
      'sentadilla-goblet': { kind: 'reps', sets: 3, reps: 12 },
      'remo-una-mano': { kind: 'reps', sets: 3, reps: 12 },
      'press-suelo': { kind: 'reps', sets: 3, reps: 12 },
      'flexiones-tabla': { kind: 'reps', sets: 3, reps: 10 },
      'plancha-core': { kind: 'time', sets: 3, seconds: 45 },
      'rueda-abdominal': { kind: 'reps', sets: 3, reps: 8 },
    },
  },
]
