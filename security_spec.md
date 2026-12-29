# DELTA RVC Studio — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict PII Isolation**: `/users/{userId}` contains `email` and account identity; only the authenticated, email-verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may `get`, `create`, `update`, or `delete`. Listing `/users` is globally forbidden.
2. **Master Gate Relational Sync**: `/users/{userId}/toolManifest/{toolId}` and `/users/{userId}/backups/{backupId}` require that the parent `/users/{userId}` document exists on writes and `ownerId == request.auth.uid == userId`.
3. **Strict Temporal & Key Integrity**: `createdAt == request.time` on creation and immutable on update; `updatedAt == request.time` on every write; strict `hasAll` + `hasOnly` on create and action-based `affectedKeys().hasOnly(...)` on update.
4. **Terminal State Locking**: Once a `toolManifest` item reaches `status == 'completed'`, it cannot be downgraded or altered by client writes unless explicitly deleted and re-downloaded.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Read `/users/userA` with `auth = null`.
2. **Cross-User PII Read**: Read `/users/userA` while signed in as `userB`.
3. **Collection Scrape (`list`)**: List `/users` as any signed-in user.
4. **Unverified Email Spoofing**: Write `/users/userA` with `email_verified = false`.
5. **Shadow Field Injection**: Create `/users/userA` with extra field `isAdmin: true`.
6. **ID Poisoning**: Write `/users/userA/backups/<200-char-invalid-chars>` containing spaces or `$`.
7. **Identity Spoofing on Subcollection**: Create `/users/userA/backups/b1` with `ownerId: "userB"`.
8. **Orphaned Subcollection Write**: Create `/users/userNew/backups/b1` when `/users/userNew` does not exist.
9. **Client Timestamp Tampering**: Create `/users/userA/backups/b1` with backdated `createdAt`.
10. **Immutable Field Overwrite**: Update `/users/userA` changing `createdAt` or `uid`.
11. **Value Poisoning**: Update `/users/userA` setting `displayName` to a 500-character string or integer.
12. **Terminal State Regression**: Update `/users/userA/toolManifest/rmvpe` when `existing().status == 'completed'` back to `'pending'`.
