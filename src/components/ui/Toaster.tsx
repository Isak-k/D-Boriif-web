import { useToast, type ToastKind } from '@/context/ToastContext';
import { CheckIcon, CloseIcon, InfoIcon, WarningIcon } from './icons';

const kindStyles: Record<ToastKind, { wrapper: string; icon: React.ReactNode }> = {
  success: {
    wrapper: 'border-success-500/40 bg-success-500/10 text-success-400',
    icon: <CheckIcon className="h-5 w-5" />,
  },
  error: {
    wrapper: 'border-danger-500/40 bg-danger-500/10 text-danger-400',
    icon: <WarningIcon className="h-5 w-5" />,
  },
  info: {
    wrapper: 'border-ice-400/40 bg-ice-400/10 text-ice-400',
    icon: <InfoIcon className="h-5 w-5" />,
  },
};

export function Toaster() {
  const { toasts, dismiss } = useToast();

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end">
      {toasts.map((toast) => {
        const style = kindStyles[toast.kind];
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border px-4 py-3 shadow-panel backdrop-blur ${style.wrapper}`}
            role="status"
          >
            <span className="mt-0.5">{style.icon}</span>
            <p className="flex-1 text-sm font-medium text-slate-100">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="text-slate-400 transition hover:text-white"
              aria-label="Dismiss"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
