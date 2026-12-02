import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import type { Post, PostType } from '@/types';

/**
 * `posts` collection access. Field names/types mirror the Android app's
 * `Post.toFirestore()` exactly so documents are interchangeable between the
 * app and this dashboard.
 */

export const POSTS_COLLECTION = 'posts';

/** Payload accepted when creating a post. */
export interface CreatePostInput {
  title: string;
  shortDescription: string;
  description: string;
  postType: PostType;
  categoryId: string;
  code?: string | null;
  imageUrl?: string | null;
  imagePath?: string | null;
  playStoreUrl?: string | null;
  externalUrl?: string | null;
  isPublished: boolean;
  /** Stable key so a repeated submission cannot create a duplicate document. */
  idempotencyKey?: string | null;
}

/** Payload accepted when updating a post. */
export interface UpdatePostInput {
  title: string;
  shortDescription: string;
  description: string;
  postType: PostType;
  categoryId: string;
  code?: string | null;
  imageUrl: string | null;
  imagePath: string | null;
  playStoreUrl: string | null;
  externalUrl: string | null;
  isPublished?: boolean;
}

function toNullableString(value: string | null | undefined): string | null {
  const text = (value ?? '').trim();
  return text.length ? text : null;
}

function postType(value: unknown): PostType {
  return value === 'app' || value === 'job' ? value : 'article';
}

function numberOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/** Convert a Firestore document into a `Post` (mirrors `Post.fromFirestore`). */
export function postFromSnapshot(
  snap: QueryDocumentSnapshot<DocumentData> | { id: string; data: () => DocumentData },
): Post {
  const data = snap.data() ?? {};
  const id = snap.id;
  const fallbackCode = id.length >= 6 ? id.substring(0, 6).toUpperCase() : id.toUpperCase();
  const rawCode = typeof data.code === 'string' ? data.code : '';
  return {
    id,
    code: rawCode || fallbackCode,
    title: typeof data.title === 'string' ? data.title : '',
    shortDescription: typeof data.shortDescription === 'string' ? data.shortDescription : '',
    description: typeof data.description === 'string' ? data.description : '',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : null,
    imagePath: typeof data.imagePath === 'string' ? data.imagePath : null,
    postType: postType(data.postType),
    categoryId: typeof data.categoryId === 'string' ? data.categoryId : '',
    playStoreUrl: typeof data.playStoreUrl === 'string' ? data.playStoreUrl : null,
    externalUrl: typeof data.externalUrl === 'string' ? data.externalUrl : null,
    isPublished: data.isPublished === true,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : null,
    publishedAt: data.publishedAt instanceof Timestamp ? data.publishedAt : null,
    viewsCount: numberOrZero(data.viewsCount),
    // `likesCount` falls back to the legacy `favoritesCount` field.
    likesCount: numberOrZero(data.likesCount ?? data.favoritesCount),
  };
}

function sortByUpdatedDesc(posts: Post[]): Post[] {
  return posts.sort((a, b) => {
    const at = a.updatedAt?.toMillis() ?? a.createdAt?.toMillis() ?? 0;
    const bt = b.updatedAt?.toMillis() ?? b.createdAt?.toMillis() ?? 0;
    return bt - at;
  });
}

/** Fetch every post (drafts included - requires administrator access). */
export async function fetchAllPosts(): Promise<Post[]> {
  if (!db) throw new Error('Firestore is not available.');
  try {
    const snap = await getDocs(
      query(collection(db, POSTS_COLLECTION), orderBy('updatedAt', 'desc')),
    );
    return snap.docs.map((d) => postFromSnapshot(d));
  } catch {
    // Fall back without orderBy when the composite index is unavailable.
    const snap = await getDocs(collection(db, POSTS_COLLECTION));
    return sortByUpdatedDesc(snap.docs.map((d) => postFromSnapshot(d)));
  }
}

/** Fetch a single post by id. Returns null when it does not exist. */
export async function fetchPostById(postId: string): Promise<Post | null> {
  if (!db) throw new Error('Firestore is not available.');
  const snap = await getDoc(doc(db, POSTS_COLLECTION, postId));
  if (!snap.exists()) return null;
  return postFromSnapshot({ id: snap.id, data: () => snap.data() ?? {} });
}

