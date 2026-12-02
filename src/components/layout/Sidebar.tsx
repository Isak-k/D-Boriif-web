import { NavLink } from 'react-router-dom';
import { CategoriesIcon, CloseIcon, DashboardIcon, PostsIcon, SettingsIcon } from '@/components/ui/icons';
import type { ComponentType, SVGProps } from 'react';

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  end?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: DashboardIcon, end: true },
  { to: '/posts', label: 'Posts', icon: PostsIcon },
  { to: '/categories', label: 'Categories', icon: CategoriesIcon },
  { to: '/settings', label: 'App Settings', icon: SettingsIcon },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <aside className="flex h-full w-64 flex-col border-r border-ink-800 bg-ink-950/80">
      <div className="flex items-center gap-3 border-b border-ink-800 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-sm font-black text-white">
          B
        </div>
        <div className="leading-tight">
          <p className="text-sm font-bold text-white">Boriif Tech</p>
          <p className="text-[11px] text-slate-400">Content Manager</p>
        </div>
        {onNavigate && (
          <button
            type="button"
            className="ml-auto rounded-md p-1 text-slate-400 lg:hidden"
            onClick={onNavigate}
            aria-label="Close menu"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-500/15 text-white shadow-[inset_2px_0_0_0_#1769FF]'
                    : 'text-slate-400 hover:bg-ink-800 hover:text-slate-100'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-ink-800 p-4">
        <p className="text-[11px] leading-relaxed text-slate-500">
          Manages the Boriif Tech Android app content through the existing
          Firebase project.
        </p>
      </div>
    </aside>
  );
}
