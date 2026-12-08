# Recitales — TP Final MDW 2026

Trabajo Práctico Final de Metodologías y Desarrollos Web (UAI, turno mañana). Aplicación full stack de cartelera de eventos y recitales, hecha por 2 integrantes.

- **Mesa:** martes 15/12/2026. **Entrega por correo:** hasta el martes 8/12/2026.
- **Modelos:** `artists` (Walter Toledo) y `events` (Francisco Tabellione). La nota es individual y se acredita por autoría de PR.
- **Meta: 10 para los dos.** Obligatorios + los 6 opcionales, con PRs propios de cada integrante en cada opcional (los grupales solo suman a quien tenga PRs). Obligatorios primero; orden de recorte si hay atraso: LLM, después Google.

## Documentación

- `docs/spec.md` — requisitos con IDs, criterios de aceptación, pasos de evaluación y checklist de entrega.
- `docs/design.md` — arquitectura, modelos, contrato de la API, rutas del frontend y flujo para el coloquio.
- `docs/tasks.md` — backlog por día y por integrante, en forma de PRs.

Antes de implementar algo, ubicar su ID en `docs/spec.md` y su PR en `docs/tasks.md`.

## Decisiones tomadas

- Stack de la cátedra: Express 5 + TypeScript (ESM) + Mongoose + Zod; MongoDB Atlas; Better Auth (adaptador Mongo + plugin `admin`); React + Vite + React Router (modo declarativo) + React Hook Form + Zod + Tailwind; Redux Toolkit + RTK Query.
- Monorepo `backend/` + `frontend/`. Se descartó Next.js porque la consigna pide esa separación.
- **Los dos en Vercel**, como dos proyectos del mismo repo. El frontend reenvía `/api/*` al backend con un rewrite en `frontend/vercel.json`, así la cookie de sesión es del mismo origen. En desarrollo, el proxy de Vite hace lo mismo. Se descartó Render porque su plan gratis se duerme.
- Backend en Vercel: `backend/src/index.ts` exporta la app (`export default app`) y solo hace `listen` fuera de Vercel. Conexión a Mongo cacheada en `globalThis`.
- Opcionales: paginación `?page=&limit=`, plugin `admin` de Better Auth para usuarios/sesiones, Swagger **2.0** escrito a mano en `/api/docs` (Swagger UI desde CDN), imágenes en Vercel Blob vía `POST /api/uploads`, Google como social provider de Better Auth, agente con Vercel AI SDK en `POST /api/agent` con `@ai-sdk/google` y el modelo `gemini-flash-lite-latest` (endpoint público, rate limit de 10 pedidos/min por IP, 503 si el proveedor falla). Detalle en `docs/design.md` §11.
- Sesión en el frontend con `GET /api/me` (`useGetMeQuery`); un único guard `RequireAdmin` para `/admin/*`.
- Tests e2e con Playwright contra una base aparte (`recitales-e2e`; `E2E_SLOT` elige puertos y base).
- Cada modelo tiene baja lógica (`PATCH /:id/deactivate`) y física (`DELETE /:id`, solo si ya está inactivo). Un artista con eventos no se borra físicamente (409).

## Convenciones

- **Nunca commitear directo a `main`.** Todo entra por Pull Request.
- **Cada PR lleva descripción:** qué se agregó o modificó, cómo verificarlo y qué IDs de `docs/spec.md` cubre.
- **Commits chicos y descriptivos**, en español, en modo imperativo (por ejemplo, `Agrega validación Zod al alta de artistas`).
- **Nunca versionar secretos:** `.env` está en `.gitignore`. Cualquier variable nueva se agrega a `.env.example` con un valor ficticio y se documenta en el README.
- **Memoria de engram en el repo (`.engram/`):** se exporta en el `pre-push` y se commitea con el PR. Nunca guardar valores de secretos en una observación, y nunca correr `engram sync --all` ni `--include-prompts`. Detalle en el README, "Memoria compartida".
- Ramas con el formato `tipo/descripcion` en kebab-case (`feat/artists-crud`, `feat/events-admin`, `fix/login-errors`, `docs/readme`). Tipos: `feat`, `fix`, `chore`, `docs`, `refactor`. La autoría se acredita por quién abre el PR, no por el nombre de la rama. Nombres descriptivos y profesionales: nada de prefijos por integrante (`a/`, `b/`), iniciales ni nombres genéricos (`cambios`, `test`, `fix1`).
- Errores de la API con forma `{ error, details? }`; validación de entrada con Zod (400 con un mensaje por campo).
- TypeScript en modo `strict` en los dos paquetes; nada de `any` sin justificación.
- **Responsables con nombre:** en los docs se nombra a **Walter** (`artists`) y **Francisco** (`events`); nada de "integrante A/B".
- **Estado al día:** al mergear un PR o completar una tarea manual, se actualiza el estado en `docs/tasks.md` (columna "Estado" con `✅` o `[x]`) y en `docs/spec.md` (`✅` solo si el requisito está completo; si es parcial, una nota de qué falta), y la fecha de "Última actualización".

## Comandos

```bash
# Backend
cd backend && npm install && npm run dev        # http://localhost:3000/api/health
npm run typecheck && npm run build
npm run seed                                    # admin, user, artistas y recitales de ejemplo

# Frontend
cd frontend && npm install && npm run dev       # http://localhost:5173
npm run typecheck && npm run build
npx playwright install chromium && npm run test:e2e
```
