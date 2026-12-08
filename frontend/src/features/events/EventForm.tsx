import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useGetArtistsQuery } from "../artists/artistsApi";
import type { Event, EventInput } from "./eventsApi";

// Mismas reglas que backend/src/schemas/event.schema.ts. La fecha futura solo se exige en el alta.
const makeSchema = (isEdit: boolean) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(2, "El nombre debe tener al menos 2 caracteres")
      .max(120, "El nombre no puede superar los 120 caracteres"),
    date: z
      .string()
      .min(1, "Elegí la fecha y hora")
      .refine((d) => isEdit || new Date(d) > new Date(), "La fecha del evento debe ser futura"),
    ticketPrice: z
      .number({ error: "El precio debe ser un número" })
      .min(0, "El precio de la entrada no puede ser negativo"),
    soldOut: z.boolean(),
    posterUrl: z.union([z.literal(""), z.url("El póster debe ser una URL válida")]),
    artist: z.string().min(1, "Elegí un artista"),
  });

type FormValues = z.infer<ReturnType<typeof makeSchema>>;
type FieldName = keyof FormValues;

// <input type="datetime-local"> trabaja en hora local sin zona: "YYYY-MM-DDTHH:mm".
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

const inputClass =
  "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-neon focus:ring-2 focus:ring-neon/30";
const labelClass = "block text-xs font-medium uppercase tracking-widest text-zinc-400";

type Props = {
  event?: Event;
  onSubmit: (values: Partial<EventInput>) => Promise<unknown>;
  onCancel: () => void;
};

export default function EventForm({ event, onSubmit, onCancel }: Props) {
  // Solo artistas activos: el backend rechaza eventos con artista inactivo.
  // shortcut: el selector trae hasta 50 artistas (el máximo de la API); con más, pasar a un buscador.
  const { data: artistsPage, isLoading: loadingArtists } = useGetArtistsQuery({ limit: 50 });
  const artists = artistsPage?.data ?? [];
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(makeSchema(!!event)),
    defaultValues: {
      name: event?.name ?? "",
      date: event ? toLocalInput(event.date) : "",
      ticketPrice: event?.ticketPrice ?? 0,
      soldOut: event?.soldOut ?? false,
      posterUrl: event?.posterUrl ?? "",
      artist: event?.artist._id ?? "",
    },
  });

  // Si el artista del evento fue dado de baja, igual se muestra en el selector para no perderlo.
  const options =
    event && !artists.some((a) => a._id === event.artist._id)
      ? [...artists, { ...event.artist, name: `${event.artist.name} (inactivo)` }]
      : artists;

  const submit = async ({ posterUrl, date, artist, ...rest }: FormValues) => {
    try {
      await onSubmit({
        ...rest,
        date: new Date(date).toISOString(),
        // shortcut: vaciar la URL al editar no borra el póster guardado (el backend no acepta ""); se resuelve con OPT-IMG.
        posterUrl: posterUrl || undefined,
        // Al editar se manda solo si cambió, así un evento cuyo artista se dio de baja se puede seguir editando.
        ...(artist !== event?.artist._id && { artist }),
      });
    } catch (err) {
      // 400 del backend: { error, details: [{ field, message }] } → error debajo de cada campo.
      const data = (err as { data?: { error?: string; details?: { field: string; message: string }[] } }).data;
      data?.details?.forEach((d) => setError(d.field as FieldName, { message: d.message }));
      if (!data?.details?.length) setError("root", { message: data?.error ?? "No se pudo guardar el evento" });
    }
  };

  const posterUrl = watch("posterUrl");
  const fieldError = (name: FieldName) =>
    errors[name] && <p id={`${name}-error`} className="text-sm text-red-400">{errors[name].message}</p>;
  const aria = (name: FieldName) => ({
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form
      onSubmit={handleSubmit(submit)}
      noValidate
      className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6"
    >
      <h2 className="font-display text-3xl uppercase">{event ? `Editar: ${event.name}` : "Nuevo recital"}</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="name" className={labelClass}>Nombre</label>
          <input id="name" className={inputClass} {...aria("name")} {...register("name")} />
          {fieldError("name")}
        </div>

        <div className="space-y-1">
          <label htmlFor="artist" className={labelClass}>Artista</label>
          <select id="artist" className={inputClass} disabled={loadingArtists} {...aria("artist")} {...register("artist")}>
            <option value="" className="bg-stage">{loadingArtists ? "Cargando…" : "Elegí un artista"}</option>
            {options.map((a) => (
              <option key={a._id} value={a._id} className="bg-stage">{a.name}</option>
            ))}
          </select>
          {fieldError("artist")}
        </div>

        <div className="space-y-1">
          <label htmlFor="date" className={labelClass}>Fecha y hora</label>
          <input id="date" type="datetime-local" className={`${inputClass} [color-scheme:dark]`} {...aria("date")} {...register("date")} />
          {fieldError("date")}
        </div>

        <div className="space-y-1">
          <label htmlFor="ticketPrice" className={labelClass}>Precio de la entrada ($)</label>
          <input
            id="ticketPrice"
            type="number"
            min={0}
            className={inputClass}
            {...aria("ticketPrice")}
            {...register("ticketPrice", { valueAsNumber: true })}
          />
          {fieldError("ticketPrice")}
        </div>

        <label className="flex items-center gap-2 self-end pb-3 text-sm text-zinc-300">
          <input type="checkbox" className="h-4 w-4 accent-neon" {...register("soldOut")} />
          Entradas agotadas
        </label>

        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="posterUrl" className={labelClass}>URL del póster (opcional)</label>
          <div className="flex items-center gap-3">
            <input id="posterUrl" type="url" className={inputClass} {...aria("posterUrl")} {...register("posterUrl")} />
            {posterUrl && !errors.posterUrl && (
              <img src={posterUrl} alt="Vista previa" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
            )}
          </div>
          {fieldError("posterUrl")}
        </div>
      </div>

      {errors.root && (
        <p role="alert" className="rounded-md border border-red-900 bg-red-950 px-3 py-2 text-sm text-red-300">
          {errors.root.message}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-white/20 px-4 py-2 text-sm uppercase tracking-widest text-zinc-300 hover:border-white"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-full bg-neon px-5 py-2 text-sm font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgb(255_46_136/0.4)] hover:brightness-110 disabled:opacity-50"
        >
          {isSubmitting ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </form>
  );
}
