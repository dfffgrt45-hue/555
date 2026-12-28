import { useMemo, useState } from 'react';
import {
  Play,
  Lock,
  Grid,
  Bookmark,
  Heart,
  Repeat2,
  FileEdit,
  Settings,
  BarChart3,
  MessageCircle,
  Edit3,
  ArrowRight,
  LogIn,
  Link as LinkIcon,
  ShieldCheck,
} from 'lucide-react';
import { DraftVideo, UserProfile, VideoPost } from '../types';
import { Avatar } from './Avatar';
import { formatCompactCount } from '../lib/format';

interface ProfileViewProps {
  profile: UserProfile | null;
  isOwnProfile: boolean;
  isFollowing: boolean;
  isBlocked: boolean;
  myVideos: VideoPost[];
  likedVideos: VideoPost[];
  bookmarkedVideos: VideoPost[];
  repostedVideos: VideoPost[];
  drafts: DraftVideo[];
  onBack?: () => void;
  onToggleFollow: () => void;
  onToggleBlock: () => void;
  onMessage: () => void;
  onOpenEdit: () => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onSelectVideo: (video: VideoPost) => void;
  onOpenDraft: (draft: DraftVideo) => void;
  onDeleteDraft: (id: string) => void;
}

type ProfileTab = 'videos' | 'reposts' | 'saved' | 'liked' | 'drafts' | 'analytics';

