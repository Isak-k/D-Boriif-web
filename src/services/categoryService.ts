import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Timestamp,
  where,
  getCountFromServer,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import type { Category } from '@/types';
import { POSTS_COLLECTION } from './postService';

/**
 * `categories` collection access. Mirrors the Android app's `Category` model:
 *   { name: string, createdAt: Timestamp, updatedAt: Timestamp }
 * The document id is the category id.
 */

export const CATEGORIES_COLLECTION = 'categories';

/** Convert a Firestore document into a `Category`. */
export function categoryFromSnapshot(
  snap: QueryDocumentSnapshot<DocumentData> | { id: string; data: () => DocumentData },
): Category {
  const data = snap.data() ?? {};
  return {
    id: snap.id,
    name: typeof data.name === 'string' ? data.name : '',
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : null,
  };
}

function byName(a: Category, b: Category): number {
  return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
}

/** Fetch all categories (categories are public navigation data). */
export async function fetchCategories(): Promise<Category[]> {
  if (!db) throw new Error('Firestore is not available.');
  try {
    const snap = await getDocs(query(collection(db, CATEGORIES_COLLECTION), orderBy('name')));
    return snap.docs.map((d) => categoryFromSnapshot(d));
  } catch {
    const snap = await getDocs(collection(db, CATEGORIES_COLLECTION));
    return snap.docs.map((d) => categoryFromSnapshot(d)).sort(byName);
  }
}

/** Subscribe to real-time category updates. Returns an unsubscribe function. */
export function subscribeToCategories(
  onData: (categories: Category[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  if (!db) {
    onData([]);
    return () => undefined;
  }
  return onSnapshot(
    collection(db, CATEGORIES_COLLECTION),
    (snapshot) => {
      onData(snapshot.docs.map((d) => categoryFromSnapshot(d)).sort(byName));
    },
    (error) => {
      if (onError) onError(error);
    },
  );
}

/** Create a category. Returns the new document id. */
export async function createCategory(name: string): Promise<string> {
  if (!db) throw new Error('Firestore is not available.');
  const now = Timestamp.now();
  const ref = await addDoc(collection(db, CATEGORIES_COLLECTION), {
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
  });
  return ref.id;
}

/** Rename / update a category (merge write). */
export async function updateCategory(categoryId: string, name: string): Promise<void> {
  if (!db) throw new Error('Firestore is not available.');
  await setDoc(
    doc(db, CATEGORIES_COLLECTION, categoryId),
    { name: name.trim(), updatedAt: Timestamp.now() },
    { merge: true },
  );
}

/** Delete a category. Callers MUST check {@link countPostsInCategory} first. */
export async function deleteCategory(categoryId: string): Promise<void> {
  if (!db) throw new Error('Firestore is not available.');
  await deleteDoc(doc(db, CATEGORIES_COLLECTION, categoryId));
}

/**
 * Count posts assigned to a category. Used as a delete safeguard so a category
 * cannot be removed while posts still reference it (which would orphan them).
 */
export async function countPostsInCategory(categoryId: string): Promise<number> {
  if (!db) return 0;
  const postsQuery = query(
    collection(db, POSTS_COLLECTION),
    where('categoryId', '==', categoryId),
  );
  try {
    const aggregate = await getCountFromServer(postsQuery);
    return aggregate.data().count;
  } catch {
    // Aggregate unavailable -> count documents directly.
    const snap = await getDocs(postsQuery);
    return snap.size;
  }
}
