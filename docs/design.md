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
2. **Sin sistema de archivos persistente:** las imágenes, si se implementan, van a Vercel Blob u otro almacenamiento de objetos.
3. **Atlas sin IP fija:** en *Network Access* se habilita `0.0.0.0/0`. La seguridad queda en el usuario y la contraseña de la base, que viven solo en Vercel y en el `.env` local.
4. **Límite de duración por request:** irrelevante para el CRUD; solo podría importar en el agente LLM.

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
  lib/auth.ts           ← instancia de Better Auth (sábado)
  middlewares/          ← connectDb, errorHandler, requireAuth, requireAdmin, validate
  models/               ← artist.model.ts (A), event.model.ts (B)
  schemas/              ← esquemas Zod de entrada: artist.schema.ts, event.schema.ts
  controllers/          ← artists.controller.ts, events.controller.ts
  routes/               ← index.ts (router /api), artists.routes.ts, events.routes.ts
  utils/httpError.ts    ← error con código HTTP

frontend/src/
  main.tsx, App.tsx     ← providers y mapa de rutas
  app/                  ← store, api (RTK Query), hooks tipados
  features/artists/     ← artistsApi.ts (injectEndpoints), formularios, tablas (A)
  features/events/      ← eventsApi.ts, formularios, tablas (B)
  features/auth/        ← cliente Better Auth, guards, login/registro
  components/           ← Layout, ConfirmModal, Pagination…
  pages/                ← vistas públicas y admin
