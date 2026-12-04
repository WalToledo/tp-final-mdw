# Recitales — TP Final MDW 2026

Trabajo Práctico Final de Metodologías y Desarrollos Web (UAI, turno mañana). Aplicación full stack de cartelera de eventos y recitales, hecha por 2 integrantes.

- **Mesa:** martes 15/12/2026. **Entrega por correo:** hasta el martes 8/12/2026.
- **Modelos:** `artists` (integrante A) y `events` (integrante B, Francisco). La nota es individual y se acredita por autoría de PR.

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
- Cada modelo tiene baja lógica (`PATCH /:id/deactivate`) y física (`DELETE /:id`, solo si ya está inactivo). Un artista con eventos no se borra físicamente (409).

## Convenciones

- **Nunca commitear directo a `main`.** Todo entra por Pull Request.
- **Cada PR lleva descripción:** qué se agregó o modificó, cómo verificarlo y qué IDs de `docs/spec.md` cubre.
- **Commits chicos y descriptivos**, en español, en modo imperativo (por ejemplo, `Agrega validación Zod al alta de artistas`).
- **Nunca versionar secretos:** `.env` está en `.gitignore`. Cualquier variable nueva se agrega a `.env.example` con un valor ficticio y se documenta en el README.
- Cada integrante trabaja en ramas propias (`a/artists-backend`, `b/events-admin`, etc.) para que la autoría de los PR sea clara.
- Errores de la API con forma `{ error, details? }`; validación de entrada con Zod (400 con un mensaje por campo).
- TypeScript en modo `strict` en los dos paquetes; nada de `any` sin justificación.

## Comandos

```bash
# Backend
cd backend && npm install && npm run dev        # http://localhost:3000/api/health
npm run typecheck && npm run build

# Frontend
cd frontend && npm install && npm run dev       # http://localhost:5173
npm run typecheck && npm run build
```
