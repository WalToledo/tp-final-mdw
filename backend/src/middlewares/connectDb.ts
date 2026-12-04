import type { NextFunction, Request, Response } from "express";
import { connectDB } from "../config/db.js";

// Asegura la conexión a MongoDB antes de llegar a los controladores.
// Gracias al caché de config/db.ts, solo el primer request de cada instancia paga la conexión.
export async function ensureDbConnection(_req: Request, _res: Response, next: NextFunction) {
  await connectDB();
  next();
}
