import { z } from "zod";

export const GENRES = ["rock", "pop", "electronica", "folklore", "urbano", "jazz", "otro"] as const;

const genre = z.enum(GENRES, { error: `El género debe ser uno de: ${GENRES.join(", ")}` });

export const createArtistSchema = z.object({
  name: z
    .string({ error: "El nombre es obligatorio" })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(100, "El nombre no puede superar los 100 caracteres"),
  genre,
  debutYear: z
    .number({ error: "El año de debut debe ser un número" })
    .int("El año de debut debe ser un número entero")
    .min(1900, "El año de debut no puede ser anterior a 1900")
    .max(new Date().getFullYear(), "El año de debut no puede ser futuro"),
  international: z.boolean({ error: "international debe ser true o false" }).optional(),
  imageUrl: z.url("La imagen debe ser una URL válida").optional(),
});

export const updateArtistSchema = createArtistSchema.partial();

export const listArtistsQuerySchema = z.object({
  genre: genre.optional(),
  q: z.string().trim().optional(),
  includeInactive: z.enum(["true", "false"], { error: "includeInactive debe ser true o false" }).optional(),
  page: z.coerce
    .number({ error: "page debe ser un número" })
    .int("page debe ser un número entero")
    .min(1, "page debe ser 1 o mayor")
    .default(1),
  limit: z.coerce
    .number({ error: "limit debe ser un número" })
    .int("limit debe ser un número entero")
    .min(1, "limit debe ser 1 o mayor")
    .max(50, "limit no puede superar 50")
    .default(10),
});
