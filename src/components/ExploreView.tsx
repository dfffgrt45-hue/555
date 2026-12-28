import { useMemo, useState } from 'react';
import { Search, Play, Hash, Music2, X, Radio } from 'lucide-react';
import { UserProfile, VideoPost } from '../types';
import { FEED_CATEGORIES, TRENDING_HASHTAGS, TRENDING_SOUNDS } from '../data/showcase';
import { Avatar } from './Avatar';
import { formatCompactCount } from '../lib/format';

interface ExploreViewProps {
  videos: VideoPost[];
  creators: UserProfile[];
  followingIds: Set<string>;
  initialQuery?: string;
  onSelectVideo: (video: VideoPost) => void;
  onSelectCreator: (creator: UserProfile) => void;
  onToggleFollow: (creator: UserProfile) => void;
  onOpenLive: () => void;
}

type SearchScope = 'all' | 'videos' | 'users' | 'hashtags' | 'sounds';

export function ExploreView({
  videos,
  creators,
  followingIds,
  initialQuery = '',
  onSelectVideo,
  onSelectCreator,
  onToggleFollow,
  onOpenLive,
}: ExploreViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [scope, setScope] = useState<SearchScope>('all');
  const [category, setCategory] = useState('الكل');

  const q = query.trim().toLowerCase().replace(/^#/, '');

  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      const catMatch = category === 'الكل' || v.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        v.caption.toLowerCase().includes(q) ||
        v.authorName.toLowerCase().includes(q) ||
        v.authorUsername.toLowerCase().includes(q) ||
        v.hashtags.some((t) => t.toLowerCase().includes(q)) ||
        v.soundName.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q)
      );
    });
  }, [videos, category, q]);

  const filteredCreators = useMemo(() => {
    if (!q) return creators;
    return creators.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        c.bio.toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q)
    );
  }, [creators, q]);

  const filteredHashtags = useMemo(() => {
    if (!q) return TRENDING_HASHTAGS;
    return TRENDING_HASHTAGS.filter((h) => h.tag.toLowerCase().includes(q));
  }, [q]);

  const filteredSounds = useMemo(() => {
    if (!q) return TRENDING_SOUNDS;
    return TRENDING_SOUNDS.filter(
      (s) => s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)
    );
  }, [q]);

  return (
    <div className="flex-1 min-h-screen bg-white dark:bg-[#09090b] text-zinc-950 dark:text-zinc-50 pb-24 lg:pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
        {/* Top Search & Live shortcut */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن مقاطع، #هاشتاغ، أصوات، أو حسابات..."
              className="w-full h-11 ps-10 pe-10 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-transparent focus:border-zinc-300 dark:focus:border-zinc-700 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="مسح البحث"
                className="w-8 h-8 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-500 absolute end-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenLive}
            className="h-11 px-4 rounded-xl bg-[#ff2d55] text-white text-sm font-semibold flex items-center gap-2 hover:bg-[#e11d48] transition-colors shrink-0 whitespace-nowrap cursor-pointer"
          >
            <Radio className="w-4 h-4" />
            <span className="hidden sm:inline">بث مباشر</span>
          </button>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {FEED_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`h-9 px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat
                  ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Scope Tabs when searching */}
        {q && (
          <div className="flex items-center gap-5 border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto no-scrollbar">
            {(
              [
                ['all', 'الكل'],
                ['videos', 'المقاطع'],
                ['users', 'المستخدمون'],
                ['hashtags', 'الهاشتاغات'],
                ['sounds', 'الأصوات'],
              ] as [SearchScope, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setScope(id)}
                className={`pb-2.5 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  scope === id
                    ? 'border-[#ff2d55] text-zinc-950 dark:text-white'
                    : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Trending Hashtags Strip */}
        {(scope === 'all' || scope === 'hashtags') && filteredHashtags.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display font-bold text-lg">الوسوم الرائجة</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {filteredHashtags.map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => setQuery(item.tag)}
                  className="text-right p-3 rounded-xl border border-zinc-200 dark:border-zinc-800/80 hover:border-[#ff2d55]/60 bg-zinc-50/70 dark:bg-zinc-900/50 transition-colors cursor-pointer"
                >
                  <p className="font-semibold text-sm flex items-center gap-1 truncate">
                    <Hash className="w-3.5 h-3.5 text-[#ff2d55] shrink-0" />
                    <span className="truncate">{item.tag}</span>
                  </p>
                  <p className="font-mono-num text-xs text-zinc-500 mt-1">
                    {formatCompactCount(item.views)} مشاهدة
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Creators Row */}
        {(scope === 'all' || scope === 'users') && filteredCreators.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display font-bold text-lg">صنّاع المحتوى</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredCreators.slice(0, scope === 'users' ? 12 : 6).map((creator) => {
                const following = followingIds.has(creator.uid);
                return (
                  <div
                    key={creator.uid}
                    className="flex items-center gap-3 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-900/40"
                  >
                    <button type="button" onClick={() => onSelectCreator(creator)} className="cursor-pointer shrink-0">
                      <Avatar src={creator.avatarUrl} name={creator.displayName} size="md" verified={creator.verified} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectCreator(creator)}
                      className="flex-1 min-w-0 text-right cursor-pointer"
                    >
                      <p className="font-semibold text-sm truncate">{creator.displayName}</p>
                      <p className="text-xs text-zinc-500 truncate">
                        <span className="font-mono-num">{formatCompactCount(creator.followersCount)}</span> متابع · {creator.category || 'منشئ محتوى'}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFollow(creator)}
                      className={`h-8 px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        following
                          ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                          : 'bg-[#ff2d55] text-white hover:bg-[#e11d48]'
                      }`}
                    >
                      {following ? 'أتابعه' : 'متابعة'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Explore Video Grid */}
        {(scope === 'all' || scope === 'videos') && (
          <section className="space-y-3">
            <h2 className="font-display font-bold text-lg">
              {q ? `نتائج المقاطع (${filteredVideos.length})` : 'مقاطع مختارة لك'}
            </h2>
            {filteredVideos.length === 0 ? (
              <div className="py-12 text-center text-sm text-zinc-500 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl">
                لا توجد مقاطع مطابقة لبحثك حالياً.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {filteredVideos.map((video) => (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => onSelectVideo(video)}
                    className="group text-right space-y-2 cursor-pointer"
                  >
                    <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-zinc-900">
                      <img
                        src={video.coverUrl}
                        alt={video.caption}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                      <div className="absolute bottom-2.5 start-2.5 flex items-center gap-1 text-white text-xs font-semibold font-mono-num">
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>{formatCompactCount(video.viewsCount)}</span>
                      </div>
                    </div>
                    <div className="px-0.5 space-y-1">
                      <p className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100 line-clamp-2 leading-snug">
                        {video.caption}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                        <Avatar src={video.authorAvatar} name={video.authorName} size="xs" />
                        <span className="truncate">{video.authorName}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Trending Sounds */}
        {(scope === 'all' || scope === 'sounds') && filteredSounds.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display font-bold text-lg">الأصوات الأكثر استخداماً</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredSounds.map((sound) => (
                <button
                  key={sound.id}
                  type="button"
                  onClick={() => setQuery(sound.title.split(' ')[0])}
                  className="flex items-center gap-3 p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors text-right cursor-pointer"
                >
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-zinc-900 shrink-0">
                    <img src={sound.cover} alt={sound.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center text-white">
                      <Music2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{sound.title}</p>
                    <p className="text-xs text-zinc-500 truncate">
                      {sound.artist} · <span className="font-mono-num">{formatCompactCount(sound.uses)}</span> استخدام
                    </p>
                  </div>
                  <span className="font-mono-num text-xs text-zinc-400 shrink-0">{sound.duration}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
