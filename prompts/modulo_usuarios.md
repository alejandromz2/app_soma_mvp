# Prompt para Cursor — Módulo Gestión de Usuarios (APP SOMA)

Actúa como: **Arquitecto de Software + Backend Senior NestJS + Diseñador de Data Model + Security/RBAC Engineer**.  
Contexto del proyecto: **APP SOMA** (monolito modular) con **NestJS (API)** + **React (front)**, **PostgreSQL** (datos estructurados), **MongoDB** (semiestructurado/logs), **Google Cloud Storage (GCS)** para archivos. Autenticación **JWT**. Autorización **RBAC estilo IAM** (roles/permisos asignables por empresa).

## 1) Objetivo del módulo
Implementar el **módulo de Gestión de Usuarios** con:
- Creación de cuenta (usuario) y **personalización de perfil** (parámetros).
- **Anexar un usuario a una Empresa** con modelo multi-tenant.
- **Cuentas/usuarios de empresa** con permisos asignados por la empresa (similar a GitHub: org → miembros → roles/permisos).
- Verificación de existencia de empresa por **RUC** (con validación local y opción de integración externa).
- **Creación masiva de usuarios** por carga de **CSV o Excel**.
- Definir **documentos obligatorios** por tipo de usuario.
- Gestión de documentos:
  - **Independientes del usuario** (se mantienen aunque el usuario salga de una empresa).
  - **Dependientes de empresa** (se asocian a la relación usuario↔empresa; si sale, pierden vigencia/visibilidad para esa empresa).

Entrega esperada: código backend NestJS + esquema DB + endpoints + validaciones + tests básicos + documentación en README del módulo.

---

## 2) Requerimientos funcionales

### 2.1 Crear cuenta
- Registro por email + password (hash seguro), o invitación por empresa.
- Verificación de email (dejar hook; implementar básico si es rápido).
- Estados: `PENDING_VERIFICATION`, `ACTIVE`, `SUSPENDED`.

**Campos mínimos del Usuario (perfil):**
- `firstName`, `lastName`
- `email` (único)
- `phone` (opcional)
- `documentType` (DNI/CE/PASSPORT)
- `documentNumber`
- `birthDate` (opcional)
- `nationality` (opcional)
- `address` (opcional)
- `avatarUrl` (opcional)
- `preferences` (JSON: idioma, timezone, notificaciones, etc.)
- `metadata` (JSON extensible)

### 2.2 Personalización de cuenta (parámetros)
- Parámetros editables por el usuario:
  - Datos de contacto (teléfono, dirección)
  - Preferencias (idioma, notificaciones)
  - Foto/Avatar
- Parámetros controlados por empresa cuando el usuario pertenece:
  - Puesto/cargo dentro de la empresa (display)
  - Centros / sedes / áreas asignadas (si aplica)
  - Roles/permisos dentro de la empresa (RBAC)

### 2.3 Anexar cuenta a una empresa (modelo tipo GitHub)
- Una **Empresa** (Organization) puede:
  - Invitar usuarios por email.
  - Aprobar/retirar membresías.
  - Asignar roles dentro de la empresa.
- Un usuario puede pertenecer a múltiples empresas (contratista + solicitante, etc.).
- La relación Usuario↔Empresa debe tener:
  - `membershipStatus`: `INVITED`, `ACTIVE`, `SUSPENDED`, `LEFT`, `REMOVED`
  - `joinedAt`, `leftAt`
  - `roles[]` (asignados en el contexto de esa empresa)
  - `scopes` o `permissions` (opcional; derivable del rol)
  - `memberType`: `EMPLOYEE`, `CONTRACTOR`, `VISITOR`, `SECURITY`, `ADMIN` (extensible)

### 2.4 Empresas: asegurar que existe por RUC
- En MVP:
  - Validar que el **RUC tiene 11 dígitos** y cumple **checksum** (si se implementa).
  - Evitar duplicados: `ruc` único en DB.
  - **Flujo de alta de empresa**:
    1) Usuario crea empresa con `ruc`, `legalName`, `tradeName` (opcional), `address` (opcional).
    2) Se marca `verificationStatus = PENDING`.
    3) Se deja preparado un **adapter** para consultar una fuente externa (ej. SUNAT) y actualizar a `VERIFIED` (sin forzar dependencia en MVP).
