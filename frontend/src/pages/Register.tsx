import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import PasswordInput from "../components/PasswordInput";
import { z } from "zod";
import { api } from "../app/api";
import { useAppDispatch } from "../app/hooks";
import { authClient } from "../features/auth/authClient";
import GoogleButton from "../features/auth/GoogleButton";

// Mismas reglas que el backend (backend/src/lib/auth.ts), para avisar antes de enviar.
const registerSchema = z.object({
  name: z.string().trim().min(2, "Ingresá tu nombre (al menos 2 caracteres)").max(100, "El nombre es demasiado largo"),
  email: z.string().trim().min(1, "Ingresá tu email").pipe(z.email("Email inválido")),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .max(128, "La contraseña no puede superar los 128 caracteres")
    .regex(/[a-z]/, "La contraseña debe tener al menos una minúscula")
    .regex(/[A-Z]/, "La contraseña debe tener al menos una mayúscula")
    .regex(/[0-9]/, "La contraseña debe tener al menos un número"),
});

type RegisterForm = z.infer<typeof registerSchema>;

const inputClass = "input";
const labelClass = "form-label";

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
    <section className="auth-card">
      <h1 className="page-title text-[clamp(2.5rem,8vw,3.625rem)]">Crear cuenta</h1>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="name" className={labelClass}>Nombre</label>
          <input
            id="name"
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "name-error" : undefined}
            className={inputClass}
            {...register("name")}
          />
          {errors.name && <p id="name-error" className="field-error">{errors.name.message}</p>}
        </div>

        <div className="space-y-1.5">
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
          {errors.email && <p id="email-error" className="field-error">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className={labelClass}>Contraseña</label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : "password-hint"}
            className={inputClass}
            {...register("password")}
          />
          {errors.password ? (
            <p id="password-error" className="field-error">{errors.password.message}</p>
          ) : (
            <p id="password-hint" className="text-sm text-muted">
              Mínimo 8 caracteres, con una mayúscula, una minúscula y un número.
            </p>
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
          {isSubmitting ? "Creando cuenta…" : "Crear cuenta"}
        </button>
      </form>

      <GoogleButton />

      <p className="border-t border-line pt-5 text-sm text-muted">
        ¿Ya tenés cuenta?{" "}
        <Link to="/login" className="text-link font-bold">Ingresá</Link>
      </p>
    </section>
  );
}
