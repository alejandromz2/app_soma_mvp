# Postman — APP SOMA Módulo Usuarios

Importa la colección `APP_SOMA_Users_Module.json` en Postman.

- **Variable de colección**: `baseUrl` = `http://localhost:3000/api`. Opcional: `token` (se rellena automáticamente al ejecutar **Auth > Login**).
- Ejecuta **Login** para obtener el JWT; el resto de carpetas usan Bearer token.
- En **Memberships** y **Documents** puedes definir variables de colección `companyId`, `userId`, `documentId` para las rutas que usan IDs.
