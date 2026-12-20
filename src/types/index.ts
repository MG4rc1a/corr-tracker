export type RegimenMateria = 'CUATRIMESTRAL' | 'ANUAL'

export type TipoMateria =
  | 'OBLIGATORIA'
  | 'OPTATIVA'
  | 'ELECTIVA'
  | 'IDIOMA'
  | 'TESIS'

export type TipoVista = 'CURSAR' | 'FINAL'

export type EstadoRequerido = 'REGULAR' | 'APROBADA'

export type EstadoEstudiante = 'LIBRE' | 'CURSANDO' | 'REGULAR' | 'APROBADA'

export type EstadoVisualMateria =
  | 'BLOQUEADA'
  | 'HABILITADA'
  | 'CURSANDO'
  | 'REGULAR'
  | 'APROBADA'

// Entidades principales del dominio

export interface Carrera {
  id: string
  nombre: string
  sigla: string
  universidad: string
  facultad: string
}

export interface PlanEstudio {
  id: string
  carreraId: string
  version: string
  anioVigencia: number
  activo: boolean
  materias: MateriaEnPlan[]
}

export interface Materia {
  id: string
  codigo: string
  nombre: string
  nombreCorto?: string
}

export interface Correlatividad {
  requisitoId: string
  tipoVista: TipoVista
  estadoRequerido: EstadoRequerido
}

export interface ReglaEspecial {
  descripcion: string
  tipoVista: TipoVista
  minAprobadas?: number
  minRegulares?: number
}

export interface MateriaEnPlan {
  id: string
  materiaId: string
  anio: number
  /** null cuando regimen es 'ANUAL' */
  cuatrimestre: number | null
  regimen: RegimenMateria
  tipo: TipoMateria
  correlativas: Correlatividad[]
  reglasEspeciales?: ReglaEspecial[]
}

/**
 * Formato de archivo JSON declarativo para cargar una carrera,
 * su catálogo de materias y sus planes de estudio.
 */
export interface CarreraJSON {
  carrera: Carrera
  materias: Materia[]
  planes: PlanEstudio[]
}

/**
 * Representación serializable del progreso del estudiante
 * (usa Record en lugar de Map para compatibilidad con JSON / localStorage).
 */
export type ProgresoEstudianteData = Record<string, EstadoEstudiante>
