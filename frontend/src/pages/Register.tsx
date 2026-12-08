import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { api } from "../app/api";
import { useAppDispatch } from "../app/hooks";
import { authClient } from "../features/auth/authClient";

// Mismas reglas que Better Auth (contraseña de 8 a 128 caracteres), para avisar antes de enviar.
const registerSchema = z.object({
  name: z.string().trim().min(2, "Ingresá tu nombre (al menos 2 caracteres)").max(100, "El nombre es demasiado largo"),
  email: z.string().trim().min(1, "Ingresá tu email").pipe(z.email("Email inválido")),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .max(128, "La contraseña no puede superar los 128 caracteres"),
});

type RegisterForm = z.infer<typeof registerSchema>;

const inputClass =
  "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-neon focus:ring-2 focus:ring-neon/30";
const labelClass = "block text-xs font-medium uppercase tracking-widest text-zinc-400";

// Registro (RQ-FE-2): la cuenta nueva queda con rol user (defaultRole del plugin admin) y con la sesión iniciada.
export default function Register() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterForm) => {
    const { error } = await authClient.signUp.email(values);
    if (error) {
      setError("root", {
        message:
          error.code === "USER_ALREADY_EXISTS" || error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
            ? "Ya existe una cuenta con ese email"
            : (error.message ?? "No se pudo crear la cuenta. Probá de nuevo."),
      });
      return;
    }
    dispatch(api.util.invalidateTags(["Session"]));
    navigate("/");
  };

  return (
    <section className="mx-auto max-w-sm space-y-6 rounded-2xl border border-white/10 bg-white/[0.03] p-8">
      <h1 className="font-display text-5xl uppercase">Crear cuenta</h1>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="name" className={labelClass}>Nombre</label>
          <input
            id="name"
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "name-error" : undefined}
            className={inputClass}
            {...register("name")}
          />
          {errors.name && <p id="name-error" className="text-sm text-red-400">{errors.name.message}</p>}
        </div>

        <div className="space-y-1">
          <label htmlFor="email" className={labelClass}>Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputClass}
            {...register("email")}
          />
          {errors.email && <p id="email-error" className="text-sm text-red-400">{errors.email.message}</p>}
        </div>

        <div className="space-y-1">
          <label htmlFor="password" className={labelClass}>Contraseña</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
            className={inputClass}
            {...register("password")}
          />
          {errors.password && (
            <p id="password-error" className="text-sm text-red-400">{errors.password.message}</p>
          )}
        </div>

        {errors.root && (
          <p role="alert" className="rounded-md border border-red-900 bg-red-950 px-3 py-2 text-sm text-red-300">
            {errors.root.message}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-full bg-neon px-3 py-2.5 font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgb(255_46_136/0.4)] transition hover:brightness-110 disabled:opacity-50"
        >
          {isSubmitting ? "Creando cuenta…" : "Crear cuenta"}
        </button>
      </form>

      <p className="text-sm text-zinc-400">
        ¿Ya tenés cuenta?{" "}
        <Link to="/login" className="text-amber hover:underline">Ingresá</Link>
      </p>
    </section>
  );
}
