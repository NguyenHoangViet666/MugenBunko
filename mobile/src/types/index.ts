import type { UserRole } from '../../../shared/roles';

export type { UserRole };

export interface Notification { id: number; text: string; read: boolean | number; date: string }

export interface User {
  id: number;
  username: string;
  email?: string | null;
  displayname: string;
  level: number;
  xp: number;
  bio: string | null;
  avatarSeed: string | null;
  status: 'active' | 'suspended';
  roles: UserRole[];
  bookmarks: number[];
  notifications?: Notification[];
  followedAuthors?: string[];
  author_request?: string | null;
  dateJoined?: string;
}

export interface Chapter {
  id: number;
  novel_id: number;
  volume_name: string;
  title: string;
  content?: string;
  status: 'draft' | 'published' | 'scheduled' | 'pending';
  created_at: string;
  date?: string;
  word_count?: number;
  scheduled_release?: string | null;
  /** Thứ tự trong các chương đã đăng, tính từ 0. */
  publishedIndex?: number;
}

export interface Novel {
  id: number;
  title: string;
  author_id: number;
  author?: string;
  /** Tên đăng nhập của tác giả. */
  authorId?: string;
  author_name?: string;
  authorAvatarSeed?: string;
  authorBio?: string | null;
  cover: string;
  summary: string | null;
  genre: string;
  status: 'active' | 'suspended' | 'ongoing' | 'completed' | 'paused' | 'draft' | 'published';
  type: 'series' | 'oneshot';
  reads: number;
  rating: number | string;
  bookmarksCount?: number;
  reviewsCount?: number;
  chapters_count?: number;
  /** false: bản tóm tắt trong danh sách, chỉ có chương đầu và chương cuối. */
  detailsLoaded?: boolean;
  tags?: string[];
  chapters?: Chapter[];
}

export interface HomeFeed {
  novels: Novel[];
  featured: number[];
  sections: Record<string, number[]>;
  rankings: Record<string, number[]>;
  genres: Array<{ genre: string; count: number }>;
  recent: Chapter[];
}

export interface CatalogPage { novels: Novel[]; total: number; page: number; hasMore: boolean }

export interface ReadingProgress {
  novelId: number;
  novelTitle: string;
  novelCover: string;
  novelGenre?: string;
  authorName?: string;
  lastChapterIndex: number;
  lastChapterId: number;
  lastChapterTitle: string;
  scrollRatio: number;
  paragraphIndex: number;
  paragraphOffset: number;
  totalChapters: number;
  completedChapterIds: number[];
  updatedAt: string;
  /** Chưa gửi được lên máy chủ. */
  pending?: boolean;
}

export interface Comment { id: number; novel_id: number; user_id: number; username: string; displayname: string; avatarSeed?: string; parent_id: number | null; text: string; created_at: string }
export interface Review { id: number; user_id: number; username: string; displayname: string; avatarSeed?: string; stars: number; text: string; created_at: string }

export interface ForumReply { id: number; user_id: number; parent_id: number | null; text: string; created_at: string; author_displayname?: string; author_username?: string; author_avatar_seed?: string; replies?: ForumReply[] }
export interface ForumPost {
  id: number;
  title: string;
  content: string;
  author_id: number;
  author_username?: string;
  author_displayname?: string;
  author_avatar_seed?: string;
  category: string;
  created_at: string;
  image_url: string | null;
  likes_count?: number;
  comments_count?: number;
  is_liked?: boolean | number;
  restrictComments?: boolean;
  comments?: ForumReply[];
}

export interface Person { id: number; username: string; displayname: string; avatarSeed?: string; level?: number; status?: string | null; senderId?: number }
export interface SystemEvent { id: number; title: string; description: string | null; content: string | null; status: 'draft' | 'published' | 'active' | 'archived'; date: string }
export interface Rule { id: number; title: string; content: string; order_index: number }
export interface Announcement { id: number; novel_id: number; novelTitle?: string; text: string; created_at: string }
