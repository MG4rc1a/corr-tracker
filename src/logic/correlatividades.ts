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
 * Actualiza el estado de una materia y mantiene la consistencia del grafo en ambos sentidos:
 *
 * - **Hacia atrás (promoción):** al marcar REGULAR o APROBADA, promueve recursivamente
 *   las correlativas al estado mínimo requerido (sin degradar estados superiores).
 *   - REGULAR satisface correlativas de vista CURSAR.
 *   - APROBADA satisface correlativas de vista FINAL y CURSAR.
 *
 * - **Hacia adelante (degradación):** al bajar el estado (ej. APROBADA → LIBRE),
 *   revisa las materias que dependen de ella y las ajusta si dejan de cumplir sus requisitos
 *   (una APROBADA baja a REGULAR si aún cumple CURSAR, o a LIBRE si no; una REGULAR/CURSANDO
 *   baja a LIBRE si deja de cumplir CURSAR).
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

  const estadoPrevio = obtenerEstadoProgreso(progreso, target.materiaId)
  let resultado: ProgresoEstudianteData = { ...progreso }

  // 1) Propagación hacia adelante si se bajó el estado
  if (RANGO_ESTADO[nuevoEstado] < RANGO_ESTADO[estadoPrevio]) {
    resultado = actualizarEstadoProgreso(resultado, target.materiaId, nuevoEstado)

    const cumpleVista = (mep: MateriaEnPlan, tipoVista: TipoVista): boolean =>
      mep.correlativas
        .filter((c) => c.tipoVista === tipoVista)
        .every((cor) => {
          const reqMep = mepPorId.get(cor.requisitoId)
          if (!reqMep) return true
          return cumpleEstadoRequerido(
            obtenerEstadoProgreso(resultado, reqMep.materiaId),
            cor.estadoRequerido,
          )
        })

    let huboCambios = true
    while (huboCambios) {
      huboCambios = false
      for (const mep of plan.materias) {
        const estadoMep = obtenerEstadoProgreso(resultado, mep.materiaId)
        if (estadoMep === 'LIBRE') continue

        const cumpleCursar = cumpleVista(mep, 'CURSAR')
        const cumpleFinal = cumpleVista(mep, 'FINAL')

        if (estadoMep === 'APROBADA' && (!cumpleCursar || !cumpleFinal)) {
          const degradado: EstadoEstudiante = cumpleCursar ? 'REGULAR' : 'LIBRE'
          resultado = actualizarEstadoProgreso(resultado, mep.materiaId, degradado)
          huboCambios = true
        } else if (
          (estadoMep === 'REGULAR' || estadoMep === 'CURSANDO') &&
          !cumpleCursar
        ) {
          resultado = actualizarEstadoProgreso(resultado, mep.materiaId, 'LIBRE')
          huboCambios = true
        }
      }
    }

    return resultado
  }

  // 2) Si es LIBRE o CURSANDO sin degradación, solo actualiza la materia
  if (nuevoEstado === 'LIBRE' || nuevoEstado === 'CURSANDO') {
    return actualizarEstadoProgreso(resultado, target.materiaId, nuevoEstado)
  }

  // 3) Propagación hacia atrás (promoción) si se subió a REGULAR o APROBADA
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
 * Obtiene un mapa con los IDs de MateriaEnPlan que son requisito (hacia atrás)
 * hasta `maxNivel` saltos, junto con el estado más estricto requerido
 * (APROBADA > REGULAR) en la vista seleccionada.
 * - `maxNivel = 1` (por defecto): solo correlativas inmediatas.
 */
export function obtenerRequisitosHaciaAtras(
  materiaEnPlanId: string,
  plan: PlanEstudio,
  tipoVista: TipoVista,
  maxNivel = 1,
): Map<string, EstadoRequerido> {
  const mapa = new Map<string, EstadoRequerido>()
  if (maxNivel <= 0) return mapa

  const mepPorId = new Map(plan.materias.map((m) => [m.id, m]))
  const cola: { id: string; nivel: number }[] = [{ id: materiaEnPlanId, nivel: 0 }]
  const visitados = new Set<string>([materiaEnPlanId])

  while (cola.length > 0) {
    const actual = cola.shift()
    if (!actual || actual.nivel >= maxNivel) continue

    const mep = mepPorId.get(actual.id)
    if (!mep) continue

    for (const c of mep.correlativas) {
      if (c.tipoVista !== tipoVista) continue
      const previo = mapa.get(c.requisitoId)
      if (!previo || c.estadoRequerido === 'APROBADA') {
        mapa.set(c.requisitoId, c.estadoRequerido)
      }
      if (!visitados.has(c.requisitoId)) {
        visitados.add(c.requisitoId)
        cola.push({ id: c.requisitoId, nivel: actual.nivel + 1 })
      }
    }
  }

  return mapa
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
  return [...obtenerRequisitosHaciaAtras(materiaEnPlanId, plan, tipoVista, 1).keys()]
}

export interface GrupoAnio {
  anio: number
  cuat1: MateriaEnPlan[]
  anuales: MateriaEnPlan[]
  cuat2: MateriaEnPlan[]
}

/**
 * Agrupa las materias de un plan por año, separando 1º cuatrimestre,
 * anuales y 2º cuatrimestre, ordenados ascendentemente por año.
 */
export function agruparMateriasPorAnio(materias: MateriaEnPlan[]): GrupoAnio[] {
  const mapa = new Map<number, GrupoAnio>()

  for (const mep of materias) {
    let grupo = mapa.get(mep.anio)
    if (!grupo) {
      grupo = { anio: mep.anio, cuat1: [], anuales: [], cuat2: [] }
      mapa.set(mep.anio, grupo)
    }

    if (mep.regimen === 'ANUAL' || mep.cuatrimestre === null || mep.cuatrimestre === 1) {
      grupo.cuat1.push(mep)
    } else {
      grupo.cuat2.push(mep)
    }
  }

  return [...mapa.values()].sort((a, b) => a.anio - b.anio)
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
