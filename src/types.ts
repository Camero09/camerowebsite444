export type AppRoute =
  | 'inicio'
  | 'explorar'
  | 'crear'
  | 'perfil'
  | 'configuracion'
  | 'login'
  | 'registro';

export type PostCategory = 'fotografia' | 'arquitectura' | 'viajes';
export type ExploreCategory = 'todo' | PostCategory;

export interface UserProfile {
  id: string;
  fullName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  createdAt: string;
}

export interface CommentItem {
  id: string;
  postId: string;
  userId: string;
  username: string;
  fullName: string;
  avatarUrl: string;
  content: string;
  createdAt: string;
}

export interface PostItem {
  id: string;
  userId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  content: string;
  imageUrl: string;
  createdAt: string;
  likesCount: number;
  isLiked: boolean;
  comments: CommentItem[];
}

export interface SuggestedProfile {
  id: string;
  fullName: string;
  username: string;
  bio: string;
  avatarUrl: string;
}

export interface ProfileSummary {
  profile: UserProfile;
  followersCount: number;
  followingCount: number;
  postsCount: number;
}
