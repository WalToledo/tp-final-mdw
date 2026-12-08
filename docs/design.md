# Diseño técnico — Recitales

Complementa a `docs/spec.md`. Describe cómo se construye lo que ahí se pide.

## 1. Arquitectura general

```
Navegador (Chrome)
   │  https://recitales.vercel.app            ← un solo origen para el navegador
   ▼
Proyecto Vercel "frontend"  (root: frontend/)
   ├─ /, /artists, /admin/...  → SPA React (index.html)
   └─ /api/*  ──rewrite──►  Proyecto Vercel "backend" (root: backend/)
                                 │  Express como Vercel Function (Fluid compute)
                                 ▼
                            MongoDB Atlas (cluster gratuito)
```

- **Monorepo** con `backend/` y `frontend/`, cada uno con su `package.json`.
- **Dos proyectos de Vercel** conectados al mismo repositorio, cada uno con su *Root Directory*.
- **Rewrite `/api/*`:** `frontend/vercel.json` reenvía todas las llamadas a `/api` al dominio del backend. El navegador solo habla con el dominio del frontend, así que la cookie de sesión de Better Auth es *first-party*: no hace falta CORS con credenciales ni `SameSite=None`.
- **En desarrollo** se replica lo mismo con el proxy de Vite (`frontend/vite.config.ts`): `localhost:5173/api` → `localhost:3000/api`.

### Por qué Vercel también para el backend

El plan gratuito de Render apaga el servicio tras unos 15 minutos sin tráfico y tarda alrededor de un minuto en despertar. Si el docente abre la app en ese momento, la vista pública aparece vacía o con error. Vercel ejecuta Express sin configuración extra (`export default app` en `src/index.ts`) y no tiene ese problema.

Consecuencias del modelo serverless:
1. **Conexión a Mongo cacheada** (ver §6).
2. **Sin sistema de archivos persistente:** las imágenes van a Vercel Blob (OPT-IMG, §11.4).
3. **Atlas sin IP fija:** en *Network Access* se habilita `0.0.0.0/0`. La seguridad queda en el usuario y la contraseña de la base, que viven solo en Vercel y en el `.env` local.
4. **Límite de duración por request:** irrelevante para el CRUD; en el agente LLM se acota con pocos pasos y sin streaming (§11.6).

## 2. Stack

| Capa | Tecnología |
|---|---|
| Backend | Node.js 22+, Express 5, TypeScript (ESM), Mongoose, Zod |
| Base de datos | MongoDB Atlas |
| Autenticación | Better Auth con adaptador de MongoDB y plugin `admin` |
| Frontend | React, Vite, TypeScript, React Router (modo declarativo), React Hook Form, Zod, Tailwind CSS |
| Estado global | Redux Toolkit + RTK Query |
| Despliegue | Vercel (dos proyectos) |

## 3. Estructura de carpetas

```
backend/src/
  index.ts              ← crea la app Express, export default (Vercel) y listen (local)
  config/env.ts         ← lectura de variables de entorno
  config/db.ts          ← conexión Mongoose cacheada
  lib/auth.ts           ← instancia de Better Auth
  middlewares/          ← auth.ts (loadSession, requireAuth, requireAdmin), connectDb.ts, errorHandler.ts (notFound, errorHandler)
  models/               ← artist.model.ts (Walter), event.model.ts (Francisco)
  schemas/              ← esquemas Zod de entrada: artist.schema.ts, event.schema.ts
  controllers/          ← artists.controller.ts, events.controller.ts
  routes/               ← index.ts (router /api, /me, /health), artists, events, docs, uploads y agent (*.routes.ts)
  docs/swagger.ts       ← spec Swagger 2.0 escrita a mano
  scripts/seed-*.ts     ← seeds: admin, user, artists, events
  utils/httpError.ts    ← error con código HTTP

frontend/src/
  main.tsx, App.tsx     ← providers y mapa de rutas
  app/                  ← store, api (RTK Query), hooks tipados
  features/artists/     ← artistsApi.ts (injectEndpoints) y ArtistForm.tsx
  features/events/      ← eventsApi.ts y EventForm.tsx
  features/auth/        ← authClient.ts (cliente Better Auth)
  components/           ← Layout, ConfirmModal, Pagination, RequireAdmin (guard)
  pages/                ← vistas públicas, Login, Register, NotFound; pages/admin/* con las tablas del panel

frontend/e2e/           ← tests end-to-end con Playwright
```

