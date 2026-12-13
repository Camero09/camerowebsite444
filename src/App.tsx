import { useEffect } from 'react';
import { AppLayout } from './components/AppLayout';
import { CameroLogoMark } from './components/CameroLogo';
import { CameroProvider, useCamero } from './context/CameroContext';
import { ConfiguracionPage } from './pages/ConfiguracionPage';
import { CrearPublicacionPage } from './pages/CrearPublicacionPage';
import { ExplorarPage } from './pages/ExplorarPage';
import { InicioPage } from './pages/InicioPage';
import { LoginPage } from './pages/LoginPage';
import { PerfilPage } from './pages/PerfilPage';
import { RegistroPage } from './pages/RegistroPage';
import type { AppRoute } from './types';

const ROUTE_TITLES: Record<AppRoute, string> = {
  inicio: 'Inicio — CAMERO',
  explorar: 'Explorar — CAMERO',
  crear: 'Crear publicación — CAMERO',
  perfil: 'Mi perfil — CAMERO',
  configuracion: 'Configuración — CAMERO',
  login: 'Iniciar sesión — CAMERO',
  registro: 'Registro — CAMERO',
};

function CameroRouter() {
  const { authLoading, session, route } = useCamero();

  useEffect(() => {
    document.title = ROUTE_TITLES[route];
  }, [route]);

  if (authLoading) {
    return (
      <main className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-center gap-4 p-6">
        <CameroLogoMark size="lg" />
        <p className="font-title text-title-md text-on-surface-variant">
          Cargando tu sesión en CAMERO...
        </p>
      </main>
    );
  }

  // Protección de páginas privadas: si no hay sesión, solo Login o Registro
  if (!session) {
    return route === 'registro' ? <RegistroPage /> : <LoginPage />;
  }

  return (
    <AppLayout>
      {route === 'explorar' ? (
        <ExplorarPage />
      ) : route === 'crear' ? (
        <CrearPublicacionPage />
      ) : route === 'perfil' ? (
        <PerfilPage />
      ) : route === 'configuracion' ? (
        <ConfiguracionPage />
      ) : (
        <InicioPage />
      )}
    </AppLayout>
  );
}

export default function App() {
  return (
    <CameroProvider>
      <CameroRouter />
    </CameroProvider>
  );
}
