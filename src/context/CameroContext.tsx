import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, requireSupabase, supabase } from '../lib/supabase';
import {
  normalizeUsername,
  validateEmail,
  validateFullName,
  validatePassword,
  validateUsername,
} from '../lib/validation';
import {
  addCommentToPost,
  createNewPost,
  deleteOwnPost,
  fetchAllPosts,
  fetchSuggestedProfiles,
  getOrCreateProfile,
  togglePostLike,
  updateUserProfile,
} from '../services/cameroService';
import type {
  AppRoute,
  PostItem,
  SuggestedProfile,
  UserProfile,
} from '../types';

interface RegisterInput {
  fullname: string;
  username: string;
  email: string;
  password: string;
}

interface CreatePostInput {
  content: string;
  file: File;
}

interface CameroContextValue {
  isConfigured: boolean;
  authLoading: boolean;
  dataLoading: boolean;
  dataError: string | null;
  session: Session | null;
  user: UserProfile | null;
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  viewedProfileId: string | null;
  openProfile: (profileId?: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  posts: PostItem[];
  suggestions: SuggestedProfile[];
  refreshFeed: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: RegisterInput) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  createPost: (input: CreatePostInput) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  toggleLike: (postId: string) => Promise<void>;
  addComment: (postId: string, content: string) => Promise<void>;
  updateProfile: (updates: {
    fullName: string;
    username: string;
    bio: string;
    avatarFile?: File | null;
  }) => Promise<void>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const PRIVATE_ROUTES: AppRoute[] = [
  'inicio',
  'explorar',
  'crear',
  'perfil',
  'configuracion',
];

const CameroContext = createContext<CameroContextValue | null>(null);

export function CameroProvider({ children }: { children: ReactNode }) {
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [route, setRouteState] = useState<AppRoute>('login');
  const [viewedProfileId, setViewedProfileId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestedProfile[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const loadWorkspaceData = useCallback(async (userId: string) => {
    setDataLoading(true);
    setDataError(null);
    try {
      const [fetchedPosts, fetchedSuggestions] = await Promise.all([
        fetchAllPosts(userId),
        fetchSuggestedProfiles(userId),
      ]);
      setPosts(fetchedPosts);
      setSuggestions(fetchedSuggestions);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Error al cargar los datos de CAMERO.'
      );
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let isMounted = true;

    const handleSession = async (nextSession: Session | null) => {
      if (!isMounted) return;
      setSession(nextSession);

      if (!nextSession?.user) {
        setUser(null);
        setPosts([]);
        setSuggestions([]);
        setViewedProfileId(null);
        setRouteState((prev) => (prev === 'registro' ? 'registro' : 'login'));
        setAuthLoading(false);
        return;
      }

      try {
        const meta = nextSession.user.user_metadata as
          | { full_name?: string; username?: string }
          | undefined;
        const profile = await getOrCreateProfile({
          userId: nextSession.user.id,
          email: nextSession.user.email,
          fullName: meta?.full_name,
          username: meta?.username,
        });
        if (!isMounted) return;
        setUser(profile);
        setRouteState((prev) =>
          prev === 'login' || prev === 'registro' ? 'inicio' : prev
        );
        await loadWorkspaceData(nextSession.user.id);
      } catch (err) {
        if (!isMounted) return;
        setDataError(
          err instanceof Error ? err.message : 'No se pudo inicializar tu sesión.'
        );
      } finally {
        if (isMounted) setAuthLoading(false);
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      handleSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      handleSession(nextSession);
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadWorkspaceData]);

  // Protección estricta de rutas privadas
  const setRoute = useCallback(
    (nextRoute: AppRoute) => {
      if (!session && PRIVATE_ROUTES.includes(nextRoute)) {
        setRouteState('login');
        return;
      }
      if (session && (nextRoute === 'login' || nextRoute === 'registro')) {
        setRouteState('inicio');
        return;
      }
      if (nextRoute === 'perfil') {
        setViewedProfileId(user?.id ?? null);
      }
      setRouteState(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [session, user?.id]
  );

  const openProfile = useCallback(
    (profileId?: string) => {
      if (!session) {
        setRouteState('login');
        return;
      }
      setViewedProfileId(profileId || user?.id || null);
      setRouteState('perfil');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [session, user?.id]
  );

  const refreshFeed = useCallback(async () => {
    if (!user) return;
    await loadWorkspaceData(user.id);
  }, [user, loadWorkspaceData]);

  const signIn = useCallback(async (email: string, password: string) => {
    const emailErr = validateEmail(email);
    if (emailErr) throw new Error(emailErr);
    if (!password) throw new Error('Ingresa tu contraseña.');

    const client = requireSupabase();
    const { error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      throw new Error(
        error.message === 'Invalid login credentials'
          ? 'Correo o contraseña incorrectos.'
          : error.message
      );
    }
  }, []);

  const signUp = useCallback(async (input: RegisterInput) => {
    const nameErr = validateFullName(input.fullname);
    if (nameErr) throw new Error(nameErr);

    const usernameErr = validateUsername(input.username);
    if (usernameErr) throw new Error(usernameErr);

    const emailErr = validateEmail(input.email);
    if (emailErr) throw new Error(emailErr);

    const passwordErr = validatePassword(input.password);
    if (passwordErr) throw new Error(passwordErr);

    const client = requireSupabase();
    const cleanUsername = normalizeUsername(input.username);

    // Verificar disponibilidad de username antes del registro
    const { data: existingUser } = await client
      .from('profiles')
      .select('id')
      .eq('username', cleanUsername)
      .maybeSingle();

    if (existingUser) {
      throw new Error('Ese nombre de usuario ya está ocupado.');
    }

    const { data, error } = await client.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullname.trim(),
          username: cleanUsername,
        },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    return {
      needsEmailConfirmation: !data.session,
    };
  }, []);

  const signOut = useCallback(async () => {
    const client = requireSupabase();
    const { error } = await client.auth.signOut();
    if (error) {
      throw new Error(`Error al cerrar sesión: ${error.message}`);
    }
    setSession(null);
    setUser(null);
    setRouteState('login');
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const emailErr = validateEmail(email);
    if (emailErr) throw new Error(emailErr);
    const client = requireSupabase();
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    if (error) throw new Error(error.message);
  }, []);

  const createPost = useCallback(
    async (input: CreatePostInput) => {
      if (!user) throw new Error('Debes iniciar sesión para publicar.');
      const created = await createNewPost(user.id, input);
      setPosts((prev) => [created, ...prev]);
    },
    [user]
  );

  const deletePost = useCallback(
    async (postId: string) => {
      if (!user) return;
      const target = posts.find((p) => p.id === postId);
      if (!target || target.userId !== user.id) return;
      await deleteOwnPost(user.id, postId, target.imageUrl);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      showToast('Publicación eliminada.');
    },
    [user, posts, showToast]
  );

  const toggleLike = useCallback(
    async (postId: string) => {
      if (!user) return;
      const target = posts.find((p) => p.id === postId);
      if (!target) return;

      const currentlyLiked = target.isLiked;
      // Actualización optimista con reversión si falla Supabase
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                isLiked: !currentlyLiked,
                likesCount: currentlyLiked ? Math.max(0, p.likesCount - 1) : p.likesCount + 1,
              }
            : p
        )
      );

      try {
        await togglePostLike(user.id, postId, currentlyLiked);
      } catch (err) {
        setPosts((prev) =>
          prev.map((p) => (p.id === postId ? target : p))
        );
        showToast(
          err instanceof Error ? err.message : 'No se pudo actualizar el me gusta.'
        );
      }
    },
    [user, posts, showToast]
  );

  const addComment = useCallback(
    async (postId: string, content: string) => {
      if (!user) throw new Error('Debes iniciar sesión para comentar.');
      const newComment = await addCommentToPost(user.id, postId, content);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments: [...p.comments, newComment] } : p
        )
      );
    },
    [user]
  );

  const updateProfile = useCallback(
    async (updates: {
      fullName: string;
      username: string;
      bio: string;
      avatarFile?: File | null;
    }) => {
      if (!user) throw new Error('Sesión no encontrada.');
      const updated = await updateUserProfile(user.id, {
        ...updates,
        currentAvatarUrl: user.avatarUrl,
      });
      setUser(updated);
      setPosts((prev) =>
        prev.map((p) =>
          p.userId === updated.id
            ? {
                ...p,
                authorName: updated.fullName,
                authorUsername: updated.username,
                authorAvatar: updated.avatarUrl,
              }
            : p
        )
      );
    },
    [user]
  );

  const value = useMemo<CameroContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      authLoading,
      dataLoading,
      dataError,
      session,
      user,
      route,
      setRoute,
      viewedProfileId,
      openProfile,
      searchQuery,
      setSearchQuery,
      posts,
      suggestions,
      refreshFeed,
      signIn,
      signUp,
      signOut,
      sendPasswordReset,
      createPost,
      deletePost,
      toggleLike,
      addComment,
      updateProfile,
      toastMessage,
      showToast,
    }),
    [
      authLoading,
      dataLoading,
      dataError,
      session,
      user,
      route,
      setRoute,
      viewedProfileId,
      openProfile,
      searchQuery,
      posts,
      suggestions,
      refreshFeed,
      signIn,
      signUp,
      signOut,
      sendPasswordReset,
      createPost,
      deletePost,
      toggleLike,
      addComment,
      updateProfile,
      toastMessage,
      showToast,
    ]
  );

  return <CameroContext.Provider value={value}>{children}</CameroContext.Provider>;
}

export function useCamero(): CameroContextValue {
  const ctx = useContext(CameroContext);
  if (!ctx) {
    throw new Error('useCamero must be used within CameroProvider');
  }
  return ctx;
}
