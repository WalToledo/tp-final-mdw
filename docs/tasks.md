# Backlog — Recitales

Plan de 5 días: del viernes 4/12 al martes 8/12/2026 (entrega por correo). Mesa: martes 15/12.

- **A** = integrante a cargo de `artists`.
- **B** = Francisco, a cargo de `events`.
- Cada ítem `PR` es un Pull Request a `main` con descripción (qué se hizo y cómo verificarlo).
- Los IDs entre corchetes remiten a `docs/spec.md`.

**Regla de oro:** sábado sin login en producción = no se avanza a modelos. Ningún opcional antes de que los obligatorios funcionen en producción.

---

## 0. Tareas manuales (no son código, las hacen ustedes)

- [ ] Crear el repositorio en GitHub y agregar a ambos como colaboradores. [RQ-REPO-1]
- [ ] Proteger `main`: *Settings → Branches* (o *Rules*) → exigir Pull Request antes de mergear, sin push directo. [RQ-REPO-2]
- [ ] Crear cluster gratuito en MongoDB Atlas, usuario de base con contraseña fuerte, *Network Access* `0.0.0.0/0`. [RQ-DEP-2]
- [ ] Copiar la cadena de conexión **solo** al `.env` local y a Vercel. Nunca a un archivo versionado. [RQ-REPO-6]
- [ ] Vercel: crear proyecto **backend** desde el repo con *Root Directory* `backend/` y cargar sus variables de entorno.
- [ ] Vercel: crear proyecto **frontend** desde el repo con *Root Directory* `frontend/`.
- [ ] Reemplazar la URL `TODO-recitales-api` de `frontend/vercel.json` por la URL real del backend (en un PR).
- [ ] Generar `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) y cargarlo en Vercel y en el `.env` local.

---

## Viernes 4/12 — Repositorio y deploy vacío

| PR | Responsable | Contenido |
|---|---|---|
| PR-01 | A | Base del monorepo: `.gitignore`, `docs/`, `CLAUDE.md`, `README.md` inicial, `.env.example`. |
| PR-02 | A | Backend base: Express + TS, conexión cacheada, `/api/health`, middleware de errores. |
| PR-03 | **B** | Frontend base: Vite + React + TS, router, store RTK Query, Tailwind, `vercel.json`. |

> El esqueleto del frontend ya está generado localmente; conviene que **Francisco lo commitee y abra PR-03** para que la autoría quede a su nombre.

- [ ] PR-01 mergeado.
- [ ] PR-02 mergeado; `GET https://<backend>.vercel.app/api/health` responde `db: connected`.
- [ ] PR-03 mergeado; la home desplegada muestra "Estado de la API: ok (base: connected)" (prueba del rewrite).

## Sábado 5/12 — Autenticación en producción

| PR | Responsable | Contenido |
|---|---|---|
| PR-04 | A | Better Auth en backend: adaptador Mongo, plugin `admin` con `defaultRole: "user"`, handler en `/api/auth/*`. [RQ-BE-6, RQ-BE-7] |
| PR-05 | A | Middlewares `requireAuth` (401) y `requireAdmin` (403) + endpoint de prueba protegido. [RQ-BE-5] |
| PR-06 | B | Login y registro con React Hook Form + Zod, errores visibles (campos vacíos, credenciales inválidas). [RQ-FE-2, RQ-FE-8] |
| PR-07 | B | Logout con redirección a `/`, guards `RequireAuth` y `RequireAdmin`, ruta `/admin` protegida. [RQ-FE-3, RQ-FE-7] |
| PR-08 | A | Script `npm run seed:admin` que crea o promueve el usuario admin de prueba. |

- [ ] En producción: registrarse → usuario con `role: "user"` en Atlas.
- [ ] En producción: login, logout y acceso a `/admin` sin sesión redirige a `/login`.
- [ ] En producción: usuario `user` no entra al panel.

## Domingo 6/12 — Modelos (en paralelo)

**A — `artists`**
| PR | Contenido |
|---|---|
| PR-09 | Backend: modelo Mongoose, esquemas Zod, controlador y rutas (listar, detalle, crear 201, editar, baja lógica, baja física con 409 si tiene eventos). [RQ-BE-1 a RQ-BE-5] |
| PR-10 | Frontend admin: `/admin/artists` con tabla, formulario de alta/edición y `ConfirmModal` en las bajas. [RQ-FE-4, RQ-FE-6] |
| PR-11 | Frontend público: `/artists` y `/artists/:id`. [RQ-FE-1, RQ-FE-5] |

**B — `events`**
| PR | Contenido |
|---|---|
| PR-12 | Backend: modelo con referencia a `artists`, esquemas Zod, controlador y rutas (validar artista activo, populate). [RQ-BE-1 a RQ-BE-5] |
| PR-13 | Frontend admin: `/admin/events` con tabla, formulario (selector de artista) y `ConfirmModal`. [RQ-FE-4, RQ-FE-6] |
| PR-14 | Frontend público: cartelera en `/` y detalle `/events/:id`. [RQ-FE-1, RQ-FE-5] |

> `ConfirmModal` lo crea quien llegue primero; el otro lo reutiliza.

## Lunes 7/12 — Producción lista

| PR | Responsable | Contenido |
|---|---|---|
| PR-15 | A | Seed de datos de ejemplo (artistas y eventos) y usuarios de prueba `admin` y `user`. [RQ-DEP-4] |
| PR-16 | B | README completo y revisado, `.env.example` al día. [RQ-DOC-*, RQ-REPO-7] |

- [ ] Correr en Chrome, en producción, los 10 pasos de evaluación de `docs/spec.md` §5.
- [ ] Correr la lista de verificación de `docs/spec.md` §6.
- [ ] `git log --all -- "*.env"` sin resultados.
- [ ] Revisar que todos los PR tengan descripción.

## Martes 8/12 — Opcionales y entrega

| PR | Responsable | Contenido |
|---|---|---|
| PR-17 | A | OPT-PAG en `artists` (backend `?page=&limit=` + controles en el frontend). |
| PR-18 | B | OPT-PAG en `events`. |

- [ ] Enviar el correo de entrega (formato en `docs/spec.md` §6). **Hoy es el último día.**
- [ ] Ensayar el coloquio: cada uno explica su flujo (`docs/design.md` §9) y responde sobre el modelo del otro.

---

## Opcionales en orden de prioridad (si sobra tiempo)

Los grupales suman a cada integrante con PRs propios en su implementación: repartir para que ambos tengan al menos uno.

1. [ ] **OPT-PAG** — Paginación (individual). Ver PR-17 y PR-18.
2. [ ] **OPT-SES** — Panel de sesiones y permisos (grupal). A: endpoints/uso del plugin admin; B: pantalla `/admin/users`.
3. [ ] **OPT-SWG** — Swagger **2.0** en `/api/docs` (grupal). A documenta `artists` y auth; B documenta `events`.
4. [ ] **OPT-GOO** — Login con Google (grupal). A: provider en Better Auth y callback de producción; B: botón en el login.
5. [ ] **OPT-IMG** — Imágenes en Vercel Blob (individual). A: `imageUrl`; B: `posterUrl`.
6. [ ] **OPT-LLM** — Agente LLM con herramientas (grupal). A: endpoint del agente y herramientas; B: interfaz de chat.
