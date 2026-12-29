import {
  BookOpen,
  CalendarRange,
  CheckCircle2,
  CircleDot,
  Clock,
  Lock,
} from 'lucide-react'
import type {
  EstadoRequerido,
  EstadoVisualMateria,
  Materia,
  MateriaEnPlan,
} from '../types'
import {
  COLORES_HOVER_DEFAULT,
  type ConfigColoresHover,
  type EstiloLayout,
  type TemaColor,
} from './uiTypes'

interface MateriaCardProps {
  mep: MateriaEnPlan
  materia?: Materia
  estadoVisual: EstadoVisualMateria
  requisitoRequerido?: EstadoRequerido
  esDesbloqueada: boolean
  esHover: boolean
  estilo: EstiloLayout
  tema: TemaColor
  coloresHover?: ConfigColoresHover
  onClick: () => void
  onMouseEnter: () => void
  onMouseLeave: () => void
}

const ETIQUETA_ESTADO: Record<EstadoVisualMateria, string> = {
  APROBADA: 'Aprobada',
  REGULAR: 'Regular',
  CURSANDO: 'Cursando',
  HABILITADA: 'Habilitada',
  BLOQUEADA: 'Bloqueada',
}

function renderIconoEstado(estado: EstadoVisualMateria) {
  const cls = 'h-3 w-3 shrink-0'
  switch (estado) {
    case 'APROBADA':
      return <CheckCircle2 className={cls} />
    case 'REGULAR':
      return <Clock className={cls} />
    case 'CURSANDO':
      return <BookOpen className={cls} />
    case 'HABILITADA':
      return <CircleDot className={cls} />
    case 'BLOQUEADA':
      return <Lock className={cls} />
  }
}

function clasesPorEstado(
  estado: EstadoVisualMateria,
  tema: TemaColor,
): { card: string; badge: string } {
  if (tema === 'dark') {
    const map: Record<EstadoVisualMateria, { card: string; badge: string }> = {
      APROBADA: {
        card: 'border-emerald-500/70 bg-[#14213d] text-[#ffffff]',
        badge: 'bg-emerald-500/20 text-emerald-300',
      },
      REGULAR: {
        card: 'border-[#fca311] bg-[#14213d] text-[#ffffff]',
        badge: 'bg-[#fca311]/20 text-[#fca311]',
      },
      CURSANDO: {
        card: 'border-sky-400/70 bg-[#14213d] text-[#ffffff]',
        badge: 'bg-sky-400/20 text-sky-300',
      },
      HABILITADA: {
        card: 'border-[#2e4270] bg-[#14213d]/80 text-[#ffffff] hover:border-[#fca311]/80',
        badge: 'bg-[#000000]/40 text-[#e5e5e5]',
      },
      BLOQUEADA: {
        card: 'border-[#1f2c48] bg-[#0a0f1c] text-[#94a3b8]/70',
        badge: 'bg-[#14213d]/60 text-[#94a3b8]/70',
      },
    }
    return map[estado]
  }

  const mapLight: Record<EstadoVisualMateria, { card: string; badge: string }> = {
    APROBADA: {
      card: 'border-emerald-500 bg-[#ffffff] text-[#14213d]',
      badge: 'bg-emerald-100 text-emerald-800',
    },
    REGULAR: {
      card: 'border-[#fca311] bg-[#fff7e6] text-[#14213d]',
      badge: 'bg-[#fca311]/25 text-[#9a6200]',
    },
    CURSANDO: {
      card: 'border-sky-500 bg-[#ffffff] text-[#14213d]',
      badge: 'bg-sky-100 text-sky-800',
    },
    HABILITADA: {
      card: 'border-[#d4d4d4] bg-[#ffffff] text-[#14213d] hover:border-[#fca311]',
      badge: 'bg-[#e5e5e5] text-[#14213d]',
    },
    BLOQUEADA: {
      card: 'border-[#d4d4d4] bg-[#e5e5e5]/75 text-[#6b7280]',
      badge: 'bg-[#d4d4d4]/70 text-[#6b7280]',
    },
  }
  return mapLight[estado]
}

