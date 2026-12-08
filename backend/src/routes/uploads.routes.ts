import { put } from "@vercel/blob";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { env } from "../config/env.js";
import { requireAdmin } from "../middlewares/auth.js";
import { HttpError } from "../utils/httpError.js";

// OPT-IMG: sube una imagen a Vercel Blob y devuelve su URL pública. En Mongo solo se guarda la URL.
// En memoria y no en disco: en Vercel no hay sistema de archivos persistente.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel corta los bodies de más de 4,5 MB.
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) =>
    ALLOWED_TYPES.includes(file.mimetype)
      ? cb(null, true)
      : cb(new HttpError(400, "Formato no permitido: subí una imagen JPG, PNG o WEBP")),
});

const bodySchema = z.object({ folder: z.enum(["artists", "events"]).default("artists") });

export const uploadsRouter = Router();

uploadsRouter.post("/", requireAdmin, upload.single("file"), async (req, res) => {
  if (!req.file) throw new HttpError(400, "Falta el archivo (campo file)");
  const { folder } = bodySchema.parse(req.body ?? {});
  const name = req.file.originalname.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
  const blob = await put(`${folder}/${name}`, req.file.buffer, {
    access: "public",
    addRandomSuffix: true,
    contentType: req.file.mimetype,
    token: env.blobToken(),
  });
  res.status(201).json({ url: blob.url });
});
