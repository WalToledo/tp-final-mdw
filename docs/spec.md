# Especificación — Recitales (TP Final MDW 2026)

**Última actualización:** 8/12/2026. **Estado:** `✅` = cumplido completo; vacío o con nota = pendiente o parcial (la nota dice qué falta). Se actualiza al mergear cada PR.

Este documento traduce la consigna del Trabajo Práctico Final de Metodologías y Desarrollos Web (UAI, turno mañana, 2026) a requisitos verificables para este proyecto.

- **Temática:** cartelera de eventos y recitales.
- **Integrantes:** 2. Modelo `artists` (Walter Toledo) y modelo `events` (Francisco Tabellione).
- **Mesa de examen:** martes 15/12/2026. **Entrega por correo:** hasta el martes 8/12/2026.

La nota es individual: cumplir **todos** los obligatorios da 4; cada opcional suma +1 al integrante que lo acredite con Pull Requests propios, hasta 10.

**Meta del grupo: 10 para los dos integrantes.** Se implementan los 6 opcionales y cada integrante tiene PRs propios en cada uno (reparto en `docs/tasks.md`).

---

## 1. Requisitos obligatorios

Cada requisito tiene un identificador para referenciarlo desde `docs/tasks.md` y desde las descripciones de los PR.

### 1.1 Repositorio y metodología (consigna 4.1)

| ID | Requisito | Criterio de aceptación | Estado |
|---|---|---|---|
| RQ-REPO-1 | Monorepo en GitHub con `backend/` y `frontend/`, ambos integrantes como colaboradores. | El repositorio existe y los dos figuran en *Settings → Collaborators*. | Pendiente: Francisco tiene que aceptar la invitación. |
| RQ-REPO-2 | Todo cambio entra por Pull Request a `main`; no hay commits directos. | Regla de protección activa en `main`. Todos los commits de `main` provienen de merges de PR. | ✅ (salvo el commit inicial, anterior a la protección) |
| RQ-REPO-3 | Cada PR tiene descripción: qué se agregó o modificó y cómo verificarlo. | Ningún PR mergeado tiene la descripción vacía. | ✅ |
| RQ-REPO-4 | Historial de commits granular y con mensajes descriptivos. | No existe un único commit final; los mensajes explican el cambio. | ✅ |
| RQ-REPO-5 | Cada integrante tiene PRs propios que abarcan backend y frontend de su modelo. | Hay al menos un PR de autoría de Walter sobre `artists` en backend y frontend, e ídem Francisco sobre `events`. | Walter: backend de `artists` hecho, falta frontend. Francisco: pendiente. |
| RQ-REPO-6 | Ningún secreto versionado, ni siquiera en commits anteriores. | `git log --all -- "*.env"` no devuelve resultados. No hay cadenas de conexión ni claves en el historial. | ✅ |
| RQ-REPO-7 | `.env.example` con todas las variables requeridas, sin valores reales. | `backend/.env.example` y `frontend/.env.example` listan todas las variables que usa el código. | Backend listo; `frontend/.env.example` llega con PR-03. |

### 1.2 README profesional (consigna 4.2)

| ID | Requisito | Criterio de aceptación | Estado |
|---|---|---|---|
| RQ-DOC-1 | `README.md` con nombre del proyecto y descripción funcional. | Un tercero entiende qué hace la aplicación leyendo la introducción. | ✅ |
| RQ-DOC-2 | Integrantes y modelo a cargo de cada uno. | Tabla con nombre, apellido y modelo. | ✅ |
| RQ-DOC-3 | Stack tecnológico y breve descripción de la arquitectura. | Sección presente y coherente con `docs/design.md`. | ✅ |
| RQ-DOC-4 | Requisitos previos e instrucciones de instalación y ejecución local. | Siguiendo los pasos en una máquina limpia, la app corre localmente. | Falta probar en una máquina limpia, con el frontend incluido. |
| RQ-DOC-5 | Descripción de las variables de entorno. | Cada variable de los `.env.example` está explicada. | Faltan las variables `ADMIN_*` del seed. |
| RQ-DOC-6 | Redacción profesional, ortografía correcta, formato consistente. | Revisión cruzada entre los dos integrantes antes de entregar. | Falta la revisión cruzada final. |

