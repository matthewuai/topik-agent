# ADR-20: Week 5 listening library and mock tests

Date: 2026-12-05 · Status: accepted

1. **Audio ingest**: the admin's browser uploads the *original* file to the private `audio` bucket (admin RLS
   policy), then a server action downloads it with the service role and computes **SHA-256 on the server**. Rows
   start as `draft`. "Verify and publish" re-hashes the stored file (mismatch ⇒ refuse), records `verified_by/at`
   and publishes; the DB constraint still rejects anything without `personal_use | licensed | public_domain`.
   Transcripts can be official or self-transcribed, never AI. No TTS, no editing, no scraping.
2. **Playback** uses 10-minute signed URLs from `GET /api/audio/[id]/signed-url`, issued only for published audio.
3. **Item types**: `mcq`, `word_insertion`, `sentence_insertion` (choice), `ordering`, `drag_drop` (rendered as one
   select per slot: same answer format, keyboard-accessible) and writing items. Prompt/key shapes are Zod schemas in
   `schemas/exercise.ts`; the admin editor validates them (`exerciseProblems`) before insert.
4. **Attempts are server-owned**: the service role creates `test_attempts` with `deadline_at` = start + section
   minutes; answers autosave via `/api/attempts/[id]/answer` and are refused after the deadline or once submitted.
   The client timer auto-submits at 0, but the server deadline is authoritative.
5. **Scoring in code** (`domain/topik-scoring.ts`): objective items graded with `scoring.ts`; writing items become
   `writing_submissions` (linked by `test_attempt_id`) graded through `writing.grade`; the attempt stays `submitted`
   until every non-empty writing item is graded, then becomes `graded`. Totals are **scaled** to the official range
   (PBT 300, IBT 600). Level estimate: published PBT cut-offs (120/150/190/230); for IBT only the confirmed
   level-4 band (291–360) maps to a level, otherwise none (no invented cut-offs).
6. **Exam Agent** (`exam.analyze_attempt`) only analyses; `validate()` checks every reported accuracy against the
   computed per-type accuracy. Output is stored in `test_attempts.analysis`.
7. A small **sample mini test** (seed `05_sample_mock.sql`) uses the app's hand-written sample items, clearly not
   official TOPIK content. Real tests are assembled in `/admin/mock-tests` from content the learner may use.
