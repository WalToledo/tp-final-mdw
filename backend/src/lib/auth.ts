import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin } from "better-auth/plugins";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { env } from "../config/env.js";

// Contraseña segura: mínimo 8 caracteres (lo controla Better Auth), una minúscula, una mayúscula y un número.
// Se valida en el backend porque el cliente se puede saltear; el registro del frontend repite estas reglas.
export function passwordProblem(password: string): string | undefined {
  if (!/[a-z]/.test(password)) return "La contraseña debe tener al menos una minúscula";
  if (!/[A-Z]/.test(password)) return "La contraseña debe tener al menos una mayúscula";
  if (!/[0-9]/.test(password)) return "La contraseña debe tener al menos un número";
}

const PASSWORD_PATHS = new Set(["/sign-up/email", "/change-password", "/reset-password", "/admin/create-user", "/admin/set-user-password"]);

function createAuth() {
  // Reutiliza el MongoClient de la conexión cacheada de Mongoose: una sola conexión por instancia.
  const client = mongoose.connection.getClient();
  const google = env.google();
  return betterAuth({
    // Sin transacciones: un Mongo standalone (local) no las soporta, solo los replica sets como Atlas.
    database: mongodbAdapter(client.db(), { client, transaction: false }),
    secret: env.betterAuthSecret(),
    baseURL: env.betterAuthUrl(),
    trustedOrigins: [env.frontendUrl()],
    emailAndPassword: { enabled: true },
    // Los usuarios nuevos que entran con Google reciben el rol por defecto del plugin admin (user).
    socialProviders: google ? { google: { ...google, prompt: "select_account" } } : {},
    plugins: [admin({ defaultRole: "user" })],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (!PASSWORD_PATHS.has(ctx.path)) return;
        const password = ctx.body?.password ?? ctx.body?.newPassword;
        const problem = typeof password === "string" ? passwordProblem(password) : undefined;
        if (problem) throw new APIError("BAD_REQUEST", { message: problem });
      }),
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

let auth: Auth | undefined;

// Better Auth necesita la base conectada, y la conexión es asíncrona: se crea en el primer uso.
export async function getAuth(): Promise<Auth> {
  await connectDB();
  return (auth ??= createAuth());
}