### 1.3 Backend (consigna 4.3)

| ID | Requisito | Criterio de aceptación | Estado |
|---|---|---|---|
| RQ-BE-1 | Un modelo por integrante con al menos 4 atributos de al menos 3 tipos distintos. | `artists` y `events` cumplen (ver `docs/design.md`). | `artists` cumple; falta `events`. |
| RQ-BE-2 | API RESTful con CRUD completo por modelo: `GET /api/<recurso>`, `GET /api/<recurso>/:id`, `POST /api/<recurso>`, `PUT`/`PATCH /api/<recurso>/:id`, `DELETE /api/<recurso>/:id`. | Los cinco endpoints responden para `artists` y para `events`. | `artists` hecho; falta `events`. |
| RQ-BE-3 | Baja lógica y baja física. | Cada modelo permite desactivar (`active: false`) y eliminar definitivamente. | `artists` hecho; falta `events`. |
| RQ-BE-4 | Validación de entrada en alta y modificación, con 400 y mensajes claros. | Un `POST`/`PATCH` con datos inválidos devuelve 400 con un mensaje por campo. | `artists` hecho; falta `events`. |
| RQ-BE-5 | Códigos HTTP correctos: 201, 400, 401, 403, 404. | Creación → 201; datos inválidos → 400; sin sesión → 401; rol `user` en escritura → 403; id inexistente → 404. | `artists` hecho (201/400/401/403/404); falta `events`. |
| RQ-BE-6 | Registro, inicio y cierre de sesión con usuarios y sesiones persistidos en la base. | Las colecciones de usuarios y sesiones de Better Auth existen en Atlas y se actualizan. | ✅ (probado en local; en producción, ver RQ-DEP-3) |
| RQ-BE-7 | Roles `user` y `admin`; todo usuario registrado recibe `user` por defecto. | Un registro nuevo queda con `role: "user"` en la base. | ✅ (probado en local; en producción, ver RQ-DEP-3) |

### 1.4 Frontend (consigna 4.4)

| ID | Requisito | Criterio de aceptación | Estado |
|---|---|---|---|
| RQ-FE-1 | Ruta pública que muestra datos del backend. | `/` (cartelera) y `/artists` muestran datos reales de Atlas sin iniciar sesión. |  |
| RQ-FE-2 | Inicio de sesión y registro con validaciones y errores visibles. | Campos vacíos y credenciales inválidas muestran mensajes en pantalla. | ✅ |
| RQ-FE-3 | Cierre de sesión con redirección al inicio. | Al cerrar sesión se navega a `/`. | ✅ |
| RQ-FE-4 | Ruta privada de administración con CRUD de cada modelo. | `/admin/artists` y `/admin/events` permiten listar, crear, editar y eliminar. |  |
| RQ-FE-5 | Las operaciones del CRUD se reflejan en la vista pública. | Crear, editar o dar de baja en admin cambia lo que se ve en `/` y `/artists`. |  |
| RQ-FE-6 | Modal de confirmación antes de toda eliminación, con cancelar y confirmar. | Toda baja (lógica o física) abre un modal; cancelar no modifica nada. |  |
| RQ-FE-7 | Ruta privada sin sesión → redirige a login; rol `user` no accede al panel. | Abrir `/admin` sin sesión lleva a `/login`; con rol `user` se bloquea el acceso. | ✅ |
| RQ-FE-8 | Formularios con validación del lado del cliente. | Los formularios usan React Hook Form + Zod y muestran errores antes de enviar. | ✅ |
| RQ-FE-9 | Manejo de estado global. | Redux Toolkit + RTK Query en uso. |  |

### 1.5 Despliegue (consigna 4.5)

