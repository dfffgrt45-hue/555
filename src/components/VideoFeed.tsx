import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronUp, ChevronDown, Search, Compass, Radio } from 'lucide-react';
import { VideoPost } from '../types';
import { VideoCard } from './VideoCard';

interface VideoFeedProps {
  videos: VideoPost[];
  feedMode: 'home' | 'following' | 'friends';
  onSwitchFeedMode: (mode: 'home' | 'following' | 'friends') => void;
  onOpenSearch: () => void;
  onOpenLive: () => void;
  onGoExplore: () => void;
  likedIds: Set<string>;
  bookmarkedIds: Set<string>;
  repostedIds: Set<string>;
  followingIds: Set<string>;
  currentUserId: string | null;
  isMuted: boolean;
  autoScroll: boolean;
  showCaptions: boolean;
  initialVideoId?: string | null;
  onToggleLike: (video: VideoPost) => void;
  onOpenComments: (video: VideoPost) => void;
  onToggleBookmark: (video: VideoPost) => void;
  onToggleRepost: (video: VideoPost) => void;
  onOpenShare: (video: VideoPost) => void;
  onToggleFollow: (video: VideoPost) => void;
  onToggleMute: () => void;
  onToggleAutoScroll: () => void;
  onToggleCaptions: () => void;
  onSelectAuthor: (authorId: string) => void;
  onSelectHashtag: (tag: string) => void;
  onStartDuet: (video: VideoPost) => void;
  onNotInterested: (video: VideoPost) => void;
  onReport: (video: VideoPost) => void;
  onDelete: (video: VideoPost) => void;
  onToast: (msg: string) => void;
}