## 4. Modelos de datos

### 4.1 `artists` (Walter)

| Campo | Tipo | Reglas |
|---|---|---|
| `name` | string | Requerido, 2–100 caracteres, recortado. |
| `genre` | string (enum) | `rock`, `pop`, `electronica`, `folklore`, `urbano`, `jazz`, `otro`. |
| `debutYear` | number | Entero, entre 1900 y el año actual. |
| `international` | boolean | Por defecto `false`. |
| `imageUrl` | string | URL válida; opcional. |
| `active` | boolean | Por defecto `true`. Baja lógica. |
| `createdAt` / `updatedAt` | Date | `timestamps: true` de Mongoose. |

### 4.2 `events` (Francisco)

| Campo | Tipo | Reglas |
|---|---|---|
| `name` | string | Requerido, 2–120 caracteres. |
| `date` | Date | Requerida. En el alta, debe ser futura. |
| `ticketPrice` | number | ≥ 0. |
| `soldOut` | boolean | Por defecto `false`. |
| `posterUrl` | string | URL válida; opcional. |
| `artist` | ObjectId → `artists` | Requerido; debe existir y estar activo. |
| `active` | boolean | Por defecto `true`. Baja lógica. |
| `createdAt` / `updatedAt` | Date | `timestamps: true`. |

Los dos modelos superan el mínimo de 4 atributos y 3 tipos (texto, número, fecha, booleano).

### 4.3 Autenticación (no cuentan como modelos propios)

Las colecciones `user`, `session`, `account` y `verification` las crea Better Auth. El plugin `admin` agrega a `user` los campos `role` (por defecto `user`), `banned`, etc.

## 5. Contrato de la API

Prefijo común: `/api`. Respuestas en JSON. Los errores tienen la forma:

```json
{ "error": "Datos inválidos", "details": [{ "field": "name", "message": "Requerido" }] }
```

### 5.1 Recursos `artists` y `events`

El contrato es idéntico para los dos; se muestra con `<recurso>`.

| Método | Ruta | Acceso | Éxito | Errores |
|---|---|---|---|---|
| GET | `/api/<recurso>` | Público | 200 | 400 (query inválida); 401/403 con `includeInactive=true` |
| GET | `/api/<recurso>/:id` | Público | 200 | 400 (id mal formado), 404 (también si está inactivo y no sos admin) |
| POST | `/api/<recurso>` | admin | **201** + documento creado | 400, 401, 403 |
| PATCH | `/api/<recurso>/:id` | admin | 200 + documento actualizado | 400, 401, 403, 404 |
| PATCH | `/api/<recurso>/:id/deactivate` | admin | 200 (baja lógica: `active: false`) | 401, 403, 404 |
| PATCH | `/api/<recurso>/:id/activate` | admin | 200 (reactivar) | 401, 403, 404 |
| DELETE | `/api/<recurso>/:id` | admin | **204** (baja física) | 401, 403, 404, 409 |

**Parámetros de listado:**
- `page`, `limit` (opcional OPT-PAG, por ahora solo en `artists`; en `events` queda pendiente, PR-18): por defecto `page=1`, `limit=10`, máximo `limit=50`.
- `artists`: `genre`, `q` (búsqueda por nombre).
- `events`: `from`, `to` (rango de fechas), `artist` (id). Orden por `date` ascendente.
- `includeInactive=true`: **solo admin**. Sin ese parámetro, el listado devuelve únicamente `active: true`. Si lo envía alguien sin sesión → 401; con rol `user` → 403.

