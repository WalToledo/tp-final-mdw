// Especificación Swagger 2.0 de la API, escrita a mano (OPT-SWG). Se sirve en /api/docs.json
// y la muestra /api/docs. Al agregar o cambiar un endpoint, actualizar su entrada acá.
import { GENRES } from "../schemas/artist.schema.js";

const ref = (name: string) => ({ $ref: `#/definitions/${name}` });

const errors = {
  400: { description: "Datos inválidos: un mensaje por campo en `details`.", schema: ref("ValidationError") },
  401: { description: "No hay sesión iniciada.", schema: ref("Error") },
  403: { description: "La sesión no tiene rol `admin`.", schema: ref("Error") },
  404: { description: "El recurso no existe (o está inactivo y quien pide no es admin).", schema: ref("Error") },
  409: { description: "La operación entra en conflicto con el estado del recurso.", schema: ref("Error") },
};

const idParam = { name: "id", in: "path", required: true, type: "string", description: "ObjectId de MongoDB (24 caracteres hexadecimales)." };
const withSession = [{ sessionCookie: [] }];

export const swaggerSpec = {
  swagger: "2.0",
  info: {
    title: "Recitales API",
    version: "1.0.0",
    description: [
      "API REST de la cartelera de recitales (TP Final MDW 2026).",
      "",
      "**Autenticación:** sesión por cookie de Better Auth. Para probar endpoints protegidos desde esta página,",
      "abrila desde el frontend (`https://recitales.vercel.app/api/docs`), iniciá sesión con",
      "`POST /auth/sign-in/email` y el navegador manda la cookie solo en los pedidos siguientes.",
      "",
      "**Errores:** siempre con la forma `{ error, details? }`.",
    ].join("\n"),
  },
  basePath: "/api",
  consumes: ["application/json"],
  produces: ["application/json"],
  tags: [
    { name: "health", description: "Estado de la API y de la base." },
    { name: "auth", description: "Registro, inicio y cierre de sesión (Better Auth)." },
    { name: "admin", description: "Usuarios, roles y sesiones (plugin admin de Better Auth, solo admin)." },
    { name: "artists", description: "Artistas. Lectura pública; escritura solo admin." },
    { name: "events", description: "Recitales. Lectura pública; escritura solo admin." },
    { name: "uploads", description: "Imágenes en Vercel Blob (solo admin)." },
    { name: "agent", description: "Asistente LLM de la cartelera (público, con rate limit)." },
  ],
  securityDefinitions: {
    sessionCookie: {
      type: "apiKey",
      in: "header",
      name: "Cookie",
      description: "Cookie de sesión `better-auth.session_token`. La pone el navegador después de iniciar sesión.",
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["health"],
        summary: "Estado de la API y de la conexión a MongoDB Atlas",
        responses: {
          200: { description: "API y base funcionando.", schema: ref("Health") },
          503: { description: "La API responde pero la base no está disponible.", schema: ref("Health") },
        },
      },
    },
    "/auth/sign-up/email": {
      post: {
        tags: ["auth"],
        summary: "Registrar un usuario (queda con rol `user`)",
        parameters: [
          {
            name: "body",
            in: "body",
            required: true,
            schema: {
              type: "object",
              required: ["name", "email", "password"],
              properties: {
                name: { type: "string", example: "Ana Pérez" },
                email: { type: "string", format: "email", example: "ana@example.com" },
                password: { type: "string", format: "password", minLength: 8 },
              },
            },
          },
        ],
        responses: {
          200: { description: "Usuario creado; también inicia la sesión.", schema: ref("AuthResponse") },
          422: { description: "El email ya está registrado.", schema: ref("AuthError") },
        },
      },
    },
    "/auth/sign-in/email": {
      post: {
        tags: ["auth"],
        summary: "Iniciar sesión con email y contraseña",
        parameters: [
          {
            name: "body",
            in: "body",
            required: true,
            schema: {
              type: "object",
              required: ["email", "password"],
              properties: {
                email: { type: "string", format: "email" },
                password: { type: "string", format: "password" },
              },
            },
          },
        ],
        responses: {
          200: { description: "Sesión iniciada; la respuesta setea la cookie de sesión.", schema: ref("AuthResponse") },
          401: { description: "Email o contraseña incorrectos (`INVALID_EMAIL_OR_PASSWORD`).", schema: ref("AuthError") },
          403: { description: "El pedido viene de un origen no permitido (`INVALID_ORIGIN`).", schema: ref("AuthError") },
        },
      },
    },
    "/auth/sign-out": {
      post: {
        tags: ["auth"],
        summary: "Cerrar la sesión actual",
        security: withSession,
        responses: { 200: { description: "Sesión cerrada; la cookie se borra." } },
      },
    },
    "/auth/get-session": {
      get: {
        tags: ["auth"],
        summary: "Sesión actual (o `null` si no hay)",
        responses: { 200: { description: "La sesión con su usuario, o `null`." } },
      },
    },
    "/me": {
      get: {
        tags: ["auth"],
        summary: "Usuario de la sesión actual",
        security: withSession,
        responses: {
          200: { description: "Usuario autenticado.", schema: { type: "object", properties: { user: ref("User") } } },
          401: errors[401],
        },
      },
    },
    "/auth/sign-in/social": {
      post: {
        tags: ["auth"],
        summary: "Iniciar sesión con Google",
        description: "Devuelve la URL de Google a la que el navegador tiene que ir. Al volver, Google llama a `/auth/callback/google`.",
        parameters: [
          {
            name: "body",
            in: "body",
            required: true,
            schema: {
              type: "object",
              required: ["provider"],
              properties: {
                provider: { type: "string", enum: ["google"] },
                callbackURL: { type: "string", example: "/" },
                errorCallbackURL: { type: "string", example: "/login" },
              },
            },
          },
        ],
        responses: {
          200: { description: "URL de Google para continuar.", schema: { type: "object", properties: { url: { type: "string" }, redirect: { type: "boolean" } } } },
          400: { description: "Proveedor no configurado o cuerpo inválido.", schema: ref("Error") },
        },
      },
    },
    "/auth/callback/google": {
      get: {
        tags: ["auth"],
        summary: "Callback de Google (lo llama Google, no el cliente)",
        description: "Crea la sesión (y el usuario con rol `user` si es nuevo) y redirige a `callbackURL`.",
        parameters: [
          { name: "code", in: "query", type: "string", description: "Código de autorización de Google." },
          { name: "state", in: "query", type: "string", description: "Estado generado al iniciar el flujo." },
        ],
        responses: { 302: { description: "Redirección al frontend con la sesión iniciada, o a `errorCallbackURL`." } },
      },
    },
    "/auth/admin/list-users": {
      get: {
        tags: ["admin"],
        summary: "Listar usuarios (paginado y con búsqueda)",
        security: withSession,
        parameters: [
          { name: "limit", in: "query", type: "integer", description: "Cantidad por página." },
          { name: "offset", in: "query", type: "integer", description: "Cuántos saltear." },
          { name: "sortBy", in: "query", type: "string", description: "Campo de orden, por ejemplo `createdAt`." },
          { name: "sortDirection", in: "query", type: "string", enum: ["asc", "desc"] },
          { name: "searchValue", in: "query", type: "string", description: "Texto a buscar." },
          { name: "searchField", in: "query", type: "string", enum: ["email", "name"] },
          { name: "searchOperator", in: "query", type: "string", enum: ["contains", "starts_with", "ends_with"] },
        ],
        responses: {
          200: { description: "Usuarios y total.", schema: { type: "object", properties: { users: { type: "array", items: ref("User") }, total: { type: "integer" } } } },
          401: errors[401],
          403: errors[403],
        },
      },
    },
    "/auth/admin/get-user": {
      get: {
        tags: ["admin"],
        summary: "Obtener un usuario por id",
        security: withSession,
        parameters: [{ name: "id", in: "query", required: true, type: "string" }],
        responses: { 200: { description: "El usuario.", schema: ref("User") }, 400: { description: "Falta el id.", schema: ref("Error") }, 401: errors[401], 403: errors[403], 404: errors[404] },
      },
    },
    "/auth/admin/set-role": {
      post: {
        tags: ["admin"],
        summary: "Cambiar el rol de un usuario",
        security: withSession,
        parameters: [
          {
            name: "body",
            in: "body",
            required: true,
            schema: {
              type: "object",
              required: ["userId", "role"],
              properties: { userId: { type: "string" }, role: { type: "string", enum: ["user", "admin"] } },
            },
          },
        ],
        responses: { 200: { description: "Usuario con el rol nuevo.", schema: { type: "object", properties: { user: ref("User") } } }, 400: { description: "Cuerpo inválido.", schema: ref("Error") }, 401: errors[401], 403: errors[403] },
      },
    },
    "/auth/admin/list-user-sessions": {
      post: {
        tags: ["admin"],
        summary: "Listar las sesiones activas de un usuario",
        security: withSession,
        parameters: [
          { name: "body", in: "body", required: true, schema: { type: "object", required: ["userId"], properties: { userId: { type: "string" } } } },
        ],
        responses: {
          200: {
            description: "Sesiones del usuario.",
            schema: {
              type: "object",
              properties: {
                sessions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      token: { type: "string" },
                      createdAt: { type: "string", format: "date-time" },
                      expiresAt: { type: "string", format: "date-time" },
                      ipAddress: { type: "string" },
                      userAgent: { type: "string" },
                    },
                  },
                },
              },
            },
          },
          400: { description: "Falta `userId`.", schema: ref("Error") },
          401: errors[401],
          403: errors[403],
        },
      },
    },
    "/auth/admin/revoke-user-session": {
      post: {
        tags: ["admin"],
        summary: "Revocar una sesión",
        security: withSession,
        parameters: [
          { name: "body", in: "body", required: true, schema: { type: "object", required: ["sessionToken"], properties: { sessionToken: { type: "string" } } } },
        ],
        responses: { 200: { description: "Sesión revocada.", schema: { type: "object", properties: { success: { type: "boolean" } } } }, 400: { description: "Falta `sessionToken`.", schema: ref("Error") }, 401: errors[401], 403: errors[403] },
      },
    },
    "/auth/admin/revoke-user-sessions": {
      post: {
        tags: ["admin"],
        summary: "Revocar todas las sesiones de un usuario",
        security: withSession,
        parameters: [
          { name: "body", in: "body", required: true, schema: { type: "object", required: ["userId"], properties: { userId: { type: "string" } } } },
        ],
        responses: { 200: { description: "Sesiones revocadas.", schema: { type: "object", properties: { success: { type: "boolean" } } } }, 400: { description: "Falta `userId`.", schema: ref("Error") }, 401: errors[401], 403: errors[403] },
      },
    },
    "/artists": {
      get: {
        tags: ["artists"],
        summary: "Listar artistas (paginado)",
        description: "Por defecto solo los activos, ordenados por nombre.",
        parameters: [
          { name: "page", in: "query", type: "integer", minimum: 1, default: 1 },
          { name: "limit", in: "query", type: "integer", minimum: 1, maximum: 50, default: 10 },
          { name: "genre", in: "query", type: "string", enum: [...GENRES] },
          { name: "q", in: "query", type: "string", description: "Búsqueda por nombre, sin distinguir mayúsculas." },
          {
            name: "includeInactive",
            in: "query",
            type: "string",
            enum: ["true", "false"],
            description: "Solo admin: incluye los dados de baja. Sin sesión → 401; con rol `user` → 403.",
          },
        ],
        responses: { 200: { description: "Una página de artistas.", schema: ref("ArtistPage") }, 400: errors[400], 401: errors[401], 403: errors[403] },
      },
      post: {
        tags: ["artists"],
        summary: "Crear un artista (admin)",
        security: withSession,
        parameters: [{ name: "body", in: "body", required: true, schema: ref("ArtistInput") }],
        responses: { 201: { description: "Artista creado.", schema: ref("Artist") }, 400: errors[400], 401: errors[401], 403: errors[403] },
      },
    },
    "/artists/{id}": {
      get: {
        tags: ["artists"],
        summary: "Detalle de un artista",
        parameters: [idParam],
        responses: { 200: { description: "El artista.", schema: ref("Artist") }, 400: errors[400], 404: errors[404] },
      },
      patch: {
        tags: ["artists"],
        summary: "Editar un artista (admin)",
        description: "Todos los campos son opcionales; se validan igual que en el alta.",
        security: withSession,
        parameters: [idParam, { name: "body", in: "body", required: true, schema: ref("ArtistUpdate") }],
        responses: {
          200: { description: "Artista actualizado.", schema: ref("Artist") },
          400: errors[400],
          401: errors[401],
          403: errors[403],
          404: errors[404],
        },
      },
      delete: {
        tags: ["artists"],
        summary: "Eliminar definitivamente un artista (admin)",
        description: "Solo si ya está inactivo y no tiene eventos asociados.",
        security: withSession,
        parameters: [idParam],
        responses: {
          204: { description: "Artista eliminado." },
          401: errors[401],
          403: errors[403],
          404: errors[404],
          409: { description: "El artista sigue activo o tiene eventos asociados.", schema: ref("Error") },
        },
      },
    },
    "/artists/{id}/deactivate": {
      patch: {
        tags: ["artists"],
        summary: "Baja lógica de un artista (admin)",
        description: "Deja de verse en la vista pública; se puede reactivar.",
        security: withSession,
        parameters: [idParam],
        responses: { 200: { description: "Artista inactivo.", schema: ref("Artist") }, 401: errors[401], 403: errors[403], 404: errors[404] },
      },
    },
    "/artists/{id}/activate": {
      patch: {
        tags: ["artists"],
        summary: "Reactivar un artista (admin)",
        security: withSession,
        parameters: [idParam],
        responses: { 200: { description: "Artista activo.", schema: ref("Artist") }, 401: errors[401], 403: errors[403], 404: errors[404] },
      },
    },
    "/events": {
      get: {
        tags: ["events"],
        summary: "Listar recitales (paginado)",
        description: "Por defecto solo los activos, ordenados por fecha ascendente. Cada recital trae su artista (`name`, `genre`, `imageUrl`).",
        parameters: [
          { name: "page", in: "query", type: "integer", minimum: 1, default: 1 },
          { name: "limit", in: "query", type: "integer", minimum: 1, maximum: 50, default: 10 },
          { name: "from", in: "query", type: "string", format: "date-time", description: "Desde esta fecha (inclusive). Ej.: `2027-03-01`." },
          { name: "to", in: "query", type: "string", format: "date-time", description: "Hasta esta fecha (inclusive)." },
          { name: "artist", in: "query", type: "string", description: "ObjectId del artista." },
          {
            name: "includeInactive",
            in: "query",
            type: "string",
            enum: ["true", "false"],
            description: "Solo admin: incluye los dados de baja. Sin sesión → 401; con rol `user` → 403.",
          },
        ],
        responses: { 200: { description: "Una página de recitales.", schema: ref("EventPage") }, 400: errors[400], 401: errors[401], 403: errors[403] },
      },
      post: {
        tags: ["events"],
        summary: "Crear un recital (admin)",
        description: "La fecha tiene que ser futura y el artista tiene que existir y estar activo.",
        security: withSession,
        parameters: [{ name: "body", in: "body", required: true, schema: ref("EventInput") }],
        responses: {
          201: { description: "Recital creado.", schema: ref("Event") },
          400: { description: "Datos inválidos, o el artista no existe o está inactivo.", schema: ref("ValidationError") },
          401: errors[401],
          403: errors[403],
        },
      },
    },
    "/events/{id}": {
      get: {
        tags: ["events"],
        summary: "Detalle de un recital",
        parameters: [idParam],
        responses: { 200: { description: "El recital con su artista.", schema: ref("Event") }, 400: errors[400], 404: errors[404] },
      },
      patch: {
        tags: ["events"],
        summary: "Editar un recital (admin)",
        description: "Todos los campos son opcionales. A diferencia del alta, la fecha puede ser pasada.",
        security: withSession,
        parameters: [idParam, { name: "body", in: "body", required: true, schema: ref("EventUpdate") }],
        responses: {
          200: { description: "Recital actualizado.", schema: ref("Event") },
          400: errors[400],
          401: errors[401],
          403: errors[403],
          404: errors[404],
        },
      },
      delete: {
        tags: ["events"],
        summary: "Eliminar definitivamente un recital (admin)",
        description: "Solo si ya está inactivo.",
        security: withSession,
        parameters: [idParam],
        responses: {
          204: { description: "Recital eliminado." },
          401: errors[401],
          403: errors[403],
          404: errors[404],
          409: { description: "El recital sigue activo: primero hay que darlo de baja.", schema: ref("Error") },
        },
      },
    },
    "/events/{id}/deactivate": {
      patch: {
        tags: ["events"],
        summary: "Baja lógica de un recital (admin)",
        description: "Deja de verse en la cartelera; se puede reactivar.",
        security: withSession,
        parameters: [idParam],
        responses: { 200: { description: "Recital inactivo.", schema: ref("Event") }, 401: errors[401], 403: errors[403], 404: errors[404] },
      },
    },
    "/events/{id}/activate": {
      patch: {
        tags: ["events"],
        summary: "Reactivar un recital (admin)",
        security: withSession,
        parameters: [idParam],
        responses: { 200: { description: "Recital activo.", schema: ref("Event") }, 401: errors[401], 403: errors[403], 404: errors[404] },
      },
    },
    "/agent": {
      post: {
        tags: ["agent"],
        summary: "Preguntarle al asistente de la cartelera",
        description:
          "Agente con Vercel AI SDK y Gemini. Consulta artistas y recitales activos con herramientas (`searchArtists`, `getArtistDetail`, `searchEvents`) y no inventa datos. Máximo 10 pedidos por minuto por IP.",
        parameters: [
          {
            name: "body",
            in: "body",
            required: true,
            schema: {
              type: "object",
              required: ["messages"],
              properties: {
                messages: {
                  type: "array",
                  minItems: 1,
                  maxItems: 20,
                  description: "Historial de la conversación; el último es la pregunta.",
                  items: {
                    type: "object",
                    required: ["role", "content"],
                    properties: {
                      role: { type: "string", enum: ["user", "assistant"] },
                      content: { type: "string", maxLength: 2000 },
                    },
                  },
                },
              },
              example: { messages: [{ role: "user", content: "¿Qué artistas de rock nacionales hay?" }] },
            },
          },
        ],
        responses: {
          200: {
            description: "Respuesta del asistente.",
            schema: { type: "object", required: ["reply"], properties: { reply: { type: "string" } } },
          },
          400: errors[400],
          429: { description: "Más de 10 pedidos por minuto desde la misma IP. Ver el header `Retry-After`.", schema: ref("Error") },
          503: { description: "El proveedor del LLM no responde o falta la API key.", schema: ref("Error") },
        },
      },
    },
    "/uploads": {
      post: {
        tags: ["uploads"],
        summary: "Subir una imagen a Vercel Blob (admin)",
        description: "JPG, PNG o WEBP de hasta 4 MB. Devuelve la URL pública; en la base solo se guarda esa URL.",
        security: withSession,
        consumes: ["multipart/form-data"],
        parameters: [
          { name: "file", in: "formData", type: "file", required: true, description: "La imagen." },
          { name: "folder", in: "formData", type: "string", enum: ["artists", "events"], default: "artists", description: "Carpeta del store." },
        ],
        responses: {
          201: {
            description: "Imagen subida.",
            schema: { type: "object", required: ["url"], properties: { url: { type: "string", format: "uri" } } },
          },
          400: { description: "Falta el archivo, el formato no es JPG/PNG/WEBP o la carpeta no es válida.", schema: ref("Error") },
          401: errors[401],
          403: errors[403],
          413: { description: "La imagen supera los 4 MB.", schema: ref("Error") },
        },
      },
    },
  },
  definitions: {
    Error: { type: "object", required: ["error"], properties: { error: { type: "string", example: "El artista no existe" } } },
    ValidationError: {
      type: "object",
      properties: {
        error: { type: "string", example: "Datos inválidos" },
        details: {
          type: "array",
          items: {
            type: "object",
            properties: { field: { type: "string", example: "name" }, message: { type: "string", example: "El nombre es obligatorio" } },
          },
        },
      },
    },
    AuthError: {
      type: "object",
      properties: { message: { type: "string" }, code: { type: "string", example: "INVALID_EMAIL_OR_PASSWORD" } },
    },
    Health: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["ok", "error"] },
        db: { type: "string", enum: ["connected", "disconnected"] },
        readyState: { type: "integer", example: 1 },
      },
    },
    User: {
      type: "object",
      properties: {
        id: { type: "string" },
        name: { type: "string" },
        email: { type: "string", format: "email" },
        role: { type: "string", enum: ["user", "admin"] },
        image: { type: "string" },
      },
    },
    AuthResponse: { type: "object", properties: { token: { type: "string" }, user: ref("User") } },
    ArtistInput: {
      type: "object",
      required: ["name", "genre", "debutYear"],
      properties: {
        name: { type: "string", minLength: 2, maxLength: 100, example: "Charly García" },
        genre: { type: "string", enum: [...GENRES], example: "rock" },
        debutYear: { type: "integer", minimum: 1900, description: "No puede ser un año futuro.", example: 1982 },
        international: { type: "boolean", default: false },
        imageUrl: { type: "string", format: "uri" },
      },
    },
    ArtistUpdate: {
      type: "object",
      description: "Los mismos campos que ArtistInput, todos opcionales.",
      properties: {
        name: { type: "string", minLength: 2, maxLength: 100 },
        genre: { type: "string", enum: [...GENRES] },
        debutYear: { type: "integer", minimum: 1900 },
        international: { type: "boolean" },
        imageUrl: { type: "string", format: "uri" },
      },
    },
    Artist: {
      type: "object",
      properties: {
        _id: { type: "string", example: "6b14d7aaf0530e4e524c046b" },
        name: { type: "string" },
        genre: { type: "string", enum: [...GENRES] },
        debutYear: { type: "integer" },
        international: { type: "boolean" },
        imageUrl: { type: "string" },
        active: { type: "boolean" },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
      },
    },
    EventInput: {
      type: "object",
      required: ["name", "date", "ticketPrice", "artist"],
      properties: {
        name: { type: "string", minLength: 2, maxLength: 120, example: "Charly García — Say No More en el Luna Park" },
        date: { type: "string", format: "date-time", description: "Tiene que ser futura.", example: "2027-04-10T21:00:00-03:00" },
        ticketPrice: { type: "number", minimum: 0, example: 52000 },
        soldOut: { type: "boolean", default: false },
        posterUrl: { type: "string", format: "uri" },
        artist: { type: "string", description: "ObjectId de un artista activo.", example: "6b14d7aaf0530e4e524c046b" },
      },
    },
    EventUpdate: {
      type: "object",
      description: "Los mismos campos que EventInput, todos opcionales; la fecha puede ser pasada.",
      properties: {
        name: { type: "string", minLength: 2, maxLength: 120 },
        date: { type: "string", format: "date-time" },
        ticketPrice: { type: "number", minimum: 0 },
        soldOut: { type: "boolean" },
        posterUrl: { type: "string", format: "uri" },
        artist: { type: "string" },
      },
    },
    Event: {
      type: "object",
      properties: {
        _id: { type: "string", example: "6b14d7aaf0530e4e524c0470" },
        name: { type: "string" },
        date: { type: "string", format: "date-time" },
        ticketPrice: { type: "number" },
        soldOut: { type: "boolean" },
        posterUrl: { type: "string" },
        artist: {
          type: "object",
          description: "Artista populado.",
          properties: { _id: { type: "string" }, name: { type: "string" }, genre: { type: "string", enum: [...GENRES] }, imageUrl: { type: "string" } },
        },
        active: { type: "boolean" },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
      },
    },
    EventPage: {
      type: "object",
      properties: {
        data: { type: "array", items: ref("Event") },
        page: { type: "integer", example: 1 },
        limit: { type: "integer", example: 10 },
        total: { type: "integer", example: 11 },
        totalPages: { type: "integer", example: 2 },
      },
    },
    ArtistPage: {
      type: "object",
      properties: {
        data: { type: "array", items: ref("Artist") },
        page: { type: "integer", example: 1 },
        limit: { type: "integer", example: 10 },
        total: { type: "integer", example: 10 },
        totalPages: { type: "integer", example: 1 },
      },
    },
  },
};
