# 01 — Requirements Analysis

Status: **Draft for approval** · Phase 1 · 2026-12-04

## 1. Summary of the specification

A single-learner, AI-assisted web app that takes the user from "Beginner 1 completed" (≈ TOPIK I level 1 / Sejong 1) to **TOPIK II Level 4 (target 155–175 / 300)** in **36 weeks**, at **120 min/day** (12–14 h/week), as a stepping stone to a **GKS Master's application**.

| Area | Requirement | Notes |
|---|---|---|
| Learning | Daily plan, vocab, grammar, reading, listening, writing (TOPIK II Q51–54), mock tests | Daily split 20/25/25/25/20/5 min |
| AI | 10 modular Claude agents, structured JSON, Zod validation before persist | Prompts separate from logic |
| Listening | **Only authorized audio**; no TTS, no invented "official" items, no scraping, no edits | Each asset needs source, level, file, transcript, questions, verified key, rights status |
| Data | Supabase Postgres + Auth + Storage, RLS, migrations, seeds | 19 named entities |
| Automation | Vercel Cron, in-app notifications, optional Web Push | |
| Quality | TS strict, Zod, tests for critical logic, loading/error/empty states, docs per milestone | |

### TOPIK II facts the design relies on
- Sections: **Listening** 50 Q / 60 min, **Writing** 4 Q / 50 min, **Reading** 50 Q / 70 min. Each section 100 pts, total 300.
- Level 3 = 120–149, **Level 4 = 150–189**, Level 5 = 190–229, Level 6 = 230+.
- Writing: Q51–52 sentence completion (10 pts each), **Q53** chart/info description 200–300 chars (30 pts), **Q54** argumentative essay 600–700 chars (50 pts).
- Realistic level-4 target split: Listening ~60, Reading ~60, Writing ~45 → ~165.

### TOPIK II **IBT** facts (user chose IBT — this is the primary exam format)
Source: HKEAA TOPIK IBT guideline (Sep 2025); confirm against topik.go.kr before each sitting.
- 125 min total, no break, **600 points**: Listening 30 Q / 35 min · Reading 30 Q / 40 min (MCQ, word insertion, sentence insertion, drag & drop) · Writing 3 Q / 50 min (sentence completion/short answer + essay), typed on a Korean keyboard.
- Level cutoffs: L3 = 191–290, **L4 = 291–360**, L5 = 361–430, L6 = 431–600.
- **Target re-expressed: 300–340 / 600** (≈ the original 155–175/300 intent, safely inside L4).
- 6 IBT sittings in 2027 (Korea + overseas, Vietnam is an overseas IBT venue); results in 4–5 weeks, valid 2 years.
- Consequence: Korean typing practice becomes part of the Writing block; mock tests must support both IBT (primary) and PBT layouts.

### GKS (Embassy track) facts relevant to the plan
Source: 2026 GKS-G guideline. The 2027 guideline must be re-checked when published (~Feb 2027).
- Application window is usually **mid–late February**, final results late June, start in autumn (language course first).
- TOPIK Level 3+ needed to start the degree, some universities require Level 4; TOPIK gives bonus points (higher level = more points; only the best score counts).
- Eligibility: under 40, CGPA ≥ 80 % (or listed equivalents), no prior Korean government scholarship.
- **Consequence: GKS 2027 (deadline ~Feb 2027) is too early. Realistic target = GKS 2028 intake**, applying Feb 2028 with a TOPIK IBT L4 result from a 2027 autumn sitting (week ~36 ≈ Aug–Sep 2027), leaving one or two retake chances before the deadline.

## 2. Gaps & ambiguities (missing requirements)

> **Answers received 2026-12-04:** exam = TOPIK **IBT**; GKS = **Embassy track**; no audio sources yet; AI = user has Claude **Pro** (which does **not** include API credits → see ADR-13); Vercel = free **Hobby** plan; UI = Vietnamese/English (default `vi`, `en` switchable). Items below are kept for history.

Items marked **[ASK]** need the user's answer; everything else has a proposed default the design already uses.

