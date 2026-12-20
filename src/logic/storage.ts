import type { EstadoEstudiante, ProgresoEstudianteData } from '../types'

const STORAGE_KEY = 'corr-tracker:progreso'

const ESTADOS_VALIDOS: ReadonlySet<string> = new Set<EstadoEstudiante>([
  'LIBRE',
  'CURSANDO',
  'REGULAR',
  'APROBADA',
])

/**
 * Carga el progreso del estudiante desde localStorage.
 * Devuelve un objeto vacío si no hay datos o si el contenido es inválido.
 */
export function cargarProgreso(): ProgresoEstudianteData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}

    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {}
    }

    const progreso: ProgresoEstudianteData = {}
    for (const [materiaId, valor] of Object.entries(parsed)) {
      if (typeof valor === 'string' && ESTADOS_VALIDOS.has(valor) && valor !== 'LIBRE') {
        progreso[materiaId] = valor as EstadoEstudiante
      }
    }
    return progreso
  } catch {
    return {}
  }
}

/**
 * Guarda el progreso del estudiante en localStorage.
 */
export function guardarProgreso(progreso: ProgresoEstudianteData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progreso))
  } catch {
  }
}

/**
 * Elimina el progreso guardado en localStorage.
 */
export function limpiarProgreso(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
  }
}
