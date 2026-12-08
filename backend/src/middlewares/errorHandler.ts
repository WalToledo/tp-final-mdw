import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import multer from "multer";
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

  // Subidas (OPT-IMG): archivo de más de 4 MB → 413; otros problemas del multipart → 400.
  if (err instanceof multer.MulterError) {
    return err.code === "LIMIT_FILE_SIZE"
      ? res.status(413).json({ error: "La imagen supera los 4 MB" })
      : res.status(400).json({ error: `Subida inválida: ${err.message}` });
  }

  // express.json(): JSON mal formado → 400; cuerpo demasiado grande → 413.
  const bodyError = (err as { type?: string }).type;
  if (bodyError === "entity.parse.failed") return res.status(400).json({ error: "El cuerpo no es un JSON válido" });
  if (bodyError === "entity.too.large") return res.status(413).json({ error: "El cuerpo del pedido es demasiado grande" });

  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
  }

  console.error(err);
  return res.status(500).json({ error: "Error interno del servidor" });
}
