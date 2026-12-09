import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import PasswordInput from "../components/PasswordInput";
import { z } from "zod";
import { api } from "../app/api";
import { useAppDispatch } from "../app/hooks";
import { authClient } from "../features/auth/authClient";
import GoogleButton from "../features/auth/GoogleButton";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Ingresá tu email").pipe(z.email("Email inválido")),
  password: z.string().min(1, "Ingresá tu contraseña"),
});

type LoginForm = z.infer<typeof loginSchema>;

const inputClass = "input";

export default function Login() {
  const navigate = useNavigate();
  // Si llegó redirigido desde una ruta privada, vuelve ahí después de ingresar.
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";
  const dispatch = useAppDispatch();
  // Better Auth vuelve a /login?error=<código> cuando falla el ingreso con Google.
  const googleError = useSearchParams()[0].get("error");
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
    <section className="auth-card">
      <h1 className="page-title text-[clamp(2.5rem,8vw,3.625rem)]">Ingresar</h1>

      {googleError && (
        <p role="alert" className="notice-error">
          {googleError === "account_not_linked"
            ? "Este email ya está registrado con contraseña. Ingresá con tu email y contraseña."
            : `No se pudo ingresar con Google (${googleError}). Probá de nuevo o usá tu email.`}
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="email" className="form-label">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputClass}
            {...register("email")}
          />
          {errors.email && <p id="email-error" className="field-error">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="form-label">Contraseña</label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
            className={inputClass}
            {...register("password")}
          />
          {errors.password && (
            <p id="password-error" className="field-error">{errors.password.message}</p>
          )}
        </div>

        {errors.root && (
          <p role="alert" className="notice-error">
            {errors.root.message}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary mt-1 w-full"
        >
          {isSubmitting ? "Ingresando…" : "Ingresar"}
        </button>
      </form>

      <GoogleButton callbackPath={from} />

      <p className="border-t border-line pt-5 text-sm text-muted">
        ¿No tenés cuenta?{" "}
        <Link to="/register" className="text-link font-bold">Registrate</Link>
      </p>
    </section>
  );
}
