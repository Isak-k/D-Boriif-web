import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Category, Post, PostType } from '@/types';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { ImageUploader, type ImageValue } from './ImageUploader';
import { validateOptionalDownloadUrl, validateOptionalHttpUrl } from '@/lib/validators';
import { InfoIcon } from '@/components/ui/icons';

export interface PostFormValues {
  title: string;
  code: string;
  shortDescription: string;
  description: string;
  postType: PostType;
  categoryId: string;
  imageUrl: string | null;
  imagePath: string | null;
  playStoreUrl: string;
  externalUrl: string;
  isPublished: boolean;
}

interface Errors {
  title?: string;
  shortDescription?: string;
  description?: string;
  categoryId?: string;
  playStoreUrl?: string | null;
  externalUrl?: string | null;
}

export function PostForm({
  initial,
  categories,
  submitting,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<PostFormValues>;
  categories: Category[];
  submitting: boolean;
  submitLabel: string;
  onSubmit: (values: PostFormValues) => void | Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [code, setCode] = useState(initial?.code ?? '');
  const [shortDescription, setShortDescription] = useState(initial?.shortDescription ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [postType, setPostType] = useState<PostType>(initial?.postType ?? 'app');
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [image, setImage] = useState<ImageValue>({
    imageUrl: initial?.imageUrl ?? null,
    imagePath: initial?.imagePath ?? null,
  });
  const [playStoreUrl, setPlayStoreUrl] = useState(initial?.playStoreUrl ?? '');
  const [externalUrl, setExternalUrl] = useState(initial?.externalUrl ?? '');
  const [isPublished, setIsPublished] = useState(initial?.isPublished ?? true);
  const [errors, setErrors] = useState<Errors>({});

  const validate = (): boolean => {
    const next: Errors = {};
    if (title.trim().length < 2) next.title = 'Title must be at least 2 characters.';
    if (!shortDescription.trim()) next.shortDescription = 'Short description is required.';
    if (!description.trim()) next.description = 'Full description is required.';
    if (!categoryId) next.categoryId = 'Please select a category.';
    const playError = validateOptionalDownloadUrl(playStoreUrl);
    if (playError) next.playStoreUrl = playError;
    const extError = validateOptionalHttpUrl(externalUrl);
    if (extError) next.externalUrl = extError;
    setErrors(next);
    return Object.values(next).every((value) => !value);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (!validate()) return;
    void onSubmit({
      title: title.trim(),
      code: code.trim(),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      postType,
      categoryId,
      imageUrl: image.imageUrl,
      imagePath: image.imagePath,
      playStoreUrl: playStoreUrl.trim(),
      externalUrl: externalUrl.trim(),
      isPublished,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="space-y-4">
            <Input
              label="Post title"
              placeholder="e.g. Boriif Cleaner"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              error={errors.title}
              disabled={submitting}
            />
            <Input
              label="Post code (optional)"
              placeholder="Leave blank to generate automatically"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              hint="Short display code, e.g. APP-01."
              disabled={submitting}
            />
            <Textarea
              label="Short description"
              placeholder="Brief summary shown on the home cards"
              rows={3}
              value={shortDescription}
              onChange={(event) => setShortDescription(event.target.value)}
              error={errors.shortDescription}
              disabled={submitting}
            />
            <Textarea
              label="Full description"
              placeholder="Detailed overview, features, guide…"
              rows={9}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              error={errors.description}
              disabled={submitting}
            />
          </Card>

          <Card className="space-y-4">
            <div className="flex items-start gap-2 rounded-lg border border-ice-400/30 bg-ice-400/5 px-3 py-2 text-xs text-ice-300">
              <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                These two links are independent. <strong>Get Now</strong> uses the Play Store URL;
                <strong> Visit Website</strong> uses the external website URL. One is never saved
                into the other.
              </span>
            </div>
            <Input
              label="Play Store URL — “Get Now”"
              placeholder="https://play.google.com/store/apps/details?id=…"
              value={playStoreUrl}
              onChange={(event) => setPlayStoreUrl(event.target.value)}
              error={errors.playStoreUrl}
              hint="Google Play link, package name, or download URL."
              disabled={submitting}
            />
            <Input
              label="External website URL — “Visit Website”"
              placeholder="https://example.com"
              value={externalUrl}
              onChange={(event) => setExternalUrl(event.target.value)}
              error={errors.externalUrl}
              hint="Website link only (http/https)."
              disabled={submitting}
            />
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <ImageUploader value={image} onChange={setImage} disabled={submitting} />
          </Card>

          <Card className="space-y-4">
            <Select
              label="Category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              error={errors.categoryId}
              disabled={submitting}
            >
              <option value="">Select a category…</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name || 'Unnamed'}
                </option>
              ))}
            </Select>
            {categories.length === 0 && (
              <p className="text-xs text-amber-300">
                No categories yet.{' '}
                <Link to="/categories" className="underline">
                  Create a category
                </Link>{' '}
                first.
              </p>
            )}

            <Select
              label="Post type"
              value={postType}
              onChange={(event) => setPostType(event.target.value as PostType)}
              disabled={submitting}
            >
              <option value="app">App</option>
              <option value="article">Article</option>
              <option value="job">Job</option>
            </Select>

            <div>
              <span className="field-label">Publication status</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsPublished(true)}
                  disabled={submitting}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    isPublished
                      ? 'border-success-500/50 bg-success-500/15 text-success-400'
                      : 'border-ink-700 text-slate-400 hover:bg-ink-800'
                  }`}
                >
                  Published
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublished(false)}
                  disabled={submitting}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    !isPublished
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                      : 'border-ink-700 text-slate-400 hover:bg-ink-800'
                  }`}
                >
                  Draft
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Published posts are visible in the Android app.
              </p>
            </div>
          </Card>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="submit" loading={submitting} fullWidth>
              {submitLabel}
            </Button>
            <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting} fullWidth>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}

/** Build form values from an existing Post (used when editing). */
export function postToFormValues(post: Post): PostFormValues {
  return {
    title: post.title,
    code: post.code,
    shortDescription: post.shortDescription,
    description: post.description,
    postType: post.postType,
    categoryId: post.categoryId,
    imageUrl: post.imageUrl,
    imagePath: post.imagePath,
    playStoreUrl: post.playStoreUrl ?? '',
    externalUrl: post.externalUrl ?? '',
    isPublished: post.isPublished,
  };
}