export function MateriaCard({
  mep,
  materia,
  estadoVisual,
  requisitoRequerido,
  esDesbloqueada,
  esHover,
  estilo,
  tema,
  coloresHover = COLORES_HOVER_DEFAULT,
  onClick,
  onMouseEnter,
  onMouseLeave,
}: MateriaCardProps) {
  const { card, badge } = clasesPorEstado(estadoVisual, tema)

  const reqCumplido = requisitoRequerido !== undefined && estadoVisual === 'APROBADA'
  const reqFaltaAprobada =
    requisitoRequerido === 'APROBADA' && estadoVisual !== 'APROBADA'
  const reqFaltaRegular =
    requisitoRequerido === 'REGULAR' && estadoVisual !== 'APROBADA'

  let colorAnillo: string | null = null
  let etiquetaFlotante: { texto: string; bg: string; fg: string } | null = null

  if (reqCumplido) {
    colorAnillo = coloresHover.aprobadaOk
    etiquetaFlotante = {
      texto: 'Aprobada',
      bg: coloresHover.aprobadaOk,
      fg: '#ffffff',
    }
  } else if (reqFaltaAprobada) {
    colorAnillo = coloresHover.faltaAprobada
    etiquetaFlotante = {
      texto: 'Req. Aprobada',
      bg: coloresHover.faltaAprobada,
      fg: '#ffffff',
    }
  } else if (reqFaltaRegular) {
    colorAnillo = coloresHover.faltaRegular
    etiquetaFlotante = {
      texto: 'Req. Regular',
      bg: coloresHover.faltaRegular,
      fg: '#000000',
    }
  } else if (esDesbloqueada) {
    colorAnillo = coloresHover.desbloqueada
    etiquetaFlotante = {
      texto: 'Desbloqueada',
      bg: coloresHover.desbloqueada,
      fg: '#ffffff',
    }
  }

  const anillo =
    !colorAnillo && esHover
      ? tema === 'dark'
        ? 'ring-1 ring-[#ffffff]/40'
        : 'ring-1 ring-[#14213d]/40'
      : ''

  const radio =
    estilo === 'bento' ? 'rounded-xl p-2 sm:p-3' : 'rounded-lg p-2 sm:p-2.5'
  const esAnual = mep.regimen === 'ANUAL'
  const nombre = materia?.nombreCorto ?? materia?.nombre ?? mep.materiaId
  const codigo = materia?.codigo ?? mep.materiaId

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      title={materia?.nombre ?? mep.materiaId}
      style={colorAnillo ? { boxShadow: `0 0 0 2px ${colorAnillo}` } : undefined}
      className={`group relative flex w-full flex-col justify-between border text-left transition duration-150 ${radio} ${card} ${anillo}`}
    >
      {etiquetaFlotante && (
        <span
          style={{
            backgroundColor: etiquetaFlotante.bg,
            color: etiquetaFlotante.fg,
          }}
          className="pointer-events-none absolute -top-2.5 left-3 z-20 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide shadow-sm"
        >
          {etiquetaFlotante.texto}
        </span>
      )}

      <div className="flex w-full items-center justify-between gap-1.5">
        <span className="font-mono text-[10px] font-medium opacity-75 sm:text-[11px]">
          {codigo}
        </span>
        <span
          title={ETIQUETA_ESTADO[estadoVisual]}
          className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${badge}`}
        >
          {renderIconoEstado(estadoVisual)}
          <span className="hidden sm:inline">{ETIQUETA_ESTADO[estadoVisual]}</span>
        </span>
      </div>

      <p className="mt-1 text-[11px] font-semibold leading-snug sm:mt-1.5 sm:text-xs">
        {nombre}
      </p>

      <div className="mt-1 flex items-center gap-1.5 text-[9px] opacity-75 sm:mt-1.5 sm:text-[10px]">
        {esAnual && (
          <span className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-medium ring-1 ring-current/20">
            <CalendarRange className="h-2.5 w-2.5" />
            Anual
          </span>
        )}
        <span className="truncate">{mep.tipo}</span>
      </div>
    </button>
  )
}
