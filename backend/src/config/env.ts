// Lectura centralizada de variables de entorno.
// En local se cargan desde .env (flag --env-file-if-exists); en Vercel, desde el panel del proyecto.
import { HttpError } from "../utils/httpError.js";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new HttpError(500, `Falta la variable de entorno ${name}. Revisá backend/.env.example.`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  isVercel: Boolean(process.env.VERCEL),
  // Se leen de forma diferida para que el servidor pueda arrancar y responder /api/health
  // con un error claro si alguna variable no está configurada.
  mongodbUri: () => required("MONGODB_URI"),
  betterAuthSecret: () => required("BETTER_AUTH_SECRET"),
  betterAuthUrl: () => required("BETTER_AUTH_URL"),
  frontendUrl: () => required("FRONTEND_URL"),
  blobToken: () => required("BLOB_READ_WRITE_TOKEN"),
  // Opcional (OPT-LLM): sin la key, POST /api/agent responde 503.
  googleAiKey: () => process.env.GOOGLE_GENERATIVE_AI_API_KEY || undefined,
  // Opcional (OPT-GOO): sin las dos variables, el login con Google queda deshabilitado.
  google: () => {
    const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
    return clientId && clientSecret ? { clientId, clientSecret } : undefined;
  },
};