export function ProfileView({
  profile,
  isOwnProfile,
  isFollowing,
  isBlocked,
  myVideos,
  likedVideos,
  bookmarkedVideos,
  repostedVideos,
  drafts,
  onBack,
  onToggleFollow,
  onToggleBlock,
  onMessage,
  onOpenEdit,
  onOpenSettings,
  onOpenAuth,
  onSelectVideo,
  onOpenDraft,
  onDeleteDraft,
}: ProfileViewProps) {
  const [tab, setTab] = useState<ProfileTab>('videos');

  const analytics = useMemo(() => {
    const views = myVideos.reduce((acc, v) => acc + v.viewsCount, 0);
    const likes = myVideos.reduce((acc, v) => acc + v.likesCount, 0);
    const comments = myVideos.reduce((acc, v) => acc + v.commentsCount, 0);
    const bookmarks = myVideos.reduce((acc, v) => acc + v.bookmarksCount, 0);
    const shares = myVideos.reduce((acc, v) => acc + v.sharesCount, 0);
    const engagementRate = views > 0 ? (((likes + comments + shares) / views) * 100).toFixed(1) : '0.0';
    return { views, likes, comments, bookmarks, shares, engagementRate };
  }, [myVideos]);

  if (!profile) {
    return (
      <div className="flex-1 min-h-screen bg-white dark:bg-[#09090b] text-zinc-950 dark:text-zinc-50 flex flex-col items-center justify-center p-6 text-center pb-24">
        <div className="w-20 h-20 rounded-full bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center mb-4">
          <ShieldCheck className="w-9 h-9 text-[#ff2d55]" />
        </div>
        <h1 className="font-display font-bold text-2xl mb-2">حسابك في نبض</h1>
        <p className="text-sm text-zinc-500 max-w-sm leading-relaxed mb-6">
          سجّل الدخول بحساب Google لنشر مقاطعك، حفظ المفضلة، إرسال الرسائل المباشرة، وإدارة الخصوصية والصلاحيات الكاملة.
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenAuth}
            className="h-11 px-6 rounded-xl bg-[#ff2d55] hover:bg-[#e11d48] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors"
          >
            <LogIn className="w-4 h-4" />
            تسجيل الدخول
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="h-11 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            الإعدادات
          </button>
        </div>
      </div>
    );
  }

  const tabs: { id: ProfileTab; label: string; icon: typeof Grid; ownerOnly?: boolean }[] = [
    { id: 'videos', label: 'المقاطع', icon: Grid },
    { id: 'reposts', label: 'إعادة النشر', icon: Repeat2 },
    { id: 'saved', label: 'المحفوظات', icon: Bookmark, ownerOnly: true },
    { id: 'liked', label: 'الإعجابات', icon: Heart },
    { id: 'drafts', label: 'المسودات', icon: FileEdit, ownerOnly: true },
    { id: 'analytics', label: 'التحليلات', icon: BarChart3, ownerOnly: true },
  ];

  const visibleTabs = tabs.filter((t) => !t.ownerOnly || isOwnProfile);

  const displayVideos =
    tab === 'videos'
      ? myVideos
      : tab === 'reposts'
      ? repostedVideos
      : tab === 'saved'
      ? bookmarkedVideos
      : tab === 'liked'
      ? likedVideos
      : [];

  const likesHidden = !isOwnProfile && profile.hideLikedVideos && tab === 'liked';

  return (
    <div className="flex-1 min-h-screen bg-white dark:bg-[#09090b] text-zinc-950 dark:text-zinc-50 pb-24 lg:pb-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
        {/* Top bar for sub-profile or settings */}
        <div className="flex items-center justify-between">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 text-sm font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              عودة
            </button>
          ) : (
            <span className="font-display font-bold text-lg">ملفي الشخصي</span>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="الإعدادات والخصوصية"
            className="w-10 h-10 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900 flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {/* Profile Header */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-right">
          <Avatar src={profile.avatarUrl} name={profile.displayName} size="xl" verified={profile.verified} />

          <div className="flex-1 space-y-3">
            <div>
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h1 className="font-display font-bold text-2xl">{profile.displayName}</h1>
                {profile.isPrivate && (
                  <Lock className="w-4 h-4 text-zinc-400" aria-label="حساب خاص" />
                )}
              </div>
              <p className="text-sm text-zinc-500 mt-0.5" dir="ltr">@{profile.username}</p>
            </div>

            {/* Stats */}
            <div className="flex items-center justify-center sm:justify-start gap-6">
              <div>
                <span className="font-mono-num font-bold text-base">{formatCompactCount(profile.followingCount)}</span>
                <span className="text-xs text-zinc-500 ms-1.5">يتابع</span>
              </div>
              <div>
                <span className="font-mono-num font-bold text-base">{formatCompactCount(profile.followersCount)}</span>
                <span className="text-xs text-zinc-500 ms-1.5">متابع</span>
              </div>
              <div>
                <span className="font-mono-num font-bold text-base">{formatCompactCount(profile.likesCount)}</span>
                <span className="text-xs text-zinc-500 ms-1.5">إعجاب</span>
              </div>
            </div>

            {profile.bio && (
              <p className="text-sm text-zinc-700 dark:text-zinc-300 max-w-lg leading-relaxed">{profile.bio}</p>
            )}

            {profile.website && (
              <p className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-medium text-[#ff2d55]" dir="ltr">
                <LinkIcon className="w-3.5 h-3.5" />
                <span>{profile.website}</span>
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-center sm:justify-start gap-2.5 pt-1">
              {isOwnProfile ? (
                <>
                  <button
                    type="button"
                    onClick={onOpenEdit}
                    className="h-10 px-5 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    تعديل الملف
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('analytics')}
                    className="h-10 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-sm font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <BarChart3 className="w-4 h-4" />
                    التحليلات
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onToggleFollow}
                    className={`h-10 px-6 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      isFollowing
                        ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-white'
                        : 'bg-[#ff2d55] text-white hover:bg-[#e11d48]'
                    }`}
                  >
                    {isFollowing ? 'أتابعه' : 'متابعة'}
                  </button>
                  <button
                    type="button"
                    onClick={onMessage}
                    className="h-10 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    رسالة
                  </button>
                  <button
                    type="button"
                    onClick={onToggleBlock}
                    className="h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-500 hover:text-rose-500 cursor-pointer"
                  >
                    {isBlocked ? 'إلغاء الحظر' : 'حظر'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto no-scrollbar">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-4 py-3 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#ff2d55] text-zinc-950 dark:text-white'
                    : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {tab === 'analytics' && isOwnProfile ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'إجمالي المشاهدات', val: formatCompactCount(analytics.views) },
                { label: 'إجمالي الإعجابات', val: formatCompactCount(analytics.likes) },
                { label: 'إجمالي التعليقات', val: formatCompactCount(analytics.comments) },
                { label: 'معدل التفاعل', val: `${analytics.engagementRate}%` },
              ].map((kpi) => (
                <div key={kpi.label} className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40">
                  <p className="text-xs text-zinc-500">{kpi.label}</p>
                  <p className="font-mono-num font-bold text-2xl mt-1.5">{kpi.val}</p>
                </div>
              ))}
            </div>

            <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 space-y-4">
              <h3 className="font-display font-bold text-base">أداء المقاطع</h3>
              {myVideos.length === 0 ? (
                <p className="text-sm text-zinc-500">انشر أول مقطع لعرض مخطط المشاهدات والتفاعل.</p>
              ) : (
                <div className="space-y-3">
                  {myVideos.slice(0, 6).map((v) => {
                    const max = Math.max(1, ...myVideos.map((m) => m.viewsCount));
                    const pct = Math.max(8, Math.round((v.viewsCount / max) * 100));
                    return (
                      <div key={v.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="truncate max-w-[70%] font-medium">{v.caption}</span>
                          <span className="font-mono-num text-zinc-500">{formatCompactCount(v.viewsCount)} مشاهدة</span>
                        </div>
                        <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                          <div className="h-full rounded-full bg-[#ff2d55]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : tab === 'drafts' && isOwnProfile ? (
          drafts.length === 0 ? (
            <div className="py-16 text-center text-sm text-zinc-500">لا توجد مسودات محفوظة حالياً.</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {drafts.map((d) => (
                <div key={d.id} className="rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
                  <div className="relative aspect-[3/4] bg-zinc-900">
                    <img src={d.coverUrl} alt={d.caption} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    <span className="absolute top-2 start-2 bg-black/70 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                      مسودة
                    </span>
                  </div>
                  <div className="p-2.5 space-y-2">
                    <p className="text-xs line-clamp-1 font-medium">{d.caption || 'بدون وصف'}</p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenDraft(d)}
                        className="flex-1 h-8 rounded-lg bg-[#ff2d55] text-white text-xs font-semibold cursor-pointer"
                      >
                        متابعة النشر
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDraft(d.id)}
                        className="h-8 px-2.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-xs font-semibold cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : likesHidden ? (
          <div className="py-16 text-center text-zinc-500 space-y-2">
            <Lock className="w-8 h-8 mx-auto opacity-50" />
            <p className="text-sm font-semibold">أخفى هذا الحساب قائمة إعجاباته</p>
          </div>
        ) : displayVideos.length === 0 ? (
          <div className="py-16 text-center text-sm text-zinc-500">لا توجد مقاطع هنا بعد.</div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
            {displayVideos.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onSelectVideo(v)}
                className="group relative aspect-[3/4] rounded-xl overflow-hidden bg-zinc-900 cursor-pointer"
              >
                <img
                  src={v.coverUrl}
                  alt={v.caption}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-2 start-2 flex items-center gap-1 text-white text-xs font-semibold font-mono-num">
                  <Play className="w-3 h-3 fill-white" />
                  {formatCompactCount(v.viewsCount)}
                </div>
                {v.privacy !== 'public' && (
                  <Lock className="w-3.5 h-3.5 text-white/90 absolute top-2 start-2 drop-shadow" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