| ID | Requisito | Criterio de aceptación | Estado |
|---|---|---|---|
| RQ-DEP-1 | Frontend y backend desplegados con URL pública. | Dos proyectos en Vercel accesibles desde Chrome. | Backend desplegado; falta el frontend. |
| RQ-DEP-2 | Base NoSQL en la nube. | MongoDB Atlas. | ✅ |
| RQ-DEP-3 | Autenticación operativa en producción. | Registro, login y logout funcionan en la URL desplegada. | Backend listo; falta probarlo desde el frontend desplegado. |
| RQ-DEP-4 | Datos de ejemplo en todos los modelos. | La cartelera y la lista de artistas no están vacías al corregir. | Seed listo (`npm run seed`); falta correrlo en producción. |

### 1.6 Coloquio (consigna 4.6)

| ID | Requisito | Criterio de aceptación | Estado |
|---|---|---|---|
| RQ-COL-1 | Cada integrante explica el flujo de su modelo de punta a punta: formulario, estado, ruta, middleware, controlador y base. | Ensayo del recorrido descrito en `docs/design.md` §9. |  |
| RQ-COL-2 | Cada integrante responde preguntas sobre el modelo del otro. | Ensayo cruzado antes de la mesa. |  |

---

## 2. Requisitos no funcionales

| ID | Requisito | Estado |
|---|---|---|
| RNF-1 | TypeScript en backend y frontend, en modo `strict`. No se acepta JavaScript sin tipar. | Backend listo; el frontend (también `strict`) llega con PR-03. |
| RNF-2 | Base de datos NoSQL (MongoDB Atlas). | ✅ |
| RNF-3 | Arquitectura API REST. | ✅ |
| RNF-4 | La corrección se hace en Google Chrome: probar ahí antes de entregar. |  |
| RNF-5 | La temática y el código deben ser propios; no reproducir el CRUD de clase con cambios nominales. | ✅ |
| RNF-6 | La primera carga de la aplicación desplegada no debe quedar colgada (motivo por el que el backend va en Vercel y no en un servicio que se duerme). | ✅ |

---

## 3. Requisitos opcionales (consigna 5)

Los seis opcionales forman parte del alcance comprometido: sin ellos no se llega a 10. Cada uno suma +1 a quien lo acredite con PRs propios. Los **grupales** dan el punto solo a cada integrante con PRs en su implementación, así que **ambos integrantes tienen al menos un PR en cada opcional**. El diseño técnico está en `docs/design.md` §11.

| ID | Opcional | Alcance | PRs (Walter / Francisco) | Criterio de aceptación | Estado |
|---|---|---|---|---|---|
| OPT-PAG | Paginación | Individual (por modelo) | PR-17 / PR-18 | `GET /api/<recurso>?page=&limit=` devuelve página y total; el listado del frontend tiene controles de página. | Walter ✅ (`artists`); falta Francisco (`events`). |
| OPT-SES | Panel de sesiones y permisos | Grupal | PR-19 / PR-20 | El admin lista usuarios, cambia roles y consulta o revoca sesiones activas. | Parcial: usuarios y roles (Walter, PR-19) ✅; falta la pantalla de sesiones (Francisco, PR-20). |
| OPT-SWG | API documentada con Swagger **2.0** | Grupal | PR-21 / PR-22 | Especificación de todos los endpoints servida desde el backend en `/api/docs`. Ojo: 2.0, no OpenAPI 3. | Walter ✅ (`health`, auth, `artists`); falta `events` (Francisco, PR-22). |
| OPT-IMG | Imágenes en almacenamiento externo | Individual (por modelo) | PR-23 / PR-24 | Subida a Vercel Blob; en la base solo se guarda la URL. | Parcial: `POST /api/uploads` e imagen de `artists` (Walter, PR-23) ✅; falta el póster de `events` (Francisco, PR-24). |
| OPT-GOO | Inicio de sesión con Google | Grupal | PR-25 / PR-26 | Funciona en producción con la URL de callback del deploy. | Walter ✅ (backend); falta el botón de Francisco (PR-26). |
| OPT-LLM | Agente LLM integrado | Grupal | PR-27 / PR-28 | Chat en el frontend con un agente que consulta datos de la app mediante herramientas. | Parcial: `POST /api/agent` con `searchArtists` y `getArtistDetail` (Walter, PR-27) ✅; falta `searchEvents` y el chat `/asistente` (Francisco, PR-28). |

