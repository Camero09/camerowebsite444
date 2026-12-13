import { useEffect, useState } from 'react';

interface ConfirmDeletePostModalProps {
  isOpen: boolean;
  postPreview?: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeletePostModal({
  isOpen,
  postPreview,
  onCancel,
  onConfirm,
}: ConfirmDeletePostModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setDeleting(false);
      setErrorMsg(null);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, deleting, onCancel]);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (deleting) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await onConfirm();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo eliminar la publicación.'
      );
      setDeleting(false);
    }
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      aria-describedby="confirm-delete-desc"
      className="fixed inset-0 z-[60] bg-on-surface/70 backdrop-blur-xs flex items-center justify-center p-gutter-md"
      onClick={() => {
        if (!deleting) onCancel();
      }}
    >
      <div
        className="w-full max-w-md rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-xl p-gutter-lg flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              delete_forever
            </span>
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <h2
              id="confirm-delete-title"
              className="font-title text-title-lg text-on-surface"
            >
              ¿Eliminar publicación?
            </h2>
            <p
              id="confirm-delete-desc"
              className="font-body text-body-md text-on-surface-variant text-pretty"
            >
              Esta acción eliminará la fotografía, los me gusta y los comentarios asociados de forma permanente.
            </p>
            {postPreview && (
              <p className="font-body text-body-sm text-on-surface-variant italic truncate pt-1">
                "{postPreview}"
              </p>
            )}
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-md bg-error-container text-on-error-container px-3.5 py-2.5 flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              error
            </span>
            <span className="font-body text-body-sm">{errorMsg}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-outline-variant/30">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="px-4 py-2 rounded-md bg-surface-container-low text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container disabled:opacity-50 transition-colors duration-state-change"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-error text-on-error font-label text-label-md hover:opacity-90 disabled:opacity-60 transition-opacity duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              delete
            </span>
            <span>{deleting ? 'Eliminando...' : 'Eliminar publicación'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
