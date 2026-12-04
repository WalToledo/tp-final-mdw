import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { HttpError } from "../utils/httpError.js";

// Ruta inexistente dentro de /api → 404 con mensaje claro.
export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(new HttpError(404, `No existe la ruta ${req.method} ${req.originalUrl}`));
}

// Manejador central de errores. Express 5 reenvía aquí también los errores de funciones async.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  // Datos de entrada inválidos (Zod) → 400 con un mensaje por campo.
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Datos inválidos",
      details: err.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  // :id con formato inválido → 400 (en vez de un 500 de Mongoose).
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: `Identificador inválido: ${String(err.value)}` });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
  }

  console.error(err);
  return res.status(500).json({ error: "Error interno del servidor" });
}