### Product / learning
1. **[ASK] Exam date.** Which TOPIK sitting is the target (paper or TOPIK IBT)? 36 weeks from mid-Dec 2026 ends ~Aug 2027. The plan should be anchored to a real registration deadline, not a duration.
2. **[ASK] GKS intake.** Target GKS year/track (Embassy vs University track) and its application window. GKS deadlines (typically Feb–Mar) may fall *before* the 36 weeks finish → TOPIK result may come from an earlier sitting.
3. **[ASK] UI language.** Default proposal: UI in **Vietnamese**, content in Korean, explanations Vietnamese + optional English.
4. **[ASK] Single user or multi-user?** Default: single learner (you), but schema is multi-tenant (`user_id` + RLS) so it costs nothing extra.
5. **Placement test.** "Beginner 1 completed" is vague. Default: a short diagnostic in week 1 (vocab + grammar + reading; listening only if authorized audio exists) to calibrate the plan.
6. **Curriculum source.** Where vocab/grammar lists come from. Default: an internally curated syllabus (TOPIK I → II frequency-based word list and grammar pattern list), entered as seed data; AI may *generate examples/explanations* but not the core syllabus, which is reviewed.
7. **SRS algorithm.** Default: **FSRS** (modern, open) with SM-2 fallback; daily review cap configurable.
8. **Missed days / catch-up policy.** Default: Planner rebalances the remaining week; never more than 150 min/day; reviews always prioritised.
9. **Writing grading rubric.** Default: official TOPIK writing criteria (content & task completion, structure, language use), scored by Writing Agent, with a confidence score and "AI estimate" label.
10. **Speaking.** Not in TOPIK; out of scope (GKS interview prep is a later GKS-Agent feature).

### Content & rights (critical)
11. **[ASK] Audio source inventory.** Which listening materials do you legally have? Options: TOPIK past papers published by NIIED on topik.go.kr (publicly downloadable, but copyright is NIIED's — use for personal study, do not redistribute), audio bundled with textbooks you own, or licensed resources. Default: **private per-user storage, never public URLs**, rights status recorded, admin verification required before an asset is usable.
12. **Answer-key verification.** Default: a `verified_by` + `verified_at` on every key; unverified items cannot be used in scored mock tests.
13. **Reading passages.** Same rule as listening for *official* items; AI-generated reading practice is allowed but must be labelled `origin = 'ai_generated'` and never presented as official.

### Technical / ops
14. **Vercel plan & cron limits.** Hobby plan allows only daily cron jobs with loose timing. Default: one Vercel Cron as dispatcher + **Supabase `pg_cron`** for per-user reminder times, or Vercel Pro if hourly granularity is wanted.
15. **[ASK] Monthly AI budget.** Default assumption: ≤ US$20–30/month. Drives model routing (Haiku/Sonnet for routine, Opus only for writing grading & weekly planning) and prompt caching.
16. **Time zone.** Default `Asia/Ho_Chi_Minh` stored per profile; all "day" boundaries computed in user TZ.
17. **Notification channels.** In-app + optional Web Push. Email (Resend) proposed as optional fallback since push is unreliable on iOS unless installed as a PWA.
18. **PWA / mobile.** Default: responsive + installable PWA (needed for iOS push).
19. **Offline.** Out of scope for v1.
20. **Backups & export.** Supabase daily backups (paid) or a weekly JSON export cron.
21. **Observability.** Agent runs table (tokens, cost, latency, validation errors) + Vercel logs; Sentry optional.
22. **Privacy.** Writing submissions are personal data; no third-party analytics beyond Vercel Analytics.

## 3. Assumptions used in this design
- One primary learner, multi-tenant-safe schema.
- Vietnamese UI, Korean content.
- Week 1 of study starts after Phase 1–3 of development (see plan); the app is usable for daily study from ~development week 3.
- Admin role = the same user (flag on profile) for content verification.
- Claude model routing: `claude-haiku-5-5` (cheap, high-volume), `claude-sonnet-5-5` (default), `claude-opus-5-5` (writing grading, plan generation, GKS).

## 4. Non-functional requirements
- p95 page load < 2 s on 4G; agent calls streamed or run async with status.
- All AI writes go through **schema validation → domain validation → persist**; failures logged in `agent_runs`, never silently stored.
- No service-role key in the browser. All Claude calls server-side only.
- Accessibility: keyboard navigable, Korean font rendering (Pretendard / Noto Sans KR).
