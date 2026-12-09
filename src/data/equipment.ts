import type { EquipmentId } from './routine'

/**
 * Etiquetas visibles del equipo. Compartidas por el catálogo de programas,
 * el detalle del programa y cualquier otro punto que muestre equipo.
 */
export const EQUIPMENT_LABELS: Record<EquipmentId, string> = {
  bodyweight: 'Peso corporal',
  dumbbell: 'Mancuernas',
  kettlebell: 'Kettlebell',
  'pushup-board': 'Tabla de flexiones',
  'ab-roller': 'Rueda abdominal',
  barbell: 'Barra',
  band: 'Banda elástica',
}
