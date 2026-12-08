# Backlog — Recitales

**Última actualización:** 8/12/2026

**Estado:** en tablas, `✅` = hecho y vacío = pendiente; en listas, `[x]` = hecho y `[ ]` = pendiente. Se actualiza al mergear cada PR o completar cada tarea manual.

Plan de 5 días: del viernes 4/12 al martes 8/12/2026. El correo de entrega sale el martes a la noche. Mesa: martes 15/12.

**Meta: 10 para los dos integrantes.** Eso significa los obligatorios (4) más los **6 opcionales** (+6), y que **cada integrante tenga PRs propios en cada opcional**. Los opcionales grupales solo suman a quien acredite PRs en su implementación (consigna §5).

- **Walter** (Walter Toledo) está a cargo de `artists`.
- **Francisco** (Francisco Tabellione) está a cargo de `events`.
- Cada ítem `PR` es un Pull Request a `main` con descripción (qué se hizo y cómo verificarlo).
- Los IDs entre corchetes remiten a `docs/spec.md`; el diseño de cada opcional está en `docs/design.md` §11.

**Regla de oro:** ningún opcional se mergea antes de que los obligatorios funcionen en producción (checkpoint del domingo a la noche). Las tareas manuales de los opcionales (Google Cloud, Blob, API key del LLM) sí se adelantan, porque no tocan código.

---

## 0. Tareas manuales (no son código, las hacen ustedes)

