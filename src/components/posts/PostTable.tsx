import { Link } from 'react-router-dom';
import type { Category, Post } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { EditIcon, EyeIcon, EyeOffIcon, PostsIcon, TrashIcon } from '@/components/ui/icons';
import { formatNumber, formatTimestamp, truncate } from '@/lib/format';

export function PostTable({
  posts,
  categories,
  busyId,
  onTogglePublish,
  onDelete,
}: {
  posts: Post[];
  categories: Category[];
  busyId: string | null;
  onTogglePublish: (post: Post) => void;
  onDelete: (post: Post) => void;
}) {
  const categoryName = (id: string) =>
    categories.find((category) => category.id === id)?.name || 'Uncategorized';

  if (posts.length === 0) {
    return (
      <EmptyState
        icon={<PostsIcon className="h-10 w-10" />}
        title="No posts found"
        message="Create a post, or adjust your search and filters."
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-ink-800 text-xs uppercase tracking-wide text-slate-400">
            <th className="px-3 py-3 font-medium">Post</th>
            <th className="px-3 py-3 font-medium">Category</th>
            <th className="px-3 py-3 font-medium">Status</th>
            <th className="px-3 py-3 font-medium">Views</th>
            <th className="px-3 py-3 font-medium">Likes</th>
            <th className="px-3 py-3 font-medium">Updated</th>
            <th className="px-3 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => {
            const busy = busyId === post.id;
            return (
              <tr key={post.id} className="border-b border-ink-800/70 hover:bg-ink-850/50">
                <td className="px-3 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-ink-700 bg-ink-900">
                      {post.imageUrl ? (
                        <img
                          src={post.imageUrl}
                          alt=""
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-600">
                          <PostsIcon className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-100">
                        {post.title || 'Untitled'}
                      </p>
                      <p className="truncate text-xs text-slate-500">{truncate(post.code, 24)}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-slate-300">{categoryName(post.categoryId)}</td>
                <td className="px-3 py-3">
                  {post.isPublished ? (
                    <Badge tone="published">Published</Badge>
                  ) : (
                    <Badge tone="draft">Draft</Badge>
                  )}
                </td>
                <td className="px-3 py-3 text-slate-300">{formatNumber(post.viewsCount)}</td>
                <td className="px-3 py-3 text-slate-300">{formatNumber(post.likesCount)}</td>
                <td className="px-3 py-3 whitespace-nowrap text-xs text-slate-400">
                  {formatTimestamp(post.updatedAt ?? post.createdAt)}
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link to={`/posts/${post.id}/edit`}>
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<EditIcon className="h-4 w-4" />}
                        disabled={busy}
                      >
                        Edit
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={
                        post.isPublished ? (
                          <EyeOffIcon className="h-4 w-4" />
                        ) : (
                          <EyeIcon className="h-4 w-4" />
                        )
                      }
                      onClick={() => onTogglePublish(post)}
                      disabled={busy}
                    >
                      {post.isPublished ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<TrashIcon className="h-4 w-4" />}
                      onClick={() => onDelete(post)}
                      disabled={busy}
                      className="text-danger-400 hover:bg-danger-500/10"
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
