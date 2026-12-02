import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Category, Post } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PostTable } from '@/components/posts/PostTable';
import { PlusIcon, SearchIcon } from '@/components/ui/icons';
import { subscribeToPosts, publishPost, unpublishPost, deletePost } from '@/services/postService';
import { subscribeToCategories } from '@/services/categoryService';
import { notifyPublished } from '@/lib/cloudinary';
import { describeError } from '@/lib/errors';
import { useToast } from '@/context/ToastContext';

export function PostsPage() {
  const toast = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const unsubPosts = subscribeToPosts(
      (next) => {
        setPosts(next);
        setLoaded(true);
      },
      (err) => {
        setError(describeError(err));
        setLoaded(true);
      },
    );
    const unsubCategories = subscribeToCategories(setCategories, (err) =>
      setError(describeError(err)),
    );
    return () => {
      unsubPosts();
      unsubCategories();
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (term && !post.title.toLowerCase().includes(term)) return false;
      if (categoryFilter !== 'all' && post.categoryId !== categoryFilter) return false;
      if (statusFilter === 'published' && !post.isPublished) return false;
      if (statusFilter === 'draft' && post.isPublished) return false;
      return true;
    });
  }, [posts, search, categoryFilter, statusFilter]);

  const handleTogglePublish = async (post: Post) => {
    if (busyId) return;
    setBusyId(post.id);
    try {
      if (post.isPublished) {
        await unpublishPost(post.id);
        toast.success(`"${post.title}" unpublished.`);
      } else {
        await publishPost(post.id);
        // Best-effort push announcement (same worker the app uses).
        void notifyPublished(post.id);
        toast.success(`"${post.title}" published.`);
      }
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deletePost(pendingDelete.id);
      toast.success(`"${pendingDelete.title}" deleted.`);
      setPendingDelete(null);
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Posts"
        subtitle="Create, edit, publish and remove content shown in the Android app."
        actions={
          <Link to="/posts/new">
            <Button leftIcon={<PlusIcon className="h-4 w-4" />}>New post</Button>
          </Link>
        }
      />

      <Card className="mb-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            placeholder="Search by title…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            rightSlot={<SearchIcon className="h-4 w-4 text-slate-500" />}
          />
          <Select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name || 'Unnamed'}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </Select>
          <div className="flex items-center justify-end text-xs text-slate-400">
            {filtered.length} of {posts.length} posts
          </div>
        </div>
      </Card>

      <Card className="!p-0">
        {!loaded ? (
          <div className="flex items-center justify-center gap-3 py-20 text-slate-400">
            <Spinner className="h-6 w-6 text-brand-500" />
            <span className="text-sm">Loading posts…</span>
          </div>
        ) : error && posts.length === 0 ? (
          <div className="flex flex-col items-start gap-3 p-6">
            <p className="text-sm text-danger-400">{error}</p>
          </div>
        ) : (
          <PostTable
            posts={filtered}
            categories={categories}
            busyId={busyId}
            onTogglePublish={handleTogglePublish}
            onDelete={setPendingDelete}
          />
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete post"
        danger
        loading={deleting}
        confirmLabel="Delete"
        message={
          <span>
            Delete <strong className="text-white">{pendingDelete?.title}</strong>? This permanently
            removes the post from Firestore and the Android app. This cannot be undone.
          </span>
        }
        onConfirm={handleDelete}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