**Viernes — base**
- [x] Crear el repositorio público en GitHub e invitar a Francisco como colaborador. [RQ-REPO-1]
- [x] Francisco acepta la invitación al repositorio. [RQ-REPO-1]
- [x] Proteger `main`: *Settings → Branches* (o *Rules*) → exigir Pull Request antes de mergear, sin push directo. [RQ-REPO-2]
- [x] Crear cluster gratuito en MongoDB Atlas, usuario de base con contraseña fuerte, *Network Access* `0.0.0.0/0`. [RQ-DEP-2]
- [x] Copiar la cadena de conexión **solo** al `.env` local y a Vercel. Nunca a un archivo versionado. [RQ-REPO-6]
- [x] Vercel: crear proyecto **backend** desde el repo con *Root Directory* `backend/` y cargar sus variables de entorno.
- [x] Vercel: crear proyecto **frontend** desde el repo con *Root Directory* `frontend/`.
- [x] Reemplazar la URL `TODO-recitales-api` de `frontend/vercel.json` por `recitales-api` (quedó en el PR #14).
- [x] Generar `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) y cargarlo en Vercel y en el `.env` local.
- [x] Cargar `BETTER_AUTH_URL` y `FRONTEND_URL` en el proyecto backend de Vercel (valores provisorios).
- [x] Cuando exista el frontend, cambiar `BETTER_AUTH_URL` y `FRONTEND_URL` en Vercel a la URL del frontend y probar el login a través del rewrite.
- [x] ~~Rotar la contraseña del usuario de Atlas y actualizarla en el `.env` local y en `MONGODB_URI` de Vercel.~~ Descartado por Walter.
- [x] Correr `npm run seed:admin` contra la base real para crear el admin de prueba.

**Viernes/sábado — para los opcionales (adelantarlas, la configuración de terceros tarda)**
- [x] **Google Cloud Console** (OPT-GOO):
  - Crear un proyecto y configurar la pantalla de consentimiento OAuth (tipo *External*, agregar los mails de ambos y del docente como usuarios de prueba, o publicarla).
  - Crear credenciales *OAuth client ID* de tipo *Web application*.
  - *Authorized redirect URIs*: `https://<frontend>.vercel.app/api/auth/callback/google` y `http://localhost:5173/api/auth/callback/google`.
  - Cargar `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en el proyecto backend de Vercel y en el `.env` local.
- [x] **Vercel Blob** (OPT-IMG): en Vercel, *Storage → Create → Blob*, store con acceso público, y conectarlo al proyecto **backend** (crea `BLOB_READ_WRITE_TOKEN`). Copiar el token al `.env` local.
- [x] **API key del LLM** (OPT-LLM): crear una key gratuita de Google AI Studio y cargarla como `GOOGLE_GENERATIVE_AI_API_KEY` en el backend de Vercel y en el `.env` local.

---

## Viernes 4/12 — Repositorio y deploy vacío

| PR | Responsable | Contenido | Estado |
|---|---|---|---|
| PR-01 | Walter | Base del monorepo: `.gitignore`, `docs/`, `CLAUDE.md`, `README.md` inicial, `.env.example`. | ✅ #1 |
| PR-02 | Walter | Backend base: Express + TS, conexión cacheada, `/api/health`, middleware de errores. | ✅ #2 |
| PR-03 | **Francisco** | Frontend base: Vite + React + TS, router, store RTK Query, Tailwind, `vercel.json`. | ✅ #8 (Francisco) |

- [x] PR-01 mergeado.
- [x] PR-02 mergeado; `GET https://<backend>.vercel.app/api/health` responde `db: connected`.
- [x] PR-03 mergeado; la home desplegada muestra "Estado de la API: ok (base: connected)" (prueba del rewrite).

## Sábado 5/12 — Autenticación (mañana) y backend de modelos (tarde)

**Mañana — autenticación en producción**

| PR | Responsable | Contenido | Estado |
|---|---|---|---|
| PR-04 | Walter | Better Auth en backend: adaptador Mongo, plugin `admin` con `defaultRole: "user"`, handler en `/api/auth/*`. [RQ-BE-6, RQ-BE-7] | ✅ #5 |
| PR-05 | Walter | Middlewares `requireAuth` (401) y `requireAdmin` (403) + endpoint de prueba protegido. [RQ-BE-5] | ✅ #5 |
| PR-06 | Francisco | Login y registro con React Hook Form + Zod, errores visibles (campos vacíos, credenciales inválidas). [RQ-FE-2, RQ-FE-8] | ✅ #8 (login de Francisco) + #21 (formulario de registro, Walter) |
| PR-07 | Francisco | Logout con redirección a `/` y ruta `/admin` protegida con un único guard `components/RequireAdmin.tsx`: sin sesión → `/login` (con `state.from`); rol `user` → pantalla 403 "Sin acceso al backstage". [RQ-FE-3, RQ-FE-7] | ✅ #8 (logout, Francisco) + #20 (guard `RequireAdmin`, Walter) |
| PR-08 | Walter | Script `npm run seed:admin` que crea o promueve el usuario admin de prueba. | ✅ #5 |

- [x] En producción: registrarse → usuario con `role: "user"` en Atlas.
- [ ] En producción: login, logout y acceso a `/admin` sin sesión redirige a `/login`. *(Login y logout probados; falta probar la redirección sin sesión, que el e2e cubre en local.)*
- [x] En producción: usuario `user` no entra al panel.

**Tarde — backend de cada modelo (en paralelo)**

| PR | Responsable | Contenido | Estado |
|---|---|---|---|
| PR-09 | Walter | Backend `artists`: modelo Mongoose, esquemas Zod, controlador y rutas (listar, detalle, crear 201, editar, baja lógica, baja física con 409 si tiene eventos). [RQ-BE-1 a RQ-BE-5] | ✅ #6 (el 409 por eventos asociados lo sumó Francisco en el #11) |
| PR-12 | Francisco | Backend `events`: modelo con referencia a `artists`, esquemas Zod, controlador y rutas (validar artista activo, populate). [RQ-BE-1 a RQ-BE-5] | ✅ #11 |

## Domingo 6/12 — Frontend de modelos y producción lista

**Mañana y tarde — frontend de cada modelo (en paralelo)**

| PR | Responsable | Contenido | Estado |
|---|---|---|---|
| PR-10 | Walter | Admin `/admin/artists`: tabla, formulario de alta/edición y `ConfirmModal` en las bajas. [RQ-FE-4, RQ-FE-6] | ✅ #10 (lo hizo Francisco) |
| PR-11 | Walter | Público: `/artists` y `/artists/:id`. [RQ-FE-1, RQ-FE-5] | ✅ #10 (lo hizo Francisco) |
| PR-13 | Francisco | Admin `/admin/events`: tabla, formulario (selector de artista) y `ConfirmModal`. [RQ-FE-4, RQ-FE-6] | ✅ #12 |
| PR-14 | Francisco | Público: cartelera en `/` y detalle `/events/:id`. [RQ-FE-1, RQ-FE-5] | ✅ #13 |

> `ConfirmModal` lo crea quien llegue primero; el otro lo reutiliza.

**Noche — checkpoint de obligatorios**

| PR | Responsable | Contenido | Estado |
|---|---|---|---|
| PR-15 | Walter | Seed de datos de ejemplo (artistas y eventos) y usuarios de prueba `admin` y `user`. [RQ-DEP-4] | ✅ #9 + #16 |
| PR-16 | Francisco | README completo y revisado, `.env.example` al día. [RQ-DOC-*, RQ-REPO-7] |  |

- [ ] Correr en Chrome, en producción, los pasos 1 a 8 de evaluación de `docs/spec.md` §5.
- [ ] Correr la lista de verificación de `docs/spec.md` §6.
- [x] `git log --all -- "*.env"` sin resultados.

**Si este checkpoint no pasa, el lunes se arregla lo obligatorio antes de tocar cualquier opcional.**

## Lunes 7/12 — Opcionales, primera tanda (en paralelo)

| PR | Responsable | Opcional | Contenido | Estado |
|---|---|---|---|---|
| PR-17 | Walter | OPT-PAG | Paginación en `artists`: backend `?page=&limit=` con `{ data, page, limit, total, totalPages }` y componente `Pagination` en el listado público y en el admin. | ✅ #17 |
| PR-18 | Francisco | OPT-PAG | Paginación en `events`, reutilizando `Pagination`. | ✅ #34. 10 por página en la cartelera y el admin; `page`/`limit` en un schema compartido con `artists`. |
| PR-19 | Walter | OPT-SES | Plugin `admin` del cliente (`adminClient`) + pantalla `/admin/users`: listar usuarios (paginado) y cambiar rol `user`/`admin` con confirmación. | ✅ #23 + #24 (fix de la búsqueda con respuestas desordenadas). Búsqueda por email; un admin no puede cambiarse su propio rol; test e2e `admin-users.spec.ts`. |
| PR-20 | Francisco | OPT-SES | Pantalla de sesiones de un usuario (`/admin/users/:id/sessions`): listar sesiones activas y revocar una o todas, con `ConfirmModal`. | ✅ #35. Link "Ver" desde `/admin/users`; test e2e en `admin-users.spec.ts`. |
| PR-21 | Walter | OPT-SWG | Swagger UI en `/api/docs` + `/api/docs.json`; spec **Swagger 2.0** escrita a mano con `health`, autenticación y `artists`. | ✅ #19 |
| PR-22 | Francisco | OPT-SWG | Documentar todos los endpoints de `events` en la spec 2.0 (parámetros, cuerpos, respuestas 201/400/401/403/404/409). | ✅ #33. El e2e verifica que `/api/docs.json` incluya las rutas de `events`. |
| PR-23 | Walter | OPT-IMG | `POST /api/uploads` (admin): `multer` en memoria → `put` de `@vercel/blob`, valida tipo (jpg, png, webp) y tamaño (≤ 4 MB); subida de imagen en el formulario de `artists`. | ✅ #25. Tamaño de más → 413; mutation `uploadImage` en `app/api.ts`, lista para el póster de PR-24; test e2e `uploads.spec.ts`. |
| PR-24 | Francisco | OPT-IMG | Póster en el formulario de `events` usando `/api/uploads` y mostrarlo en la cartelera y el detalle. | ✅ #32. Botón "Subir póster" con `uploadImage` (carpeta `events`); test e2e en `uploads.spec.ts`. |

- [ ] Cada PR del lunes verificado en su preview de Vercel antes de mergear.

## Martes 8/12 — Opcionales, segunda tanda, verificación y entrega

**Mañana**

| PR | Responsable | Opcional | Contenido | Estado |
|---|---|---|---|---|
| PR-25 | Walter | OPT-GOO | Provider `google` en Better Auth, variables de entorno y prueba del callback en producción. | ✅ #18 (cliente OAuth publicado y variables en Vercel) |
| PR-26 | Francisco | OPT-GOO | Botón "Ingresar con Google" en login y registro, `errorCallbackURL` y mensaje de error visible si el flujo falla. | ✅ #31. `GoogleButton` con `callbackURL` y `errorCallbackURL` (`/login?error=`); test e2e en `auth.spec.ts`. |
| PR-27 | Walter | OPT-LLM | `POST /api/agent` con Vercel AI SDK: herramientas `searchArtists` y `getArtistDetail`, rate limit básico y manejo de errores del proveedor. | ✅ #26. Gemini `gemini-flash-lite-latest`; 10 pedidos/min por IP → 429; proveedor caído o sin key → 503; test e2e `agent.spec.ts`. |
| PR-28 | Francisco | OPT-LLM | Herramienta `searchEvents` (por artista, género o rango de fechas) en el backend + interfaz de chat en el frontend (`/asistente`). | ✅ #36. `searchEvents` por artista, género y rango de fechas; la fecha de hoy va en el prompt; test e2e en `agent.spec.ts`. |

**Tarde**

| PR | Responsable | Contenido | Estado |
|---|---|---|---|
| PR-29 | Walter | README final: opcionales implementados por cada integrante, variables nuevas, URL de `/api/docs`, usuarios de prueba (sin contraseñas). | ✅ #29 |

- [ ] Verificación final completa en producción (ver checklist abajo).
- [ ] **Enviar el correo de entrega** (formato en `docs/spec.md` §6). **Es el último día.**

## Miércoles 9/12 a lunes 14/12 — Coloquio

- [ ] Cada uno explica su flujo de punta a punta (`docs/design.md` §9) y responde sobre el modelo del otro.
- [ ] Cada uno sabe explicar sus PRs de cada opcional (qué hace, dónde está el código, cómo se configura).
- [ ] No se mergea nada después del envío salvo arreglos críticos, que también entran por PR.

---

## PRs extra (fuera del backlog)

| PR | Responsable | Contenido |
|---|---|---|
| #14 | Walter | Arregla el build del frontend: lockfile de npm y rewrite a la API. |
| #15 | Walter | Memoria compartida de engram en el repo (`.engram/`), con chequeo de secretos. |
| #22 | Walter | Tests end-to-end con Playwright (`frontend/e2e/`) contra una base aparte. |
| #24 | Walter | Corrige la búsqueda de `/admin/users` cuando las respuestas llegan desordenadas. |
| #28 | Walter | Pulido visual del frontend: logo propio, tipografías Archivo y Alegreya Sans, portada tipo afiche, responsive y accesibilidad. |

## Reparto de puntos (verificable por autoría de PR)

| Opcional | Alcance | PRs de Walter | PRs de Francisco |
|---|---|---|---|
| OPT-PAG Paginación | Individual | PR-17 | PR-18 |
| OPT-SES Sesiones y permisos | Grupal | PR-19 | PR-20 |
| OPT-SWG Swagger 2.0 | Grupal | PR-21 | PR-22 |
| OPT-IMG Imágenes externas | Individual | PR-23 | PR-24 |
| OPT-GOO Login con Google | Grupal | PR-25 | PR-26 |
| OPT-LLM Agente LLM | Grupal | PR-27 | PR-28 |

Con los obligatorios y estos 12 PRs, cada integrante llega a **10**.

## Riesgos y plan de recorte

- **Plazo muy ajustado:** obligatorios en día y medio y 6 opcionales en dos días. Cualquier atraso en autenticación arrastra todo.
- **Autenticación en producción** es lo que más falla (cookies, `BETTER_AUTH_URL`, rewrite). Se prueba el sábado a la mañana, antes de seguir.
- **Terceros:** Google (pantalla de consentimiento, URIs exactas) y el proveedor del LLM (cuota gratuita, demoras) dependen de configuración externa. Por eso las tareas manuales se adelantan al viernes/sábado.
- **Swagger UI en Vercel (resuelto):** Swagger UI se sirve desde el CDN de unpkg (`swagger-ui-dist@5`) con una página HTML; no se usa `swagger-ui-express` (ver `docs/design.md` §11.3).
- **Orden de recorte si se atrasan** (cada recorte cuesta 1 punto a los dos):
  1. Primero se recorta **OPT-LLM** (el más largo y con más dependencias externas).
  2. Después **OPT-GOO**.
  3. Nunca se recorta un obligatorio para hacer un opcional.

## Checklist final de entrega (martes a la tarde, en producción, en Chrome)

Obligatorios:
- [ ] Los 10 pasos de evaluación de `docs/spec.md` §5 y la lista de `docs/spec.md` §6.
- [x] `git log --all -- "*.env"` sin resultados.
- [ ] Todos los PR tienen descripción y autor correcto.

Opcionales:
- [ ] **OPT-PAG:** `GET /api/artists?page=2&limit=5` y `GET /api/events?page=2&limit=5` responden la página correcta; los controles del frontend navegan en los dos listados.
- [ ] **OPT-SES:** con `admin`, `/admin/users` lista usuarios, cambia el rol de un usuario de prueba y lo vuelve atrás; se ve y se revoca una sesión activa (la sesión revocada deja de funcionar).
- [ ] **OPT-SWG:** `https://<frontend>/api/docs` carga la UI; `/api/docs.json` declara `"swagger": "2.0"` y cubre todos los endpoints.
- [ ] **OPT-IMG:** subir una imagen en `artists` y un póster en `events`; la URL guardada en Atlas apunta a `*.blob.vercel-storage.com` y la imagen se ve en la vista pública.
- [ ] **OPT-GOO:** "Ingresar con Google" funciona en la URL de producción con una cuenta nueva, que queda con rol `user`.
- [ ] **OPT-LLM:** en `/asistente`, "¿qué recitales de rock hay este mes?" responde con datos reales de la base.
- [ ] El correo detalla qué opcionales hizo cada integrante, con los números de PR.
