import React, { useMemo, useState } from 'react';
import { X, Heart, Send, Pin, Trash2, Lock, MessageSquareOff, CornerDownLeft } from 'lucide-react';
import { VideoComment, VideoPost } from '../types';
import { Avatar } from './Avatar';
import { formatCompactCount, formatRelativeArabic, SCHEMA_LIMITS } from '../lib/format';

interface CommentsDrawerProps {
  video: VideoPost | null;
  comments: VideoComment[];
  likedCommentIds: Set<string>;
  currentUserId: string | null;
  onClose: () => void;
  onAddComment: (text: string, parentId?: string) => void;
  onToggleLikeComment: (comment: VideoComment) => void;
  onPinComment: (comment: VideoComment) => void;
  onDeleteComment: (comment: VideoComment) => void;
  onSelectUser: (uid: string) => void;
  onRequireAuth: () => void;
}

const QUICK_EMOJIS = ['🔥', '👏', '❤️', '😍', '✨', '🙌', '👌', '😂'];

export function CommentsDrawer({
  video,
  comments,
  likedCommentIds,
  currentUserId,
  onClose,
  onAddComment,
  onToggleLikeComment,
  onPinComment,
  onDeleteComment,
  onSelectUser,
  onRequireAuth,
}: CommentsDrawerProps) {
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<VideoComment | null>(null);
  const [sortBy, setSortBy] = useState<'top' | 'recent'>('top');

  const isVideoOwner = Boolean(video && currentUserId && video.authorId === currentUserId);

  const sortedTopLevel = useMemo(() => {
    const top = comments.filter((c) => !c.parentId);
    return [...top].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      if (sortBy === 'top') return b.likesCount - a.likesCount;
      return b.createdAtMs - a.createdAtMs;
    });
  }, [comments, sortBy]);

  if (!video) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      onRequireAuth();
      return;
    }
    const clean = text.trim();
    if (!clean) return;
    onAddComment(clean.slice(0, SCHEMA_LIMITS.commentMax), replyTo?.id);
    setText('');
    setReplyTo(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-stretch lg:justify-end">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-xs" onClick={onClose} />

      <div className="relative z-10 w-full lg:w-[420px] h-[76dvh] lg:h-full rounded-t-3xl lg:rounded-none bg-white dark:bg-[#111114] border-t lg:border-t-0 lg:border-r border-zinc-200 dark:border-zinc-800 flex flex-col animate-sheet-up lg:animate-drawer-in">
        {/* Mobile drag handle */}
        <div className="lg:hidden w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mt-2.5" />

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="font-display font-bold text-base text-zinc-950 dark:text-white">
              التعليقات <span className="font-mono-num text-sm text-zinc-500 font-medium ms-1">{formatCompactCount(video.commentsCount)}</span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setSortBy('top')}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                  sortBy === 'top' ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white' : 'text-zinc-500'
                }`}
              >
                الأبرز
              </button>
              <button
                type="button"
                onClick={() => setSortBy('recent')}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                  sortBy === 'recent' ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white' : 'text-zinc-500'
                }`}
              >
                الأحدث
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق التعليقات"
              className="w-9 h-9 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Comments List */}
        <div className="flex-1 overflow-y-auto thin-scrollbar px-4 py-3 space-y-4">
          {!video.allowComments ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 py-12">
              <MessageSquareOff className="w-10 h-10 mb-3 opacity-60" />
              <p className="text-sm font-semibold">التعليقات متوقفة على هذا المقطع</p>
            </div>
          ) : sortedTopLevel.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 py-12">
              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">لا توجد تعليقات بعد</p>
              <p className="text-xs mt-1">كن أول من يشارك رأيه على هذا المقطع</p>
            </div>
          ) : (
            sortedTopLevel.map((comment) => {
              const replies = comments.filter((c) => c.parentId === comment.id);
              const liked = likedCommentIds.has(comment.id);
              const canDelete = Boolean(currentUserId && (comment.authorId === currentUserId || isVideoOwner));
              return (
                <div key={comment.id} className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <button type="button" onClick={() => onSelectUser(comment.authorId)} className="cursor-pointer shrink-0">
                      <Avatar src={comment.authorAvatar} name={comment.authorName} size="sm" verified={comment.authorVerified} />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onSelectUser(comment.authorId)}
                          className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:underline cursor-pointer"
                        >
                          {comment.authorName}
                        </button>
                        {comment.authorId === video.authorId && (
                          <span className="text-[11px] font-semibold text-[#ff2d55]">· المُنشئ</span>
                        )}
                        {comment.isPinned && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-500 font-medium">
                            · <Pin className="w-3 h-3" /> مثبت
                          </span>
                        )}
                      </div>

                      <p className="text-[14px] text-zinc-900 dark:text-zinc-100 leading-relaxed mt-0.5 break-words">
                        {comment.text}
                      </p>

                      <div className="flex items-center gap-4 mt-1.5 text-[12px] text-zinc-500">
                        <span>{formatRelativeArabic(comment.createdAtMs)}</span>
                        <button
                          type="button"
                          onClick={() => setReplyTo(comment)}
                          className="font-semibold hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                        >
                          رد
                        </button>
                        {isVideoOwner && !comment.parentId && (
                          <button
                            type="button"
                            onClick={() => onPinComment(comment)}
                            className="hover:text-amber-500 cursor-pointer"
                          >
                            {comment.isPinned ? 'إلغاء التثبيت' : 'تثبيت'}
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteComment(comment)}
                            aria-label="حذف التعليق"
                            className="hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLikeComment(comment)}
                      className="flex flex-col items-center gap-0.5 shrink-0 pt-1 text-zinc-500 hover:text-[#ff2d55] cursor-pointer"
                    >
                      <Heart className={`w-4 h-4 ${liked ? 'fill-[#ff2d55] text-[#ff2d55]' : ''}`} />
                      <span className="font-mono-num text-[11px]">{formatCompactCount(comment.likesCount)}</span>
                    </button>
                  </div>

                  {/* Replies */}
                  {replies.length > 0 && (
                    <div className="ms-11 space-y-2.5 border-r border-zinc-200 dark:border-zinc-800 pe-3">
                      {replies.map((reply) => {
                        const replyLiked = likedCommentIds.has(reply.id);
                        return (
                          <div key={reply.id} className="flex items-start gap-2">
                            <Avatar src={reply.authorAvatar} name={reply.authorName} size="xs" verified={reply.authorVerified} />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{reply.authorName}</p>
                              <p className="text-[13px] text-zinc-900 dark:text-zinc-100 mt-0.5 break-words">{reply.text}</p>
                              <span className="text-[11px] text-zinc-500">{formatRelativeArabic(reply.createdAtMs)}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleLikeComment(reply)}
                              className="flex flex-col items-center text-zinc-500 hover:text-[#ff2d55] cursor-pointer"
                            >
                              <Heart className={`w-3.5 h-3.5 ${replyLiked ? 'fill-[#ff2d55] text-[#ff2d55]' : ''}`} />
                              <span className="font-mono-num text-[10px]">{formatCompactCount(reply.likesCount)}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Composer */}
        {video.allowComments && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 p-3 pb-safe shrink-0 space-y-2">
            {replyTo && (
              <div className="flex items-center justify-between text-xs text-zinc-500 bg-zinc-100 dark:bg-zinc-900 px-3 py-1.5 rounded-lg">
                <span className="flex items-center gap-1.5 truncate">
                  <CornerDownLeft className="w-3.5 h-3.5" />
                  الرد على {replyTo.authorName}
                </span>
                <button type="button" onClick={() => setReplyTo(null)} className="hover:text-white cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center justify-between px-1">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setText((prev) => `${prev}${emoji}`)}
                  className="text-lg hover:scale-125 transition-transform cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>

            {currentUserId ? (
              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={text}
                  maxLength={SCHEMA_LIMITS.commentMax}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="أضف تعليقاً..."
                  className="flex-1 h-11 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-white placeholder:text-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
                />
                <button
                  type="submit"
                  disabled={!text.trim()}
                  aria-label="إرسال التعليق"
                  className="w-11 h-11 rounded-xl bg-[#ff2d55] text-white flex items-center justify-center hover:bg-[#e11d48] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={onRequireAuth}
                className="w-full h-11 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm font-semibold text-zinc-700 dark:text-zinc-200 flex items-center justify-center gap-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                سجّل الدخول للتعليق والتفاعل
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
