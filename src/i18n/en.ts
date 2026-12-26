import type { ProgramId, ProgramLevel } from '../data/programs'
import type {
  EquipmentId,
  ExerciseId,
  ImpactLevel,
  MuscleId,
  PhaseId,
} from '../data/routine'
import type { BmiCategory } from '../engine/bmi'
import type {
  Dictionary,
  ExerciseText,
  PhaseText,
  ProgramSessionText,
  ProgramText,
  ProgramWeekText,
} from './types'

interface EnglishProgramSeed {
  title: string
  tagline: string
  description: string
  goal: string
  sessionTemplates: readonly ProgramSessionText[]
}

const WEEK_TEXTS: Record<1 | 2 | 3 | 4, ProgramWeekText> = {
  1: {
    title: 'Kickoff',
    summary: 'Learn the pattern, breathe and prioritize technique.',
  },
  2: {
    title: 'Consistency',
    summary: 'Repeat without rushing; consistency rules.',
  },
  3: {
    title: 'Progression',
    summary: 'Add sets and control every rep.',
  },
  4: {
    title: 'Strong finish',
    summary: 'Consolidate the work and celebrate the cycle.',
  },
}

function programText(seed: EnglishProgramSeed): ProgramText {
  const { sessionTemplates, ...metadata } = seed
  const sessions: Record<string, ProgramSessionText> = {}
  for (const weekNumber of [1, 2, 3, 4] as const) {
    sessionTemplates.forEach((template, index) => {
      sessions[`w${weekNumber}-s${index + 1}`] = { ...template }
    })
  }
  return { ...metadata, weeks: WEEK_TEXTS, sessions }
}

