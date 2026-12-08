import { z } from "zod";

// ?page=&limit= compartido por los listados paginados (artists y events).
export const paginationQuerySchema = z.object({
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
