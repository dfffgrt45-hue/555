# Security Specification — Nabd (نبض)

## 1. Data Invariants
1. **PII Isolation**: User email addresses and private preferences reside solely at `/users/{userId}/private/info` and are strictly owner-readable and owner-writable. Public `/users/{userId}` profiles never store `email`.
2. **Identity Integrity**: Every write requires a verified authenticated user (`request.auth != null && request.auth.token.email_verified == true`), and owner/author fields must equal `request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `uid`, `authorId`, `followerId`, `userId`, `senderId`, `reporterId`, and `createdAt` cannot be modified after creation. Server time (`request.time`) is strictly required for `createdAt` and `updatedAt`.
4. **Privacy Enforcement at Rule Level**: `/videos` queries only return `privacy == 'public'` or documents authored by `request.auth.uid`. Private/friends videos cannot be scraped.
5. **Counter Delta Guards**: Interaction counter updates on `/videos/{videoId}` and `/comments/{commentId}` only allow exact ±1 deltas on allowlisted counter keys plus `updatedAt`.
6. **Privilege Escalation Prevention**: Users cannot set `verified: true` or forge `followersCount` / `likesCount` / `videosCount` on profile creation or update.
7. **Master Gate on Subcollections**: `/videos/{videoId}/comments`, `/conversations/{conversationId}/messages`, and `/liveRooms/{roomId}/messages` verify the parent document exists and enforce parent access/privacy flags.
8. **Strict Key Allowlists**: Every `create` checks `hasAll` + `hasOnly`; every `update` checks `affectedKeys().hasOnly(...)` inside named action branches wrapped by `isValid[Entity](incoming())`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Verification Spoof**: Create `/users/u1` with `"verified": true`.
2. **Cross-User PII Read**: Authenticated user `u2` reads `/users/u1/private/info`.
3. **Shadow Field Injection**: Create `/videos/v1` with extra ghost field `"isFeatured": true`.
4. **Impersonated Author**: User `u2` creates `/videos/v2` with `"authorId": "u1"`.
5. **Private Video Scraping**: Unauthenticated or user `u2` lists `/videos` without restricting to `privacy == 'public'`.
6. **Counter Inflation**: User `u2` updates `/videos/v1` with `"likesCount": 999999`.
7. **Comment on Locked Video**: User `u2` creates comment under a video where `allowComments == false`.
8. **Foreign Comment Deletion**: User `u2` deletes comment authored by `u1` on video authored by `u3`.
9. **Fake Timestamp**: User `u1` creates `/videos/v3` with client-supplied past `createdAt`.
10. **Self-Follow**: User `u1` creates `/follows/u1_u1` with `followerId == followingId`.
11. **Eavesdropping DM**: User `u3` reads `/conversations/u1_u2/messages/m1`.
12. **ID Poisoning**: User `u1` creates `/videos/` with a 1500-char or symbol-injected document ID.