**Respuesta de listado** (`artists` ya pagina; un recurso sin OPT-PAG devuelve solo `{ "data": [ ... ] }`):
```json
{ "data": [ ... ], "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
```

`GET /api/events` y `GET /api/events/:id` devuelven `artist` populado con `{ _id, name, genre, imageUrl }`.

### 5.2 Reglas de baja

| Acción | Regla |
|---|---|
| Baja lógica | Siempre permitida. El registro desaparece de la vista pública pero sigue en el panel admin. |
| Baja física | Solo si el registro ya está inactivo. Si está activo → **409** con mensaje "Primero dalo de baja". |
| Baja física de un artista con eventos | Bloqueada con **409**: "El artista tiene N eventos asociados". |
| Alta o edición de evento con artista inexistente o inactivo | **400**: "El artista seleccionado no existe" / "El artista seleccionado no está activo". |

> 409 no figura en la lista de la consigna, pero es el código correcto para un conflicto de estado; los obligatorios (201, 400, 401, 403, 404) se usan donde corresponde.

### 5.3 Autenticación

| Ruta | Responsable |
|---|---|
| `/api/auth/*` | Handler de Better Auth (registro, login, logout, sesión, plugin admin). |
| `GET /api/me` | `requireAuth`: 200 `{ user }` con el usuario de la sesión; sin sesión → 401. Lo usa el frontend para saber quién está logueado. |

Middlewares propios:
- **`requireAuth`**: obtiene la sesión con `auth.api.getSession({ headers })`. Sin sesión → **401**. Guarda `req.user` y `req.session`.
- **`requireAdmin`**: usa `requireAuth` y verifica `req.user.role === "admin"`. Si no → **403**.

Notas de integración (verificadas contra la documentación de Better Auth 1.7):
- El handler de Better Auth se monta **antes** de `express.json()`.
- `baseURL` = URL pública del **frontend** (porque `/api` llega a través del rewrite).
- `trustedOrigins` incluye la URL del frontend.
- Plugin `admin` con `defaultRole: "user"`.
- El primer admin se crea con `npm run seed:admin`, que crea (o promueve) el usuario de `ADMIN_EMAIL`/`ADMIN_PASSWORD`. Como el endpoint `set-role` del plugin exige ser admin, el primero se promueve directo en la colección `user`.
- La instancia de Better Auth se crea en el primer uso (`getAuth()` en `lib/auth.ts`), después de conectar Mongoose, y reutiliza su `MongoClient` (`mongoose.connection.getClient()`): una sola conexión por instancia de la función.
- En Express 5 el handler se monta en `/api/auth/*splat`.

### 5.4 Salud

`GET /api/health` → 200 `{ status: "ok", db: "connected", readyState }` o 503 `{ status: "error", db: "disconnected", message }` si Atlas no responde. Sirve para verificar cada deploy.

### 5.5 Endpoints de los opcionales

| Método y ruta | Acceso | Opcional | Detalle |
|---|---|---|---|
| `GET /api/docs`, `GET /api/docs.json` | Público | OPT-SWG | UI y spec Swagger 2.0 (§11.3). |
| `POST /api/uploads` | admin | OPT-IMG | Multipart con `file` y `folder` opcional (`artists` \| `events`) → 201 `{ url }`. Errores: 400 (sin archivo o formato no permitido), 401, 403, 413 (> 4 MB) (§11.4). |
| `/api/auth/admin/*` | admin | OPT-SES | Endpoints del plugin `admin` de Better Auth (§11.2). |
| `/api/auth/sign-in/social`, `/api/auth/callback/google` | Público | OPT-GOO | Flujo OAuth de Google (§11.5). |
| `POST /api/agent` | Público con rate limit | OPT-LLM | Agente con herramientas → `{ reply }`. Errores: 400 (cuerpo inválido), 429 con `Retry-After`, 503 (sin API key o proveedor caído) (§11.6). |