- En diseño:
  - Proveer interfaz `RucVerificationProvider` con implementación `StubProvider` (MVP) y futura `SunatProvider`.

### 2.5 Creación masiva de usuarios (CSV/Excel)
- Endpoint para:
  - Subir archivo CSV/XLSX.
  - Parsear filas, validar, generar resumen:
    - `created`, `invited`, `duplicates`, `invalidRows`
  - Permitir "dry-run" (validar sin crear).
- Columnas recomendadas:
  - `email*`, `firstName*`, `lastName*`, `documentType*`, `documentNumber*`, `phone`, `memberType`, `roles` (coma-separado)
- Reglas:
  - Si email ya existe → anexar a empresa y asignar roles (si procede).
  - Si no existe → crear usuario en estado `INVITED` y enviar invitación (o generar link).
- Guardar el archivo fuente en GCS (opcional) + log de importación en MongoDB.

---

## 3) Documentos del usuario: obligatorios y clasificación

### 3.1 Tipos de documentos
Definir entidad `Document` con metadatos y puntero a GCS:
- `id`, `ownerUserId`
- `companyId` (nullable)
- `scope`: `INDEPENDENT` | `COMPANY_DEPENDENT`
- `docType` (catálogo)
- `fileUrl` (GCS), `fileName`, `mimeType`, `size`
- `issuedAt`, `expiresAt` (si aplica)
- `status`: `VALID`, `EXPIRED`, `PENDING_REVIEW`, `REJECTED`
- `tags` (JSON/array)
- `createdAt`, `updatedAt`

### 3.2 ¿Qué documentos son los más importantes/obligatorios?
**Obligatorios (base) por usuario (INDEPENDENT):**
- Identidad: `DNI/CE/PASSPORT` (frontal y reverso si aplica) **(obligatorio)**
- Foto o selfie (opcional, según negocio)
- Declaración de datos / consentimiento (si aplica en legal)

**Obligatorios por empresa y tipo de miembro (COMPANY_DEPENDENT) — ejemplo inicial:**
- Para `EMPLOYEE`/`CONTRACTOR`:
  - Seguro/afiliación: `SCTR` (o equivalente) (con vencimiento)
  - Inducción / charla de seguridad (certificado) (con vencimiento)
  - EPPs / entrega (registro) (puede ser registro, no archivo)
  - Antecedentes / aptitud médica (si se habilita en futuro)
- Para `VISITOR`:
  - Documento de identidad (puede referenciar el independiente)
  - Autorización de visita (emitida por empresa solicitante)
- Para `SECURITY` (check-in):
  - Credencial/certificación interna (si aplica)

> Importante: Los catálogos deben ser configurables por empresa en un módulo futuro. En MVP, dejar un catálogo base + posibilidad de extender.

### 3.3 Regla crítica: si sales de una empresa
- Al marcar membresía `LEFT` o `REMOVED`:
  - Los **documentos INDEPENDENT** permanecen en el perfil del usuario.
  - Los **COMPANY_DEPENDENT** permanecen almacenados (auditoría) pero:
    - Pierden vigencia/visibilidad para el usuario fuera del contexto de esa empresa (según política).
    - Opción recomendada: **soft-delete lógico** por `companyVisibility=false` o mantener acceso solo a admins de la empresa por un tiempo.
- Define una política de retención (MVP: conservar, no borrar).

### 3.4 ¿Qué documentos son dependientes de la empresa?
Criterio:
- **Dependen de políticas/solicitudes de una empresa**, o son emitidos/validados por ella, o su vigencia se limita a la relación con esa empresa.
Ejemplos:
- Autorización de ingreso a sede/obra
- Certificado de inducción o capacitación de esa empresa
- Requisitos específicos de seguridad de esa empresa
- Permisos temporales (pase, badge interno)
- Documentación contractual vinculada a esa empresa (si aplica)

Independientes:
- Identidad (DNI/CE/Pasaporte)
- Licencias profesionales generales (colegiatura, brevete) si no son exclusivas de una empresa
- Certificados generales no emitidos por una empresa (según criterio)

