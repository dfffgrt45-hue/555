import React, { useMemo, useState } from 'react';
import {
  Bell,
  MessageCircle,
  Send,
  Heart,
  UserPlus,
  Repeat2,
  CheckCheck,
  ArrowRight,
  Search,
  Lock,
} from 'lucide-react';
import { Conversation, DirectMessage, NotificationItem, UserProfile } from '../types';
import { Avatar } from './Avatar';
import { formatRelativeArabic, SCHEMA_LIMITS } from '../lib/format';

interface InboxViewProps {
  initialSection: 'messages' | 'notifications';
  currentUser: UserProfile | null;
  creators: UserProfile[];
  notifications: NotificationItem[];
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: DirectMessage[];
  onSelectConversation: (convId: string | null) => void;
  onStartConversation: (user: UserProfile) => void;
  onSendMessage: (text: string) => void;
  onMarkAllRead: () => void;
  onSelectUser: (uid: string) => void;
  onRequireAuth: () => void;
}

export function InboxView({
  initialSection,
  currentUser,
  creators,
  notifications,
  conversations,
  activeConversationId,
  messages,
  onSelectConversation,
  onStartConversation,
  onSendMessage,
  onMarkAllRead,
  onSelectUser,
  onRequireAuth,
}: InboxViewProps) {
  const [section, setSection] = useState<'messages' | 'notifications'>(initialSection);
  const [notifFilter, setNotifFilter] = useState<'all' | 'like' | 'comment' | 'follow'>('all');
  const [msgText, setMsgText] = useState('');
  const [searchConv, setSearchConv] = useState('');

  const filteredNotifications = useMemo(() => {
    if (notifFilter === 'all') return notifications;
    return notifications.filter((n) => n.type === notifFilter);
  }, [notifications, notifFilter]);

  const activeConversation = conversations.find((c) => c.id === activeConversationId) || null;
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const filteredCreators = creators.filter((c) => {
    if (currentUser && c.uid === currentUser.uid) return false;
    if (!searchConv.trim()) return true;
    const q = searchConv.trim().toLowerCase();
    return c.displayName.toLowerCase().includes(q) || c.username.toLowerCase().includes(q);
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!msgText.trim()) return;
    onSendMessage(msgText.trim().slice(0, SCHEMA_LIMITS.messageMax));
    setMsgText('');
  };

  return (
    <div className="flex-1 min-h-screen bg-white dark:bg-[#09090b] text-zinc-950 dark:text-zinc-50 pb-20 lg:pb-0 flex flex-col">
      {/* Header Switcher */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between gap-4 shrink-0">
        <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-xl">
          <button
            type="button"
            onClick={() => setSection('messages')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              section === 'messages' ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm' : 'text-zinc-500'
            }`}
          >
            <MessageCircle className="w-4 h-4" />
            الرسائل
          </button>
          <button
            type="button"
            onClick={() => setSection('notifications')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              section === 'notifications' ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm' : 'text-zinc-500'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>الإشعارات</span>
            {unreadNotifCount > 0 && (
              <span className="font-mono-num text-[11px] bg-[#ff2d55] text-white px-1.5 rounded-full">
                {unreadNotifCount}
              </span>
            )}
          </button>
        </div>

        {section === 'notifications' && unreadNotifCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="text-xs font-semibold text-[#ff2d55] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4" />
            تحديد الكل كمقروء
          </button>
        )}
      </div>

      {/* Notifications Tab */}
      {section === 'notifications' ? (
        <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-5 space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                ['all', 'الكل'],
                ['like', 'الإعجابات'],
                ['comment', 'التعليقات'],
                ['follow', 'المتابعون'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setNotifFilter(id)}
                className={`h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  notifFilter === id
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredNotifications.length === 0 ? (
            <div className="py-16 text-center text-sm text-zinc-500">لا توجد إشعارات في هذا التصنيف حالياً.</div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {filteredNotifications.map((item) => {
                const Icon =
                  item.type === 'like'
                    ? Heart
                    : item.type === 'follow'
                    ? UserPlus
                    : item.type === 'repost'
                    ? Repeat2
                    : MessageCircle;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectUser(item.actorId)}
                    className={`w-full flex items-center gap-3 py-3.5 px-2 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-900/50 text-right transition-colors cursor-pointer ${
                      !item.read ? 'bg-[#ff2d55]/[0.04]' : ''
                    }`}
                  >
                    <Avatar src={item.actorAvatar} name={item.actorName} size="md" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-zinc-900 dark:text-zinc-100">
                        <span className="font-bold">{item.actorName}</span>{' '}
                        <span className="text-zinc-600 dark:text-zinc-400">{item.previewText}</span>
                      </p>
                      <span className="text-xs text-zinc-400">{formatRelativeArabic(item.createdAtMs)}</span>
                    </div>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        item.type === 'like' ? 'text-[#ff2d55]' : 'text-zinc-400'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Direct Messages Split View */
        <div className="flex-1 flex overflow-hidden lg:h-[calc(100vh-76px)]">
          {/* Conversation List */}
          <aside
            className={`${
              activeConversation ? 'hidden lg:flex' : 'flex'
            } flex-col w-full lg:w-[320px] shrink-0 border-l border-zinc-200 dark:border-zinc-800 p-3 gap-3 overflow-y-auto thin-scrollbar`}
          >
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchConv}
                onChange={(e) => setSearchConv(e.target.value)}
                placeholder="ابحث أو ابدأ محادثة..."
                className="w-full h-10 ps-9 pe-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
              />
            </div>

            {conversations.length > 0 && (
              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-zinc-500 px-2">المحادثات النشطة</p>
                {conversations.map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => onSelectConversation(conv.id)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-right transition-colors cursor-pointer ${
                      activeConversationId === conv.id
                        ? 'bg-[#ff2d55]/10 text-zinc-950 dark:text-white'
                        : 'hover:bg-zinc-100 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <Avatar src={conv.otherUser?.avatarUrl} name={conv.otherUser?.displayName || 'مستخدم'} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{conv.otherUser?.displayName || 'محادثة'}</p>
                      <p className="text-xs text-zinc-500 truncate">{conv.lastMessage || 'ابدأ الحديث الآن'}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-1 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <p className="text-[11px] font-semibold text-zinc-500 px-2">مراسلة سريعة</p>
              {filteredCreators.map((creator) => (
                <button
                  key={creator.uid}
                  type="button"
                  onClick={() => onStartConversation(creator)}
                  className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900 text-right transition-colors cursor-pointer"
                >
                  <Avatar src={creator.avatarUrl} name={creator.displayName} size="sm" verified={creator.verified} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{creator.displayName}</p>
                    <p className="text-xs text-zinc-500 truncate" dir="ltr">@{creator.username}</p>
                  </div>
                </button>
              ))}
            </div>
          </aside>

          {/* Chat Thread */}
          <div className={`${activeConversation ? 'flex' : 'hidden lg:flex'} flex-1 flex-col bg-zinc-50/40 dark:bg-[#09090b]`}>
            {!activeConversation ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-zinc-500">
                <MessageCircle className="w-12 h-12 mb-3 opacity-40" />
                <p className="text-base font-bold text-zinc-800 dark:text-zinc-200">رسائلك الخاصة</p>
                <p className="text-sm mt-1">اختر محادثة أو ابدأ رسالة جديدة مع أي مبدع</p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090b]">
                  <button
                    type="button"
                    onClick={() => onSelectConversation(null)}
                    className="lg:hidden w-9 h-9 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </button>
                  <Avatar
                    src={activeConversation.otherUser?.avatarUrl}
                    name={activeConversation.otherUser?.displayName || 'مستخدم'}
                    size="sm"
                    verified={activeConversation.otherUser?.verified}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{activeConversation.otherUser?.displayName || 'محادثة'}</p>
                    <p className="text-xs text-zinc-500 truncate" dir="ltr">
                      @{activeConversation.otherUser?.username || 'creator'}
                    </p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto thin-scrollbar p-4 space-y-3">
                  {messages.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                      ابدأ المحادثة بأول رسالة
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isMine = currentUser ? m.senderId === currentUser.uid : m.senderId === 'guest_me';
                      return (
                        <div key={m.id} className={`flex ${isMine ? 'justify-start' : 'justify-end'}`}>
                          <div
                            className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                              isMine
                                ? 'bg-[#ff2d55] text-white'
                                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-100'
                            }`}
                          >
                            <p>{m.text}</p>
                            <span className={`block text-[10px] mt-1 ${isMine ? 'text-white/75' : 'text-zinc-500'}`}>
                              {formatRelativeArabic(m.createdAtMs)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090b]">
                  {currentUser ? (
                    <form onSubmit={handleSend} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={msgText}
                        maxLength={SCHEMA_LIMITS.messageMax}
                        onChange={(e) => setMsgText(e.target.value)}
                        placeholder="اكتب رسالة..."
                        className="flex-1 h-11 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
                      />
                      <button
                        type="submit"
                        disabled={!msgText.trim()}
                        aria-label="إرسال الرسالة"
                        className="w-11 h-11 rounded-xl bg-[#ff2d55] text-white flex items-center justify-center hover:bg-[#e11d48] disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={onRequireAuth}
                      className="w-full h-11 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      سجّل الدخول لإرسال الرسائل الخاصة
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
