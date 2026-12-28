import React, { useEffect, useRef, useState } from 'react';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Repeat2,
  Music2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Plus,
  Check,
  MoreHorizontal,
  Flag,
  EyeOff,
  Trash2,
  Sparkles,
  Download,
  Copy,
  MapPin,
} from 'lucide-react';
import { VideoPost } from '../types';
import { Avatar } from './Avatar';
import { formatCompactCount, formatDuration } from '../lib/format';
import { getFilterCss } from '../data/showcase';
import { ambientAudio } from '../lib/ambientAudio';

interface VideoCardProps {
  video: VideoPost;
  isActive: boolean;
  isLiked: boolean;
  isBookmarked: boolean;
  isReposted: boolean;
  isFollowing: boolean;
  isMuted: boolean;
  autoScroll: boolean;
  showCaptions: boolean;
  isOwner: boolean;
  onToggleLike: () => void;
  onOpenComments: () => void;
  onToggleBookmark: () => void;
  onToggleRepost: () => void;
  onOpenShare: () => void;
  onToggleFollow: () => void;
  onToggleMute: () => void;
  onToggleAutoScroll: () => void;
  onToggleCaptions: () => void;
  onSelectAuthor: () => void;
  onSelectHashtag: (tag: string) => void;
  onStartDuet: () => void;
  onNotInterested: () => void;
  onReport: () => void;
  onDelete: () => void;
  onAutoNext: () => void;
  onToast: (msg: string) => void;
}

interface HeartBurst {
  id: number;
  x: number;
  y: number;
}

const SPEEDS = [0.5, 1, 1.5, 2];

