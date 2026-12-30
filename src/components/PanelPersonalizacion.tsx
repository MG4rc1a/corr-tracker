import { useState } from 'react'
import { ChevronDown, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import {
  COLORES_HOVER_DEFAULT,
  CONFIG_PERSONALIZACION_DEFAULT,
  type ConfigColoresHover,
  type ConfigPersonalizacion,
  type EstiloLayout,
  type EstiloLineaArista,
  type TemaColor,
  type TipoFlechaArista,
} from './uiTypes'

interface PanelPersonalizacionProps {
  abierto: boolean
  config: ConfigPersonalizacion
  estilo: EstiloLayout
  tema: TemaColor
  onToggleAbierto: () => void
  onChangeConfig: (config: ConfigPersonalizacion) => void
}

const CAMPOS_COLOR: { key: keyof ConfigColoresHover; label: string }[] = [
  { key: 'aprobadaOk', label: 'Aprobada (cumplida)' },
  { key: 'faltaAprobada', label: 'Req. Aprobada' },
  { key: 'faltaRegular', label: 'Req. Regular' },
  { key: 'desbloqueada', label: 'Desbloqueada' },
]

const OPCIONES_LINEA: EstiloLineaArista[] = ['solida', 'punteada', 'discontinua']
const OPCIONES_FLECHA: { id: TipoFlechaArista; label: string }[] = [
  { id: 'triangulo', label: 'Triángulo' },
  { id: 'abierta', label: 'Abierta' },
  { id: 'ninguna', label: 'Ninguna' },
]

function esHexValido(valor: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(valor)
}

function getDashArray(estiloLinea: EstiloLineaArista, espaciado: number): string | undefined {
  if (estiloLinea === 'punteada') return `2 ${espaciado}`
  if (estiloLinea === 'discontinua') return `10 ${espaciado}`
  return undefined
}

function PreviewLinea({
  estiloLinea,
  espaciado,
  tipoFlecha,
  color,
  ancho = 120,
}: {
  estiloLinea: EstiloLineaArista
  espaciado: number
  tipoFlecha: TipoFlechaArista
  color: string
  ancho?: number
}) {
  const dash = getDashArray(estiloLinea, espaciado)
  const endX = tipoFlecha === 'ninguna' ? ancho - 4 : ancho - 10

  return (
    <svg width={ancho} height={16} viewBox={`0 0 ${ancho} 16`} className="block">
      <line
        x1={4}
        y1={8}
        x2={endX}
        y2={8}
        stroke={color}
        strokeWidth={2}
        strokeDasharray={dash}
      />
      {tipoFlecha === 'triangulo' && (
        <path d={`M ${endX - 2} 3 L ${ancho - 2} 8 L ${endX - 2} 13 z`} fill={color} />
      )}
      {tipoFlecha === 'abierta' && (
        <path
          d={`M ${endX - 4} 3 L ${ancho - 3} 8 L ${endX - 4} 13`}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}

export function PanelPersonalizacion({
  abierto,
  config,
  estilo,
  tema,
  onToggleAbierto,
  onChangeConfig,
}: PanelPersonalizacionProps) {
  const [menuLineaAbierto, setMenuLineaAbierto] = useState(false)
  const [menuFlechaAbierto, setMenuFlechaAbierto] = useState(false)
  const dark = tema === 'dark'

  const panelCls = dark
    ? 'border-[#22345c] bg-[#14213d] text-[#ffffff]'
    : 'border-[#d4d4d4] bg-[#ffffff] text-[#14213d] shadow-md'

  const controlCls = dark
    ? 'border-[#2e4270] bg-[#000000]/40 text-[#ffffff] hover:border-[#fca311]/70'
    : 'border-[#d4d4d4] bg-[#e5e5e5]/40 text-[#14213d] hover:border-[#fca311]'

  const menuCls = dark
    ? 'border-[#2e4270] bg-[#0f192e] text-[#ffffff]'
    : 'border-[#d4d4d4] bg-[#ffffff] text-[#14213d]'

  const colorPreview = dark ? '#e5e5e5' : '#14213d'

  const actualizarColor = (key: keyof ConfigColoresHover, valor: string) => {
    onChangeConfig({
      ...config,
      colores: {
        ...config.colores,
        [key]: valor,
      },
    })
  }

  const esGrafo = estilo === 'grafo' || estilo === 'grafo-horizontal'

  return (
    <aside className="fixed right-4 top-4 z-40">
      {!abierto ? (
        <button
          type="button"
          onClick={onToggleAbierto}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium shadow-md transition ${controlCls}`}
          title="Abrir panel de personalización"
        >
          <SlidersHorizontal className="h-4 w-4 text-[#fca311]" />
          <span>Estilos</span>
        </button>
      ) : (
        <div
          className={`max-h-[calc(100vh-2rem)] w-64 overflow-y-auto rounded-2xl border p-4 shadow-xl ${panelCls}`}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#fca311]" />
              Personalización
            </h2>
            <button
              type="button"
              onClick={onToggleAbierto}
              aria-label="Cerrar panel de personalización"
              className="rounded-md p-1 opacity-70 transition hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Niveles de correlativas en Hover */}
          <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium">Niveles en Hover</span>
              <span className="font-mono text-xs font-semibold text-[#fca311]">
                {config.nivelHover}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[1, 2, 3, 4, 5].map((nivel) => (
                <button
                  key={nivel}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, nivelHover: nivel })}
                  className={`rounded-md border py-1 text-xs font-semibold transition ${
                    config.nivelHover === nivel
                      ? 'border-[#fca311] bg-[#fca311] text-[#000000]'
                      : controlCls
                  }`}
                >
                  {nivel}
                </button>
              ))}
            </div>
            <p className="mt-1 text-[10px] opacity-60">
              1 = solo directas; niveles mayores incluyen las anteriores.
            </p>
          </div>

          {/* Visibilidad de materias */}
          <div className="mb-4 flex flex-col gap-2 border-t border-current/10 pt-3">
            <span className="text-xs font-medium">Materias visibles</span>
            <label className="flex cursor-pointer items-center justify-between text-xs">
              <span className="opacity-85">Mostrar optativas</span>
              <input
                type="checkbox"
                checked={config.mostrarOptativas}
                onChange={(e) =>
                  onChangeConfig({ ...config, mostrarOptativas: e.target.checked })
                }
                className="h-4 w-4 cursor-pointer accent-[#fca311]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between text-xs">
              <span className="opacity-85">Mostrar electivas</span>
              <input
                type="checkbox"
                checked={config.mostrarElectivas}
                onChange={(e) =>
                  onChangeConfig({ ...config, mostrarElectivas: e.target.checked })
                }
                className="h-4 w-4 cursor-pointer accent-[#fca311]"
              />
            </label>
          </div>

          {/* Sección unificada: Línea / Flechas + Colores de Hover */}
          <div className="mb-4 flex flex-col gap-3 border-t border-current/10 pt-3">
            <span className="text-xs font-semibold">Línea / Flechas y Colores</span>

            {esGrafo && (
              <>
                {/* Selector tipo draw.io: preview de línea + espaciado numérico */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuLineaAbierto((v) => !v)
                        setMenuFlechaAbierto(false)
                      }}
                      className={`flex w-full items-center justify-between rounded-md border px-2 py-1.5 transition ${controlCls}`}
                      aria-label="Estilo de línea"
                    >
                      <PreviewLinea
                        estiloLinea={config.estiloLinea}
                        espaciado={config.espaciadoLinea}
                        tipoFlecha="ninguna"
                        color={colorPreview}
                        ancho={96}
                      />
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    </button>

                    {menuLineaAbierto && (
                      <div
                        className={`absolute left-0 right-0 z-50 mt-1 rounded-lg border p-1 shadow-lg ${menuCls}`}
                      >
                        {OPCIONES_LINEA.map((op) => (
                          <button
                            key={op}
                            type="button"
                            onClick={() => {
                              onChangeConfig({ ...config, estiloLinea: op })
                              setMenuLineaAbierto(false)
                            }}
                            className={`flex w-full items-center justify-center rounded px-2 py-1.5 transition ${
                              config.estiloLinea === op
                                ? 'bg-[#fca311]/20 ring-1 ring-[#fca311]'
                                : 'hover:bg-current/10'
                            }`}
                          >
                            <PreviewLinea
                              estiloLinea={op}
                              espaciado={config.espaciadoLinea}
                              tipoFlecha="ninguna"
                              color={colorPreview}
                              ancho={110}
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Espaciado (pt/px) */}
                  <div className="relative w-16 shrink-0">
                    <input
                      type="number"
                      min={2}
                      max={20}
                      value={config.espaciadoLinea}
                      disabled={config.estiloLinea === 'solida'}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          espaciadoLinea: Math.min(20, Math.max(2, Number(e.target.value) || 2)),
                        })
                      }
                      title="Espaciado entre trazos (px)"
                      className={`w-full rounded-md border px-2 py-1.5 text-right font-mono text-xs outline-none disabled:opacity-40 ${controlCls}`}
                    />
                  </div>
                </div>

                {/* Selector visual de punta de flecha */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuFlechaAbierto((v) => !v)
                      setMenuLineaAbierto(false)
                    }}
                    className={`flex w-full items-center justify-between rounded-md border px-2 py-1.5 transition ${controlCls}`}
                    aria-label="Tipo de flecha"
                  >
                    <PreviewLinea
                      estiloLinea={config.estiloLinea}
                      espaciado={config.espaciadoLinea}
                      tipoFlecha={config.tipoFlecha}
                      color={config.colores.faltaRegular}
                      ancho={176}
                    />
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  </button>

                  {menuFlechaAbierto && (
                    <div
                      className={`absolute left-0 right-0 z-50 mt-1 rounded-lg border p-1 shadow-lg ${menuCls}`}
                    >
                      {OPCIONES_FLECHA.map((op) => (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() => {
                            onChangeConfig({ ...config, tipoFlecha: op.id })
                            setMenuFlechaAbierto(false)
                          }}
                          className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-[11px] transition ${
                            config.tipoFlecha === op.id
                              ? 'bg-[#fca311]/20 ring-1 ring-[#fca311]'
                              : 'hover:bg-current/10'
                          }`}
                        >
                          <span className="opacity-80">{op.label}</span>
                          <PreviewLinea
                            estiloLinea={config.estiloLinea}
                            espaciado={config.espaciadoLinea}
                            tipoFlecha={op.id}
                            color={colorPreview}
                            ancho={96}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Opacidad de aristas */}
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[11px] opacity-80">Opacidad</span>
                    <span className="font-mono text-[11px] opacity-75">
                      {Math.round(config.opacidadAristas * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={config.opacidadAristas}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        opacidadAristas: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#fca311]"
                  />
                </div>

                {/* Distribuir flechas entrantes en el borde superior */}
                <label className="flex cursor-pointer items-center justify-between text-[11px]">
                  <span className="opacity-85">Distribuir entradas arriba</span>
                  <input
                    type="checkbox"
                    checked={config.distribuirEntradas}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        distribuirEntradas: e.target.checked,
                      })
                    }
                    className="h-4 w-4 cursor-pointer accent-[#fca311]"
                  />
                </label>
              </>
            )}

            {/* Colores agrupados junto a la línea/flecha */}
            <div className="flex flex-col gap-2 pt-1">
              {CAMPOS_COLOR.map((campo) => {
                const valor = config.colores[campo.key]
                const hexPicker = esHexValido(valor)
                  ? valor
                  : COLORES_HOVER_DEFAULT[campo.key]

                return (
                  <label key={campo.key} className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] opacity-85">{campo.label}</span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <input
                        type="color"
                        value={hexPicker}
                        onChange={(e) => actualizarColor(campo.key, e.target.value)}
                        className="h-6 w-7 cursor-pointer rounded border border-current/20 bg-transparent p-0"
                      />
                      <input
                        type="text"
                        value={valor}
                        maxLength={7}
                        onChange={(e) => actualizarColor(campo.key, e.target.value)}
                        spellCheck={false}
                        className={`w-[68px] rounded-md border px-1.5 py-0.5 font-mono text-[11px] outline-none ${controlCls}`}
                      />
                    </div>
                  </label>
                )
              })}
            </div>
          </div>

          {/* Restaurar valores por defecto */}
          <button
            type="button"
            onClick={() => onChangeConfig(CONFIG_PERSONALIZACION_DEFAULT)}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${controlCls}`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar valores
          </button>
        </div>
      )}
    </aside>
  )
}
