import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ResilientImage } from '../components/ResilientImage';
import { useCamero } from '../context/CameroContext';
import {
  validateBio,
  validateFullName,
  validateImageFile,
  validateUsername,
} from '../lib/validation';

export function ConfiguracionPage() {
  const { user, updateProfile, signOut } = useCamero();

  const [avatarPreview, setAvatarPreview] = useState(user?.avatarUrl ?? '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');

  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setUsername(user.username);
    setBio(user.bio);
    if (!avatarFile) {
      setAvatarPreview(user.avatarUrl);
    }
  }, [user, avatarFile]);

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file, 5);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    setAvatarFile(file);
    setSavedToast(false);

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setAvatarPreview(ev.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nameErr = validateFullName(fullName);
    if (nameErr) {
      setErrorMsg(nameErr);
      return;
    }
    const usernameErr = validateUsername(username);
    if (usernameErr) {
      setErrorMsg(usernameErr);
      return;
    }
    const bioErr = validateBio(bio);
    if (bioErr) {
      setErrorMsg(bioErr);
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setSavedToast(false);

    try {
      await updateProfile({
        fullName,
        username,
        bio,
        avatarFile,
      });
      setAvatarFile(null);
      setSavedToast(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudieron guardar los cambios.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setErrorMsg(null);
    try {
      await signOut();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo cerrar la sesión.'
      );
      setSigningOut(false);
    }
  };

  return (
    <main className="flex-1 w-full max-w-2xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Configuración
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Actualiza la información de tu perfil y gestiona tu sesión en CAMERO.
        </p>
      </div>

      {/* Tarjeta de edición de perfil */}
      <article className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-gutter-lg flex flex-col gap-gutter-lg">
        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          {/* Cambiar fotografía de perfil */}
          <div className="flex flex-col sm:flex-row items-center gap-gutter-md pb-4 border-b border-outline-variant/30">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Cambiar fotografía de perfil"
              className="relative w-20 h-20 rounded-full overflow-hidden ring-2 ring-primary/30 hover:ring-primary transition-all duration-state-change shrink-0 bg-surface-container-low"
            >
              <ResilientImage
                src={avatarPreview}
                alt={`Fotografía actual de ${fullName}`}
                isAvatar
                className="w-full h-full object-cover"
              />
            </button>

            <div className="flex flex-col items-center sm:items-start gap-2 text-center sm:text-left">
              <div>
                <p className="font-title text-title-md text-on-surface">
                  Fotografía de perfil
                </p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Formatos admitidos: JPG, PNG o WebP (máx. 5 MB).
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-surface-container-low text-primary font-label text-label-md border border-outline-variant hover:bg-surface-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  photo_camera
                </span>
                <span>Cambiar fotografía de perfil</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {/* Editar nombre */}
            <label className="flex flex-col gap-1.5 w-full">
              <span className="font-label text-label-md text-on-surface">Nombre</span>
              <input
                type="text"
                name="name"
                required
                maxLength={80}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setSavedToast(false);
                }}
                className="w-full rounded-md border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors duration-state-change"
              />
            </label>

            {/* Editar nombre de usuario */}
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
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setSavedToast(false);
                  }}
                  className="w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-8 pr-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors duration-state-change"
                />
              </div>
            </label>
          </div>

          {/* Editar biografía */}
          <label className="flex flex-col gap-1.5 w-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface">Biografía</span>
              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                {bio.length}/160
              </span>
            </div>
            <textarea
              rows={3}
              name="bio"
              maxLength={160}
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                setSavedToast(false);
              }}
              placeholder="Cuéntale a la comunidad qué te apasiona fotografiar..."
              className="w-full rounded-md border border-outline-variant bg-surface-container-lowest p-3.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none resize-none transition-colors duration-state-change"
            />
          </label>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-md bg-error-container text-on-error-container px-4 py-3 flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                error
              </span>
              <span className="font-body text-body-md">{errorMsg}</span>
            </div>
          )}

          {savedToast && (
            <div className="rounded-md bg-surface-container-low border border-primary/30 px-4 py-3 flex items-center gap-2 text-primary">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                check_circle
              </span>
              <span className="font-body text-body-md">
                Cambios guardados correctamente.
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg shadow-sm hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 transition-colors duration-state-change"
            >
              <span>{saving ? 'Guardando...' : 'Guardar cambios'}</span>
            </button>
          </div>
        </form>
      </article>

      {/* Sección de sesión aislada al final */}
      <article className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-title text-title-lg text-on-surface">Sesión de cuenta</h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Cierra tu sesión actual en este dispositivo.
          </p>
        </div>
        <button
          type="button"
          disabled={signingOut}
          onClick={handleSignOut}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-error-container text-on-error-container font-label text-label-lg hover:bg-error hover:text-on-error disabled:opacity-60 transition-colors duration-state-change shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            logout
          </span>
          <span>{signingOut ? 'Cerrando...' : 'Cerrar sesión'}</span>
        </button>
      </article>
    </main>
  );
}
