# lectio — api contracts

**Version:** 1.1  
**Base URL:** `/api` on the app's own domain (production — `vercel.json` routes it to the api service) | `http://localhost:4000/api` (local)  
**Auth:** Bearer token (Supabase JWT) via `Authorization: Bearer <token>` header  
**Guest auth:** `X-Guest-Token: <guest_token>` header for unauthenticated users  
**Time zone:** `X-Timezone: <IANA zone>` (optional, every request)  
**Content-Type:** `application/json`  
**Last Updated:** 2026-12-03

---

## conventions

- All responses are JSON.
- Success responses wrap data in `{ "data": ... }`.
- Error responses use `{ "error": { "code": "...", "message": "..." } }`.
- All timestamps are ISO 8601 UTC strings.
- "Today", streaks and daily counts follow the reader's **local** calendar: the
  web client sends its IANA zone in `X-Timezone` (e.g. `Asia/Kolkata`).
  Missing, unknown or offset values (`+05:30`, `UTC+5`) fall back to UTC —
  offsets are refused because Postgres reads them with the opposite sign.
- A user without a plan follows the **default plan** (`plans.is_default`).
- Verse IDs are integers (serial, 1-based). Never expose `global_order` in responses.
- Text fields: lowercase display is a UI concern, not an API concern. API returns natural case.

---

## 1. bible endpoints

### GET /bible/books

Returns all 66 Bible books in canonical order.

**auth:** None required.  
**cache:** 24 hours.

**response 200:**
```json
{
  "data": [
    {
      "id": 1,
      "usfmCode": "GEN",
      "name": "Genesis",
      "testament": "OT",
      "chapterCount": 50
    },
    ...
  ]
}
```

---

### GET /bible/books/:usfmCode

Returns a single book. `usfmCode` is case-insensitive.

**auth:** None required.

**response 200:**
```json
{
  "data": {
    "id": 1,
    "usfmCode": "GEN",
    "name": "Genesis",
    "testament": "OT",
    "chapterCount": 50
  }
}
```

**response 404:**
```json
{ "error": { "code": "BOOK_NOT_FOUND", "message": "Book not found: XYZ" } }
```

---

### GET /bible/books/:usfmCode/chapters

Returns all chapters for a book.

**auth:** None required.  
**cache:** 24 hours.

**response 200:**
```json
{
  "data": [
    { "id": 1, "bookId": 1, "number": 1, "verseCount": 31 },
    { "id": 2, "bookId": 1, "number": 2, "verseCount": 25 },
    ...
  ]
}
```

---

### GET /bible/chapters/:chapterId/verses

Returns all verses for a chapter with text.

**auth:** None required.  
**cache:** 1 hour.

**response 200:**
```json
{
  "data": [
    {
      "id": 1,
      "chapterId": 1,
      "number": 1,
      "text": "In the beginning God created the heaven and the earth."
    },
    ...
  ]
}
```

**response 404:**
```json
{ "error": { "code": "CHAPTER_NOT_FOUND", "message": "Chapter not found: 99999" } }
```

---

## 2. plan endpoints

### GET /plan/list

Plans that have days, default plan first. **auth:** None.

```json
{ "data": [ { "id": "uuid", "name": "1 year plan", "totalDays": 365, "isDefault": true } ] }
```

---

### GET /plan/today

Today's plan day for the caller: day `(local today − plan_start_date) + 1`,
clamped to the plan; day 1 when there is no start date.

**auth:** Required (Bearer or X-Guest-Token).

**response 200:**
```json
{
  "data": {
    "planId": "uuid",
    "dayNumber": 42,
    "totalDays": 365,
    "label": "deuteronomy 34 – matthew 1",
    "book": "DEU",
    "chapter": 34,
    "startVerse": 1,
    "endVerse": 25,
    "startVerseId": 5842,
    "endVerseId": 23170,
    "chapters": [
      {
        "chapterId": 187,
        "chapterNumber": 34,
        "book": "DEU",
        "bookName": "Deuteronomy",
        "verseIds": [5842, 5843],
        "verseNumbers": [1, 2],
        "readVerseIds": [5842]
      }
    ],
    "totalVerses": 37,
    "versesRead": 1,
    "isToday": true,
    "offsetFromToday": 0
  }
}
```

