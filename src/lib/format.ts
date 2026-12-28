// Validation constants synchronized verbatim with firebase-blueprint.json
export const SCHEMA_LIMITS = {
  usernameMin: 2,
  usernameMax: 32,
  usernamePattern: /^[a-zA-Z0-9_.]+$/,
  displayNameMax: 60,
  bioMax: 200,
  websiteMax: 200,
  captionMax: 500,
  categoryMax: 40,
  hashtagsMax: 10,
  hashtagLenMax: 40,
  soundNameMax: 100,
  locationMax: 80,
  commentMax: 400,
  messageMax: 1000,
  liveTitleMax: 120,
  liveMessageMax: 300,
  reportReasonMax: 80,
  reportDetailsMax: 400,
  urlMax: 1000,
  idPattern: /^[a-zA-Z0-9_\-]+$/,
};

export function sanitizeId(raw: string, prefix = 'id'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 96);
  return cleaned || `${prefix}_${Date.now()}`;
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return sanitizeId(`${prefix}_${Date.now()}_${rand}`, prefix);
}

export function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function extractHashtags(text: string): string[] {
  const matches = text.match(/#[\p{L}\p{N}_]+/gu) || [];
  const unique = Array.from(new Set(matches.map((m) => m.slice(1, SCHEMA_LIMITS.hashtagLenMax))));
  return unique.slice(0, SCHEMA_LIMITS.hashtagsMax);
}

export function formatCompactCount(num: number): string {
  if (!Number.isFinite(num) || num < 0) return '0';
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(num >= 10_000_000 ? 0 : 1)}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(num >= 10_000 ? 0 : 1)}K`;
  }
  return String(Math.floor(num));
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatRelativeArabic(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 45) return 'الآن';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `منذ ${diffHr} س`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `منذ ${diffDay} ي`;
  const diffMonth = Math.floor(diffDay / 30);
  return `منذ ${diffMonth} ش`;
}

export function sanitizeUsername(input: string, fallback = 'creator'): string {
  const cleaned = input.toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, SCHEMA_LIMITS.usernameMax);
  if (cleaned.length < SCHEMA_LIMITS.usernameMin) {
    return `${fallback}_${Math.floor(100 + Math.random() * 899)}`;
  }
  return cleaned;
}

export function makeConversationId(uidA: string, uidB: string): string {
  const sorted = [sanitizeId(uidA), sanitizeId(uidB)].sort();
  return `${sorted[0]}_${sorted[1]}`;
}
