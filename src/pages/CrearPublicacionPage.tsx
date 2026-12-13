import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ResilientImage } from '../components/ResilientImage';
import { useCamero } from '../context/CameroContext';
import { validateImageFile, validatePostContent } from '../lib/validation';

export function CrearPublicacionPage() {
  const { user, createPost, setRoute } = useCamero();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [published, setPublished] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file, 10);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    setSelectedFile(file);
    setPublished(false);

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setPreviewSrc(ev.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg('Selecciona una fotografía antes de publicar.');
      return;
    }
    const contentErr = validatePostContent(content);
    if (contentErr) {
      setErrorMsg(contentErr);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await createPost({
        content,
        file: selectedFile,
      });
      setPublished(true);
      setContent('');
      setSelectedFile(null);
      setPreviewSrc('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Ocurrió un error al publicar.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex-1 w-full max-w-4xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Crear publicación
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Comparte una fotografía y cuenta la historia detrás del momento.
        </p>
      </div>

      <article className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Vista previa de la imagen */}
        <div className="lg:col-span-6 flex flex-col gap-3">
          <span className="font-label text-label-md text-on-surface">
            Vista previa de la imagen
          </span>
          <div className="w-full aspect-[4/3] rounded-lg overflow-hidden bg-surface-container-low border border-outline-variant/50 relative">
            {previewSrc ? (
              <img
                src={previewSrc}
                alt="Vista previa de la fotografía seleccionada"
                className="w-full h-full object-cover"
              />
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-full flex flex-col items-center justify-center gap-2 text-on-surface-variant hover:bg-surface-container transition-colors duration-state-change p-6 text-center"
              >
                <span
                  className="material-symbols-outlined text-[40px] text-primary"
                  aria-hidden="true"
                >
                  add_photo_alternate
                </span>
                <span className="font-title text-title-md text-on-surface">
                  Selecciona una fotografía para publicar
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Se guardará de forma segura en Supabase Storage
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-surface-container-low text-primary font-label text-label-lg border border-outline-variant hover:bg-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                add_photo_alternate
              </span>
              <span>{previewSrc ? 'Cambiar fotografía' : 'Seleccionar fotografía'}</span>
            </button>

            <span className="font-body text-body-sm text-on-surface-variant">
              JPG, PNG o WebP · Máx. 10 MB
            </span>
          </div>
        </div>

        {/* Área para escribir texto y publicar */}
        <form onSubmit={handleSubmit} className="lg:col-span-6 flex flex-col gap-gutter-md">
          {user && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-secondary/30 shrink-0 bg-surface-container-low">
                <ResilientImage
                  src={user.avatarUrl}
                  alt={user.fullName}
                  isAvatar
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <p className="font-title text-title-md text-on-surface">{user.fullName}</p>
                <p className="font-mono text-mono-sm text-on-surface-variant">
                  @{user.username}
                </p>
              </div>
            </div>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">
              Descripción de la publicación
            </span>
            <textarea
              rows={5}
              maxLength={500}
              required
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                setPublished(false);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Escribe qué hay detrás de esta fotografía, añade #etiquetas o cuenta tu experiencia..."
              className="w-full rounded-md border border-outline-variant bg-surface-container-lowest p-3.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none resize-none transition-colors duration-state-change"
            />
            <div className="flex justify-between items-center gap-2">
              <span className="font-body text-body-sm text-on-surface-variant">
                Visible para la comunidad en Inicio y Explorar
              </span>
              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                {content.length}/500
              </span>
            </div>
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

          {published && (
            <div className="rounded-md bg-surface-container-low border border-primary/30 px-4 py-3 flex items-center justify-between gap-2 text-primary">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  check_circle
                </span>
                <span className="font-body text-body-md">
                  ¡Publicación compartida en tu feed!
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRoute('inicio')}
                className="font-label text-label-md underline hover:text-primary-container whitespace-nowrap"
              >
                Ver en Inicio
              </button>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-outline-variant/30">
            <button
              type="button"
              onClick={() => setRoute('inicio')}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-md bg-surface-container-low text-on-surface font-label text-label-lg border border-outline-variant hover:bg-surface-container transition-colors duration-state-change"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg shadow-sm hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                send
              </span>
              <span>{submitting ? 'Publicando...' : 'Publicar'}</span>
            </button>
          </div>
        </form>
      </article>
    </main>
  );
}