## 6. Conexión a MongoDB en Vercel

`backend/src/config/db.ts` guarda la conexión y la promesa en curso en `globalThis`. Cada instancia de la función conecta una vez y reutiliza la conexión en los requests siguientes. Si la conexión falla, se limpia la promesa para reintentar en el próximo request. El middleware `ensureDbConnection` garantiza la conexión antes de llegar a los controladores.

## 7. Validación

- **Backend:** un esquema Zod por operación (`createArtistSchema`, `updateArtistSchema = create.partial()`, `listArtistsQuerySchema`). Cada controlador parsea `req.body`/`req.query` con su esquema (`schema.parse(...)`); el `ZodError` lo convierte el `errorHandler` en 400 con un mensaje por campo. No hace falta un middleware `validate` aparte.
- **Frontend:** React Hook Form con `zodResolver`, usando esquemas equivalentes. Los errores se muestran debajo de cada campo.
- Un `:id` mal formado produce `CastError` de Mongoose y se responde 400.

## 8. Frontend

### 8.1 Rutas

| Ruta | Acceso | Contenido | Responsable |
|---|---|---|---|
| `/` | Público | Cartelera de próximos eventos activos | Francisco |
| `/events/:id` | Público | Detalle del evento con su artista | Francisco |
| `/artists` | Público | Lista de artistas activos | Francisco (paginación: Walter) |
| `/artists/:id` | Público | Detalle del artista y sus eventos | Francisco |
| `/login` | Público | Inicio de sesión | Francisco |
| `/register` | Público | Registro | Walter |
| `/admin` | admin | Inicio del panel (guard `RequireAdmin`: Walter) | Francisco |
| `/admin/artists` | admin | CRUD de artistas | Francisco (paginación e imagen: Walter) |
| `/admin/events` | admin | CRUD de eventos | Francisco |
| `/admin/users` | admin | Usuarios y roles (OPT-SES) | Walter |
| `/admin/users/:id/sessions` | admin | Sesiones activas de un usuario (OPT-SES) — pendiente (PR-20) | Francisco |
| `/asistente` | Público | Chat con el agente LLM (OPT-LLM) — pendiente (PR-28) | Francisco |
| `*` | Público | Página 404 (`NotFound`) | Francisco |

**Guards:**
- Un único guard, `components/RequireAdmin.tsx`, envuelve todas las rutas `/admin/*`: sin sesión → `<Navigate to="/login" state={{ from }} />`; con rol `user` → pantalla 403 "Sin acceso al backstage".
- Logout → `authClient.signOut()` y navegación a `/`.

### 8.2 Estado

- RTK Query (`app/api.ts`) con `baseUrl: "/api"` y `credentials: "include"`.
- Cada integrante agrega sus endpoints con `api.injectEndpoints` en `features/<modelo>/<modelo>Api.ts`.
- `app/api.ts` define `getHealth`, `getMe` y `uploadImage`.
- Tags `Artist`, `Event` y `Session`: las mutaciones invalidan los tags, así la vista pública y el panel se actualizan solos (RQ-FE-5).
- La sesión se obtiene con `useGetMeQuery` (`GET /api/me`), que usan `Layout` y `RequireAdmin`.

### 8.3 Componentes compartidos

- `Layout`: navegación y cierre de sesión.
- `ConfirmModal`: título, mensaje y botones *Cancelar* y *Confirmar*; se usa en toda baja lógica y física (RQ-FE-6).
- `Pagination` (OPT-PAG).
- `RequireAdmin`: guard de `/admin/*` (§8.1).

## 9. Flujo de datos de punta a punta (guía para el coloquio)

Ejemplo: el admin crea un artista.

