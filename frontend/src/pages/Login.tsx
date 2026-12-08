import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router";
import { z } from "zod";
import { api } from "../app/api";
import { useAppDispatch } from "../app/hooks";
import { authClient } from "../features/auth/authClient";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Ingresá tu email").pipe(z.email("Email inválido")),
  password: z.string().min(1, "Ingresá tu contraseña"),
});

type LoginForm = z.infer<typeof loginSchema>;

const inputClass =
  "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-neon focus:ring-2 focus:ring-neon/30";

export default function Login() {
  const navigate = useNavigate();
  // Si llegó redirigido desde una ruta privada, vuelve ahí después de ingresar.
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";
  const dispatch = useAppDispatch();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginForm) => {
    const { error } = await authClient.signIn.email(values);
    if (error) {
      setError("root", {
        message:
          error.code === "INVALID_EMAIL_OR_PASSWORD"
            ? "Email o contraseña incorrectos"
            : (error.message ?? "No se pudo iniciar sesión. Probá de nuevo."),
      });
      return;
    }
    dispatch(api.util.invalidateTags(["Session"]));
    navigate(from, { replace: true });
  };

  return (
    <section className="mx-auto max-w-sm space-y-6 rounded-2xl border border-white/10 bg-white/[0.03] p-8">
      <h1 className="font-display text-5xl uppercase">Ingresar</h1>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="email" className="block text-xs font-medium uppercase tracking-widest text-zinc-400">Email</label>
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
          <label htmlFor="password" className="block text-xs font-medium uppercase tracking-widest text-zinc-400">Contraseña</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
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
          {isSubmitting ? "Ingresando…" : "Ingresar"}
        </button>
      </form>

      <p className="text-sm text-zinc-400">
        ¿No tenés cuenta?{" "}
        <Link to="/register" className="text-amber hover:underline">Registrate</Link>
      </p>
    </section>
  );
}
