# Security Specification — Masjid Al Ikhlas TV & Remote Admin

## 1. Data Invariants
1. **Public Display vs. Private Admin Separation**: `/displays/{displayId}` stores strictly public mosque signage data (never `adminPin`, auth tokens, API keys, or user emails).
2. **Verified Admin Writes Only**: Only a verified Firebase Auth user whose email is the bootstrapped super-admin (`mnrochman@gmail.com` with `email_verified == true`) OR whose UID exists in `/admins/{uid}` may create or update `/displays/{displayId}`.
3. **No Public List Scraping**: `/displays/{displayId}` supports `get` by explicit ID (e.g. `masjid-al-ikhlas`), never blanket `list`.
4. **No Self-Assigned Admin Roles**: Only an existing verified admin can create, update, or delete `/admins/{adminUid}`.
5. **Strict Schema & Bounds**: Every string field has explicit `.size()` bounds; arrays (`slides`, `ticker`, `identity.contacts`) are capped (`<= 30`, `<= 30`, `<= 15`).
6. **Temporal Integrity**: `updatedAt` on `/displays/{displayId}` must be a `timestamp` within `±60s` of `request.time` (and `createdAt`/`updatedAt` on `/admins/{adminUid}` must equal `request.time`).
7. **Immutable Identity Fields**: `createdAt` and `uid` on `/admins/{adminUid}` cannot change on update; `updatedByUid` on `/displays/{displayId}` must match `request.auth.uid`.
8. **No Deletion of Live Signage**: `/displays/{displayId}` forbids `delete` from client SDKs.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Write**: Anonymous write to `/displays/masjid-al-ikhlas`.
2. **Unverified Admin Email Spoof**: Signed-in user with `email: "mnrochman@gmail.com"`, `email_verified: false` writing `/displays/masjid-al-ikhlas`.
3. **Non-Admin Authenticated Write**: Signed-in random verified user writing `/displays/masjid-al-ikhlas`.
4. **Shadow/Ghost Field Injection**: Verified admin writing `/displays/masjid-al-ikhlas` with extra field `adminPin: "9999"`.
5. **Identity Spoofing (`updatedByUid`)**: Verified admin writing `updatedByUid: "someone-else"`.
6. **Client Timestamp Forgery**: Verified admin writing `updatedAt: 1700000000000` instead of `request.time`.
7. **ID Poisoning**: Reading/writing `/displays/bad$id!!` or 200-char doc ID.
8. **Oversized String ("Denial of Wallet")**: Writing `identity.name` with 500 characters or `identity.logoUrl` with 5,000 characters.
9. **Unbounded Array**: Writing `slides` array with 35 entries (`> 30`) or `ticker` with 40 entries (`> 30`).
10. **Value Poisoning**: Updating `display.themeId` to an invalid string `"hacker-theme"` or `schemaVersion` to a string `"2"`.
11. **Self-Assigned Admin Escalation**: Regular signed-in user writing `/admins/{ownUid}` with `role: "admin"`.
12. **Blanket Collection Listing / Display Delete**: Unauthenticated `list` on `/displays` or `delete` on `/displays/masjid-al-ikhlas`.