**notes:**
- `chapters` lists every chapter of the day in reading order, across book
  boundaries, with its verse ids and which are already read.
- `label` names the first and last chapter. Across books it is a range,
  `"1 john 5 – jude 1"`, which includes the books in between (2 and 3 john).
- `startVerseId` / `endVerseId` are verse table ids (never `global_order`).

---

### GET /plan/:planId/day/:dayNumber

Any day of a plan, for reading ahead or catching up. Same shape as `/plan/today`.
`isToday` / `offsetFromToday` are relative to the caller's own plan schedule.

**auth:** Required.

**response 404:**
```json
{ "error": { "code": "PLAN_DAY_NOT_FOUND", "message": "Plan day 400 not found" } }
```

---

### GET /plan/:planId/days/summary

Every day of the plan with its completion %, computed in one SQL query
(`plan_days_summary`).

**auth:** Required.

```json
{
  "data": [
    { "dayNumber": 1, "label": "genesis 1–3", "completionPct": 100, "isToday": false, "offsetFromToday": -41 }
  ]
}
```

**response 404:** `PLAN_NOT_FOUND` when the plan has no days.

---

## 3. progress endpoints

### POST /progress/verses

Marks verses as read. Idempotent — re-marking is a no-op (insert, ignore on conflict).

**auth:** Required (Bearer or X-Guest-Token).

**request body:**
```json
{ "verseIds": [1, 2, 3, 4, 5], "readAt": "2026-06-14T08:00:00Z" }
```

**validation:**
- `verseIds`: 1–500 integers. Unknown ids → 400 `INVALID_REFERENCE`.
- `readAt` (optional): when the change was made (offline queue). Clamped to
  the last 30 days and never the future; defaults to now.

**response 200:**
```json
{ "data": { "inserted": 3, "alreadyRead": 2 } }
```

---

### POST /progress/verses/unmark

Undo: marks verses as unread again (deletes the rows).

**request body:** `{ "verseIds": [4, 5] }` (1–500 integers)

**response 200:**
```json
{ "data": { "removed": 2 } }
```

---

### GET /progress/continue

Returns the next unread verse in the user's plan — the continue reading position (`first_unread_verse`).

**auth:** Required.

**response 200:**
```json
{
  "data": {
    "bookUsfm": "GEN",
    "bookName": "Genesis",
    "chapterNumber": 12,
    "verseNumber": 3,
    "verseId": 324
  }
}
```

**response 200 (all verses read):**
```json
{
  "data": null
}
```

**note:** A `null` data value means the user has read every verse of the plan. The UI should show a special end-state message. This is not an error.

---

### GET /progress/summary

Returns the user's reading analytics.

**auth:** Required.

**response 200:**
```json
{
  "data": {
    "totalVersesRead": 9934,
    "completionPct": 31.97,
    "streakDays": 5,
    "aheadBehindDays": 2
  }
}
```

**field notes:**
- `completionPct`: verses read within the user's plan ÷ verses in the plan × 100, rounded to 2 decimal places.
- `streakDays`: consecutive **local** calendar days (`X-Timezone`) with ≥ 1 verse read, ending today or yesterday — a day without reading yet today does not break it.
- `aheadBehindDays`: whole plan days ahead (+) or behind (−), using each day's real length. D = the number of plan days (from day 1) that the verses read in the plan fully cover; T = today's plan day number. Today's reading is open all day, so D = T − 1 or D = T is on track (0); D > T is D − T days ahead; D < T − 1 is (T − 1) − D days behind. null = no start date. Derived from `verse_reads` and the plan definition — never stored.

---

### GET /progress/daily-counts?days=N

Verses read per local calendar day for the last N days (1–366), oldest first,
zero-filled.

```json
{ "data": [ { "date": "2026-06-08", "count": 0 }, { "date": "2026-06-09", "count": 85 } ] }
```

---

### POST /progress/reset

Moves all of the user's reads to `archived_verse_reads` in one transaction.

```json
{ "data": { "archivedCount": 1500 } }
```

---

### GET /progress/export

The full reading history (paged past the 1,000-row PostgREST cap).

```json
{ "data": { "userId": "uuid", "exportedAt": "2026-06-15T12:00:00Z", "verseReads": [ { "verseId": 1, "readAt": "2026-01-01T07:00:00Z" } ] } }
```

---

## 4. auth endpoints

