import { EQUIPMENT_LABELS } from '../data/equipment'
import { EXERCISE_CATALOG } from '../data/exerciseCatalog'
import { PROGRAMS } from '../data/programs'
import type { ProgramId } from '../data/programs'
import { PHASES } from '../data/routine'
import type { ExerciseId, MuscleId } from '../data/routine'
import { BMI_CATEGORY_LABELS, IMPACT_LABELS } from '../engine/bmi'
import type {
  Dictionary,
  ExerciseText,
  ProgramSessionText,
  ProgramText,
  ProgramWeekText,
} from './types'

function exerciseTexts(): Record<ExerciseId, ExerciseText> {
  const texts = {} as Record<ExerciseId, ExerciseText>
  for (const exercise of EXERCISE_CATALOG) {
    texts[exercise.id] = { name: exercise.name, hint: exercise.hint }
  }
  return texts
}

function programTexts(): Record<ProgramId, ProgramText> {
  const texts = {} as Record<ProgramId, ProgramText>
  for (const program of PROGRAMS) {
    const weeks = {} as Record<1 | 2 | 3 | 4, ProgramWeekText>
    const sessions: Record<string, ProgramSessionText> = {}
    for (const week of program.weeks) {
      weeks[week.weekNumber] = { title: week.title, summary: week.summary }
      for (const session of week.sessions) {
        sessions[session.id] = {
          title: session.title,
          description: session.description,
        }
      }
    }
    texts[program.id] = {
      title: program.title,
      tagline: program.tagline,
      description: program.description,
      goal: program.goal,
      weeks,
      sessions,
    }
  }
  return texts
}

function phaseTexts(): Dictionary['phases'] {
  const texts = {} as Dictionary['phases']
  for (const phase of PHASES) {
    texts[phase.id] = { label: phase.label, tagline: phase.tagline }
  }
  return texts
}

const MUSCLE_LABELS: Record<MuscleId, string> = {
  chest: 'Pecho',
  back: 'Espalda',
  shoulders: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  core: 'Abdominales',
  quadriceps: 'Cuádriceps',
  'hamstrings-glutes': 'Isquiotibiales y glúteos',
}

