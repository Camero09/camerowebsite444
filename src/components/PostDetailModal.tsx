import { useEffect, useState, type FormEvent } from 'react';
import { formatRelativeTimeEs } from '../lib/validation';
import type { PostItem } from '../types';
import { ConfirmDeletePostModal } from './ConfirmDeletePostModal';
import { ResilientImage } from './ResilientImage';

interface PostDetailModalProps {
  post: PostItem | null;
  currentUserId?: string;
  onClose: () => void;
  onToggleLike: (postId: string) => Promise<void>;
  onAddComment: (postId: string, content: string) => Promise<void>;
  onDeletePost?: (postId: string) => Promise<void>;
  onOpenAuthor?: (userId: string) => void;
}

export function PostDetailModal({
  post,
  currentUserId,
  onClose,
  onToggleLike,
  onAddComment,
  onDeletePost,
  onOpenAuthor,
}: PostDetailModalProps) {
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (!post) {
      setConfirmingDelete(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmingDelete) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [post, confirmingDelete, onClose]);

  if (!post) return null;

  const isOwner = Boolean(currentUserId && post.userId === currentUserId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onAddComment(post.id, commentText);
      setCommentText('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo enviar el comentario.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Publicación de ${post.authorName}`}
      className="fixed inset-0 z-50 bg-on-surface/70 backdrop-blur-xs flex items-center justify-center p-gutter-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-surface-container-lowest rounded-lg border border-outline-variant/40 shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Imagen */}
        <div className="md:col-span-7 bg-on-surface flex items-center justify-center min-h-[280px] max-h-[55vh] md:max-h-[85vh] overflow-hidden">
          <ResilientImage
            src={post.imageUrl}
            alt={post.content}
            className="w-full h-full object-cover"
            fallbackLabel={post.content}
          />
        </div>

        {/* Detalles y comentarios */}
        <div className="md:col-span-5 flex flex-col justify-between p-gutter-lg gap-4 overflow-y-auto">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline-variant/30">
              <button
                type="button"
                onClick={() => {
                  if (onOpenAuthor) {
                    onClose();
                    onOpenAuthor(post.userId);
                  }
                }}
                className="flex items-center gap-3 min-w-0 text-left hover:opacity-90"
              >
                <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-secondary/30 shrink-0 bg-surface-container-low">
                  <ResilientImage
                    src={post.authorAvatar}
                    alt={post.authorName}
                    isAvatar
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-title text-title-md text-on-surface truncate">
                    {post.authorName}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant truncate">
                    @{post.authorUsername} · {formatRelativeTimeEs(post.createdAt)}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar detalle"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-state-change shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <p className="font-body text-body-md text-on-surface text-pretty">{post.content}</p>

            {post.comments.length > 0 && (
              <div className="flex flex-col gap-2 pt-3 border-t border-outline-variant/30 max-h-52 overflow-y-auto">
                {post.comments.map((c) => (
                  <p key={c.id} className="font-body text-body-sm text-on-surface-variant">
                    <span className="font-semibold text-on-surface">{c.username}</span>{' '}
                    {c.content}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 pt-3 border-t border-outline-variant/30">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onToggleLike(post.id)}
                aria-pressed={post.isLiked}
                className={`inline-flex items-center gap-1.5 transition-colors duration-state-change ${
                  post.isLiked
                    ? 'text-secondary'
                    : 'text-on-surface-variant hover:text-secondary'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[22px] ${
                    post.isLiked ? 'material-symbols-filled' : ''
                  }`}
                  aria-hidden="true"
                >
                  favorite
                </span>
                <span className="font-label text-label-md tabular-nums">
                  {post.likesCount.toLocaleString('en-US')} me gusta
                </span>
              </button>

              {isOwner && onDeletePost && (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-error hover:bg-error-container/40 font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    delete
                  </span>
                  <span>Eliminar publicación</span>
                </button>
              )}
            </div>

            {errorMsg && (
              <p className="font-body text-body-sm text-error">{errorMsg}</p>
            )}

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                maxLength={300}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Añade un comentario..."
                className="flex-1 rounded-full border border-outline-variant/60 bg-surface-container-low px-3.5 py-1.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:border-primary focus-visible:ring-2 focus-visible:ring-primary outline-none"
              />
              <button
                type="submit"
                disabled={submitting || !commentText.trim()}
                className="px-3 py-1.5 rounded-full text-primary font-label text-label-md hover:bg-surface-container-low disabled:opacity-50 transition-colors duration-state-change"
              >
                {submitting ? 'Enviando...' : 'Enviar'}
              </button>
            </form>
          </div>
        </div>
      </div>

      <ConfirmDeletePostModal
        isOpen={confirmingDelete}
        postPreview={post.content}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={async () => {
          if (!onDeletePost) return;
          await onDeletePost(post.id);
          setConfirmingDelete(false);
          onClose();
        }}
      />
    </div>
  );
}