const EXERCISES: Record<ExerciseId, ExerciseText> = {
  calentamiento: {
    name: 'Warm-up (shoulders, hips, knees)',
    hint: 'Shoulder, hip and knee mobility before loading',
  },
  'sentadilla-goblet': {
    name: 'Goblet Squat (dumbbell/kettlebell)',
    hint: 'Weight in front of your chest, knees out, lower to parallel',
  },
  'remo-una-mano': {
    name: 'One-Arm Row (per side)',
    hint: 'Rest one hand, pull the weight toward your hip without rotating your torso',
  },
  'press-suelo': {
    name: 'Floor Press (dumbbells)',
    hint: 'Dumbbells over your chest, elbows at 45 degrees, press without arching',
  },
  'flexiones-tabla': {
    name: 'Table Push-ups (knees/incline)',
    hint: 'Body in a line, knees or hands elevated if needed',
  },
  'plancha-core': {
    name: 'Core Plank',
    hint: 'Elbows under shoulders, body straight, brace your abs',
  },
  'rueda-abdominal': {
    name: 'Ab Roller (short range)',
    hint: 'Short range, roll without arching your back, return with your core',
  },
  'flexion-inclinada': {
    name: 'Incline Push-up',
    hint: 'Place your hands on a stable chair or sofa; lower with control and keep your body aligned.',
  },
  'flexion-abierta': {
    name: 'Wide Push-up',
    hint: 'Place your hands slightly wider than your shoulders and keep your abs tight.',
  },
  'remo-inclinado': {
    name: 'Bent-Over Dumbbell Row',
    hint: 'Hinge at the hips with a neutral back and drive your elbows back.',
  },
  'remo-kettlebell': {
    name: 'Kettlebell Row',
    hint: 'Brace on a stable chair; row without twisting your torso.',
  },
  superman: {
    name: 'Lying Back Extension',
    hint: 'Face down, gently lift your arms and legs without straining your lower back.',
  },
  'press-militar': {
    name: 'Standing Military Press',
    hint: 'Press the dumbbells overhead without arching your back.',
  },
  'elevacion-lateral': {
    name: 'Lateral Raise',
    hint: 'Raise the dumbbells to shoulder height with light weight and control.',
  },
  'elevacion-escapular': {
    name: 'Scaption Raise',
    hint: 'Raise the dumbbells diagonally in front of you without shrugging.',
  },
  'rotacion-externa': {
    name: 'Shoulder External Rotation',
    hint: 'Lie on your side and rotate your forearm up with your elbow tucked to your body.',
  },
  'apertura-banda': {
    name: 'Band Pull-Apart',
    hint: 'Hold the band in front of you and pull it apart while keeping your shoulders down.',
  },
  'curl-biceps': {
    name: 'Biceps Curl',
    hint: 'Keep your elbows close to your torso and curl the dumbbells without swinging.',
  },
  'curl-martillo': {
    name: 'Hammer Curl',
    hint: 'Keep your palms facing each other and control the lowering.',
  },
  'curl-alterno': {
    name: 'Alternating Curl',
    hint: 'Alternate arms and avoid using body momentum.',
  },
  'flexion-cerrada': {
    name: 'Close-Grip Push-up',
    hint: 'Bring your hands closer; if your wrist or elbow complains, return to a regular push-up.',
  },
  'extension-triceps': {
    name: 'Standing Triceps Extension',
    hint: 'Hold one dumbbell with both hands and extend your elbows without flaring them.',
  },
  'patada-triceps': {
    name: 'Triceps Kickback',
    hint: 'Lean your torso with a neutral back and extend your forearm without moving your elbow.',
  },
  'extension-triceps-tumbado': {
    name: 'Lying Triceps Extension',
    hint: 'Lying on the floor, bend and extend your elbows with control.',
  },
  cocoon: {
    name: 'Cocoon Crunch',
    hint: 'Lying face up, bring your knees and torso together with control; avoid pulling your neck.',
  },
  'bicho-muerto': {
    name: 'Dead Bug',
    hint: 'Alternate opposite arm and leg while keeping your lower back stable.',
  },
  'crunch-inverso': {
    name: 'Reverse Crunch',
    hint: 'Bring your knees toward your chest without swinging or pulling your neck.',
  },
  bicicleta: {
    name: 'Bicycle Crunch',
    hint: 'Slowly alternate opposite elbow and knee without straining your neck.',
  },
  'giro-ruso': {
    name: 'Russian Twist',
    hint: 'Rotate your torso through a short range without momentum; stop if your lower back complains.',
  },
  'inclinacion-lateral': {
    name: 'Dumbbell Side Bend',
    hint: 'Slide the dumbbell down your thigh and avoid leaning forward.',
  },
  sentadilla: {
    name: 'Bodyweight Squat',
    hint: 'Lower to a comfortable range and keep your weight spread across your whole foot.',
  },
  'sentadilla-mancuernas': {
    name: 'Dumbbell Squat',
    hint: 'Hold the dumbbells at your sides and lower with control.',
  },
  zancadas: {
    name: 'Dumbbell Lunges',
    hint: 'Take a comfortable step and control the descent; use support if you need balance.',
  },
  'sentadilla-bulgara': {
    name: 'Bulgarian Split Squat',
    hint: 'Rest your rear foot on a low, stable surface; lower only to a comfortable range.',
  },
  'subida-rodilla': {
    name: 'Step-up with Knee Raise',
    hint: 'Use a firm, low step; step up without momentum and keep your balance.',
  },
  'peso-muerto-rumano': {
    name: 'Dumbbell Romanian Deadlift',
    hint: 'Send your hips back, keep your back neutral and bring the weight close to your legs.',
  },
  'puente-una-pierna': {
    name: 'Single-Leg Glute Bridge',
    hint: 'Lift your hips without arching your back; switch sides equally.',
  },
  'puente-gluteo': {
    name: 'Glute Bridge',
    hint: 'Push through your heels and lift your hips without arching your lower back.',
  },
  'extension-cadera-banda': {
    name: 'Band Hip Extension',
    hint: 'Anchor the band safely and extend your hip without arching your back.',
  },
  'buenos-dias-banda': {
    name: 'Band Good Morning',
    hint: 'Step on the band, bring it over your shoulders and perform a controlled hip hinge.',
  },
  'press-inclinado-banco': {
    name: 'Incline Bench Press',
    hint: 'Set the bench to 30°–45°, keep your back supported, elbows at ~45°; press up without locking out.',
  },
  'remo-una-mano-banco': {
    name: 'One-Arm Bench Row',
    hint: 'Place one hand and knee on the flat bench, keep your back straight and row the dumbbell toward your hip.',
  },
  'press-hombros-sentado-banco': {
    name: 'Seated Bench Shoulder Press',
    hint: 'Set the bench backrest to ~80°–85°, keep your lower back supported and press the dumbbells up without clanking them.',
  },
  'curl-predicador-banco': {
    name: 'Preacher Bench Curl',
    hint: "Use the bench's front preacher pad, keep your arms against the support and lower under control without hyperextending your elbow.",
  },
  'extension-triceps-sentado-banco': {
    name: 'Seated Bench Triceps Extension',
    hint: 'Sit with the bench backrest upright, hold one dumbbell with both hands under the top plate and extend your elbows pointing forward.',
  },
  'sentadilla-banco-copa': {
    name: 'Bench Goblet Squat',
    hint: 'Place the flat bench behind you, hold the dumbbell at your chest and lower under control until your glutes gently touch the bench.',
  },
}

