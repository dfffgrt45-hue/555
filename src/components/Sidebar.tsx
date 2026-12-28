import {
  Home,
  Users,
  Compass,
  Radio,
  MessageCircle,
  Bell,
  PlusSquare,
  User,
  UserCheck,
  Search,
  Settings,
  LogIn,
} from 'lucide-react';
import { NavTab, UserProfile } from '../types';
import { Avatar } from './Avatar';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onSelectCreator: (creator: UserProfile) => void;
  currentUser: UserProfile | null;
  suggestedCreators: UserProfile[];
  followingIds: Set<string>;
  unreadNotifications: number;
  unreadMessages: number;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  onOpenSearch,
  onOpenSettings,
  onOpenAuth,
  onSelectCreator,
  currentUser,
  suggestedCreators,
  followingIds,
  unreadNotifications,
  unreadMessages,
}: SidebarProps) {
  const navItems: { id: NavTab; label: string; icon: typeof Home; badge?: number }[] = [
    { id: 'home', label: 'لك', icon: Home },
    { id: 'following', label: 'أتابعهم', icon: UserCheck },
    { id: 'friends', label: 'الأصدقاء', icon: Users },
    { id: 'explore', label: 'استكشاف', icon: Compass },
    { id: 'live', label: 'بث مباشر', icon: Radio },
    { id: 'messages', label: 'الرسائل', icon: MessageCircle, badge: unreadMessages },
    { id: 'notifications', label: 'الإشعارات', icon: Bell, badge: unreadNotifications },
    { id: 'create', label: 'نشر مقطع', icon: PlusSquare },
    { id: 'profile', label: 'ملفي', icon: User },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-[244px] xl:w-[260px] shrink-0 h-screen sticky top-0 border-l border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#09090b] px-3 py-4 overflow-y-auto thin-scrollbar select-none z-30">
      {/* Brand mark */}
      <button
        onClick={() => onSelectTab('home')}
        className="flex items-center gap-2.5 px-3 py-2 mb-3 text-right rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
      >
        <span className="w-8 h-8 rounded-lg bg-[#ff2d55] text-white flex items-center justify-center font-display font-extrabold text-lg shrink-0">
          ن
        </span>
        <span className="font-display font-extrabold text-xl tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0">
          نبض
        </span>
      </button>

      {/* Search trigger */}
      <button
        onClick={onOpenSearch}
        className="flex items-center gap-2.5 px-3 py-2.5 mb-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 text-sm transition-colors cursor-pointer"
      >
        <Search className="w-4 h-4 shrink-0" />
        <span className="truncate whitespace-nowrap">ابحث عن مقاطع أو حسابات</span>
      </button>

      {/* Main Nav */}
      <nav className="flex flex-col gap-0.5 mb-4" aria-label="التنقل الرئيسي">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-[15px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-[#ff2d55] bg-[#ff2d55]/10'
                  : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.4 : 1.9} />
                <span>{item.label}</span>
              </span>
              {item.badge && item.badge > 0 ? (
                <span className="font-mono-num text-[11px] font-semibold min-w-[20px] h-5 px-1.5 rounded-full bg-[#ff2d55] text-white flex items-center justify-center">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Auth / Settings */}
      <div className="border-t border-zinc-200 dark:border-zinc-800/80 pt-4 mb-4 space-y-2">
        {currentUser ? (
          <button
            onClick={() => onSelectTab('profile')}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors text-right cursor-pointer"
          >
            <Avatar src={currentUser.avatarUrl} name={currentUser.displayName} size="sm" verified={currentUser.verified} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate">{currentUser.displayName}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate" dir="ltr">@{currentUser.username}</p>
            </div>
          </button>
        ) : (
          <button
            onClick={onOpenAuth}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#ff2d55] hover:bg-[#e11d48] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>تسجيل الدخول</span>
          </button>
        )}

        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>الإعدادات والخصوصية</span>
        </button>
      </div>

      {/* Suggested creators */}
      <div className="border-t border-zinc-200 dark:border-zinc-800/80 pt-4">
        <p className="px-3 mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">حسابات مقترحة</p>
        <div className="flex flex-col gap-1">
          {suggestedCreators.slice(0, 5).map((creator) => (
            <button
              key={creator.uid}
              onClick={() => onSelectCreator(creator)}
              className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors text-right cursor-pointer"
            >
              <Avatar src={creator.avatarUrl} name={creator.displayName} size="xs" verified={creator.verified} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">{creator.displayName}</p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {followingIds.has(creator.uid) ? 'تتابعه' : creator.category || creator.username}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <footer className="mt-auto pt-6 px-3 text-[11px] text-zinc-400 dark:text-zinc-500 leading-relaxed">
        نبض · منصة الفيديو القصيرة
      </footer>
    </aside>
  );
}
