# Data models

Mongoose creates collections and indexes from the schemas under `server/models/`. MongoDB ObjectIds are used for references.

## User

- `name`, normalized unique `email`, and `passwordHash` (never returned by the normal JSON serializer).
- `role`: `user`, `volunteer`, or `admin`; new registrations are always `user`.
- `isEmailVerified`, `isActive`, and timestamps.
- Verification/reset token hashes and expiration dates are excluded from normal query selection.
- `volunteerProfile`: availability, up to 20 service areas, and a short bio.
- Passwords are bcrypt-hashed before storage; only hashes are kept.

## Report

- Reporter reference (nullable for anonymous public submissions), title, description, category, urgency, and animal details.
- GeoJSON `Point` location in `[longitude, latitude]` order, an address, and `isPublicLocation`.
- Status and optional assigned-volunteer reference.
- Image metadata: URL, storage public ID, and alt text. Image bytes are stored outside MongoDB.
- Timestamps and indexes for geographic search, status/urgency/date sorting, text search, reporter, and assignment.

Public serialization hides reporter and exact address and rounds public coordinates. Private locations can be omitted from public responses. Owners, administrators, and assigned volunteers can see permitted exact location details. Rejected reports are hidden from public/volunteer views.

## ReportStatusHistory

Append-oriented status history with report reference, prior/new status, actor reference/type, optional note, and timestamp. Report detail responses return at most the most recent 100 entries.

## RefreshToken

Stores a SHA-256 token hash, user reference, expiry, and revocation time. A TTL index removes expired records; raw refresh tokens are held only in HTTP-only cookies.

## AuditEvent

Stores actor, constrained action name, target type/ID, short summary, and timestamp for admin status changes, assignments, and user updates. Audit records do not store passwords or session tokens.

## Status workflow

| Current | Allowed next statuses |
| --- | --- |
| `new` | `verified`, `rejected` |
| `verified` | `assigned`, `rejected` |
| `assigned` | `in_progress`, `verified`, `rejected` |
| `in_progress` | `resolved`, `assigned`, `rejected` |
| `resolved` | `closed`, `in_progress` |
| `closed` | `in_progress` |
| `rejected` | none |

Volunteers may only move their assigned reports from `assigned` to `in_progress`, then to `resolved`. Administrators use the assignment endpoint to enter or leave `assigned`, preserving the volunteer reference and status history together. Rejecting a report clears its active volunteer assignment.
