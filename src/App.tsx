import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AppPreferences,
  Conversation,
  DirectMessage,
  DraftVideo,
  LiveRoom,
  NavTab,
  NotificationItem,
  UserProfile,
  VideoComment,
  VideoPost,
} from './types';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import {
  MEDIA_ASSETS,
  SHOWCASE_COMMENTS,
  SHOWCASE_CREATORS,
  SHOWCASE_LIVE_ROOMS,
  SHOWCASE_NOTIFICATIONS,
  SHOWCASE_VIDEOS,
} from './data/showcase';
import { clampStr, generateSafeId, makeConversationId, sanitizeUsername, SCHEMA_LIMITS } from './lib/format';
import { clearLocalMediaBlobs, getLocalMediaBlobUrl } from './lib/localMedia';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { VideoFeed } from './components/VideoFeed';
import { ExploreView } from './components/ExploreView';
import { CreatorStudio } from './components/CreatorStudio';
import { LiveView } from './components/LiveView';
import { InboxView } from './components/InboxView';
import { ProfileView } from './components/ProfileView';
import { CommentsDrawer } from './components/CommentsDrawer';
import { ShareSheet } from './components/ShareSheet';
import { ReportModal } from './components/ReportModal';
import { EditProfileModal } from './components/EditProfileModal';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';

const STORAGE_KEYS = {
  prefs: 'nabd_prefs_v1',
  drafts: 'nabd_drafts_v1',
  liked: 'nabd_liked_v1',
  bookmarked: 'nabd_bookmarked_v1',
  reposted: 'nabd_reposted_v1',
  followed: 'nabd_followed_v1',
  comments: 'nabd_showcase_comments_v1',
  likedComments: 'nabd_liked_comments_v1',
};

