# Corr-Tracker

Aplicación web interactiva para visualizar planes de estudio universitarios y sus correlatividades en forma de grafo, permitiendo ver qué materias están habilitadas según el progreso del estudiante.

> Proyecto en desarrollo (MVP).

## Funcionalidades planificadas

- **Layout ordenado:** Grilla fija de arriba hacia abajo por Año y Cuatrimestre (con soporte para materias anuales).
- **Dos vistas separadas:** Correlatividades para **Cursar** y para **Rendir Final**.
- **Interacción limpia:** Al hacer *hover* sobre una materia se resaltan sus correlativas y las materias que desbloquea.
- **Seguimiento de progreso:** Un clic cicla el estado de la materia (`Libre → Regular → Aprobada → Libre`), guardado en `localStorage`.
- **A futuro:**
  - Modo Simulador (progreso temporal en memoria con estado `Cursando`).
  - Carga de carreras mediante archivos JSON declarativos.
  - Mezcla de múltiples carreras agrupando materias por `id`.

## Stack tecnológico

- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vite.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [OxLint](https://oxc.rs/)
- Persistencia local con `localStorage`

## Cómo correrlo localmente

```bash
npm install
npm run dev
```

### Otros scripts disponibles

```bash
npm run build   # Compila TypeScript y genera el build de producción
npm run lint    # Ejecuta OxLint
npm run preview # Previsualiza el build de producción
```

## Estructura del proyecto

```text
├── docs/
│   ├── diagram.puml    # Fuente PlantUML del modelo de dominio
│   └── diagram.png     # Imagen exportada del diagrama UML
└── src/
    ├── assets/         # Recursos estáticos
    ├── components/     # Componentes de interfaz
    ├── logic/          # Lógica de correlatividades y estado
    ├── types/          # Tipos TypeScript del dominio
    ├── App.tsx
    ├── index.css
    └── main.tsx
```

## Modelo de dominio

El diagrama UML se encuentra en [docs/diagram.puml](docs/diagram.puml):

![Diagrama UML de Corr-Tracker](docs/diagram.png)
