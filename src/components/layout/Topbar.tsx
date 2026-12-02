import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LogoutIcon, MenuIcon } from '@/components/ui/icons';
import { describeError } from '@/lib/errors';

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { user, admin, signOut } = useAuth();
  const toast = useToast();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      toast.error(describeError(error));
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-ink-800 bg-ink-900/85 px-4 backdrop-blur lg:px-6">
      <button
        type="button"
        className="rounded-md p-2 text-slate-300 hover:bg-ink-800 lg:hidden"
        onClick={onOpenMenu}
        aria-label="Open menu"
      >
        <MenuIcon className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">Boriif Tech Content Manager</p>
        <p className="truncate text-xs text-slate-400">{user?.email ?? 'Not signed in'}</p>
      </div>

      {admin.isSuperAdmin ? (
        <Badge tone="accent">Super Admin</Badge>
      ) : admin.hasAdminDocument ? (
        <Badge tone="published">Admin</Badge>
      ) : null}

      <Button
        variant="secondary"
        size="sm"
        leftIcon={<LogoutIcon className="h-4 w-4" />}
        onClick={handleSignOut}
      >
        <span className="hidden sm:inline">Sign out</span>
      </Button>
    </header>
  );
}
