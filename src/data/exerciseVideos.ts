import type { ExerciseId } from './routine'

/**
 * Mapa de IDs de YouTube por ejercicio.
 * Los IDs se validan manualmente con `pnpm verify:videos`; cualquier ejercicio
 * sin ID verificado debe quedar en `undefined` para usar la guía local.
 */
export const EXERCISE_YOUTUBE_IDS: Record<ExerciseId, string | undefined> = {
  'calentamiento': 'KFcnspwkyLA',
  'sentadilla-goblet': 'eLX_dyvooKQ',
  'remo-una-mano': 'Pw3glZCQMGM',
  'press-suelo': 'UBmpZ7l5Nlk',
  'flexiones-tabla': 'WcHtt6zT3Go',
  'plancha-core': '3QZlgJ40LfU',
  'rueda-abdominal': 'ndc391RFNUM',
  'flexion-inclinada': 'NEdo_I3OuVk',
  'flexion-abierta': 'Z8nUVpSZAhE',
  'remo-inclinado': 'IOOLhrkN_NI',
  'remo-kettlebell': 'PzvvvZmNdq0',
  'superman': 'J9zXkxUAfUA',
  'press-militar': 'wO0l5jW2NtQ',
  'elevacion-lateral': 'xyK8UiC-BUw',
  'elevacion-escapular': 'XOAIGRH90RY',
  'rotacion-externa': '_UvmPNGtlPM',
  'apertura-banda': 'stwYTTPXubo',
  'curl-biceps': 'cBSD6mQIPQk',
  'curl-martillo': 'VqoFbCmRyyk',
  'curl-alterno': 'FHY_2t7R714',
  'flexion-cerrada': 'jdYi733XDM0',
  'extension-triceps': 'a9oPnZReIRE',
  'patada-triceps': '3Bv1n7-DN7c',
  'extension-triceps-tumbado': '2XDPNh7a8p8',
  'cocoon': '50R5uq7Vwss',
  'bicho-muerto': 'o4GKiEoYClI',
  'crunch-inverso': 'TJO19eOmax0',
  'bicicleta': 'eqg47ZuGZXQ',
  'giro-ruso': 'DJQGX2J4IVw',
  'inclinacion-lateral': '44DazvtgpGE',
  'sentadilla': 'P-yaD24bUE8',
  'sentadilla-mancuernas': 'v_c67Omje48',
  'zancadas': 'TwEH620Pn6A',
  'sentadilla-bulgara': 'or1frhkjBDc',
  'subida-rodilla': 'U0I8sw4_LCg',
  'peso-muerto-rumano': 'fW8-0VV13w4',
  'puente-una-pierna': 'AVAXhy6pl7o',
  'puente-gluteo': 'XLXGydU5DdU',
  'extension-cadera-banda': 'sQCraMq0hcY',
  'buenos-dias-banda': 'fJA39ZOVaEQ',
  'press-inclinado-banco': 'jMQA3XtJSgo',
  'remo-una-mano-banco': 'ZRSGpBUVcNw',
  'press-hombros-sentado-banco': 'k6tzKisR3NY',
  'curl-predicador-banco': 'vngli9UR6Hw',
  'extension-triceps-sentado-banco': 'b_r_LW4HEcM',
  'sentadilla-banco-copa': '6B04mSVq4qc',
}

export function getExerciseYoutubeId(exerciseId: ExerciseId): string | undefined {
  return EXERCISE_YOUTUBE_IDS[exerciseId]
}

export function youtubeThumbnailUrl(youtubeId: string): string {
  return `https://img.youtube.com/vi/${encodeURIComponent(youtubeId)}/hqdefault.jpg`
}

export function youtubeEmbedUrl(youtubeId: string): string {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?rel=0&modestbranding=1&autoplay=1&playsinline=1`
}

export function youtubeWatchUrl(youtubeId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`
}