1. **Formulario:** `ArtistForm` (React Hook Form + `zodResolver(artistFormSchema)`, con las mismas reglas que el backend) valida en el cliente.
2. **Estado:** al enviar se llama a la mutación `useCreateArtistMutation` de RTK Query.
3. **Ruta (frontend → backend):** `POST /api/artists` sale al dominio del frontend; Vercel lo reenvía al backend con la cookie de sesión.
4. **Middlewares:** `ensureDbConnection` → `requireAdmin` (sesión de Better Auth; 401/403).
5. **Controlador:** `createArtist` hace `Artist.create(createArtistSchema.parse(req.body))` y responde **201**. Si el cuerpo es inválido, el `ZodError` lo convierte el `errorHandler` en 400.
6. **Base de datos:** Mongoose inserta el documento en la colección `artists` de Atlas.
7. **Vuelta:** RTK Query invalida el tag `Artist`; el listado del panel y la vista pública `/artists` se vuelven a pedir y muestran el nuevo registro.

El recorrido de `events` es igual, con la validación extra de que el artista exista y esté activo.

## 10. Variables de entorno

| Variable | Dónde | Descripción |
|---|---|---|
| `PORT` | backend (local) | Puerto del servidor local. En Vercel no se usa. |
| `MONGODB_URI` | backend | Cadena de conexión de Atlas. **Secreta.** |
| `BETTER_AUTH_SECRET` | backend | Secreto para firmar sesiones. **Secreto.** |
| `BETTER_AUTH_URL` | backend | URL pública por la que se accede a la API (la del frontend en producción). |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | backend (local) | Usuario admin de prueba que crea `npm run seed:admin`. **La contraseña es secreta.** |
| `USER_EMAIL` / `USER_PASSWORD` / `USER_NAME` | backend (local) | Usuario de prueba con rol `user` que crea `npm run seed:user`. **La contraseña es secreta.** |
| `FRONTEND_URL` | backend | Origen confiable del frontend (`trustedOrigins` de Better Auth). |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | backend | Credenciales OAuth de Google (OPT-GOO). Opcionales: sin las dos, el login con Google queda deshabilitado. **Secretos.** |
| `BLOB_READ_WRITE_TOKEN` | backend | Token del store de Vercel Blob (OPT-IMG). Lo crea Vercel al conectar el store. **Secreto.** |
| `GOOGLE_GENERATIVE_AI_API_KEY` | backend | API key de Gemini para el agente LLM (OPT-LLM). Opcional: sin ella, `POST /api/agent` responde 503. **Secreta.** |
| `VITE_DEV_API_TARGET` | frontend (local) | Destino del proxy de Vite en desarrollo. |
| `E2E_SLOT` | shell (tests) | Variable de la terminal, no de Vite: elige puertos y base (`recitales-e2e`, `recitales-e2e-2`…) para correr los tests e2e en paralelo. |

La URL del backend para el rewrite de producción está en `frontend/vercel.json` (no es secreta).

## 11. Opcionales

La meta es 10: los seis opcionales se implementan y **cada integrante tiene PRs propios en cada uno** (reparto en `docs/tasks.md`). Ninguno se mergea antes de que los obligatorios funcionen en producción.

### 11.1 OPT-PAG — Paginación (individual: Walter en `artists`, Francisco en `events`)

- **Backend:** `GET /api/<recurso>?page=&limit=`. Por defecto `page=1`, `limit=10`; máximo `limit=50`. Se validan con Zod (enteros positivos → 400 si no).
- **Respuesta:** `{ data, page, limit, total, totalPages }`. Se mantiene `data` para no romper a los clientes del listado sin paginar. `total` sale de `countDocuments` con el mismo filtro; `data` de `.find(filtro).sort(...).skip((page-1)*limit).limit(limit)`.
- **Frontend:** el endpoint de RTK Query recibe `{ page, limit }` como argumento (cada página queda en su propia caché). Componente compartido `Pagination` (anterior/siguiente y número de página), usado en la vista pública y en el panel.
- **Verificación:** `?page=2&limit=5` devuelve los registros 6 a 10; los controles navegan en los dos listados.

### 11.2 OPT-SES — Panel de sesiones y permisos (grupal; solo rol `admin`)