```

## 4. Modelos de datos

### 4.1 `artists` (integrante A)

| Campo | Tipo | Reglas |
|---|---|---|
| `name` | string | Requerido, 2–100 caracteres, recortado. |
| `genre` | string (enum) | `rock`, `pop`, `electronica`, `folklore`, `urbano`, `jazz`, `otro`. |
| `debutYear` | number | Entero, entre 1900 y el año actual. |
| `international` | boolean | Por defecto `false`. |
| `imageUrl` | string | URL válida; opcional. |
| `active` | boolean | Por defecto `true`. Baja lógica. |
| `createdAt` / `updatedAt` | Date | `timestamps: true` de Mongoose. |

### 4.2 `events` (integrante B)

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
| GET | `/api/<recurso>` | Público | 200 | 400 (query inválida) |
| GET | `/api/<recurso>/:id` | Público | 200 | 400 (id mal formado), 404 |
| POST | `/api/<recurso>` | admin | **201** + documento creado | 400, 401, 403 |
| PATCH | `/api/<recurso>/:id` | admin | 200 + documento actualizado | 400, 401, 403, 404 |
| PATCH | `/api/<recurso>/:id/deactivate` | admin | 200 (baja lógica: `active: false`) | 401, 403, 404 |
| PATCH | `/api/<recurso>/:id/activate` | admin | 200 (reactivar) | 401, 403, 404 |
| DELETE | `/api/<recurso>/:id` | admin | **204** (baja física) | 401, 403, 404, 409 |

**Parámetros de listado:**
- `page`, `limit` (opcional OPT-PAG): por defecto `page=1`, `limit=10`, máximo `limit=50`.
- `artists`: `genre`, `q` (búsqueda por nombre).
- `events`: `from`, `to` (rango de fechas), `artist` (id). Orden por `date` ascendente.
- `includeInactive=true`: **solo admin**. Sin ese parámetro, el listado devuelve únicamente `active: true`. Si lo envía alguien sin sesión → 401; con rol `user` → 403.

**Respuesta de listado:**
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
| Alta o edición de evento con artista inactivo | **400**: "El artista seleccionado no está activo". |

> 409 no figura en la lista de la consigna, pero es el código correcto para un conflicto de estado; los obligatorios (201, 400, 401, 403, 404) se usan donde corresponde.

### 5.3 Autenticación

| Ruta | Responsable |
|---|---|
| `/api/auth/*` | Handler de Better Auth (registro, login, logout, sesión, plugin admin). |

Middlewares propios:
- **`requireAuth`**: obtiene la sesión con `auth.api.getSession({ headers })`. Sin sesión → **401**. Guarda `req.user` y `req.session`.
- **`requireAdmin`**: usa `requireAuth` y verifica `req.user.role === "admin"`. Si no → **403**.

Notas de integración (verificar contra la documentación de Better Auth al implementar):
- El handler de Better Auth se monta **antes** de `express.json()`.
- `baseURL` = URL pública del **frontend** (porque `/api` llega a través del rewrite).
- `trustedOrigins` incluye la URL del frontend.
- Plugin `admin` con `defaultRole: "user"`.
- El primer admin se crea con un script de seed (`npm run seed`) que promueve un usuario de prueba.

### 5.4 Salud

`GET /api/health` → 200 `{ status: "ok", db: "connected" }` o 503 si Atlas no responde. Sirve para verificar cada deploy.

## 6. Conexión a MongoDB en Vercel

`backend/src/config/db.ts` guarda la conexión y la promesa en curso en `globalThis`. Cada instancia de la función conecta una vez y reutiliza la conexión en los requests siguientes. Si la conexión falla, se limpia la promesa para reintentar en el próximo request. El middleware `ensureDbConnection` garantiza la conexión antes de llegar a los controladores.

## 7. Validación

- **Backend:** un esquema Zod por operación (`createArtistSchema`, `updateArtistSchema = create.partial()`, `listArtistsQuerySchema`). Un middleware `validate(schema)` parsea `req.body`/`req.query`; un `ZodError` lo convierte el `errorHandler` en 400 con un mensaje por campo.
- **Frontend:** React Hook Form con `zodResolver`, usando esquemas equivalentes. Los errores se muestran debajo de cada campo.
- Un `:id` mal formado produce `CastError` de Mongoose y se responde 400.

## 8. Frontend

### 8.1 Rutas

| Ruta | Acceso | Contenido | Responsable |
|---|---|---|---|
| `/` | Público | Cartelera de próximos eventos activos | B |
| `/events/:id` | Público | Detalle del evento con su artista | B |
| `/artists` | Público | Lista de artistas activos | A |
| `/artists/:id` | Público | Detalle del artista y sus eventos | A |
| `/login` | Público | Inicio de sesión | B |
| `/register` | Público | Registro | B |
| `/admin` | admin | Inicio del panel | B |
| `/admin/artists` | admin | CRUD de artistas | A |
| `/admin/events` | admin | CRUD de eventos | B |

**Guards:**
- `RequireAuth`: sin sesión → `<Navigate to="/login" state={{ from }} />`.
- `RequireAdmin`: con sesión pero rol `user` → pantalla "Sin permisos" (o redirección a `/`).
- Logout → `authClient.signOut()` y navegación a `/`.

### 8.2 Estado

- RTK Query (`app/api.ts`) con `baseUrl: "/api"` y `credentials: "include"`.
- Cada integrante agrega sus endpoints con `api.injectEndpoints` en `features/<modelo>/<modelo>Api.ts`.
- Tags `Artist` y `Event`: las mutaciones invalidan los tags, así la vista pública y el panel se actualizan solos (RQ-FE-5).
- La sesión se obtiene con el cliente de Better Auth (`useSession`) y se expone a los guards.

### 8.3 Componentes compartidos

- `ConfirmModal`: título, mensaje y botones *Cancelar* y *Confirmar*; se usa en toda baja lógica y física (RQ-FE-6).
- `Pagination` (OPT-PAG).
- `FormField`: input con etiqueta y mensaje de error.

## 9. Flujo de datos de punta a punta (guía para el coloquio)

Ejemplo: el admin crea un artista.

1. **Formulario:** `ArtistForm` (React Hook Form + `zodResolver(createArtistSchema)`) valida en el cliente.
2. **Estado:** al enviar se llama a la mutación `useCreateArtistMutation` de RTK Query.
3. **Ruta (frontend → backend):** `POST /api/artists` sale al dominio del frontend; Vercel lo reenvía al backend con la cookie de sesión.
4. **Middlewares:** `ensureDbConnection` → `requireAdmin` (sesión de Better Auth; 401/403) → `validate(createArtistSchema)` (400).
5. **Controlador:** `artistsController.create` llama a `Artist.create(req.body)` y responde **201**.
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
| `FRONTEND_URL` | backend | Origen confiable del frontend. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | backend | Solo si se implementa OPT-GOO. **Secretos.** |
| `VITE_DEV_API_TARGET` | frontend (local) | Destino del proxy de Vite en desarrollo. |

La URL del backend para el rewrite de producción está en `frontend/vercel.json` (no es secreta).
