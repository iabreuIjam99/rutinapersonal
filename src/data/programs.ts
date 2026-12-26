import type { EquipmentId, ExerciseId, ImpactLevel, PhaseId } from './routine'

export type ProgramLevel = 'Principiante' | 'Intermedio'

export type ProgramId =
  | 'cuerpo-completo-casa'
  | 'titan-core-espalda'
  | 'quema-metabolica-sin-saltos'
  | 'fuerza-total-mancuernas'
  | 'empuje-tren-superior'
  | 'principiante-banco-casa'

export interface ProgramSession {
  id: string
  title: string
  description: string
  exerciseIds: ExerciseId[]
}

export interface ProgramWeek {
  weekNumber: 1 | 2 | 3 | 4
  title: string
  summary: string
  sessions: ProgramSession[]
}

export interface TrainingProgram {
  id: ProgramId
  title: string
  tagline: string
  description: string
  level: ProgramLevel
  impact: ImpactLevel
  goal: string
  weeksCount: 4
  sessionsPerWeek: number
  estimatedMinutes: number
  equipment: EquipmentId[]
  weeks: ProgramWeek[]
}

export interface ProgramRef {
  programId: string
  sessionId: string
}

interface ProgramSessionTemplate {
  title: string
  description: string
  exerciseIds: ExerciseId[]
}

interface TrainingProgramSeed {
  id: ProgramId
  title: string
  tagline: string
  description: string
  level: ProgramLevel
  impact: ImpactLevel
  goal: string
  sessionsPerWeek: number
  estimatedMinutes: number
  equipment: EquipmentId[]
  sessionTemplates: readonly ProgramSessionTemplate[]
}

interface WeekTheme {
  title: string
  summary: string
}

const WEEK_THEMES: readonly WeekTheme[] = [
  { title: 'Arranque', summary: 'Aprende el patrón, respira y prioriza la técnica.' },
  { title: 'Consistencia', summary: 'Repite sin prisa; la constancia manda.' },
  { title: 'Progresión', summary: 'Suma series y controla cada repetición.' },
  { title: 'Cierre fuerte', summary: 'Consolida el trabajo y celebra el ciclo.' },
]

function makeProgram(seed: TrainingProgramSeed): TrainingProgram {
  const { sessionTemplates, ...metadata } = seed

  const weeks: ProgramWeek[] = WEEK_THEMES.map((theme, weekIndex) => {
    const weekNumber = (weekIndex + 1) as ProgramWeek['weekNumber']
    const sessions: ProgramSession[] = sessionTemplates.map((template, sessionIndex) => ({
      id: `w${weekNumber}-s${sessionIndex + 1}`,
      title: template.title,
      description: template.description,
      exerciseIds: [...template.exerciseIds],
    }))

    return {
      weekNumber,
      title: theme.title,
      summary: theme.summary,
      sessions,
    }
  })

  return {
    ...metadata,
    weeksCount: 4,
    weeks,
  }
}