const DEFAULT_PREFS: AppPreferences = {
  theme: 'dark',
  autoplay: true,
  autoScroll: false,
  showCaptions: false,
  mutedDefault: true,
  screenTimeMinutes: 60,
  dataSaver: false,
  blockedUserIds: [],
  notInterestedVideoIds: [],
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function AppContent() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences>(() =>
    readJson<AppPreferences>(STORAGE_KEYS.prefs, DEFAULT_PREFS)
  );
  const [isMuted, setIsMuted] = useState<boolean>(preferences.mutedDefault);

  // Content & Social State
  const [communityVideos, setCommunityVideos] = useState<VideoPost[]>([]);
  const [communityCreators, setCommunityCreators] = useState<UserProfile[]>([]);
  const [liveRooms, setLiveRooms] = useState<LiveRoom[]>(SHOWCASE_LIVE_ROOMS);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set(readJson<string[]>(STORAGE_KEYS.liked, [])));
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => new Set(readJson<string[]>(STORAGE_KEYS.bookmarked, [])));
  const [repostedIds, setRepostedIds] = useState<Set<string>>(() => new Set(readJson<string[]>(STORAGE_KEYS.reposted, [])));
  const [followingIds, setFollowingIds] = useState<Set<string>>(() => new Set(readJson<string[]>(STORAGE_KEYS.followed, ['creator_tariq', 'creator_noor'])));
  const [likedCommentIds, setLikedCommentIds] = useState<Set<string>>(() => new Set(readJson<string[]>(STORAGE_KEYS.likedComments, [])));

  // Counter adjustments for showcase videos so local likes/bookmarks update live
  const [showcaseDeltas, setShowcaseDeltas] = useState<Record<string, Partial<Record<'likesCount' | 'commentsCount' | 'bookmarksCount' | 'sharesCount' | 'repostsCount', number>>>>({});
  const [showcaseComments, setShowcaseComments] = useState<Record<string, VideoComment[]>>(() =>
    readJson<Record<string, VideoComment[]>>(STORAGE_KEYS.comments, SHOWCASE_COMMENTS)
  );
  const [liveVideoComments, setLiveVideoComments] = useState<VideoComment[]>([]);
  const [drafts, setDrafts] = useState<DraftVideo[]>(() => readJson<DraftVideo[]>(STORAGE_KEYS.drafts, []));

  // Notifications & Messages
  const [notifications, setNotifications] = useState<NotificationItem[]>(SHOWCASE_NOTIFICATIONS);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [localMessages, setLocalMessages] = useState<Record<string, DirectMessage[]>>({});
  const [liveMessages, setLiveMessages] = useState<DirectMessage[]>([]);

  // Active Modals / Contextual Navigation
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [initialVideoId, setInitialVideoId] = useState<string | null>(null);
  const [exploreQuery, setExploreQuery] = useState('');
  const [commentVideoId, setCommentVideoId] = useState<string | null>(null);
  const [shareVideo, setShareVideo] = useState<VideoPost | null>(null);
  const [reportTarget, setReportTarget] = useState<{ type: 'video' | 'user' | 'comment'; id: string; label: string } | null>(null);
  const [duetSource, setDuetSource] = useState<VideoPost | null>(null);
  const [activeDraft, setActiveDraft] = useState<DraftVideo | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Apply Dark/Light theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(preferences));
  }, [preferences]);

  // Persist local interactive sets
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.liked, JSON.stringify(Array.from(likedIds)));
  }, [likedIds]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bookmarked, JSON.stringify(Array.from(bookmarkedIds)));
  }, [bookmarkedIds]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.reposted, JSON.stringify(Array.from(repostedIds)));
  }, [repostedIds]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.followed, JSON.stringify(Array.from(followingIds)));
  }, [followingIds]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.drafts, JSON.stringify(drafts));
  }, [drafts]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.comments, JSON.stringify(showcaseComments));
  }, [showcaseComments]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.likedComments, JSON.stringify(Array.from(likedCommentIds)));
  }, [likedCommentIds]);

  // Ensure Firebase Auth user has profile + isolated private PII doc
  const ensureUserProfile = useCallback(async (user: NonNullable<typeof auth.currentUser>) => {
    const userRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const d = snap.data();
        setCurrentUser({
          uid: d.uid,
          username: d.username,
          displayName: d.displayName,
          avatarUrl: d.avatarUrl,
          bio: d.bio,
          website: d.website,
          verified: Boolean(d.verified),
          isPrivate: Boolean(d.isPrivate),
          visibility: d.visibility === 'private' ? 'private' : 'public',
          allowCommentsDefault: d.allowCommentsDefault ?? true,
          allowDuetDefault: d.allowDuetDefault ?? true,
          allowMessagesFrom: d.allowMessagesFrom || 'everyone',
          hideLikedVideos: Boolean(d.hideLikedVideos),
          followersCount: Number(d.followersCount || 0),
          followingCount: Number(d.followingCount || 0),
          likesCount: Number(d.likesCount || 0),
          videosCount: Number(d.videosCount || 0),
        });
      } else {
        const username = sanitizeUsername(user.email?.split('@')[0] || user.displayName || 'creator', 'user');
        const displayName = clampStr(user.displayName || 'مبدع جديد', SCHEMA_LIMITS.displayNameMax);
        const avatarUrl = clampStr(user.photoURL || MEDIA_ASSETS.desert, SCHEMA_LIMITS.urlMax);

        await setDoc(userRef, {
          uid: user.uid,
          username,
          displayName,
          avatarUrl,
          bio: 'مرحباً بكم في حسابي على نبض.',
          verified: false,
          isPrivate: false,
          visibility: 'public',
          allowCommentsDefault: true,
          allowDuetDefault: true,
          allowMessagesFrom: 'everyone',
          hideLikedVideos: false,
          followersCount: 0,
          followingCount: 0,
          likesCount: 0,
          videosCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await setDoc(doc(db, 'users', user.uid, 'private', 'info'), {
          uid: user.uid,
          email: clampStr(user.email || '', 254),
          screenTimeMinutes: 60,
          autoplay: true,
          mutedDefault: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        setCurrentUser({
          uid: user.uid,
          username,
          displayName,
          avatarUrl,
          bio: 'مرحباً بكم في حسابي على نبض.',
          verified: false,
          isPrivate: false,
          visibility: 'public',
          allowCommentsDefault: true,
          allowDuetDefault: true,
          allowMessagesFrom: 'everyone',
          hideLikedVideos: false,
          followersCount: 0,
          followingCount: 0,
          likesCount: 0,
          videosCount: 0,
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        await ensureUserProfile(user);
      } else {
        setCurrentUser(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [ensureUserProfile]);

  // Load public videos & creators from Firestore once auth ready
  useEffect(() => {
    if (!authReady) return;
    const loadPublicData = async () => {
      try {
        const publicVideosQ = query(collection(db, 'videos'), where('privacy', '==', 'public'), limit(30));
        const snap = await getDocs(publicVideosQ);
        const list: VideoPost[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: d.id,
            authorId: d.authorId,
            authorUsername: d.authorUsername,
            authorName: d.authorName,
            authorAvatar: d.authorAvatar,
            authorVerified: Boolean(d.authorVerified),
            caption: d.caption,
            category: d.category,
            hashtags: Array.isArray(d.hashtags) ? d.hashtags : [],
            soundName: d.soundName,
            mediaType: d.mediaType === 'video' ? 'video' : 'image',
            coverUrl: d.coverUrl,
            videoUrl: d.videoUrl,
            location: d.location,
            filterName: d.filterName,
            duetOfId: d.duetOfId,
            duetOfAuthor: d.duetOfAuthor,
            durationSec: Number(d.durationSec || 20),
            privacy: d.privacy,
            allowComments: Boolean(d.allowComments),
            allowDuet: Boolean(d.allowDuet),
            allowStitch: Boolean(d.allowStitch),
            allowDownload: Boolean(d.allowDownload),
            likesCount: Number(d.likesCount || 0),
            commentsCount: Number(d.commentsCount || 0),
            bookmarksCount: Number(d.bookmarksCount || 0),
            sharesCount: Number(d.sharesCount || 0),
            repostsCount: Number(d.repostsCount || 0),
            viewsCount: Number(d.viewsCount || 0),
            createdAtMs: tsToMs(d.createdAt),
            isShowcase: false,
            localBlobKey: d.id,
          };
        });

        // Merge owner's private/friends videos if signed in
        if (currentUser?.uid) {
          const ownQ = query(collection(db, 'videos'), where('authorId', '==', currentUser.uid), limit(30));
          const ownSnap = await getDocs(ownQ);
          const seen = new Set(list.map((v) => v.id));
          ownSnap.docs.forEach((docSnap) => {
            const d = docSnap.data();
            if (!seen.has(d.id)) {
              list.push({
                id: d.id,
                authorId: d.authorId,
                authorUsername: d.authorUsername,
                authorName: d.authorName,
                authorAvatar: d.authorAvatar,
                authorVerified: Boolean(d.authorVerified),
                caption: d.caption,
                category: d.category,
                hashtags: Array.isArray(d.hashtags) ? d.hashtags : [],
                soundName: d.soundName,
                mediaType: d.mediaType === 'video' ? 'video' : 'image',
                coverUrl: d.coverUrl,
                videoUrl: d.videoUrl,
                location: d.location,
                filterName: d.filterName,
                duetOfId: d.duetOfId,
                duetOfAuthor: d.duetOfAuthor,
                durationSec: Number(d.durationSec || 20),
                privacy: d.privacy,
                allowComments: Boolean(d.allowComments),
                allowDuet: Boolean(d.allowDuet),
                allowStitch: Boolean(d.allowStitch),
                allowDownload: Boolean(d.allowDownload),
                likesCount: Number(d.likesCount || 0),
                commentsCount: Number(d.commentsCount || 0),
                bookmarksCount: Number(d.bookmarksCount || 0),
                sharesCount: Number(d.sharesCount || 0),
                repostsCount: Number(d.repostsCount || 0),
                viewsCount: Number(d.viewsCount || 0),
                createdAtMs: tsToMs(d.createdAt),
                isShowcase: false,
                localBlobKey: d.id,
              });
            }
          });
        }

        // Hydrate any locally cached video blobs from IndexedDB
        const hydrated = await Promise.all(
          list.map(async (v) => {
            if (v.mediaType === 'video' && (!v.videoUrl || v.videoUrl.startsWith('blob:'))) {
              const localUrl = await getLocalMediaBlobUrl(v.id);
              if (localUrl) return { ...v, videoUrl: localUrl };
            }
            return v;
          })
        );
        hydrated.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCommunityVideos(hydrated);

        // Public creators
        const usersQ = query(collection(db, 'users'), where('visibility', '==', 'public'), limit(25));
        const usersSnap = await getDocs(usersQ);
        setCommunityCreators(
          usersSnap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              uid: d.uid,
              username: d.username,
              displayName: d.displayName,
              avatarUrl: d.avatarUrl,
              bio: d.bio,
              website: d.website,
              verified: Boolean(d.verified),
              isPrivate: Boolean(d.isPrivate),
              visibility: 'public',
              followersCount: Number(d.followersCount || 0),
              followingCount: Number(d.followingCount || 0),
              likesCount: Number(d.likesCount || 0),
              videosCount: Number(d.videosCount || 0),
            };
          })
        );

        // Active Live Rooms
        const liveQ = query(collection(db, 'liveRooms'), where('isActive', '==', true), limit(12));
        const liveSnap = await getDocs(liveQ);
        const fsRooms: LiveRoom[] = liveSnap.docs.map((ds) => {
          const d = ds.data();
          return {
            id: d.id,
            hostId: d.hostId,
            hostName: d.hostName,
            hostUsername: d.hostUsername,
            hostAvatar: d.hostAvatar,
            title: d.title,
            category: d.category,
            coverUrl: d.coverUrl,
            isActive: Boolean(d.isActive),
            viewersCount: Number(d.viewersCount || 1),
            likesCount: Number(d.likesCount || 0),
            giftsTotal: Number(d.giftsTotal || 0),
            createdAtMs: tsToMs(d.createdAt),
            isShowcase: false,
          };
        });
        setLiveRooms([...fsRooms, ...SHOWCASE_LIVE_ROOMS]);
      } catch {
        // Keep showcase feed visible gracefully on transient connectivity issues
      }
    };
    void loadPublicData();
  }, [authReady, currentUser?.uid]);

  // Load authenticated user's follows, bookmarks, reposts, notifications, conversations
  const uid = currentUser?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    const syncUserRelations = async () => {
      try {
        const [fSnap, bSnap, rSnap, nSnap, cSnap] = await Promise.all([
          getDocs(query(collection(db, 'follows'), where('followerId', '==', uid), limit(100))),
          getDocs(query(collection(db, 'bookmarks'), where('userId', '==', uid), limit(100))),
          getDocs(query(collection(db, 'reposts'), where('userId', '==', uid), limit(100))),
          getDocs(query(collection(db, 'notifications'), where('recipientId', '==', uid), limit(40))),
          getDocs(query(collection(db, 'conversations'), where('participantIds', 'array-contains', uid), limit(30))),
        ]);

        setFollowingIds((prev) => {
          const merged = new Set(prev);
          fSnap.docs.forEach((d) => merged.add(d.data().followingId));
          return merged;
        });
        setBookmarkedIds((prev) => {
          const merged = new Set(prev);
          bSnap.docs.forEach((d) => merged.add(d.data().videoId));
          return merged;
        });
        setRepostedIds((prev) => {
          const merged = new Set(prev);
          rSnap.docs.forEach((d) => merged.add(d.data().videoId));
          return merged;
        });

        const fsNotifs: NotificationItem[] = nSnap.docs.map((ds) => {
          const d = ds.data();
          return {
            id: d.id,
            recipientId: d.recipientId,
            actorId: d.actorId,
            actorUsername: d.actorUsername,
            actorName: d.actorName,
            actorAvatar: d.actorAvatar,
            type: d.type,
            videoId: d.videoId,
            previewText: d.previewText,
            read: Boolean(d.read),
            createdAtMs: tsToMs(d.createdAt),
            isShowcase: false,
          };
        });
        if (fsNotifs.length > 0) {
          fsNotifs.sort((a, b) => b.createdAtMs - a.createdAtMs);
          setNotifications([...fsNotifs, ...SHOWCASE_NOTIFICATIONS]);
        }

        const fsConvs: Conversation[] = cSnap.docs.map((ds) => {
          const d = ds.data();
          const ids: string[] = Array.isArray(d.participantIds) ? d.participantIds : [];
          const otherUid = ids.find((id) => id !== uid);
          const other = [...communityCreators, ...SHOWCASE_CREATORS].find((c) => c.uid === otherUid);
          return {
            id: d.id,
            participantIds: ids,
            otherUser: other,
            lastMessage: d.lastMessage || '',
            lastSenderId: d.lastSenderId || '',
            updatedAtMs: tsToMs(d.updatedAt),
            isShowcase: false,
          };
        });
        if (fsConvs.length > 0) {
          setConversations(fsConvs);
        }
      } catch {
        // Non-blocking fallback
      }
    };
    void syncUserRelations();
  }, [authReady, uid, communityCreators]);

  // Real-time comments listener for non-showcase Firestore videos
  useEffect(() => {
    if (!commentVideoId) return;
    const isShowcase = SHOWCASE_VIDEOS.some((v) => v.id === commentVideoId);
    if (isShowcase) {
      setLiveVideoComments([]);
      return;
    }
    const q = query(
      collection(db, 'videos', commentVideoId, 'comments'),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setLiveVideoComments(
          snap.docs.map((ds) => {
            const d = ds.data();
            return {
              id: d.id,
              videoId: d.videoId,
              authorId: d.authorId,
              authorUsername: d.authorUsername,
              authorName: d.authorName,
              authorAvatar: d.authorAvatar,
              authorVerified: Boolean(d.authorVerified),
              text: d.text,
              parentId: d.parentId,
              likesCount: Number(d.likesCount || 0),
              isPinned: Boolean(d.isPinned),
              createdAtMs: tsToMs(d.createdAt),
              isShowcase: false,
            };
          })
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `videos/${commentVideoId}/comments`);
      }
    );
    return unsub;
  }, [commentVideoId]);

  // Real-time messages listener for non-showcase Firestore conversations
  useEffect(() => {
    if (!activeConversationId || !uid) return;
    const conv = conversations.find((c) => c.id === activeConversationId);
    if (!conv || conv.isShowcase) {
      setLiveMessages([]);
      return;
    }
    const q = query(
      collection(db, 'conversations', activeConversationId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setLiveMessages(
          snap.docs.map((ds) => {
            const d = ds.data();
            return {
              id: d.id,
              conversationId: d.conversationId,
              senderId: d.senderId,
              text: d.text,
              sharedVideoId: d.sharedVideoId,
              createdAtMs: tsToMs(d.createdAt),
            };
          })
        );
      },
      () => {
        setLiveMessages([]);
      }
    );
    return unsub;
  }, [activeConversationId, conversations, uid]);

  // Merged videos with showcase deltas
  const allVideos = useMemo<VideoPost[]>(() => {
    const mergedShowcase = SHOWCASE_VIDEOS.map((v) => {
      const d = showcaseDeltas[v.id];
      if (!d) return v;
      return {
        ...v,
        likesCount: Math.max(0, v.likesCount + (d.likesCount || 0)),
        commentsCount: Math.max(0, v.commentsCount + (d.commentsCount || 0)),
        bookmarksCount: Math.max(0, v.bookmarksCount + (d.bookmarksCount || 0)),
        sharesCount: Math.max(0, v.sharesCount + (d.sharesCount || 0)),
        repostsCount: Math.max(0, v.repostsCount + (d.repostsCount || 0)),
      };
    });
    const combined = [...communityVideos, ...mergedShowcase];
    return combined.filter(
      (v) =>
        !preferences.notInterestedVideoIds.includes(v.id) &&
        !preferences.blockedUserIds.includes(v.authorId)
    );
  }, [communityVideos, showcaseDeltas, preferences.notInterestedVideoIds, preferences.blockedUserIds]);

  const allCreators = useMemo<UserProfile[]>(() => {
    const map = new Map<string, UserProfile>();
    SHOWCASE_CREATORS.forEach((c) => map.set(c.uid, c));
    communityCreators.forEach((c) => map.set(c.uid, c));
    if (currentUser) map.set(currentUser.uid, currentUser);
    return Array.from(map.values());
  }, [communityCreators, currentUser]);

  const feedVideos = useMemo(() => {
    const publicOrOwn = allVideos.filter(
      (v) => v.privacy === 'public' || (currentUser && v.authorId === currentUser.uid)
    );
    if (activeTab === 'following') {
      return publicOrOwn.filter((v) => followingIds.has(v.authorId));
    }
    if (activeTab === 'friends') {
      return publicOrOwn.filter((v) => followingIds.has(v.authorId) || v.privacy === 'friends');
    }
    return publicOrOwn;
  }, [allVideos, activeTab, followingIds, currentUser]);

  const activeCommentVideo = allVideos.find((v) => v.id === commentVideoId) || null;
  const activeComments = activeCommentVideo?.isShowcase
    ? showcaseComments[activeCommentVideo.id] || []
    : liveVideoComments;

  const bumpShowcaseDelta = (
    videoId: string,
    field: 'likesCount' | 'commentsCount' | 'bookmarksCount' | 'sharesCount' | 'repostsCount',
    delta: number
  ) => {
    setShowcaseDeltas((prev) => ({
      ...prev,
      [videoId]: {
        ...(prev[videoId] || {}),
        [field]: (prev[videoId]?.[field] || 0) + delta,
      },
    }));
  };

  // ---- Auth ----
  const handleGoogleSignIn = async () => {
    await signInWithPopup(auth, googleProvider);
    showToast('تم تسجيل الدخول بنجاح');
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setCurrentUser(null);
    setShowSettings(false);
    showToast('تم تسجيل الخروج');
  };

  // ---- Video Interactions ----
  const handleToggleLike = async (video: VideoPost) => {
    const already = likedIds.has(video.id);
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (already) next.delete(video.id);
      else next.add(video.id);
      return next;
    });

    if (video.isShowcase) {
      bumpShowcaseDelta(video.id, 'likesCount', already ? -1 : 1);
      return;
    }
    if (!currentUser) {
      showToast('سجّل الدخول لمزامنة إعجاباتك');
      return;
    }
    try {
      const batch = writeBatch(db);
      const likeRef = doc(db, 'videos', video.id, 'likes', currentUser.uid);
      const videoRef = doc(db, 'videos', video.id);
      if (already) {
        batch.delete(likeRef);
        batch.update(videoRef, { likesCount: increment(-1), updatedAt: serverTimestamp() });
      } else {
        batch.set(likeRef, { userId: currentUser.uid, videoId: video.id, createdAt: serverTimestamp() });
        batch.update(videoRef, { likesCount: increment(1), updatedAt: serverTimestamp() });
      }
      await batch.commit();
      setCommunityVideos((prev) =>
        prev.map((v) =>
          v.id === video.id ? { ...v, likesCount: Math.max(0, v.likesCount + (already ? -1 : 1)) } : v
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `videos/${video.id}/likes`);
    }
  };

  const handleToggleBookmark = async (video: VideoPost) => {
    const already = bookmarkedIds.has(video.id);
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (already) next.delete(video.id);
      else next.add(video.id);
      return next;
    });
    showToast(already ? 'تمت الإزالة من المحفوظات' : 'تم الحفظ في المفضلة');

    if (video.isShowcase) {
      bumpShowcaseDelta(video.id, 'bookmarksCount', already ? -1 : 1);
      return;
    }
    if (!currentUser) return;
    try {
      const bmId = `${currentUser.uid}_${video.id}`;
      const batch = writeBatch(db);
      const bmRef = doc(db, 'bookmarks', bmId);
      const videoRef = doc(db, 'videos', video.id);
      if (already) {
        batch.delete(bmRef);
        batch.update(videoRef, { bookmarksCount: increment(-1), updatedAt: serverTimestamp() });
      } else {
        batch.set(bmRef, { id: bmId, userId: currentUser.uid, videoId: video.id, createdAt: serverTimestamp() });
        batch.update(videoRef, { bookmarksCount: increment(1), updatedAt: serverTimestamp() });
      }
      await batch.commit();
      setCommunityVideos((prev) =>
        prev.map((v) =>
          v.id === video.id
            ? { ...v, bookmarksCount: Math.max(0, v.bookmarksCount + (already ? -1 : 1)) }
            : v
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'bookmarks');
    }
  };

  const handleToggleRepost = async (video: VideoPost) => {
    const already = repostedIds.has(video.id);
    setRepostedIds((prev) => {
      const next = new Set(prev);
      if (already) next.delete(video.id);
      else next.add(video.id);
      return next;
    });
    showToast(already ? 'تم إلغاء إعادة النشر' : 'تمت إعادة نشر المقطع على ملفك');

    if (video.isShowcase) {
      bumpShowcaseDelta(video.id, 'repostsCount', already ? -1 : 1);
      return;
    }
    if (!currentUser) return;
    try {
      const rpId = `${currentUser.uid}_${video.id}`;
      const batch = writeBatch(db);
      const rpRef = doc(db, 'reposts', rpId);
      const videoRef = doc(db, 'videos', video.id);
      if (already) {
        batch.delete(rpRef);
        batch.update(videoRef, { repostsCount: increment(-1), updatedAt: serverTimestamp() });
      } else {
        batch.set(rpRef, { id: rpId, userId: currentUser.uid, videoId: video.id, createdAt: serverTimestamp() });
        batch.update(videoRef, { repostsCount: increment(1), updatedAt: serverTimestamp() });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'reposts');
    }
  };

  const handleToggleFollow = async (target: { uid: string; username?: string; displayName?: string; avatarUrl?: string; isShowcase?: boolean }) => {
    if (currentUser && target.uid === currentUser.uid) return;
    const already = followingIds.has(target.uid);
    setFollowingIds((prev) => {
      const next = new Set(prev);
      if (already) next.delete(target.uid);
      else next.add(target.uid);
      return next;
    });
    showToast(already ? 'تم إلغاء المتابعة' : `أصبحت تتابع ${target.displayName || 'الحساب'}`);

    if (!currentUser) return;
    try {
      const fId = `${currentUser.uid}_${target.uid}`;
      const fRef = doc(db, 'follows', fId);
      if (already) {
        await deleteDoc(fRef);
      } else {
        await setDoc(fRef, {
          id: fId,
          followerId: currentUser.uid,
          followingId: target.uid,
          followingUsername: clampStr(target.username || '', 40),
          followingName: clampStr(target.displayName || '', 60),
          followingAvatar: clampStr(target.avatarUrl || '', SCHEMA_LIMITS.urlMax),
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'follows');
    }
  };

  // ---- Comments ----
  const handleAddComment = async (text: string, parentId?: string) => {
    if (!activeCommentVideo || !currentUser) return;
    const cid = generateSafeId('cmt');
    if (activeCommentVideo.isShowcase) {
      const newCmt: VideoComment = {
        id: cid,
        videoId: activeCommentVideo.id,
        authorId: currentUser.uid,
        authorUsername: currentUser.username,
        authorName: currentUser.displayName,
        authorAvatar: currentUser.avatarUrl,
        authorVerified: currentUser.verified,
        text,
        parentId,
        likesCount: 0,
        isPinned: false,
        createdAtMs: Date.now(),
        isShowcase: true,
      };
      setShowcaseComments((prev) => ({
        ...prev,
        [activeCommentVideo.id]: [newCmt, ...(prev[activeCommentVideo.id] || [])],
      }));
      bumpShowcaseDelta(activeCommentVideo.id, 'commentsCount', 1);
      return;
    }

    try {
      const batch = writeBatch(db);
      const cRef = doc(db, 'videos', activeCommentVideo.id, 'comments', cid);
      const vRef = doc(db, 'videos', activeCommentVideo.id);
      batch.set(cRef, {
        id: cid,
        videoId: activeCommentVideo.id,
        authorId: currentUser.uid,
        authorUsername: currentUser.username,
        authorName: currentUser.displayName,
        authorAvatar: currentUser.avatarUrl,
        authorVerified: currentUser.verified,
        text: clampStr(text, SCHEMA_LIMITS.commentMax),
        ...(parentId ? { parentId } : {}),
        likesCount: 0,
        isPinned: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(vRef, { commentsCount: increment(1), updatedAt: serverTimestamp() });
      await batch.commit();
      setCommunityVideos((prev) =>
        prev.map((v) =>
          v.id === activeCommentVideo.id ? { ...v, commentsCount: v.commentsCount + 1 } : v
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `videos/${activeCommentVideo.id}/comments`);
    }
  };

  const handleToggleLikeComment = async (comment: VideoComment) => {
    const already = likedCommentIds.has(comment.id);
    setLikedCommentIds((prev) => {
      const next = new Set(prev);
      if (already) next.delete(comment.id);
      else next.add(comment.id);
      return next;
    });
    if (comment.isShowcase) {
      setShowcaseComments((prev) => ({
        ...prev,
        [comment.videoId]: (prev[comment.videoId] || []).map((c) =>
          c.id === comment.id ? { ...c, likesCount: Math.max(0, c.likesCount + (already ? -1 : 1)) } : c
        ),
      }));
      return;
    }
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'videos', comment.videoId, 'comments', comment.id), {
        likesCount: increment(already ? -1 : 1),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `videos/${comment.videoId}/comments/${comment.id}`);
    }
  };

  const handlePinComment = async (comment: VideoComment) => {
    if (comment.isShowcase) {
      setShowcaseComments((prev) => ({
        ...prev,
        [comment.videoId]: (prev[comment.videoId] || []).map((c) =>
          c.id === comment.id ? { ...c, isPinned: !c.isPinned } : c
        ),
      }));
      return;
    }
    try {
      await updateDoc(doc(db, 'videos', comment.videoId, 'comments', comment.id), {
        isPinned: !comment.isPinned,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `videos/${comment.videoId}/comments/${comment.id}`);
    }
  };

  const handleDeleteComment = async (comment: VideoComment) => {
    if (comment.isShowcase) {
      setShowcaseComments((prev) => ({
        ...prev,
        [comment.videoId]: (prev[comment.videoId] || []).filter((c) => c.id !== comment.id && c.parentId !== comment.id),
      }));
      bumpShowcaseDelta(comment.videoId, 'commentsCount', -1);
      return;
    }
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'videos', comment.videoId, 'comments', comment.id));
      batch.update(doc(db, 'videos', comment.videoId), { commentsCount: increment(-1), updatedAt: serverTimestamp() });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `videos/${comment.videoId}/comments/${comment.id}`);
    }
  };

  // ---- Publish Video ----
  const handlePublishVideo = async (
    post: Omit<
      VideoPost,
      'likesCount' | 'commentsCount' | 'bookmarksCount' | 'sharesCount' | 'repostsCount' | 'viewsCount' | 'createdAtMs'
    >
  ) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    try {
      const remoteVideoUrl = post.videoUrl && post.videoUrl.startsWith('https://') ? post.videoUrl : undefined;
      await setDoc(doc(db, 'videos', post.id), {
        id: post.id,
        authorId: currentUser.uid,
        authorUsername: currentUser.username,
        authorName: currentUser.displayName,
        authorAvatar: currentUser.avatarUrl,
        authorVerified: currentUser.verified,
        caption: clampStr(post.caption, SCHEMA_LIMITS.captionMax),
        category: clampStr(post.category, SCHEMA_LIMITS.categoryMax),
        hashtags: post.hashtags.slice(0, SCHEMA_LIMITS.hashtagsMax),
        soundName: clampStr(post.soundName, SCHEMA_LIMITS.soundNameMax),
        mediaType: post.mediaType,
        coverUrl: clampStr(post.coverUrl, SCHEMA_LIMITS.urlMax),
        ...(remoteVideoUrl ? { videoUrl: remoteVideoUrl } : {}),
        ...(post.location ? { location: clampStr(post.location, SCHEMA_LIMITS.locationMax) } : {}),
        ...(post.filterName ? { filterName: clampStr(post.filterName, 40) } : {}),
        ...(post.duetOfId ? { duetOfId: clampStr(post.duetOfId, 128) } : {}),
        ...(post.duetOfAuthor ? { duetOfAuthor: clampStr(post.duetOfAuthor, 40) } : {}),
        durationSec: post.durationSec,
        privacy: post.privacy,
        allowComments: post.allowComments,
        allowDuet: post.allowDuet,
        allowStitch: post.allowStitch,
        allowDownload: post.allowDownload,
        likesCount: 0,
        commentsCount: 0,
        bookmarksCount: 0,
        sharesCount: 0,
        repostsCount: 0,
        viewsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const created: VideoPost = {
        ...post,
        likesCount: 0,
        commentsCount: 0,
        bookmarksCount: 0,
        sharesCount: 0,
        repostsCount: 0,
        viewsCount: 0,
        createdAtMs: Date.now(),
        isShowcase: false,
      };
      setCommunityVideos((prev) => [created, ...prev]);
      if (activeDraft) {
        setDrafts((prev) => prev.filter((d) => d.id !== activeDraft.id));
        setActiveDraft(null);
      }
      setDuetSource(null);
      setInitialVideoId(post.id);
      setActiveTab('home');
      showToast('تم نشر مقطعك بنجاح');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `videos/${post.id}`);
    }
  };

  const handleDeleteVideo = async (video: VideoPost) => {
    if (video.isShowcase) return;
    try {
      await deleteDoc(doc(db, 'videos', video.id));
      setCommunityVideos((prev) => prev.filter((v) => v.id !== video.id));
      showToast('تم حذف المقطع');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `videos/${video.id}`);
    }
  };

  // ---- Direct Messages ----
  const handleStartConversation = (user: UserProfile, quickText?: string) => {
    const convId = currentUser ? makeConversationId(currentUser.uid, user.uid) : `local_${user.uid}`;
    const existing = conversations.find((c) => c.id === convId);
    if (!existing) {
      const newConv: Conversation = {
        id: convId,
        participantIds: [currentUser?.uid || 'guest_me', user.uid],
        otherUser: user,
        lastMessage: quickText || '',
        lastSenderId: currentUser?.uid || 'guest_me',
        updatedAtMs: Date.now(),
        isShowcase: Boolean(user.isShowcase || !currentUser),
      };
      setConversations((prev) => [newConv, ...prev]);
    }
    setActiveConversationId(convId);
    setActiveTab('messages');

    if (quickText) {
      const msg: DirectMessage = {
        id: generateSafeId('msg'),
        conversationId: convId,
        senderId: currentUser?.uid || 'guest_me',
        text: quickText,
        createdAtMs: Date.now(),
      };
      setLocalMessages((prev) => ({ ...prev, [convId]: [...(prev[convId] || []), msg] }));
      showToast(`تم إرسال المقطع إلى ${user.displayName}`);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!activeConversationId || !currentUser) return;
    const conv = conversations.find((c) => c.id === activeConversationId);
    if (!conv) return;

    const msgId = generateSafeId('msg');
    if (conv.isShowcase) {
      const msg: DirectMessage = {
        id: msgId,
        conversationId: conv.id,
        senderId: currentUser.uid,
        text,
        createdAtMs: Date.now(),
      };
      setLocalMessages((prev) => ({ ...prev, [conv.id]: [...(prev[conv.id] || []), msg] }));
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, lastMessage: text, updatedAtMs: Date.now() } : c))
      );
      return;
    }

    try {
      const convRef = doc(db, 'conversations', conv.id);
      const convSnap = await getDoc(convRef);
      if (!convSnap.exists()) {
        await setDoc(convRef, {
          id: conv.id,
          participantIds: conv.participantIds,
          lastMessage: text,
          lastSenderId: currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(convRef, {
          lastMessage: text,
          lastSenderId: currentUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
      await setDoc(doc(db, 'conversations', conv.id, 'messages', msgId), {
        id: msgId,
        conversationId: conv.id,
        senderId: currentUser.uid,
        text,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `conversations/${conv.id}/messages`);
    }
  };

  // ---- Reports ----
  const handleSubmitReport = async (reason: string, details: string) => {
    if (!reportTarget) return;
    if (currentUser) {
      try {
        const rid = generateSafeId('rep');
        await setDoc(doc(db, 'reports', rid), {
          id: rid,
          reporterId: currentUser.uid,
          targetType: reportTarget.type,
          targetId: reportTarget.id,
          reason: clampStr(reason, SCHEMA_LIMITS.reportReasonMax),
          details: clampStr(details, SCHEMA_LIMITS.reportDetailsMax),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'reports');
      }
    }
    setReportTarget(null);
    showToast('شكراً لك، تم استلام البلاغ وسيُراجع');
  };

  // ---- Live Broadcast ----
  const handleStartLiveRoom = async (title: string, category: string) => {
    if (!currentUser) return;
    const roomId = generateSafeId('live');
    try {
      await setDoc(doc(db, 'liveRooms', roomId), {
        id: roomId,
        hostId: currentUser.uid,
        hostName: currentUser.displayName,
        hostUsername: currentUser.username,
        hostAvatar: currentUser.avatarUrl,
        title,
        category,
        coverUrl: currentUser.avatarUrl || MEDIA_ASSETS.oud,
        isActive: true,
        viewersCount: 1,
        likesCount: 0,
        giftsTotal: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLiveRooms((prev) => [
        {
          id: roomId,
          hostId: currentUser.uid,
          hostName: currentUser.displayName,
          hostUsername: currentUser.username,
          hostAvatar: currentUser.avatarUrl,
          title,
          category,
          coverUrl: currentUser.avatarUrl || MEDIA_ASSETS.oud,
          isActive: true,
          viewersCount: 1,
          likesCount: 0,
          giftsTotal: 0,
          createdAtMs: Date.now(),
          isShowcase: false,
        },
        ...prev,
      ]);
      showToast('أنت الآن على الهواء مباشرة');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `liveRooms/${roomId}`);
    }
  };

  // ---- Update Own Profile / Privacy ----
  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      setCurrentUser((prev) => (prev ? { ...prev, ...updates } : prev));
      showToast('تم حفظ تعديلات الملف الشخصي');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  // ---- Profile view resolution ----
  const viewingProfile = selectedProfileId
    ? allCreators.find((c) => c.uid === selectedProfileId) || null
    : currentUser;
  const isViewingOwn = Boolean(currentUser && viewingProfile && currentUser.uid === viewingProfile.uid);

  const profileVideos = viewingProfile
    ? allVideos.filter((v) => v.authorId === viewingProfile.uid)
    : [];
  const profileLiked = allVideos.filter((v) => likedIds.has(v.id));
  const profileSaved = allVideos.filter((v) => bookmarkedIds.has(v.id));
  const profileReposted = allVideos.filter((v) => repostedIds.has(v.id));

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const isFeedTab = activeTab === 'home' || activeTab === 'following' || activeTab === 'friends';

  const activeThreadMessages = activeConversationId
    ? (conversations.find((c) => c.id === activeConversationId)?.isShowcase
        ? localMessages[activeConversationId] || []
        : liveMessages)
    : [];

  return (
    <div className="min-h-screen w-full flex bg-white dark:bg-[#09090b] text-zinc-950 dark:text-zinc-50">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setSelectedProfileId(null);
          setActiveTab(tab);
        }}
        onOpenSearch={() => setActiveTab('explore')}
        onOpenSettings={() => setShowSettings(true)}
        onOpenAuth={() => setShowAuthModal(true)}
        onSelectCreator={(creator) => {
          setSelectedProfileId(creator.uid);
          setActiveTab('profile');
        }}
        currentUser={currentUser}
        suggestedCreators={SHOWCASE_CREATORS}
        followingIds={followingIds}
        unreadNotifications={unreadNotifs}
        unreadMessages={0}
      />

      <main className="flex-1 min-w-0 flex flex-col">
        {isFeedTab && (
          <VideoFeed
            videos={feedVideos}
            feedMode={activeTab}
            onSwitchFeedMode={(mode) => setActiveTab(mode)}
            onOpenSearch={() => setActiveTab('explore')}
            onOpenLive={() => setActiveTab('live')}
            onGoExplore={() => setActiveTab('explore')}
            likedIds={likedIds}
            bookmarkedIds={bookmarkedIds}
            repostedIds={repostedIds}
            followingIds={followingIds}
            currentUserId={currentUser?.uid || null}
            isMuted={isMuted}
            autoScroll={preferences.autoScroll}
            showCaptions={preferences.showCaptions}
            initialVideoId={initialVideoId}
            onToggleLike={(v) => void handleToggleLike(v)}
            onOpenComments={(v) => setCommentVideoId(v.id)}
            onToggleBookmark={(v) => void handleToggleBookmark(v)}
            onToggleRepost={(v) => void handleToggleRepost(v)}
            onOpenShare={(v) => setShareVideo(v)}
            onToggleFollow={(v) =>
              void handleToggleFollow({
                uid: v.authorId,
                username: v.authorUsername,
                displayName: v.authorName,
                avatarUrl: v.authorAvatar,
                isShowcase: v.isShowcase,
              })
            }
            onToggleMute={() => setIsMuted((m) => !m)}
            onToggleAutoScroll={() => {
              setPreferences((p) => ({ ...p, autoScroll: !p.autoScroll }));
              showToast(!preferences.autoScroll ? 'تم تفعيل التمرير التلقائي' : 'تم إيقاف التمرير التلقائي');
            }}
            onToggleCaptions={() => setPreferences((p) => ({ ...p, showCaptions: !p.showCaptions }))}
            onSelectAuthor={(authorId) => {
              setSelectedProfileId(authorId);
              setActiveTab('profile');
            }}
            onSelectHashtag={(tag) => {
              setExploreQuery(tag);
              setActiveTab('explore');
            }}
            onStartDuet={(video) => {
              setDuetSource(video);
              setActiveTab('create');
            }}
            onNotInterested={(video) => {
              setPreferences((p) => ({
                ...p,
                notInterestedVideoIds: [...p.notInterestedVideoIds, video.id],
              }));
              showToast('سنعرض لك مقاطع أقل مشابهة لهذا المحتوى');
            }}
            onReport={(video) => setReportTarget({ type: 'video', id: video.id, label: 'هذا المقطع' })}
            onDelete={(video) => void handleDeleteVideo(video)}
            onToast={showToast}
          />
        )}

        {activeTab === 'explore' && (
          <ExploreView
            videos={allVideos}
            creators={allCreators}
            followingIds={followingIds}
            initialQuery={exploreQuery}
            onSelectVideo={(video) => {
              setInitialVideoId(video.id);
              setActiveTab('home');
            }}
            onSelectCreator={(creator) => {
              setSelectedProfileId(creator.uid);
              setActiveTab('profile');
            }}
            onToggleFollow={(creator) => void handleToggleFollow(creator)}
            onOpenLive={() => setActiveTab('live')}
          />
        )}

        {activeTab === 'create' && (
          <CreatorStudio
            currentUser={currentUser}
            duetSource={duetSource}
            initialDraft={activeDraft}
            onPublish={handlePublishVideo}
            onSaveDraft={(draft) => {
              setDrafts((prev) => [draft, ...prev.filter((d) => d.id !== draft.id)]);
            }}
            onCancelDuet={() => setDuetSource(null)}
            onRequireAuth={() => setShowAuthModal(true)}
            onToast={showToast}
          />
        )}

        {activeTab === 'live' && (
          <LiveView
            rooms={liveRooms}
            currentUser={currentUser}
            onStartLiveRoom={handleStartLiveRoom}
            onRequireAuth={() => setShowAuthModal(true)}
            onToast={showToast}
          />
        )}

        {(activeTab === 'messages' || activeTab === 'notifications') && (
          <InboxView
            initialSection={activeTab}
            currentUser={currentUser}
            creators={allCreators}
            notifications={notifications}
            conversations={conversations}
            activeConversationId={activeConversationId}
            messages={activeThreadMessages}
            onSelectConversation={(id) => setActiveConversationId(id)}
            onStartConversation={(user) => handleStartConversation(user)}
            onSendMessage={(text) => void handleSendMessage(text)}
            onMarkAllRead={() => {
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
              showToast('تم تحديد جميع الإشعارات كمقروءة');
            }}
            onSelectUser={(userId) => {
              setSelectedProfileId(userId);
              setActiveTab('profile');
            }}
            onRequireAuth={() => setShowAuthModal(true)}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={viewingProfile}
            isOwnProfile={isViewingOwn || (!selectedProfileId && Boolean(currentUser))}
            isFollowing={Boolean(viewingProfile && followingIds.has(viewingProfile.uid))}
            isBlocked={Boolean(viewingProfile && preferences.blockedUserIds.includes(viewingProfile.uid))}
            myVideos={profileVideos}
            likedVideos={profileLiked}
            bookmarkedVideos={profileSaved}
            repostedVideos={profileReposted}
            drafts={drafts}
            onBack={
              selectedProfileId
                ? () => {
                    setSelectedProfileId(null);
                    setActiveTab('home');
                  }
                : undefined
            }
            onToggleFollow={() => {
              if (viewingProfile) void handleToggleFollow(viewingProfile);
            }}
            onToggleBlock={() => {
              if (!viewingProfile) return;
              const blocked = preferences.blockedUserIds.includes(viewingProfile.uid);
              setPreferences((p) => ({
                ...p,
                blockedUserIds: blocked
                  ? p.blockedUserIds.filter((id) => id !== viewingProfile.uid)
                  : [...p.blockedUserIds, viewingProfile.uid],
              }));
              showToast(blocked ? 'تم إلغاء حظر الحساب' : 'تم حظر الحساب');
            }}
            onMessage={() => {
              if (viewingProfile) handleStartConversation(viewingProfile);
            }}
            onOpenEdit={() => setShowEditProfile(true)}
            onOpenSettings={() => setShowSettings(true)}
            onOpenAuth={() => setShowAuthModal(true)}
            onSelectVideo={(video) => {
              setInitialVideoId(video.id);
              setActiveTab('home');
            }}
            onOpenDraft={(draft) => {
              setActiveDraft(draft);
              setActiveTab('create');
            }}
            onDeleteDraft={(id) => {
              setDrafts((prev) => prev.filter((d) => d.id !== id));
              showToast('تم حذف المسودة');
            }}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setSelectedProfileId(null);
          setActiveTab(tab);
        }}
        unreadCount={unreadNotifs}
        overlayDark={isFeedTab}
      />

      {/* Drawers & Modals */}
      <CommentsDrawer
        video={activeCommentVideo}
        comments={activeComments}
        likedCommentIds={likedCommentIds}
        currentUserId={currentUser?.uid || null}
        onClose={() => setCommentVideoId(null)}
        onAddComment={(text, parentId) => void handleAddComment(text, parentId)}
        onToggleLikeComment={(c) => void handleToggleLikeComment(c)}
        onPinComment={(c) => void handlePinComment(c)}
        onDeleteComment={(c) => void handleDeleteComment(c)}
        onSelectUser={(userId) => {
          setCommentVideoId(null);
          setSelectedProfileId(userId);
          setActiveTab('profile');
        }}
        onRequireAuth={() => setShowAuthModal(true)}
      />

      <ShareSheet
        video={shareVideo}
        recipients={SHOWCASE_CREATORS}
        onClose={() => setShareVideo(null)}
        onCopyLink={() => {
          if (shareVideo) {
            void navigator.clipboard?.writeText(`${window.location.origin}?v=${shareVideo.id}`);
            if (shareVideo.isShowcase) bumpShowcaseDelta(shareVideo.id, 'sharesCount', 1);
            showToast('تم نسخ رابط المقطع');
          }
          setShareVideo(null);
        }}
        onRepost={() => {
          if (shareVideo) void handleToggleRepost(shareVideo);
          setShareVideo(null);
        }}
        onStartDuet={() => {
          if (shareVideo) {
            setDuetSource(shareVideo);
            setActiveTab('create');
          }
          setShareVideo(null);
        }}
        onDownload={() => {
          if (shareVideo) {
            const link = document.createElement('a');
            link.href = shareVideo.videoUrl || shareVideo.coverUrl;
            link.download = `nabd-${shareVideo.id}.jpg`;
            link.click();
            showToast('تم حفظ المقطع');
          }
          setShareVideo(null);
        }}
        onReport={() => {
          if (shareVideo) {
            setReportTarget({ type: 'video', id: shareVideo.id, label: 'هذا المقطع' });
          }
          setShareVideo(null);
        }}
        onSendToUser={(user) => {
          if (shareVideo) {
            handleStartConversation(user, `شاهد هذا المقطع الرائع: ${shareVideo.caption.slice(0, 60)}...`);
          }
          setShareVideo(null);
        }}
      />

      {reportTarget && (
        <ReportModal
          targetLabel={reportTarget.label}
          onClose={() => setReportTarget(null)}
          onSubmit={(reason, details) => void handleSubmitReport(reason, details)}
        />
      )}

      {showEditProfile && currentUser && (
        <EditProfileModal
          profile={currentUser}
          onClose={() => setShowEditProfile(false)}
          onSave={handleUpdateProfile}
        />
      )}

      {showSettings && (
        <SettingsModal
          preferences={preferences}
          currentUser={currentUser}
          onClose={() => setShowSettings(false)}
          onUpdatePrefs={(patch) => setPreferences((p) => ({ ...p, ...patch }))}
          onUpdateAccountPrivacy={handleUpdateProfile}
          onClearCache={async () => {
            setDrafts([]);
            await clearLocalMediaBlobs();
            showToast('تم مسح الذاكرة المؤقتة والمسودات');
          }}
          onSignOut={handleSignOut}
          onOpenAuth={() => setShowAuthModal(true)}
        />
      )}

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onGoogleSignIn={handleGoogleSignIn}
        />
      )}

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-zinc-900/95 text-white text-xs font-semibold shadow-2xl border border-white/10 backdrop-blur-md whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
