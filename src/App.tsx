import { useEffect, useState } from 'react'
import {
  aplicarEstadoConCorrelativas,
  ciclarEstadoNormal,
  obtenerCorrelativasHaciaAdelante,
  obtenerCorrelativasHaciaAtras,
  obtenerEstadoProgreso,
  obtenerEstadoVisual,
} from './logic/correlatividades'
import { cargarProgreso, guardarProgreso, limpiarProgreso } from './logic/storage'
import type {
  CarreraJSON,
  EstadoVisualMateria,
  ProgresoEstudianteData,
  TipoVista,
} from './types'

const ESTILOS_ESTADO: Record<EstadoVisualMateria, string> = {
  APROBADA: 'border-emerald-500 bg-emerald-50 text-emerald-950',
  REGULAR: 'border-amber-500 bg-amber-50 text-amber-950',
  CURSANDO: 'border-sky-500 bg-sky-50 text-sky-950',
  HABILITADA: 'border-blue-400 bg-white text-slate-900',
  BLOQUEADA: 'border-slate-300 bg-slate-100 text-slate-500',
}

export default function App() {
  const [data, setData] = useState<CarreraJSON | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [vista, setVista] = useState<TipoVista>('CURSAR')
  const [progreso, setProgreso] = useState<ProgresoEstudianteData>(() => cargarProgreso())
  const [hoverId, setHoverId] = useState<string | null>(null)

  useEffect(() => {
    fetch('/plan-ejemplo.json')
      .then((res) => {
        if (!res.ok) {
          throw new Error(`No se pudo cargar el plan (HTTP ${res.status})`)
        }
        return res.json() as Promise<CarreraJSON>
      })
      .then((json) => setData(json))
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Error desconocido al cargar el JSON')
      })
  }, [])

  useEffect(() => {
    guardarProgreso(progreso)
  }, [progreso])

  if (error) {
    return (
      <main className="min-h-screen p-6">
        <p className="font-medium text-red-600">Error: {error}</p>
      </main>
    )
  }

  if (!data) {
    return (
      <main className="min-h-screen p-6">
        <p className="text-slate-600">Cargando plan de estudio...</p>
      </main>
    )
  }

  const planActivo = data.planes.find((p) => p.activo) ?? data.planes[0]
  const materiasById = new Map(data.materias.map((m) => [m.id, m]))

  const requisitosHover =
    hoverId && planActivo
      ? new Set(obtenerCorrelativasHaciaAtras(hoverId, planActivo, vista))
      : new Set<string>()
  const desbloqueaHover =
    hoverId && planActivo
      ? new Set(obtenerCorrelativasHaciaAdelante(hoverId, planActivo, vista))
      : new Set<string>()

  const handleToggleEstado = (materiaEnPlanId: string, materiaId: string) => {
    if (!planActivo) return
    setProgreso((prev) => {
      const actual = obtenerEstadoProgreso(prev, materiaId)
      const siguiente = ciclarEstadoNormal(actual)
      return aplicarEstadoConCorrelativas(planActivo, prev, materiaEnPlanId, siguiente)
    })
  }

  const handleLimpiar = () => {
    limpiarProgreso()
    setProgreso({})
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {data.carrera.universidad} · {data.carrera.facultad}
          </p>
          <h1 className="text-2xl font-bold">
            {data.carrera.nombre} ({data.carrera.sigla})
          </h1>
          {planActivo && (
            <p className="text-sm text-slate-600">
              Plan {planActivo.version} — Hacé clic en una materia para ciclar su estado
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-1">
            {(['CURSAR', 'FINAL'] as const).map((opcion) => (
              <button
                key={opcion}
                type="button"
                onClick={() => setVista(opcion)}
                className={`rounded-md px-3 py-1 text-sm font-medium transition ${
                  vista === opcion
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {opcion === 'CURSAR' ? 'Cursar' : 'Final'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleLimpiar}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
          >
            Reiniciar
          </button>
        </div>
      </header>

      {planActivo && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {planActivo.materias.map((mep) => {
            const materia = materiasById.get(mep.materiaId)
            const estadoVisual = obtenerEstadoVisual(mep, planActivo, progreso, vista)
            const esRequisito = requisitosHover.has(mep.id)
            const esDesbloqueada = desbloqueaHover.has(mep.id)

            let anillo = ''
            if (esRequisito) anillo = 'ring-2 ring-orange-400'
            else if (esDesbloqueada) anillo = 'ring-2 ring-violet-500'

            return (
              <li key={mep.id}>
                <button
                  type="button"
                  onClick={() => handleToggleEstado(mep.id, mep.materiaId)}
                  onMouseEnter={() => setHoverId(mep.id)}
                  onMouseLeave={() => setHoverId(null)}
                  className={`w-full rounded-lg border-2 p-4 text-left shadow-sm transition ${ESTILOS_ESTADO[estadoVisual]} ${anillo}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold opacity-75">
                      {materia?.codigo ?? mep.materiaId} · Año {mep.anio}
                      {mep.cuatrimestre ? ` - ${mep.cuatrimestre}º Cuat.` : ' - Anual'}
                    </span>
                    <span className="rounded bg-black/10 px-1.5 py-0.5 text-[11px] font-semibold">
                      {estadoVisual}
                    </span>
                  </div>
                  <p className="mt-1 font-medium">
                    {materia?.nombreCorto ?? materia?.nombre ?? mep.materiaId}
                  </p>
                  <p className="mt-1 text-xs opacity-75">
                    {mep.tipo}
                    {esRequisito && ' · Requisito'}
                    {esDesbloqueada && ' · Desbloqueada'}
                  </p>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