export function VideoFeed({
  videos,
  feedMode,
  onSwitchFeedMode,
  onOpenSearch,
  onOpenLive,
  onGoExplore,
  likedIds,
  bookmarkedIds,
  repostedIds,
  followingIds,
  currentUserId,
  isMuted,
  autoScroll,
  showCaptions,
  initialVideoId,
  onToggleLike,
  onOpenComments,
  onToggleBookmark,
  onToggleRepost,
  onOpenShare,
  onToggleFollow,
  onToggleMute,
  onToggleAutoScroll,
  onToggleCaptions,
  onSelectAuthor,
  onSelectHashtag,
  onStartDuet,
  onNotInterested,
  onReport,
  onDelete,
  onToast,
}: VideoFeedProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Jump to requested video if opened from profile/search
  useEffect(() => {
    if (!initialVideoId || !containerRef.current) return;
    const idx = videos.findIndex((v) => v.id === initialVideoId);
    if (idx >= 0) {
      setActiveIndex(idx);
      const child = containerRef.current.children[idx] as HTMLElement | undefined;
      child?.scrollIntoView({ behavior: 'auto' });
    }
  }, [initialVideoId, videos]);

  // Reset active index when switching tabs
  useEffect(() => {
    setActiveIndex(0);
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [feedMode]);

  const scrollToIndex = useCallback(
    (idx: number) => {
      if (!containerRef.current || videos.length === 0) return;
      const clamped = Math.max(0, Math.min(videos.length - 1, idx));
      setActiveIndex(clamped);
      const child = containerRef.current.children[clamped] as HTMLElement | undefined;
      child?.scrollIntoView({ behavior: 'smooth' });
    },
    [videos.length]
  );

  // Track visible slide on scroll
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const h = el.clientHeight || 1;
      const idx = Math.round(el.scrollTop / h);
      if (idx !== activeIndex && idx >= 0 && idx < videos.length) {
        setActiveIndex(idx);
      }
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [activeIndex, videos.length]);

  // Keyboard shortcuts for desktop feed
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      } else if (e.key.toLowerCase() === 'm') {
        onToggleMute();
      } else if (e.key.toLowerCase() === 'l' && videos[activeIndex]) {
        onToggleLike(videos[activeIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, scrollToIndex, onToggleMute, onToggleLike, videos]);

  return (
    <section className="relative flex-1 h-[100dvh] bg-black lg:bg-zinc-50 dark:lg:bg-[#09090b] overflow-hidden">
      {/* Mobile Top Floating Tabs (strictly compact for 15% cap) */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-30 pt-safe h-[48px] flex items-center justify-between px-3 pointer-events-none">
        <button
          type="button"
          onClick={onOpenLive}
          aria-label="بث مباشر"
          className="pointer-events-auto min-w-[40px] min-h-[40px] rounded-full text-white flex items-center justify-center cursor-pointer"
        >
          <Radio className="w-5 h-5 drop-shadow" />
        </button>

        <div className="pointer-events-auto flex items-center gap-4 text-[15px] font-display font-bold">
          <button
            type="button"
            onClick={() => onSwitchFeedMode('following')}
            className={`cursor-pointer whitespace-nowrap drop-shadow transition-opacity ${
              feedMode === 'following' ? 'text-white border-b-2 border-white pb-0.5' : 'text-white/65'
            }`}
          >
            أتابعهم
          </button>
          <button
            type="button"
            onClick={() => onSwitchFeedMode('friends')}
            className={`cursor-pointer whitespace-nowrap drop-shadow transition-opacity ${
              feedMode === 'friends' ? 'text-white border-b-2 border-white pb-0.5' : 'text-white/65'
            }`}
          >
            الأصدقاء
          </button>
          <button
            type="button"
            onClick={() => onSwitchFeedMode('home')}
            className={`cursor-pointer whitespace-nowrap drop-shadow transition-opacity ${
              feedMode === 'home' ? 'text-white border-b-2 border-white pb-0.5' : 'text-white/65'
            }`}
          >
            لك
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="بحث"
          className="pointer-events-auto min-w-[40px] min-h-[40px] rounded-full text-white flex items-center justify-center cursor-pointer"
        >
          <Search className="w-5 h-5 drop-shadow" />
        </button>
      </header>

      {/* Feed Content */}
      {videos.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-center px-6 text-zinc-900 dark:text-white">
          <div className="w-16 h-16 rounded-2xl bg-zinc-200 dark:bg-zinc-900 flex items-center justify-center mb-4">
            <Compass className="w-8 h-8 text-[#ff2d55]" />
          </div>
          <h2 className="font-display font-bold text-xl mb-2">
            {feedMode === 'following' ? 'لا توجد مقاطع ممن تتابعهم بعد' : 'قائمة الأصدقاء هادئة حالياً'}
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-sm mb-5 leading-relaxed">
            ابدأ بمتابعة المبدعين في صفحة «لك» أو «استكشاف» لتظهر مقاطعهم هنا مباشرة.
          </p>
          <button
            type="button"
            onClick={onGoExplore}
            className="px-6 py-2.5 rounded-xl bg-[#ff2d55] text-white text-sm font-semibold hover:bg-[#e11d48] transition-colors cursor-pointer"
          >
            استكشف المقاطع الرائجة
          </button>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="h-full w-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
        >
          {videos.map((video, idx) => (
            <div key={video.id} className="w-full h-[100dvh] snap-start snap-always">
              <VideoCard
                video={video}
                isActive={idx === activeIndex}
                isLiked={likedIds.has(video.id)}
                isBookmarked={bookmarkedIds.has(video.id)}
                isReposted={repostedIds.has(video.id)}
                isFollowing={followingIds.has(video.authorId)}
                isMuted={isMuted}
                autoScroll={autoScroll}
                showCaptions={showCaptions}
                isOwner={Boolean(currentUserId && video.authorId === currentUserId)}
                onToggleLike={() => onToggleLike(video)}
                onOpenComments={() => onOpenComments(video)}
                onToggleBookmark={() => onToggleBookmark(video)}
                onToggleRepost={() => onToggleRepost(video)}
                onOpenShare={() => onOpenShare(video)}
                onToggleFollow={() => onToggleFollow(video)}
                onToggleMute={onToggleMute}
                onToggleAutoScroll={onToggleAutoScroll}
                onToggleCaptions={onToggleCaptions}
                onSelectAuthor={() => onSelectAuthor(video.authorId)}
                onSelectHashtag={onSelectHashtag}
                onStartDuet={() => onStartDuet(video)}
                onNotInterested={() => onNotInterested(video)}
                onReport={() => onReport(video)}
                onDelete={() => onDelete(video)}
                onAutoNext={() => scrollToIndex(idx + 1)}
                onToast={onToast}
              />
            </div>
          ))}
        </div>
      )}

      {/* Desktop Prev/Next floating navigation */}
      {videos.length > 1 && (
        <div className="hidden lg:flex flex-col gap-2.5 fixed start-6 top-1/2 -translate-y-1/2 z-20">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => scrollToIndex(activeIndex - 1)}
            aria-label="المقطع السابق"
            className="w-11 h-11 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-35 transition-all cursor-pointer"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={activeIndex >= videos.length - 1}
            onClick={() => scrollToIndex(activeIndex + 1)}
            aria-label="المقطع التالي"
            className="w-11 h-11 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-35 transition-all cursor-pointer"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      )}
    </section>
  );
}
