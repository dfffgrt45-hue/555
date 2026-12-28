import { Home, Compass, Plus, MessageSquare, User } from 'lucide-react';
import { NavTab } from '../types';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  unreadCount: number;
  overlayDark?: boolean;
}

export function BottomNav({ activeTab, onSelectTab, unreadCount, overlayDark = false }: BottomNavProps) {
  const isFeed = overlayDark;

  const wrapperClass = isFeed
    ? 'bg-black/85 backdrop-blur-md border-t border-white/10 text-zinc-300'
    : 'bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400';

  const activeText = isFeed ? 'text-white' : 'text-zinc-950 dark:text-white';

  return (
    <nav
      aria-label="شريط التنقل السفلي"
      className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe ${wrapperClass}`}
    >
      <div className="grid grid-cols-5 items-center h-[56px]">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeTab === 'home' || activeTab === 'following' || activeTab === 'friends' ? activeText : ''
          }`}
        >
          <Home className="w-[21px] h-[21px] shrink-0" strokeWidth={activeTab === 'home' ? 2.4 : 1.9} />
          <span className="text-[10px] font-medium whitespace-nowrap">الرئيسية</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('explore')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeTab === 'explore' || activeTab === 'live' ? activeText : ''
          }`}
        >
          <Compass className="w-[21px] h-[21px] shrink-0" strokeWidth={activeTab === 'explore' ? 2.4 : 1.9} />
          <span className="text-[10px] font-medium whitespace-nowrap">استكشاف</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('create')}
          aria-label="نشر مقطع جديد"
          className="min-h-[44px] flex items-center justify-center cursor-pointer"
        >
          <span className="w-11 h-8 rounded-xl bg-[#ff2d55] text-white flex items-center justify-center active:scale-95 transition-transform">
            <Plus className="w-5 h-5 shrink-0" strokeWidth={2.8} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('messages')}
          className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeTab === 'messages' || activeTab === 'notifications' ? activeText : ''
          }`}
        >
          <span className="relative">
            <MessageSquare className="w-[21px] h-[21px] shrink-0" strokeWidth={activeTab === 'messages' ? 2.4 : 1.9} />
            {unreadCount > 0 && (
              <span className="font-mono-num absolute -top-1.5 -start-2 min-w-[16px] h-4 px-1 rounded-full bg-[#ff2d55] text-white text-[9px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </span>
          <span className="text-[10px] font-medium whitespace-nowrap">الوارد</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeTab === 'profile' ? activeText : ''
          }`}
        >
          <User className="w-[21px] h-[21px] shrink-0" strokeWidth={activeTab === 'profile' ? 2.4 : 1.9} />
          <span className="text-[10px] font-medium whitespace-nowrap">ملفي</span>
        </button>
      </div>
    </nav>
  );
}
