import mongoose from "mongoose";
import { env } from "./env.js";

// En Vercel el backend corre como función: cada instancia puede atender muchas invocaciones
// y el módulo puede re-evaluarse. Guardamos la conexión (y la promesa en curso) en globalThis
// para reutilizarla y no abrir una conexión nueva a Atlas en cada request.

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as typeof globalThis & {
  __mongooseCache?: MongooseCache;
};

const cache: MongooseCache = (globalForMongoose.__mongooseCache ??= {
  conn: null,
  promise: null,
});

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    cache.promise = mongoose.connect(env.mongodbUri(), {
      // Falla rápido en lugar de dejar el request colgado si Atlas no responde.
      serverSelectionTimeoutMS: 5000,
    });
  }

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    // Si falla, limpiamos la promesa para que el próximo request vuelva a intentar.
    cache.promise = null;
    throw error;
  }

  return cache.conn;
}
