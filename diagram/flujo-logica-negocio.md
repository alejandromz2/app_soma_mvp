# Flujo de lógica de negocio — APP SOMA

Este documento describe los flujos de negocio implementados y su correspondencia con los requerimientos del prompt (módulo_usuarios.md).

---

## 1. Vista general de flujos de negocio

```mermaid
flowchart TB
  subgraph req_2_1 [Req 2.1 Crear cuenta]
    R1[Registro email + password]
    R1b[Estados: PENDING_VERIFICATION, ACTIVE, SUSPENDED]
  end

  subgraph req_2_2 [Req 2.2 Personalización]
    P1[GET /users/me]
    P2[PATCH /users/me: contacto, preferencias, avatar]
  end

  subgraph req_2_3 [Req 2.3 Anexar a empresa]
    E1[Crear empresa]
    M1[Invitar por email]
    M2[Aprobar / Retirar membresía]
    M3[Asignar roles por empresa]
    M4[memberType: EMPLOYEE, CONTRACTOR, etc.]
  end

  subgraph req_2_4 [Req 2.4 Empresa por RUC]
    RUC1[Validar 11 dígitos + checksum]
    RUC2[ruc único en DB]
    RUC3[verificationStatus PENDING / VERIFIED]
    RUC4[Adapter Stub + futuro SUNAT]
  end

  subgraph req_2_5 [Req 2.5 Creación masiva]
    B1[Subir CSV/XLSX]
    B2[Dry-run: validar sin crear]
    B3[Resumen: created, invited, duplicates, invalidRows]
    B4[Si existe: anexar a empresa; si no: crear INVITED]
  end

  subgraph req_3 [Req 3 Documentos]
    D1[scope INDEPENDENT vs COMPANY_DEPENDENT]
    D2[Subir / listar / PATCH / soft-delete]
    D3[Al salir: INDEPENDENT permanece; DEPENDENT companyVisibility=false]
  end

  R1 --> P1
  P1 --> P2
  E1 --> RUC1
  RUC1 --> M1
  M1 --> M2
  M2 --> M3
  M1 --> B1
  B1 --> B2
  B2 --> B3
  P2 --> D1
  D1 --> D2
  M2 --> D3
```

---

## 2. Flujo: Cuenta y perfil (Req 2.1, 2.2)

```mermaid
flowchart LR
  A[Usuario] --> B[Registro]
  B --> C{Email único?}
  C -->|No| D[409 Conflict]
  C -->|Sí| E[bcrypt hash password]
  E --> F[Crear User]
  F --> G[status PENDING_VERIFICATION]
  G --> H[JWT]
  H --> I[Login]

  I --> J[GET /users/me]
  J --> K[PATCH /users/me]
  K --> L[Actualizar: phone, address, preferences, avatarUrl]
  L --> M[Perfil persistido]
```

**Requerimientos cubiertos:**

| Requerimiento | Contemplado en flujo |
|---------------|----------------------|
| 2.1 Registro por email + password (hash seguro) | Sí — bcrypt en registro |
| 2.1 Estados PENDING_VERIFICATION, ACTIVE, SUSPENDED | Sí — entidad User.status |
| 2.1 Campos mínimos (firstName, lastName, email, documentType, documentNumber, etc.) | Sí — entidad User + DTOs |
| 2.2 Parámetros editables (teléfono, dirección, preferencias, avatar) | Sí — PATCH /users/me |
| 2.2 Preferencias JSON (idioma, timezone, notificaciones) | Sí — campo preferences (simple-json) |

---

## 3. Flujo: Empresa y RUC (Req 2.4)

```mermaid
flowchart TB
  A[Usuario autenticado] --> B[POST /companies]
  B --> C[ruc, legalName, tradeName, address]
  C --> D[RucVerificationProvider.validateFormat]
  D --> E{11 dígitos + checksum?}
  E -->|No| F[409 RUC inválido]
  E -->|Sí| G{ruc ya existe en DB?}
  G -->|Sí| H[409 RUC duplicado]
  G -->|No| I[Crear Company]
  I --> J[verificationStatus = PENDING]
  J --> K[Crear Membership ACTIVE para creador]
  K --> L[POST /companies/:id/verify opcional]
  L --> M[StubRucProvider.verify]
  M --> N[verificationStatus = VERIFIED]
```

**Requerimientos cubiertos:**

