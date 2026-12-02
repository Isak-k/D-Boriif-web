import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Spinner } from '@/components/ui/Spinner';

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-slate-400">
      <Spinner className="h-8 w-8 text-brand-500" />
      <p className="text-sm">Verifying administrator access…</p>
    </div>
  );
}

/**
 * Guards every dashboard route. Access is granted ONLY when the signed-in user
 * is confirmed as an administrator against Firebase (see AuthContext). Missing
 * sign-in or failed authorization both redirect to the login page.
 */
export function ProtectedRoute() {
  const { user, admin, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <FullScreenLoader />;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (!admin.isAdmin) {
    return <Navigate to="/login" replace state={{ unauthorized: true }} />;
  }
  return <Outlet />;
}
