import { X, Copy, Repeat2, Sparkles, Scissors, Download, Flag, Send } from 'lucide-react';
import { UserProfile, VideoPost } from '../types';
import { Avatar } from './Avatar';

interface ShareSheetProps {
  video: VideoPost | null;
  recipients: UserProfile[];
  onClose: () => void;
  onCopyLink: () => void;
  onRepost: () => void;
  onStartDuet: () => void;
  onDownload: () => void;
  onReport: () => void;
  onSendToUser: (user: UserProfile) => void;
}

export function ShareSheet({
  video,
  recipients,
  onClose,
  onCopyLink,
  onRepost,
  onStartDuet,
  onDownload,
  onReport,
  onSendToUser,
}: ShareSheetProps) {
  if (!video) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-t-3xl lg:rounded-3xl bg-white dark:bg-[#141417] border border-zinc-200 dark:border-zinc-800 p-5 pb-safe space-y-5 animate-sheet-up">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-zinc-950 dark:text-white">مشاركة المقطع</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Send to friends row */}
        <div>
          <p className="text-xs font-semibold text-zinc-500 mb-3">إرسال سريع في الرسائل</p>
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
            {recipients.slice(0, 6).map((user) => (
              <button
                key={user.uid}
                type="button"
                onClick={() => onSendToUser(user)}
                className="flex flex-col items-center gap-1.5 w-16 shrink-0 group cursor-pointer"
              >
                <div className="relative">
                  <Avatar src={user.avatarUrl} name={user.displayName} size="md" />
                  <span className="absolute -bottom-0.5 -start-0.5 w-5 h-5 rounded-full bg-[#ff2d55] text-white flex items-center justify-center opacity-90 group-hover:scale-110 transition-transform">
                    <Send className="w-2.5 h-2.5" />
                  </span>
                </div>
                <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 truncate w-full text-center">
                  {user.displayName.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Action Grid */}
        <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={onCopyLink}
            className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 transition-colors cursor-pointer"
          >
            <Copy className="w-5 h-5" />
            <span className="text-xs font-medium whitespace-nowrap">نسخ الرابط</span>
          </button>

          <button
            type="button"
            onClick={onRepost}
            className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 transition-colors cursor-pointer"
          >
            <Repeat2 className="w-5 h-5 text-emerald-500" />
            <span className="text-xs font-medium whitespace-nowrap">إعادة نشر</span>
          </button>

          <button
            type="button"
            disabled={!video.allowDuet}
            onClick={onStartDuet}
            className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-40 text-zinc-900 dark:text-zinc-100 transition-colors cursor-pointer"
          >
            <Sparkles className="w-5 h-5 text-[#ff2d55]" />
            <span className="text-xs font-medium whitespace-nowrap">دويتو</span>
          </button>

          <button
            type="button"
            disabled={!video.allowStitch}
            onClick={onStartDuet}
            className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-40 text-zinc-900 dark:text-zinc-100 transition-colors cursor-pointer"
          >
            <Scissors className="w-5 h-5 text-sky-400" />
            <span className="text-xs font-medium whitespace-nowrap">دمج مقطع</span>
          </button>

          <button
            type="button"
            disabled={!video.allowDownload}
            onClick={onDownload}
            className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-40 text-zinc-900 dark:text-zinc-100 transition-colors cursor-pointer"
          >
            <Download className="w-5 h-5" />
            <span className="text-xs font-medium whitespace-nowrap">حفظ بالجهاز</span>
          </button>

          <button
            type="button"
            onClick={onReport}
            className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 hover:bg-rose-500/15 text-rose-500 transition-colors cursor-pointer"
          >
            <Flag className="w-5 h-5" />
            <span className="text-xs font-medium whitespace-nowrap">إبلاغ</span>
          </button>
        </div>
      </div>
    </div>
  );
}
