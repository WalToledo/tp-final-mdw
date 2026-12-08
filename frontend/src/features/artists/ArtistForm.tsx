import { zodResolver } from "@hookform/resolvers/zod";
import type { ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useUploadImageMutation } from "../../app/api";
import { type Artist, type ArtistInput, GENRES, apiErrorMessage } from "./artistsApi";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // mismo límite que POST /api/uploads

// Mismas reglas que backend/src/schemas/artist.schema.ts.
const artistFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(100, "El nombre no puede superar los 100 caracteres"),
  genre: z.enum(GENRES, { error: "Elegí un género" }),
  debutYear: z
    .number({ error: "El año de debut debe ser un número" })
    .int("El año de debut debe ser un número entero")
    .min(1900, "El año de debut no puede ser anterior a 1900")
    .max(new Date().getFullYear(), "El año de debut no puede ser futuro"),
  international: z.boolean(),
  imageUrl: z.union([z.literal(""), z.url("La imagen debe ser una URL válida")]),
});

type FormValues = z.infer<typeof artistFormSchema>;
type FieldName = keyof FormValues;

const inputClass =
  "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-neon focus:ring-2 focus:ring-neon/30";
const labelClass = "block text-xs font-medium uppercase tracking-widest text-zinc-400";

type Props = {
  artist?: Artist;
  onSubmit: (values: ArtistInput) => Promise<unknown>;
  onCancel: () => void;
};

export default function ArtistForm({ artist, onSubmit, onCancel }: Props) {
  const {
    register,
    handleSubmit,
    setError,
    watch,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(artistFormSchema),
    defaultValues: {
      name: artist?.name ?? "",
      genre: artist?.genre ?? "rock",
      debutYear: artist?.debutYear ?? new Date().getFullYear(),
      international: artist?.international ?? false,
      imageUrl: artist?.imageUrl ?? "",
    },
  });

  const submit = async ({ imageUrl, ...rest }: FormValues) => {
    try {
      // shortcut: vaciar la URL al editar no borra la imagen guardada (el backend no acepta ""); se resuelve con OPT-IMG.
      await onSubmit({ ...rest, imageUrl: imageUrl || undefined });
    } catch (err) {
      // 400 del backend: { error, details: [{ field, message }] } → error debajo de cada campo.
      const data = (err as { data?: { error?: string; details?: { field: string; message: string }[] } }).data;
      data?.details?.forEach((d) => setError(d.field as FieldName, { message: d.message }));
      if (!data?.details?.length) setError("root", { message: data?.error ?? "No se pudo guardar el artista" });
    }
  };

  const [uploadImage, { isLoading: uploading }] = useUploadImageMutation();

  // Sube el archivo a Vercel Blob y completa el campo con la URL devuelta.
  const onFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) return setError("imageUrl", { message: "La imagen supera los 4 MB" });
    clearErrors("imageUrl");
    try {
      const { url } = await uploadImage({ file, folder: "artists" }).unwrap();
      setValue("imageUrl", url, { shouldValidate: true, shouldDirty: true });
    } catch (err) {
      setError("imageUrl", { message: apiErrorMessage(err) });
    }
  };

  const imageUrl = watch("imageUrl");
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
      <h2 className="font-display text-3xl uppercase">{artist ? `Editar: ${artist.name}` : "Nuevo artista"}</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="name" className={labelClass}>Nombre</label>
          <input id="name" className={inputClass} {...aria("name")} {...register("name")} />
          {fieldError("name")}
        </div>

        <div className="space-y-1">
          <label htmlFor="genre" className={labelClass}>Género</label>
          <select id="genre" className={inputClass} {...aria("genre")} {...register("genre")}>
            {GENRES.map((g) => (
              <option key={g} value={g} className="bg-stage">{g}</option>
            ))}
          </select>
          {fieldError("genre")}
        </div>

        <div className="space-y-1">
          <label htmlFor="debutYear" className={labelClass}>Año de debut</label>
          <input
            id="debutYear"
            type="number"
            className={inputClass}
            {...aria("debutYear")}
            {...register("debutYear", { valueAsNumber: true })}
          />
          {fieldError("debutYear")}
        </div>

        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="imageUrl" className={labelClass}>Imagen (opcional): subila o pegá una URL</label>
          <div className="flex items-center gap-3">
            <input id="imageUrl" type="url" className={inputClass} {...aria("imageUrl")} {...register("imageUrl")} />
            {imageUrl && !errors.imageUrl && (
              <img src={imageUrl} alt="Vista previa" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
            )}
            <label
              className={`shrink-0 cursor-pointer rounded-full border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-zinc-300 hover:border-neon ${uploading ? "pointer-events-none opacity-50" : ""}`}
            >
              {uploading ? "Subiendo…" : "Subir imagen"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label="Subir imagen"
                disabled={uploading}
                onChange={onFileChange}
              />
            </label>
          </div>
          {fieldError("imageUrl")}
        </div>

        <label className="flex items-center gap-2 text-sm text-zinc-300">
          <input type="checkbox" className="h-4 w-4 accent-neon" {...register("international")} />
          Artista internacional
        </label>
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
          disabled={isSubmitting || uploading}
          className="rounded-full bg-neon px-5 py-2 text-sm font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgb(255_46_136/0.4)] hover:brightness-110 disabled:opacity-50"
        >
          {isSubmitting ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </form>
  );
}
