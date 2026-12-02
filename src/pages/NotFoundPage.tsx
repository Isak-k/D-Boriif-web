import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-5xl font-black text-brand-500">404</p>
      <h1 className="text-lg font-semibold text-white">Page not found</h1>
      <p className="max-w-sm text-sm text-slate-400">
        The page you requested does not exist in the Boriif Tech Content Manager.
      </p>
      <Link to="/">
        <Button variant="secondary">Back to dashboard</Button>
      </Link>
    </div>
  );
}
