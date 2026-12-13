import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ConfirmDeletePostModal } from '../components/ConfirmDeletePostModal';
import { PostDetailModal } from '../components/PostDetailModal';
import { ResilientImage } from '../components/ResilientImage';
import { useCamero } from '../context/CameroContext';
import { formatRelativeTimeEs, validateComment } from '../lib/validation';
import type { PostItem } from '../types';

export function InicioPage() {
  const {
    user,
    posts,
    suggestions,
    dataLoading,
    dataError,
    refreshFeed,
    searchQuery,
    setSearchQuery,
    setRoute,
    openProfile,
    toggleLike,
    addComment,
    deletePost,
    showToast,
  } = useCamero();

  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentSubmitting, setCommentSubmitting] = useState<Record<string, boolean>>({});
  const [commentErrors, setCommentErrors] = useState<Record<string, string | null>>({});
  const [postToDelete, setPostToDelete] = useState<PostItem | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const commentInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!openMenuId) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-post-menu-container]')) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredPosts = normalizedQuery
    ? posts.filter(
        (p) =>
          p.authorName.toLowerCase().includes(normalizedQuery) ||
          p.authorUsername.toLowerCase().includes(normalizedQuery) ||
          p.content.toLowerCase().includes(normalizedQuery)
      )
    : posts;

  const selectedPost: PostItem | undefined = posts.find((p) => p.id === selectedPostId);

  const handleCommentSubmit = async (postId: string, e: FormEvent) => {
    e.preventDefault();
    const draft = commentDrafts[postId] || '';
    const err = validateComment(draft);
    if (err) {
      setCommentErrors((prev) => ({ ...prev, [postId]: err }));
      return;
    }

    setCommentSubmitting((prev) => ({ ...prev, [postId]: true }));
    setCommentErrors((prev) => ({ ...prev, [postId]: null }));
    try {
      await addComment(postId, draft);
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    } catch (error) {
      setCommentErrors((prev) => ({
        ...prev,
        [postId]:
          error instanceof Error ? error.message : 'No se pudo publicar el comentario.',
      }));
    } finally {
      setCommentSubmitting((prev) => ({ ...prev, [postId]: false }));
    }
  };

  const handleConfirmDelete = async () => {
    if (!postToDelete) return;
    await deletePost(postToDelete.id);
    setPostToDelete(null);
  };

  const handleShare = async (post: PostItem) => {
    const shareText = `${post.authorName} (@${post.authorUsername}) en CAMERO: "${post.content}"`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
    } catch {
      // Ignore clipboard permission errors
    }
    showToast('Enlace de publicación copiado');
  };

  return (
    <main className="flex-1 w-full max-w-5xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
      {/* Feed central de publicaciones */}
      <section
        aria-label="Feed de publicaciones"
        className="lg:col-span-8 flex flex-col gap-gutter-lg max-w-xl w-full mx-auto"
      >
        {dataError && (
          <div
            role="alert"
            className="rounded-lg bg-error-container text-on-error-container px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                error
              </span>
              <span className="font-body text-body-md">{dataError}</span>
            </div>
            <button
              type="button"
              onClick={() => refreshFeed()}
              className="font-label text-label-md underline shrink-0"
            >
              Reintentar
            </button>
          </div>
        )}

        {dataLoading ? (
          <div className="flex flex-col gap-gutter-lg">
            {[1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm overflow-hidden animate-pulse"
              >
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="w-10 h-10 rounded-full bg-surface-container" />
                  <div className="flex flex-col gap-1.5 flex-1">
                    <div className="h-3.5 w-32 rounded bg-surface-container" />
                    <div className="h-3 w-24 rounded bg-surface-container-low" />
                  </div>
                </div>
                <div className="w-full aspect-[4/3] bg-surface-container-low" />
                <div className="p-4 flex flex-col gap-2">
                  <div className="h-3.5 w-3/4 rounded bg-surface-container" />
                  <div className="h-3.5 w-1/2 rounded bg-surface-container-low" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-8 text-center flex flex-col items-center gap-3">
            <span
              className="material-symbols-outlined text-[36px] text-on-surface-variant"
              aria-hidden="true"
            >
              {normalizedQuery ? 'search_off' : 'photo_camera'}
            </span>
            <h2 className="font-title text-title-lg text-on-surface">
              {normalizedQuery
                ? 'Sin resultados en el feed'
                : 'Aún no hay publicaciones'}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-sm">
              {normalizedQuery
                ? `No encontramos publicaciones que coincidan con "${searchQuery}".`
                : 'Sé la primera persona en compartir una fotografía con la comunidad de CAMERO.'}
            </p>
            {normalizedQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors duration-state-change"
              >
                Limpiar búsqueda
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setRoute('crear')}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors duration-state-change"
              >
                Crear publicación
              </button>
            )}
          </div>
        ) : (
          filteredPosts.map((post) => {
            const isOwn = user?.id === post.userId;
            return (
              <article
                key={post.id}
                className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm overflow-hidden"
              >
                <header className="flex items-center justify-between px-4 py-3 relative">
                  <button
                    type="button"
                    onClick={() => openProfile(post.userId)}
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
                      <h2 className="font-title text-title-md text-on-surface truncate">
                        {post.authorName}
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">
                        {formatRelativeTimeEs(post.createdAt)}
                      </p>
                    </div>
                  </button>

                  <div className="relative" data-post-menu-container>
                    <button
                      type="button"
                      aria-label="Opciones de publicación"
                      aria-expanded={openMenuId === post.id}
                      onClick={() =>
                        setOpenMenuId((cur) => (cur === post.id ? null : post.id))
                      }
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-state-change"
                    >
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        more_horiz
                      </span>
                    </button>

                    {openMenuId === post.id && (
                      <div
                        role="menu"
                        className="absolute right-0 mt-1 w-48 rounded-md bg-surface-container-lowest border border-outline-variant/60 shadow-md py-1 z-20"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setSelectedPostId(post.id);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3.5 py-2 text-left font-body text-body-sm text-on-surface hover:bg-surface-container-low flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            open_in_full
                          </span>
                          <span>Ver detalle</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            handleShare(post);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3.5 py-2 text-left font-body text-body-sm text-on-surface hover:bg-surface-container-low flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            link
                          </span>
                          <span>Copiar enlace</span>
                        </button>
                        {isOwn && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              setPostToDelete(post);
                            }}
                            className="w-full px-3.5 py-2 text-left font-body text-body-sm text-error hover:bg-error-container/40 flex items-center gap-2"
                          >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                              delete
                            </span>
                            <span>Eliminar publicación</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </header>

                <button
                  type="button"
                  onClick={() => setSelectedPostId(post.id)}
                  className="w-full aspect-[4/3] bg-surface-container-low overflow-hidden block text-left"
                >
                  <ResilientImage
                    src={post.imageUrl}
                    alt={post.content}
                    className="w-full h-full object-cover hover:scale-[1.01] transition-transform duration-surface-enter"
                    fallbackLabel={post.content}
                  />
                </button>

                <div className="p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => toggleLike(post.id)}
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
                          {post.likesCount}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => commentInputRefs.current[post.id]?.focus()}
                        aria-label="Comentar publicación"
                        className="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors duration-state-change"
                      >
                        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                          chat_bubble
                        </span>
                        <span className="font-label text-label-md tabular-nums">
                          {post.comments.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShare(post)}
                        aria-label="Compartir"
                        className="inline-flex items-center text-on-surface-variant hover:text-primary transition-colors duration-state-change"
                      >
                        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                          share
                        </span>
                      </button>
                    </div>
                  </div>

                  <p className="font-body text-body-md text-on-surface text-pretty">
                    <button
                      type="button"
                      onClick={() => openProfile(post.userId)}
                      className="font-semibold hover:underline mr-1"
                    >
                      {post.authorName}
                    </button>
                    {post.content}
                  </p>

                  {post.comments.length > 0 && (
                    <div className="flex flex-col gap-1.5 pt-2 border-t border-outline-variant/30">
                      {post.comments.map((comment) => (
                        <p
                          key={comment.id}
                          className="font-body text-body-sm text-on-surface-variant"
                        >
                          <button
                            type="button"
                            onClick={() => openProfile(comment.userId)}
                            className="font-semibold text-on-surface hover:underline mr-1"
                          >
                            {comment.username}
                          </button>
                          {comment.content}
                        </p>
                      ))}
                    </div>
                  )}

                  {commentErrors[post.id] && (
                    <p className="font-body text-body-sm text-error">
                      {commentErrors[post.id]}
                    </p>
                  )}

                  <form
                    onSubmit={(e) => handleCommentSubmit(post.id, e)}
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      ref={(el) => {
                        commentInputRefs.current[post.id] = el;
                      }}
                      type="text"
                      maxLength={300}
                      value={commentDrafts[post.id] || ''}
                      onChange={(e) => {
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }));
                        if (commentErrors[post.id]) {
                          setCommentErrors((prev) => ({ ...prev, [post.id]: null }));
                        }
                      }}
                      placeholder="Añade un comentario..."
                      className="flex-1 rounded-full border border-outline-variant/60 bg-surface-container-low px-3.5 py-1.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:border-primary focus-visible:ring-2 focus-visible:ring-primary outline-none"
                    />
                    <button
                      type="submit"
                      disabled={Boolean(commentSubmitting[post.id])}
                      className="px-3 py-1.5 rounded-full text-primary font-label text-label-md hover:bg-surface-container-low disabled:opacity-50 transition-colors duration-state-change"
                    >
                      {commentSubmitting[post.id] ? 'Enviando...' : 'Enviar'}
                    </button>
                  </form>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Panel lateral derecho: Sugerencias de usuarios */}
      <aside
        aria-label="Sugerencias de usuarios"
        className="lg:col-span-4 flex flex-col gap-gutter-md lg:sticky lg:top-20"
      >
        <article className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-5 flex flex-col gap-4">
          <header className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">
              Sugerencias para ti
            </h2>
            <button
              type="button"
              onClick={() => setRoute('explorar')}
              className="font-label text-label-md text-primary hover:underline"
            >
              Ver todo
            </button>
          </header>

          {suggestions.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              Cuando se unan más personas a CAMERO aparecerán aquí.
            </p>
          ) : (
            <div className="flex flex-col gap-3.5">
              {suggestions.map((sug) => (
                <div key={sug.id} className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => openProfile(sug.id)}
                    className="flex items-center gap-3 min-w-0 text-left hover:opacity-90"
                  >
                    <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 bg-surface-container-low">
                      <ResilientImage
                        src={sug.avatarUrl}
                        alt={sug.fullName}
                        isAvatar
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate">
                        {sug.fullName}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant truncate">
                        @{sug.username}
                        {sug.bio ? ` · ${sug.bio}` : ''}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openProfile(sug.id)}
                    className="px-3.5 py-1.5 rounded-md bg-secondary text-on-secondary font-label text-label-md hover:bg-secondary-container transition-colors duration-state-change shrink-0 whitespace-nowrap"
                  >
                    Ver perfil
                  </button>
                </div>
              ))}
            </div>
          )}
        </article>

        <p className="font-body text-body-sm text-on-surface-variant px-1">
          CAMERO · Conecta. Comparte. Descubre. © 2026
        </p>
      </aside>

      <PostDetailModal
        post={selectedPost ?? null}
        currentUserId={user?.id}
        onClose={() => setSelectedPostId(null)}
        onToggleLike={toggleLike}
        onAddComment={addComment}
        onDeletePost={deletePost}
        onOpenAuthor={(id) => openProfile(id)}
      />

      <ConfirmDeletePostModal
        isOpen={Boolean(postToDelete)}
        postPreview={postToDelete?.content}
        onCancel={() => setPostToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </main>
  );
}
