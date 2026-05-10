# Gastos Compartidos

Trackeá y dividí los gastos de casa entre convivientes — sin backend, sin cuenta, todo en el navegador.

## Funcionalidades

- **Tabla de gastos** por persona y categoría
- **Ingresos mensuales** por persona con indicador de salud financiera (barra de progreso + déficit)
- **Capacidad de ahorro** por persona y total del grupo
- **Tres modos de división:**
  - `=` **Igual** — partes iguales
  - `%` **Por ingreso** — proporcional al sueldo; se recalcula automáticamente si el ingreso cambia
  - `♥` **Por capacidad** — divide igual pero respeta lo que cada uno puede pagar; el resto se redistribuye
- **Personas y categorías dinámicas** — agregá/eliminá sin límite
- **Persistencia con `localStorage`** — nada se borra al recargar
- **Reseteo de mes** — limpia gastos pero mantiene ingresos y personas

## Cómo usarlo

### Desarrollo local

```bash
npm install
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173)

### Build para producción

```bash
npm run build
npm run preview
```

### Deploy en Netlify

1. Subí el proyecto a GitHub
2. En [netlify.com](https://netlify.com) → **Add new site** → **Import from Git**
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Deploy

El archivo `netlify.toml` ya configura todo automáticamente.

## Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS v4
- shadcn/ui (Radix UI)
- Sonner (notificaciones)
- localStorage (sin backend)
