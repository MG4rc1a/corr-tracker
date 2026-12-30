import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
import {
  agruparMateriasPorAnio,
  obtenerCorrelativasHaciaAdelante,
  obtenerEstadoVisual,
  obtenerRequisitosHaciaAtras,
} from '../logic/correlatividades'
import type {
  EstadoRequerido,
  EstadoVisualMateria,
  Materia,
  MateriaEnPlan,
  PlanEstudio,
  ProgresoEstudianteData,
  TipoVista,
} from '../types'
import { MateriaCard } from './MateriaCard'
import type { ConfigPersonalizacion, TemaColor } from './uiTypes'

interface GrafoViewProps {
  plan: PlanEstudio
  materiasById: Map<string, Materia>
  progreso: ProgresoEstudianteData
  vista: TipoVista
  tema: TemaColor
  config: ConfigPersonalizacion
  orientacion: 'vertical' | 'horizontal'
  hoverId: string | null
  onHoverChange: (id: string | null) => void
  onToggleEstado: (materiaEnPlanId: string, materiaId: string) => void
}

interface Arista {
  key: string
  fromId: string
  toId: string
  d: string
  estadoOrigen: EstadoVisualMateria
  tipo:
    | 'normal'
    | 'requisito-aprobada-ok'
    | 'requisito-falta-aprobada'
    | 'requisito-falta-regular'
    | 'desbloqueada'
    | 'tenue'
}

function clasesCompacto(estado: EstadoVisualMateria, tema: TemaColor): { card: string; dot: string } {
  if (tema === 'dark') {
    const map: Record<EstadoVisualMateria, { card: string; dot: string }> = {
      APROBADA: { card: 'border-emerald-500/80 bg-[#14213d] text-white', dot: 'bg-emerald-400' },
      REGULAR: { card: 'border-[#fca311] bg-[#14213d] text-white', dot: 'bg-[#fca311]' },
      CURSANDO: { card: 'border-sky-400/80 bg-[#14213d] text-white', dot: 'bg-sky-400' },
      HABILITADA: { card: 'border-[#2e4270] bg-[#14213d]/80 text-white', dot: 'bg-[#e5e5e5]' },
      BLOQUEADA: { card: 'border-[#1f2c48] bg-[#0a0f1c] text-[#94a3b8]/70', dot: 'bg-[#475569]' },
    }
    return map[estado]
  }
  const mapLight: Record<EstadoVisualMateria, { card: string; dot: string }> = {
    APROBADA: { card: 'border-emerald-500 bg-white text-[#14213d]', dot: 'bg-emerald-500' },
    REGULAR: { card: 'border-[#fca311] bg-[#fff7e6] text-[#14213d]', dot: 'bg-[#fca311]' },
    CURSANDO: { card: 'border-sky-500 bg-white text-[#14213d]', dot: 'bg-sky-500' },
    HABILITADA: { card: 'border-[#d4d4d4] bg-white text-[#14213d]', dot: 'bg-[#14213d]' },
    BLOQUEADA: { card: 'border-[#d4d4d4] bg-[#e5e5e5]/80 text-[#6b7280]', dot: 'bg-[#9ca3af]' },
  }
  return mapLight[estado]
}

