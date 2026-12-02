import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { Card } from '@/components/ui/Card';
import {
  ChartIcon,
  CategoriesIcon,
  EyeIcon,
  PostsIcon,
} from '@/components/ui/icons';
import { fetchDashboardStats } from '@/services/statsService';
import { describeError } from '@/lib/errors';
import { formatNumber } from '@/lib/format';
import type { DashboardStats } from '@/types';

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await fetchDashboardStats());
    } catch (err) {
      setError(describeError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Live statistics from your Boriif Tech content database."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void load()} disabled={loading}>
            Refresh
          </Button>
        }
      />

      {loading && !stats ? (
        <div className="flex items-center justify-center gap-3 py-24 text-slate-400">
          <Spinner className="h-6 w-6 text-brand-500" />
          <span className="text-sm">Loading statistics…</span>
        </div>
      ) : error ? (
        <Card className="flex flex-col items-start gap-3">
          <p className="text-sm text-danger-400">{error}</p>
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            Try again
          </Button>
        </Card>
      ) : stats ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Published Posts"
              value={formatNumber(stats.publishedPosts)}
              icon={<ChartIcon className="h-5 w-5" />}
              tone="success"
            />
            <StatCard
              label="Unpublished Posts"
              value={formatNumber(stats.unpublishedPosts)}
              icon={<ChartIcon className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="Total Posts"
              value={formatNumber(stats.totalPosts)}
              icon={<PostsIcon className="h-5 w-5" />}
              tone="brand"
            />
            <StatCard
              label="Categories"
              value={formatNumber(stats.totalCategories)}
              icon={<CategoriesIcon className="h-5 w-5" />}
              tone="ice"
            />
            <StatCard
              label="Total Views"
              value={formatNumber(stats.totalViews)}
              icon={<EyeIcon className="h-5 w-5" />}
              tone="slate"
            />
            <StatCard
              label="Total Likes"
              value={formatNumber(stats.totalLikes)}
              icon={<ChartIcon className="h-5 w-5" />}
              tone="brand"
            />
          </div>

          <Card className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Manage content</h2>
              <p className="mt-1 text-sm text-slate-400">
                Changes you make here appear in the Android app through its existing Firestore
                integration.
              </p>
            </div>
            <div className="flex gap-2">
              <Link to="/posts">
                <Button size="sm">Manage posts</Button>
              </Link>
              <Link to="/settings">
                <Button size="sm" variant="secondary">
                  App settings
                </Button>
              </Link>
            </div>
          </Card>
        </>
      ) : null}
    </div>
  );
}