| Requerimiento | Contemplado en flujo |
|---------------|----------------------|
| 2.4 RUC 11 dígitos + checksum | Sí — StubRucProvider.validateFormat |
| 2.4 ruc único en DB | Sí — validación antes de insert |
| 2.4 Flujo: crear con ruc, legalName, tradeName, address | Sí — CreateCompanyDto |
| 2.4 verificationStatus PENDING al crear | Sí — default en Company |
| 2.4 Adapter para verificación externa (SUNAT) | Sí — IRucVerificationProvider + StubRucProvider; futuro SunatProvider |

---

## 4. Flujo: Membresías tipo GitHub (Req 2.3)

```mermaid
flowchart TB
  subgraph empresa [Empresa]
    Inv[Invitar por email]
    Approve[Aprobar membresía]
    Roles[Asignar roles]
    Remove[Remover miembro]
  end

  subgraph usuario [Usuario]
    Leave[Salir de empresa]
  end

  Inv --> Inv1{Usuario existe?}
  Inv1 -->|No| Inv2[Crear User + Membership INVITED]
  Inv1 -->|Sí| Inv3[Crear Membership INVITED o reactivar]
  Inv3 --> Inv4[Opcional: roleIds, memberType]
  Inv2 --> Inv4

  Approve --> App1[membershipStatus = ACTIVE]
  App1 --> App2[joinedAt = now]

  Roles --> R1[membership_roles: asignar roleIds]
  R1 --> R2[Roles por empresa o globales]

  Remove --> Rem1[membershipStatus = REMOVED]
  Rem1 --> Rem2[leftAt = now]
  Rem2 --> Rem3[Documentos COMPANY_DEPENDENT: companyVisibility = false]

  Leave --> L1[membershipStatus = LEFT]
  L1 --> L2[leftAt = now]
  L2 --> L3[Documentos COMPANY_DEPENDENT: companyVisibility = false]
```

**Requerimientos cubiertos:**

| Requerimiento | Contemplado en flujo |
|---------------|----------------------|
| 2.3 Empresa invita por email | Sí — POST /companies/:id/invitations |
| 2.3 Aprobar / retirar membresías | Sí — approve, DELETE members/:userId |
| 2.3 Asignar roles dentro de la empresa | Sí — PATCH members/:userId/roles, tabla membership_roles |
| 2.3 Usuario en múltiples empresas | Sí — relación User ↔ Memberships (N) |
| 2.3 membershipStatus INVITED, ACTIVE, SUSPENDED, LEFT, REMOVED | Sí — enum en Membership |
| 2.3 joinedAt, leftAt | Sí — columnas en Membership |
| 2.3 roles en contexto empresa | Sí — Role (companyId nullable) + MembershipRole |
| 2.3 memberType EMPLOYEE, CONTRACTOR, VISITOR, SECURITY, ADMIN | Sí — enum en Membership |

---

## 5. Flujo: Creación masiva CSV/Excel (Req 2.5)

```mermaid
flowchart TB
  A[POST /companies/:id/members/import] --> B[Subir archivo CSV o XLSX]
  B --> C{dryRun?}
  C -->|Sí| D[Parsear y validar filas]
  D --> E[Devolver resumen: created, invited, duplicates, invalidRows]
  E --> F[No persistir]

  C -->|No| G[Por cada fila válida]
  G --> H{Email ya existe?}
  H -->|Sí| I{Membresía activa en empresa?}
  I -->|Sí| J[duplicates++]
  I -->|No| K[Crear/actualizar Membership INVITED]
  K --> L[invited++]
  K --> M[Asignar roles por nombre si roles column]
  H -->|No| N[Crear User INVITED/PENDING_VERIFICATION]
  N --> O[Crear Membership INVITED]
  O --> P[created++]
  O --> M
  M --> Q[Opcional: guardar archivo en storage]
  Q --> R[Respuesta: resumen + invalidRows por fila]
```

**Requerimientos cubiertos:**

| Requerimiento | Contemplado en flujo |
|---------------|----------------------|
| 2.5 Subir CSV/XLSX | Sí — multipart, csv-parse + xlsx |
| 2.5 Resumen created, invited, duplicates, invalidRows | Sí — BulkImportResult |
| 2.5 Dry-run (validar sin crear) | Sí — query ?dryRun=true |
| 2.5 Si email existe → anexar a empresa y roles | Sí — invite/invited path |
| 2.5 Si no existe → crear usuario INVITED | Sí — created path |
| 2.5 Columnas email*, firstName*, lastName*, documentType*, documentNumber*, phone, memberType, roles | Sí — validación y mapeo en MembershipsService |

---

## 6. Flujo: Documentos independientes vs dependientes (Req 3)

