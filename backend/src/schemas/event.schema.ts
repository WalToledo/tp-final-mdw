import { z } from "zod";
import { paginationQuerySchema } from "./pagination.schema.js";

const objectId = (message: string) => z.string({ error: message }).regex(/^[0-9a-f]{24}$/i, message);
const date = z.coerce.date({ error: "La fecha debe ser válida (ISO 8601, por ejemplo 2027-03-20T21:00:00Z)" });

const eventSchema = z.object({
  name: z
    .string({ error: "El nombre es obligatorio" })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(120, "El nombre no puede superar los 120 caracteres"),
  date,
  ticketPrice: z
    .number({ error: "El precio de la entrada debe ser un número" })
    .min(0, "El precio de la entrada no puede ser negativo"),
  soldOut: z.boolean({ error: "soldOut debe ser true o false" }).optional(),
  posterUrl: z.url("El póster debe ser una URL válida").optional(),
  artist: objectId("El artista es obligatorio y debe ser un id válido"),
});

// Solo en el alta la fecha tiene que ser futura; editar un evento pasado está permitido.
export const createEventSchema = eventSchema.extend({
  date: date.refine((d) => d > new Date(), "La fecha del evento debe ser futura"),
});

export const updateEventSchema = eventSchema.partial();

export const listEventsQuerySchema = paginationQuerySchema.extend({
  from: date.optional(),
  to: date.optional(),
  artist: objectId("artist debe ser un id válido").optional(),
  includeInactive: z.enum(["true", "false"], { error: "includeInactive debe ser true o false" }).optional(),
});
