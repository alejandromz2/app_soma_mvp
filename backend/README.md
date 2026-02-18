# Backend APP SOMA — Módulo Gestión de Usuarios

API NestJS con TypeORM (SQLite), JWT, RBAC, empresas multi-tenant, membresías tipo GitHub, documentos y importación masiva.

## Requisitos

- Node.js 18+

## Variables de entorno

- `PORT` — Puerto del API (default: 3000)
- `DB_PATH` — Ruta del archivo SQLite (default: `data/soma.sqlite`)
- `JWT_SECRET` — Secreto para JWT (default: valor de desarrollo)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` — Usuario admin inicial (default: admin@soma.local / Admin123!)

## Instalación y ejecución

```bash
npm install
npm run start:dev
```

- API: http://localhost:3000/api
- Swagger: http://localhost:3000/api/docs

## Endpoints principales

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`
- **Users**: `GET /api/users/me`, `PATCH /api/users/me`
- **Companies**: `POST /api/companies`, `GET /api/companies/:id`, `GET /api/companies/by-ruc/:ruc`, `POST /api/companies/:id/verify`
- **Memberships**: invitaciones, aprobar, roles, remove, leave, `POST /api/companies/:id/members/import` (CSV/XLSX)
- **Documents**: `POST /api/documents`, `GET /api/documents`, `PATCH /api/documents/:id`, `DELETE /api/documents/:id`

## Tests

```bash
npm run test
```
