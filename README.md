# APP SOMA

Proyecto fullstack con **backend en NestJS** y **frontend en React** (Vite).

## Estructura

```
APP SOMA/
├── backend/     # API NestJS (puerto 3000)
├── frontend/    # App React + Vite (puerto 5173)
└── README.md
```

## Requisitos

- Node.js 18+
- npm

## Desarrollo

### Backend (NestJS)

```bash
cd backend
npm install   # solo la primera vez
npm run start:dev
```

API disponible en **http://localhost:3000**. Rutas bajo el prefijo `/api` (ej: `http://localhost:3000/api`).

### Frontend (React)

```bash
cd frontend
npm install   # solo la primera vez
npm run dev
```

App en **http://localhost:5173**. Las peticiones a `/api` se redirigen al backend vía proxy de Vite.

### Probar la integración

Con backend y frontend en marcha, desde el frontend puedes llamar al API así:

```javascript
// Ejemplo: fetch('/api') llama a http://localhost:3000/api
const res = await fetch('/api');
const data = await res.json();
```

## Scripts útiles

| Carpeta   | Comando           | Descripción              |
|----------|-------------------|--------------------------|
| backend  | `npm run start:dev` | Servidor con hot-reload  |
| backend  | `npm run build`   | Compilar para producción |
| backend  | `npm run test`    | Tests unitarios          |
| frontend | `npm run dev`     | Servidor de desarrollo   |
| frontend | `npm run build`   | Build de producción      |
| frontend | `npm run preview` | Vista previa del build   |

## Producción

- **Backend:** `cd backend && npm run build && npm run start:prod`
- **Frontend:** `cd frontend && npm run build` (los estáticos quedan en `frontend/dist`)

En producción configura CORS en NestJS con los orígenes permitidos y sirve el frontend con Nginx o similar, o desde el mismo NestJS si lo deseas.