---

## 4) Requerimientos no funcionales (seguridad, calidad, auditoría)
- Password hashing: Argon2 o bcrypt (parámetros adecuados).
- JWT con rotación/refresh tokens (si es parte del core auth; si no, dejar listo).
- Guards + decorators de permisos en NestJS.
- Auditoría mínima: quién creó/actualizó membresías, roles y documentos.
- Validación DTO: class-validator + pipes.
- Tests: unitarios para servicios críticos (RUC validation, bulk import parsing, RBAC checks).
- OpenAPI/Swagger para endpoints del módulo.

---

## 5) Modelo de datos propuesto (PostgreSQL)
Crea entidades (TypeORM o Prisma; elige una y sé consistente):

### 5.1 Tablas principales
- `users`
- `companies`
- `memberships` (user_company)
- `roles` (global o por empresa; definir)
- `permissions` (opcional; o hardcode + seeds)
- `membership_roles` (join table)

### 5.2 Documentos
- `documents`
  - `owner_user_id`
  - `company_id` nullable
  - `scope` enum
  - `doc_type` enum/catalog
  - `file_ref` (url / gcs key)
  - `issued_at`, `expires_at`, `status`

MongoDB (opcional en MVP):
- `import_jobs` (resultado de carga masiva + errores por fila)
- `audit_logs`

---

## 6) API (NestJS) — endpoints mínimos

### Auth / User
- `POST /auth/register`
- `POST /auth/login`
- `GET /users/me`
- `PATCH /users/me` (perfil + preferencias)

### Companies
- `POST /companies` (crear empresa con RUC)
- `GET /companies/:id`
- `GET /companies/by-ruc/:ruc`
- `POST /companies/:id/verify` (MVP: stub; futuro: provider SUNAT)

### Memberships (Org-style)
- `POST /companies/:id/invitations` (invitar)
- `POST /companies/:id/members/:userId/approve`
- `PATCH /companies/:id/members/:userId/roles`
- `DELETE /companies/:id/members/:userId` (remove)
- `POST /companies/:id/members/:userId/leave` (self)

### Bulk import
- `POST /companies/:id/members/import` (multipart CSV/XLSX, supports dry-run)
  - response: resumen + errores por fila

### Documents
- `POST /documents` (upload metadata + signed URL flow si aplica)
- `GET /documents?scope=&companyId=`
- `PATCH /documents/:id` (status, expiresAt)
- `DELETE /documents/:id` (soft)

---

## 7) Criterios de aceptación (MVP)
- Un usuario puede registrarse, editar su perfil y ver su información.
- Se puede crear una empresa con RUC único y validación de formato.
- Una empresa puede invitar un usuario por email y asignarle roles.
- Un usuario puede pertenecer a múltiples empresas con roles diferentes.
- Importación masiva permite:
  - detectar duplicados,
  - validar filas,
  - anexar o crear/invitar usuarios,
  - devolver reporte detallado.
- El usuario puede subir documentos:
  - independientes (sin companyId),
  - dependientes (con companyId y scope=COMPANY_DEPENDENT).
- Al salir de una empresa, los documentos independientes siguen visibles; los dependientes quedan ligados a la empresa.

---

## 8) Instrucciones para Cursor (cómo quieres que programe)
1. Crear módulo NestJS `users-companies` (o dividir: `users`, `companies`, `memberships`, `documents`).
2. Implementar entidades + migraciones.
3. Implementar servicios y controladores.
4. Implementar guards RBAC + decorators.
5. Implementar bulk import:
   - CSV: `csv-parse` o similar.
   - XLSX: `xlsx` (SheetJS).
6. Implementar storage abstraction para GCS (solo interfaz y stub local si no hay credenciales).
7. Generar Swagger.
8. Añadir seeds de roles/permisos base.
9. Tests mínimos.

---

## 9) Notas de diseño importantes
- Mantener **monolito modular**: cada subdominio con su `Module`, `Controller`, `Service`, `DTOs`, `Entities`.
- Preparar extensibilidad:
  - catálogos de documentos por empresa,
  - integraciones externas (SUNAT, antecedentes),
  - notificaciones (email/telegram) como módulo futuro.