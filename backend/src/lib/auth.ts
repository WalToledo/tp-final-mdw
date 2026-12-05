import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { env } from "../config/env.js";

function createAuth() {
  // Reutiliza el MongoClient de la conexión cacheada de Mongoose: una sola conexión por instancia.
  const client = mongoose.connection.getClient();
  return betterAuth({
    database: mongodbAdapter(client.db(), { client }),
    secret: env.betterAuthSecret(),
    baseURL: env.betterAuthUrl(),
    trustedOrigins: [env.frontendUrl()],
    emailAndPassword: { enabled: true },
    plugins: [admin({ defaultRole: "user" })],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let auth: Auth | undefined;

// Better Auth necesita la base conectada, y la conexión es asíncrona: se crea en el primer uso.
export async function getAuth(): Promise<Auth> {
  await connectDB();
  return (auth ??= createAuth());
}