**Regla:** ningún opcional se mergea antes de que todos los obligatorios funcionen en producción. Si el plazo obliga a recortar, el orden es OPT-LLM y después OPT-GOO (`docs/tasks.md`, "Riesgos y plan de recorte"); nunca se recorta un obligatorio.

---

## 4. Causales de desaprobación

**De todo el grupo:**
- Secretos versionados en el repositorio, incluso en commits anteriores.
- Aplicación no desplegada o autenticación que no funciona en producción.
- Base de datos que no es NoSQL o código sin tipado.
- Reproducción del CRUD de clase con modificaciones meramente nominales.

**Del integrante:**
- No tener Pull Requests propios.
- No poder explicar en el coloquio cómo funciona lo que desarrolló.

---

## 5. Procedimiento de evaluación (consigna 6) y cómo se cumple

| Paso | Qué verifica el docente | Requisitos que lo cubren |
|---|---|---|
| 1 | El frontend desplegado muestra en la vista pública datos que existen en la base. | RQ-FE-1, RQ-DEP-1, RQ-DEP-2, RQ-DEP-4 |
| 2 | Registro de un usuario nuevo y asignación del rol `user`. | RQ-BE-6, RQ-BE-7, RQ-FE-2, RQ-DEP-3 |
| 3 | Inicio de sesión con datos erróneos (credenciales inválidas, campos vacíos) y mensajes de error. | RQ-FE-2, RQ-FE-8 |
| 4 | Con rol `user` no se accede al panel de administración. | RQ-FE-7, RQ-BE-5 (403) |
| 5 | Con rol `admin`: listado, alta, modificación y eliminación en cada modelo, con impacto en la base y en la vista pública. | RQ-BE-2, RQ-BE-4, RQ-BE-5, RQ-FE-4, RQ-FE-5 |
| 6 | Eliminación: modal (cancelar y confirmar), baja lógica y baja física. | RQ-BE-3, RQ-FE-6 |
| 7 | Cierre de sesión con redirección al inicio; acceso por URL a rutas privadas redirige al login. | RQ-FE-3, RQ-FE-7 |
| 8 | Repositorio: calidad de código, README, `.env.example`, ausencia de secretos, PRs con descripción y autoría. | RQ-REPO-1 a RQ-REPO-7, RQ-DOC-1 a RQ-DOC-6 |
| 9 | Coloquio individual. | RQ-COL-1, RQ-COL-2 |
| 10 | Opcionales implementados por cada integrante. | OPT-* |

---

## 6. Lista de verificación previa a la entrega (consigna 7)

Se corre en producción, en Chrome: la parte obligatoria el domingo 6/12 a la noche y completa, con opcionales, el martes 8/12 antes de enviar el correo.

- [ ] Registro, inicio y cierre de sesión funcionan en producción.
- [ ] Un usuario recién registrado recibe el rol `user`.
- [ ] El usuario `admin` de prueba crea, modifica y elimina registros en `artists` y `events`.
- [ ] El usuario `user` de prueba recibe 403 en operaciones de escritura y no accede al panel.
- [ ] Todos los cambios entraron por PR con descripción.
- [ ] `git log --all -- "*.env"` no devuelve resultados.
- [ ] La vista pública tiene datos de ejemplo en los dos modelos.
- [ ] Cada opcional verificado en producción según su criterio de aceptación (§3 y checklist de `docs/tasks.md`).

### Correo de entrega

- **Para:** tomas.ariaskarle@uai.edu.ar — **CC:** tomas.arias2001@gmail.com
- **Asunto:** `TP Final MDW TM - <Apellido y nombre de cada integrante>`
- **Cuerpo:** nombre y apellido de cada integrante; enlace al repositorio; URL del frontend; usuarios de prueba (uno `admin` y uno `user`) con contraseña; modelo y opcionales de cada integrante.