export function VideoCard({
  video,
  isActive,
  isLiked,
  isBookmarked,
  isReposted,
  isFollowing,
  isMuted,
  autoScroll,
  showCaptions,
  isOwner,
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
  onAutoNext,
  onToast,
}: VideoCardProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [progress, setProgress] = useState(0);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [heartBursts, setHeartBursts] = useState<HeartBurst[]>([]);
  const [expandedCaption, setExpandedCaption] = useState(false);
  const [flashIcon, setFlashIcon] = useState<'play' | 'pause' | null>(null);
  const [imgError, setImgError] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastTapRef = useRef<number>(0);
  const singleTapTimerRef = useRef<number | null>(null);
  const hasNativeVideo = Boolean(video.videoUrl && video.mediaType === 'video');

  // Sync native video element playback
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !hasNativeVideo) return;
    el.muted = isMuted;
    el.playbackRate = playbackRate;
    if (isActive && isPlaying) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isActive, isPlaying, isMuted, playbackRate, hasNativeVideo]);

  // Reset playing state when becoming active
  useEffect(() => {
    if (isActive) {
      setIsPlaying(true);
      setProgress(0);
      setShowMoreMenu(false);
    }
  }, [isActive, video.id]);

  // Synthesized ambient audio for showcase clips
  useEffect(() => {
    if (!hasNativeVideo && isActive && isPlaying && !isMuted && video.soundTrackId) {
      ambientAudio.play(video.soundTrackId, playbackRate);
    } else if (isActive) {
      ambientAudio.stop();
    }
    return () => {
      if (isActive) ambientAudio.stop();
    };
  }, [isActive, isPlaying, isMuted, playbackRate, hasNativeVideo, video.soundTrackId]);

  // Simulated progress ticker for cinematic image-frame videos
  useEffect(() => {
    if (hasNativeVideo || !isActive || !isPlaying) return;
    const durationMs = Math.max(6, video.durationSec) * 1000;
    const stepMs = 150;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs * playbackRate / durationMs) * 100;
        if (next >= 100) {
          if (autoScroll) {
            onAutoNext();
            return 0;
          }
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [hasNativeVideo, isActive, isPlaying, playbackRate, video.durationSec, autoScroll, onAutoNext]);

  const handleStageTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input')) return;
    const now = Date.now();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (now - lastTapRef.current < 270) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      const id = now + Math.random();
      setHeartBursts((prev) => [...prev.slice(-4), { id, x, y }]);
      window.setTimeout(() => {
        setHeartBursts((prev) => prev.filter((b) => b.id !== id));
      }, 900);
      if (!isLiked) onToggleLike();
    } else {
      singleTapTimerRef.current = window.setTimeout(() => {
        setIsPlaying((prev) => {
          const next = !prev;
          setFlashIcon(next ? 'play' : 'pause');
          window.setTimeout(() => setFlashIcon(null), 500);
          return next;
        });
      }, 220);
    }
    lastTapRef.current = now;
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setProgress(val);
    if (videoRef.current && videoRef.current.duration) {
      videoRef.current.currentTime = (val / 100) * videoRef.current.duration;
    }
  };

  const handleDownload = () => {
    if (!video.allowDownload) {
      onToast('قام صاحب المقطع بتعطيل خيار التنزيل');
      return;
    }
    const href = video.videoUrl || video.coverUrl;
    const link = document.createElement('a');
    link.href = href;
    link.download = `nabd-${video.id}.${hasNativeVideo ? 'mp4' : 'jpg'}`;
    link.click();
    onToast('بدأ حفظ المقطع على جهازك');
    setShowMoreMenu(false);
  };

  const filterCss = getFilterCss(video.filterName);

  return (
    <article
      className="relative w-full h-full flex items-center justify-center lg:py-3 lg:px-4 select-none"
      aria-label={`مقطع ${video.authorName}`}
    >
      {/* Main 9:16 Video Frame */}
      <div
        onClick={handleStageTap}
        className="relative w-full h-full lg:h-[calc(100dvh-24px)] lg:max-h-[920px] lg:w-auto lg:aspect-[9/16] lg:shrink-0 lg:rounded-2xl overflow-hidden bg-zinc-950 shadow-2xl shadow-black/40 cursor-pointer"
      >
        {/* Media Layer */}
        {hasNativeVideo ? (
          <video
            ref={videoRef}
            src={video.videoUrl}
            poster={video.coverUrl}
            loop={!autoScroll}
            playsInline
            muted={isMuted}
            style={{ filter: filterCss }}
            onTimeUpdate={(e) => {
              const el = e.currentTarget;
              if (el.duration > 0) setProgress((el.currentTime / el.duration) * 100);
            }}
            onEnded={() => {
              if (autoScroll) onAutoNext();
            }}
            className="w-full h-full object-cover"
          />
        ) : video.duetCoverUrl ? (
          <div className="w-full h-full grid grid-cols-2">
            <img
              src={video.coverUrl}
              alt={video.caption}
              referrerPolicy="no-referrer"
              style={{ filter: filterCss }}
              className="w-full h-full object-cover"
            />
            <img
              src={video.duetCoverUrl}
              alt="دويتو"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover border-r border-white/20"
            />
          </div>
        ) : !imgError ? (
          <img
            src={video.coverUrl}
            alt={video.caption || video.authorName}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            style={{ filter: filterCss }}
            className={`w-full h-full object-cover ${
              video.motionVariant === 'b' ? 'animate-ken-burns-b' : 'animate-ken-burns-a'
            } ${!isActive || !isPlaying ? 'paused-anim' : ''}`}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-950 flex flex-col items-center justify-center p-8 text-center">
            <Music2 className="w-10 h-10 text-zinc-500 mb-3" />
            <p className="text-zinc-200 font-semibold">{video.authorName}</p>
            <p className="text-sm text-zinc-400 mt-1">{video.caption}</p>
          </div>
        )}

        {/* Measured Contrast Scrims */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 via-black/25 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/88 via-black/45 to-transparent" />

        {/* Subtle mute & speed controls top-start inside frame */}
        <div className="absolute top-[56px] lg:top-4 start-3.5 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="min-w-[40px] min-h-[40px] rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/65 transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const nextIdx = (SPEEDS.indexOf(playbackRate) + 1) % SPEEDS.length;
              const nextSpeed = SPEEDS[nextIdx];
              setPlaybackRate(nextSpeed);
              onToast(`سرعة التشغيل ${nextSpeed}x`);
            }}
            className="font-mono-num min-h-[40px] px-2.5 rounded-full bg-black/45 backdrop-blur-md text-white text-xs font-semibold hover:bg-black/65 transition-colors cursor-pointer"
          >
            {playbackRate}x
          </button>
        </div>

        {/* Center Play/Pause indicator */}
        {(!isPlaying || flashIcon) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
            <div className="w-16 h-16 rounded-full bg-black/45 backdrop-blur-sm text-white flex items-center justify-center transition-opacity">
              {flashIcon === 'play' || isPlaying ? (
                <Play className="w-8 h-8 fill-white ms-0.5" />
              ) : (
                <Pause className="w-8 h-8 fill-white" />
              )}
            </div>
          </div>
        )}

        {/* Double-tap heart burst */}
        {heartBursts.map((burst) => (
          <div
            key={burst.id}
            style={{ left: burst.x - 42, top: burst.y - 42 }}
            className="pointer-events-none absolute z-30 animate-heart-pop"
          >
            <Heart className="w-[84px] h-[84px] fill-[#ff2d55] text-[#ff2d55] drop-shadow-lg" />
          </div>
        ))}

        {/* Floating Live Caption overlay when enabled */}
        {showCaptions && video.caption && (
          <div className="pointer-events-none absolute inset-x-6 top-1/2 -translate-y-1/2 z-10 text-center">
            <p className="inline-block bg-black/65 backdrop-blur-sm text-white text-sm font-medium px-3.5 py-2 rounded-lg leading-relaxed max-w-[90%]">
              {video.caption.slice(0, 95)}
            </p>
          </div>
        )}

        {/* Mobile/Inline Action Rail (compact spacing so all icons remain visible on short screens) */}
        <div className="lg:hidden absolute end-2 bottom-[68px] z-20 flex flex-col items-center gap-2 max-h-[calc(100%-130px)] overflow-y-auto no-scrollbar py-1">
          <ActionRailContent
            video={video}
            isLiked={isLiked}
            isBookmarked={isBookmarked}
            isReposted={isReposted}
            isFollowing={isFollowing}
            isOwner={isOwner}
            onToggleLike={onToggleLike}
            onOpenComments={onOpenComments}
            onToggleBookmark={onToggleBookmark}
            onToggleRepost={onToggleRepost}
            onOpenShare={onOpenShare}
            onToggleFollow={onToggleFollow}
            onSelectAuthor={onSelectAuthor}
            onOpenMore={() => setShowMoreMenu((p) => !p)}
            isPlaying={isActive && isPlaying}
            onDark
          />
        </div>

        {/* Bottom Author, Caption, Hashtags & Sound info */}
        <div className="absolute inset-x-0 bottom-[62px] lg:bottom-3 z-20 px-4 pe-16 lg:pe-4 pb-2 text-white">
          <div className="flex items-center gap-2 mb-1.5">
            <button
              type="button"
              onClick={onSelectAuthor}
              className="font-display font-bold text-[15px] hover:underline cursor-pointer truncate max-w-[200px]"
            >
              {video.authorName}
            </button>
            <span className="text-xs text-white/70" dir="ltr">@{video.authorUsername}</span>
            {video.duetOfAuthor && (
              <span className="text-xs text-white/80">· دويتو مع @{video.duetOfAuthor}</span>
            )}
          </div>

          {video.location && (
            <p className="flex items-center gap-1 text-[12px] text-white/75 mb-1">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{video.location}</span>
            </p>
          )}

          <p className={`text-[14px] leading-relaxed text-white/95 ${expandedCaption ? '' : 'line-clamp-2'}`}>
            {video.caption}
          </p>
          {video.caption.length > 90 && (
            <button
              type="button"
              onClick={() => setExpandedCaption((p) => !p)}
              className="text-xs font-semibold text-white/80 hover:text-white mt-0.5 cursor-pointer"
            >
              {expandedCaption ? 'أقل' : 'المزيد'}
            </button>
          )}

          {video.hashtags.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5 text-[13px] font-semibold">
              {video.hashtags.slice(0, 5).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelectHashtag(tag)}
                  className="text-white/95 hover:text-[#ff2d55] transition-colors cursor-pointer"
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 mt-2 text-[12.5px] text-white/90 overflow-hidden max-w-[260px]">
            <Music2 className="w-3.5 h-3.5 shrink-0" />
            <div className="overflow-hidden whitespace-nowrap">
              <span className={isActive && isPlaying ? 'inline-block animate-marquee-rtl' : 'inline-block'}>
                {video.soundName} · {video.soundName}
              </span>
            </div>
          </div>
        </div>

        {/* Scrubber Progress Bar */}
        <div className="absolute inset-x-0 bottom-[56px] lg:bottom-0 z-20 px-0 group">
          <div className="relative h-1 bg-white/25 overflow-hidden">
            <div
              className="absolute inset-y-0 start-0 bg-white transition-[width] duration-150"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={progress}
            onChange={handleScrub}
            aria-label="تقديم أو تأخير المقطع"
            className="absolute inset-x-0 -top-2 h-5 w-full opacity-0 cursor-pointer"
          />
          <span className="pointer-events-none hidden group-hover:block font-mono-num absolute bottom-2 start-3 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
            {formatDuration((progress / 100) * video.durationSec)} / {formatDuration(video.durationSec)}
          </span>
        </div>

        {/* Context More Menu */}
        {showMoreMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute end-14 bottom-24 lg:bottom-16 z-30 w-56 rounded-2xl border border-white/10 bg-zinc-900/95 backdrop-blur-xl text-white shadow-2xl p-1.5 space-y-0.5 animate-drawer-in"
          >
            <button
              onClick={() => {
                onToggleAutoScroll();
                setShowMoreMenu(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-medium cursor-pointer"
            >
              <span>التمرير التلقائي</span>
              <span className={autoScroll ? 'text-[#ff2d55] font-semibold' : 'text-zinc-400'}>
                {autoScroll ? 'مفعّل' : 'متوقف'}
              </span>
            </button>
            <button
              onClick={() => {
                onToggleCaptions();
                setShowMoreMenu(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-medium cursor-pointer"
            >
              <span>الترجمة التوضيحية</span>
              <span className={showCaptions ? 'text-[#ff2d55] font-semibold' : 'text-zinc-400'}>
                {showCaptions ? 'مفعّلة' : 'مخفية'}
              </span>
            </button>
            {video.allowDuet && (
              <button
                onClick={() => {
                  onStartDuet();
                  setShowMoreMenu(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-medium cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-zinc-300" />
                <span>إنشاء دويتو</span>
              </button>
            )}
            <button
              onClick={handleDownload}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-medium cursor-pointer"
            >
              <Download className="w-4 h-4 text-zinc-300" />
              <span>{video.allowDownload ? 'حفظ المقطع' : 'التنزيل معطّل'}</span>
            </button>
            <button
              onClick={() => {
                void navigator.clipboard?.writeText(`${window.location.origin}?v=${video.id}`);
                onToast('تم نسخ رابط المقطع');
                setShowMoreMenu(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-medium cursor-pointer"
            >
              <Copy className="w-4 h-4 text-zinc-300" />
              <span>نسخ الرابط</span>
            </button>
            <div className="my-1 border-t border-white/10" />
            {isOwner ? (
              <button
                onClick={() => {
                  onDelete();
                  setShowMoreMenu(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-500/20 text-rose-400 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف المقطع</span>
              </button>
            ) : (
              <>
                <button
                  onClick={() => {
                    onNotInterested();
                    setShowMoreMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-medium cursor-pointer"
                >
                  <EyeOff className="w-4 h-4 text-zinc-300" />
                  <span>غير مهتم</span>
                </button>
                <button
                  onClick={() => {
                    onReport();
                    setShowMoreMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-500/20 text-rose-400 text-xs font-medium cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                  <span>إبلاغ عن مخالفة</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Desktop Side Action Rail (outside video frame, authentic TikTok web) */}
      <div className="hidden lg:flex flex-col items-center justify-end gap-2.5 xl:gap-3.5 h-[calc(100dvh-24px)] max-h-[920px] pb-4 ms-4 shrink-0 overflow-y-auto no-scrollbar">
        <ActionRailContent
          video={video}
          isLiked={isLiked}
          isBookmarked={isBookmarked}
          isReposted={isReposted}
          isFollowing={isFollowing}
          isOwner={isOwner}
          onToggleLike={onToggleLike}
          onOpenComments={onOpenComments}
          onToggleBookmark={onToggleBookmark}
          onToggleRepost={onToggleRepost}
          onOpenShare={onOpenShare}
          onToggleFollow={onToggleFollow}
          onSelectAuthor={onSelectAuthor}
          onOpenMore={() => setShowMoreMenu((p) => !p)}
          isPlaying={isActive && isPlaying}
        />
      </div>
    </article>
  );
}

interface ActionRailContentProps {
  video: VideoPost;
  isLiked: boolean;
  isBookmarked: boolean;
  isReposted: boolean;
  isFollowing: boolean;
  isOwner: boolean;
  isPlaying: boolean;
  onDark?: boolean;
  onToggleLike: () => void;
  onOpenComments: () => void;
  onToggleBookmark: () => void;
  onToggleRepost: () => void;
  onOpenShare: () => void;
  onToggleFollow: () => void;
  onSelectAuthor: () => void;
  onOpenMore: () => void;
}

function ActionRailContent({
  video,
  isLiked,
  isBookmarked,
  isReposted,
  isFollowing,
  isOwner,
  isPlaying,
  onDark = false,
  onToggleLike,
  onOpenComments,
  onToggleBookmark,
  onToggleRepost,
  onOpenShare,
  onToggleFollow,
  onSelectAuthor,
  onOpenMore,
}: ActionRailContentProps) {
  const btnCircle = onDark
    ? 'w-10 h-10 rounded-full bg-black/45 backdrop-blur-sm text-white flex items-center justify-center active:scale-90 transition-transform cursor-pointer shrink-0'
    : 'w-11 h-11 xl:w-12 xl:h-12 rounded-full bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 flex items-center justify-center active:scale-90 transition-all cursor-pointer shrink-0';

  const countText = onDark
    ? 'font-mono-num text-[11px] font-semibold text-white drop-shadow leading-none'
    : 'font-mono-num text-[11.5px] font-semibold text-zinc-600 dark:text-zinc-400 leading-none';

  return (
    <>
      {/* Avatar + Quick Follow */}
      <div className="relative mb-1.5 shrink-0">
        <button type="button" onClick={onSelectAuthor} className="block cursor-pointer" aria-label={video.authorName}>
          <Avatar src={video.authorAvatar} name={video.authorName} size={onDark ? 'sm' : 'md'} className="ring-2 ring-white/80 dark:ring-zinc-900 rounded-full" />
        </button>
        {!isOwner && (
          <button
            type="button"
            onClick={onToggleFollow}
            aria-label={isFollowing ? 'إلغاء المتابعة' : 'متابعة'}
            className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center shadow transition-transform active:scale-90 cursor-pointer ${
              isFollowing ? 'bg-zinc-800 text-white' : 'bg-[#ff2d55] text-white'
            }`}
          >
            {isFollowing ? <Check className="w-3 h-3 shrink-0" strokeWidth={3} /> : <Plus className="w-3 h-3 shrink-0" strokeWidth={3} />}
          </button>
        )}
      </div>

      {/* Like */}
      <div className="flex flex-col items-center gap-0.5 shrink-0">
        <button type="button" onClick={onToggleLike} className={btnCircle} aria-label="إعجاب">
          <Heart className={`${onDark ? 'w-5 h-5' : 'w-6 h-6'} shrink-0 transition-transform ${isLiked ? 'fill-[#ff2d55] text-[#ff2d55] scale-110' : ''}`} />
        </button>
        <span className={countText}>{formatCompactCount(video.likesCount)}</span>
      </div>

      {/* Comments */}
      <div className="flex flex-col items-center gap-0.5 shrink-0">
        <button type="button" onClick={onOpenComments} className={btnCircle} aria-label="التعليقات">
          <MessageCircle className={`${onDark ? 'w-5 h-5' : 'w-6 h-6'} shrink-0`} />
        </button>
        <span className={countText}>{formatCompactCount(video.commentsCount)}</span>
      </div>

      {/* Bookmark */}
      <div className="flex flex-col items-center gap-0.5 shrink-0">
        <button type="button" onClick={onToggleBookmark} className={btnCircle} aria-label="حفظ">
          <Bookmark className={`${onDark ? 'w-5 h-5' : 'w-6 h-6'} shrink-0 ${isBookmarked ? 'fill-amber-400 text-amber-400' : ''}`} />
        </button>
        <span className={countText}>{formatCompactCount(video.bookmarksCount)}</span>
      </div>

      {/* Repost */}
      <div className="flex flex-col items-center gap-0.5 shrink-0">
        <button type="button" onClick={onToggleRepost} className={btnCircle} aria-label="إعادة نشر">
          <Repeat2 className={`w-5 h-5 shrink-0 ${isReposted ? 'text-emerald-400' : ''}`} />
        </button>
        <span className={countText}>{formatCompactCount(video.repostsCount)}</span>
      </div>

      {/* Share */}
      <div className="flex flex-col items-center gap-0.5 shrink-0">
        <button type="button" onClick={onOpenShare} className={btnCircle} aria-label="مشاركة">
          <Share2 className="w-5 h-5 shrink-0" />
        </button>
        <span className={countText}>{formatCompactCount(video.sharesCount)}</span>
      </div>

      {/* More */}
      <button type="button" onClick={onOpenMore} className={btnCircle} aria-label="المزيد من الخيارات">
        <MoreHorizontal className="w-5 h-5 shrink-0" />
      </button>

      {/* Spinning vinyl audio disc */}
      <div
        className={`w-10 h-10 rounded-full border-4 border-zinc-800 overflow-hidden bg-zinc-900 shrink-0 animate-spin-slow ${
          !isPlaying ? 'paused-anim' : ''
        }`}
        title={video.soundName}
      >
        <img src={video.authorAvatar} alt={video.soundName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
      </div>
    </>
  );
}