export function GrafoView({
  plan,
  materiasById,
  progreso,
  vista,
  tema,
  config,
  orientacion,
  hoverId,
  onHoverChange,
  onToggleEstado,
}: GrafoViewProps) {
  const [compacto, setCompacto] = useState(false)
  const esHorizontal = orientacion === 'horizontal'

  const containerRef = useRef<HTMLDivElement | null>(null)
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const [aristas, setAristas] = useState<Arista[]>([])
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 })

  const bloquesAnio = useMemo(() => agruparMateriasPorAnio(plan.materias), [plan.materias])

  const requisitosHover = useMemo(
    () =>
      hoverId
        ? obtenerRequisitosHaciaAtras(hoverId, plan, vista, config.nivelHover)
        : new Map<string, EstadoRequerido>(),
    [hoverId, plan, vista, config.nivelHover],
  )

  const desbloqueaHover = useMemo(
    () =>
      hoverId
        ? new Set(obtenerCorrelativasHaciaAdelante(hoverId, plan, vista))
        : new Set<string>(),
    [hoverId, plan, vista],
  )

  const conexiones = useMemo(() => {
    const lista: {
      key: string
      fromId: string
      toId: string
      estadoRequerido: EstadoRequerido
    }[] = []
    for (const mep of plan.materias) {
      for (const cor of mep.correlativas) {
        if (cor.tipoVista === vista) {
          lista.push({
            key: `${cor.requisitoId}->${mep.id}:${vista}`,
            fromId: cor.requisitoId,
            toId: mep.id,
            estadoRequerido: cor.estadoRequerido,
          })
        }
      }
    }
    return lista
  }, [plan.materias, vista])

  const recalcularAristas = useCallback(() => {
    const container = containerRef.current
    if (!container) return

    const containerRect = container.getBoundingClientRect()
    setSvgSize({
      width: container.scrollWidth,
      height: container.scrollHeight,
    })

    const rects = new Map<
      string,
      { left: number; right: number; top: number; bottom: number; cx: number; cy: number }
    >()
    for (const [id, el] of nodeRefs.current.entries()) {
      const r = el.getBoundingClientRect()
      const left = r.left - containerRect.left + container.scrollLeft
      const right = r.right - containerRect.left + container.scrollLeft
      const top = r.top - containerRect.top + container.scrollTop
      const bottom = r.bottom - containerRect.top + container.scrollTop
      rects.set(id, {
        left,
        right,
        top,
        bottom,
        cx: (left + right) / 2,
        cy: (top + bottom) / 2,
      })
    }

    // Si distribuirEntradas está activo, ordenamos las aristas entrantes por la posición
    // del origen en el eje transversal para repartirlas uniformemente sin cruces innecesarios.
    const slotPorArista = new Map<string, { idx: number; total: number }>()
    if (config.distribuirEntradas) {
      const entrantes = new Map<string, typeof conexiones>()
      for (const con of conexiones) {
        const lista = entrantes.get(con.toId) ?? []
        lista.push(con)
        entrantes.set(con.toId, lista)
      }
      for (const lista of entrantes.values()) {
        lista.sort((a, b) =>
          esHorizontal
            ? (rects.get(a.fromId)?.cy ?? 0) - (rects.get(b.fromId)?.cy ?? 0)
            : (rects.get(a.fromId)?.cx ?? 0) - (rects.get(b.fromId)?.cx ?? 0),
        )
        lista.forEach((con, idx) => {
          slotPorArista.set(con.key, { idx, total: lista.length })
        })
      }
    }

    const mepPorId = new Map(plan.materias.map((m) => [m.id, m]))
    const nuevas: Arista[] = []

    for (const con of conexiones) {
      const from = rects.get(con.fromId)
      const to = rects.get(con.toId)
      const fromMep = mepPorId.get(con.fromId)
      if (!from || !to || !fromMep) continue

      const estadoOrigen = obtenerEstadoVisual(fromMep, plan, progreso, vista)
      const slot = slotPorArista.get(con.key)

      let d: string
      if (esHorizontal) {
        // Flujo horizontal: desde borde derecho-centro hacia borde izquierdo
        const startX = from.right
        const startY = from.cy
        const endX = to.left
        let endY = to.cy
        if (slot && slot.total > 1) {
          const pad = Math.min(12, (to.bottom - to.top) * 0.14)
          const usable = Math.max(0, to.bottom - to.top - pad * 2)
          endY = to.top + pad + (usable * (slot.idx + 0.5)) / slot.total
        }
        const mismaColumna = to.left < from.right - 8
        if (mismaColumna) {
          // Curva en forma de S abierta cuya tangente final acompaña la pendiente del cuerpo
          const padX = 48
          const rightX = Math.max(from.right, to.right) + padX
          const leftX = Math.min(from.left, to.left) - padX
          const midY = (startY + endY) / 2
          const midX = (startX + endX) / 2
          const rightY = startY + (midY - startY) * 0.22
          const leftY = endY - (endY - midY) * 0.22
          d = `M ${startX} ${startY} C ${rightX} ${rightY}, ${rightX} ${midY}, ${midX} ${midY} C ${leftX} ${midY}, ${leftX} ${leftY}, ${endX} ${endY}`
        } else {
          // Curva abierta entre columnas con ángulo de entrada acotado a ±45° de la horizontal
          const dx = endX - startX
          const dy = endY - startY
          const lead = Math.max(40, Math.abs(dx) * 0.55)
          const clampedVy = Math.max(-lead, Math.min(lead, dy * 0.35))
          const c1x = startX + lead
          const c1y = startY + clampedVy
          const c2x = endX - lead
          const c2y = endY - clampedVy
          d = `M ${startX} ${startY} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${endX} ${endY}`
        }
      } else {
        // Flujo vertical: curva abierta con ángulo de entrada acotado a ±45° de la vertical
        const startX = from.cx
        const startY = from.bottom
        let endX = to.cx
        if (slot && slot.total > 1) {
          const pad = Math.min(18, (to.right - to.left) * 0.12)
          const usable = Math.max(0, to.right - to.left - pad * 2)
          endX = to.left + pad + (usable * (slot.idx + 0.5)) / slot.total
        }
        const endY = to.top
        const dx = endX - startX
        const dy = endY - startY
        const lead = Math.max(40, Math.abs(dy) * 0.55)
        const clampedVx = Math.max(-lead, Math.min(lead, dx * 0.35))
        const c1x = startX + clampedVx
        const c1y = startY + lead
        const c2x = endX - clampedVx
        const c2y = endY - lead
        d = `M ${startX} ${startY} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${endX} ${endY}`
      }

      let tipo: Arista['tipo'] = 'normal'
      if (hoverId) {
        const esRequisitoActivo =
          con.toId === hoverId || requisitosHover.has(con.toId)
        if (esRequisitoActivo && requisitosHover.has(con.fromId)) {
          if (estadoOrigen === 'APROBADA') {
            tipo = 'requisito-aprobada-ok'
          } else if (con.estadoRequerido === 'APROBADA') {
            tipo = 'requisito-falta-aprobada'
          } else {
            tipo = 'requisito-falta-regular'
          }
        } else if (con.fromId === hoverId) {
          tipo = 'desbloqueada'
        } else {
          tipo = 'tenue'
        }
      }

      nuevas.push({
        key: con.key,
        fromId: con.fromId,
        toId: con.toId,
        d,
        estadoOrigen,
        tipo,
      })
    }

    setAristas(nuevas)
  }, [
    conexiones,
    hoverId,
    requisitosHover,
    plan,
    progreso,
    vista,
    config.distribuirEntradas,
    esHorizontal,
  ])

  useLayoutEffect(() => {
    recalcularAristas()
  }, [recalcularAristas, bloquesAnio, compacto, esHorizontal])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const ro = new ResizeObserver(() => recalcularAristas())
    ro.observe(container)
    window.addEventListener('resize', recalcularAristas)

    return () => {
      ro.disconnect()
      window.removeEventListener('resize', recalcularAristas)
    }
  }, [recalcularAristas])

  const dark = tema === 'dark'
  const panelCls = dark
    ? 'border-[#14213d] bg-[#14213d]/45'
    : 'border-[#d4d4d4] bg-[#ffffff] shadow-sm'

  const colorRequisitoRegular = config.colores.faltaRegular
  const colorRequisitoAprobada = config.colores.faltaAprobada
  const colorRequisitoOk = config.colores.aprobadaOk
  const colorDesbloqueada = config.colores.desbloqueada

  const colorPorEstado: Record<EstadoVisualMateria, string> = {
    APROBADA: '#10b981',
    REGULAR: '#fca311',
    CURSANDO: '#38bdf8',
    HABILITADA: dark ? '#64748b' : '#94a3b8',
    BLOQUEADA: dark ? '#3b5280' : '#bdbdbd',
  }

  const toggleBtnCls = compacto
    ? 'border-[#fca311] bg-[#fca311] text-[#000000]'
    : dark
      ? 'border-[#22345c] bg-[#14213d] text-[#ffffff] hover:border-[#fca311]/70'
      : 'border-[#d4d4d4] bg-[#ffffff] text-[#14213d] hover:border-[#fca311]'

  const renderNodo = (mep: MateriaEnPlan) => {
    const estadoVisual = obtenerEstadoVisual(mep, plan, progreso, vista)
    const requisitoRequerido = requisitosHover.get(mep.id)
    const esDesbloqueada = desbloqueaHover.has(mep.id)
    const materia = materiasById.get(mep.materiaId)
    const atenuada =
      hoverId !== null &&
      hoverId !== mep.id &&
      requisitoRequerido === undefined &&
      !esDesbloqueada
    const opacidadCls = atenuada ? 'z-0 opacity-25' : 'z-20 opacity-100'

    if (compacto) {
      const { card, dot } = clasesCompacto(estadoVisual, tema)
      const colorAnilloCompacto =
        requisitoRequerido !== undefined && estadoVisual === 'APROBADA'
          ? config.colores.aprobadaOk
          : requisitoRequerido === 'APROBADA'
            ? config.colores.faltaAprobada
            : requisitoRequerido === 'REGULAR'
              ? config.colores.faltaRegular
              : esDesbloqueada
                ? config.colores.desbloqueada
                : null

      const detalleHover =
        requisitoRequerido !== undefined && estadoVisual === 'APROBADA'
          ? ' · Aprobada'
          : requisitoRequerido === 'APROBADA'
            ? ' · Req. Aprobada'
            : requisitoRequerido === 'REGULAR'
              ? ' · Req. Regular'
              : esDesbloqueada
                ? ' · Desbloqueada'
                : ''

      return (
        <div
          key={mep.id}
          ref={(el) => {
            if (el) nodeRefs.current.set(mep.id, el)
            else nodeRefs.current.delete(mep.id)
          }}
          className={`relative w-fit min-w-[92px] max-w-[138px] transition-opacity duration-150 ${opacidadCls}`}
        >
          <button
            type="button"
            onClick={() => onToggleEstado(mep.id, mep.materiaId)}
            onMouseEnter={() => onHoverChange(mep.id)}
            onMouseLeave={() => onHoverChange(null)}
            title={`${materia?.codigo ?? mep.materiaId} — ${materia?.nombre ?? mep.materiaId} (${estadoVisual}${detalleHover})`}
            style={
              colorAnilloCompacto
                ? { boxShadow: `0 0 0 2px ${colorAnilloCompacto}` }
                : undefined
            }
            className={`flex w-full items-center gap-1.5 rounded-md border px-2 py-1 text-left transition ${card}`}
          >
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
            <span className="truncate text-[10px] font-medium">
              <span className="font-mono opacity-70">{materia?.codigo ?? ''}</span>{' '}
              {materia?.nombreCorto ?? materia?.nombre ?? mep.materiaId}
            </span>
          </button>
        </div>
      )
    }

    return (
      <div
        key={mep.id}
        ref={(el) => {
          if (el) nodeRefs.current.set(mep.id, el)
          else nodeRefs.current.delete(mep.id)
        }}
        className={`relative w-fit min-w-[110px] max-w-[185px] transition-opacity duration-150 ${opacidadCls}`}
      >
        <MateriaCard
          mep={mep}
          materia={materia}
          estadoVisual={estadoVisual}
          requisitoRequerido={requisitoRequerido}
          esDesbloqueada={esDesbloqueada}
          esHover={hoverId === mep.id}
          estilo="grafo"
          tema={tema}
          coloresHover={config.colores}
          onClick={() => onToggleEstado(mep.id, mep.materiaId)}
          onMouseEnter={() => onHoverChange(mep.id)}
          onMouseLeave={() => onHoverChange(null)}
        />
      </div>
    )
  }

  const strokeDasharray =
    config.estiloLinea === 'punteada'
      ? `2 ${config.espaciadoLinea}`
      : config.estiloLinea === 'discontinua'
        ? `10 ${config.espaciadoLinea}`
        : undefined

  const renderMarkerPath = (color: string) =>
    config.tipoFlecha === 'abierta' ? (
      <path
        d="M 1 1 L 8 5 L 1 9"
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ) : (
      <path d="M 0 1 L 10 5 L 0 9 z" fill={color} />
    )

  return (
    <div className="flex flex-col gap-3">
      {/* Barra de opciones específica del Grafo */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setCompacto((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${toggleBtnCls}`}
        >
          {compacto ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
          Compacto
        </button>
      </div>

      <div
        ref={containerRef}
        className={`relative overflow-x-auto rounded-2xl border ${panelCls} ${
          compacto ? 'p-3' : 'p-4'
        } ${esHorizontal ? 'px-14' : ''}`}
      >
        {/* Capa SVG para flechas dirigidas verticales */}
        <svg
          width={svgSize.width}
          height={svgSize.height}
          className="pointer-events-none absolute inset-0 z-10"
          aria-hidden="true"
        >
          <defs>
            <marker
              id="arrow-requisito-aprobada-ok"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              {renderMarkerPath(colorRequisitoOk)}
            </marker>
            <marker
              id="arrow-requisito-falta-aprobada"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              {renderMarkerPath(colorRequisitoAprobada)}
            </marker>
            <marker
              id="arrow-requisito-falta-regular"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              {renderMarkerPath(colorRequisitoRegular)}
            </marker>
            <marker
              id="arrow-desbloqueada"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              {renderMarkerPath(colorDesbloqueada)}
            </marker>
            {(['APROBADA', 'REGULAR', 'CURSANDO', 'HABILITADA', 'BLOQUEADA'] as const).map(
              (estado) => (
                <marker
                  key={estado}
                  id={`arrow-estado-${estado}`}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  {renderMarkerPath(colorPorEstado[estado])}
                </marker>
              ),
            )}
          </defs>

          {aristas.map((arista) => {
            const stroke =
              arista.tipo === 'requisito-aprobada-ok'
                ? colorRequisitoOk
                : arista.tipo === 'requisito-falta-aprobada'
                  ? colorRequisitoAprobada
                  : arista.tipo === 'requisito-falta-regular'
                    ? colorRequisitoRegular
                    : arista.tipo === 'desbloqueada'
                      ? colorDesbloqueada
                      : colorPorEstado[arista.estadoOrigen]

            const resaltada =
              arista.tipo === 'requisito-aprobada-ok' ||
              arista.tipo === 'requisito-falta-aprobada' ||
              arista.tipo === 'requisito-falta-regular' ||
              arista.tipo === 'desbloqueada'

            const strokeWidth = resaltada ? 2.5 : 1.5

            const opacity =
              arista.tipo === 'tenue'
                ? 0.1
                : arista.tipo === 'normal'
                  ? arista.estadoOrigen === 'BLOQUEADA'
                    ? config.opacidadAristas * 0.6
                    : config.opacidadAristas
                  : 1

            const markerEnd =
              config.tipoFlecha === 'ninguna'
                ? undefined
                : arista.tipo === 'requisito-aprobada-ok'
                  ? 'url(#arrow-requisito-aprobada-ok)'
                  : arista.tipo === 'requisito-falta-aprobada'
                    ? 'url(#arrow-requisito-falta-aprobada)'
                    : arista.tipo === 'requisito-falta-regular'
                      ? 'url(#arrow-requisito-falta-regular)'
                      : arista.tipo === 'desbloqueada'
                        ? 'url(#arrow-desbloqueada)'
                        : `url(#arrow-estado-${arista.estadoOrigen})`

            return (
              <path
                key={arista.key}
                d={arista.d}
                fill="none"
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                opacity={opacity}
                markerEnd={markerEnd}
                className="transition-opacity duration-150"
              />
            )
          })}
        </svg>

        {/* Capas por Año: vertical (1º arriba → 5º abajo) o horizontal (1º izquierda → 5º derecha) */}
        {esHorizontal ? (
          <div
            className={`relative flex w-full min-w-max items-start justify-between ${
              compacto ? 'gap-4' : 'gap-6'
            }`}
          >
            {bloquesAnio.map((bloque) => (
              <section key={bloque.anio} className={`flex flex-col ${compacto ? 'gap-2.5' : 'gap-4'}`}>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider opacity-65">
                    {bloque.anio}º Año
                  </span>
                  <div className="h-px flex-1 bg-current opacity-15" />
                </div>

                <div className={`flex flex-1 flex-col justify-center ${compacto ? 'gap-4' : 'gap-6'}`}>
                  {bloque.cuat1.length > 0 && (
                    <div className="flex flex-col items-center gap-1.5">
                      {!compacto && (
                        <span className="text-[10px] font-medium uppercase tracking-wider opacity-45">
                          1º C
                        </span>
                      )}
                      <div className={`flex flex-col items-center ${compacto ? 'gap-2' : 'gap-3'}`}>
                        {bloque.cuat1.map(renderNodo)}
                      </div>
                    </div>
                  )}

                  {bloque.anuales.length > 0 && (
                    <div className="flex flex-col items-center gap-1.5">
                      {!compacto && (
                        <span className="text-[10px] font-medium uppercase tracking-wider opacity-45">
                          Anual
                        </span>
                      )}
                      <div className={`flex flex-col items-center ${compacto ? 'gap-2' : 'gap-3'}`}>
                        {bloque.anuales.map(renderNodo)}
                      </div>
                    </div>
                  )}

                  {bloque.cuat2.length > 0 && (
                    <div className="flex flex-col items-center gap-1.5">
                      {!compacto && (
                        <span className="text-[10px] font-medium uppercase tracking-wider opacity-45">
                          2º C
                        </span>
                      )}
                      <div className={`flex flex-col items-center ${compacto ? 'gap-2' : 'gap-3'}`}>
                        {bloque.cuat2.map(renderNodo)}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className={`relative flex flex-col ${compacto ? 'gap-3.5' : 'gap-8'}`}>
            {bloquesAnio.map((bloque) => (
              <section
                key={bloque.anio}
                className={`flex flex-col ${compacto ? 'gap-2' : 'gap-5'}`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider opacity-65">
                    {bloque.anio}º Año
                  </span>
                  <div className="h-px flex-1 bg-current opacity-15" />
                </div>

                {bloque.cuat1.length > 0 && (
                  <div className="flex flex-col items-center gap-1.5">
                    {!compacto && (
                      <span className="text-[10px] font-medium uppercase tracking-wider opacity-45">
                        1º Cuatrimestre
                      </span>
                    )}
                    <div
                      className={`flex flex-wrap justify-center ${compacto ? 'gap-1.5 sm:gap-2.5' : 'gap-2.5 sm:gap-5'}`}
                    >
                      {bloque.cuat1.map(renderNodo)}
                    </div>
                  </div>
                )}

                {bloque.anuales.length > 0 && (
                  <div className="flex flex-col items-center gap-1.5">
                    {!compacto && (
                      <span className="text-[10px] font-medium uppercase tracking-wider opacity-45">
                        Anual
                      </span>
                    )}
                    <div
                      className={`flex flex-wrap justify-center ${compacto ? 'gap-1.5 sm:gap-2.5' : 'gap-2.5 sm:gap-5'}`}
                    >
                      {bloque.anuales.map(renderNodo)}
                    </div>
                  </div>
                )}

                {bloque.cuat2.length > 0 && (
                  <div className="flex flex-col items-center gap-1.5">
                    {!compacto && (
                      <span className="text-[10px] font-medium uppercase tracking-wider opacity-45">
                        2º Cuatrimestre
                      </span>
                    )}
                    <div
                      className={`flex flex-wrap justify-center ${compacto ? 'gap-1.5 sm:gap-2.5' : 'gap-2.5 sm:gap-5'}`}
                    >
                      {bloque.cuat2.map(renderNodo)}
                    </div>
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
