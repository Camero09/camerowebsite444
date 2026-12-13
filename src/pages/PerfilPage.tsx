import { useEffect, useState } from 'react';
import { PostDetailModal } from '../components/PostDetailModal';
import { ResilientImage } from '../components/ResilientImage';
import { useCamero } from '../context/CameroContext';
import { fetchProfileSummary } from '../services/cameroService';
import type { PostItem, ProfileSummary } from '../types';

export function PerfilPage() {
  const {
    user,
    viewedProfileId,
    openProfile,
    posts,
    setRoute,
    toggleLike,
    addComment,
    deletePost,
  } = useCamero();

  const targetUserId = viewedProfileId || user?.id || '';
  const isOwnProfile = Boolean(user && targetUserId === user.id);

  const [summary, setSummary] = useState<ProfileSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !targetUserId) return;
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    fetchProfileSummary(targetUserId, user.id)
      .then((res) => {
        if (!cancelled) setSummary(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'No se pudo cargar el perfil.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [targetUserId, user, posts.length]);

  const userPosts = posts.filter((p) => p.userId === targetUserId);
  const selectedPost: PostItem | undefined = posts.find((p) => p.id === selectedPostId);

  if (loading) {
    return (
      <main className="flex-1 w-full max-w-4xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-gutter-lg flex flex-col sm:flex-row items-center gap-gutter-lg animate-pulse">
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-surface-container" />
          <div className="flex-1 flex flex-col gap-3 w-full">
            <div className="h-7 w-48 rounded bg-surface-container" />
            <div className="h-4 w-32 rounded bg-surface-container-low" />
            <div className="h-4 w-3/4 rounded bg-surface-container-low" />
          </div>
        </div>
      </main>
    );
  }

  if (errorMsg || !summary) {
    return (
      <main className="flex-1 w-full max-w-4xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg">
        <div
          role="alert"
          className="rounded-lg bg-error-container text-on-error-container p-6 flex flex-col items-center gap-3 text-center"
        >
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
            error
          </span>
          <p className="font-body text-body-md">
            {errorMsg || 'No encontramos este perfil.'}
          </p>
          {user && (
            <button
              type="button"
              onClick={() => openProfile(user.id)}
              className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md"
            >
              Volver a mi perfil
            </button>
          )}
        </div>
      </main>
    );
  }

  const displayProfile = isOwnProfile && user ? user : summary.profile;

  return (
    <main className="flex-1 w-full max-w-4xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
      {!isOwnProfile && user && (
        <div>
          <button
            type="button"
            onClick={() => openProfile(user.id)}
            className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span>Volver a mi perfil</span>
          </button>
        </div>
      )}

      {/* Cabecera de perfil */}
      <article className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-gutter-lg flex flex-col sm:flex-row items-center sm:items-start gap-gutter-lg">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden ring-4 ring-secondary/25 shrink-0 bg-surface-container-low">
          <ResilientImage
            src={displayProfile.avatarUrl}
            alt={`Fotografía de perfil de ${displayProfile.fullName}`}
            isAvatar
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 flex flex-col items-center sm:items-start text-center sm:text-left gap-3 min-w-0">
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                {displayProfile.fullName}
              </h1>
              <p className="font-mono text-mono-sm text-secondary">
                @{displayProfile.username}
              </p>
            </div>

            {isOwnProfile && (
              <button
                type="button"
                onClick={() => setRoute('configuracion')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-surface-container-low text-on-surface font-label text-label-lg border border-outline-variant hover:bg-surface-container transition-colors duration-state-change shrink-0 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  edit
                </span>
                <span>Editar perfil</span>
              </button>
            )}
          </div>

          <p className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty">
            {displayProfile.bio || 'Sin biografía todavía.'}
          </p>

          {/* Contadores: publicaciones, seguidores, seguidos */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-gutter-lg pt-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-headline text-headline-sm text-on-surface tabular-nums">
                {userPosts.length}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                publicaciones
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-headline text-headline-sm text-on-surface tabular-nums">
                {summary.followersCount.toLocaleString('en-US')}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                seguidores
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-headline text-headline-sm text-on-surface tabular-nums">
                {summary.followingCount.toLocaleString('en-US')}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                seguidos
              </span>
            </div>
          </div>
        </div>
      </article>

      {/* Cuadrícula de publicaciones */}
      <section aria-label="Publicaciones del perfil" className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between border-b border-outline-variant/40 pb-2 gap-4">
          <div className="flex items-center gap-2 pb-1 font-title text-title-md text-primary border-b-2 border-primary -mb-[9px]">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              grid_on
            </span>
            <span>Publicaciones</span>
          </div>
        </div>

        {userPosts.length === 0 ? (
          <div className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-10 text-center flex flex-col items-center gap-3">
            <span
              className="material-symbols-outlined text-[36px] text-on-surface-variant"
              aria-hidden="true"
            >
              photo_camera
            </span>
            <h2 className="font-title text-title-lg text-on-surface">
              Aún no hay publicaciones
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-sm">
              {isOwnProfile
                ? 'Comparte tu primera fotografía para estrenar tu galería.'
                : 'Este usuario todavía no ha compartido publicaciones.'}
            </p>
            {isOwnProfile && (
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
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md">
            {userPosts.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setSelectedPostId(photo.id)}
                className="group relative aspect-square rounded-lg overflow-hidden bg-surface-container-low border border-outline-variant/40 shadow-sm text-left"
              >
                <ResilientImage
                  src={photo.imageUrl}
                  alt={photo.content}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-surface-enter"
                  fallbackLabel={photo.content}
                />
              </button>
            ))}
          </div>
        )}
      </section>

      <PostDetailModal
        post={selectedPost ?? null}
        currentUserId={user?.id}
        onClose={() => setSelectedPostId(null)}
        onToggleLike={toggleLike}
        onAddComment={addComment}
        onDeletePost={deletePost}
        onOpenAuthor={(id) => openProfile(id)}
      />
    </main>
  );
}