export const PROGRAMS: readonly TrainingProgram[] = [
  makeProgram({
    id: 'cuerpo-completo-casa',
    title: 'Cuerpo Completo en Casa',
    tagline: 'Fuerza base sin equipamiento complicado.',
    description:
      'Un plan de tres días para mover todo el cuerpo en casa con mancuernas, kettlebell y peso corporal. Sesiones cortas y técnica cuidada para empezar con confianza.',
    level: 'Principiante',
    impact: 'low',
    goal: 'Crear una base de fuerza y movimiento con sesiones de 25 minutos.',
    sessionsPerWeek: 3,
    estimatedMinutes: 25,
    equipment: ['dumbbell', 'kettlebell', 'bodyweight'],
    sessionTemplates: [
      {
        title: 'Full body suave',
        description:
          'Un pase completo por los patrones básicos para activar todo el cuerpo sin prisa.',
        exerciseIds: [
          'calentamiento',
          'sentadilla-goblet',
          'remo-una-mano',
          'press-suelo',
          'puente-gluteo',
          'plancha-core',
          'bicho-muerto',
        ],
      },
      {
        title: 'Piernas y core',
        description:
          'Trabaja piernas y zona media con movimientos controlados y estables.',
        exerciseIds: [
          'calentamiento',
          'sentadilla',
          'puente-una-pierna',
          'superman',
          'cocoon',
          'plancha-core',
          'crunch-inverso',
        ],
      },
      {
        title: 'Tren superior',
        description:
          'Remo, press y brazos para cerrar la semana con hombros y espalda conscientes.',
        exerciseIds: [
          'calentamiento',
          'remo-una-mano',
          'press-suelo',
          'elevacion-lateral',
          'curl-biceps',
          'extension-triceps',
          'plancha-core',
        ],
      },
    ],
  }),
  makeProgram({
    id: 'titan-core-espalda',
    title: 'Titan Core y Espalda Fuerte',
    tagline: 'Espalda y core que sostienen todo.',
    description:
      'Fortalece la espalda, el core y la cadera con un enfoque anti-extensión. Tres días de bajo impacto y movimientos precisos para proteger la zona lumbar.',
    level: 'Principiante',
    impact: 'low',
    goal: 'Ganar estabilidad de core y una espalda fuerte con bajo impacto.',
    sessionsPerWeek: 3,
    estimatedMinutes: 20,
    equipment: ['ab-roller', 'bodyweight', 'dumbbell'],
    sessionTemplates: [
      {
        title: 'Core estable',
        description:
          'Plancha, bicho muerto y cocoon para construir estabilidad profunda.',
        exerciseIds: [
          'calentamiento',
          'plancha-core',
          'bicho-muerto',
          'cocoon',
          'superman',
          'remo-una-mano',
          'rueda-abdominal',
        ],
      },
      {
        title: 'Espalda fuerte',
        description:
          'Remo y superman para despertar la espalda y proteger la zona lumbar.',
        exerciseIds: [
          'calentamiento',
          'superman',
          'remo-una-mano',
          'puente-gluteo',
          'puente-una-pierna',
          'plancha-core',
          'rueda-abdominal',
        ],
      },
      {
        title: 'Anti-extensión',
        description:
          'Controla la extensión de la columna con series cortas y precisas.',
        exerciseIds: [
          'calentamiento',
          'plancha-core',
          'bicho-muerto',
          'crunch-inverso',
          'superman',
          'remo-una-mano',
          'rueda-abdominal',
        ],
      },
    ],
  }),
  makeProgram({
    id: 'quema-metabolica-sin-saltos',
    title: 'Quema Metabólica Sin Saltos',
    tagline: 'Cardio metabólico que cuida tus rodillas.',
    description:
      'Cuatro días de circuito y fuerza para elevar el pulso sin impacto. Alterna piernas, glúteo, tren superior y core con sesiones dinámicas pero controladas.',
    level: 'Intermedio',
    impact: 'low',
    goal: 'Mejorar la condición metabólica cuidando articulaciones.',
    sessionsPerWeek: 4,
    estimatedMinutes: 30,
    equipment: ['kettlebell', 'dumbbell', 'bodyweight'],
    sessionTemplates: [
      {
        title: 'Circuito full body',
        description:
          'Encadena empuje, tirón y piernas en un circuito fluido y sin saltos.',
        exerciseIds: [
          'calentamiento',
          'sentadilla-goblet',
          'remo-una-mano',
          'press-suelo',
          'puente-gluteo',
          'plancha-core',
        ],
      },
      {
        title: 'Piernas y glúteo',
        description:
          'Peso y control para piernas y glúteo con series que mantienen el pulso.',
        exerciseIds: [
          'calentamiento',
          'sentadilla-mancuernas',
          'puente-una-pierna',
          'superman',
          'cocoon',
          'plancha-core',
        ],
      },
      {
        title: 'Tren superior activo',
        description:
          'Remo, press y brazos en un bloque ágil para el tren superior.',
        exerciseIds: [
          'calentamiento',
          'remo-una-mano',
          'press-suelo',
          'elevacion-lateral',
          'curl-martillo',
          'extension-triceps',
          'plancha-core',
        ],
      },
      {
        title: 'Core y cardio suave',
        description:
          'Cierra con core estable y movimientos suaves que mantienen el ritmo.',
        exerciseIds: [
          'calentamiento',
          'bicho-muerto',
          'crunch-inverso',
          'plancha-core',
          'sentadilla',
          'puente-gluteo',
        ],
      },
    ],
  }),
  makeProgram({
    id: 'fuerza-total-mancuernas',
    title: 'Fuerza Total con Mancuernas',
    tagline: 'Más carga, menos prisa.',
    description:
      'Cuatro sesiones de fuerza con mancuernas y kettlebell organizadas por empuje, tirón y bisagra. Sube el volumen de forma progresiva sin descuidar la técnica.',
    level: 'Intermedio',
    impact: 'moderate',
    goal: 'Aumentar fuerza total con mancuernas en cuatro días por semana.',
    sessionsPerWeek: 4,
    estimatedMinutes: 35,
    equipment: ['dumbbell', 'kettlebell'],
    sessionTemplates: [
      {
        title: 'Empuje y piernas',
        description:
          'Combina piernas y empuje con cargas medias y descansos suficientes.',
        exerciseIds: [
          'calentamiento',
          'sentadilla-goblet',
          'press-suelo',
          'press-militar',
          'extension-triceps',
          'plancha-core',
        ],
      },
      {
        title: 'Tirón y bisagra',
        description:
          'Trabaja espalda y cadena posterior con remo y bisagra de cadera.',
        exerciseIds: [
          'calentamiento',
          'remo-inclinado',
          'peso-muerto-rumano',
          'remo-una-mano',
          'curl-biceps',
          'superman',
        ],
      },
      {
        title: 'Full body fuerza',
        description:
          'Un día completo con sentadilla, press y remo para integrar la fuerza.',
        exerciseIds: [
          'calentamiento',
          'sentadilla-mancuernas',
          'press-suelo',
          'remo-inclinado',
          'elevacion-lateral',
          'plancha-core',
        ],
      },
      {
        title: 'Superior e inferior',
        description:
          'Reparte el trabajo entre tren superior e inferior con control y carga.',
        exerciseIds: [
          'calentamiento',
          'remo-kettlebell',
          'press-militar',
          'puente-una-pierna',
          'curl-martillo',
          'extension-triceps',
          'plancha-core',
        ],
      },
    ],
  }),
  makeProgram({
    id: 'empuje-tren-superior',
    title: 'Empuje y Tren Superior',
    tagline: 'Hombros fuertes, empuje seguro.',
    description:
      'Tres sesiones centradas en empuje, espalda y hombros con apoyo de tabla y mancuernas. Una progresión amable para construir un tren superior equilibrado.',
    level: 'Principiante',
    impact: 'moderate',
    goal: 'Construir empuje y salud de hombro con tres días suaves.',
    sessionsPerWeek: 3,
    estimatedMinutes: 25,
    equipment: ['pushup-board', 'dumbbell'],
    sessionTemplates: [
      {
        title: 'Empuje base',
        description:
          'Aprende a empujar con control usando flexión inclinada y press.',
        exerciseIds: [
          'calentamiento',
          'flexion-inclinada',
          'press-suelo',
          'press-militar',
          'extension-triceps',
          'plancha-core',
        ],
      },
      {
        title: 'Espalda y brazos',
        description:
          'Equilibra el empuje con remo y trabajo directo de brazos.',
        exerciseIds: [
          'calentamiento',
          'remo-una-mano',
          'flexion-inclinada',
          'curl-biceps',
          'curl-martillo',
          'superman',
        ],
      },
      {
        title: 'Hombros y core',
        description:
          'Elevaciones, rotación externa y core para hombros sanos y estables.',
        exerciseIds: [
          'calentamiento',
          'elevacion-lateral',
          'elevacion-escapular',
          'rotacion-externa',
          'flexion-inclinada',
          'plancha-core',
        ],
      },
    ],
  }),
  makeProgram({
    id: 'principiante-banco-casa',
    title: 'Principiante con Banco',
    tagline: 'Domina los básicos de fuerza en casa con tu banco ajustable y mancuernas.',
    description:
      'Un plan de tres días para principiantes que combina los seis movimientos esenciales con banco y mancuernas. Sesiones de bajo impacto para dominar cada patrón con control.',
    level: 'Principiante',
    impact: 'low',
    goal: 'Aprender la técnica y ganar fuerza base con banco ajustable y mancuernas.',
    sessionsPerWeek: 3,
    estimatedMinutes: 25,
    equipment: ['bench', 'dumbbell'],
    sessionTemplates: [
      {
        title: 'Empuje y piernas con banco',
        description:
          'Press inclinado, press de hombros y sentadilla copa para trabajar empuje y piernas con apoyo.',
        exerciseIds: [
          'calentamiento',
          'sentadilla-banco-copa',
          'press-inclinado-banco',
          'press-hombros-sentado-banco',
          'remo-una-mano-banco',
          'curl-predicador-banco',
          'extension-triceps-sentado-banco',
        ],
      },
      {
        title: 'Tirón y brazos con banco',
        description:
          'Remo, curl predicador y extensión de tríceps para equilibrar espalda y brazos.',
        exerciseIds: [
          'calentamiento',
          'sentadilla-banco-copa',
          'remo-una-mano-banco',
          'press-hombros-sentado-banco',
          'press-inclinado-banco',
          'curl-predicador-banco',
          'extension-triceps-sentado-banco',
        ],
      },
      {
        title: 'Full body con banco',
        description:
          'Repasa los seis básicos con banco y mancuernas en una sesión completa y controlada.',
        exerciseIds: [
          'calentamiento',
          'sentadilla-banco-copa',
          'press-inclinado-banco',
          'remo-una-mano-banco',
          'press-hombros-sentado-banco',
          'extension-triceps-sentado-banco',
          'curl-predicador-banco',
        ],
      },
    ],
  }),
]

export function getProgram(programId: string): TrainingProgram | undefined {
  return PROGRAMS.find((program) => program.id === programId)
}

export function getProgramSession(
  programId: string,
  sessionId: string,
): { program: TrainingProgram; week: ProgramWeek; session: ProgramSession } | undefined {
  const program = getProgram(programId)
  if (!program) return undefined

  for (const week of program.weeks) {
    const session = week.sessions.find((item) => item.id === sessionId)
    if (session) return { program, week, session }
  }

  return undefined
}

export function phaseIdForProgramWeek(weekNumber: number): PhaseId {
  if (weekNumber === 1) return 'adaptacion'
  if (weekNumber === 2 || weekNumber === 3) return 'progresion'
  if (weekNumber === 4) return 'intensidad'

  throw new RangeError(`Unknown program week: ${weekNumber}`)
}

export function totalProgramSessions(program: TrainingProgram): number {
  return program.weeks.reduce((total, week) => total + week.sessions.length, 0)
}
