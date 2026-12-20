import type {
  Correlatividad,
  EstadoEstudiante,
  EstadoRequerido,
  EstadoVisualMateria,
  MateriaEnPlan,
  PlanEstudio,
  ProgresoEstudianteData,
  ReglaEspecial,
  TipoVista,
} from '../types'

export interface ResultadoEvaluacion {
  habilitada: boolean
  correlativasFaltantes: Correlatividad[]
  reglasIncumplidas: ReglaEspecial[]
}

/**
 * Devuelve el estado del estudiante para una materia (LIBRE por defecto).
 */
export function obtenerEstadoProgreso(
  progreso: ProgresoEstudianteData,
  materiaId: string,
): EstadoEstudiante {
  return progreso[materiaId] ?? 'LIBRE'
}

/**
 * Actualiza de forma inmutable el progreso de una materia.
 * Si el nuevo estado es LIBRE, elimina la clave para mantener limpio el JSON.
 */
export function actualizarEstadoProgreso(
  progreso: ProgresoEstudianteData,
  materiaId: string,
  nuevoEstado: EstadoEstudiante,
): ProgresoEstudianteData {
  if (nuevoEstado === 'LIBRE') {
    const { [materiaId]: _, ...resto } = progreso
    return resto
  }
  return { ...progreso, [materiaId]: nuevoEstado }
}

/**
 * Jerarquía numérica para comparar qué estado es más avanzado y evitar degradar estados.
 */
const RANGO_ESTADO: Record<EstadoEstudiante, number> = {
  LIBRE: 0,
  CURSANDO: 1,
  REGULAR: 2,
  APROBADA: 3,
}

/**
 * Actualiza el estado de una materia y, si se marca como REGULAR o APROBADA,
 * propaga hacia atrás (backtracking) el estado mínimo requerido a sus correlativas
 * sin degradar materias que ya estén en un estado igual o superior.
 *
 * - Al marcar REGULAR: satisface correlativas de vista CURSAR.
 * - Al marcar APROBADA: satisface correlativas de vista FINAL y CURSAR.
 * - Al marcar LIBRE o CURSANDO: solo actualiza la materia seleccionada.
 */
export function aplicarEstadoConCorrelativas(
  plan: PlanEstudio,
  progreso: ProgresoEstudianteData,
  materiaEnPlanId: string,
  nuevoEstado: EstadoEstudiante,
): ProgresoEstudianteData {
  const mepPorId = new Map(plan.materias.map((m) => [m.id, m]))
  const target = mepPorId.get(materiaEnPlanId)
  if (!target) return progreso

  if (nuevoEstado === 'LIBRE' || nuevoEstado === 'CURSANDO') {
    return actualizarEstadoProgreso(progreso, target.materiaId, nuevoEstado)
  }

  let resultado: ProgresoEstudianteData = { ...progreso }

  const promover = (mepId: string, estadoMinimo: EstadoEstudiante): void => {
    const mep = mepPorId.get(mepId)
    if (!mep) return

    const estadoActual = obtenerEstadoProgreso(resultado, mep.materiaId)
    if (RANGO_ESTADO[estadoActual] >= RANGO_ESTADO[estadoMinimo]) {
      return
    }

    resultado = actualizarEstadoProgreso(resultado, mep.materiaId, estadoMinimo)

    const vistasARevisar: TipoVista[] =
      estadoMinimo === 'APROBADA' ? ['CURSAR', 'FINAL'] : ['CURSAR']

    for (const correlativa of mep.correlativas) {
      if (vistasARevisar.includes(correlativa.tipoVista)) {
        promover(correlativa.requisitoId, correlativa.estadoRequerido)
      }
    }
  }

  promover(materiaEnPlanId, nuevoEstado)
  return resultado
}

/**
 * Ciclo de estado para el modo normal: LIBRE → REGULAR → APROBADA → LIBRE.
 */
export function ciclarEstadoNormal(actual: EstadoEstudiante): EstadoEstudiante {
  switch (actual) {
    case 'LIBRE':
    case 'CURSANDO':
      return 'REGULAR'
    case 'REGULAR':
      return 'APROBADA'
    case 'APROBADA':
      return 'LIBRE'
  }
}

/**
 * Evalúa si el estado actual del estudiante satisface el estado requerido.
 * - REGULAR se cumple con REGULAR o APROBADA.
 * - APROBADA se cumple únicamente con APROBADA.
 */
export function cumpleEstadoRequerido(
  estadoActual: EstadoEstudiante,
  estadoRequerido: EstadoRequerido,
): boolean {
  if (estadoRequerido === 'APROBADA') {
    return estadoActual === 'APROBADA'
  }
  return estadoActual === 'REGULAR' || estadoActual === 'APROBADA'
}

