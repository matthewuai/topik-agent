# 07 — Listening Library & Content Rights Policy

## Hard rules (from spec §4)
1. No TTS-generated listening audio. Ever.
2. No invented "official" items; AI-generated content is always labelled `ai_generated` and is never listening.
3. No scraping of copyrighted audio.
4. No modification of audio (no trimming, speed-changing, re-encoding stored). Playback speed control in the player is allowed only in *practice* mode and never alters the file. SHA-256 checksum stored at ingest.

## Asset lifecycle
`draft` (uploaded by admin) → `in_review` (metadata, transcript, questions, answer key attached) → `published` only when DB constraint passes: `rights_status ∈ {personal_use, licensed, public_domain}` **and** `verified_at` set, and every linked official exercise has a verified answer key.

## Required metadata
source_name, source_reference (exam number / book + track), source_url, level, file, duration, transcript (+ its origin), questions (exercises), verified answer key (+ verifier, date), rights_status + notes.

## Sources (user has none yet — 2026-12-04)
Plan: in development week 1 the user downloads, by hand, the publicly released past TOPIK II papers (audio + question booklet + answer key + transcript) and the TOPIK IBT sample/practice materials from **topik.go.kr**, then uploads them in the admin screen. No automated downloading. Add textbook audio later if a book is bought.

## Candidate sources
| Source | Likely rights status | Notes |
|---|---|---|
| Past TOPIK papers published by NIIED on topik.go.kr | `personal_use` | Publicly released for study; copyright NIIED. Download manually, keep private, do not redistribute. |
| Audio CDs/MP3 from textbooks you own (e.g. 서울대/연세 한국어, TOPIK prep books) | `personal_use` | Private bucket, single user. |
| Paid licensed courses | `licensed` | Only if license allows storing files. |

Because files sit in a **private** bucket served via short-lived signed URLs to the owner only, the app does not publish or redistribute the audio. If the app is ever opened to other users, every asset's rights must be re-checked (`personal_use` would no longer be sufficient).

## Exam mode playback
TOPIK listening plays each item once or twice as in the original recording; exam mode disables seek/replay beyond what the recording contains. Practice mode allows replay, transcript toggle, and per-sentence review (seeking by timestamp, file untouched).
