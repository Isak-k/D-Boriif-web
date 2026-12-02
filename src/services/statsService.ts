import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/config/firebase';
import type { DashboardStats } from '@/types';
import { POSTS_COLLECTION, postFromSnapshot } from './postService';
import { CATEGORIES_COLLECTION } from './categoryService';

/**
 * Dashboard statistics, computed from the REAL Firestore data:
 *   - total posts, published, unpublished
 *   - total categories
 *   - total views (sum of posts.viewsCount)
 *   - total likes  (sum of posts.likesCount)
 *
 * No separate/derived collection is created.
 */
export async function fetchDashboardStats(): Promise<DashboardStats> {
  if (!db) throw new Error('Firestore is not available.');

  const [postsSnap, catsSnap] = await Promise.all([
    getDocs(collection(db, POSTS_COLLECTION)),
    getDocs(collection(db, CATEGORIES_COLLECTION)),
  ]);

  const posts = postsSnap.docs.map((d) => postFromSnapshot(d));

  let publishedPosts = 0;
  let totalViews = 0;
  let totalLikes = 0;
  for (const post of posts) {
    if (post.isPublished) publishedPosts += 1;
    totalViews += post.viewsCount;
    totalLikes += post.likesCount;
  }

  return {
    totalPosts: posts.length,
    publishedPosts,
    unpublishedPosts: posts.length - publishedPosts,
    totalCategories: catsSnap.size,
    totalViews,
    totalLikes,
  };
}
