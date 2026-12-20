import { useEffect, useState } from 'react'
import type { CarreraJSON } from './types'

export default function App() {
  const [data, setData] = useState<CarreraJSON | null>(null)
  const [error, setError] = useState<string | null>(null)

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

  if (error) {
    return (
      <main className="min-h-screen p-6">
        <p className="text-red-600 font-medium">Error: {error}</p>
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

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <header className="mb-6">
        <p className="text-sm font-medium text-slate-500">
          {data.carrera.universidad} · {data.carrera.facultad}
        </p>
        <h1 className="text-2xl font-bold">
          {data.carrera.nombre} ({data.carrera.sigla})
        </h1>
        {planActivo && (
          <p className="text-sm text-slate-600">
            Plan {planActivo.version} — {planActivo.materias.length} materias cargadas
          </p>
        )}
      </header>

      {planActivo && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {planActivo.materias.map((mep) => {
            const materia = materiasById.get(mep.materiaId)
            return (
              <li
                key={mep.id}
                className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
              >
                <p className="text-xs font-semibold text-slate-500">
                  {materia?.codigo ?? mep.materiaId} · Año {mep.anio}
                  {mep.cuatrimestre ? ` - ${mep.cuatrimestre}º Cuat.` : ' - Anual'}
                </p>
                <p className="font-medium">
                  {materia?.nombreCorto ?? materia?.nombre ?? mep.materiaId}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {mep.tipo} · {mep.correlativas.length} correlativa(s)
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
