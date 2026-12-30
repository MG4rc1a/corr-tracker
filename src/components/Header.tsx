import { useEffect, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  GitFork,
  GraduationCap,
  LayoutGrid,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react'
import type { Carrera, PlanEstudio, TipoVista } from '../types'
import {
  CARRERAS_DISPONIBLES,
  OPCIONES_ESTILO,
  type EstiloLayout,
  type TemaColor,
} from './uiTypes'

interface HeaderProps {
  carrera: Carrera
  plan: PlanEstudio
  carreraSeleccionadaId: string
  vista: TipoVista
  estilo: EstiloLayout
  tema: TemaColor
  onChangeCarrera: (id: string) => void
  onChangeVista: (vista: TipoVista) => void
  onChangeEstilo: (estilo: EstiloLayout) => void
  onToggleTema: () => void
  onReiniciar: () => void
}

function renderIconoEstilo(id: EstiloLayout) {
  const cls = 'h-3.5 w-3.5'
  if (id === 'bento') return <LayoutGrid className={cls} />
  if (id === 'grafo-horizontal') return <GitFork className={`${cls} rotate-90`} />
  return <GitFork className={cls} />
}

export function Header({
  carrera,
  plan,
  carreraSeleccionadaId,
  vista,
  estilo,
  tema,
  onChangeCarrera,
  onChangeVista,
  onChangeEstilo,
  onToggleTema,
  onReiniciar,
}: HeaderProps) {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const dark = tema === 'dark'

  useEffect(() => {
    if (!menuAbierto) return
    const handleClickAfuera = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuAbierto(false)
      }
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuAbierto(false)
    }
    document.addEventListener('mousedown', handleClickAfuera)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickAfuera)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [menuAbierto])

  const estiloActual = OPCIONES_ESTILO.find((o) => o.id === estilo) ?? OPCIONES_ESTILO[0]

  const contenedorGrupo = dark
    ? 'border-[#22345c] bg-[#14213d]'
    : 'border-[#d4d4d4] bg-[#ffffff]'

  const activoBoton = 'bg-[#fca311] text-[#000000]'

  const inactivoBoton = dark
    ? 'text-[#cbd5e1] hover:text-[#ffffff]'
    : 'text-[#14213d]/70 hover:text-[#14213d]'

  const botonSecundario = dark
    ? 'border-[#22345c] bg-[#14213d] text-[#ffffff] hover:border-[#fca311]/70'
    : 'border-[#d4d4d4] bg-[#ffffff] text-[#14213d] hover:border-[#fca311]'

  return (
    <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-medium opacity-65">
          <GraduationCap className="h-3.5 w-3.5" />
          {carrera.universidad} · {carrera.facultad}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">
          {carrera.nombre}{' '}
          <span className="font-mono text-lg font-medium opacity-60">
            ({carrera.sigla})
          </span>
        </h1>
        <p className="mt-0.5 text-sm opacity-65">
          Plan {plan.version} · Hacé clic en una materia para cambiar su estado
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Selector de carrera */}
        <select
          aria-label="Seleccionar carrera"
          value={carreraSeleccionadaId}
          onChange={(e) => onChangeCarrera(e.target.value)}
          className={`rounded-lg border px-2.5 py-2 text-xs font-medium outline-none transition ${botonSecundario}`}
        >
          {CARRERAS_DISPONIBLES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>

        {/* Toggle Cursada / Finales */}
        <div
          className={`inline-flex rounded-lg border p-1 ${contenedorGrupo}`}
          role="group"
          aria-label="Vista de correlatividades"
        >
          {(['CURSAR', 'FINAL'] as const).map((opcion) => (
            <button
              key={opcion}
              type="button"
              onClick={() => onChangeVista(opcion)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                vista === opcion ? activoBoton : inactivoBoton
              }`}
            >
              {opcion === 'CURSAR' ? 'Cursada' : 'Finales'}
            </button>
          ))}
        </div>

        {/* Selector de estilo de diseño (menú desplegable) */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuAbierto((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={menuAbierto}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${botonSecundario}`}
          >
            {renderIconoEstilo(estiloActual.id)}
            <span>{estiloActual.label}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 opacity-60 transition-transform ${
                menuAbierto ? 'rotate-180' : ''
              }`}
            />
          </button>

          {menuAbierto && (
            <div
              role="menu"
              aria-label="Estilo visual"
              className={`absolute right-0 z-50 mt-2 w-60 rounded-xl border p-1.5 shadow-lg ${
                dark
                  ? 'border-[#22345c] bg-[#14213d] text-[#ffffff]'
                  : 'border-[#d4d4d4] bg-[#ffffff] text-[#14213d]'
              }`}
            >
              {OPCIONES_ESTILO.map((opcion) => {
                const activo = estilo === opcion.id
                return (
                  <button
                    key={opcion.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onChangeEstilo(opcion.id)
                      setMenuAbierto(false)
                    }}
                    className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                      activo
                        ? 'bg-[#fca311] text-[#000000]'
                        : dark
                          ? 'text-[#e5e5e5] hover:bg-[#000000]/35'
                          : 'text-[#14213d] hover:bg-[#e5e5e5]/70'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">{renderIconoEstilo(opcion.id)}</span>
                    <span className="flex-1">
                      <span className="block font-semibold">{opcion.label}</span>
                      <span className="block text-[11px] opacity-65">
                        {opcion.descripcion}
                      </span>
                    </span>
                    {activo && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Toggle Día / Noche independiente */}
        <button
          type="button"
          onClick={onToggleTema}
          aria-label={dark ? 'Cambiar a modo diurno' : 'Cambiar a modo nocturno'}
          title={dark ? 'Modo diurno' : 'Modo nocturno'}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${botonSecundario}`}
        >
          {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{dark ? 'Día' : 'Noche'}</span>
        </button>

        {/* Reiniciar progreso */}
        <button
          type="button"
          onClick={onReiniciar}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${botonSecundario}`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reiniciar
        </button>
      </div>
    </header>
  )
}
