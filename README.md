# Grafo de Correlatividades

Aplicación web interactiva para visualizar planes de estudio universitarios y sus correlatividades en forma de grafo, permitiendo saber al instante qué materias están habilitadas para cursar o rendir según el progreso del estudiante.

![Estado](https://img.shields.io/badge/estado-en%20desarrollo-yellow?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)

## Motivación

Los planes de estudio en PDF suelen ser difíciles de seguir cuando una materia tiene múltiples correlativas en regular y aprobada. Este proyecto busca reemplazar esos diagramas estáticos (donde las flechas terminan cruzándose por todos lados) por una vista limpia e interactiva que además permita combinar carreras que comparten materias.

## Funcionalidades

### MVP (en desarrollo)
- [ ] Visualización de materias organizadas por año y cuatrimestre (con soporte para materias anuales).
- [ ] Dos vistas: **Correlatividades para cursar** y **Correlatividades para rendir final**.
- [ ] Interacción rápida por clic sobre cada materia (`Libre → Regular → Aprobada → Libre`) con guardado en `localStorage`.
- [ ] Resaltado dinámico (*hover*) mostrando qué correlativas requiere una materia y cuáles desbloquea.

### Planificadas a futuro
- [ ] Combinación de múltiples carreras/planes compartiendo materias por código (sin duplicar nodos ni estado).
- [ ] Modo simulador.
- [ ] Carga de nuevas carreras y planes mediante archivos JSON.
- [ ] Soporte para materias optativas/electivas o con reglas especiales.
- [ ] Exportación e importación del progreso del estudiante en formato JSON.

## Stack tecnológico

- **Frontend:** React + TypeScript + Vite
- **Estilos y layout:** Tailwind CSS
- **Persistencia:** `localStorage`

## Modelo de datos

El diagrama de clases del dominio se encuentra en [`/docs/diagram.png`](./docs/diagram.png).

Las entidades principales son `Carrera`, `PlanEstudio`, `Materia`, `MateriaEnPlan` y `Correlatividad`. Separar `Materia` (identificada por su código) de `MateriaEnPlan` permite que una misma materia pertenezca a varias carreras o versiones de plan con distinta ubicación o requisitos, manteniendo un único registro de progreso por código.

## Estructura del proyecto

```text
/
├── docs/              # Diagrama UML y documentación de diseño
├── public/            # Planes de estudio
├── src/
│   ├── components/    # Componentes de interfaz
│   ├── logic/         # Evaluación de correlatividades y fusión de planes
│   └── types/         # Definiciones de tipos
└── README.md