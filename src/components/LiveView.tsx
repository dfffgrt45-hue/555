import React, { useEffect, useRef, useState } from 'react';
import { Radio, Eye, Heart, Gift, Send, X, Video, Users } from 'lucide-react';
import { LiveMessage, LiveRoom, UserProfile } from '../types';
import { Avatar } from './Avatar';
import { formatCompactCount, generateSafeId, SCHEMA_LIMITS } from '../lib/format';

interface LiveViewProps {
  rooms: LiveRoom[];
  currentUser: UserProfile | null;
  onStartLiveRoom: (title: string, category: string) => Promise<void>;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

const GIFTS = [
  { id: 'rose', label: 'وردة', coins: 5, symbol: '🌹' },
  { id: 'coffee', label: 'قهوة', coins: 15, symbol: '☕' },
  { id: 'star', label: 'نجمة', coins: 30, symbol: '⭐' },
  { id: 'crown', label: 'تاج', coins: 100, symbol: '👑' },
];

interface FloatingGift {
  id: number;
  symbol: string;
  sender: string;
}

export function LiveView({ rooms, currentUser, onStartLiveRoom, onRequireAuth, onToast }: LiveViewProps) {
  const [selectedRoom, setSelectedRoom] = useState<LiveRoom | null>(null);
  const [chatText, setChatText] = useState('');
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [floatingGifts, setFloatingGifts] = useState<FloatingGift[]>([]);
  const [roomLikes, setRoomLikes] = useState(0);
  const [coins, setCoins] = useState(250);
  const [showHostModal, setShowHostModal] = useState(false);
  const [hostTitle, setHostTitle] = useState('');
  const [hostCategory, setHostCategory] = useState('موسيقى');
  const [isHosting, setIsHosting] = useState(false);
  const hostVideoRef = useRef<HTMLVideoElement | null>(null);
  const hostStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!selectedRoom) return;
    setRoomLikes(selectedRoom.likesCount);
    setMessages([
      {
        id: 'lm_1',
        roomId: selectedRoom.id,
        senderId: 'sys_1',
        senderName: 'سارة',
        text: 'أهلاً بالجميع في البث! الصوت والصورة ممتازين',
        createdAtMs: Date.now() - 40000,
      },
      {
        id: 'lm_2',
        roomId: selectedRoom.id,
        senderId: 'sys_2',
        senderName: 'فهد',
        text: 'بث رائع وممتع كالعادة',
        createdAtMs: Date.now() - 18000,
      },
    ]);
  }, [selectedRoom]);

  useEffect(() => {
    return () => {
      hostStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const triggerHostCamera = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!hostTitle.trim()) {
      onToast('أدخل عنواناً للبث المباشر');
      return;
    }
    await onStartLiveRoom(hostTitle.trim().slice(0, SCHEMA_LIMITS.liveTitleMax), hostCategory);
    setShowHostModal(false);
    setIsHosting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      hostStreamRef.current = stream;
      if (hostVideoRef.current) {
        hostVideoRef.current.srcObject = stream;
        await hostVideoRef.current.play();
      }
    } catch {
      onToast('بدأ البث بدون كاميرا — يمكنك التبديل لاحقاً');
    }
  };

  const stopHosting = () => {
    hostStreamRef.current?.getTracks().forEach((t) => t.stop());
    hostStreamRef.current = null;
    setIsHosting(false);
    setHostTitle('');
    onToast('تم إنهاء البث المباشر');
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom || !chatText.trim()) return;
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setMessages((prev) => [
      ...prev.slice(-40),
      {
        id: generateSafeId('lm'),
        roomId: selectedRoom.id,
        senderId: currentUser.uid,
        senderName: currentUser.displayName,
        text: chatText.trim().slice(0, SCHEMA_LIMITS.liveMessageMax),
        createdAtMs: Date.now(),
      },
    ]);
    setChatText('');
  };

  const sendGift = (gift: (typeof GIFTS)[number]) => {
    if (!selectedRoom) return;
    if (coins < gift.coins) {
      onToast('رصيد العملات غير كافٍ');
      return;
    }
    setCoins((c) => c - gift.coins);
    const id = Date.now() + Math.random();
    const sender = currentUser?.displayName || 'مشاهد';
    setFloatingGifts((prev) => [...prev, { id, symbol: gift.symbol, sender }]);
    setMessages((prev) => [
      ...prev.slice(-40),
      {
        id: generateSafeId('lm'),
        roomId: selectedRoom.id,
        senderId: currentUser?.uid || 'guest',
        senderName: sender,
        text: `أرسل هدية ${gift.label} ${gift.symbol}`,
        giftName: gift.label,
        createdAtMs: Date.now(),
      },
    ]);
    window.setTimeout(() => {
      setFloatingGifts((prev) => prev.filter((g) => g.id !== id));
    }, 2400);
  };

  return (
    <div className="flex-1 min-h-screen bg-white dark:bg-[#09090b] text-zinc-950 dark:text-zinc-50 pb-24 lg:pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-2xl">البث المباشر</h1>
            <p className="text-sm text-zinc-500 mt-0.5">شاهد الجلسات المباشرة أو ابدأ بثك التفاعلي الآن</p>
          </div>
          <button
            type="button"
            onClick={() => (isHosting ? stopHosting() : setShowHostModal(true))}
            className="h-11 px-4 rounded-xl bg-[#ff2d55] hover:bg-[#e11d48] text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Video className="w-4 h-4" />
            <span>{isHosting ? 'إنهاء البث' : 'ابدأ بثك'}</span>
          </button>
        </div>

        {/* Active Host Preview */}
        {isHosting && (
          <div className="relative rounded-2xl overflow-hidden bg-zinc-950 border border-[#ff2d55]/50 aspect-video max-h-[380px] w-full flex items-center justify-center">
            <video ref={hostVideoRef} muted playsInline className="w-full h-full object-cover scale-x-[-1]" />
            <div className="absolute top-3 start-3 flex items-center gap-2 bg-[#ff2d55] text-white text-xs font-bold px-3 py-1 rounded-lg">
              <Radio className="w-3.5 h-3.5" />
              مباشر الآن · {hostTitle}
            </div>
          </div>
        )}

        {/* Rooms Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              onClick={() => setSelectedRoom(room)}
              className="group text-right rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-950 cursor-pointer relative aspect-[4/5]"
            >
              <img
                src={room.coverUrl}
                alt={room.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/70 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

              <div className="absolute top-3 start-3 flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#ff2d55] text-white text-[11px] font-bold">مباشر</span>
                <span className="font-mono-num flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/55 backdrop-blur-sm text-white text-[11px]">
                  <Eye className="w-3 h-3" />
                  {formatCompactCount(room.viewersCount)}
                </span>
              </div>

              <div className="absolute inset-x-3 bottom-3 text-white space-y-2">
                <p className="font-display font-bold text-base line-clamp-2 leading-snug">{room.title}</p>
                <div className="flex items-center gap-2">
                  <Avatar src={room.hostAvatar} name={room.hostName} size="xs" />
                  <span className="text-xs font-medium text-white/90 truncate">{room.hostName}</span>
                  <span className="text-xs text-white/60">· {room.category}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Live Room Viewer Modal */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col lg:flex-row">
          {/* Video Stage */}
          <div className="relative flex-1 bg-zinc-950 overflow-hidden">
            <img
              src={selectedRoom.coverUrl}
              alt={selectedRoom.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover animate-ken-burns-a"
            />
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/75 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/80 to-transparent" />

            {/* Top bar */}
            <div className="absolute top-3 inset-x-3 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full">
                <Avatar src={selectedRoom.hostAvatar} name={selectedRoom.hostName} size="xs" />
                <div>
                  <p className="text-xs font-bold leading-none">{selectedRoom.hostName}</p>
                  <p className="font-mono-num text-[10px] text-white/75 flex items-center gap-1 mt-0.5">
                    <Users className="w-3 h-3" /> {formatCompactCount(selectedRoom.viewersCount)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                aria-label="إغلاق البث"
                className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-md text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Floating Gifts */}
            <div className="pointer-events-none absolute bottom-24 start-6 space-y-2">
              {floatingGifts.map((fg) => (
                <div
                  key={fg.id}
                  className="animate-float-gift flex items-center gap-2 bg-black/65 backdrop-blur-md text-white px-3 py-1.5 rounded-full text-sm font-semibold"
                >
                  <span className="text-xl">{fg.symbol}</span>
                  <span>{fg.sender}</span>
                </div>
              ))}
            </div>

            {/* Like & Coin Bar */}
            <div className="absolute bottom-4 inset-x-4 flex items-center justify-between text-white">
              <p className="text-sm font-semibold truncate max-w-[60%]">{selectedRoom.title}</p>
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-xs bg-black/55 px-2.5 py-1.5 rounded-full">
                  الرصيد: {coins}
                </span>
                <button
                  type="button"
                  onClick={() => setRoomLikes((n) => n + 1)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ff2d55] text-white text-xs font-bold active:scale-95 transition-transform cursor-pointer"
                >
                  <Heart className="w-4 h-4 fill-white" />
                  <span className="font-mono-num">{formatCompactCount(roomLikes)}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Live Chat Sidebar */}
          <div className="w-full lg:w-[360px] h-[44dvh] lg:h-full bg-zinc-950 border-t lg:border-t-0 lg:border-r border-zinc-800 flex flex-col text-white">
            <div className="px-4 py-3 border-b border-zinc-800 text-xs font-semibold text-zinc-400">
              الدردشة المباشرة
            </div>
            <div className="flex-1 overflow-y-auto thin-scrollbar px-4 py-3 space-y-2.5">
              {messages.map((m) => (
                <div key={m.id} className="text-sm leading-relaxed">
                  <span className="font-semibold text-[#ff2d55] ms-1.5">{m.senderName}:</span>
                  <span className={m.giftName ? 'text-amber-300 font-semibold' : 'text-zinc-200'}>{m.text}</span>
                </div>
              ))}
            </div>

            {/* Gift Bar */}
            <div className="px-3 py-2 border-t border-zinc-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
              <Gift className="w-4 h-4 text-amber-400 shrink-0" />
              {GIFTS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => sendGift(g)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-xs font-medium shrink-0 cursor-pointer"
                >
                  <span>{g.symbol}</span>
                  <span>{g.label}</span>
                  <span className="font-mono-num text-amber-400">{g.coins}</span>
                </button>
              ))}
            </div>

            <form onSubmit={sendChat} className="p-3 pb-safe border-t border-zinc-800 flex items-center gap-2">
              <input
                type="text"
                value={chatText}
                maxLength={SCHEMA_LIMITS.liveMessageMax}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="اكتب رسالة للبث..."
                className="flex-1 h-10 px-3.5 rounded-xl bg-zinc-900 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
              />
              <button
                type="submit"
                aria-label="إرسال"
                className="w-10 h-10 rounded-xl bg-[#ff2d55] text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Start Broadcast Modal */}
      {showHostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/65 backdrop-blur-xs" onClick={() => setShowHostModal(false)} />
          <form
            onSubmit={triggerHostCamera}
            className="relative z-10 w-full max-w-md rounded-3xl bg-white dark:bg-[#141417] border border-zinc-200 dark:border-zinc-800 p-6 space-y-4"
          >
            <h3 className="font-display font-bold text-lg">بدء بث مباشر جديد</h3>
            <input
              type="text"
              value={hostTitle}
              maxLength={SCHEMA_LIMITS.liveTitleMax}
              onChange={(e) => setHostTitle(e.target.value)}
              placeholder="عنوان البث المباشر..."
              className="w-full h-11 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
            />
            <select
              value={hostCategory}
              onChange={(e) => setHostCategory(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
            >
              <option value="موسيقى">موسيقى</option>
              <option value="فنون">فنون</option>
              <option value="طبخ">طبخ</option>
              <option value="رياضة">رياضة</option>
              <option value="سفر">سفر</option>
              <option value="دردشة عامة">دردشة عامة</option>
            </select>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowHostModal(false)}
                className="flex-1 h-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-semibold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 h-11 rounded-xl bg-[#ff2d55] text-white text-sm font-semibold hover:bg-[#e11d48] cursor-pointer"
              >
                ابدأ البث الآن
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
