import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { Toaster } from '@/components/ui/Toaster';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { PostsPage } from '@/pages/PostsPage';
import { PostEditorPage } from '@/pages/PostEditorPage';
import { CategoriesPage } from '@/pages/CategoriesPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { firebaseConfigured } from '@/config/env';
import { WarningIcon } from '@/components/ui/icons';

function ConfigMissingScreen() {
  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center p-6">
      <div className="panel max-w-lg p-6">
        <div className="mb-3 flex items-center gap-2 text-amber-300">
          <WarningIcon className="h-6 w-6" />
          <h1 className="text-lg font-bold text-white">Firebase is not configured</h1>
        </div>
        <p className="text-sm text-slate-300">
          Create a <code className="rounded bg-ink-800 px-1">.env.local</code> file (copy from{' '}
          <code className="rounded bg-ink-800 px-1">.env.example</code>) and provide the Firebase web
          configuration for project <strong>borif-tech</strong>, then restart the dev server.
        </p>
      </div>
    </div>
  );
}

export function App() {
  if (!firebaseConfigured) {
    return <ConfigMissingScreen />;
  }

  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="posts" element={<PostsPage />} />
                <Route path="posts/new" element={<PostEditorPage />} />
                <Route path="posts/:postId/edit" element={<PostEditorPage />} />
                <Route path="categories" element={<CategoriesPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="dashboard" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </AuthProvider>
    </ToastProvider>
  );
}
