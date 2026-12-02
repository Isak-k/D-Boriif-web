import type { Timestamp } from 'firebase/firestore';

/**
 * Boriif Tech data model.
 *
 * These types mirror the existing Android app models EXACTLY
 * (lib/models/post_model.dart, lib/models/category_model.dart). Field names and
 * data types must not change - the Android app reads the same documents.
 */

/** Post types used by the Android app (`Post.postType`). */
export type PostType = 'app' | 'article' | 'job';

/**
 * A `posts/{postId}` document.
 *
 * Matches `Post.toFirestore()`:
 *   code, title, shortDescription, description, imageUrl, imagePath, postType,
 *   categoryId, playStoreUrl, externalUrl, isPublished, createdAt, updatedAt,
 *   publishedAt, viewsCount, likesCount
 *
 * `id` is the Firestore document id and is never stored inside the document.
 */
export interface Post {
  id: string;
  code: string;
  title: string;
  shortDescription: string;
  description: string;
  imageUrl: string | null;
  imagePath: string | null;
  postType: PostType;
  categoryId: string;
  /** "Get it now" link (Play Store / download). Independent of externalUrl. */
  playStoreUrl: string | null;
  /** "Visit website" link. Independent of playStoreUrl. */
  externalUrl: string | null;
  isPublished: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  publishedAt: Timestamp | null;
  viewsCount: number;
  likesCount: number;
}

/** A `categories/{categoryId}` document. */
export interface Category {
  id: string;
  name: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

/** Aggregate statistics shown on the dashboard (computed from real data). */
export interface DashboardStats {
  totalPosts: number;
  publishedPosts: number;
  unpublishedPosts: number;
  totalCategories: number;
  totalViews: number;
  totalLikes: number;
}

/**
 * Web-only `settings/{docId}` document. Currently a single document `app`.
 *
 * This structure is NEW and is used ONLY by the web dashboard (the Android app
 * neither reads nor writes it). Writing it requires a Firestore rule the
 * project does not yet have - see README / final report.
 */
export interface AppSettings {
  appName: string;
  playStoreUrl: string;
  updatedAt: Timestamp | null;
  updatedBy: string | null;
}
