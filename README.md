# LexiPeak Practice Studio v2

Academic CBT Practice Studio for **HSGQG (NEC)**, **Chuyên Anh 10**, **Olympic 30/4**, and **IELTS Academic**, built with **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + Lucide React + Recharts + Firebase Auth & Firestore Enterprise**.

## Key Features

- **Academic Practice Studio UI**:
  - Multi-Exam Countdown Banner (`HSGQG (NEC)`, `Chuyên Anh 10`, `IELTS Academic`), Refreshable Motivational Quotes, and Interactive Monthly Study Calendar.
  - Live 5-Metric Progress Bar + 4-Category Progress Breakdown.
  - Sticky Filter Sidebar + 2-Column Exam Catalog with bespoke geometric SVG covers.
  - Featured Full Exam #1: **Đề Chọn ĐTQG An Giang 2026–2027 – Vòng 2** (`180 phút`, all **105 questions** across Listening Q1–35, Language in Use Q36–55, Reading Q56–105, and Writing Parts 1 & 2, complete with MP3 Audio, Full Bilingual Transcripts, Official Answer Keys, and Vietnamese Explanations).
- **Real Exam Mode (`Chế độ Thi Thật`) & Draggable 2-Side Split-Screen**:
  - Pre-Exam Mode Selector (`Chế độ Thi Thật` `HH:MM:SS` countdown with `< 15:00` amber / `< 05:00` red warnings, auto-submit at `00:00:00`, and real-exam audio play rules vs. `Chế độ Luyện Tập` with pause/resume, `-10s/+10s` seek, `0.85x/1.0x/1.15x` speed, and hints/outlines).
  - Tactile center vertical drag handle (`28%`–`72%`, double-click resets to `50/50`) + `40/60`, `50/50`, `60/40` presets saved to `localStorage`.
  - Server-side HSGQG grading (`/api/submissions`) for `mcq` (`acceptedAnswers`), `multi-select` (per-item credit), `input` (normalized variants), `error-correction` (order-insensitive `0.1 + 0.1` partial credit), and 4-criteria AI Writing evaluation.
- **4-Tier VIP Pricing & Real Vietcombank Dynamic VietQR (`/pricing`)**:
  - Compatibility Goal Selector, 4 plans (`Starter Free`, `VIP Sprint 30d`, `VIP Pro 90d`, `VIP Elite HSGQG 365d`), Feature Comparison Matrix, dynamic Vietcombank VietQR generator, and atomic VIP PIN activation.
- **Strict Security & Dual-Admin CMS (`/admin`)**:
  - Public catalog metadata in `/exams/{slug}`, server-only content/answers/scripts in `/exam_contents/{slug}`, and hardened `firestore.rules`.
  - Dual-admin access (`minhmuop2007@gmail.com` & `minht2007147@gmail.com`) with One-Click JSON Importer, Free/VIP Manager, MP3 Audio Uploader, User Plan Manager, and VIP PIN Generator.

## Local Development

```bash
bun install
bun run dev
```

## Production Build & Cloud Run Starter Tier Deployment

```bash
bun run typecheck
bun run build
gcloud alpha firebase security-rules release "cloud.firestore/<DATABASE_ID>" --source=firestore.rules --project="<PROJECT_ID>" --quiet
CLOUDSDK_CORE_INTERACTIVE_UX_STYLE=OFF gcloud alpha run deploy lexipeak-studio \
  --project="<PROJECT_ID>" \
  --source . --no-build --base-image=nodejs22 --run-upload \
  --region="<REGION>" --allow-unauthenticated \
  --max=1 --no-cpu-boost --labels=managed-by=antigravity --quiet
```