/** Subscribe to real-time post updates. Returns an unsubscribe function. */
export function subscribeToPosts(
  onData: (posts: Post[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  if (!db) {
    onData([]);
    return () => undefined;
  }
  return onSnapshot(
    collection(db, POSTS_COLLECTION),
    (snapshot) => {
      onData(sortByUpdatedDesc(snapshot.docs.map((d) => postFromSnapshot(d))));
    },
    (error) => {
      if (onError) onError(error);
    },
  );
}

/** Create a post. Returns the new document id. */
export async function createPost(input: CreatePostInput): Promise<string> {
  if (!db) throw new Error('Firestore is not available.');
  const now = Timestamp.now();
  const key = input.idempotencyKey?.trim();

  const payload = {
    code:
      input.code && input.code.trim()
        ? input.code.trim().toUpperCase()
        : `APP-${Date.now().toString().slice(-6)}`,
    title: input.title.trim(),
    shortDescription: input.shortDescription.trim(),
    description: input.description.trim(),
    imageUrl: toNullableString(input.imageUrl),
    imagePath: toNullableString(input.imagePath),
    postType: input.postType,
    categoryId: input.categoryId,
    playStoreUrl: toNullableString(input.playStoreUrl),
    externalUrl: toNullableString(input.externalUrl),
    isPublished: input.isPublished,
    createdAt: now,
    updatedAt: now,
    publishedAt: input.isPublished ? now : null,
    viewsCount: 0,
    likesCount: 0,
  };

  if (key) {
    // Idempotent: a repeated submission targets the same document id.
    await setDoc(doc(db, POSTS_COLLECTION, key), payload);
    return key;
  }

  const ref = await addDoc(collection(db, POSTS_COLLECTION), payload);
  return ref.id;
}

/** Update an existing post (merge write - preserves untouched fields). */
export async function updatePost(postId: string, input: UpdatePostInput): Promise<void> {
  if (!db) throw new Error('Firestore is not available.');
  const data: Record<string, unknown> = {
    title: input.title.trim(),
    shortDescription: input.shortDescription.trim(),
    description: input.description.trim(),
    postType: input.postType,
    categoryId: input.categoryId,
    imageUrl: toNullableString(input.imageUrl),
    imagePath: toNullableString(input.imagePath),
    playStoreUrl: toNullableString(input.playStoreUrl),
    externalUrl: toNullableString(input.externalUrl),
    updatedAt: Timestamp.now(),
  };
  if (input.code && input.code.trim()) {
    data.code = input.code.trim().toUpperCase();
  }
  if (typeof input.isPublished === 'boolean') {
    data.isPublished = input.isPublished;
  }
  await setDoc(doc(db, POSTS_COLLECTION, postId), data, { merge: true });
}

/** Publish a post (sets publishedAt + announces to devices, best-effort). */
export async function publishPost(postId: string): Promise<void> {
  if (!db) throw new Error('Firestore is not available.');
  const now = Timestamp.now();
  await updateDoc(doc(db, POSTS_COLLECTION, postId), {
    isPublished: true,
    publishedAt: now,
    updatedAt: now,
  });
}

/** Unpublish a post (returns it to drafts). */
export async function unpublishPost(postId: string): Promise<void> {
  if (!db) throw new Error('Firestore is not available.');
  await updateDoc(doc(db, POSTS_COLLECTION, postId), {
    isPublished: false,
    updatedAt: Timestamp.now(),
  });
}

/** Delete a post. */
export async function deletePost(postId: string): Promise<void> {
  if (!db) throw new Error('Firestore is not available.');
  await deleteDoc(doc(db, POSTS_COLLECTION, postId));
}

/** Clear only the image reference fields on a post (keeps the asset). */
export async function clearPostImage(postId: string): Promise<void> {
  if (!db) throw new Error('Firestore is not available.');
  await setDoc(
    doc(db, POSTS_COLLECTION, postId),
    { imageUrl: null, imagePath: null, updatedAt: Timestamp.now() },
    { merge: true },
  );
}
