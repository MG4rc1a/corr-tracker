export type EstiloLayout = 'bento' | 'grafo' | 'grafo-horizontal'
export type TemaColor = 'light' | 'dark'

export const OPCIONES_ESTILO: { id: EstiloLayout; label: string; descripcion: string }[] = [
  { id: 'bento', label: 'Bento', descripcion: 'Tarjetas modulares con resumen' },
  { id: 'grafo', label: 'Grafo', descripcion: 'Grafo vertical (arriba → abajo)' },
  {
    id: 'grafo-horizontal',
    label: 'Grafo Horizontal',
    descripcion: 'Años en columnas (izquierda → derecha)',
  },
]

export interface OpcionCarrera {
  id: string
  label: string
  archivo: string
}

const BASE = import.meta.env.BASE_URL

export const CARRERAS_DISPONIBLES: OpcionCarrera[] = [
  { id: 'unrc-lcc-2024', label: 'UNRC · LCC (2024)', archivo: `${BASE}unrc-lcc-2024.json` },
  {
    id: 'unrc-ac-2024',
    label: 'UNRC · Analista en Computación (2024)',
    archivo: `${BASE}unrc-ac-2024.json`,
  },
]

export interface ConfigColoresHover {
  aprobadaOk: string
  faltaAprobada: string
  faltaRegular: string
  desbloqueada: string
}

export const COLORES_HOVER_DEFAULT: ConfigColoresHover = {
  aprobadaOk: '#10b981',
  faltaAprobada: '#ef4444',
  faltaRegular: '#fca311',
  desbloqueada: '#8b5cf6',
}

export type EstiloLineaArista = 'solida' | 'punteada' | 'discontinua'
export type TipoFlechaArista = 'triangulo' | 'abierta' | 'ninguna'

export interface ConfigPersonalizacion {
  colores: ConfigColoresHover
  nivelHover: number
  opacidadAristas: number
  estiloLinea: EstiloLineaArista
  espaciadoLinea: number
  tipoFlecha: TipoFlechaArista
  distribuirEntradas: boolean
  mostrarOptativas: boolean
  mostrarElectivas: boolean
}

export const CONFIG_PERSONALIZACION_DEFAULT: ConfigPersonalizacion = {
  colores: COLORES_HOVER_DEFAULT,
  nivelHover: 1,
  opacidadAristas: 0.45,
  estiloLinea: 'solida',
  espaciadoLinea: 6,
  tipoFlecha: 'triangulo',
  distribuirEntradas: false,
  mostrarOptativas: false,
  mostrarElectivas: false,
}
