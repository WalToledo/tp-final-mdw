# Recitales

Aplicación web full stack para consultar y administrar una cartelera de eventos y recitales. El público puede ver los próximos eventos y los artistas que se presentan, sin necesidad de registrarse. Los administradores gestionan artistas y eventos desde un panel privado: alta, modificación, baja lógica y baja física.

Trabajo Práctico Final de **Metodologías y Desarrollos Web** — Universidad Abierta Interamericana, turno mañana, ciclo 2026.

- **Aplicación:** https://recitales.vercel.app
- **API:** https://recitales-api.vercel.app (estado: [`/api/health`](https://recitales-api.vercel.app/api/health))
- **Documentación de la API:** https://recitales.vercel.app/api/docs

## Integrantes

| Integrante | Modelo a cargo |
|---|---|
| Toledo, Walter | `artists` (artistas) |
| Tabellione, Francisco | `events` (eventos) |

## Funcionalidades

- **Vista pública:** cartelera paginada de próximos recitales, detalle de cada recital, listado paginado de artistas y detalle de cada artista con sus próximos shows.
- **Cuentas:** registro e inicio de sesión con email y contraseña. También se puede ingresar con Google. Los usuarios nuevos tienen rol `user`.
- **Panel de administración** (solo rol `admin`): alta, edición, baja lógica, reactivación y baja física de artistas y recitales; gestión de usuarios, roles y sesiones.
- **Imágenes:** el admin sube a Vercel Blob la foto de cada artista y el póster de cada recital, o pega una URL.
- **Asistente:** en `/asistente`, un chat responde preguntas sobre artistas y recitales con datos reales de la base, mediante un agente LLM con herramientas (`POST /api/agent`).

## Opcionales por integrante

La consigna acredita cada opcional por la autoría de los PRs. Cada integrante implementa su parte sobre su propio modelo.

