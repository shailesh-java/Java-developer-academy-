# Security Specification — Java Backend Developer Academy

## 1. Data Invariants
- All personal data lives strictly under `/users/{userId}/...`.
- Only the authenticated, email-verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) can read or write their own profile and subcollections.
- Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
- No shadow/unknown fields permitted on any `create` (`hasAll` + `hasOnly`) or `update` (`affectedKeys().hasOnly()`).
- Immutable ownership (`uid` / `userId`) and creation timestamps (`createdAt`) cannot be modified on update.
- Server timestamp `request.time` is enforced for `createdAt` on create and `updatedAt` on create/update.
- Every string field has strict `.size()` bounds; every array field has strict `.size() <= MAX` and first-element type validation when non-empty.
- Default-deny catch-all closes every unspecified path including `/test/connection`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated read of `/users/u1/notes/n1`** -> `PERMISSION_DENIED`
2. **Cross-user write** (`auth.uid = 'u2'` creating `/users/u1/notes/n1`) -> `PERMISSION_DENIED`
3. **Unverified email write** (`email_verified: false` creating `/users/u1`) -> `PERMISSION_DENIED`
4. **Shadow field on profile create** (`{ ..., isAdmin: true }`) -> `PERMISSION_DENIED`
5. **Owner UID spoofing** (`auth.uid = 'u1'` writing `userId: 'u2'` in `notes`) -> `PERMISSION_DENIED`
6. **ID poisoning** (150-char document ID or invalid characters like `../x`) -> `PERMISSION_DENIED`
7. **Timestamp spoofing** (client timestamp string instead of `request.time`) -> `PERMISSION_DENIED`
8. **Score out of range** (`mockInterviews` with `overallScore: 999`) -> `PERMISSION_DENIED`
9. **Array flooding** (`resumeAnalyses` with 100 items in `missingKeywords`) -> `PERMISSION_DENIED`
10. **Immutable field tampering** (`update` changing `createdAt` or `userId` on `notes`) -> `PERMISSION_DENIED`
11. **Oversized string injection** (`notes` with 20KB `content`) -> `PERMISSION_DENIED`
12. **Cross-user `list` query** (`auth.uid = 'u2'` listing `/users/u1/plannerTasks`) -> `PERMISSION_DENIED`
