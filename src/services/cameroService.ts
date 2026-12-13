import { requireSupabase } from '../lib/supabase';
import {
  normalizeUsername,
  validateBio,
  validateComment,
  validateFullName,
  validateImageFile,
  validatePostContent,
  validateUsername,
} from '../lib/validation';
import type {
  CommentItem,
  PostItem,
  ProfileSummary,
  SuggestedProfile,
  UserProfile,
} from '../types';

const STORAGE_BUCKET = 'camero-media';

interface ProfileRow {
  id: string;
  full_name: string;
  username: string;
  bio: string;
  avatar_url: string;
  created_at: string;
}

interface CommentRow {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profiles: ProfileRow | ProfileRow[] | null;
}

interface LikeRow {
  user_id: string;
}

interface PostRow {
  id: string;
  user_id: string;
  content: string;
  image_url: string;
  created_at: string;
  profiles: ProfileRow | ProfileRow[] | null;
  likes: LikeRow[] | null;
  comments: CommentRow[] | null;
}

function unwrapSingle<T>(rel: T | T[] | null | undefined): T | null {
  if (!rel) return null;
  return Array.isArray(rel) ? rel[0] ?? null : rel;
}

function mapProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    username: row.username,
    bio: row.bio ?? '',
    avatarUrl: row.avatar_url ?? '',
    createdAt: row.created_at,
  };
}

function mapPost(row: PostRow, currentUserId: string): PostItem {
  const author = unwrapSingle(row.profiles);
  const likes = row.likes ?? [];
  const rawComments = row.comments ?? [];

  const comments: CommentItem[] = [...rawComments]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map((c) => {
      const commenter = unwrapSingle(c.profiles);
      return {
        id: c.id,
        postId: c.post_id,
        userId: c.user_id,
        username: commenter?.username ?? 'usuario',
        fullName: commenter?.full_name ?? 'Usuario',
        avatarUrl: commenter?.avatar_url ?? '',
        content: c.content,
        createdAt: c.created_at,
      };
    });

  return {
    id: row.id,
    userId: row.user_id,
    authorName: author?.full_name ?? 'Usuario',
    authorUsername: author?.username ?? 'usuario',
    authorAvatar: author?.avatar_url ?? '',
    content: row.content ?? '',
    imageUrl: row.image_url,
    createdAt: row.created_at,
    likesCount: likes.length,
    isLiked: likes.some((l) => l.user_id === currentUserId),
    comments,
  };
}

const POST_SELECT = `
  id,
  user_id,
  content,
  image_url,
  created_at,
  profiles:user_id (
    id,
    full_name,
    username,
    bio,
    avatar_url,
    created_at
  ),
  likes (
    user_id
  ),
  comments (
    id,
    post_id,
    user_id,
    content,
    created_at,
    profiles:user_id (
      id,
      full_name,
      username,
      bio,
      avatar_url,
      created_at
    )
  )
`;

export async function getOrCreateProfile(params: {
  userId: string;
  email?: string;
  fullName?: string;
  username?: string;
}): Promise<UserProfile> {
  const client = requireSupabase();

  const { data: existing, error: fetchError } = await client
    .from('profiles')
    .select('id, full_name, username, bio, avatar_url, created_at')
    .eq('id', params.userId)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`No se pudo cargar tu perfil: ${fetchError.message}`);
  }

  if (existing) {
    return mapProfile(existing as ProfileRow);
  }

  const emailPrefix = (params.email ?? 'usuario').split('@')[0];
  const fallbackBase =
    normalizeUsername(params.username || emailPrefix).replace(/[^a-z0-9_]/g, '') ||
    `user_${params.userId.slice(0, 6)}`;
  const safeUsername =
    fallbackBase.length >= 3
      ? fallbackBase.slice(0, 24)
      : `${fallbackBase}_${params.userId.slice(0, 4)}`;

  const { data: created, error: insertError } = await client
    .from('profiles')
    .upsert(
      {
        id: params.userId,
        full_name: (params.fullName || emailPrefix).trim().slice(0, 80),
        username: safeUsername,
        bio: '',
        avatar_url: '',
      },
      { onConflict: 'id' }
    )
    .select('id, full_name, username, bio, avatar_url, created_at')
    .single();

  if (insertError || !created) {
    throw new Error(
      insertError?.message || 'No se pudo inicializar el perfil de usuario.'
    );
  }

  return mapProfile(created as ProfileRow);
}

