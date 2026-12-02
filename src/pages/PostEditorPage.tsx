import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Category } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { PostForm, postToFormValues, type PostFormValues } from '@/components/posts/PostForm';
import { subscribeToCategories } from '@/services/categoryService';
import { createPost, fetchPostById, updatePost } from '@/services/postService';
import { describeError } from '@/lib/errors';
import { useToast } from '@/context/ToastContext';
import { InfoIcon, PostsIcon } from '@/components/ui/icons';

/** Create / edit a post. Field names mirror the Android app's Post model. */
export function PostEditorPage() {
  const { postId } = useParams<{ postId: string }>();
  const isEditing = Boolean(postId);
  const navigate = useNavigate();
  const toast = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [initial, setInitial] = useState<Partial<PostFormValues> | undefined>(undefined);
  const [loading, setLoading] = useState(isEditing);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  /**
   * Stable idempotency key for this create session so a repeated submission
   * (slow network or a double click) cannot create two documents - the same
   * behaviour as the Android app.
   */
  const createKeyRef = useRef<string>(`post_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

  useEffect(() => {
    return subscribeToCategories(setCategories, (err) => setLoadError(describeError(err)));
  }, []);

  useEffect(() => {
    if (!postId) return;
    let active = true;
    setLoading(true);
    setNotFound(false);
    setLoadError(null);
    fetchPostById(postId)
      .then((post) => {
        if (!active) return;
        if (!post) {
          setNotFound(true);
        } else {
          setInitial(postToFormValues(post));
        }
      })
      .catch((err) => {
        if (active) setLoadError(describeError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [postId]);

  const handleSubmit = async (values: PostFormValues) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      if (isEditing && postId) {
        await updatePost(postId, {
          title: values.title,
          shortDescription: values.shortDescription,
          description: values.description,
          postType: values.postType,
          categoryId: values.categoryId,
          code: values.code,
          imageUrl: values.imageUrl,
          imagePath: values.imagePath,
          playStoreUrl: values.playStoreUrl,
          externalUrl: values.externalUrl,
          isPublished: values.isPublished,
        });
        toast.success('Post updated.');
      } else {
        await createPost({
          title: values.title,
          shortDescription: values.shortDescription,
          description: values.description,
          postType: values.postType,
          categoryId: values.categoryId,
          code: values.code,
          imageUrl: values.imageUrl,
          imagePath: values.imagePath,
          playStoreUrl: values.playStoreUrl,
          externalUrl: values.externalUrl,
          isPublished: values.isPublished,
          idempotencyKey: createKeyRef.current,
        });
        toast.success('Post created.');
      }
      navigate('/posts');
    } catch (err) {
      toast.error(describeError(err));
      setSubmitting(false);
    }
  };

  if (isEditing && loading) {
    return (
      <div>
        <PageHeader title="Edit post" />
        <Card className="flex items-center justify-center gap-3 py-20 text-slate-400">
          <Spinner className="h-6 w-6 text-brand-500" />
          <span className="text-sm">Loading post…</span>
        </Card>
      </div>
    );
  }

  if (isEditing && notFound) {
    return (
      <div>
        <PageHeader title="Edit post" />
        <Card>
          <EmptyState
            icon={<PostsIcon className="h-10 w-10" />}
            title="Post not found"
            message="This post may have been deleted."
            action={
              <Link to="/posts">
                <Button variant="secondary">Back to posts</Button>
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  if (isEditing && loadError && !initial) {
    return (
      <div>
        <PageHeader title="Edit post" />
        <Card className="space-y-4">
          <p className="text-sm text-danger-400">{loadError}</p>
          <Link to="/posts">
            <Button variant="secondary">Back to posts</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={isEditing ? 'Edit post' : 'New post'}
        subtitle="Changes are written to the same Firestore documents the Android app reads."
        actions={
          <Link to="/posts">
            <Button variant="ghost">Cancel</Button>
          </Link>
        }
      />

      <div className="mb-4 flex items-start gap-2 rounded-lg border border-ice-400/30 bg-ice-400/5 px-3 py-2 text-xs text-ice-300">
        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Field names and types are preserved exactly, so posts created here appear in the Android app
          through its existing Firestore integration.
        </span>
      </div>

      <PostForm
        initial={initial}
        categories={categories}
        submitting={submitting}
        submitLabel={isEditing ? 'Save changes' : 'Create post'}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/posts')}
      />
    </div>
  );
}