Se apoya en el plugin `admin` de Better Auth, que ya se configura en PR-04 para los roles. Sus endpoints viven bajo `/api/auth/admin/*` y el plugin rechaza a quien no sea admin.

- **Cliente:** `createAuthClient({ plugins: [adminClient()] })`, con `adminClient` importado de `better-auth/client/plugins`.
- **Métodos usados:**
  - `authClient.admin.listUsers({ query: { limit, offset, searchValue?, searchField? } })` → `{ users, total }`.
  - `authClient.admin.setRole({ userId, role: "user" | "admin" })`.
  - `authClient.admin.listUserSessions({ userId })`.
  - `authClient.admin.revokeUserSession({ sessionToken })` y `authClient.admin.revokeUserSessions({ userId })`.
- **Pantallas:**
  - `/admin/users` (Walter): tabla de usuarios con búsqueda por email, paginada con `limit/offset`, y selector de rol con `ConfirmModal`.
  - `/admin/users/:id/sessions` (Francisco): sesiones activas del usuario (fecha de creación, expiración, IP, user agent) con botones "Revocar" y "Revocar todas", ambos con `ConfirmModal`.
- **Reglas:** el admin no puede quitarse su propio rol ni revocar su sesión actual desde la tabla (evita quedar afuera); el botón aparece deshabilitado.
- **Verificación:** cambiar el rol de un usuario de prueba y comprobar en Atlas; revocar una sesión y comprobar que esa sesión ya no accede a rutas privadas (401).

### 11.3 OPT-SWG — API documentada con Swagger 2.0 (grupal)

- **UI:** página HTML mínima que carga `swagger-ui-dist@5` desde unpkg y apunta a `/api/docs.json`. Se descartó `swagger-ui-express` porque sus archivos estáticos salen de `node_modules` y en Vercel no siempre entran en el bundle de la función; así no suma dependencias.
- **Spec escrita a mano** en `backend/src/docs/swagger.ts` como objeto tipado con `"swagger": "2.0"`, `basePath: "/api"`, `definitions` `Error`, `ValidationError`, `AuthError`, `Health`, `User`, `AuthResponse`, `ArtistInput`, `ArtistUpdate`, `Artist` y `ArtistPage` (las de `events` llegan con PR-22). **No** se usa un generador que produzca OpenAPI 3: la consigna pide 2.0.
  - Walter: `info`, `definitions` comunes, `health`, autenticación (`/auth/sign-up/email`, `/auth/sign-in/email`, `/auth/sign-out`, `/auth/get-session`), `/me`, `artists`, `/uploads` y `/agent`.
  - Francisco: todos los endpoints de `events`.
- **Rutas:** `GET /api/docs.json` devuelve la spec cruda; `GET /api/docs` sirve la UI (`backend/src/routes/docs.routes.ts`). Las dos rutas se montan antes del middleware de conexión a la base.
- **Seguridad:** los endpoints protegidos declaran `securityDefinitions.sessionCookie` (la cookie de sesión) y sus respuestas 401/403.
- **Verificación:** `https://<frontend>/api/docs` carga; cada endpoint del contrato (§5) figura con sus códigos de respuesta.

### 11.4 OPT-IMG — Imágenes en almacenamiento externo (individual: Walter `imageUrl`, Francisco `posterUrl`)

- **Servicio:** Vercel Blob, store público conectado al proyecto backend. Variable `BLOB_READ_WRITE_TOKEN` (en Vercel se crea al conectar el store; en local se copia al `.env`).
- **Endpoint (Walter):** `POST /api/uploads` → `requireAdmin` → `multer` con `memoryStorage` y `limits.fileSize = 4 MB` → valida `mimetype` (`image/jpeg`, `image/png`, `image/webp`; si no, 400) → `put("<carpeta>/<nombre>", buffer, { access: "public", addRandomSuffix: true, contentType })` de `@vercel/blob` → responde **201** `{ url }`.
- **Límite:** las Vercel Functions aceptan cuerpos de hasta **4.5 MB**; por eso el máximo de 4 MB. Una imagen más grande devuelve **413** "La imagen supera los 4 MB".
- **Persistencia:** en Mongo solo se guarda la URL (`imageUrl` / `posterUrl`), que se valida como URL. El archivo nunca toca el disco ni la base.
- **Frontend:** campo de archivo en el formulario; al elegir una imagen se sube a `/api/uploads`, se muestra la vista previa y la URL devuelta se asigna al campo del formulario antes de guardar.
- **Verificación:** la URL guardada en Atlas apunta a `*.blob.vercel-storage.com` y la imagen se ve en la vista pública.

