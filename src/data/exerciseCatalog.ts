import {
  Activity,
  ArrowDownUp,
  Disc3,
  Dumbbell,
  Footprints,
  Hand,
  MoveDownRight,
  RotateCw,
  Timer,
} from 'lucide-react'
import type {
  EquipmentId,
  ExerciseDefinition,
  ExerciseId,
  ExerciseTarget,
  BaseExerciseId,
  MuscleId,
  PhaseId,
} from './routine'

const standardReps: Record<PhaseId, ExerciseTarget> = {
  adaptacion: { kind: 'reps', sets: 2, reps: 8 },
  progresion: { kind: 'reps', sets: 3, reps: 10 },
  intensidad: { kind: 'reps', sets: 3, reps: 12 },
}

const coreReps: Record<PhaseId, ExerciseTarget> = {
  adaptacion: { kind: 'reps', sets: 2, reps: 10 },
  progresion: { kind: 'reps', sets: 3, reps: 12 },
  intensidad: { kind: 'reps', sets: 3, reps: 15 },
}

const baseTargets: Record<BaseExerciseId, Record<PhaseId, ExerciseTarget>> = {
  calentamiento: {
    adaptacion: { kind: 'reps', sets: 1, reps: 10 },
    progresion: { kind: 'reps', sets: 1, reps: 10 },
    intensidad: { kind: 'reps', sets: 1, reps: 10 },
  },
  'sentadilla-goblet': {
    adaptacion: { kind: 'reps', sets: 2, reps: 8 },
    progresion: { kind: 'reps', sets: 3, reps: 10 },
    intensidad: { kind: 'reps', sets: 3, reps: 12 },
  },
  'remo-una-mano': {
    adaptacion: { kind: 'reps', sets: 2, reps: 8 },
    progresion: { kind: 'reps', sets: 3, reps: 10 },
    intensidad: { kind: 'reps', sets: 3, reps: 12 },
  },
  'press-suelo': {
    adaptacion: { kind: 'reps', sets: 2, reps: 8 },
    progresion: { kind: 'reps', sets: 3, reps: 10 },
    intensidad: { kind: 'reps', sets: 3, reps: 12 },
  },
  'flexiones-tabla': {
    adaptacion: { kind: 'reps', sets: 2, reps: 6 },
    progresion: { kind: 'reps', sets: 3, reps: 8 },
    intensidad: { kind: 'reps', sets: 3, reps: 10 },
  },
  'plancha-core': {
    adaptacion: { kind: 'time', sets: 2, seconds: 20 },
    progresion: { kind: 'time', sets: 3, seconds: 30 },
    intensidad: { kind: 'time', sets: 3, seconds: 45 },
  },
  'rueda-abdominal': {
    adaptacion: { kind: 'reps', sets: 2, reps: 5 },
    progresion: { kind: 'reps', sets: 3, reps: 6 },
    intensidad: { kind: 'reps', sets: 3, reps: 8 },
  },
}

interface ExerciseInput {
  id: ExerciseId
  name: string
  hint: string
  primaryMuscle: MuscleId
  secondaryMuscles?: readonly MuscleId[]
  equipmentOptions: readonly (readonly EquipmentId[])[]
  datasetId?: string
  targetsByPhase?: Record<PhaseId, ExerciseTarget>
  builderEligible?: boolean
  icon?: ExerciseDefinition['icon']
}

function exercise(input: ExerciseInput): ExerciseDefinition {
  const targetsByPhase =
    input.targetsByPhase ??
    (input.primaryMuscle === 'core' ? coreReps : standardReps)

  return {
    id: input.id,
    name: input.name,
    hint: input.hint,
    icon: input.icon ?? Dumbbell,
    primaryMuscle: input.primaryMuscle,
    secondaryMuscles: input.secondaryMuscles ?? [],
    equipmentOptions: input.equipmentOptions,
    targetsByPhase,
    ...(input.datasetId ? { datasetId: input.datasetId } : {}),
    ...(input.builderEligible === false ? { builderEligible: false } : {}),
  }
}

