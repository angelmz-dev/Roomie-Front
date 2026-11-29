import {
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactElement,
} from "react";
import { useNavigate } from "react-router-dom";
import { ApiClientError } from "../../../lib/api-error";
import { useAuth } from "../hooks/useAuth";
import { register as registerUser } from "../services/auth.service";

type AuthMode = "login" | "register";

interface AuthFormState {
  fullName: string;
  email: string;
  password: string;
}

type AuthFormField = keyof AuthFormState;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_FULL_NAME_LENGTH = 3;
const MIN_REGISTER_PASSWORD_LENGTH = 8;
const MAX_BCRYPT_PASSWORD_BYTES = 72;

const PRODUCT_PILLARS = [
  {
    title: "Preferencias de convivencia",
    description: "Define tu presupuesto mensual, zonas en Querétaro y hábitos.",
  },
  {
    title: "Descubrimiento compatible",
    description: "Explora perfiles reales alineados a tus criterios.",
  },
  {
    title: "Matches recíprocos y chat privado",
    description: "Conversa en tiempo real únicamente con interés mutuo.",
  },
] as const;

const isAuthFormField = (name: string): name is AuthFormField =>
  name === "fullName" || name === "email" || name === "password";

export default function AuthPage(): ReactElement {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>("login");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [form, setForm] = useState<AuthFormState>({
    fullName: "",
    email: "",
    password: "",
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const submittingRef = useRef<boolean>(false);

  const isRegister = mode === "register";

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    if (!isAuthFormField(name)) return;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleToggleMode = (): void => {
    if (isSubmitting) return;
    setErrorMessage(null);
    if (!isRegister) {
      setSuccessMessage(null);
    }
    setMode(isRegister ? "login" : "register");
  };

  const validateForm = (): string | null => {
    const trimmedEmail = form.email.trim();
    const trimmedFullName = form.fullName.trim();

    if (isRegister && trimmedFullName.length < MIN_FULL_NAME_LENGTH) {
      return "El nombre completo debe contener al menos 3 caracteres.";
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return "Formato de correo electrónico inválido.";
    }

    if (form.password.length === 0) {
      return "La contraseña es obligatoria.";
    }

    if (isRegister) {
      if (form.password.length < MIN_REGISTER_PASSWORD_LENGTH) {
        return "La contraseña debe contener al menos 8 caracteres.";
      }

      const passwordByteLength = new TextEncoder().encode(form.password).length;
      if (passwordByteLength > MAX_BCRYPT_PASSWORD_BYTES) {
        return "La contraseña excede la longitud máxima permitida (72 bytes).";
      }
    }

    return null;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();

    if (submittingRef.current || isSubmitting) {
      return;
    }

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      setSuccessMessage(null);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const trimmedEmail = form.email.trim();

      if (isRegister) {
        const response = await registerUser({
          fullName: form.fullName.trim(),
          email: trimmedEmail,
          password: form.password,
        });

        setSuccessMessage(
          response.message ??
            "Cuenta creada exitosamente. Inicia sesión para continuar.",
        );
        setForm({
          fullName: "",
          email: trimmedEmail,
          password: "",
        });
        setShowPassword(false);
        setMode("login");
      } else {
        await login({
          email: trimmedEmail,
          password: form.password,
        });

        navigate("/app", { replace: true });
      }
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage(
          isRegister
            ? "No se pudo completar el registro. Intenta nuevamente."
            : "No se pudo iniciar sesión. Intenta nuevamente.",
        );
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex font-sans bg-[#FBF9F5]">
      {/* Panel de marca — visible desde md hacia arriba */}
      <aside className="hidden md:flex md:w-2/5 lg:w-1/2 bg-[#1F2A2E] text-[#FBF9F5] flex-col justify-between p-10 lg:p-16 relative overflow-hidden">
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#C17A4D]" />
          <span className="text-lg font-semibold tracking-tight">
            Roomie-Match
          </span>
        </div>

        <div className="relative z-10 max-w-md">
          <p className="text-3xl lg:text-4xl font-light leading-snug text-[#FBF9F5]/95">
            Encuentra al roomie compatible para compartir vivienda en Querétaro.
          </p>
          <p className="mt-4 text-sm text-[#FBF9F5]/65 leading-relaxed">
            Conecta con personas reales según presupuesto, zonas y hábitos de
            convivencia.
          </p>

          {/* Tarjeta informativa de funcionalidades reales del producto */}
          <ul
            aria-label="Cómo funciona Roomie-Match"
            className="mt-8 rounded-2xl border border-[#FBF9F5]/12 bg-[#FBF9F5]/6 p-5 space-y-4"
          >
            {PRODUCT_PILLARS.map((pillar) => (
              <li key={pillar.title} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#C17A4D]"
                />
                <div>
                  <p className="text-sm font-medium text-[#FBF9F5]">
                    {pillar.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#FBF9F5]/65 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 text-xs text-[#FBF9F5]/45">
          © {new Date().getFullYear()} Roomie-Match. Todos los derechos
          reservados.
        </div>
      </aside>

      {/* Panel de formulario */}
      <main className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          {/* Logo visible solo en mobile */}
          <div className="flex md:hidden items-center gap-2 mb-10">
            <div className="w-7 h-7 rounded-full bg-[#C17A4D]" />
            <span className="text-base font-semibold tracking-tight text-[#1C2321]">
              Roomie-Match
            </span>
          </div>

          <h1 className="text-2xl font-semibold text-[#1C2321]">
            {isRegister ? "Crea tu cuenta" : "Bienvenido de nuevo"}
          </h1>
          <p className="mt-1.5 text-sm text-[#74716A]">
            {isRegister
              ? "Regístrate para configurar tu perfil de convivencia."
              : "Ingresa para revisar tus matches y conversaciones."}
          </p>

          {successMessage && (
            <div
              role="status"
              className="mt-6 rounded-lg border border-[#1F2A2E]/20 bg-[#1F2A2E]/5 px-3.5 py-2.5 text-xs text-[#1F2A2E]"
            >
              {successMessage}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mt-6 rounded-lg border border-[#C17A4D]/40 bg-[#C17A4D]/10 px-3.5 py-2.5 text-xs text-[#8C4D27]"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
            {isRegister && (
              <div>
                <label
                  htmlFor="fullName"
                  className="block text-xs font-medium text-[#1C2321] mb-1.5"
                >
                  Nombre completo
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Tu nombre completo"
                  className="w-full rounded-lg border border-[#E7E2D6] bg-white px-3.5 py-2.5 text-sm text-[#1C2321] placeholder:text-[#A8A296] outline-none transition focus:border-[#C17A4D] focus:ring-2 focus:ring-[#C17A4D]/20 disabled:opacity-60"
                  required
                  minLength={MIN_FULL_NAME_LENGTH}
                  disabled={isSubmitting}
                  autoComplete="name"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-medium text-[#1C2321] mb-1.5"
              >
                Correo electrónico
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="tucorreo@ejemplo.com"
                className="w-full rounded-lg border border-[#E7E2D6] bg-white px-3.5 py-2.5 text-sm text-[#1C2321] placeholder:text-[#A8A296] outline-none transition focus:border-[#C17A4D] focus:ring-2 focus:ring-[#C17A4D]/20 disabled:opacity-60"
                required
                disabled={isSubmitting}
                autoComplete="email"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-medium text-[#1C2321] mb-1.5"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[#E7E2D6] bg-white px-3.5 py-2.5 pr-14 text-sm text-[#1C2321] placeholder:text-[#A8A296] outline-none transition focus:border-[#C17A4D] focus:ring-2 focus:ring-[#C17A4D]/20 disabled:opacity-60"
                  required
                  minLength={
                    isRegister ? MIN_REGISTER_PASSWORD_LENGTH : undefined
                  }
                  disabled={isSubmitting}
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  disabled={isSubmitting}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#74716A] hover:text-[#1C2321] transition focus:outline-none focus:ring-2 focus:ring-[#C17A4D]/30 rounded px-1 disabled:opacity-60"
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                >
                  {showPassword ? "Ocultar" : "Ver"}
                </button>
              </div>
              {isRegister && (
                <p className="mt-1.5 text-[11px] text-[#74716A]">
                  Mínimo 8 caracteres.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="w-full rounded-lg bg-[#C17A4D] py-2.5 text-sm font-medium text-white transition hover:bg-[#A6613A] focus:outline-none focus:ring-2 focus:ring-[#C17A4D]/40 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting
                ? isRegister
                  ? "Registrando..."
                  : "Iniciando sesión..."
                : isRegister
                  ? "Registrarse"
                  : "Iniciar sesión"}
            </button>
          </form>

          {/* Alternar entre iniciar sesión y registrarse */}
          <p className="mt-8 text-center text-sm text-[#74716A]">
            {isRegister ? "¿Ya tienes una cuenta?" : "¿Aún no tienes cuenta?"}{" "}
            <button
              type="button"
              onClick={handleToggleMode}
              disabled={isSubmitting}
              className="font-medium text-[#C17A4D] hover:text-[#A6613A] transition focus:outline-none focus:underline disabled:opacity-60"
            >
              {isRegister ? "Inicia sesión" : "Regístrate"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
