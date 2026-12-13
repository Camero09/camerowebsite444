import { useState, type FormEvent } from 'react';
import { CameroLogoMark } from '../components/CameroLogo';
import { useCamero } from '../context/CameroContext';

export function RegistroPage() {
  const { isConfigured, signUp, setRoute } = useCamero();

  const [fullname, setFullname] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setConfirmationSent(false);

    if (password !== passwordConfirm) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUp({ fullname, username, email, password });
      if (result.needsEmailConfirmation) {
        setConfirmationSent(true);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo completar el registro.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-center p-gutter-md sm:p-gutter-lg lg:p-section">
      <div className="w-full max-w-lg flex flex-col items-center gap-gutter-lg">
        {/* Cabecera de marca */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="flex items-center gap-2.5">
            <CameroLogoMark size="md" />
            <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tracking-tight">
              CAMERO
            </span>
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            Conecta. Comparte. Descubre.
          </p>
        </div>

        {/* Tarjeta de registro */}
        <article className="w-full rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-md text-on-surface">
              Crear tu cuenta
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Únete a la comunidad visual de CAMERO en menos de un minuto.
            </p>
          </header>

          {!isConfigured && (
            <div className="rounded-md bg-surface-container-low border border-primary/30 px-4 py-3 font-body text-body-sm text-on-surface">
              Configura <span className="font-mono text-mono-sm">VITE_SUPABASE_URL</span> y{' '}
              <span className="font-mono text-mono-sm">VITE_SUPABASE_ANON_KEY</span> en tu{' '}
              <span className="font-mono text-mono-sm">.env</span> antes de crear una cuenta.
            </div>
          )}

          {confirmationSent ? (
            <div className="rounded-md bg-surface-container-low border border-primary/30 p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-primary">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  mark_email_read
                </span>
                <h2 className="font-title text-title-md">Revisa tu correo electrónico</h2>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                Enviamos un enlace de confirmación a <span className="font-semibold text-on-surface">{email}</span>.
                Confirma tu cuenta para iniciar sesión en CAMERO.
              </p>
              <button
                type="button"
                onClick={() => setRoute('login')}
                className="self-start px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors duration-state-change"
              >
                Ir a Iniciar sesión
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                {/* Nombre completo */}
                <label className="flex flex-col gap-1.5 w-full">
                  <span className="font-label text-label-md text-on-surface">
                    Nombre completo
                  </span>
                  <input
                    type="text"
                    name="fullname"
                    required
                    maxLength={80}
                    value={fullname}
                    onChange={(e) => setFullname(e.target.value)}
                    placeholder="Ej. Sofía Mendoza"
                    className="w-full rounded-md border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors duration-state-change"
                  />
                </label>

                {/* Nombre de usuario */}
                <label className="flex flex-col gap-1.5 w-full">
                  <span className="font-label text-label-md text-on-surface">
                    Nombre de usuario
                  </span>
                  <div className="relative flex items-center">
                    <span
                      className="font-mono text-mono-sm text-on-surface-variant absolute left-3.5 pointer-events-none"
                      aria-hidden="true"
                    >
                      @
                    </span>
                    <input
                      type="text"
                      name="username"
                      required
                      maxLength={24}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="sofiamendoza"
                      className="w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-8 pr-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors duration-state-change"
                    />
                  </div>
                </label>
              </div>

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
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nombre@correo.com"
                    className="w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-10 pr-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors duration-state-change"
                  />
                </div>
              </label>

              {/* Contraseña */}
              <label className="flex flex-col gap-1.5 w-full">
                <span className="font-label text-label-md text-on-surface">
                  Contraseña
                </span>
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
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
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

              {/* Confirmar contraseña */}
              <label className="flex flex-col gap-1.5 w-full">
                <span className="font-label text-label-md text-on-surface">
                  Confirmar contraseña
                </span>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3.5 pointer-events-none"
                    aria-hidden="true"
                  >
                    verified_user
                  </span>
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    name="password_confirm"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={passwordConfirm}
                    onChange={(e) => setPasswordConfirm(e.target.value)}
                    placeholder="Repite tu contraseña"
                    className="w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-10 pr-11 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors duration-state-change"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label="Mostrar u ocultar confirmación"
                    className="absolute right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {showConfirm ? 'visibility_off' : 'visibility'}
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

              {/* Botón crear cuenta */}
              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-primary text-on-primary font-label text-label-lg shadow-sm hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.99] disabled:opacity-60 transition-colors duration-state-change ease-state-change"
              >
                <span>{submitting ? 'Creando cuenta...' : 'Crear cuenta'}</span>
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-outline-variant/40 flex flex-wrap items-center justify-center gap-1.5 text-center">
            <span className="font-body text-body-md text-on-surface-variant">
              ¿Ya tienes una cuenta?
            </span>
            <button
              type="button"
              onClick={() => setRoute('login')}
              className="font-label text-label-lg text-secondary hover:text-secondary-container transition-colors duration-state-change"
            >
              Inicia sesión
            </button>
          </div>
        </article>
      </div>
    </main>
  );
}
