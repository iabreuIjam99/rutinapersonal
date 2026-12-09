import type { ProgramId, ProgramLevel } from '../data/programs'
import type {
  EquipmentId,
  ExerciseId,
  ImpactLevel,
  MuscleId,
  PhaseId,
} from '../data/routine'
import type { BmiCategory } from '../engine/bmi'

export type Locale = 'es' | 'en'

export const LOCALE_STORAGE_KEY = 'morningforge.v2.locale'

/**
 * Union of every UI message key. Catalog data (exercises, programs, phases,
 * equipment, BMI and impact labels) is translated separately in Task 10.
 */
export type MessageKey =
  // BottomNav
  | 'nav.home'
  | 'nav.programs'
  | 'nav.history'
  | 'nav.progress'
  // HomePage
  | 'home.quick.aria'
  | 'home.quick.title'
  | 'home.quick.subtitle'
  | 'home.quick.continue'
  | 'home.quick.start'
  | 'home.quick.startError'
  | 'home.program.aria'
  | 'home.program.active'
  | 'home.program.title'
  | 'home.program.continue'
  | 'home.program.startError'
  | 'home.loading'
  | 'home.error'
  | 'home.retry'
  | 'home.greeting.morning'
  | 'home.greeting.afternoon'
  | 'home.greeting.evening'
  | 'home.greeting.withName'
  | 'home.profileBadge'
  | 'home.editProfile'
  | 'home.onboarding.title'
  | 'home.onboarding.body'
  | 'home.saveProfile'
  | 'home.phase.complete'
  | 'home.phase.session'
  | 'home.streak.one'
  | 'home.streak.other'
  | 'home.estimate'
  | 'home.builderError'
  // WorkoutBuilder
  | 'builder.aria'
  | 'builder.progressAria'
  | 'builder.step.equipment'
  | 'builder.step.muscles'
  | 'builder.step.exercises'
  | 'builder.equipment.title'
  | 'builder.equipment.body'
  | 'builder.equipment.required'
  | 'builder.muscles.title'
  | 'builder.muscles.body'
  | 'builder.muscles.fullBody'
  | 'builder.muscles.required'
  | 'builder.insufficient.one'
  | 'builder.insufficient.other'
  | 'builder.exercises.title'
  | 'builder.exercises.rest'
  | 'builder.exercises.count'
  | 'builder.impact.title'
  | 'builder.impact.recommended'
  | 'builder.exerciseListAria'
  | 'builder.viewTechnique'
  | 'builder.sets'
  | 'builder.change'
  | 'builder.changeAria'
  | 'builder.moveUp'
  | 'builder.moveDown'
  | 'builder.remove'
  | 'builder.addAria'
  | 'builder.add.max'
  | 'builder.add.none'
  | 'builder.add.placeholder'
  | 'builder.editHint'
  | 'builder.back'
  | 'builder.start'
  | 'builder.continue'
  // EquipmentPicker
  | 'equipment.aria'
  | 'equipment.optional'
  | 'equipment.optionalSuffix'
  | 'equipment.selected'
  | 'equipment.detail.bodyweight'
  | 'equipment.detail.dumbbell'
  | 'equipment.detail.kettlebell'
  | 'equipment.detail.pushupBoard'
  | 'equipment.detail.abRoller'
  | 'equipment.detail.barbell'
  | 'equipment.detail.band'
  // MuscleSelector
  | 'muscles.title'
  | 'muscles.body'
  | 'muscles.selected.one'
  | 'muscles.selected.other'
  | 'muscles.viewAria'
  | 'muscles.view.front'
  | 'muscles.view.back'
  | 'muscles.view.frontAdjective'
  | 'muscles.view.backAdjective'
  | 'muscles.viewLabel'
  | 'muscles.silhouette'
  | 'muscles.region'
  | 'muscles.tapHint'
  | 'muscles.listAria'
  // ProgramsPage
  | 'programs.title'
  | 'programs.subtitle'
  | 'programs.listAria'
  | 'programs.recommended'
  | 'programs.enrolled'
  | 'programs.meta'
  // ProgramDetailPage
  | 'programDetail.back'
  | 'programDetail.notFound.title'
  | 'programDetail.notFound.body'
  | 'programDetail.progress'
  | 'programDetail.progressLabel'
  | 'programDetail.resume'
  | 'programDetail.enroll'
  | 'programDetail.activeWarning'
  | 'programDetail.continue'
  | 'programDetail.tabsAria'
  | 'programDetail.tab.about'
  | 'programDetail.tab.sessions'
  | 'programDetail.level'
  | 'programDetail.goal'
  | 'programDetail.duration'
  | 'programDetail.durationValue'
  | 'programDetail.frequency'
  | 'programDetail.frequencyValue'
  | 'programDetail.time'
  | 'programDetail.timeValue'
  | 'programDetail.equipment'
  | 'programDetail.weeksAria'
  | 'programDetail.week'
  | 'programDetail.startError'
  | 'programDetail.sessionsAria'
  | 'programDetail.completed'
  | 'programDetail.sessionMeta'
  | 'programDetail.start'
  // SessionPage
  | 'session.position'
  | 'session.setLabel'
  | 'session.saveError'
  | 'session.completeSet'
  | 'session.viewTechnique'
  | 'session.exit'
  | 'session.exitError'
  | 'session.confirm.title'
  | 'session.confirm.description'
  | 'session.confirm.confirm'
  | 'session.confirm.cancel'
  // RestOverlay
  | 'rest.title'
  | 'rest.finished'
  | 'rest.remaining'
  | 'rest.secondsRemaining'
  | 'rest.next'
  | 'rest.skip'
  | 'rest.less'
  | 'rest.more'
  | 'rest.adjusted'
  // SummaryPage
  | 'summary.title'
  | 'summary.duration'
  | 'summary.sets'
  | 'summary.phase'
  | 'summary.setsValue'
  | 'summary.saveError'
  | 'summary.retry'
  | 'summary.home'
  // HistoryPage
  | 'history.error'
  | 'history.retry'
  | 'history.loading'
  | 'history.empty'
  | 'history.start'
  | 'history.kind.program'
  | 'history.kind.builder'
  | 'history.kind.base'
  | 'history.sets'
  // ProgressPage
  | 'progress.error'
  | 'progress.retry'
  | 'progress.loading'
  | 'progress.title'
  | 'progress.defaultLabel'
  | 'progress.totalSessions'
  | 'progress.streak.one'
  | 'progress.streak.other'
  | 'progress.profile.aria'
  | 'progress.profile.title'
  | 'progress.profile.empty'
  | 'progress.editProfile'
  | 'progress.phase.completed'
  | 'progress.phase.active'
  | 'progress.phase.locked'
  | 'progress.phase.sessions'
  | 'progress.updates.aria'
  | 'progress.version'
  // appUpdater status labels
  | 'update.action.idle'
  | 'update.action.unsupported'
  | 'update.action.notConfigured'
  | 'update.action.checking'
  | 'update.action.downloading'
  | 'update.action.upToDate'
  | 'update.action.ready'
  | 'update.action.offline'
  | 'update.action.notFound'
  | 'update.action.httpError'
  | 'update.action.invalidPayload'
  | 'update.action.downloadError'
  | 'update.status.checking'
  | 'update.status.downloading'
  | 'update.status.upToDate'
  | 'update.status.offline'
  | 'update.status.notConfigured'
  | 'update.status.unsupported'
  | 'update.status.ready'
  | 'update.status.notFound'
  | 'update.status.invalidPayload'
  | 'update.status.downloadError'
  | 'update.httpError'
  | 'update.banner.aria'
  | 'update.banner.apply'
  | 'update.banner.blocked'
  | 'update.banner.failed'
  // ProfilePage
  | 'profilePage.title'
  | 'profilePage.back'
  | 'profilePage.intro'
  | 'profilePage.save'
  | 'profilePage.rest.title'
  | 'profilePage.rest.body'
  | 'restPreference.aria'
  | 'restPreference.auto'
  | 'restPreference.seconds'
  // ProfileForm
  | 'profileForm.firstName'
  | 'profileForm.lastName'
  | 'profileForm.age'
  | 'profileForm.weight'
  | 'profileForm.weightUnitAria'
  | 'profileForm.height'
  | 'profileForm.heightUnitAria'
  | 'profileForm.heightUnit.imperial'
  | 'profileForm.heightCmSr'
  | 'profileForm.feet'
  | 'profileForm.inches'
  | 'profileForm.preview'
  | 'profileForm.cancel'
  | 'profileForm.error.firstName'
  | 'profileForm.error.lastName'
  | 'profileForm.error.age'
  | 'profileForm.error.weight'
  | 'profileForm.error.heightCm'
  | 'profileForm.error.heightFt'
  // TechniqueSheet and technique media
  | 'technique.aria'
  | 'technique.close'
  | 'technique.demo'
  | 'technique.demoShort'
  | 'technique.pause'
  | 'technique.resume'
  // ConfirmDialog
  | 'dialog.confirmDefault'
  | 'dialog.cancelDefault'
  // LanguageSelector
  | 'language.aria'
  | 'language.toggle'

export interface ExerciseText {
  name: string
  hint: string
}

export interface ProgramWeekText {
  title: string
  summary: string
}

export interface ProgramSessionText {
  title: string
  description: string
}

export interface ProgramText {
  title: string
  tagline: string
  description: string
  goal: string
  weeks: Record<1 | 2 | 3 | 4, ProgramWeekText>
  sessions: Record<string, ProgramSessionText>
}

export interface PhaseText {
  label: string
  tagline: string
}

export interface Dictionary {
  messages: Record<MessageKey, string>
  exercises: Record<ExerciseId, ExerciseText>
  programs: Record<ProgramId, ProgramText>
  programLevels: Record<ProgramLevel, string>
  phases: Record<PhaseId, PhaseText>
  muscles: Record<MuscleId, string>
  equipment: Record<EquipmentId, string>
  bmi: Record<BmiCategory, string>
  impact: Record<ImpactLevel, string>
}