```mermaid
flowchart TB
  subgraph subir [Subir documento]
    A[POST /documents] --> B{scope?}
    B -->|INDEPENDENT| C[companyId = null]
    B -->|COMPANY_DEPENDENT| D[companyId obligatorio]
    C --> E[Guardar Document]
    D --> E
    E --> F[fileUrl en storage local/GCS]
  end

  subgraph listar [Listar documentos]
    G[GET /documents] --> H[Filtro scope, companyId]
    H --> I[Solo owner_user_id = yo]
    I --> J[Si companyId: solo company_visibility = true]
  end

  subgraph salir_empresa [Al salir de empresa - Req 3.3]
    K[leave o remove] --> L[membershipStatus LEFT/REMOVED]
    L --> M[Documentos INDEPENDENT]
    M --> N[Sin cambio - siguen visibles]
    L --> O[Documentos COMPANY_DEPENDENT de esa empresa]
    O --> P[companyVisibility = false]
    P --> Q[Usuario ya no los ve en listado normal]
    Q --> R[Archivo permanece - auditoría]
  end
```

**Requerimientos cubiertos:**

| Requerimiento | Contemplado en flujo |
|---------------|----------------------|
| 3.1 Entidad Document: ownerUserId, companyId nullable, scope, docType, fileUrl, status, etc. | Sí — entidad Document |
| 3.1 scope INDEPENDENT \| COMPANY_DEPENDENT | Sí — DocumentScope enum |
| 3.1 status VALID, EXPIRED, PENDING_REVIEW, REJECTED | Sí — DocumentStatus |
| 3.3 Al LEFT/REMOVED: INDEPENDENT permanecen | Sí — no se tocan |
| 3.3 COMPANY_DEPENDENT: pierden visibilidad (companyVisibility=false) | Sí — markCompanyDependentDocumentsVisibility en leave/remove |
| 3.3 Conservar almacenamiento (no borrar) | Sí — soft-delete solo en DELETE /documents/:id; leave no borra archivos |
| POST/GET/PATCH/DELETE documents | Sí — endpoints implementados |

---

## 7. Criterios de aceptación MVP (Req 7) — Checklist

```mermaid
flowchart LR
  subgraph mvp [Criterios MVP]
    M1[Usuario registrarse, editar perfil, ver info]
    M2[Crear empresa RUC único y validación]
    M3[Empresa invitar por email y asignar roles]
    M4[Usuario en múltiples empresas con roles distintos]
    M5[Import masiva: duplicados, validar, anexar/crear, reporte]
    M6[Subir docs independientes y dependientes]
    M7[Al salir: independientes visibles; dependientes ligados a empresa]
  end

  M1 --> OK1[Sí]
  M2 --> OK2[Sí]
  M3 --> OK3[Sí]
  M4 --> OK4[Sí]
  M5 --> OK5[Sí]
  M6 --> OK6[Sí]
  M7 --> OK7[Sí]
```

| Criterio aceptación (prompt §7) | Contemplado |
|--------------------------------|-------------|
| Usuario puede registrarse, editar perfil y ver su información | Sí |
| Se puede crear una empresa con RUC único y validación de formato | Sí |
| Una empresa puede invitar un usuario por email y asignarle roles | Sí |
| Un usuario puede pertenecer a múltiples empresas con roles diferentes | Sí |
| Importación masiva: detectar duplicados, validar filas, anexar o crear/invitar, reporte detallado | Sí |
| Usuario puede subir documentos independientes y dependientes (companyId, scope) | Sí |
| Al salir de empresa: documentos independientes siguen visibles; dependientes ligados a empresa | Sí |

---

## 8. No contemplado o parcial (para ampliar después)

| Requerimiento | Estado |
|---------------|--------|
| 2.1 Verificación de email (hook / básico) | Dejado como hook; no implementado |
| 2.2 Puesto/cargo, centros/sedes/áreas por empresa | Solo memberType y roles; no campos extra de “puesto” o “sede” |
| 2.5 Guardar archivo en GCS + log importación en MongoDB | Archivo se guarda en storage local (stub); MongoDB no usado en MVP |
| 3.2 Catálogo de documentos obligatorios por tipo de usuario | No hay reglas de “obligatorios”; solo scope y docType libre |
| 4 Auditoría (quién creó/actualizó membresías, roles, documentos) | No hay tablas/audit_log en MVP |
| 4 Refresh tokens | Solo access token JWT |

Este flujo de lógica de negocio refleja lo implementado y permite comprobar que los requerimientos pedidos están contemplados en el diseño y en el código.