export const es: Dictionary = {
  messages: {
    // BottomNav
    'nav.home': 'Hoy',
    'nav.programs': 'Programas',
    'nav.history': 'Historial',
    'nav.progress': 'Progreso',
    // HomePage
    'home.quick.aria': 'Acceso rápido',
    'home.quick.title': 'Rutina matutina rápida',
    'home.quick.subtitle': '7 ejercicios · fase actual',
    'home.quick.continue': 'Continuar entrenamiento',
    'home.quick.start': 'Rutina matutina rápida (7 ejercicios)',
    'home.quick.startError': 'No pudimos iniciar la sesión',
    'home.program.aria': 'Programa en curso',
    'home.program.active': 'Programa activo',
    'home.program.title': 'Continuar programa: {title} · Sem. {week} - {session}',
    'home.program.continue': 'Continuar programa',
    'home.program.startError': 'No pudimos iniciar la sesión del programa',
    'home.loading': 'Preparando tu rutina',
    'home.error': 'No pudimos leer tus datos guardados',
    'home.retry': 'Reintentar',
    'home.greeting.morning': 'Buenos días',
    'home.greeting.afternoon': 'Buenas tardes',
    'home.greeting.evening': 'Buenas noches',
    'home.greeting.withName': '{greeting}, {name}',
    'home.profileBadge': 'IMC {bmi} · {category} · {impact} recomendado',
    'home.editProfile': 'Editar perfil',
    'home.onboarding.title': 'Personaliza tu rutina',
    'home.onboarding.body':
      'Guarda tu perfil para calcular tu IMC y recomendar el impacto adecuado. Es opcional.',
    'home.saveProfile': 'Guardar perfil',
    'home.phase.complete': 'Bloque completo',
    'home.phase.session': 'Sesión {current} de {total}',
    'home.streak.one': '{count} día',
    'home.streak.other': '{count} días',
    'home.estimate': '{estimate} · {sets} series',
    'home.builderError': 'No pudimos iniciar el entrenamiento. Inténtalo de nuevo.',
    // WorkoutBuilder
    'builder.aria': 'Constructor de entrenamiento',
    'builder.progressAria': 'Progreso del constructor',
    'builder.step.equipment': 'Equipo',
    'builder.step.muscles': 'Músculos',
    'builder.step.exercises': 'Ejercicios',
    'builder.equipment.title': 'Equipo disponible',
    'builder.equipment.body':
      'Elige todo el equipo al que tengas acceso. Puedes combinar varios.',
    'builder.equipment.required': 'Selecciona al menos un equipo para continuar.',
    'builder.muscles.title': 'Músculos',
    'builder.muscles.body': 'Señala los grupos que quieres entrenar.',
    'builder.muscles.fullBody': 'Full Body (Cuerpo completo)',
    'builder.muscles.required': 'Elige al menos un grupo muscular para continuar.',
    'builder.insufficient.one':
      'No hay suficientes ejercicios compatibles. Con este equipo, estos músculos y un techo de {impact} solo hay {count} ejercicio; necesitas al menos 5. Ajusta el nivel de impacto, el equipo o los músculos.',
    'builder.insufficient.other':
      'No hay suficientes ejercicios compatibles. Con este equipo, estos músculos y un techo de {impact} solo hay {count} ejercicios; necesitas al menos 5. Ajusta el nivel de impacto, el equipo o los músculos.',
    'builder.exercises.title': 'Ejercicios',
    'builder.exercises.rest': 'Descanso {seconds} s entre series',
    'builder.exercises.count': '{count} de {max} ejercicios',
    'builder.impact.title': 'Nivel de impacto',
    'builder.impact.recommended': 'Recomendado según tu perfil: {impact}.',
    'builder.exerciseListAria': 'Ejercicios del entrenamiento',
    'builder.viewTechnique': 'Ver técnica de {name}',
    'builder.sets': '{count} series',
    'builder.change': 'Cambiar',
    'builder.changeAria': 'Cambiar {name}',
    'builder.moveUp': 'Subir {name}',
    'builder.moveDown': 'Bajar {name}',
    'builder.remove': 'Eliminar {name}',
    'builder.addAria': 'Añadir ejercicio compatible',
    'builder.add.max': 'Máximo de 10 ejercicios alcanzado',
    'builder.add.none': 'No quedan ejercicios compatibles',
    'builder.add.placeholder': 'Añadir ejercicio compatible…',
    'builder.editHint':
      'Puedes editar entre {min} y {max} ejercicios. Los cambios se aplican solo a esta sesión.',
    'builder.back': '← Anterior',
    'builder.start': 'Empezar entrenamiento',
    'builder.continue': 'Continuar →',
    // EquipmentPicker
    'equipment.aria': 'Equipo disponible',
    'equipment.optional': 'Opcional',
    'equipment.optionalSuffix': '{name} (opcional)',
    'equipment.selected': 'Elegido',
    'equipment.detail.bodyweight': 'Sin equipo',
    'equipment.detail.dumbbell': 'Par de mancuernas',
    'equipment.detail.kettlebell': 'Peso con asa',
    'equipment.detail.pushupBoard': 'Superficie inclinada',
    'equipment.detail.abRoller': 'Rueda con eje',
    'equipment.detail.bench': 'Respaldo regulable',
    'equipment.detail.barbell': 'Barra con discos',
    'equipment.detail.band': 'Banda de resistencia',
    // MuscleSelector
    'muscles.title': 'Grupos musculares',
    'muscles.body': 'Elige los músculos que quieres trabajar.',
    'muscles.selected.one': '{count} seleccionado',
    'muscles.selected.other': '{count} seleccionados',
    'muscles.viewAria': 'Vista del cuerpo',
    'muscles.view.front': 'Frontal',
    'muscles.view.back': 'Posterior',
    'muscles.view.frontAdjective': 'frontal',
    'muscles.view.backAdjective': 'posterior',
    'muscles.viewLabel': 'Vista {view}',
    'muscles.silhouette': 'Silueta {view}',
    'muscles.region': '{label}, silueta {view}',
    'muscles.tapHint': 'Toca una zona del cuerpo o usa la lista.',
    'muscles.listAria': 'Grupos musculares de la vista {view}',
    // ProgramsPage
    'programs.title': 'Programas de entrenamiento',
    'programs.subtitle': 'Elige tu desafío y hazte más fuerte',
    'programs.listAria': 'Programas disponibles',
    'programs.recommended': 'Recomendado',
    'programs.enrolled': 'En curso',
    'programs.meta': '{weeks} sem. · {minutes} min · {sessions}x/sem.',
    // ProgramDetailPage
    'programDetail.back': 'Volver a programas',
    'programDetail.notFound.title': 'Programa no encontrado',
    'programDetail.notFound.body':
      'No pudimos encontrar el programa que buscas. Vuelve al catálogo para elegir otro.',
    'programDetail.progress': '{completed} de {total} sesiones completadas',
    'programDetail.progressLabel': 'Progreso del programa',
    'programDetail.resume': 'Reanudar programa',
    'programDetail.enroll': 'Inscribirse en este programa',
    'programDetail.activeWarning':
      'Tienes un entrenamiento en curso. Termínalo o descártalo antes de empezar otra sesión.',
    'programDetail.continue': 'Continuar entrenamiento',
    'programDetail.tabsAria': 'Detalles del programa',
    'programDetail.tab.about': 'Acerca de',
    'programDetail.tab.sessions': 'Sesiones',
    'programDetail.level': 'Nivel',
    'programDetail.goal': 'Objetivo',
    'programDetail.duration': 'Duración',
    'programDetail.durationValue': '{weeks} semanas',
    'programDetail.frequency': 'Frecuencia',
    'programDetail.frequencyValue': '{sessions} sesiones/semana',
    'programDetail.time': 'Tiempo por sesión',
    'programDetail.timeValue': '≈ {minutes} min',
    'programDetail.equipment': 'Equipo',
    'programDetail.weeksAria': 'Semanas del programa',
    'programDetail.week': 'Sem. {week}',
    'programDetail.startError': 'No pudimos iniciar la sesión',
    'programDetail.sessionsAria': 'Sesiones de la semana',
    'programDetail.completed': 'Completada',
    'programDetail.sessionMeta': '{count} ejercicios · ≈ {minutes} min',
    'programDetail.start': 'Empezar',
    // SessionPage
    'session.position':
      'Ejercicio {position} de {total} · Serie {set} de {sets}',
    'session.setLabel': 'Serie {set} de {sets}',
    'session.saveError': 'No pudimos guardar la serie. Inténtalo de nuevo.',
    'session.completeSet': 'Serie completada',
    'session.viewTechnique': 'Ver técnica',
    'session.exit': 'Salir',
    'session.exitError': 'No pudimos abandonar la sesión. Inténtalo de nuevo.',
    'session.confirm.title': '¿Abandonar la sesión?',
    'session.confirm.description':
      'Se descartará el progreso de esta sesión y no contará para avanzar de fase.',
    'session.confirm.confirm': 'Abandonar sesión',
    'session.confirm.cancel': 'Seguir entrenando',
    'session.wakeLock.aria': 'Mantener la pantalla encendida',
    'session.wakeLock.on': 'Pantalla encendida',
    'session.wakeLock.off': 'Pantalla normal',
    // RestOverlay
    'rest.title': 'Descanso',
    'rest.finished': 'Descanso terminado',
    'rest.remaining': '{clock} restantes',
    'rest.secondsRemaining': '{count} segundos restantes',
    'rest.next': 'Siguiente: {name}',
    'rest.skip': 'Saltar descanso',
    'rest.less': '−15 s',
    'rest.more': '+15 s',
    'rest.adjusted': 'Descanso ajustado: {clock}',
    // SummaryPage
    'summary.title': 'Sesión completada',
    'summary.duration': 'Duración',
    'summary.sets': 'Series',
    'summary.phase': 'Fase',
    'summary.setsValue': '{count} series',
    'summary.saveError': 'No pudimos guardar la sesión',
    'summary.retry': 'Reintentar guardado',
    'summary.home': 'Volver al inicio',
    // HistoryPage
    'history.error': 'No pudimos leer el historial',
    'history.retry': 'Reintentar',
    'history.loading': 'Cargando historial',
    'history.empty': 'Aún no hay sesiones completadas',
    'history.start': 'Empezar ahora',
    'history.kind.program': 'Programa de entrenamiento',
    'history.kind.builder': 'Entrenamiento personalizado',
    'history.kind.base': 'Rutina base',
    'history.sets': '{count} series',
    // ProgressPage
    'progress.error': 'No pudimos leer el progreso',
    'progress.retry': 'Reintentar',
    'progress.loading': 'Cargando progreso',
    'progress.title': 'Progreso',
    'progress.defaultLabel': 'Progreso',
    'progress.totalSessions': 'Sesiones totales: {count}',
    'progress.streak.one': 'Racha: {count} día',
    'progress.streak.other': 'Racha: {count} días',
    'progress.profile.aria': 'Mi perfil',
    'progress.profile.title': 'Mi perfil',
    'progress.profile.empty':
      'Sin perfil guardado. Puedes añadirlo para recibir una recomendación de impacto.',
    'progress.editProfile': 'Editar perfil',
    'progress.phase.completed': 'Completada',
    'progress.phase.active': 'En curso',
    'progress.phase.locked': 'Bloqueada',
    'progress.phase.sessions': '{completed} de {total} sesiones',
    'progress.updates.aria': 'Actualizaciones',
    'progress.version': 'Versión {version}',
    // Weight history
    'weight.title': 'Evolución de peso e IMC',
    'weight.body': 'Registra tu peso para ver cómo cambia con el tiempo.',
    'weight.register': 'Registrar peso de hoy',
    'weight.inputLabel': 'Peso de hoy ({unit})',
    'weight.save': 'Guardar peso',
    'weight.cancel': 'Cancelar',
    'weight.invalid': 'Introduce un peso válido.',
    'weight.saved': 'Peso registrado.',
    'weight.metricAria': 'Métrica de la gráfica',
    'weight.weight': 'Peso',
    'weight.bmi': 'IMC',
    'weight.min': 'Mín.',
    'weight.max': 'Máx.',
    'weight.delta': 'Desde el primer registro: {delta}',
    'weight.chartAria': 'Gráfica de evolución de {metric}',
    'weight.empty': 'Registra al menos dos días para ver la evolución.',
    'weight.noBmi': 'Completa tu perfil con estatura para ver el IMC.',
    'weight.profileHint':
      'Sin perfil se guarda en kg. Completa tu perfil para calcular el IMC.',
    'weight.firstPoint': 'Primer registro',
    'weight.listAria': 'Registros de peso',
    'weight.date': 'Fecha',
    'weight.value': 'Valor',
    // Saved workouts
    'saved.title': 'Mis rutinas guardadas',
    'saved.exercises.one': '{count} ejercicio',
    'saved.exercises.other': '{count} ejercicios',
    'saved.start': 'Empezar rutina',
    'saved.delete': 'Eliminar',
    'saved.deleteAria': 'Eliminar {name}',
    'saved.delete.title': 'Eliminar rutina',
    'saved.delete.body':
      '¿Eliminar «{name}»? Esta acción no se puede deshacer.',
    'saved.delete.confirm': 'Eliminar',
    'saved.live':
      'Termina o descarta tu sesión activa para empezar otra.',
    'saved.startError': 'No pudimos iniciar la rutina.',
    'builder.save.open': 'Guardar como favorita',
    'builder.save.title': 'Guardar rutina',
    'builder.save.body': 'Ponle un nombre para encontrarla en Inicio.',
    'builder.save.name': 'Nombre de la rutina',
    'builder.save.placeholder': 'Ej. Fuerza de tren superior',
    'builder.save.save': 'Guardar rutina',
    'builder.save.cancel': 'Cancelar',
    'builder.save.error.empty': 'Escribe un nombre.',
    'builder.save.error.long': 'El nombre es demasiado largo.',
    'builder.save.error.max': 'Has llegado al máximo de 20 rutinas.',
    'builder.save.error.invalid': 'La rutina no tiene ejercicios válidos.',
    'builder.save.error.storage': 'No pudimos guardar la rutina.',
    'builder.save.saved': 'Rutina guardada.',
    // Backup
    'backup.title': 'Copia de seguridad',
    'backup.body': 'Exporta o restaura tus datos de este dispositivo.',
    'backup.export': 'Exportar respaldo',
    'backup.copy': 'Copiar respaldo',
    'backup.import': 'Importar respaldo',
    'backup.file': 'Elegir archivo JSON',
    'backup.pasteLabel': 'O pega el JSON aquí',
    'backup.pastePlaceholder': 'Pega el contenido del respaldo',
    'backup.review': 'Revisar y restaurar',
    'backup.confirm.title': 'Restaurar respaldo',
    'backup.confirm.body':
      'Se reemplazarán todos los datos actuales de la app. ¿Continuar?',
    'backup.confirm.confirm': 'Restaurar',
    'backup.confirm.cancel': 'Cancelar',
    'backup.exported': 'Respaldo exportado.',
    'backup.copied': 'Respaldo copiado al portapapeles.',
    'backup.copyError': 'No pudimos copiar el respaldo.',
    'backup.shareError': 'No pudimos compartir el respaldo.',
    'backup.imported': 'Respaldo restaurado. Recargando…',
    'backup.invalid': 'El archivo no es un respaldo válido de MorningForge.',
    'backup.blocked': 'Termina o descarta tu sesión activa antes de importar.',
    'backup.error': 'No pudimos restaurar el respaldo.',
    'backup.empty': 'Elige un archivo o pega un respaldo.',
    'backup.fileError': 'No pudimos leer el archivo.',
    // appUpdater status labels
    'update.action.idle': 'Buscar actualización',
    'update.action.unsupported': 'Solo disponible en Android',
    'update.action.notConfigured': 'Actualizaciones no configuradas',
    'update.action.checking': 'Comprobando…',
    'update.action.downloading': 'Descargando…',
    'update.action.upToDate': 'Ya tienes la última versión',
    'update.action.ready': 'Actualización lista',
    'update.action.offline': 'Sin conexión',
    'update.action.notFound': 'Actualización no encontrada (404)',
    'update.action.httpError': 'Error del servidor',
    'update.action.invalidPayload': 'Manifiesto inválido',
    'update.action.downloadError': 'No pudimos descargar',
    'update.status.checking': 'Comprobando si hay una versión nueva…',
    'update.status.downloading': 'Descargando la nueva versión…',
    'update.status.upToDate': 'Ya tienes la última versión',
    'update.status.offline': 'Sin conexión. Inténtalo de nuevo.',
    'update.status.notConfigured':
      'Configura VITE_UPDATE_URL para activar las actualizaciones.',
    'update.status.unsupported':
      'Las actualizaciones OTA solo están disponibles en la app Android.',
    'update.status.ready': 'Nueva versión descargada. Aplícala cuando quieras.',
    'update.status.notFound': 'Actualización no encontrada (404)',
    'update.status.invalidPayload': 'Manifiesto inválido',
    'update.status.downloadError':
      'No pudimos descargar la actualización. Inténtalo de nuevo.',
    'update.httpError': 'Error del servidor (HTTP {code})',
    'update.banner.aria': 'Actualización disponible',
    'update.banner.apply': 'Nueva versión {version} lista — Aplicar ahora',
    'update.banner.blocked': 'Termina o descarta la sesión para actualizar',
    'update.banner.failed': 'No pudimos aplicar la actualización',
    // ProfilePage
    'profilePage.title': 'Tu perfil',
    'profilePage.back': 'Volver',
    'profilePage.intro':
      'Tus datos se guardan solo en este dispositivo y se usan para recomendar el impacto de tus entrenamientos.',
    'profilePage.save': 'Guardar perfil',
    'profilePage.rest.title': 'Descanso entre series',
    'profilePage.rest.body':
      'Elige cuánto quieres descansar entre series. «Automático» usa el descanso de tu fase actual.',
    'restPreference.aria': 'Tiempo de descanso entre series',
    'restPreference.auto': 'Automático',
    'restPreference.seconds': '{seconds} s',
    // ProfileForm
    'profileForm.firstName': 'Nombre',
    'profileForm.lastName': 'Apellido',
    'profileForm.age': 'Edad',
    'profileForm.weight': 'Peso',
    'profileForm.weightUnitAria': 'Unidad de peso',
    'profileForm.height': 'Estatura',
    'profileForm.heightUnitAria': 'Unidad de estatura',
    'profileForm.heightUnit.imperial': 'pies+pulgadas',
    'profileForm.heightCmSr': 'Estatura en centímetros',
    'profileForm.feet': 'Pies',
    'profileForm.inches': 'Pulgadas',
    'profileForm.preview':
      'IMC {bmi} · {category} · {impact} recomendado',
    'profileForm.cancel': 'Ahora no',
    'profileForm.error.firstName': 'Escribe tu nombre.',
    'profileForm.error.lastName': 'Escribe tu apellido.',
    'profileForm.error.age': 'Edad en años (número entero).',
    'profileForm.error.weight': 'Peso mayor que 0.',
    'profileForm.error.heightCm': 'Estatura en cm mayor que 0.',
    'profileForm.error.heightFt':
      'Pies y pulgadas válidos (pulgadas menores que 12).',
    // TechniqueSheet and technique media
    'technique.aria': 'Técnica: {name}',
    'technique.close': 'Cerrar',
    'technique.demo': 'Demostración de la técnica',
    'technique.demoShort': 'Demostración de técnica',
    'technique.pause': 'Pausar',
    'technique.resume': 'Reanudar',
    'technique.video.play': 'Reproducir video',
    'technique.video.iframeTitle': 'Video de técnica: {name}',
    'technique.video.openYouTube': 'Abrir en YouTube',
    'technique.video.offline': 'Sin conexión. Mostrando la guía local.',
    'technique.video.playbackError':
      'No se pudo reproducir el video. Mostrando la guía local.',
    // ConfirmDialog
    'dialog.confirmDefault': 'Abandonar sesión',
    'dialog.cancelDefault': 'Cancelar',
    // LanguageSelector
    'language.aria': 'Idioma',
    'language.toggle': 'Cambiar idioma',
  },
  exercises: exerciseTexts(),
  programs: programTexts(),
  programLevels: {
    Principiante: 'Principiante',
    Intermedio: 'Intermedio',
  },
  phases: phaseTexts(),
  muscles: MUSCLE_LABELS,
  equipment: EQUIPMENT_LABELS,
  bmi: BMI_CATEGORY_LABELS,
  impact: IMPACT_LABELS,
}
