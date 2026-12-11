# Reconoce ISTLC

Muro de reconocimientos del Tecnológico Liceo Cristiano. La comunidad puede agradecer la ayuda de otras personas, consultar el muro y revisar los reconocimientos recibidos y enviados.

El proyecto parte de la API original de Express. Mantiene rutas, controladores, servicios, repositorios y middleware. La API y la interfaz están escritas en **TypeScript**, con comprobación estricta de tipos. La interfaz utiliza React con Vite, Material UI y React Router, siguiendo los ejemplos de clase y las cinco pantallas de referencia.

## Ejecutar

Requiere Node.js **24.12 o superior**. Se verificó con Node.js 26.11.1.

En PowerShell, desde la carpeta del proyecto:

```powershell
npm ci
Copy-Item .env.example .env
npm run build
npm start
```

Si ya existe un archivo `.env`, conserva su configuración. Abre [Reconoce](http://127.0.0.1:4000). Express sirve tanto la API como las pantallas compiladas. El servidor compilado se guarda en `build/app.js` y el cliente en `dist`.

### Desarrollo

Usa dos terminales:

```powershell
npm run dev
```

```powershell
npm run dev:frontend
```

Vite abre el cliente en [http://127.0.0.1:5173](http://127.0.0.1:5173) y redirige `/api` a Express en el puerto 4000. Para que los enlaces de recuperación vuelvan a Vite, cambia `APP_URL` a `http://127.0.0.1:5173` en `.env` y reinicia la API.

## Pantallas

- **Inicio de sesión:** usuario o correo, contraseña visible/oculta, Recordarme y recuperación.
- **Crear cuenta:** nombre, correo institucional, usuario, carrera, foto opcional, contraseña y condiciones.
- **Recuperar contraseña:** solicitud de enlace y formulario de contraseña nueva con confirmación.
- **Muro:** publicación, búsqueda por nombre o usuario, filtro por carrera, orden, cualidades, Me gusta y adhesiones con estrella.
- **Mi perfil:** foto, datos, contadores reales, listas de recibidos/enviados, edición de perfil y valoraciones.
- **Cuentas:** pantalla adicional exclusiva de administración para suspender, reactivar o eliminar cuentas.

La navegación se adapta a celulares con un menú lateral desplegable. Las fotografías y los avatares de ejemplo se muestran a partir de las imágenes de referencia proporcionadas, mediante recursos SVG locales; no requieren servicios externos.

## Datos y cuentas de ejemplo

Sin `DATABASE_URL`, los datos se guardan en **SQLite**, usando `node:sqlite`, en `data/reconoce.sqlite`. Con `DATABASE_URL`, el backend utiliza **PostgreSQL en Neon**. Usuarios, fotos, reconocimientos, reacciones y sesiones persisten en la base seleccionada. La carpeta `data` y `.env` están excluidos de Git.

SQLite permite ejecutar la entrega local sin instalar un servidor de base de datos. La conexión está en `backend/src/config/base.ts`, el esquema en `backend/src/config/db.ts` y las consultas parametrizadas en los repositorios. En Render se exige `DATABASE_URL` para evitar guardar información en archivos temporales.

Con `SEED_DEMO=true`, una base vacía recibe cuatro carreras, cuatro cuentas y dos reconocimientos:

| Usuario | Contraseña | Rol |
| --- | --- | --- |
| ana.martinez | AnaDemo123! | usuario |
| pedro.ramirez | PedroDemo123! | usuario |
| lucia.torres | LuciaDemo123! | usuario |
| admin.tlc | AdminDemo123! | admin |

Los correos de ejemplo son el usuario seguido de `@tecnologicoliceocristiano.edu.ec`. Los contadores y las reacciones muestran datos reales, por eso no replican las cifras decorativas del diseño.

El usuario debe tener de 8 a 20 caracteres. El correo debe terminar en `@tecnologicoliceocristiano.edu.ec`. La contraseña admite de 8 a 128 caracteres, con una letra y un número. Las fotos admiten JPG o PNG de hasta 5 MB.

## Sesiones y permisos

El registro requiere verificar el correo institucional antes de crear la cuenta. Solicita un código con `POST /api/auth/codigo-registro` enviando `{ correo }` y agrega `codigo` a los datos de `/auth/registrar`. El código vence en diez minutos, admite cinco intentos y se consume al registrar. Solo se acepta el dominio exacto `@tecnologicoliceocristiano.edu.ec`. El reenvío requiere esperar un minuto. El correo verificado no se modifica desde el perfil.

Para correo real configura SMTP o Brevo según `.env.example`. `REGISTRO_LOCAL=true` permite probar el flujo sin enviar correo y muestra un código identificado como local; esta opción se ignora en producción. Sin proveedor ni modo local, el registro devuelve un error de configuración y no crea cuentas.

Los ejemplos de clase están en JSX; sus componentes se adaptan a TSX: `Layout` conserva `NavLink` y `Outlet` de `routers-outlets`; los formularios usan estado, eventos y controles MUI como `estados-mui`; las tarjetas usan props y callbacks como `props-estilos` y `Actividad`; el perfil compone avatar y datos como `intro`; `EsqueletoTarjetas` adapta el componente de `efectos` y se usa durante la carga del muro.

Las contraseñas se almacenan con sal aleatoria y scrypt. Los tokens se guardan como hashes en la base y vencen a las 12 horas; con Recordarme duran 30 días. Cerrar sesión invalida el token.

Solo el autor puede editar o eliminar sus publicaciones. Cada persona puede dar un Me gusta, una adhesión y una valoración por publicación, de forma independiente. La adhesión es un sí/no; la valoración va de 1 a 5 y se puede retirar con 0. El autor no puede adherirse ni valorar su propio reconocimiento.

Hay una sola cuenta administradora. Puede suspender o eliminar otras cuentas. La suspensión revoca las sesiones existentes. Eliminar una cuenta elimina también sus reconocimientos y reacciones. La cuenta administradora no puede eliminarse ni suspenderse desde la API.

## Recuperación de contraseña

### SMTP de Gmail integrado

El servicio compartido `backend/src/services/correo.service.ts` envía los códigos de registro y los enlaces de recuperación. Configura en `.env` `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_USER` con una cuenta remitente real y `SMTP_PASS` con su contraseña de aplicación de Google. `SMTP_FROM` puede ser `Reconoce <correo-remitente>` y debe corresponder a esa cuenta o a un alias autorizado. Mantén `REGISTRO_LOCAL=false` y `RECUPERACION_LOCAL=false` para enviar mensajes reales.

Ejecuta `npm run verificar:smtp` para comprobar conexión y autenticación usando el mismo servicio de la API. Luego ejecuta `npm run build` y reinicia con `npm start`. La entrega se prueba desde Crear cuenta → Enviar código de verificación. La institución debe permitir contraseñas de aplicaciones en Google Workspace; si no están disponibles, el administrador debe facilitar otro método autorizado. Las credenciales permanecen en `.env`, excluido de Git.

Para probar sin correo, configura:

```dotenv
RECUPERACION_LOCAL=true
APP_URL=http://127.0.0.1:4000
```

En este modo, la pantalla muestra un enlace identificado como prueba local. Vence en 20 minutos y solo puede utilizarse una vez. Restablecer la contraseña invalida todas las sesiones de la cuenta.

Para enviar correos reales, configura `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM`, y cambia `RECUPERACION_LOCAL=false`. El envío utiliza Nodemailer. Con `NODE_ENV=production`, nunca se muestra el enlace local; sin SMTP configurado la API devuelve 503.

## Render gratuito, Neon y Brevo

`render.yaml` define un servicio Node Free que entrega frontend y API desde la raíz del repositorio. Construye con `npm ci --include=dev && npm run build` e inicia con `npm start`. En Render escucha en `0.0.0.0` y usa `PORT`. La recuperación usa `RENDER_EXTERNAL_URL` si no se configura `APP_URL`.

### Neon

Selecciona la rama destinada a Reconoce y copia su cadena PostgreSQL con pooling y TLS desde Connect. Guárdala en `DATABASE_URL` de `.env` y en las variables privadas de Render, nunca en Git.

- `npm run verificar:neon`: comprueba la conexión sin modificar datos.
- `npm run migrar:neon`: copia carreras, cuentas, reconocimientos y reacciones a Neon mediante una transacción. Se cancela si Neon ya contiene usuarios. Conserva SQLite y no copia sesiones ni códigos; después debes iniciar sesión de nuevo.
- `npm run test:neon`: ejecuta la suite en un esquema temporal separado y lo elimina al terminar; no utiliza las tablas reales.

### Brevo por HTTPS

Crea una cuenta Free, verifica tu correo y completa el alta con información real. Agrega el remitente desde la configuración de remitentes y verifica el código recibido. Si Brevo exige autenticar el dominio institucional, consulta al administrador del tecnológico.

En Settings → SMTP & API → API Keys, genera una clave para enviar correos transaccionales. Guárdala en `BREVO_API_KEY`, nunca en el código ni en el chat. Configura `MAIL_PROVIDER=brevo`, `MAIL_FROM_EMAIL` con el remitente verificado y `MAIL_FROM_NAME=Reconoce`. Mantén `REGISTRO_LOCAL=false` y `RECUPERACION_LOCAL=false`.

El servicio usa `POST https://api.brevo.com/v3/smtp/email` y valida la respuesta antes de informar que envió el código. Así funciona sin los puertos SMTP bloqueados por Render Free.

### Publicar

Sube los cambios y `render.yaml` a GitHub. Dentro del proyecto Reconoce de Render, crea un Web Service Node con rama `main`, directorio raíz vacío y plan Free. Usa los comandos de `render.yaml` y configura estas variables en Environment:

```dotenv
NODE_ENV=production
HOST=0.0.0.0
DATABASE_URL=<cadena privada de Neon>
MAIL_PROVIDER=brevo
BREVO_API_KEY=<clave privada de Brevo>
MAIL_FROM_EMAIL=<remitente verificado>
MAIL_FROM_NAME=Reconoce
SEED_DEMO=false
REGISTRO_LOCAL=false
RECUPERACION_LOCAL=false
```

No importes las variables de Storage, Better Auth o Realtime: este proyecto no las utiliza. Cuando el despliegue esté Live, comprueba `/api/carreras`, acceso con las cuentas migradas y el registro de una cuenta que reciba su código real. Render Free puede dormir por inactividad; los datos quedan en Neon. Revisa las cuotas vigentes de los planes Free de cada proveedor.

## API

URL base: `http://127.0.0.1:4000/api`.

| Método | Ruta | Función |
| --- | --- | --- |
| GET | /carreras | Consultar carreras |
| POST | /auth/registrar | Crear cuenta estándar |
| POST | /auth/login | Obtener token |
| POST | /auth/logout | Invalidar sesión |
| POST | /auth/recuperar-contrasena | Solicitar enlace |
| POST | /auth/restablecer-contrasena | Restablecer contraseña |
| GET | /usuarios?buscar=texto | Buscar personas |
| GET | /perfil | Consultar perfil y contadores |
| PATCH | /perfil | Editar nombre, usuario, correo, carrera y foto opcional |
| PUT | /perfil/foto | Cambiar foto o retirarla |
| GET | /estadisticas | Reconocimientos y personas valoradas este mes |
| GET | /reconocimientos | Consultar muro |
| POST | /reconocimientos | Publicar |
| PATCH | /reconocimientos/:id | Editar publicación propia |
| DELETE | /reconocimientos/:id | Eliminar publicación propia |
| PUT | /reconocimientos/:id/me-gusta | Activar o retirar Me gusta |
| PUT | /reconocimientos/:id/estrella | Activar o retirar adhesión |
| PUT | /reconocimientos/:id/valoracion | Valorar o retirar valoración |
| PATCH | /usuarios/:id/suspension | Suspender o reactivar, solo admin |
| DELETE | /usuarios/:id | Eliminar otra cuenta, solo admin |

Carreras, registro, login y recuperación son públicos. Las demás rutas requieren `Authorization: Bearer <token>`.

El listado de reconocimientos acepta `vista=todos|carrera|recibidos|enviados` y `buscar=texto`. La vista carrera utiliza la carrera del destinatario. Los listados vacíos devuelven `200 []`; los recursos individuales inexistentes devuelven `404`.

Cuerpos de ejemplo:

```json
{ "identificador": "ana.martinez", "contrasena": "AnaDemo123!", "recordarme": false }
```

```json
{ "destinatarioId": 2, "mensaje": "Gracias por explicar el tema con paciencia.", "cualidad": "Generosidad" }
```

```json
{ "activa": true }
```

```json
{ "valor": 4 }
```

```json
{ "correo": "ana.martinez@tecnologicoliceocristiano.edu.ec" }
```

```json
{ "token": "<token del enlace>", "contrasena": "NuevaClave123!", "confirmacion": "NuevaClave123!" }
```

Las fotos se envían como `{ "fotoUrl": "data:image/png;base64,..." }`, o `{ "fotoUrl": null }` para retirarlas.

## Base sin datos de ejemplo

Configura `SEED_DEMO=false` antes de crear una base nueva. Cambiar esta opción no borra datos existentes. Para crear la primera cuenta administradora en una base sin administrador, completa estas variables en `.env`:

```dotenv
ADMIN_NOMBRE=Administración ISTLC
ADMIN_USUARIO=admin.istlc
ADMIN_CORREO=administracion@tecnologicoliceocristiano.edu.ec
ADMIN_CARRERA_ID=1
ADMIN_PASSWORD=<contraseña propia>
```

Ejecuta `npm run crear-admin`. El comando no reemplaza una cuenta administradora existente. Después retira `ADMIN_PASSWORD` del archivo. Para cambiar esa contraseña se utiliza la recuperación.

## Pruebas

```powershell
npm run typecheck
npm test
npm run build
```

Las pruebas usan una base temporal independiente y no alteran la base de trabajo. Cubren autenticación, duplicados, fotos, edición, autoría, filtros, reacciones, recuperación de un solo uso, expiración, SMTP local, moderación, persistencia entre procesos y límites de intentos.

## TypeScript

Los componentes React utilizan `.tsx`; la API, los modelos, la lógica HTTP, las pruebas y la configuración de Vite utilizan `.ts`. No se conservan versiones JavaScript duplicadas del código fuente.

`backend/tsconfig.json` configura la API con `NodeNext`, `strict: true` y salida en `build`. `frontend/tsconfig.json` comprueba React con `react-jsx` y resolución de módulos de Vite.

Los imports de la API terminan en `.js` porque apuntan al nombre que tendrá el archivo compilado, tal como en `personas-api-ts`. Los archivos fuente correspondientes son `.ts`.

- `npm run typecheck`: comprueba los tipos de la API y el cliente.
- `npm run build:api`: compila la API, los scripts y las pruebas.
- `npm test`: compila y ejecuta las 15 pruebas.
- `npm run build`: comprueba los tipos y compila servidor y pantallas.
- `npm start`: ejecuta el servidor compilado.
- `npm run dev`: ejecuta la API TypeScript con tsx y reinicio automático.

Después de actualizar desde la versión JavaScript, ejecuta `npm ci` para instalar las herramientas y definiciones declaradas en `package.json`. No se requieren cambios en la base de datos ni en `.env`.

## Estructura

```text
frontend/                 # React, TypeScript y Material UI
    public/
    src/
        componentes/
        paginas/
        App.tsx
        api.ts
        index.css
        main.tsx
        modelos.ts
    tsconfig.json
    vite.config.ts
backend/                  # Express, TypeScript y SQLite
    app.ts
    src/
        config/db.ts
        controllers/
        middlewares/
        models/
        repos/
        routes/
        services/
        types/
    scripts/
        crear-admin.ts
        verificar-smtp.ts
    test/api.test.ts
    tsconfig.json
data/                     # Base de datos local (excluida de Git)
.env                      # Configuración privada (excluida de Git)
package.json              # Dependencias y comandos compartidos
package-lock.json
```

Ejecuta todos los comandos desde la raíz del proyecto. En desarrollo, usa `npm run dev:backend` y `npm run dev:frontend` en terminales separadas. Para ejecutar la entrega compilada, usa `npm run build` y `npm start`. Las salidas generadas siguen en `build/` (servidor) y `dist/` (interfaz).
