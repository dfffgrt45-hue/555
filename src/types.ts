export type NavTab =
  | 'home'
  | 'following'
  | 'friends'
  | 'explore'
  | 'live'
  | 'messages'
  | 'notifications'
  | 'create'
  | 'profile';

export type PrivacyLevel = 'public' | 'friends' | 'private';
export type MessagePermission = 'everyone' | 'friends' | 'none';
export type MediaType = 'video' | 'image';

export interface UserProfile {
  uid: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  website?: string;
  verified: boolean;
  isPrivate: boolean;
  visibility: 'public' | 'private';
  allowCommentsDefault?: boolean;
  allowDuetDefault?: boolean;
  allowMessagesFrom?: MessagePermission;
  hideLikedVideos?: boolean;
  followersCount: number;
  followingCount: number;
  likesCount: number;
  videosCount: number;
  isShowcase?: boolean;
  category?: string;
}

export interface VideoPost {
  id: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  authorAvatar: string;
  authorVerified: boolean;
  caption: string;
  category: string;
  hashtags: string[];
  soundName: string;
  soundTrackId?: string;
  mediaType: MediaType;
  coverUrl: string;
  videoUrl?: string;
  location?: string;
  filterName?: string;
  duetOfId?: string;
  duetOfAuthor?: string;
  duetCoverUrl?: string;
  durationSec: number;
  privacy: PrivacyLevel;
  allowComments: boolean;
  allowDuet: boolean;
  allowStitch: boolean;
  allowDownload: boolean;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  sharesCount: number;
  repostsCount: number;
  viewsCount: number;
  createdAtMs: number;
  isShowcase?: boolean;
  motionVariant?: 'a' | 'b';
  localBlobKey?: string;
}

export interface VideoComment {
  id: string;
  videoId: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  authorAvatar: string;
  authorVerified: boolean;
  text: string;
  parentId?: string;
  likesCount: number;
  isPinned: boolean;
  createdAtMs: number;
  isShowcase?: boolean;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string;
  actorUsername: string;
  actorName: string;
  actorAvatar: string;
  type: 'like' | 'comment' | 'follow' | 'mention' | 'repost' | 'message';
  videoId?: string;
  previewText: string;
  read: boolean;
  createdAtMs: number;
  isShowcase?: boolean;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  otherUser?: UserProfile;
  lastMessage: string;
  lastSenderId: string;
  updatedAtMs: number;
  unreadCount?: number;
  isShowcase?: boolean;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  sharedVideoId?: string;
  createdAtMs: number;
}

export interface LiveRoom {
  id: string;
  hostId: string;
  hostName: string;
  hostUsername: string;
  hostAvatar: string;
  title: string;
  category: string;
  coverUrl: string;
  isActive: boolean;
  viewersCount: number;
  likesCount: number;
  giftsTotal: number;
  createdAtMs: number;
  isShowcase?: boolean;
}

export interface LiveMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  giftName?: string;
  createdAtMs: number;
}

export interface DraftVideo {
  id: string;
  caption: string;
  category: string;
  hashtags: string[];
  soundName: string;
  coverUrl: string;
  location: string;
  filterName: string;
  privacy: PrivacyLevel;
  allowComments: boolean;
  allowDuet: boolean;
  allowStitch: boolean;
  allowDownload: boolean;
  durationSec: number;
  savedAtMs: number;
}

export interface AppPreferences {
  theme: 'dark' | 'light';
  autoplay: boolean;
  autoScroll: boolean;
  showCaptions: boolean;
  mutedDefault: boolean;
  screenTimeMinutes: number;
  dataSaver: boolean;
  blockedUserIds: string[];
  notInterestedVideoIds: string[];
}