const PROGRAMS_TEXT: Record<ProgramId, ProgramText> = {
  'cuerpo-completo-casa': programText({
    title: 'Full Body at Home',
    tagline: 'Base strength without complicated equipment.',
    description:
      'A three-day plan to move your whole body at home with dumbbells, a kettlebell and bodyweight. Short sessions and careful technique to start with confidence.',
    goal: 'Build a foundation of strength and movement with 25-minute sessions.',
    sessionTemplates: [
      {
        title: 'Gentle full body',
        description:
          'One complete pass through the basic patterns to wake up the whole body without rushing.',
      },
      {
        title: 'Legs and core',
        description: 'Work legs and midsection with controlled, stable movements.',
      },
      {
        title: 'Upper body',
        description:
          'Rows, press and arms to close the week with mindful shoulders and back.',
      },
    ],
  }),
  'titan-core-espalda': programText({
    title: 'Titan Core and Strong Back',
    tagline: 'A back and core that support everything.',
    description:
      'Strengthen your back, core and hips with an anti-extension focus. Three low-impact days and precise movements to protect your lower back.',
    goal: 'Gain core stability and a strong back with low impact.',
    sessionTemplates: [
      {
        title: 'Stable core',
        description: 'Plank, dead bug and cocoon to build deep stability.',
      },
      {
        title: 'Strong back',
        description:
          'Rows and superman to wake up your back and protect your lower back.',
      },
      {
        title: 'Anti-extension',
        description: 'Control spinal extension with short, precise sets.',
      },
    ],
  }),
  'quema-metabolica-sin-saltos': programText({
    title: 'No-Jump Metabolic Burn',
    tagline: 'Metabolic cardio that looks after your knees.',
    description:
      'Four days of circuits and strength to raise your heart rate without impact. Alternate legs, glutes, upper body and core with dynamic but controlled sessions.',
    goal: 'Improve metabolic conditioning while protecting your joints.',
    sessionTemplates: [
      {
        title: 'Full-body circuit',
        description:
          'Chain push, pull and legs into a fluid circuit with no jumps.',
      },
      {
        title: 'Legs and glutes',
        description:
          'Load and control for legs and glutes with sets that keep your heart rate up.',
      },
      {
        title: 'Active upper body',
        description: 'Rows, press and arms in a nimble block for the upper body.',
      },
      {
        title: 'Core and gentle cardio',
        description:
          'Finish with a stable core and gentle movements that keep the rhythm.',
      },
    ],
  }),
  'fuerza-total-mancuernas': programText({
    title: 'Total Dumbbell Strength',
    tagline: 'More load, less rush.',
    description:
      'Four dumbbell and kettlebell strength sessions organized by push, pull and hinge. Increase volume progressively without neglecting technique.',
    goal: 'Increase total strength with dumbbells four days a week.',
    sessionTemplates: [
      {
        title: 'Push and legs',
        description:
          'Combine legs and pressing with medium loads and enough rest.',
      },
      {
        title: 'Pull and hinge',
        description:
          'Work your back and posterior chain with rows and hip hinges.',
      },
      {
        title: 'Full-body strength',
        description:
          'A complete day with squat, press and row to integrate strength.',
      },
      {
        title: 'Upper and lower',
        description:
          'Split the work between upper and lower body with control and load.',
      },
    ],
  }),
  'empuje-tren-superior': programText({
    title: 'Pressing and Upper Body',
    tagline: 'Strong shoulders, safe pressing.',
    description:
      'Three sessions focused on pressing, back and shoulders with a push-up board and dumbbells. A friendly progression to build a balanced upper body.',
    goal: 'Build pressing strength and shoulder health with three gentle days.',
    sessionTemplates: [
      {
        title: 'Base pressing',
        description:
          'Learn to press with control using incline push-ups and presses.',
      },
      {
        title: 'Back and arms',
        description: 'Balance pressing with rows and direct arm work.',
      },
      {
        title: 'Shoulders and core',
        description:
          'Raises, external rotation and core for healthy, stable shoulders.',
      },
    ],
  }),
  'principiante-banco-casa': programText({
    title: 'Beginner Bench Full Body',
    tagline: 'Master essential home strength moves with your adjustable bench and dumbbells.',
    description:
      'A three-day beginner plan combining the six essential bench and dumbbell movements. Low-impact sessions to master every pattern with control.',
    goal: 'Learn technique and build foundational strength with an adjustable bench and dumbbells.',
    sessionTemplates: [
      {
        title: 'Bench push and legs',
        description:
          'Incline press, shoulder press and goblet squat to train pressing and legs with support.',
      },
      {
        title: 'Bench pull and arms',
        description:
          'Row, preacher curl and triceps extension to balance your back and arms.',
      },
      {
        title: 'Bench full body',
        description:
          'Review all six essentials with a bench and dumbbells in one complete, controlled session.',
      },
    ],
  }),
}

