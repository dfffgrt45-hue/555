import React, { useState } from 'react';
import { X } from 'lucide-react';
import { UserProfile } from '../types';
import { MEDIA_ASSETS } from '../data/showcase';
import { sanitizeUsername, SCHEMA_LIMITS } from '../lib/format';

interface EditProfileModalProps {
  profile: UserProfile;
  onClose: () => void;
  onSave: (updates: Partial<UserProfile>) => Promise<void>;
}

export function EditProfileModal({ profile, onClose, onSave }: EditProfileModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [website, setWebsite] = useState(profile.website || '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        displayName: displayName.trim().slice(0, SCHEMA_LIMITS.displayNameMax) || profile.displayName,
        username: sanitizeUsername(username, 'user'),
        bio: bio.trim().slice(0, SCHEMA_LIMITS.bioMax),
        website: website.trim().slice(0, SCHEMA_LIMITS.websiteMax),
        avatarUrl,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-md rounded-t-3xl lg:rounded-3xl bg-white dark:bg-[#141417] border border-zinc-200 dark:border-zinc-800 p-5 pb-safe space-y-4 animate-sheet-up"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base">تعديل الملف الشخصي</h3>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-500">اختر صورة رمزية</p>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {Object.values(MEDIA_ASSETS).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setAvatarUrl(src)}
                className={`w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 cursor-pointer ${
                  avatarUrl === src ? 'border-[#ff2d55]' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={src} alt="صورة رمزية" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-500">الاسم الظاهر</label>
          <input
            type="text"
            value={displayName}
            maxLength={SCHEMA_LIMITS.displayNameMax}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-500">اسم المستخدم (@)</label>
          <input
            type="text"
            dir="ltr"
            value={username}
            maxLength={SCHEMA_LIMITS.usernameMax}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-500">النبذة التعريفية</label>
          <textarea
            value={bio}
            maxLength={SCHEMA_LIMITS.bioMax}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            className="w-full p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55] resize-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-500">رابط الموقع (اختياري)</label>
          <input
            type="text"
            dir="ltr"
            value={website}
            maxLength={SCHEMA_LIMITS.websiteMax}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="example.com"
            className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
          />
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-semibold cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 h-11 rounded-xl bg-[#ff2d55] text-white text-sm font-semibold hover:bg-[#e11d48] disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
          </button>
        </div>
      </form>
    </div>
  );
}