/**
 * Cuenta cuántas materias del plan están aprobadas y cuántas regularizadas
 * (incluye las aprobadas, ya que toda materia aprobada fue regularizada).
 */
export function contarEstadosEnPlan(
  plan: PlanEstudio,
  progreso: ProgresoEstudianteData,
): { aprobadas: number; regulares: number } {
  let aprobadas = 0
  let regulares = 0

  for (const mep of plan.materias) {
    const estado = obtenerEstadoProgreso(progreso, mep.materiaId)
    if (estado === 'APROBADA') {
      aprobadas += 1
      regulares += 1
    } else if (estado === 'REGULAR') {
      regulares += 1
    }
  }

  return { aprobadas, regulares }
}

/**
 * Evalúa las correlatividades y reglas especiales de una MateriaEnPlan
 * para una vista dada (CURSAR o FINAL).
 */
export function evaluarRequisitos(
  materiaEnPlan: MateriaEnPlan,
  plan: PlanEstudio,
  progreso: ProgresoEstudianteData,
  tipoVista: TipoVista,
): ResultadoEvaluacion {
  const mepPorId = new Map(plan.materias.map((m) => [m.id, m]))

  const correlativasDeVista = materiaEnPlan.correlativas.filter(
    (c) => c.tipoVista === tipoVista,
  )

  const correlativasFaltantes = correlativasDeVista.filter((correlativa) => {
    const requisitoMep = mepPorId.get(correlativa.requisitoId)
    if (!requisitoMep) return true
    const estadoActual = obtenerEstadoProgreso(progreso, requisitoMep.materiaId)
    return !cumpleEstadoRequerido(estadoActual, correlativa.estadoRequerido)
  })

  const reglasDeVista = (materiaEnPlan.reglasEspeciales ?? []).filter(
    (r) => r.tipoVista === tipoVista,
  )

  const conteo = reglasDeVista.length > 0 ? contarEstadosEnPlan(plan, progreso) : null

  const reglasIncumplidas = reglasDeVista.filter((regla) => {
    if (!conteo) return false
    if (regla.minAprobadas !== undefined && conteo.aprobadas < regla.minAprobadas) {
      return true
    }
    if (regla.minRegulares !== undefined && conteo.regulares < regla.minRegulares) {
      return true
    }
    return false
  })

  return {
    habilitada: correlativasFaltantes.length === 0 && reglasIncumplidas.length === 0,
    correlativasFaltantes,
    reglasIncumplidas,
  }
}

/**
 * Determina el estado visual de una materia en una vista dada:
 * APROBADA, REGULAR, CURSANDO, HABILITADA o BLOQUEADA.
 */
export function obtenerEstadoVisual(
  materiaEnPlan: MateriaEnPlan,
  plan: PlanEstudio,
  progreso: ProgresoEstudianteData,
  tipoVista: TipoVista,
): EstadoVisualMateria {
  const estado = obtenerEstadoProgreso(progreso, materiaEnPlan.materiaId)

  if (estado === 'APROBADA' || estado === 'REGULAR' || estado === 'CURSANDO') {
    return estado
  }

  const { habilitada } = evaluarRequisitos(materiaEnPlan, plan, progreso, tipoVista)
  return habilitada ? 'HABILITADA' : 'BLOQUEADA'
}

/**
 * Obtiene los IDs de MateriaEnPlan que son requisito directo (hacia atrás)
 * de la materia indicada en la vista seleccionada.
 */
export function obtenerCorrelativasHaciaAtras(
  materiaEnPlanId: string,
  plan: PlanEstudio,
  tipoVista: TipoVista,
): string[] {
  const mep = plan.materias.find((m) => m.id === materiaEnPlanId)
  if (!mep) return []

  const ids = mep.correlativas
    .filter((c) => c.tipoVista === tipoVista)
    .map((c) => c.requisitoId)

  return [...new Set(ids)]
}

/**
 * Obtiene los IDs de MateriaEnPlan que dependen directamente (hacia adelante)
 * de la materia indicada en la vista seleccionada (qué materias desbloquea).
 */
export function obtenerCorrelativasHaciaAdelante(
  materiaEnPlanId: string,
  plan: PlanEstudio,
  tipoVista: TipoVista,
): string[] {
  const ids = plan.materias
    .filter((mep) =>
      mep.correlativas.some(
        (c) => c.tipoVista === tipoVista && c.requisitoId === materiaEnPlanId,
      ),
    )
    .map((mep) => mep.id)

  return [...new Set(ids)]
}
