import { useState } from 'react';
import { X, ShieldCheck } from 'lucide-react';

interface AuthModalProps {
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
}

export function AuthModal({ onClose, onGoogleSignIn }: AuthModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await onGoogleSignIn();
      onClose();
    } catch {
      setError('تعذّر إتمام تسجيل الدخول. تأكد من السماح بالنوافذ المنبثقة وأعد المحاولة.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm rounded-3xl bg-white dark:bg-[#141417] border border-zinc-200 dark:border-zinc-800 p-6 text-center space-y-5 animate-sheet-up">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="w-9 h-9 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center absolute top-4 start-4 text-zinc-500 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#ff2d55] text-white flex items-center justify-center font-display font-extrabold text-3xl">
          ن
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display font-bold text-xl">انضم إلى نبض</h2>
          <p className="text-sm text-zinc-500 leading-relaxed">
            سجّل الدخول لنشر المقاطع، التفاعل بالتعليقات والإعجابات، المراسلة الخاصة، والبث المباشر.
          </p>
        </div>

        {error && (
          <p className="text-xs text-rose-500 bg-rose-500/10 rounded-xl px-3 py-2">{error}</p>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleLogin()}
          className="w-full h-12 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-sm font-bold flex items-center justify-center gap-2.5 hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{loading ? 'جاري تسجيل الدخول...' : 'المتابعة باستخدام Google'}</span>
        </button>

        <p className="text-[11px] text-zinc-400 leading-relaxed">
          بياناتك الخاصة محمية ومعزولة، ولا يظهر بريدك الإلكتروني أبداً للمستخدمين الآخرين.
        </p>
      </div>
    </div>
  );
}