export async function updateUserProfile(
  userId: string,
  updates: {
    fullName: string;
    username: string;
    bio: string;
    avatarFile?: File | null;
    currentAvatarUrl?: string;
  }
): Promise<UserProfile> {
  const nameErr = validateFullName(updates.fullName);
  if (nameErr) throw new Error(nameErr);

  const usernameErr = validateUsername(updates.username);
  if (usernameErr) throw new Error(usernameErr);

  const bioErr = validateBio(updates.bio);
  if (bioErr) throw new Error(bioErr);

  let avatarUrl = updates.currentAvatarUrl ?? '';

  if (updates.avatarFile) {
    const fileErr = validateImageFile(updates.avatarFile, 5);
    if (fileErr) throw new Error(fileErr);
    const uploaded = await uploadImageToBucket('avatars', userId, updates.avatarFile);
    avatarUrl = uploaded.publicUrl;
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .update({
      full_name: updates.fullName.trim(),
      username: normalizeUsername(updates.username),
      bio: updates.bio.trim(),
      avatar_url: avatarUrl,
    })
    .eq('id', userId)
    .select('id, full_name, username, bio, avatar_url, created_at')
    .single();

  if (error || !data) {
    if (error?.code === '23505') {
      throw new Error('Ese nombre de usuario ya está en uso. Prueba con otro.');
    }
    throw new Error(error?.message || 'No se pudieron guardar los cambios.');
  }

  return mapProfile(data as ProfileRow);
}

export async function uploadImageToBucket(
  folder: 'posts' | 'avatars',
  userId: string,
  file: File
): Promise<{ publicUrl: string; path: string }> {
  const client = requireSupabase();
  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const filePath = `${userId}/${folder}/${fileName}`;

  const { error: uploadError } = await client.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    throw new Error(`Error al subir la fotografía: ${uploadError.message}`);
  }

  const { data } = client.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  return {
    publicUrl: data.publicUrl,
    path: filePath,
  };
}

export async function fetchAllPosts(currentUserId: string): Promise<PostItem[]> {
  const client = requireSupabase();

  const { data, error } = await client
    .from('posts')
    .select(POST_SELECT)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(`No se pudieron cargar las publicaciones: ${error.message}`);
  }

  return ((data ?? []) as unknown as PostRow[]).map((row) =>
    mapPost(row, currentUserId)
  );
}

function extractPostImagePath(imageUrl?: string): string | null {
  if (!imageUrl) return null;
  const markers = [
    `/storage/v1/object/public/${STORAGE_BUCKET}/`,
    `/storage/v1/object/authenticated/${STORAGE_BUCKET}/`,
    `/storage/v1/object/sign/${STORAGE_BUCKET}/`,
  ];
  for (const marker of markers) {
    const idx = imageUrl.indexOf(marker);
    if (idx !== -1) {
      const rawPath = imageUrl.slice(idx + marker.length).split('?')[0];
      return rawPath ? decodeURIComponent(rawPath) : null;
    }
  }
  return null;
}

export async function createNewPost(
  userId: string,
  input: {
    content: string;
    file: File;
  }
): Promise<PostItem> {
  const contentErr = validatePostContent(input.content);
  if (contentErr) throw new Error(contentErr);

  const fileErr = validateImageFile(input.file, 10);
  if (fileErr) throw new Error(fileErr);

  const uploaded = await uploadImageToBucket('posts', userId, input.file);

  const client = requireSupabase();
  const { data, error } = await client
    .from('posts')
    .insert({
      user_id: userId,
      content: input.content.trim(),
      image_url: uploaded.publicUrl,
    })
    .select(POST_SELECT)
    .single();

  if (error || !data) {
    await client.storage.from(STORAGE_BUCKET).remove([uploaded.path]);
    throw new Error(error?.message || 'No se pudo crear la publicación.');
  }

  return mapPost(data as unknown as PostRow, userId);
}

export async function deleteOwnPost(
  userId: string,
  postId: string,
  imageUrl?: string
): Promise<void> {
  const client = requireSupabase();

  // Verificar que el usuario actual sea realmente el autor de la publicación
  const { data: existingPost, error: fetchError } = await client
    .from('posts')
    .select('id, user_id, image_url')
    .eq('id', postId)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`No se pudo verificar la publicación: ${fetchError.message}`);
  }
  if (!existingPost || existingPost.user_id !== userId) {
    throw new Error('Solo el autor de la publicación puede eliminarla.');
  }

  // 1. Eliminar la imagen correspondiente de Supabase Storage (bucket camero-media)
  const imagePath = extractPostImagePath(existingPost.image_url || imageUrl);
  if (imagePath) {
    const { error: storageError } = await client.storage
      .from(STORAGE_BUCKET)
      .remove([imagePath]);
    if (storageError) {
      throw new Error(
        `No se pudo eliminar la imagen de Storage: ${storageError.message}`
      );
    }
  }

  // 2. Eliminar los likes asociados
  const { error: likesError } = await client
    .from('likes')
    .delete()
    .eq('post_id', postId);
  if (likesError && likesError.code !== '42501') {
    throw new Error(
      `No se pudieron eliminar los me gusta asociados: ${likesError.message}`
    );
  }

  // 3. Eliminar los comentarios asociados
  const { error: commentsError } = await client
    .from('comments')
    .delete()
    .eq('post_id', postId);
  if (commentsError && commentsError.code !== '42501') {
    throw new Error(
      `No se pudieron eliminar los comentarios asociados: ${commentsError.message}`
    );
  }

  // 4. Eliminar el registro de la tabla posts
  const { data: deletedRows, error: postDeleteError } = await client
    .from('posts')
    .delete()
    .eq('id', postId)
    .eq('user_id', userId)
    .select('id');

  if (postDeleteError) {
    throw new Error(`No se pudo eliminar la publicación: ${postDeleteError.message}`);
  }
  if (!deletedRows || deletedRows.length === 0) {
    throw new Error('No tienes permiso para eliminar esta publicación o ya no existe.');
  }
}

