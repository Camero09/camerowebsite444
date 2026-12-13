import { useState, type FormEvent } from 'react';
import { CameroLogoMark } from '../components/CameroLogo';
import { ResilientImage } from '../components/ResilientImage';
import { useCamero } from '../context/CameroContext';

const HERO_GALLERY = [
  {
    src: 'https://lh3.googleusercontent.com/aida/ALJJyrB3VwfsLYl5msOPZ5uZofcyL9CBHo3Py9dj-6EBLFqFiIGEk0_L3a39Nlo-w9qhtXmJ6-MmpzMLL2GzgcmGvbzoXjdEiK2L5ZxPfDE3pcx7uwu8T102J7V2HjblkGKC0cNdCbbIlLmRUaG5NCBuyBYZi872dKAUr0Rm_eBju90hX7M9hcY9y-9Y3g31x5-JnNdEB3Apnf3RCzc_B2xDYD5_csTgVleIIsf1-sJ-E3CK_m8',
    alt: 'Fotografía de café y cuaderno',
  },
  {
    src: 'https://lh3.googleusercontent.com/aida/ALJJyrDBjUebNrLpkEtQyAGzrFWujltOthunN5c-CozZUigZix6rowAPZ_wnMsorR3FXDKOS3Jtr7T3GpS-7D7Prz6z_obn2X8Y9wQAtcLS5M8fdCrl-Nf3rymlP_U-CS8K3TwNBfl6LnVY6gNT6cZIkJUn54AJZyhw6JcKJBVLFFy8raDm5aFeFael0BAHYAh7C0dj_THgagomvIzjBESCcapN-Hq9S0HILzs0Px_C2YG-6I2CwPiW0CyZazElK',
    alt: 'Arquitectura moderna bajo cielo azul',
  },
  {
    src: 'https://lh3.googleusercontent.com/aida/ALJJyrBj15rgPocUFqrdL0Ana59r9yY2iTxhla19JQtBlVB4kl-m3NO56QSiqrMroyFdoJNFU8khIyBFatZ26WdjgwmxgRZITDm_ipJZ1L3NLul-A5ARivL-RMs9bEYJp6vGsnSjkrjJz5YMiahMGd4ZPkx3YbNvg-SEahtNgMb1bYi0QqWBafby78qd7MEjAVblbwzHn0yLltGdX-FfIgFPY6acSU3B8haAuqS4W9mR_PdPV8VWnfJLnw',
    alt: 'Costa mediterránea soleada',
  },
];

export function LoginPage() {
  const { isConfigured, signIn, sendPasswordReset, setRoute } = useCamero();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recoveryMsg, setRecoveryMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setRecoveryMsg(null);

    try {
      await signIn(email, password);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo iniciar sesión.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setRecoveryMsg(null);
    try {
      await sendPasswordReset(email);
      setRecoveryMsg(
        `Enviamos un enlace de recuperación a ${email.trim()}. Revisa tu bandeja de entrada.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Ingresa tu correo electrónico primero para recuperar tu contraseña.'
      );
    }
  };

  return (
    <main className="min-h-screen bg-surface text-on-surface flex flex-col lg:flex-row items-center justify-center p-gutter-md sm:p-gutter-lg lg:p-section gap-gutter-xl">
      {/* Columna izquierda: Identidad visual de CAMERO */}
      <section className="w-full max-w-md lg:max-w-lg flex flex-col items-center lg:items-start text-center lg:text-left gap-gutter-lg">
        <div className="flex items-center gap-3">
          <CameroLogoMark size="lg" />
          <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tracking-tight">
            CAMERO
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
            Conecta. Comparte. Descubre.
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
            Un espacio visual luminoso para compartir tus fotografías, descubrir talento creativo y conectar con personas que ven el mundo como tú.
          </p>
        </div>

        <div className="hidden sm:grid grid-cols-3 gap-3 w-full max-w-md pt-2">
          {HERO_GALLERY.map((item) => (
            <div
              key={item.alt}
              className="rounded-lg overflow-hidden aspect-square bg-surface-container-low border border-outline-variant/40 shadow-sm"
            >
              <ResilientImage
                src={item.src}
                alt={item.alt}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Columna derecha: Tarjeta de inicio de sesión */}
      <section className="w-full max-w-md">
        <article className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-md text-on-surface">
              Iniciar sesión
            </h2>
            <p className="font-body text-body-md text-on-surface-variant text-balance">
              Ingresa a tu cuenta de CAMERO para ver las novedades de tu red.
            </p>
          </header>

          {!isConfigured && (
            <div className="rounded-md bg-surface-container-low border border-primary/30 px-4 py-3 font-body text-body-sm text-on-surface flex items-start gap-2.5">
              <span
                className="material-symbols-outlined text-[20px] text-primary shrink-0 mt-0.5"
                aria-hidden="true"
              >
                info
              </span>
              <div>
                <p className="font-semibold text-on-surface">
                  Configura Supabase para comenzar
                </p>
                <p className="text-on-surface-variant mt-0.5">
                  Agrega <span className="font-mono text-mono-sm">VITE_SUPABASE_URL</span> y{' '}
                  <span className="font-mono text-mono-sm">VITE_SUPABASE_ANON_KEY</span> en tu
                  archivo <span className="font-mono text-mono-sm">.env</span> y ejecuta{' '}
                  <span className="font-mono text-mono-sm">supabase/schema.sql</span>.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            {/* Correo electrónico */}
            <label className="flex flex-col gap-1.5 w-full">
              <span className="font-label text-label-md text-on-surface">
                Correo electrónico
              </span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                >
                  mail
                </span>
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  placeholder="nombre@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-10 pr-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors duration-state-change"
                />
              </div>
            </label>

            {/* Contraseña */}
            <label className="flex flex-col gap-1.5 w-full">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-on-surface">
                  Contraseña
                </span>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="font-label text-label-md text-secondary hover:text-secondary-container transition-colors duration-state-change"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                >
                  lock
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-10 pr-11 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors duration-state-change"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Mostrar u ocultar contraseña"
                  className="absolute right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </label>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-md bg-error-container text-on-error-container px-3.5 py-2.5 font-body text-body-sm"
              >
                {errorMsg}
              </div>
            )}

            {recoveryMsg && (
              <div className="rounded-md bg-surface-container-low border border-secondary/30 px-3.5 py-2.5 font-body text-body-sm text-on-surface">
                {recoveryMsg}
              </div>
            )}

            {/* Botón iniciar sesión */}
            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-primary text-on-primary font-label text-label-lg shadow-sm hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.99] disabled:opacity-60 transition-colors duration-state-change ease-state-change"
            >
              <span>{submitting ? 'Iniciando sesión...' : 'Iniciar sesión'}</span>
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </form>

          <div className="pt-4 border-t border-outline-variant/40 flex flex-wrap items-center justify-center gap-1.5 text-center">
            <span className="font-body text-body-md text-on-surface-variant">
              ¿Aún no tienes una cuenta?
            </span>
            <button
              type="button"
              onClick={() => setRoute('registro')}
              className="font-label text-label-lg text-secondary hover:text-secondary-container transition-colors duration-state-change"
            >
              Regístrate gratis
            </button>
          </div>
        </article>
      </section>
    </main>
  );
}
