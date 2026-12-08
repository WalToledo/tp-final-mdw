import { zodResolver } from "@hookform/resolvers/zod";
import type { ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useUploadImageMutation } from "../../app/api";
import { apiErrorMessage, useGetArtistsQuery } from "../artists/artistsApi";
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

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // mismo límite que POST /api/uploads

// <input type="datetime-local"> trabaja en hora local sin zona: "YYYY-MM-DDTHH:mm".
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

const inputClass = "input";
const labelClass = "form-label";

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
    setValue,
    clearErrors,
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

  const [uploadImage, { isLoading: uploading }] = useUploadImageMutation();

  // Sube el póster a Vercel Blob y completa el campo con la URL devuelta.
  const onFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) return setError("posterUrl", { message: "La imagen supera los 4 MB" });
    clearErrors("posterUrl");
    try {
      const { url } = await uploadImage({ file, folder: "events" }).unwrap();
      setValue("posterUrl", url, { shouldValidate: true, shouldDirty: true });
    } catch (err) {
      setError("posterUrl", { message: apiErrorMessage(err) });
    }
  };

  const posterUrl = watch("posterUrl");
  const fieldError = (name: FieldName) =>
    errors[name] && <p id={`${name}-error`} className="field-error">{errors[name].message}</p>;
  const aria = (name: FieldName) => ({
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form
      onSubmit={handleSubmit(submit)}
      noValidate
      className="form-panel"
    >
      <h2 className="section-title">{event ? `Editar: ${event.name}` : "Nuevo recital"}</h2>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="min-w-0 space-y-1.5 sm:col-span-2">
          <label htmlFor="name" className={labelClass}>Nombre</label>
          <input id="name" className={inputClass} {...aria("name")} {...register("name")} />
          {fieldError("name")}
        </div>

        <div className="loading-field min-w-0 space-y-1.5">
          <label htmlFor="artist" className={labelClass}>Artista</label>
          <select id="artist" className={inputClass} disabled={loadingArtists} {...aria("artist")} {...register("artist")}>
            <option value="" className="bg-stage">{loadingArtists ? "Cargando…" : "Elegí un artista"}</option>
            {options.map((a) => (
              <option key={a._id} value={a._id} className="bg-stage">{a.name}</option>
            ))}
          </select>
          {fieldError("artist")}
        </div>

        <div className="min-w-0 space-y-1.5">
          <label htmlFor="date" className={labelClass}>Fecha y hora</label>
          <input id="date" type="datetime-local" className={inputClass} {...aria("date")} {...register("date")} />
          {fieldError("date")}
        </div>

        <div className="min-w-0 space-y-1.5">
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

        <label className="form-check self-end">
          <input type="checkbox" className="size-4 shrink-0 accent-neon" {...register("soldOut")} />
          Entradas agotadas
        </label>

        <div className="min-w-0 space-y-1.5 sm:col-span-2">
          <label htmlFor="posterUrl" className={labelClass}>Póster (opcional): subilo o pegá una URL</label>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex">
            <input id="posterUrl" type="url" className={inputClass} {...aria("posterUrl")} {...register("posterUrl")} />
            {posterUrl && !errors.posterUrl && (
              <img src={posterUrl} alt="Vista previa" className="size-11 shrink-0 rounded-control border border-line object-cover" />
            )}
            <label
              className={`btn upload-btn col-span-2 w-fit shrink-0 cursor-pointer ${uploading ? "pointer-events-none opacity-50" : ""}`}
            >
              {uploading ? "Subiendo…" : "Subir póster"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label="Subir póster"
                disabled={uploading}
                onChange={onFileChange}
              />
            </label>
          </div>
          {fieldError("posterUrl")}
        </div>
      </div>

      {errors.root && (
        <p role="alert" className="notice-error">
          {errors.root.message}
        </p>
      )}

      <div className="form-actions">
        <button
          type="button"
          onClick={onCancel}
          className="btn"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting || uploading}
          className="btn btn-primary"
        >
          {isSubmitting ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </form>
  );
}