| Opcional | Walter (`artists`) | Francisco (`events`) |
|---|---|---|
| Paginación | [#17](https://github.com/WalToledo/tp-final-mdw/pull/17) `GET /api/artists?page=&limit=` | [#34](https://github.com/WalToledo/tp-final-mdw/pull/34) `GET /api/events?page=&limit=` |
| Administración de usuarios y sesiones | [#23](https://github.com/WalToledo/tp-final-mdw/pull/23), [#24](https://github.com/WalToledo/tp-final-mdw/pull/24) pantalla `/admin/users` | [#35](https://github.com/WalToledo/tp-final-mdw/pull/35) sesiones de un usuario y revocación |
| Documentación Swagger 2.0 | [#19](https://github.com/WalToledo/tp-final-mdw/pull/19) spec, auth y `artists` | [#33](https://github.com/WalToledo/tp-final-mdw/pull/33) endpoints de `events` |
| Subida de imágenes | [#25](https://github.com/WalToledo/tp-final-mdw/pull/25) `POST /api/uploads` y foto del artista | [#32](https://github.com/WalToledo/tp-final-mdw/pull/32) póster del recital |
| Login con Google | [#18](https://github.com/WalToledo/tp-final-mdw/pull/18) proveedor en el backend | [#31](https://github.com/WalToledo/tp-final-mdw/pull/31) botón en login y registro |
| Agente LLM | [#26](https://github.com/WalToledo/tp-final-mdw/pull/26) endpoint y herramientas de artistas | [#36](https://github.com/WalToledo/tp-final-mdw/pull/36) herramienta `searchEvents` y chat `/asistente` |

Otros PRs de Walter: tests end-to-end con Playwright ([#22](https://github.com/WalToledo/tp-final-mdw/pull/22)) y pulido visual del frontend ([#28](https://github.com/WalToledo/tp-final-mdw/pull/28)).

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Backend | Node.js, Express 5, TypeScript, Mongoose, Zod |
| Base de datos | MongoDB Atlas |
| Autenticación | Better Auth (plugin `admin` para roles y usuarios, Google como proveedor social) |
| Frontend | React, Vite, TypeScript, React Router, React Hook Form, Zod, Tailwind CSS |
| Estado global | Redux Toolkit y RTK Query |
| Imágenes | Vercel Blob, con multer para recibir el archivo |
| Agente LLM | Vercel AI SDK con Gemini (`gemini-flash-lite-latest`) |
| Tests | Playwright (end-to-end) |
| Despliegue | Vercel (frontend y backend como proyectos separados) |

## Arquitectura

El repositorio es un monorepo con dos paquetes independientes:

- **`backend/`** — API REST en Express. En producción se ejecuta como función de Vercel; en local, como servidor Node.
- **`frontend/`** — SPA en React.

En producción, el navegador solo se comunica con el dominio del frontend. Vercel reenvía todas las rutas `/api/*` al backend (ver `frontend/vercel.json`), lo que mantiene la cookie de sesión en el mismo origen. En desarrollo, el proxy de Vite cumple la misma función.

```
Navegador → Frontend (Vercel) ──/api/*──► Backend (Vercel) ──► MongoDB Atlas
```

El detalle del diseño, el contrato de la API y los modelos están en [`docs/design.md`](docs/design.md). Los requisitos, en [`docs/spec.md`](docs/spec.md).

## Requisitos previos

- Node.js 22.9 o superior y npm (los scripts usan `--env-file-if-exists`).
- Una base de datos en MongoDB Atlas (o una instancia local de MongoDB).
- Git.

## Instalación y ejecución local

1. Clonar el repositorio:

   ```bash
   git clone https://github.com/WalToledo/tp-final-mdw.git
   cd tp-final-mdw
   ```

2. Configurar y levantar el backend:

   ```bash
   cd backend
   cp .env.example .env    # completar los valores reales
   npm install
   npm run seed            # admin, usuario de prueba, artistas y recitales
   npm run dev             # http://localhost:3000/api/health
   ```

3. En otra terminal, configurar y levantar el frontend:

   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev             # http://localhost:5173
   ```

4. Abrir `http://localhost:5173`. La página de inicio muestra el estado de la conexión con la API. Para entrar al panel, iniciar sesión con el admin del seed (ver [Usuarios de prueba](#usuarios-de-prueba)).

### Scripts disponibles

| Paquete | Script | Descripción |
|---|---|---|
| backend | `npm run dev` | Servidor con recarga automática. |
| backend | `npm run build` | Compila TypeScript a `dist/`. |
| backend | `npm run typecheck` | Verifica tipos sin compilar. |
| backend | `npm start` | Ejecuta el build compilado de `dist/`. |
| backend | `npm run seed` | Carga los datos de ejemplo: admin, usuario de prueba, artistas y recitales. Se puede correr varias veces. |
| backend | `npm run seed:admin` / `seed:user` / `seed:artists` / `seed:events` | Cada parte del seed por separado. `seed:events` necesita los artistas cargados. |
| frontend | `npm run dev` | Servidor de desarrollo de Vite. |
| frontend | `npm run build` | Verifica tipos y genera el build de producción. |
| frontend | `npm run typecheck` | Verifica tipos sin compilar. |
| frontend | `npm run preview` | Sirve el build de producción en local. |
| frontend | `npm run test:e2e` | Corre los tests end-to-end con Playwright. |

## Variables de entorno

Los archivos `.env` **no se versionan**. Cada paquete incluye un `.env.example` con todas las variables y valores ficticios.

### Backend (`backend/.env`)

| Variable | Obligatoria | Descripción |
|---|---|---|
| `PORT` | No | Puerto del servidor local (por defecto `3000`). En Vercel no se usa. |
| `MONGODB_URI` | Sí | Cadena de conexión de MongoDB Atlas, con usuario y contraseña. |
| `BETTER_AUTH_SECRET` | Sí | Secreto aleatorio para firmar las sesiones. Se genera con `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | Sí | URL pública por la que se accede a la API. En producción es la URL del frontend, porque `/api` se reenvía desde ahí. |
| `FRONTEND_URL` | Sí | Origen del frontend considerado confiable. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Para el seed | Datos del administrador que crea `npm run seed:admin`. |
| `USER_EMAIL`, `USER_PASSWORD`, `USER_NAME` | Para el seed | Datos del usuario de prueba con rol `user` que crea `npm run seed:user`. |
| `GOOGLE_CLIENT_ID` | No | Client ID OAuth de Google Cloud Console. Sin las dos variables de Google, el login con Google queda deshabilitado. |
| `GOOGLE_CLIENT_SECRET` | No | Client secret OAuth de Google Cloud Console. |
| `BLOB_READ_WRITE_TOKEN` | No | Token del store de Vercel Blob; Vercel lo crea al conectar el store al proyecto. Sin él falla la subida de imágenes, pero se puede pegar una URL. |
| `GOOGLE_GENERATIVE_AI_API_KEY` | No | API key del agente LLM (Gemini, Google AI Studio). Sin ella, `POST /api/agent` responde 503. |

### Frontend (`frontend/.env`)

| Variable | Obligatoria | Descripción |
|---|---|---|
| `VITE_DEV_API_TARGET` | No | URL del backend para el proxy de Vite en desarrollo (por defecto `http://localhost:3000`). |

## Tests end-to-end (Playwright)

`frontend/e2e/` recorre con Playwright los pasos del procedimiento de evaluación (`docs/spec.md` §5): vista pública, registro, errores de login, acceso al panel según el rol, logout y el CRUD completo de `artists` y `events` (alta, edición, baja lógica con modal, reactivación y baja física, 409).

```bash
cd frontend
npx playwright install chromium   # la primera vez
npm run test:e2e
```

Levanta el backend y el frontend en puertos propios (3100 y 5174) contra una **base aparte** (`recitales-e2e`) en el mismo cluster de `backend/.env`. La base se borra y se carga con el seed al empezar, y se elimina al terminar: nunca toca los datos reales. El admin y el usuario de prueba se crean con contraseñas al azar en `frontend/e2e/.auth/` (ignorado por git). Para correr dos suites a la vez, `E2E_SLOT=2` usa otros puertos y otra base.

Son 31 tests. Además del procedimiento de evaluación, cubren la gestión de usuarios, roles y sesiones, la subida de imágenes de artistas y pósters, y el agente. Dos detalles:

- El test de subida escribe una imagen de 1×1 px en el store real de Vercel Blob, así que necesita `BLOB_READ_WRITE_TOKEN`.
- El test del agente llama a Gemini de verdad; si el proveedor responde 503 (cuota o demanda alta), el test se saltea en lugar de fallar.

## Documentación de la API

La API está documentada con **Swagger 2.0** (spec escrita a mano en `backend/src/docs/swagger.ts`):

- UI: https://recitales.vercel.app/api/docs (en local, http://localhost:3000/api/docs).
- Spec cruda: `/api/docs.json`.

Documenta la autenticación, `artists`, `events`, `uploads` y `agent`.

Para probar endpoints protegidos desde la UI, abrila desde el dominio del frontend, iniciá sesión con `POST /auth/sign-in/email` y el navegador manda la cookie en los pedidos siguientes.

## Despliegue

Ambos paquetes se despliegan en Vercel como proyectos separados del mismo repositorio:

| Proyecto | Root Directory | Variables |
|---|---|---|
| Backend | `backend/` | Las de `backend/.env.example`. |
| Frontend | `frontend/` | Ninguna; la URL del backend se configura en `frontend/vercel.json`. |

En MongoDB Atlas, el acceso de red debe permitir `0.0.0.0/0`, porque Vercel no usa IPs fijas.

## Memoria compartida (engram)

Los dos integrantes trabajamos con agentes que usan [engram](https://github.com/Gentleman-Programming/engram) como memoria. La memoria de este proyecto viaja en el repo, en `.engram/`, para que cada uno vea las decisiones y el avance del otro.

- **Activación:** `npm install` en `backend/` o `frontend/` configura `core.hooksPath` a `.githooks/`. Hace falta engram 3.5.2 o mayor.
- **Exportar:** el `pre-push` corre `engram sync`, que exporta solo este proyecto y sin prompts. También lo hace el hook `SessionEnd` de Claude Code.
- **Chequeo de secretos:** antes de pushear, `.githooks/check-engram-secrets` busca formatos de secretos y los valores reales de tu `.env` dentro de `.engram/`. Si encuentra algo, bloquea el push.
- **Gate:** si quedó memoria sin commitear en `.engram/`, el push se bloquea hasta que la commitees.
- **Importar:** `post-merge`, `post-checkout` y `post-rewrite` corren `engram sync --import`.

Nunca usar `engram sync --all` ni `--include-prompts`: el repo es público.

## Usuarios de prueba

`npm run seed` crea dos usuarios con los datos de `backend/.env`:

| Rol | Variables |
|---|---|
| `admin` | `ADMIN_EMAIL`, `ADMIN_PASSWORD` |
| `user` | `USER_EMAIL`, `USER_PASSWORD` |

Las contraseñas no se publican en el repo: van en el correo de entrega.