### 11.5 OPT-GOO — Inicio de sesión con Google (grupal)

- **Backend (Walter):** en la configuración de Better Auth, `socialProviders.google = { clientId, clientSecret, prompt: "select_account" }` (siempre deja elegir la cuenta). El provider solo se habilita si existen `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`; sin las dos, el login con Google queda deshabilitado. El callback por defecto es `/api/auth/callback/google` sobre `BETTER_AUTH_URL`, que en producción es la URL del **frontend** (por el rewrite). Los usuarios nuevos reciben `role: "user"` por el `defaultRole` del plugin `admin`.
- **Google Cloud Console:** *Authorized redirect URIs* exactas: `https://<frontend>.vercel.app/api/auth/callback/google` y `http://localhost:5173/api/auth/callback/google`.
- **Frontend (Francisco):** botón "Ingresar con Google" en login y registro → `authClient.signIn.social({ provider: "google", callbackURL: "/", errorCallbackURL: "/login?error=google" })`. `/login` lee `error` de la query y muestra un mensaje visible.
- **Verificación:** en producción, una cuenta de Google nueva inicia sesión y aparece en Atlas con rol `user`.

### 11.6 OPT-LLM — Agente LLM integrado (grupal)

- **Librerías:** Vercel AI SDK (`ai`) + proveedor `@ai-sdk/google`, modelo `gemini-flash-lite-latest` (cuota gratuita de Google AI Studio, responde en 1-2 s). Se descartó `gemini-flash-latest` porque en las pruebas devolvía 503 por alta demanda. Cambiar de proveedor solo implica otro paquete `@ai-sdk/*` y otra variable de entorno.
- **Endpoint (Walter):** `POST /api/agent` con cuerpo `{ messages: [{ role, content }] }` (validado con Zod, máximo ~20 mensajes y 2000 caracteres cada uno). Usa `generateText({ model, system, messages, tools, stopWhen: isStepCount(5) })` y responde `{ reply }`.
  - **Herramientas** (con `tool({ description, inputSchema: z.object(...), execute })`), que consultan Mongo con los mismos filtros que la vista pública (solo registros activos):
    - Walter: `searchArtists({ name?, genre?, international? })` y `getArtistDetail({ id })`.
    - Francisco: `searchEvents({ artistName?, genre?, from?, to?, maxPrice? })`.
  - **Prompt de sistema:** responder en español, solo sobre la cartelera, usando las herramientas y sin inventar datos.
  - **Acceso:** público (como la cartelera) con rate limit simple en memoria por IP: 10 pedidos por minuto → 429 con `Retry-After`. En Vercel se activa `trust proxy` para leer la IP real; cada instancia lleva su propio contador.
  - **Errores:** si el proveedor falla o no hay API key, 503 con mensaje claro. `generateText` usa `maxRetries: 1` y un timeout de 25 s (`AbortSignal.timeout`), para cortar antes que el límite de la función y responder 503.
- **Frontend (Francisco):** página `/asistente` con historial de mensajes, input, estado "pensando…" y manejo de errores; mutación `useAskAgentMutation` de RTK Query.
- **Duración:** el límite de tiempo por request de Vercel alcanza para un `generateText` de pocos pasos; no se usa streaming para mantenerlo simple.
- **Verificación:** "¿qué recitales de rock hay este mes?" responde con eventos reales de la base.
