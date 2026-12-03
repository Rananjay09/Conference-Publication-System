import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useDemoRole } from '../../context/DemoRoleContext';

export default function ToastBanner() {
  const { toast, dismissToast } = useDemoRole();
  if (!toast) return null;

  const styles = {
    success: 'bg-emerald-900 text-white border-emerald-700',
    error: 'bg-red-900 text-white border-red-700',
    info: 'bg-navy-900 text-white border-navy-700',
  };

  const Icon =
    toast.type === 'error'
      ? AlertCircle
      : toast.type === 'info'
      ? Info
      : CheckCircle2;

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full px-4 sm:px-0">
      <div
        className={`flex items-start gap-3 px-4 py-3 rounded-md border shadow-lg text-sm ${
          styles[toast.type] || styles.success
        }`}
        role="status"
      >
        <Icon className="w-4 h-4 shrink-0 mt-0.5" />
        <p className="flex-1 leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={dismissToast}
          className="opacity-75 hover:opacity-100"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
