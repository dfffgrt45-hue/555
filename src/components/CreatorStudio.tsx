import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  SwitchCamera,
  Music2,
  MapPin,
  Lock,
  Globe,
  Users,
  Save,
  Send,
  X,
  StopCircle,
  Circle,
  Sparkles,
  Link as LinkIcon,
} from 'lucide-react';
import { DraftVideo, PrivacyLevel, UserProfile, VideoPost } from '../types';
import { FEED_CATEGORIES, MEDIA_ASSETS, TRENDING_SOUNDS, VIDEO_FILTERS } from '../data/showcase';
import { extractHashtags, formatDuration, generateSafeId, SCHEMA_LIMITS } from '../lib/format';
import { saveLocalMediaBlob } from '../lib/localMedia';

interface CreatorStudioProps {
  currentUser: UserProfile | null;
  duetSource?: VideoPost | null;
  initialDraft?: DraftVideo | null;
  onPublish: (post: Omit<VideoPost, 'likesCount' | 'commentsCount' | 'bookmarksCount' | 'sharesCount' | 'repostsCount' | 'viewsCount' | 'createdAtMs'>) => Promise<void>;
  onSaveDraft: (draft: DraftVideo) => void;
  onCancelDuet: () => void;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

const DURATIONS = [15, 30, 60];

export function CreatorStudio({
  currentUser,
  duetSource,
  initialDraft,
  onPublish,
  onSaveDraft,
  onCancelDuet,
  onRequireAuth,
  onToast,
}: CreatorStudioProps) {
  const [sourceMode, setSourceMode] = useState<'upload' | 'camera' | 'url'>('upload');
  const [caption, setCaption] = useState(initialDraft?.caption || '');
  const [category, setCategory] = useState(initialDraft?.category || 'أسلوب حياة');
  const [location, setLocation] = useState(initialDraft?.location || '');
  const [soundName, setSoundName] = useState(initialDraft?.soundName || TRENDING_SOUNDS[0].title);
  const [filterName, setFilterName] = useState(initialDraft?.filterName || 'عادي');
  const [privacy, setPrivacy] = useState<PrivacyLevel>(initialDraft?.privacy || 'public');
  const [allowComments, setAllowComments] = useState(initialDraft?.allowComments ?? true);
  const [allowDuet, setAllowDuet] = useState(initialDraft?.allowDuet ?? true);
  const [allowStitch, setAllowStitch] = useState(initialDraft?.allowStitch ?? true);
  const [allowDownload, setAllowDownload] = useState(initialDraft?.allowDownload ?? true);
  const [durationLimit, setDurationLimit] = useState(30);
  const [recordedSec, setRecordedSec] = useState(initialDraft?.durationSec || 20);
  const [coverUrl, setCoverUrl] = useState<string>(initialDraft?.coverUrl || MEDIA_ASSETS.desert);
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'video' | 'image'>('image');
  const [externalUrl, setExternalUrl] = useState('');
  const [localBlob, setLocalBlob] = useState<Blob | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  // Camera state
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');
  const [isRecording, setIsRecording] = useState(false);
  const [recordElapsed, setRecordElapsed] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopCamera = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
    setIsRecording(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async (facing: 'user' | 'environment' = cameraFacing) => {
    setCameraError(null);
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 1280 } },
        audio: true,
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        await videoPreviewRef.current.play();
      }
    } catch {
      setCameraError('تعذّر الوصول إلى الكاميرا أو الميكروفون. يمكنك رفع ملف فيديو أو صورة مباشرة.');
    }
  };

  const toggleRecording = () => {
    if (!streamRef.current) return;
    if (isRecording) {
      recorderRef.current?.stop();
      setIsRecording(false);
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    chunksRef.current = [];
    setRecordElapsed(0);
    try {
      const recorder = new MediaRecorder(streamRef.current);
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setLocalBlob(blob);
        setPreviewVideoUrl(url);
        setMediaType('video');
        setRecordedSec(Math.max(1, recordElapsed || 5));
        onToast('تم تسجيل المقطع بنجاح — جاهز للنشر');
      };
      recorder.start();
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordElapsed((prev) => {
          if (prev + 1 >= durationLimit) {
            recorder.stop();
            setIsRecording(false);
            if (timerRef.current) window.clearInterval(timerRef.current);
            return durationLimit;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      onToast('المتصفح لا يدعم تسجيل الفيديو حالياً');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const url = URL.createObjectURL(file);
    if (isVideo) {
      setLocalBlob(file);
      setPreviewVideoUrl(url);
      setMediaType('video');
      setRecordedSec(25);
      onToast('تم اختيار الفيديو بنجاح');
    } else {
      setPreviewVideoUrl(null);
      setLocalBlob(null);
      setCoverUrl(url);
      setMediaType('image');
      setRecordedSec(15);
      onToast('تم اختيار الصورة للعرض');
    }
  };

  const activeFilterCss = VIDEO_FILTERS.find((f) => f.label === filterName)?.css || 'none';

  const handleSaveDraft = () => {
    const draft: DraftVideo = {
      id: initialDraft?.id || generateSafeId('draft'),
      caption,
      category,
      hashtags: extractHashtags(caption),
      soundName,
      coverUrl: coverUrl.startsWith('blob:') ? MEDIA_ASSETS.desert : coverUrl,
      location,
      filterName,
      privacy,
      allowComments,
      allowDuet,
      allowStitch,
      allowDownload,
      durationSec: recordedSec,
      savedAtMs: Date.now(),
    };
    onSaveDraft(draft);
    onToast('تم حفظ المقطع في المسودات');
  };

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const cleanCaption = caption.trim();
    if (!cleanCaption) {
      onToast('أضف وصفاً قصيراً لمقطعك قبل النشر');
      return;
    }

    setIsPublishing(true);
    try {
      const id = generateSafeId('vid');
      let finalVideoUrl: string | undefined;
      let localBlobKey: string | undefined;

      if (sourceMode === 'url' && externalUrl.trim().startsWith('https://')) {
        finalVideoUrl = externalUrl.trim().slice(0, SCHEMA_LIMITS.urlMax);
      } else if (localBlob) {
        localBlobKey = id;
        await saveLocalMediaBlob(id, localBlob);
        finalVideoUrl = previewVideoUrl || undefined;
      }

      const safeCoverUrl = coverUrl.startsWith('blob:')
        ? MEDIA_ASSETS.desert
        : coverUrl.slice(0, SCHEMA_LIMITS.urlMax);

      await onPublish({
        id,
        authorId: currentUser.uid,
        authorUsername: currentUser.username,
        authorName: currentUser.displayName,
        authorAvatar: currentUser.avatarUrl,
        authorVerified: currentUser.verified,
        caption: cleanCaption.slice(0, SCHEMA_LIMITS.captionMax),
        category,
        hashtags: extractHashtags(cleanCaption),
        soundName: soundName.slice(0, SCHEMA_LIMITS.soundNameMax),
        mediaType: finalVideoUrl ? 'video' : mediaType,
        coverUrl: safeCoverUrl,
        videoUrl: finalVideoUrl,
        location: location.trim().slice(0, SCHEMA_LIMITS.locationMax) || undefined,
        filterName,
        duetOfId: duetSource?.id,
        duetOfAuthor: duetSource?.authorUsername,
        duetCoverUrl: duetSource?.coverUrl,
        durationSec: Math.max(5, Math.min(600, recordedSec)),
        privacy,
        allowComments,
        allowDuet,
        allowStitch,
        allowDownload,
        localBlobKey,
      });

      setCaption('');
      setLocation('');
      setPreviewVideoUrl(null);
      setLocalBlob(null);
      stopCamera();
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-white dark:bg-[#09090b] text-zinc-950 dark:text-zinc-50 pb-24 lg:pb-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display font-bold text-2xl">استوديو النشر</h1>
            <p className="text-sm text-zinc-500 mt-0.5">
              صوّر بالكاميرا أو ارفع مقطعاً واضبط الفلاتر والخصوصية والصلاحيات
            </p>
          </div>
          {duetSource && (
            <button
              type="button"
              onClick={onCancelDuet}
              className="flex items-center gap-1.5 text-xs font-semibold text-rose-500 bg-rose-500/10 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              إلغاء الدويتو
            </button>
          )}
        </div>

        {/* Source Switcher */}
        <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-xl">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setSourceMode('upload');
            }}
            className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              sourceMode === 'upload' ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm' : 'text-zinc-500'
            }`}
          >
            <Upload className="w-4 h-4" />
            رفع ملف
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceMode('camera');
              void startCamera();
            }}
            className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              sourceMode === 'camera' ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm' : 'text-zinc-500'
            }`}
          >
            <Camera className="w-4 h-4" />
            تصوير مباشر
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setSourceMode('url');
            }}
            className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              sourceMode === 'url' ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm' : 'text-zinc-500'
            }`}
          >
            <LinkIcon className="w-4 h-4" />
            رابط فيديو
          </button>
        </div>

        <form onSubmit={handlePublishSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Preview / Camera Stage */}
          <div className="lg:col-span-5 space-y-3">
            <div className="relative aspect-[9/16] max-h-[540px] w-full mx-auto rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              {duetSource && (
                <div className="absolute top-3 start-3 z-20 flex items-center gap-1.5 bg-black/65 backdrop-blur-md text-white text-xs font-semibold px-2.5 py-1 rounded-lg">
                  <Sparkles className="w-3.5 h-3.5 text-[#ff2d55]" />
                  دويتو مع @{duetSource.authorUsername}
                </div>
              )}

              <div className={`w-full h-full ${duetSource ? 'grid grid-cols-2' : ''}`}>
                <div className="relative w-full h-full overflow-hidden">
                  {sourceMode === 'camera' && cameraActive && !previewVideoUrl ? (
                    <video
                      ref={videoPreviewRef}
                      muted
                      playsInline
                      style={{ filter: activeFilterCss }}
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
                  ) : previewVideoUrl ? (
                    <video
                      src={previewVideoUrl}
                      controls
                      playsInline
                      style={{ filter: activeFilterCss }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={coverUrl}
                      alt="معاينة المقطع"
                      referrerPolicy="no-referrer"
                      style={{ filter: activeFilterCss }}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                {duetSource && (
                  <img
                    src={duetSource.coverUrl}
                    alt={duetSource.authorName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover border-r border-white/20"
                  />
                )}
              </div>

              {/* Camera Controls Overlay */}
              {sourceMode === 'camera' && cameraActive && (
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 to-transparent flex flex-col items-center gap-3 z-20">
                  <div className="flex items-center gap-2">
                    {DURATIONS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDurationLimit(d)}
                        className={`font-mono-num px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          durationLimit === d ? 'bg-white text-black' : 'bg-black/50 text-white'
                        }`}
                      >
                        {d}ث
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-6">
                    <button
                      type="button"
                      onClick={() => {
                        const next = cameraFacing === 'user' ? 'environment' : 'user';
                        setCameraFacing(next);
                        void startCamera(next);
                      }}
                      aria-label="تبديل الكاميرا"
                      className="w-11 h-11 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer"
                    >
                      <SwitchCamera className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={toggleRecording}
                      aria-label={isRecording ? 'إيقاف التسجيل' : 'بدء التسجيل'}
                      className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center cursor-pointer"
                    >
                      {isRecording ? (
                        <StopCircle className="w-8 h-8 text-[#ff2d55] fill-[#ff2d55]" />
                      ) : (
                        <Circle className="w-11 h-11 text-[#ff2d55] fill-[#ff2d55]" />
                      )}
                    </button>
                    <span className="font-mono-num text-xs font-semibold text-white min-w-[44px] text-center">
                      {formatDuration(recordElapsed)}
                    </span>
                  </div>
                </div>
              )}

              {sourceMode === 'camera' && cameraError && (
                <div className="absolute inset-0 bg-zinc-950/90 flex flex-col items-center justify-center text-center p-6 text-white gap-3">
                  <Camera className="w-9 h-9 text-zinc-400" />
                  <p className="text-sm text-zinc-300 leading-relaxed">{cameraError}</p>
                  <button
                    type="button"
                    onClick={() => setSourceMode('upload')}
                    className="px-4 py-2 rounded-xl bg-[#ff2d55] text-white text-xs font-semibold cursor-pointer"
                  >
                    الانتقال لرفع ملف
                  </button>
                </div>
              )}
            </div>

            {/* Filter Picker */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-zinc-500">الفلاتر السينمائية</p>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {VIDEO_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterName(f.label)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      filterName === f.label
                        ? 'border-[#ff2d55] bg-[#ff2d55]/10 text-[#ff2d55]'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Post Composer & Permissions */}
          <div className="lg:col-span-7 space-y-5">
            {sourceMode === 'upload' && (
              <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-800 hover:border-[#ff2d55] bg-zinc-50/70 dark:bg-zinc-900/40 cursor-pointer transition-colors text-center">
                <Upload className="w-7 h-7 text-[#ff2d55]" />
                <span className="text-sm font-semibold">اختر فيديو أو صورة من جهازك</span>
                <span className="text-xs text-zinc-500">MP4, WebM, MOV أو JPG/PNG</span>
                <input type="file" accept="video/*,image/*" onChange={handleFileChange} className="hidden" />
              </label>
            )}

            {sourceMode === 'url' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-500">رابط فيديو مباشر (HTTPS)</label>
                <input
                  type="url"
                  dir="ltr"
                  value={externalUrl}
                  onChange={(e) => {
                    setExternalUrl(e.target.value);
                    if (e.target.value.startsWith('https://')) {
                      setPreviewVideoUrl(e.target.value);
                      setMediaType('video');
                    }
                  }}
                  placeholder="https://example.com/clip.mp4"
                  className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
                />
              </div>
            )}

            {/* Cover Gallery Picker */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-500">غلاف سريع (أو استخدم صورتك المرفوعة)</p>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {Object.values(MEDIA_ASSETS).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => {
                      setCoverUrl(src);
                      if (!localBlob && sourceMode !== 'url') setPreviewVideoUrl(null);
                    }}
                    className={`w-12 h-16 rounded-lg overflow-hidden shrink-0 border-2 cursor-pointer transition-all ${
                      coverUrl === src ? 'border-[#ff2d55] scale-105' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={src} alt="غلاف" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            {/* Caption */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-zinc-500">الوصف والهاشتاغات</label>
                <span className="font-mono-num text-zinc-400">{caption.length} / {SCHEMA_LIMITS.captionMax}</span>
              </div>
              <textarea
                value={caption}
                maxLength={SCHEMA_LIMITS.captionMax}
                onChange={(e) => setCaption(e.target.value)}
                rows={4}
                placeholder="اكتب وصفاً جذاباً لمقطعك واستخدم #هاشتاغ لزيادة الوصول..."
                className="w-full p-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#ff2d55] resize-none"
              />
            </div>

            {/* Category, Sound & Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-500">التصنيف</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
                >
                  {FEED_CATEGORIES.filter((c) => c !== 'الكل').map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-500 flex items-center gap-1">
                  <Music2 className="w-3.5 h-3.5" /> الصوت
                </label>
                <select
                  value={soundName}
                  onChange={(e) => setSoundName(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
                >
                  <option value="الصوت الأصلي">الصوت الأصلي</option>
                  {TRENDING_SOUNDS.map((s) => (
                    <option key={s.id} value={s.title}>{s.title}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> الموقع (اختياري)
              </label>
              <input
                type="text"
                value={location}
                maxLength={SCHEMA_LIMITS.locationMax}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="مثال: الرياض، دبي، القاهرة، عمّان..."
                className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff2d55]"
              />
            </div>

            {/* Privacy Selector */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-500">من يمكنه مشاهدة هذا المقطع</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['public', 'الجميع', Globe],
                    ['friends', 'الأصدقاء', Users],
                    ['private', 'أنا فقط', Lock],
                  ] as [PrivacyLevel, string, typeof Globe][]
                ).map(([val, label, Icon]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setPrivacy(val)}
                    className={`h-11 rounded-xl border text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      privacy === val
                        ? 'border-[#ff2d55] bg-[#ff2d55]/10 text-[#ff2d55]'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Granular Permissions Toggles */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
              <PermissionToggle label="السماح بالتعليقات" value={allowComments} onChange={setAllowComments} />
              <PermissionToggle label="السماح بالدويتو (Duet)" value={allowDuet} onChange={setAllowDuet} />
              <PermissionToggle label="السماح بالدمج (Stitch)" value={allowStitch} onChange={setAllowStitch} />
              <PermissionToggle label="السماح بحفظ المقطع في الجهاز" value={allowDownload} onChange={setAllowDownload} />
            </div>

            {/* Submit Actions */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="flex-1 h-12 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-900 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                حفظ كمسودة
              </button>
              <button
                type="submit"
                disabled={isPublishing}
                className="flex-[1.6] h-12 rounded-xl bg-[#ff2d55] hover:bg-[#e11d48] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Send className="w-4 h-4" />
                {isPublishing ? 'جاري النشر...' : 'نشر المقطع الآن'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function PermissionToggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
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
