# Security Specification — RentMySpace

## 1. Data Invariants
1. **Identity & Role Integrity**: A user creating their profile at `/profiles/{uid}` may only choose `'tenant'` or `'owner'`. Self-assigning `'admin'` or updating `role` or `isBlocked` after creation is strictly denied.
2. **PII Isolation**: Emails, phone numbers, WhatsApp numbers, and street addresses live strictly inside `/user_private/{uid}` and are readable only by `uid == request.auth.uid` or `isAdmin()`.
3. **Public Visibility Gate**: Unauthenticated and tenant `get`/`list` queries on `/properties` can ONLY see listings where `status == 'active'` and `approvalStatus == 'approved'`. Owners can read their own listings regardless of status; Admins can read all listings.
4. **Property Approval & Verified Badge Protection**: Owners cannot set `approvalStatus: 'approved'`, `status: 'active'`, or `verifiedBadge: true` on creation or update. Only `isAdmin()` can approve/reject/suspend listings or toggle `verifiedBadge`.
5. **Relational Master Gate**: Subcollection `/properties/{propertyId}/images/{imageId}` checks parent `/properties/{propertyId}` existence and ownership via `get()`. Subcollection `/conversations/{conversationId}/messages/{messageId}` verifies the sender is either `ownerId` or `tenantId` of the parent conversation via `get()`.
6. **Booking State Machine**: Tenants can create bookings (`status == 'pending'`) referencing an existing approved active property, and can only cancel their own `'pending'` or `'confirmed'` bookings. Owners can only transition `'pending'` bookings for their own properties to `'confirmed'`, `'rejected'`, or `'completed'`. Once `'cancelled'`, `'rejected'`, or `'completed'`, non-admins cannot mutate status.
7. **Payment & Subscription Integrity**: Owners can only create `'created'` payment records or `'pending'` subscriptions matching `ownerId == request.auth.uid`. Marking a payment `'verified'` requires a valid non-empty `razorpayPaymentId` and `razorpaySignature` (or Admin override).
8. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps are enforced via `request.time`. `createdAt` and owner/author IDs are immutable after creation.
9. **Audit Log Immutability**: `/admin_logs/{logId}` can only be created by `isAdmin()`, and updates/deletes are unconditionally forbidden.

10. **Customer & Renter Suggestions Integrity**: Signed-in email-verified users may submit suggestions to `/suggestions/{suggestionId}` strictly with `userId == request.auth.uid`, `status == 'new'`, and without `adminReply`. Users can read/list only their own suggestions (`resource.data.userId == request.auth.uid`) or delete their own suggestion; only `isAdmin()` can update `status` and `adminReply`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Escalation**: Creating `/profiles/attacker` with `{ "role": "admin", ... }` -> DENIED.
2. **Role Mutation on Update**: Updating `/profiles/user1` with `{ "role": "admin" }` -> DENIED.
3. **Shadow Ghost Field Injection**: Creating `/properties/prop1` with `{ ..., "isFeaturedGhost": true }` -> DENIED by `hasOnly(...)`.
4. **Unverified Admin Email Spoof**: Accessing admin routes with `email == "kuldeepshrivas1@gmail.com"` and `email_verified == false` -> DENIED.
5. **PII Blanket Read**: Reading `/user_private/otherUser` as a signed-in non-admin user -> DENIED.
6. **Blanket List Query Scraping**: Listing `/bookings` without `where('tenantId', '==', uid)` or `where('ownerId', '==', uid)` -> DENIED.
7. **Owner Self-Verification / Self-Approval**: Owner updating `/properties/prop1` with `{ "verifiedBadge": true, "approvalStatus": "approved", "status": "active" }` -> DENIED.
8. **Orphaned Subcollection Image**: Creating `/properties/nonexistent/images/img1` -> DENIED by parent `get()` check.
9. **1MB ID Poisoning**: Creating `/properties/aaaa...1500chars` -> DENIED by `isValidId()` (`size() <= 128`).
10. **Terminal Booking Re-opening**: Tenant updating a `'cancelled'` booking back to `'pending'` -> DENIED by terminal state guard.
11. **Backdated Timestamp Spoofing**: Creating `/enquiries/enq1` with `createdAt` set to 2020-01-01 instead of `request.time` -> DENIED.
12. **Audit Log Tampering**: Admin or user attempting to `update` or `delete` `/admin_logs/log1` -> DENIED.
13. **Suggestion Status / AdminReply Spoofing**: Non-admin creating `/suggestions/sug1` with `{ "status": "implemented", "adminReply": "Approved" }` or updating another user's suggestion -> DENIED.