const bodyweight: readonly (readonly EquipmentId[])[] = [['bodyweight']]
const dumbbell: readonly (readonly EquipmentId[])[] = [['dumbbell']]
const kettlebell: readonly (readonly EquipmentId[])[] = [['kettlebell']]
const band: readonly (readonly EquipmentId[])[] = [['band']]

export const EXERCISE_CATALOG: readonly ExerciseDefinition[] = [
  exercise({
    id: 'calentamiento',
    name: 'Calentamiento (hombros, cadera, rodillas)',
    hint: 'Movilidad de hombros, cadera y rodillas antes de cargar',
    primaryMuscle: 'shoulders',
    equipmentOptions: bodyweight,
    targetsByPhase: baseTargets.calentamiento,
    builderEligible: false,
    icon: Activity,
  }),
  exercise({
    id: 'sentadilla-goblet',
    name: 'Sentadilla Goblet (mancuerna/kettlebell)',
    hint: 'Peso frente al pecho, rodillas hacia fuera, baja hasta paralelo',
    primaryMuscle: 'quadriceps',
    secondaryMuscles: ['hamstrings-glutes'],
    equipmentOptions: [['dumbbell'], ['kettlebell']],
    datasetId: 'Goblet_Squat',
    targetsByPhase: baseTargets['sentadilla-goblet'],
    icon: Dumbbell,
  }),
  exercise({
    id: 'remo-una-mano',
    name: 'Remo a una mano (por lado)',
    hint: 'Apoya una mano, tira del peso hacia la cadera sin rotar el torso',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'shoulders'],
    equipmentOptions: [['dumbbell'], ['kettlebell']],
    datasetId: 'One-Arm_Dumbbell_Row',
    targetsByPhase: baseTargets['remo-una-mano'],
    icon: MoveDownRight,
  }),
  exercise({
    id: 'press-suelo',
    name: 'Press de suelo (mancuernas)',
    hint: 'Mancuernas sobre el pecho, codos a 45 grados, empuja sin arquear',
    primaryMuscle: 'chest',
    secondaryMuscles: ['triceps', 'shoulders'],
    equipmentOptions: dumbbell,
    datasetId: 'Dumbbell_Floor_Press',
    targetsByPhase: baseTargets['press-suelo'],
    icon: ArrowDownUp,
  }),
  exercise({
    id: 'flexiones-tabla',
    name: 'Flexiones en tabla (rodillas/inclinadas)',
    hint: 'Cuerpo en línea, rodillas o manos elevadas si hace falta',
    primaryMuscle: 'chest',
    secondaryMuscles: ['shoulders', 'triceps'],
    equipmentOptions: bodyweight,
    datasetId: 'Pushups',
    targetsByPhase: baseTargets['flexiones-tabla'],
    icon: Hand,
  }),
  exercise({
    id: 'plancha-core',
    name: 'Plancha de core',
    hint: 'Codos bajo los hombros, cuerpo recto, contrae el abdomen',
    primaryMuscle: 'core',
    equipmentOptions: bodyweight,
    datasetId: 'Plank',
    targetsByPhase: baseTargets['plancha-core'],
    icon: Timer,
  }),
  exercise({
    id: 'rueda-abdominal',
    name: 'Rueda abdominal (rango corto)',
    hint: 'Rango corto, rueda sin arquear la espalda, vuelve con el core',
    primaryMuscle: 'core',
    secondaryMuscles: ['shoulders'],
    equipmentOptions: [['ab-roller']],
    datasetId: 'Ab_Roller',
    targetsByPhase: baseTargets['rueda-abdominal'],
    icon: Disc3,
  }),

  exercise({
    id: 'flexion-inclinada',
    name: 'Flexión inclinada',
    hint: 'Apoya las manos en una silla o sofá estable; baja con control y mantén el cuerpo alineado.',
    primaryMuscle: 'chest',
    secondaryMuscles: ['shoulders', 'triceps'],
    equipmentOptions: bodyweight,
    datasetId: 'Incline_Push-Up',
    icon: Hand,
  }),
  exercise({
    id: 'flexion-abierta',
    name: 'Flexión abierta',
    hint: 'Separa las manos algo más que los hombros y mantén el abdomen firme.',
    primaryMuscle: 'chest',
    secondaryMuscles: ['core', 'shoulders', 'triceps'],
    equipmentOptions: bodyweight,
    datasetId: 'Push-Up_Wide',
    icon: Hand,
  }),
  exercise({
    id: 'remo-inclinado',
    name: 'Remo inclinado con mancuernas',
    hint: 'Inclina la cadera con espalda neutra y lleva los codos hacia atrás.',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'shoulders'],
    equipmentOptions: dumbbell,
    datasetId: 'Bent_Over_Two-Dumbbell_Row',
    icon: MoveDownRight,
  }),
  exercise({
    id: 'remo-kettlebell',
    name: 'Remo con kettlebell',
    hint: 'Apóyate en una silla estable; rema sin girar el tronco.',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps'],
    equipmentOptions: kettlebell,
    datasetId: 'One-Arm_Kettlebell_Row',
    icon: MoveDownRight,
  }),
  exercise({
    id: 'superman',
    name: 'Extensión de espalda tumbado',
    hint: 'Tumbado boca abajo, eleva suavemente brazos y piernas sin forzar la zona lumbar.',
    primaryMuscle: 'back',
    secondaryMuscles: ['hamstrings-glutes'],
    equipmentOptions: bodyweight,
    datasetId: 'Superman',
    icon: Activity,
  }),
  exercise({
    id: 'press-militar',
    name: 'Press militar de pie',
    hint: 'Empuja las mancuernas sobre la cabeza sin arquear la espalda.',
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['triceps'],
    equipmentOptions: dumbbell,
    datasetId: 'Standing_Dumbbell_Press',
    icon: ArrowDownUp,
  }),
  exercise({
    id: 'elevacion-lateral',
    name: 'Elevación lateral',
    hint: 'Eleva las mancuernas hasta la altura de los hombros con poco peso y control.',
    primaryMuscle: 'shoulders',
    equipmentOptions: dumbbell,
    datasetId: 'Side_Lateral_Raise',
    icon: Dumbbell,
  }),
  exercise({
    id: 'elevacion-escapular',
    name: 'Elevación escapular',
    hint: 'Eleva las mancuernas en diagonal al frente, sin encoger los hombros.',
    primaryMuscle: 'shoulders',
    equipmentOptions: dumbbell,
    datasetId: 'Dumbbell_Scaption',
    icon: Dumbbell,
  }),
  exercise({
    id: 'rotacion-externa',
    name: 'Rotación externa de hombro',
    hint: 'Tumbado de lado, rota el antebrazo hacia arriba con el codo pegado al cuerpo.',
    primaryMuscle: 'shoulders',
    equipmentOptions: dumbbell,
    datasetId: 'External_Rotation',
    icon: RotateCw,
  }),
  exercise({
    id: 'apertura-banda',
    name: 'Apertura con banda',
    hint: 'Sujeta la banda al frente y sepárala manteniendo los hombros bajos.',
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['back'],
    equipmentOptions: band,
    datasetId: 'Band_Pull_Apart',
    icon: Activity,
  }),
  exercise({
    id: 'curl-biceps',
    name: 'Curl de bíceps',
    hint: 'Mantén los codos junto al torso y sube las mancuernas sin balancearte.',
    primaryMuscle: 'biceps',
    equipmentOptions: dumbbell,
    datasetId: 'Dumbbell_Bicep_Curl',
    icon: Dumbbell,
  }),
  exercise({
    id: 'curl-martillo',
    name: 'Curl martillo',
    hint: 'Mantén las palmas enfrentadas y controla la bajada.',
    primaryMuscle: 'biceps',
    equipmentOptions: dumbbell,
    datasetId: 'Hammer_Curls',
    icon: Dumbbell,
  }),
  exercise({
    id: 'curl-alterno',
    name: 'Curl alterno',
    hint: 'Alterna los brazos y evita impulsar el cuerpo.',
    primaryMuscle: 'biceps',
    equipmentOptions: dumbbell,
    datasetId: 'Dumbbell_Alternate_Bicep_Curl',
    icon: Dumbbell,
  }),
  exercise({
    id: 'flexion-cerrada',
    name: 'Flexión cerrada',
    hint: 'Acerca las manos; si molesta la muñeca o el codo, vuelve a una flexión normal.',
    primaryMuscle: 'triceps',
    secondaryMuscles: ['chest', 'shoulders'],
    equipmentOptions: bodyweight,
    datasetId: 'Push-Ups_-_Close_Triceps_Position',
    icon: Hand,
  }),
  exercise({
    id: 'extension-triceps',
    name: 'Extensión de tríceps de pie',
    hint: 'Sujeta una mancuerna con ambas manos y extiende los codos sin abrirlos.',
    primaryMuscle: 'triceps',
    equipmentOptions: dumbbell,
    datasetId: 'Standing_Dumbbell_Triceps_Extension',
    icon: ArrowDownUp,
  }),
  exercise({
    id: 'patada-triceps',
    name: 'Patada de tríceps',
    hint: 'Inclina el torso con espalda neutra y extiende el antebrazo sin mover el codo.',
    primaryMuscle: 'triceps',
    equipmentOptions: dumbbell,
    datasetId: 'Tricep_Dumbbell_Kickback',
    icon: ArrowDownUp,
  }),
  exercise({
    id: 'extension-triceps-tumbado',
    name: 'Extensión de tríceps tumbado',
    hint: 'Tumbado en el suelo, flexiona y extiende los codos con control.',
    primaryMuscle: 'triceps',
    secondaryMuscles: ['chest', 'shoulders'],
    equipmentOptions: dumbbell,
    datasetId: 'Lying_Dumbbell_Tricep_Extension',
    icon: ArrowDownUp,
  }),
  exercise({
    id: 'cocoon',
    name: 'Encogimiento recogido',
    hint: 'Tumbado boca arriba, acerca rodillas y torso con control; evita tirar del cuello.',
    primaryMuscle: 'core',
    equipmentOptions: bodyweight,
    datasetId: 'Cocoons',
    icon: Activity,
  }),
  exercise({
    id: 'bicho-muerto',
    name: 'Bicho muerto',
    hint: 'Alterna brazo y pierna contrarios manteniendo la zona lumbar estable.',
    primaryMuscle: 'core',
    equipmentOptions: bodyweight,
    datasetId: 'Dead_Bug',
    icon: Activity,
  }),
  exercise({
    id: 'crunch-inverso',
    name: 'Crunch inverso',
    hint: 'Acerca las rodillas al pecho sin balancearte ni tirar del cuello.',
    primaryMuscle: 'core',
    equipmentOptions: bodyweight,
    datasetId: 'Reverse_Crunch',
    icon: Activity,
  }),
  exercise({
    id: 'bicicleta',
    name: 'Bicicleta abdominal',
    hint: 'Alterna codo y rodilla contrarios lentamente, sin forzar el cuello.',
    primaryMuscle: 'core',
    equipmentOptions: bodyweight,
    datasetId: 'Air_Bike',
    icon: Activity,
  }),
  exercise({
    id: 'giro-ruso',
    name: 'Giro ruso',
    hint: 'Gira el tronco en rango corto y sin impulso; detente si molesta la zona lumbar.',
    primaryMuscle: 'core',
    secondaryMuscles: ['back'],
    equipmentOptions: bodyweight,
    datasetId: 'Russian_Twist',
    icon: RotateCw,
  }),
  exercise({
    id: 'inclinacion-lateral',
    name: 'Inclinación lateral con mancuerna',
    hint: 'Desliza la mancuerna por el muslo y evita inclinarte hacia delante.',
    primaryMuscle: 'core',
    equipmentOptions: dumbbell,
    datasetId: 'Dumbbell_Side_Bend',
    icon: Dumbbell,
  }),
  exercise({
    id: 'sentadilla',
    name: 'Sentadilla con peso corporal',
    hint: 'Baja hasta un rango cómodo y mantén el peso repartido en todo el pie.',
    primaryMuscle: 'quadriceps',
    secondaryMuscles: ['hamstrings-glutes'],
    equipmentOptions: bodyweight,
    datasetId: 'Bodyweight_Squat',
    icon: Activity,
  }),
  exercise({
    id: 'sentadilla-mancuernas',
    name: 'Sentadilla con mancuernas',
    hint: 'Sujeta las mancuernas a los lados y baja con control.',
    primaryMuscle: 'quadriceps',
    secondaryMuscles: ['hamstrings-glutes', 'back'],
    equipmentOptions: dumbbell,
    datasetId: 'Dumbbell_Squat',
    icon: Dumbbell,
  }),
  exercise({
    id: 'zancadas',
    name: 'Zancadas con mancuernas',
    hint: 'Da un paso cómodo y controla la bajada; usa apoyo si el equilibrio lo requiere.',
    primaryMuscle: 'quadriceps',
    secondaryMuscles: ['hamstrings-glutes'],
    equipmentOptions: dumbbell,
    datasetId: 'Dumbbell_Lunges',
    icon: Dumbbell,
  }),
  exercise({
    id: 'sentadilla-bulgara',
    name: 'Sentadilla búlgara',
    hint: 'Apoya el pie trasero en una superficie baja y estable; baja solo hasta un rango cómodo.',
    primaryMuscle: 'quadriceps',
    secondaryMuscles: ['hamstrings-glutes'],
    equipmentOptions: dumbbell,
    datasetId: 'Split_Squat_with_Dumbbells',
    icon: Dumbbell,
  }),
  exercise({
    id: 'subida-rodilla',
    name: 'Subida al escalón con rodilla',
    hint: 'Usa un escalón firme y bajo; sube sin impulso y mantén el equilibrio.',
    primaryMuscle: 'hamstrings-glutes',
    secondaryMuscles: ['quadriceps'],
    equipmentOptions: bodyweight,
    datasetId: 'Step-up_with_Knee_Raise',
    icon: Footprints,
  }),
  exercise({
    id: 'peso-muerto-rumano',
    name: 'Peso muerto rumano con mancuernas',
    hint: 'Lleva la cadera atrás, conserva la espalda neutra y acerca el peso a las piernas.',
    primaryMuscle: 'hamstrings-glutes',
    secondaryMuscles: ['back'],
    equipmentOptions: [['dumbbell'], ['barbell']],
    datasetId: 'Stiff-Legged_Dumbbell_Deadlift',
    icon: Dumbbell,
  }),
  exercise({
    id: 'puente-una-pierna',
    name: 'Puente de glúteo a una pierna',
    hint: 'Eleva la cadera sin arquear la espalda; cambia de lado por igual.',
    primaryMuscle: 'hamstrings-glutes',
    equipmentOptions: bodyweight,
    datasetId: 'Single_Leg_Glute_Bridge',
    icon: Activity,
  }),
  exercise({
    id: 'puente-gluteo',
    name: 'Puente de glúteo',
    hint: 'Empuja con los talones y eleva la cadera sin arquear la zona lumbar.',
    primaryMuscle: 'hamstrings-glutes',
    equipmentOptions: bodyweight,
    datasetId: 'Butt_Lift_Bridge',
    icon: Activity,
  }),
  exercise({
    id: 'extension-cadera-banda',
    name: 'Extensión de cadera con banda',
    hint: 'Ancla la banda de forma segura y extiende la cadera sin arquear la espalda.',
    primaryMuscle: 'hamstrings-glutes',
    equipmentOptions: band,
    datasetId: 'Hip_Extension_with_Bands',
    icon: Activity,
  }),
  exercise({
    id: 'buenos-dias-banda',
    name: 'Buenos días con banda',
    hint: 'Pisa la banda, llévala sobre los hombros y haz una bisagra de cadera controlada.',
    primaryMuscle: 'hamstrings-glutes',
    secondaryMuscles: ['back'],
    equipmentOptions: band,
    datasetId: 'Band_Good_Morning',
    icon: Activity,
  }),
]

export function getExercise(exerciseId: ExerciseId): ExerciseDefinition {
  const exercise = EXERCISE_CATALOG.find((item) => item.id === exerciseId)
  if (!exercise) throw new Error(`Unknown exercise ID: ${exerciseId}`)
  return exercise
}

export function exerciseTargetForPhase(
  exerciseId: ExerciseId,
  phaseId: PhaseId,
): ExerciseTarget {
  return getExercise(exerciseId).targetsByPhase[phaseId]
}
