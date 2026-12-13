import { useEffect, useState } from 'react';
import { PostDetailModal } from '../components/PostDetailModal';
import { ResilientImage } from '../components/ResilientImage';
import { useCamero } from '../context/CameroContext';
import { searchProfiles } from '../services/cameroService';
import type { ExploreCategory, PostItem, SuggestedProfile } from '../types';

const CATEGORIES: { id: ExploreCategory; label: string; keywords: string[] }[] = [
  { id: 'todo', label: 'Todo', keywords: [] },
  {
    id: 'fotografia',
    label: 'Fotografía',
    keywords: ['fotograf', 'foto', 'cámara', 'camara', 'luz', 'estudio', 'retrato', 'lente'],
  },
  {
    id: 'arquitectura',
    label: 'Arquitectura',
    keywords: ['arquitect', 'edificio', 'museo', 'hormigón', 'hormigon', 'fachada', 'ciudad'],
  },
  {
    id: 'viajes',
    label: 'Viajes',
    keywords: ['viaj', 'costa', 'montaña', 'montana', 'playa', 'alpes', 'paisaje', 'ruta'],
  },
];

function matchesExploreCategory(content: string, category: ExploreCategory): boolean {
  if (category === 'todo') return true;
  const entry = CATEGORIES.find((c) => c.id === category);
  if (!entry) return true;
  const lower = content.toLowerCase();
  return entry.keywords.some((kw) => lower.includes(kw));
}

export function ExplorarPage() {
  const {
    user,
    posts,
    dataLoading,
    searchQuery,
    setSearchQuery,
    setRoute,
    openProfile,
    toggleLike,
    addComment,
    deletePost,
  } = useCamero();

  const [activeCategory, setActiveCategory] = useState<ExploreCategory>('todo');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [matchedUsers, setMatchedUsers] = useState<SuggestedProfile[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  useEffect(() => {
    if (!user || !searchQuery.trim()) {
      setMatchedUsers([]);
      setSearchingUsers(false);
      return;
    }

    let cancelled = false;
    setSearchingUsers(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchProfiles(searchQuery, user.id);
        if (!cancelled) setMatchedUsers(results);
      } catch {
        if (!cancelled) setMatchedUsers([]);
      } finally {
        if (!cancelled) setSearchingUsers(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, user]);

  const filteredPosts = posts
    .filter((item) => {
      const matchesCat = matchesExploreCategory(item.content, activeCategory);
      const matchesQuery =
        !normalizedQuery ||
        item.content.toLowerCase().includes(normalizedQuery) ||
        item.authorUsername.toLowerCase().includes(normalizedQuery) ||
        item.authorName.toLowerCase().includes(normalizedQuery);
      return matchesCat && matchesQuery;
    })
    .sort((a, b) => b.likesCount - a.likesCount);

  const selectedPost: PostItem | undefined = posts.find(
    (item) => item.id === selectedId
  );

  return (
    <main className="flex-1 w-full max-w-5xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
      {/* Título y filtros */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            Explorar
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Publicaciones populares, personas y colecciones visuales de la comunidad.
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Categorías de Explorar"
        >
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat.id)}
                className={
                  isActive
                    ? 'px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-md transition-colors duration-state-change whitespace-nowrap'
                    : 'px-3.5 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors duration-state-change whitespace-nowrap'
                }
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Resultados de búsqueda de usuarios */}
      {normalizedQuery && (
        <section
          aria-label="Personas encontradas"
          className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">
              Personas que coinciden con "{searchQuery.trim()}"
            </h2>
            {searchingUsers && (
              <span className="font-body text-body-sm text-on-surface-variant">
                Buscando...
              </span>
            )}
          </div>

          {!searchingUsers && matchedUsers.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              No se encontraron perfiles con ese nombre o usuario.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {matchedUsers.map((person) => (
                <div
                  key={person.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-md bg-surface-container-low/60 border border-outline-variant/30"
                >
                  <button
                    type="button"
                    onClick={() => openProfile(person.id)}
                    className="flex items-center gap-3 min-w-0 text-left hover:opacity-90"
                  >
                    <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 bg-surface-container-low">
                      <ResilientImage
                        src={person.avatarUrl}
                        alt={person.fullName}
                        isAvatar
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate">
                        {person.fullName}
                      </p>
                      <p className="font-mono text-mono-sm text-on-surface-variant truncate">
                        @{person.username}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openProfile(person.id)}
                    className="px-3 py-1 rounded-md bg-secondary text-on-secondary font-label text-label-md hover:bg-secondary-container shrink-0 whitespace-nowrap"
                  >
                    Ver perfil
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Cuadrícula de fotografías */}
      {dataLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm overflow-hidden animate-pulse"
            >
              <div className="aspect-square bg-surface-container-low" />
              <div className="p-3.5 flex justify-between">
                <div className="h-4 w-28 rounded bg-surface-container" />
                <div className="h-4 w-10 rounded bg-surface-container-low" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm p-10 text-center flex flex-col items-center gap-3">
          <span
            className="material-symbols-outlined text-[36px] text-on-surface-variant"
            aria-hidden="true"
          >
            photo_library
          </span>
          <h2 className="font-title text-title-lg text-on-surface">
            No se encontraron publicaciones
          </h2>
          <p className="font-body text-body-md text-on-surface-variant max-w-sm">
            {posts.length === 0
              ? 'Todavía no hay publicaciones en esta comunidad. Crea la primera fotografía.'
              : 'Prueba cambiando de categoría o limpiando el filtro de búsqueda.'}
          </p>
          {posts.length === 0 ? (
            <button
              type="button"
              onClick={() => setRoute('crear')}
              className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors duration-state-change"
            >
              Crear publicación
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActiveCategory('todo');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-primary-container transition-colors duration-state-change"
            >
              Ver todas las publicaciones
            </button>
          )}
        </div>
      ) : (
        <section
          aria-label="Publicaciones populares"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md"
        >
          {filteredPosts.map((item, idx) => (
            <article
              key={item.id}
              onClick={() => setSelectedId(item.id)}
              className="group cursor-pointer rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-state-change"
            >
              <div className="relative aspect-square bg-surface-container-low overflow-hidden">
                <ResilientImage
                  src={item.imageUrl}
                  alt={item.content}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-surface-enter"
                  fallbackLabel={item.content}
                />
                {idx === 0 && item.likesCount > 0 && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-secondary text-on-secondary font-label text-label-md shadow-sm">
                    Popular
                  </span>
                )}
              </div>

              <div className="p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-title text-title-md text-on-surface truncate">
                    {item.content}
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant truncate">
                    @{item.authorUsername}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLike(item.id);
                  }}
                  aria-label={`Me gusta a la publicación de ${item.authorName}`}
                  aria-pressed={item.isLiked}
                  className="flex items-center gap-1 text-secondary shrink-0 rounded-md px-1.5 py-1 hover:bg-surface-container-low transition-colors duration-state-change"
                >
                  <span
                    className={`material-symbols-outlined text-[18px] ${
                      item.isLiked ? 'material-symbols-filled' : ''
                    }`}
                    aria-hidden="true"
                  >
                    favorite
                  </span>
                  <span className="font-label text-label-md tabular-nums">
                    {item.likesCount.toLocaleString('en-US')}
                  </span>
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      <PostDetailModal
        post={selectedPost ?? null}
        currentUserId={user?.id}
        onClose={() => setSelectedId(null)}
        onToggleLike={toggleLike}
        onAddComment={addComment}
        onDeletePost={deletePost}
        onOpenAuthor={(id) => openProfile(id)}
      />
    </main>
  );
}
