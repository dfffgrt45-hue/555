import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = 'حدث خطأ غير متوقع أثناء عرض الصفحة.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed.error?.includes('Quota exceeded')) {
        readable = 'تم الوصول للحد اليومي لقاعدة البيانات. يرجى المحاولة غداً.';
      } else if (parsed.error?.toLowerCase().includes('permission')) {
        readable = 'ليس لديك صلاحية لإتمام هذه العملية حالياً.';
      }
    } catch {
      if (error.message && error.message.length < 180) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-100 p-6">
          <div className="max-w-md w-full rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-rose-500/15 text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold">تعذّر إكمال العرض</h2>
            <p className="text-sm text-zinc-400 leading-relaxed">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ff2d55] text-white text-sm font-semibold hover:bg-[#e11d48] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              إعادة التحميل
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