const PHASES_TEXT: Record<PhaseId, PhaseText> = {
  adaptacion: { label: 'Adaptation', tagline: 'Learn technique with equipment' },
  progresion: { label: 'Progression', tagline: 'More sets, same quality' },
  intensidad: { label: 'Intensity', tagline: 'Consolidate strength and control' },
}

const PROGRAM_LEVELS_TEXT: Record<ProgramLevel, string> = {
  Principiante: 'Beginner',
  Intermedio: 'Intermediate',
}

const MUSCLES_TEXT: Record<MuscleId, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  core: 'Abs',
  quadriceps: 'Quadriceps',
  'hamstrings-glutes': 'Hamstrings and glutes',
}

const EQUIPMENT_TEXT: Record<EquipmentId, string> = {
  bodyweight: 'Bodyweight',
  dumbbell: 'Dumbbells',
  kettlebell: 'Kettlebell',
  'pushup-board': 'Push-up board',
  'ab-roller': 'Ab roller',
  bench: 'Adjustable bench',
  barbell: 'Barbell',
  band: 'Resistance band',
}

const BMI_TEXT: Record<BmiCategory, string> = {
  'bajo-peso': 'Underweight',
  normal: 'Normal',
  sobrepeso: 'Overweight',
  obesidad: 'Obesity',
}

const IMPACT_TEXT: Record<ImpactLevel, string> = {
  low: 'Low impact',
  moderate: 'Moderate impact',
  high: 'Intense',
}

