import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Category } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  CategoriesIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
  WarningIcon,
} from '@/components/ui/icons';
import {
  countPostsInCategory,
  createCategory,
  deleteCategory,
  subscribeToCategories,
  updateCategory,
} from '@/services/categoryService';
import { describeError } from '@/lib/errors';
import { useToast } from '@/context/ToastContext';
import { formatTimestamp } from '@/lib/format';

type EditorState = { mode: 'create' } | { mode: 'edit'; category: Category } | null;

export function CategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [editor, setEditor] = useState<EditorState>(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [checkingDelete, setCheckingDelete] = useState(false);
  const [blockedCount, setBlockedCount] = useState<number | null>(null);

  useEffect(() => {
    return subscribeToCategories(
      (next) => {
        setCategories(next);
        setLoaded(true);
      },
      (err) => {
        setLoadError(describeError(err));
        setLoaded(true);
      },
    );
  }, []);

  const sorted = useMemo(
    () => [...categories].sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase())),
    [categories],
  );

  const openCreate = () => {
    setName('');
    setFormError(null);
    setEditor({ mode: 'create' });
  };

  const openEdit = (category: Category) => {
    setName(category.name);
    setFormError(null);
    setEditor({ mode: 'edit', category });
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (saving || !editor) return;
    const current = editor;
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setFormError('Category name must be at least 2 characters.');
      return;
    }
    const duplicate = categories.some(
      (category) =>
        category.name.trim().toLowerCase() === trimmed.toLowerCase() &&
        (current.mode === 'create' || category.id !== current.category.id),
    );
    if (duplicate) {
      setFormError('A category with this name already exists.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (current.mode === 'create') {
        await createCategory(trimmed);
        toast.success(`Category "${trimmed}" created.`);
      } else {
        await updateCategory(current.category.id, trimmed);
        toast.success('Category updated.');
      }
      setEditor(null);
    } catch (err) {
      setFormError(describeError(err));
    } finally {
      setSaving(false);
    }
  };

  const requestDelete = async (category: Category) => {
    setCheckingDelete(true);
    setBlockedCount(null);
    try {
      const count = await countPostsInCategory(category.id);
      if (count > 0) {
        setBlockedCount(count);
        setPendingDelete(category);
      } else {
        setPendingDelete(category);
      }
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setCheckingDelete(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteCategory(pendingDelete.id);
      toast.success(`Category "${pendingDelete.name}" deleted.`);
      setPendingDelete(null);
      setBlockedCount(null);
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Categories"
        subtitle="Organise the content shown in the Android app."
        actions={
          <Button leftIcon={<PlusIcon className="h-4 w-4" />} onClick={openCreate}>
            New category
          </Button>
        }
      />

      <Card className="!p-0">
        {!loaded ? (
          <div className="flex items-center justify-center gap-3 py-20 text-slate-400">
            <Spinner className="h-6 w-6 text-brand-500" />
            <span className="text-sm">Loading categories…</span>
          </div>
        ) : loadError && categories.length === 0 ? (
          <div className="p-6">
            <p className="text-sm text-danger-400">{loadError}</p>
          </div>
        ) : sorted.length === 0 ? (
          <EmptyState
            icon={<CategoriesIcon className="h-10 w-10" />}
            title="No categories yet"
            message="Create your first category to start organising posts."
            action={
              <Button leftIcon={<PlusIcon className="h-4 w-4" />} onClick={openCreate}>
                New category
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-ink-800 text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((category) => (
                  <tr key={category.id} className="border-b border-ink-800/70 hover:bg-ink-850/50">
                    <td className="px-4 py-3 font-semibold text-slate-100">
                      {category.name || 'Unnamed'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {formatTimestamp(category.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {formatTimestamp(category.updatedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<EditIcon className="h-4 w-4" />}
                          onClick={() => openEdit(category)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<TrashIcon className="h-4 w-4" />}
                          onClick={() => void requestDelete(category)}
                          disabled={checkingDelete}
                          className="text-danger-400 hover:bg-danger-500/10"
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(editor)}
        onClose={saving ? () => undefined : () => setEditor(null)}
        title={editor?.mode === 'edit' ? 'Edit category' : 'New category'}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditor(null)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" loading={saving}>
              {editor?.mode === 'edit' ? 'Save' : 'Create'}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSave} className="space-y-3" noValidate>
          <Input
            label="Category name"
            placeholder="e.g. Productivity"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={formError}
            disabled={saving}
            autoFocus
          />
          <p className="text-xs text-slate-500">
            The existing Android app reads only the <code className="rounded bg-ink-800 px-1">name</code>{' '}
            field; other properties are untouched.
          </p>
        </form>
      </Modal>

      {blockedCount !== null ? (
        <Modal
          open={Boolean(pendingDelete)}
          onClose={() => {
            setPendingDelete(null);
            setBlockedCount(null);
          }}
          title="Cannot delete category"
          size="sm"
          footer={
            <Button
              variant="ghost"
              onClick={() => {
                setPendingDelete(null);
                setBlockedCount(null);
              }}
            >
              Close
            </Button>
          }
        >
          <div className="flex gap-3 text-sm text-slate-300">
            <WarningIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <span>
              <strong className="text-white">{pendingDelete?.name}</strong> is assigned to{' '}
              <strong className="text-white">{blockedCount}</strong> post
              {blockedCount === 1 ? '' : 's'}. Move or delete those posts first — deleting this
              category now would orphan them.
            </span>
          </div>
        </Modal>
      ) : (
        <ConfirmDialog
          open={Boolean(pendingDelete)}
          title="Delete category"
          danger
          loading={deleting}
          confirmLabel="Delete"
          message={
            <span>
              Delete <strong className="text-white">{pendingDelete?.name}</strong>? No posts are
              assigned to it, so no content will be orphaned. This cannot be undone.
            </span>
          }
          onConfirm={confirmDelete}
          onClose={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