export async function togglePostLike(
  userId: string,
  postId: string,
  currentlyLiked: boolean
): Promise<void> {
  const client = requireSupabase();
  if (currentlyLiked) {
    const { error } = await client
      .from('likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    if (error) throw new Error(`No se pudo quitar el me gusta: ${error.message}`);
  } else {
    const { error } = await client
      .from('likes')
      .insert({ post_id: postId, user_id: userId });
    if (error && error.code !== '23505') {
      throw new Error(`No se pudo registrar el me gusta: ${error.message}`);
    }
  }
}

export async function addCommentToPost(
  userId: string,
  postId: string,
  content: string
): Promise<CommentItem> {
  const commentErr = validateComment(content);
  if (commentErr) throw new Error(commentErr);

  const client = requireSupabase();
  const { data, error } = await client
    .from('comments')
    .insert({
      post_id: postId,
      user_id: userId,
      content: content.trim(),
    })
    .select(
      `
      id,
      post_id,
      user_id,
      content,
      created_at,
      profiles:user_id (
        id,
        full_name,
        username,
        bio,
        avatar_url,
        created_at
      )
    `
    )
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'No se pudo publicar el comentario.');
  }

  const row = data as unknown as CommentRow;
  const commenter = unwrapSingle(row.profiles);

  return {
    id: row.id,
    postId: row.post_id,
    userId: row.user_id,
    username: commenter?.username ?? 'usuario',
    fullName: commenter?.full_name ?? 'Usuario',
    avatarUrl: commenter?.avatar_url ?? '',
    content: row.content,
    createdAt: row.created_at,
  };
}

export async function fetchSuggestedProfiles(
  currentUserId: string
): Promise<SuggestedProfile[]> {
  const client = requireSupabase();

  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, username, bio, avatar_url, created_at')
    .neq('id', currentUserId)
    .order('created_at', { ascending: false })
    .limit(5);

  if (error) {
    throw new Error(`No se pudieron cargar las sugerencias: ${error.message}`);
  }

  return ((data ?? []) as ProfileRow[]).map((p) => ({
    id: p.id,
    fullName: p.full_name,
    username: p.username,
    bio: p.bio ?? '',
    avatarUrl: p.avatar_url ?? '',
  }));
}

export async function searchProfiles(
  query: string,
  _currentUserId: string
): Promise<SuggestedProfile[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const client = requireSupabase();
  const sanitized = trimmed.replace(/[%_,]/g, '');
  if (!sanitized) return [];

  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, username, bio, avatar_url, created_at')
    .or(`full_name.ilike.%${sanitized}%,username.ilike.%${sanitized}%`)
    .limit(12);

  if (error) {
    throw new Error(`Error al buscar usuarios: ${error.message}`);
  }

  return ((data ?? []) as ProfileRow[]).map((p) => ({
    id: p.id,
    fullName: p.full_name,
    username: p.username,
    bio: p.bio ?? '',
    avatarUrl: p.avatar_url ?? '',
  }));
}

export async function fetchProfileSummary(
  targetUserId: string,
  _currentUserId: string
): Promise<ProfileSummary> {
  const client = requireSupabase();

  const [profileRes, postsCountRes] = await Promise.all([
    client
      .from('profiles')
      .select('id, full_name, username, bio, avatar_url, created_at')
      .eq('id', targetUserId)
      .single(),
    client
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', targetUserId),
  ]);

  if (profileRes.error || !profileRes.data) {
    throw new Error(
      profileRes.error?.message || 'No se pudo cargar el perfil solicitado.'
    );
  }

  return {
    profile: mapProfile(profileRes.data as ProfileRow),
    followersCount: 0,
    followingCount: 0,
    postsCount: postsCountRes.count ?? 0,
  };
}