export const en: Dictionary = {
  messages: {
    // BottomNav
    'nav.home': 'Today',
    'nav.programs': 'Programs',
    'nav.history': 'History',
    'nav.progress': 'Progress',
    // HomePage
    'home.quick.aria': 'Quick access',
    'home.quick.title': 'Quick morning routine',
    'home.quick.subtitle': '7 exercises · current phase',
    'home.quick.continue': 'Continue workout',
    'home.quick.start': 'Quick morning routine (7 exercises)',
    'home.quick.startError': "We couldn't start the session",
    'home.program.aria': 'Program in progress',
    'home.program.active': 'Active program',
    'home.program.title': 'Continue program: {title} · Wk {week} - {session}',
    'home.program.continue': 'Continue program',
    'home.program.startError': "We couldn't start the program session",
    'home.loading': 'Preparing your routine',
    'home.error': "We couldn't read your saved data",
    'home.retry': 'Retry',
    'home.greeting.morning': 'Good morning',
    'home.greeting.afternoon': 'Good afternoon',
    'home.greeting.evening': 'Good evening',
    'home.greeting.withName': '{greeting}, {name}',
    'home.profileBadge': 'BMI {bmi} · {category} · {impact} recommended',
    'home.editProfile': 'Edit profile',
    'home.onboarding.title': 'Personalize your routine',
    'home.onboarding.body':
      "Save your profile to calculate your BMI and recommend the right impact. It's optional.",
    'home.saveProfile': 'Save profile',
    'home.phase.complete': 'Block complete',
    'home.phase.session': 'Session {current} of {total}',
    'home.streak.one': '{count} day',
    'home.streak.other': '{count} days',
    'home.estimate': '{estimate} · {sets} sets',
    'home.builderError': "We couldn't start the workout. Try again.",
    // WorkoutBuilder
    'builder.aria': 'Workout builder',
    'builder.progressAria': 'Builder progress',
    'builder.step.equipment': 'Equipment',
    'builder.step.muscles': 'Muscles',
    'builder.step.exercises': 'Exercises',
    'builder.equipment.title': 'Available equipment',
    'builder.equipment.body':
      'Choose all the equipment you have access to. You can combine several.',
    'builder.equipment.required':
      'Select at least one piece of equipment to continue.',
    'builder.muscles.title': 'Muscles',
    'builder.muscles.body': 'Select the groups you want to train.',
    'builder.muscles.fullBody': 'Full Body',
    'builder.muscles.required':
      'Choose at least one muscle group to continue.',
    'builder.insufficient.one':
      'Not enough compatible exercises. With this equipment, these muscles and an impact ceiling of {impact}, there is only {count} exercise; you need at least 5. Adjust the impact level, equipment or muscles.',
    'builder.insufficient.other':
      'Not enough compatible exercises. With this equipment, these muscles and an impact ceiling of {impact}, there are only {count} exercises; you need at least 5. Adjust the impact level, equipment or muscles.',
    'builder.exercises.title': 'Exercises',
    'builder.exercises.rest': 'Rest {seconds} s between sets',
    'builder.exercises.count': '{count} of {max} exercises',
    'builder.impact.title': 'Impact level',
    'builder.impact.recommended': 'Recommended for your profile: {impact}.',
    'builder.exerciseListAria': 'Workout exercises',
    'builder.viewTechnique': 'View technique for {name}',
    'builder.sets': '{count} sets',
    'builder.change': 'Shuffle',
    'builder.changeAria': 'Swap {name}',
    'builder.moveUp': 'Move {name} up',
    'builder.moveDown': 'Move {name} down',
    'builder.remove': 'Remove {name}',
    'builder.addAria': 'Add compatible exercise',
    'builder.add.max': 'Maximum of 10 exercises reached',
    'builder.add.none': 'No compatible exercises left',
    'builder.add.placeholder': 'Add compatible exercise…',
    'builder.editHint':
      'You can edit between {min} and {max} exercises. Changes apply only to this session.',
    'builder.back': '← Back',
    'builder.start': 'Start workout',
    'builder.continue': 'Continue →',
    // EquipmentPicker
    'equipment.aria': 'Available equipment',
    'equipment.optional': 'Optional',
    'equipment.optionalSuffix': '{name} (optional)',
    'equipment.selected': 'Selected',
    'equipment.detail.bodyweight': 'No equipment',
    'equipment.detail.dumbbell': 'Pair of dumbbells',
    'equipment.detail.kettlebell': 'Weight with a handle',
    'equipment.detail.pushupBoard': 'Inclined surface',
    'equipment.detail.abRoller': 'Wheel with an axle',
    'equipment.detail.bench': 'Adjustable backrest',
    'equipment.detail.barbell': 'Barbell with plates',
    'equipment.detail.band': 'Resistance band',
    // MuscleSelector
    'muscles.title': 'Muscle groups',
    'muscles.body': 'Choose the muscles you want to work.',
    'muscles.selected.one': '{count} selected',
    'muscles.selected.other': '{count} selected',
    'muscles.viewAria': 'Body view',
    'muscles.view.front': 'Front',
    'muscles.view.back': 'Back',
    'muscles.view.frontAdjective': 'front',
    'muscles.view.backAdjective': 'back',
    'muscles.viewLabel': '{view} view',
    'muscles.silhouette': '{view} silhouette',
    'muscles.region': '{label}, {view} silhouette',
    'muscles.tapHint': 'Tap a body area or use the list.',
    'muscles.listAria': 'Muscle groups in the {view} view',
    // ProgramsPage
    'programs.title': 'Training programs',
    'programs.subtitle': 'Choose your challenge and get stronger',
    'programs.listAria': 'Available programs',
    'programs.recommended': 'Recommended',
    'programs.enrolled': 'In progress',
    'programs.meta': '{weeks} wk · {minutes} min · {sessions}x/wk.',
    // ProgramDetailPage
    'programDetail.back': 'Back to programs',
    'programDetail.notFound.title': 'Program not found',
    'programDetail.notFound.body':
      "We couldn't find the program you're looking for. Go back to the catalog to choose another.",
    'programDetail.progress': '{completed} of {total} sessions completed',
    'programDetail.progressLabel': 'Program progress',
    'programDetail.resume': 'Resume program',
    'programDetail.enroll': 'Enroll in this program',
    'programDetail.activeWarning':
      'You have a workout in progress. Finish or discard it before starting another session.',
    'programDetail.continue': 'Continue workout',
    'programDetail.tabsAria': 'Program details',
    'programDetail.tab.about': 'About',
    'programDetail.tab.sessions': 'Sessions',
    'programDetail.level': 'Level',
    'programDetail.goal': 'Goal',
    'programDetail.duration': 'Duration',
    'programDetail.durationValue': '{weeks} weeks',
    'programDetail.frequency': 'Frequency',
    'programDetail.frequencyValue': '{sessions} sessions/week',
    'programDetail.time': 'Time per session',
    'programDetail.timeValue': '≈ {minutes} min',
    'programDetail.equipment': 'Equipment',
    'programDetail.weeksAria': 'Program weeks',
    'programDetail.week': 'Wk {week}',
    'programDetail.startError': "We couldn't start the session",
    'programDetail.sessionsAria': 'Week sessions',
    'programDetail.completed': 'Completed',
    'programDetail.sessionMeta': '{count} exercises · ≈ {minutes} min',
    'programDetail.start': 'Start',
    // SessionPage
    'session.position':
      'Exercise {position} of {total} · Set {set} of {sets}',
    'session.setLabel': 'Set {set} of {sets}',
    'session.saveError': "We couldn't save the set. Try again.",
    'session.completeSet': 'Set completed',
    'session.viewTechnique': 'View technique',
    'session.exit': 'Exit',
    'session.exitError': "We couldn't discard the session. Try again.",
    'session.confirm.title': 'Discard the session?',
    'session.confirm.description':
      "This session's progress will be discarded and won't count toward advancing phases.",
    'session.confirm.confirm': 'Discard session',
    'session.confirm.cancel': 'Keep training',
    'session.wakeLock.aria': 'Keep the screen awake',
    'session.wakeLock.on': 'Screen awake',
    'session.wakeLock.off': 'Normal screen',
    // RestOverlay
    'rest.title': 'Rest',
    'rest.finished': 'Rest over',
    'rest.remaining': '{clock} left',
    'rest.secondsRemaining': '{count} seconds left',
    'rest.next': 'Next: {name}',
    'rest.skip': 'Skip rest',
    'rest.less': '−15 s',
    'rest.more': '+15 s',
    'rest.adjusted': 'Rest adjusted: {clock}',
    // SummaryPage
    'summary.title': 'Session completed',
    'summary.duration': 'Duration',
    'summary.sets': 'Sets',
    'summary.phase': 'Phase',
    'summary.setsValue': '{count} sets',
    'summary.saveError': "We couldn't save the session",
    'summary.retry': 'Retry save',
    'summary.home': 'Back to home',
    // HistoryPage
    'history.error': "We couldn't read the history",
    'history.retry': 'Retry',
    'history.loading': 'Loading history',
    'history.empty': 'No completed sessions yet',
    'history.start': 'Start now',
    'history.kind.program': 'Training program',
    'history.kind.builder': 'Custom workout',
    'history.kind.base': 'Base routine',
    'history.sets': '{count} sets',
    // ProgressPage
    'progress.error': "We couldn't read the progress",
    'progress.retry': 'Retry',
    'progress.loading': 'Loading progress',
    'progress.title': 'Progress',
    'progress.defaultLabel': 'Progress',
    'progress.totalSessions': 'Total sessions: {count}',
    'progress.streak.one': 'Streak: {count} day',
    'progress.streak.other': 'Streak: {count} days',
    'progress.profile.aria': 'My profile',
    'progress.profile.title': 'My profile',
    'progress.profile.empty':
      'No profile saved. You can add one to get an impact recommendation.',
    'progress.editProfile': 'Edit profile',
    'progress.phase.completed': 'Completed',
    'progress.phase.active': 'In progress',
    'progress.phase.locked': 'Locked',
    'progress.phase.sessions': '{completed} of {total} sessions',
    'progress.updates.aria': 'Updates',
    'progress.version': 'Version {version}',
    // Weight history
    'weight.title': 'Weight and BMI trend',
    'weight.body': 'Log your weight to see how it changes over time.',
    'weight.register': 'Log today\u2019s weight',
    'weight.inputLabel': 'Today\u2019s weight ({unit})',
    'weight.save': 'Save weight',
    'weight.cancel': 'Cancel',
    'weight.invalid': 'Enter a valid weight.',
    'weight.saved': 'Weight logged.',
    'weight.metricAria': 'Chart metric',
    'weight.weight': 'Weight',
    'weight.bmi': 'BMI',
    'weight.min': 'Min.',
    'weight.max': 'Max.',
    'weight.delta': 'Since the first entry: {delta}',
    'weight.chartAria': '{metric} trend chart',
    'weight.empty': 'Log at least two days to see the trend.',
    'weight.noBmi': 'Add your height to your profile to see BMI.',
    'weight.profileHint':
      'Without a profile the weight is saved in kg. Complete your profile to calculate BMI.',
    'weight.firstPoint': 'First entry',
    'weight.listAria': 'Weight entries',
    'weight.date': 'Date',
    'weight.value': 'Value',
    // Saved workouts
    'saved.title': 'My saved routines',
    'saved.exercises.one': '{count} exercise',
    'saved.exercises.other': '{count} exercises',
    'saved.start': 'Start routine',
    'saved.delete': 'Delete',
    'saved.deleteAria': 'Delete {name}',
    'saved.delete.title': 'Delete routine',
    'saved.delete.body':
      'Delete \u201c{name}\u201d? This action cannot be undone.',
    'saved.delete.confirm': 'Delete',
    'saved.live': 'Finish or discard your active session to start another.',
    'saved.startError': 'We could not start the routine.',
    'builder.save.open': 'Save as favorite',
    'builder.save.title': 'Save routine',
    'builder.save.body': 'Give it a name to find it on Home.',
    'builder.save.name': 'Routine name',
    'builder.save.placeholder': 'E.g. Upper body strength',
    'builder.save.save': 'Save routine',
    'builder.save.cancel': 'Cancel',
    'builder.save.error.empty': 'Enter a name.',
    'builder.save.error.long': 'The name is too long.',
    'builder.save.error.max': 'You have reached the 20 routine limit.',
    'builder.save.error.invalid': 'The routine has no valid exercises.',
    'builder.save.error.storage': 'We could not save the routine.',
    'builder.save.saved': 'Routine saved.',
    // Backup
    'backup.title': 'Backup',
    'backup.body': 'Export or restore your data on this device.',
    'backup.export': 'Export backup',
    'backup.copy': 'Copy backup',
    'backup.import': 'Import backup',
    'backup.file': 'Choose JSON file',
    'backup.pasteLabel': 'Or paste the JSON here',
    'backup.pastePlaceholder': 'Paste the backup contents',
    'backup.review': 'Review and restore',
    'backup.confirm.title': 'Restore backup',
    'backup.confirm.body':
      'All current app data will be replaced. Continue?',
    'backup.confirm.confirm': 'Restore',
    'backup.confirm.cancel': 'Cancel',
    'backup.exported': 'Backup exported.',
    'backup.copied': 'Backup copied to the clipboard.',
    'backup.copyError': 'We could not copy the backup.',
    'backup.shareError': 'We could not share the backup.',
    'backup.imported': 'Backup restored. Reloading\u2026',
    'backup.invalid': 'The file is not a valid MorningForge backup.',
    'backup.blocked': 'Finish or discard your active session before importing.',
    'backup.error': 'We could not restore the backup.',
    'backup.empty': 'Choose a file or paste a backup.',
    'backup.fileError': 'We could not read the file.',
    // appUpdater status labels
    'update.action.idle': 'Check for update',
    'update.action.unsupported': 'Available on Android only',
    'update.action.notConfigured': 'Updates not configured',
    'update.action.checking': 'Checking…',
    'update.action.downloading': 'Downloading…',
    'update.action.upToDate': "You're on the latest version",
    'update.action.ready': 'Update ready',
    'update.action.offline': 'Offline',
    'update.action.notFound': 'Update not found (404)',
    'update.action.httpError': 'Server error',
    'update.action.invalidPayload': 'Invalid manifest',
    'update.action.downloadError': 'Download failed',
    'update.status.checking': 'Checking for a new version…',
    'update.status.downloading': 'Downloading the new version…',
    'update.status.upToDate': "You're on the latest version",
    'update.status.offline': 'Offline. Try again.',
    'update.status.notConfigured':
      'Set VITE_UPDATE_URL to enable updates.',
    'update.status.unsupported':
      'OTA updates are only available in the Android app.',
    'update.status.ready':
      'New version downloaded. Apply it whenever you want.',
    'update.status.notFound': 'Update not found (404)',
    'update.status.invalidPayload': 'Invalid manifest',
    'update.status.downloadError':
      "We couldn't download the update. Try again.",
    'update.httpError': 'Server error (HTTP {code})',
    'update.banner.aria': 'Update available',
    'update.banner.apply': 'New version {version} ready — Apply now',
    'update.banner.blocked': 'Finish or discard the session to update',
    'update.banner.failed': "We couldn't apply the update",
    // ProfilePage
    'profilePage.title': 'Your profile',
    'profilePage.back': 'Back',
    'profilePage.intro':
      'Your data is stored only on this device and is used to recommend the impact of your workouts.',
    'profilePage.save': 'Save profile',
    'profilePage.rest.title': 'Rest between sets',
    'profilePage.rest.body':
      'Choose how long you want to rest between sets. "Automatic" uses your current phase rest.',
    'restPreference.aria': 'Rest time between sets',
    'restPreference.auto': 'Automatic',
    'restPreference.seconds': '{seconds} s',
    // ProfileForm
    'profileForm.firstName': 'First name',
    'profileForm.lastName': 'Last name',
    'profileForm.age': 'Age',
    'profileForm.weight': 'Weight',
    'profileForm.weightUnitAria': 'Weight unit',
    'profileForm.height': 'Height',
    'profileForm.heightUnitAria': 'Height unit',
    'profileForm.heightUnit.imperial': 'ft+in',
    'profileForm.heightCmSr': 'Height in centimeters',
    'profileForm.feet': 'Feet',
    'profileForm.inches': 'Inches',
    'profileForm.preview': 'BMI {bmi} · {category} · {impact} recommended',
    'profileForm.cancel': 'Not now',
    'profileForm.error.firstName': 'Enter your first name.',
    'profileForm.error.lastName': 'Enter your last name.',
    'profileForm.error.age': 'Age in years (whole number).',
    'profileForm.error.weight': 'Weight greater than 0.',
    'profileForm.error.heightCm': 'Height in cm greater than 0.',
    'profileForm.error.heightFt':
      'Valid feet and inches (inches less than 12).',
    // TechniqueSheet and technique media
    'technique.aria': 'Technique: {name}',
    'technique.close': 'Close',
    'technique.demo': 'Technique demonstration',
    'technique.demoShort': 'Technique demo',
    'technique.pause': 'Pause',
    'technique.resume': 'Resume',
    'technique.video.play': 'Play video',
    'technique.video.iframeTitle': 'Technique video: {name}',
    'technique.video.openYouTube': 'Open on YouTube',
    'technique.video.offline': "You're offline. Showing the local guide.",
    'technique.video.playbackError':
      'The video could not play. Showing the local guide.',
    // ConfirmDialog
    'dialog.confirmDefault': 'Discard session',
    'dialog.cancelDefault': 'Cancel',
    // LanguageSelector
    'language.aria': 'Language',
    'language.toggle': 'Change language',
  },
  exercises: EXERCISES,
  programs: PROGRAMS_TEXT,
  programLevels: PROGRAM_LEVELS_TEXT,
  phases: PHASES_TEXT,
  muscles: MUSCLES_TEXT,
  equipment: EQUIPMENT_TEXT,
  bmi: BMI_TEXT,
  impact: IMPACT_TEXT,
}
