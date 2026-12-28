import { X, Moon, Sun, LogOut, Trash2, Shield, PlayCircle, Clock } from 'lucide-react';
import { AppPreferences, MessagePermission, UserProfile } from '../types';

interface SettingsModalProps {
  preferences: AppPreferences;
  currentUser: UserProfile | null;
  onClose: () => void;
  onUpdatePrefs: (patch: Partial<AppPreferences>) => void;
  onUpdateAccountPrivacy: (patch: Partial<UserProfile>) => Promise<void>;
  onClearCache: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenAuth: () => void;
}

export function SettingsModal({
  preferences,
  currentUser,
  onClose,
  onUpdatePrefs,
  onUpdateAccountPrivacy,
  onClearCache,
  onSignOut,
  onOpenAuth,
}: SettingsModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg max-h-[88dvh] rounded-t-3xl lg:rounded-3xl bg-white dark:bg-[#141417] border border-zinc-200 dark:border-zinc-800 flex flex-col overflow-hidden animate-sheet-up">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <h3 className="font-display font-bold text-lg">الإعدادات والخصوصية</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="w-9 h-9 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scrollbar p-5 space-y-6 pb-safe">
          {/* Appearance */}
          <section className="space-y-3">
            <h4 className="text-xs font-bold text-zinc-500 flex items-center gap-1.5">
              {preferences.theme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              المظهر
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdatePrefs({ theme: 'dark' })}
                className={`h-11 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                  preferences.theme === 'dark'
                    ? 'border-[#ff2d55] bg-[#ff2d55]/10 text-[#ff2d55]'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <Moon className="w-4 h-4" />
                الوضع الداكن
              </button>
              <button
                type="button"
                onClick={() => onUpdatePrefs({ theme: 'light' })}
                className={`h-11 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                  preferences.theme === 'light'
                    ? 'border-[#ff2d55] bg-[#ff2d55]/10 text-[#ff2d55]'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <Sun className="w-4 h-4" />
                الوضع الفاتح
              </button>
            </div>
          </section>

          {/* Playback Preferences */}
          <section className="space-y-2">
            <h4 className="text-xs font-bold text-zinc-500 flex items-center gap-1.5">
              <PlayCircle className="w-3.5 h-3.5" />
              التشغيل والعرض
            </h4>
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
              <RowSwitch
                label="التمرير التلقائي للمقطع التالي"
                value={preferences.autoScroll}
                onChange={(v) => onUpdatePrefs({ autoScroll: v })}
              />
              <RowSwitch
                label="كتم الصوت افتراضياً"
                value={preferences.mutedDefault}
                onChange={(v) => onUpdatePrefs({ mutedDefault: v })}
              />
              <RowSwitch
                label="إظهار الترجمة التوضيحية"
                value={preferences.showCaptions}
                onChange={(v) => onUpdatePrefs({ showCaptions: v })}
              />
              <RowSwitch
                label="وضع توفير البيانات"
                value={preferences.dataSaver}
                onChange={(v) => onUpdatePrefs({ dataSaver: v })}
              />
            </div>
          </section>

          {/* Privacy & Permissions */}
          {currentUser && (
            <section className="space-y-2">
              <h4 className="text-xs font-bold text-zinc-500 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                الخصوصية وصلاحيات الحساب
              </h4>
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
                <RowSwitch
                  label="حساب خاص (المتابعون فقط)"
                  value={currentUser.isPrivate}
                  onChange={(v) =>
                    void onUpdateAccountPrivacy({
                      isPrivate: v,
                      visibility: v ? 'private' : 'public',
                    })
                  }
                />
                <RowSwitch
                  label="إخفاء المقاطع التي أعجبتني"
                  value={Boolean(currentUser.hideLikedVideos)}
                  onChange={(v) => void onUpdateAccountPrivacy({ hideLikedVideos: v })}
                />
                <RowSwitch
                  label="السماح بالتعليقات افتراضياً"
                  value={currentUser.allowCommentsDefault ?? true}
                  onChange={(v) => void onUpdateAccountPrivacy({ allowCommentsDefault: v })}
                />
                <RowSwitch
                  label="السماح بالدويتو افتراضياً"
                  value={currentUser.allowDuetDefault ?? true}
                  onChange={(v) => void onUpdateAccountPrivacy({ allowDuetDefault: v })}
                />
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-sm font-medium">من يمكنه مراسلتي</span>
                  <select
                    value={currentUser.allowMessagesFrom || 'everyone'}
                    onChange={(e) =>
                      void onUpdateAccountPrivacy({ allowMessagesFrom: e.target.value as MessagePermission })
                    }
                    className="h-9 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
                  >
                    <option value="everyone">الجميع</option>
                    <option value="friends">الأصدقاء</option>
                    <option value="none">لا أحد</option>
                  </select>
                </div>
              </div>
            </section>
          )}

          {/* Screen time */}
          <section className="space-y-2">
            <h4 className="text-xs font-bold text-zinc-500 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              الرفاهية الرقمية
            </h4>
            <div className="flex items-center justify-between px-4 py-3 rounded-2xl border border-zinc-200 dark:border-zinc-800">
              <span className="text-sm font-medium">تذكير وقت الشاشة اليومي</span>
              <select
                value={preferences.screenTimeMinutes}
                onChange={(e) => onUpdatePrefs({ screenTimeMinutes: Number(e.target.value) })}
                className="font-mono-num h-9 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
              >
                <option value={0}>معطّل</option>
                <option value={30}>30 دقيقة</option>
                <option value={60}>60 دقيقة</option>
                <option value={120}>120 دقيقة</option>
              </select>
            </div>
          </section>

          {/* Storage & Account */}
          <div className="space-y-2.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => void onClearCache()}
              className="w-full h-11 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-zinc-500" />
              مسح الذاكرة المؤقتة والمسودات
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="w-full h-11 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                تسجيل الخروج
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="w-full h-11 rounded-xl bg-[#ff2d55] text-white text-sm font-semibold hover:bg-[#e11d48] cursor-pointer"
              >
                تسجيل الدخول بحساب Google
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function RowSwitch({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <span className="text-sm font-medium">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
          value ? 'bg-[#ff2d55]' : 'bg-zinc-300 dark:bg-zinc-700'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
            value ? '-translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
