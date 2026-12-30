import { useEffect, useMemo, useState } from 'react'
import { GrafoView } from './components/GrafoView'
import { Header } from './components/Header'
import { MateriaCard } from './components/MateriaCard'
import { PanelPersonalizacion } from './components/PanelPersonalizacion'
import {
  CARRERAS_DISPONIBLES,
  CONFIG_PERSONALIZACION_DEFAULT,
  type ConfigPersonalizacion,
  type EstiloLayout,
  type TemaColor,
} from './components/uiTypes'
import {
  agruparMateriasPorAnio,
  aplicarEstadoConCorrelativas,
  ciclarEstadoNormal,
  contarEstadosEnPlan,
  obtenerCorrelativasHaciaAdelante,
  obtenerEstadoProgreso,
  obtenerEstadoVisual,
  obtenerRequisitosHaciaAtras,
} from './logic/correlatividades'
import { cargarProgreso, guardarProgreso, limpiarProgreso } from './logic/storage'
import type {
  CarreraJSON,
  EstadoRequerido,
  MateriaEnPlan,
  ProgresoEstudianteData,
  TipoVista,
} from './types'

export default function App() {
  const [carreraId, setCarreraId] = useState<string>(CARRERAS_DISPONIBLES[0].id)
  const [data, setData] = useState<CarreraJSON | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [vista, setVista] = useState<TipoVista>('CURSAR')
  const [estilo, setEstilo] = useState<EstiloLayout>('bento')
  const [tema, setTema] = useState<TemaColor>('dark')
  const [panelAbierto, setPanelAbierto] = useState(false)
  const [config, setConfig] = useState<ConfigPersonalizacion>(
    CONFIG_PERSONALIZACION_DEFAULT,
  )
  const [progreso, setProgreso] = useState<ProgresoEstudianteData>(() =>
    cargarProgreso(),
  )
  const [hoverId, setHoverId] = useState<string | null>(null)

  useEffect(() => {
    const opcion =
      CARRERAS_DISPONIBLES.find((c) => c.id === carreraId) ?? CARRERAS_DISPONIBLES[0]
    let cancelado = false

    fetch(opcion.archivo)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`No se pudo cargar el plan (HTTP ${res.status})`)
        }
        return res.json() as Promise<CarreraJSON>
      })
      .then((json) => {
        if (!cancelado) setData(json)
      })
      .catch((err: unknown) => {
        if (!cancelado) {
          setError(
            err instanceof Error
              ? err.message
              : 'Error desconocido al cargar el JSON',
          )
        }
      })

    return () => {
      cancelado = true
    }
  }, [carreraId])

  useEffect(() => {
    guardarProgreso(progreso)
  }, [progreso])

  useEffect(() => {
    document.documentElement.dataset.tema = tema
  }, [tema])

  const planActivo = data
    ? (data.planes.find((p) => p.activo) ?? data.planes[0])
    : undefined

  const planVisible = useMemo(() => {
    if (!planActivo) return undefined
    const materias = planActivo.materias.filter((mep) => {
      if (mep.tipo === 'OPTATIVA' && !config.mostrarOptativas) return false
      if (mep.tipo === 'ELECTIVA' && !config.mostrarElectivas) return false
      return true
    })
    return { ...planActivo, materias }
  }, [planActivo, config.mostrarOptativas, config.mostrarElectivas])

  const materiasById = useMemo(
    () => new Map(data?.materias.map((m) => [m.id, m]) ?? []),
    [data],
  )

  const gruposAnio = useMemo(
    () => (planVisible ? agruparMateriasPorAnio(planVisible.materias) : []),
    [planVisible],
  )

  const dark = tema === 'dark'
  const fondo = dark
    ? 'bg-[#000000] text-[#ffffff]'
    : 'bg-[#e5e5e5] text-[#14213d]'
  const panel = dark
    ? 'rounded-3xl border-[#14213d] bg-[#14213d]/45'
    : 'rounded-3xl border-[#d4d4d4] bg-[#ffffff] shadow-sm'

  if (error) {
    return (
      <main className={`min-h-screen p-6 ${fondo}`}>
        <p className="font-medium text-red-500">Error: {error}</p>
      </main>
    )
  }

  if (!data || !planActivo || !planVisible) {
    return (
      <main className={`min-h-screen p-6 ${fondo}`}>
        <p className="opacity-70">Cargando plan de estudio...</p>
      </main>
    )
  }

  const requisitosHover = hoverId
    ? obtenerRequisitosHaciaAtras(hoverId, planVisible, vista, config.nivelHover)
    : new Map<string, EstadoRequerido>()
  const desbloqueaHover = hoverId
    ? new Set(obtenerCorrelativasHaciaAdelante(hoverId, planVisible, vista))
    : new Set<string>()

  const { aprobadas, regulares } = contarEstadosEnPlan(planVisible, progreso)
  const totalMaterias = planVisible.materias.length
  const soloRegulares = regulares - aprobadas
  const porcentajeAprobadas =
    totalMaterias > 0 ? Math.round((aprobadas / totalMaterias) * 100) : 0

  const handleToggleEstado = (materiaEnPlanId: string, materiaId: string) => {
    const esTactil =
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: none), (pointer: coarse)').matches

    // En dispositivos táctiles: primer toque selecciona (simula hover),
    // segundo toque sobre la misma materia cambia su estado.
    if (esTactil && hoverId !== materiaEnPlanId) {
      setHoverId(materiaEnPlanId)
      return
    }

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

  const renderCard = (mep: MateriaEnPlan) => (
    <MateriaCard
      key={mep.id}
      mep={mep}
      materia={materiasById.get(mep.materiaId)}
      estadoVisual={obtenerEstadoVisual(mep, planActivo, progreso, vista)}
      requisitoRequerido={requisitosHover.get(mep.id)}
      esDesbloqueada={desbloqueaHover.has(mep.id)}
      esHover={hoverId === mep.id}
      estilo={estilo}
      tema={tema}
      coloresHover={config.colores}
      onClick={() => handleToggleEstado(mep.id, mep.materiaId)}
      onMouseEnter={() => setHoverId(mep.id)}
      onMouseLeave={() => setHoverId(null)}
    />
  )

  return (
    <main className={`min-h-screen transition-colors duration-200 ${fondo}`}>
      <div
        className={`mx-auto p-4 sm:p-6 ${
          estilo === 'grafo-horizontal' ? 'w-full lg:max-w-[78vw]' : 'max-w-7xl'
        }`}
      >
        <Header
          carrera={data.carrera}
          plan={planActivo}
          carreraSeleccionadaId={carreraId}
          vista={vista}
          estilo={estilo}
          tema={tema}
          onChangeCarrera={(id) => {
            setError(null)
            setHoverId(null)
            setCarreraId(id)
          }}
          onChangeVista={setVista}
          onChangeEstilo={setEstilo}
          onToggleTema={() => setTema((t) => (t === 'dark' ? 'light' : 'dark'))}
          onReiniciar={handleLimpiar}
        />

        <div className="min-w-0">
          {estilo === 'bento' && (
              <>
                <section className="mb-4 grid grid-cols-2 gap-2 sm:mb-6 sm:gap-3 lg:grid-cols-4">
                  <div className={`border p-3 sm:p-4 ${panel} col-span-2`}>
                    <p className="text-[10px] font-medium uppercase tracking-wider opacity-60 sm:text-xs">
                      Progreso general
                    </p>
                    <div className="mt-1 flex items-end justify-between sm:mt-2">
                      <p className="text-2xl font-bold sm:text-3xl">{porcentajeAprobadas}%</p>
                      <p className="text-[11px] opacity-65 sm:text-xs">
                        {aprobadas} de {totalMaterias} aprobadas
                      </p>
                    </div>
                    <div
                      className={`mt-2 h-1.5 w-full overflow-hidden rounded-full sm:mt-3 sm:h-2 ${
                        dark ? 'bg-[#000000]/50' : 'bg-[#e5e5e5]'
                      }`}
                    >
                      <div
                        className="h-full rounded-full bg-[#fca311] transition-all duration-300"
                        style={{ width: `${porcentajeAprobadas}%` }}
                      />
                    </div>
                  </div>

                  <div className={`border p-3 sm:p-4 ${panel}`}>
                    <p className="text-[10px] font-medium uppercase tracking-wider opacity-60 sm:text-xs">
                      Aprobadas
                    </p>
                    <p className="mt-1 text-2xl font-bold text-emerald-500 sm:mt-2 sm:text-3xl">
                      {aprobadas}
                    </p>
                    <p className="mt-0.5 text-[10px] opacity-65 sm:mt-1 sm:text-xs">
                      Final rendido
                    </p>
                  </div>

                  <div className={`border p-3 sm:p-4 ${panel}`}>
                    <p className="text-[10px] font-medium uppercase tracking-wider opacity-60 sm:text-xs">
                      Regulares
                    </p>
                    <p className="mt-1 text-2xl font-bold text-amber-500 sm:mt-2 sm:text-3xl">
                      {soloRegulares}
                    </p>
                    <p className="mt-0.5 text-[10px] opacity-65 sm:mt-1 sm:text-xs">
                      Listas para final
                    </p>
                  </div>
                </section>

                <div className="flex flex-col gap-3">
                  {gruposAnio.map((grupo) => (
                    <section key={grupo.anio} className={`border p-3.5 ${panel}`}>
                      <div className="mb-2.5 flex items-center justify-between">
                        <h2 className="text-sm font-semibold tracking-tight">
                          {grupo.anio}º Año
                        </h2>
                        <span className="font-mono text-xs opacity-55">
                          {grupo.anuales.length + grupo.cuat1.length + grupo.cuat2.length}{' '}
                          materia(s)
                        </span>
                      </div>

                      {grupo.anuales.length > 0 && (
                        <div className="mb-2.5">
                          <p className="mb-1 text-[10px] font-medium uppercase tracking-wider opacity-50">
                            Régimen Anual
                          </p>
                          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {grupo.anuales.map(renderCard)}
                          </div>
                        </div>
                      )}

                      {(grupo.cuat1.length > 0 || grupo.cuat2.length > 0) && (
                        <div className="grid gap-3 md:grid-cols-2">
                          <div>
                            <p className="mb-1 text-[10px] font-medium uppercase tracking-wider opacity-50">
                              1º Cuatrimestre
                            </p>
                            {grupo.cuat1.length > 0 ? (
                              <div className="grid grid-cols-[repeat(auto-fill,minmax(135px,1fr))] gap-2">
                                {grupo.cuat1.map(renderCard)}
                              </div>
                            ) : (
                              <p className="rounded-lg border border-dashed border-current/15 p-2.5 text-xs opacity-45">
                                Sin materias en este cuatrimestre
                              </p>
                            )}
                          </div>

                          <div>
                            <p className="mb-1 text-[10px] font-medium uppercase tracking-wider opacity-50">
                              2º Cuatrimestre
                            </p>
                            {grupo.cuat2.length > 0 ? (
                              <div className="grid grid-cols-[repeat(auto-fill,minmax(135px,1fr))] gap-2">
                                {grupo.cuat2.map(renderCard)}
                              </div>
                            ) : (
                              <p className="rounded-lg border border-dashed border-current/15 p-2.5 text-xs opacity-45">
                                Sin materias en este cuatrimestre
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </section>
                  ))}
                </div>
              </>
            )}

        {(estilo === 'grafo' || estilo === 'grafo-horizontal') && (
          <GrafoView
            plan={planVisible}
            materiasById={materiasById}
            progreso={progreso}
            vista={vista}
            tema={tema}
            config={config}
            orientacion={estilo === 'grafo-horizontal' ? 'horizontal' : 'vertical'}
            hoverId={hoverId}
            onHoverChange={setHoverId}
            onToggleEstado={handleToggleEstado}
          />
        )}
        </div>

        <PanelPersonalizacion
          abierto={panelAbierto}
          config={config}
          estilo={estilo}
          tema={tema}
          onToggleAbierto={() => setPanelAbierto((v) => !v)}
          onChangeConfig={setConfig}
        />
      </div>
    </main>
  )
}