### POST /auth/guest

Creates a guest user and returns a guest token.

**auth:** None.

**response 200:**
```json
{
  "data": {
    "guestToken": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "createdAt": "2026-03-28T10:00:00Z"
  }
}
```

---

### GET /auth/me

The caller's profile. **auth:** Required.

```json
{ "data": { "id": "uuid", "planId": "uuid", "planStartDate": "2026-01-01" } }
```

`planId` is null until the user picks a plan (they follow the default plan).

---

### PATCH /users/me

Sets `planId` and/or `planStartDate` (`YYYY-MM-DD`; `null` clears it).
**auth:** Required. Neither field → 400 `NOTHING_TO_UPDATE`.

```json
{ "data": { "planId": "uuid", "planStartDate": "2026-01-01" } }
```

---

### POST /auth/otp/send

Sends an OTP to the provided email via Supabase Auth.

**auth:** None.

**request body:**
```json
{ "email": "user@example.com" }
```

**response 200:**
```json
{
  "data": { "sent": true }
}
```

**response 400 (invalid email):**
```json
{ "error": { "code": "INVALID_EMAIL", "message": "Please provide a valid email address" } }
```

---

### POST /auth/otp/verify

Verifies OTP and returns a session.

**auth:** None.

**request body:**
```json
{
  "email": "user@example.com",
  "token": "123456"
}
```

`token` is the 6–10 digit code from the email (the length is a Supabase Auth setting).

**response 200:**
```json
{
  "data": {
    "accessToken": "<supabase_jwt>",
    "refreshToken": "<refresh_token>",
    "user": {
      "id": "uuid",
      "email": "user@example.com"
    }
  }
}
```

**response 401 (invalid/expired OTP):**
```json
{ "error": { "code": "INVALID_OTP", "message": "The code is invalid or has expired. Please request a new one." } }
```

---

### POST /auth/migrate

Migrates all verse_reads from a guest user to an authenticated user. Called immediately after OTP verification if a `guestToken` exists in localStorage.

**auth:** Required (Bearer token from OTP verify).

**request body:**
```json
{ "guestToken": "a1b2c3d4-e5f6-7890-abcd-ef1234567890" }
```

**response 200 (migration succeeded):**
```json
{
  "data": {
    "migratedReads": 147,
    "alreadyMigrated": false
  }
}
```

**response 200 (migration already complete — called from a second device):**
```json
{
  "data": {
    "migratedReads": 0,
    "alreadyMigrated": true
  }
}
```

This case occurs when the guest token is no longer active — already migrated (e.g. from another device, or a retry after a lost response), archived, or unknown. The frontend treats `alreadyMigrated: true` as a success, clears the token and proceeds normally — never show an error to the user.

---

## 5. error codes reference

| code | http status | description |
|---|---|---|
| BOOK_NOT_FOUND | 404 | USFM code not found in books table |
| CHAPTER_NOT_FOUND | 404 | Chapter ID not found |
| PLAN_DAY_NOT_FOUND | 404 | Day number not in plan |
| PLAN_NOT_FOUND | 404 | No plan (or a plan without days) |
| USER_NOT_FOUND | 404 | Profile row missing |
| NOTHING_TO_UPDATE | 400 | `PATCH /users/me` without fields |
| INVALID_REFERENCE | 400 | A verse id that does not exist |
| OTP_SEND_FAILED | 400 | Supabase could not send the code |
| GUEST_CREATE_FAILED | 409 | Guest could not be created |
| INVALID_INPUT | 400 | Request body validation failure |
| INVALID_EMAIL | 400 | Email format invalid |
| INVALID_OTP | 401 | OTP expired or incorrect |
| UNAUTHORIZED | 401 | Missing or invalid Bearer token, or an unknown / archived guest token |
| *_FAILED | 500 | Database call failed (e.g. `SUMMARY_FAILED`, `AUTH_LOOKUP_FAILED`) |
| INTERNAL_ERROR | 500 | Unexpected server error |

---

## 6. version history

| version | date | notes |
|---|---|---|
| 1.0 | 2026-03-28 | Initial draft |
| 1.1 | 2026-12-03 | Matches the API: plan day chapters, days summary, plan list, undo, daily counts, reset, export, `/auth/me`, `/users/me`, `X-Timezone`, default plan, `aheadBehindDays` |
