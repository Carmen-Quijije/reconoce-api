# Reconoce ISTLC

## Proyecto Neon

- Organización: `org-square-sound-80816330`.
- Proyecto existente: `super-fog-15112050` (Reconoce-istlc).
- Rama de la aplicación: `br-icy-resonance-bere16jf` (`production`).
- Reutilizar este proyecto y esta rama. Pasar su identificador explícitamente al usar herramientas MCP que admitan `branchId`.
- La CLI resuelve el proyecto y la rama desde `.neon`. Las credenciales están en `.env`; no imprimirlas ni incluirlas en Git.
- No ejecutar `neon deploy` para consultar datos o actualizar credenciales. Revisar su plan antes de aplicar cambios a los servicios existentes.

## Aplicación

- `frontend/`: React, TypeScript y Material UI.
- `backend/`: Express y TypeScript, PostgreSQL en Neon con `pg`; SQLite se conserva para desarrollo sin `DATABASE_URL`.
- Conservar el registro institucional con código y la autenticación propia de Reconoce.
- Render debe usar el plan Free; el correo de producción utiliza Brevo por HTTPS.
- No habilitar servicios adicionales ni cambiar planes por el solo hecho de configurar herramientas del agente.

## Verificación

- Ejecutar los comandos desde la raíz: `npm run build` y `npm test`.
- `npm run verificar:neon` comprueba la conexión sin modificar tablas.
- `npm run test:neon` ejecuta la suite en un esquema temporal separado y lo elimina al terminar.
- `npm run migrar:neon` es para una primera copia a una base sin usuarios; no repetirlo sobre la base ya migrada.
