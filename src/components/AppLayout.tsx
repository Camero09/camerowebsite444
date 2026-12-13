import { type ReactNode } from 'react';
import { useCamero } from '../context/CameroContext';
import type { AppRoute } from '../types';
import { CameroLogoMark } from './CameroLogo';
import { ResilientImage } from './ResilientImage';

interface AppLayoutProps {
  children: ReactNode;
}

const NAV_ITEMS: { route: AppRoute; label: string; icon: string }[] = [
  { route: 'inicio', label: 'Inicio', icon: 'home' },
  { route: 'explorar', label: 'Explorar', icon: 'explore' },
  { route: 'crear', label: 'Crear publicación', icon: 'add_box' },
  { route: 'perfil', label: 'Mi perfil', icon: 'person' },
  { route: 'configuracion', label: 'Configuración', icon: 'settings' },
];

export function AppLayout({ children }: AppLayoutProps) {
  const {
    route,
    setRoute,
    openProfile,
    user,
    searchQuery,
    setSearchQuery,
    toastMessage,
  } = useCamero();

  const searchPlaceholder =
    route === 'explorar'
      ? 'Buscar usuarios, fotografía, diseño...'
      : 'Buscar personas, etiquetas o lugares...';

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-surface text-on-surface">
      {/* Barra lateral izquierda */}
      <aside className="hidden md:flex md:w-64 flex-col justify-between min-h-screen bg-surface-container-lowest border-r border-outline-variant/40 px-gutter-md py-gutter-lg sticky top-0 self-start shrink-0">
        <div className="flex flex-col gap-gutter-xl">
          {/* Logotipo CAMERO */}
          <button
            type="button"
            onClick={() => setRoute('inicio')}
            className="flex items-center gap-3 px-2 text-left rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <CameroLogoMark size="md" />
            <div className="flex flex-col">
              <span className="font-display text-headline-sm text-on-surface leading-none whitespace-nowrap">
                CAMERO
              </span>
              <span className="font-label text-label-md text-secondary whitespace-nowrap">
                Conecta. Comparte.
              </span>
            </div>
          </button>

          {/* Menú de navegación */}
          <nav aria-label="Navegación principal" className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => setRoute(item.route)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-md font-label text-label-lg transition-colors duration-state-change text-left whitespace-nowrap ${
                    isActive
                      ? 'bg-surface-container-low text-primary'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[22px] ${
                      isActive ? 'material-symbols-filled' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Perfil activo */}
        {user && (
          <button
            type="button"
            onClick={() => openProfile(user.id)}
            className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-surface-container-low transition-colors duration-state-change text-left w-full"
          >
            <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-secondary/30 shrink-0 bg-surface-container-low">
              <ResilientImage
                src={user.avatarUrl}
                alt={user.fullName}
                isAvatar
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="font-title text-title-md text-on-surface truncate">
                {user.fullName}
              </p>
              <p className="font-mono text-mono-sm text-on-surface-variant truncate">
                @{user.username}
              </p>
            </div>
          </button>
        )}
      </aside>

      {/* Contenedor principal */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* Barra superior de búsqueda */}
        <header className="sticky top-0 z-20 bg-surface-container-lowest border-b border-outline-variant/40 px-gutter-md sm:px-gutter-lg py-3 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setRoute('inicio')}
            className="md:hidden flex items-center gap-2 shrink-0"
          >
            <CameroLogoMark size="sm" showDot={false} />
            <span className="font-display text-title-lg text-on-surface">CAMERO</span>
          </button>

          <label className="flex-1 max-w-md">
            <span className="sr-only font-label text-label-md">Buscar en CAMERO</span>
            <div className="relative flex items-center">
              <span
                className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim() && route !== 'inicio' && route !== 'explorar') {
                    setRoute('explorar');
                  }
                }}
                placeholder={searchPlaceholder}
                className="w-full rounded-full border border-outline-variant bg-surface-container-low pl-10 pr-4 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors duration-state-change"
              />
            </div>
          </label>

          <div className="flex items-center gap-2 shrink-0">
            {route === 'crear' && user ? (
              <button
                type="button"
                onClick={() => openProfile(user.id)}
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface font-label text-label-md hover:bg-surface-container transition-colors duration-state-change whitespace-nowrap shrink-0"
              >
                <div className="w-6 h-6 rounded-full overflow-hidden shrink-0">
                  <ResilientImage
                    src={user.avatarUrl}
                    alt={user.fullName}
                    isAvatar
                    className="w-full h-full object-cover"
                  />
                </div>
                <span>@{user.username}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setRoute('crear')}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md shadow-sm hover:bg-primary-container transition-colors duration-state-change whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  add
                </span>
                <span>Nueva publicación</span>
              </button>
            )}
          </div>
        </header>

        {children}
      </div>

      {/* Notificación flotante */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 rounded-md bg-inverse-surface text-inverse-on-surface px-4 py-3 shadow-lg flex items-center gap-2.5 border border-outline-variant/20"
        >
          <span className="material-symbols-outlined text-[20px] text-inverse-primary" aria-hidden="true">
            check_circle
          </span>
          <span className="font-body text-body-md">{toastMessage}</span>
        </div>
      )}

      {/* Navegación inferior móvil */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-container-lowest border-t border-outline-variant/40 flex items-center justify-around py-2 px-gutter-sm"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => setRoute(item.route)}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`p-2 transition-colors duration-state-change ${
                isActive ? 'text-primary' : 'text-on-surface-variant'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[24px] ${
                  isActive ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
