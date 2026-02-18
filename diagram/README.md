# Diagramas APP SOMA

Puedes ver los diagramas Mermaid en GitHub, en VS Code (con extensión Mermaid) o en [mermaid.live](https://mermaid.live).

**Flujo de lógica de negocio y requerimientos:** [flujo-logica-negocio.md](flujo-logica-negocio.md) — Ahí se detallan los flujos por dominio (cuenta, empresa/RUC, membresías, documentos, importación masiva) y la trazabilidad con los requerimientos del prompt.

---

## 1. Arquitectura general

```mermaid
flowchart TB
  subgraph usuario [Usuario]
    Browser[Navegador]
  end

  subgraph frontend [Frontend React - Puerto 5173]
    Vite[Vite Dev Server]
    Pages[Páginas: Login, Register, Perfil, Empresas, Documentos]
    AuthCtx[AuthContext]
    API[Cliente API / axios]
  end

  subgraph backend [Backend NestJS - Puerto 3000]
    API_prefix["/api"]
    AuthMod[AuthModule]
    UsersMod[UsersModule]
    CompaniesMod[CompaniesModule]
    MembershipsMod[MembershipsModule]
    DocumentsMod[DocumentsModule]
    JWTGuard[JwtAuthGuard]
  end

  subgraph datos [Datos]
    SQLite[(SQLite\ndata/soma.sqlite)]
  end

  Browser --> Vite
  Vite --> Pages
  Pages --> AuthCtx
  Pages --> API
  API -->|"Proxy /api"| API_prefix
  API_prefix --> JWTGuard
  JWTGuard --> AuthMod
  JWTGuard --> UsersMod
  JWTGuard --> CompaniesMod
  JWTGuard --> MembershipsMod
  JWTGuard --> DocumentsMod
  AuthMod --> SQLite
  UsersMod --> SQLite
  CompaniesMod --> SQLite
  MembershipsMod --> SQLite
  DocumentsMod --> SQLite
```

---

## 2. Flujo de login y registro

```mermaid
sequenceDiagram
  participant U as Usuario
  participant F as Frontend
  participant API as Cliente API
  participant B as Backend NestJS
  participant DB as SQLite

  Note over U,DB: Registro (POST /api/auth/register)
  U->>F: Completa formulario registro
  F->>API: register(datos)
  API->>B: POST /api/auth/register
  B->>B: Validar DTO
  B->>DB: Buscar email existente
  alt Email ya existe
    B-->>API: 409 Conflict
    API-->>F: Error
    F-->>U: "El email ya está registrado"
  else Email libre
    B->>B: bcrypt.hash(password)
    B->>DB: INSERT user (PENDING_VERIFICATION)
    B->>B: JWT.sign(payload)
    B-->>API: 201 { user, access_token }
    API-->>F: Guardar token en localStorage
    F->>AuthCtx: setUser, setToken
    F-->>U: Redirigir a /
  end

  Note over U,DB: Login (POST /api/auth/login)
  U->>F: Email y contraseña
  F->>API: login(email, password)
  API->>B: POST /api/auth/login
  B->>DB: SELECT user BY email
  alt Usuario no existe o password incorrecta
    B-->>API: 401 Unauthorized
    API-->>F: Error
    F-->>U: "Credenciales inválidas"
  else OK
    B->>B: bcrypt.compare(password, hash)
    B->>B: JWT.sign(payload)
    B-->>API: 200 { user, access_token }
    API-->>F: Guardar token en localStorage
    F->>AuthCtx: setUser, setToken
    F-->>U: Redirigir a /
  end

  Note over U,DB: Peticiones autenticadas
  U->>F: Navega a /profile
  F->>API: getMe() con Header Authorization Bearer token
  API->>B: GET /api/users/me
  B->>B: JwtAuthGuard valida token
  B->>B: JwtStrategy.validate(payload) -> user
  B->>DB: SELECT user BY id
  B-->>API: 200 user
  API-->>F: Datos de perfil
  F-->>U: Mostrar perfil
```

---

## 3. Flujo de autenticación (resumen)

```mermaid
flowchart LR
  subgraph public [Rutas públicas]
    Login[Login]
    Register[Registro]
  end

  subgraph protected [Rutas protegidas]
    Perfil[Mi perfil]
    Empresas[Empresas]
    Documentos[Documentos]
  end

  subgraph auth [AuthContext]
    Token[token]
    User[user]
  end

  Login -->|"POST /api/auth/login"| Token
  Register -->|"POST /api/auth/register"| Token
  Token --> User
  User --> Perfil
  User --> Empresas
  User --> Documentos

  API[Cliente API] -->|"Authorization: Bearer token"| Backend[Backend]
  Perfil --> API
  Empresas --> API
  Documentos --> API
```

---

## 4. Módulos del backend

```mermaid
flowchart TB
  subgraph controllers [Controladores API]
    AuthCtrl[AuthController]
    UsersCtrl[UsersController]
    CompaniesCtrl[CompaniesController]
    MembershipsCtrl[MembershipsController]
    DocumentsCtrl[DocumentsController]
  end

  subgraph services [Servicios]
    AuthSvc[AuthService]
    UsersSvc[UsersService]
    CompaniesSvc[CompaniesService]
    MembershipsSvc[MembershipsService]
    DocumentsSvc[DocumentsService]
  end

  subgraph entities [Entidades SQLite]
    User[User]
    Company[Company]
    Membership[Membership]
    Role[Role]
    Document[Document]
  end

  AuthCtrl --> AuthSvc
  UsersCtrl --> UsersSvc
  CompaniesCtrl --> CompaniesSvc
  MembershipsCtrl --> MembershipsSvc
  DocumentsCtrl --> DocumentsSvc

  AuthSvc --> User
  UsersSvc --> User
  CompaniesSvc --> Company
  CompaniesSvc --> Membership
  MembershipsSvc --> User
  MembershipsSvc --> Company
  MembershipsSvc --> Membership
  MembershipsSvc --> Role
  DocumentsSvc --> Document
  Document --> User
  Document --> Company
```

---

## 5. Guard JWT y rutas

```mermaid
flowchart TB
  Request[Petición entrante]
  Request --> JwtGuard{JwtAuthGuard}
  JwtGuard -->|"@Public"| Allow[Permitir]
  JwtGuard -->|Sin @Public| Extract[Extraer Bearer token]
  Extract --> Validate{JWT válido?}
  Validate -->|No| Reject[401 Unauthorized]
  Validate -->|Sí| LoadUser[Cargar usuario desde DB]
  LoadUser --> Attach[Adjuntar user a request]
  Attach --> Allow
  Allow --> Controller[Controller]
```
