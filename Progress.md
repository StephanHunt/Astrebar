# Progress.md — Astrebar Website Development Status

> **Last Updated:** 2026-12-22  
> **Runtime:** `node server.js` → `http://localhost:3000` (MySQL optional; currently running cleanly with local JSON fallback + live Discord Gateway auto-role listener)  
> **Project Guide:** See `agents.md` for architecture, theme tokens, design conventions, and rules.

---

## 1. Current Status Overview

The **Astrebar** web platform is **functional end-to-end** across all core pages, authentication/security flows, bilingual UI (EN/TH), Light/Dark theming, offline/404 handling, and the 75-exam Mock Test library.

---

## 2. Completed Features

### Core Pages & Navigation
- [x] **Home (`index.html`)**, **Mock Test (`mock-test.html`)**, **Practice (`practice.html`)**, **Resource (`resource.html`)**, **About (`about.html`)**, and **Auth (`auth.html`)** built in Notion-inspired light/dark editorial style (with `"About"` in top navbar and Home `"See how it works"` button routing to `about.html`).
- [x] **Zero-Flicker Soft Router (`router.js`):** Smooth client-side page transitions and logo clicks without reload flicker; page-specific skeletons render only during real async fetches.
- [x] **Minimal 404 & Offline / Server-Down Handling (`404.html`, `sw.js`, `router.js`):**
  - Redesigned minimal 404 layout (giant subtle `404` watermark, centered yellow Astrebar SVG mark, minimal navbar hiding `.nav-right` and `footer`, pill CTA button).
  - Service Worker (`sw.js`, cache `astrebar-offline-shell-v4`) intercepts failed document loads and serves cached `404.html` in `data-error-mode="down"` when the backend server is offline.
- [x] **Footer Cleanup:** Removed `Mock Test`, `Practice`, and `Resource` links from footer across all HTML pages per user preference.

### Authentication, Security & Account Management
- [x] **Email/Password Auth** (`POST /api/auth/register`, `POST /api/auth/login`, password change) + **TOTP 2FA** with QR code (`qrcode`).
- [x] **Discord OAuth2 + Auto-Join (`guilds.join`) + Auto-Role (`GUILD_MEMBER_ADD`):**
  - `auth.js` requests `identify guilds.join`.
  - `server.js` automatically adds authenticated Discord users to the configured Discord server via `PUT /api/v10/guilds/{guild_id}/members/{user_id}` with `roles: [DISCORD_AUTO_ROLE_ID]` (and assigns the role via `PUT .../roles/{role_id}` if already a member).
  - `server.js` runs a built-in WebSocket **Discord Gateway v10 listener** (`startDiscordAutoRoleGateway`, intents `GUILDS | GUILD_MEMBERS`) that assigns `DISCORD_AUTO_ROLE_ID` (`User` — `1573905028421394492`) to every non-bot user joining the Discord server via invite link or any source.
- [x] **Hybrid Phone OTP Verification (Discord DM + Gmail SMTP):**
  - Endpoints: `POST /api/user/phone/send-otp`, `POST /api/user/phone/verify-otp`, enforced server-side in `POST /api/user/profile`.
  - **Discord-linked accounts:** OTP delivered via Discord DM using dedicated bot (`Astrebar Security` via `DISCORD_OTP_BOT_TOKEN`).
  - **Email-registered accounts:** OTP delivered to real email inbox via Gmail SMTP (`nodemailer`).
  - UI clearly displays which channel (Discord DM or Email) will receive the OTP before and after sending.
- [x] **Account & Preferences Modal Polish & Selectable Service Branch Badges:**
  - Fixed double/overlapping scroll (`syncModalScrollLock()` body lock + `overscroll-behavior: contain` + `minmax(0, 1fr)` grid).
  - Changed **Upload Photo** button to Astrebar yellow (`btn-primary`).
  - Added selectable **Service Badges (`service_branch`)** with official branch emblem icons (`badges/army.webp`, `badges/navy.webp`, `badges/airforce.webp`, `badges/police.webp`) alongside the Admin badge (`Royal Thai Army` / `กองทัพบก`, `Royal Thai Navy` / `กองทัพเรือ`, `Royal Thai Air Force` / `กองทัพอากาศ`, `Royal Thai Police` / `สำนักงานตำรวจแห่งชาติ`), including a **one-time Astrebar-styled onboarding modal (`#branchOnboardingModal`)** shown strictly on the first login/sign-in of each account (`branch_onboarded`) plus anytime editing in Personal Information.

### Exam Library & Study Tools
- [x] **Original 75-Exam Mock Test Catalog Restored & Verified:**
  - `mock_tests_data.json` and `database.sql` contain all **75 original Police NCO & Cadet (CRMA, Naval, Air Force) exam PDFs** in `pdfs/`.
  - Verified `/api/mock-tests` returns 75 items and all 75/75 PDF files return HTTP `200 OK`.
- [x] **Mock Test Search, Status Filters, Bookmarks, Completion & Exam Mode (`mock-test.html`, `app.js`, `server.js`):**
  - Added instant search bar, status filter pills (`All`, `Not Done`, `Completed`, `Bookmarked`), progress strip (`X / 75`), per-card Bookmark/Completed toggles, and logged score badges.
  - Added **PDF Viewer Exam Mode** (split-screen Exam Countdown Timer, interactive A–D / ก–ง Digital Answer Sheet for 20/50/100/150 questions, and score logger).
  - Added Admin CRUD (`POST`/`PUT`/`DELETE /api/mock-tests`) with inline Edit & Delete buttons for admins persisting to both MySQL and `mock_tests_data.json`.
- [x] **Practice Hub, Mistake Bank, Focus Session Logging & Admin Lesson Manager (`practice.html`, `app.js`, `server.js`):**
  - Expanded built-in bilingual practice library to 4 core lessons (General Ability, Criminal Law, English Grammar, Thai & IT).
  - Added **Mistake Bank** tab that automatically captures missed questions for targeted retry and mastery removal, plus live quiz accuracy tracking.
  - Completed Focus Timer sessions now automatically persist via `POST /api/user/focus-session` (updating SQL `focus_sessions` + study progress & daily streak).
  - Added Admin-only `+ Add Lesson` modal and lesson deletion (`POST`/`DELETE /api/practice-lessons`).
- [x] **Branch-Tailored Resource Hub, Exam Countdown & Stage 2 Fitness Calculator (`resource.html`, `app.js`):**
  - Added 4-branch switcher (`police`, `army`, `navy`, `airforce`) auto-synced to user `service_branch`, customizable **Exam Countdown** per branch, branch-tailored 6-item checklists & formulas, and an interactive **Stage 2 Fitness Score Calculator** (0–100 score + per-station bars + Male/Female Police benchmarks and Cadet 5-station estimator).
- [x] **Personal Study Progress Dashboard & Forgot Password (`index.html`, `auth.js`, `server.js`):**
  - Added **Study Progress** overview section on Home and a dedicated **Study Progress** tab in Account & Preferences modal (with recent completed mocks, focus sessions, streak, and accuracy), synced via `POST /api/user/progress/get` and `POST /api/user/progress/sync` (SQL `user_study_progress` + local `.study_progress.json`).
  - Added 2-step **Forgot Password** flow in `#authModal` (`POST /api/auth/forgot-password/send` & `/reset`) using existing Gmail SMTP / Discord DM OTP delivery.

### Internationalization & Brand Assets
- [x] **Bilingual EN / TH (`i18n.js`):** 479 keys in 100% EN/TH parity.
- [x] **Light / Dark Theme (`styles.css`):** Full CSS token parity (`#F5F5F7` Light mode background with `#FFFFFF` elevated surfaces & `#191919` Dark mode) including smooth `.theme-transition`.
- [x] **Discord Bot Banners:** Avatar-safe 680×240 Astrebar-themed PNG banners created for Astrebar Bot & Astrebar Security in `Banner/`.

---

## 3. Environment & Integrations Checklist

> Secret values live exclusively in local `.env` (gitignored — **never commit**).

| Integration | Required `.env` Variables | Status |
| :--- | :--- | :--- |
| Discord OAuth2, Auto-Join & Auto-Role | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, `DISCORD_AUTO_ROLE_ID` | Gateway (`GUILD_MEMBERS`) verified; ensure `Astrebar Bot` role is above `User` (`1573905028421394492`) with `Manage Roles` enabled in Discord Server Settings |
| Dedicated OTP Bot (Discord DM) | `DISCORD_OTP_BOT_TOKEN` (`Astrebar Security`) | Configured & verified |
| Real Email OTP (Gmail SMTP) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Configured & verified via `nodemailer.verify()` |
| MySQL Database (Optional) | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Schema ready in `database.sql`; local server currently uses JSON fallback (`.users_data.json` & `mock_tests_data.json`) |

---

## 4. Notable Decisions & Reverted Experiments

- **Custom Astrebar-Rewritten PDFs (Reverted):** An earlier iteration generated custom Astrebar-branded PDFs to replace the third-party PDFs. The user reviewed the output and decided to **keep the original 75 exam PDFs instead**. All `pdfs/astrebar-*.pdf` files and generator scripts were removed, and `mock_tests_data.json` + `database.sql` were restored cleanly to the original 75 entries. **Do not regenerate or replace the original PDFs unless the user asks.**

---

## 5. Potential Next Steps (Backlog)

- [x] **Cloudflare Migration (Astro 7 + React Islands + Motion + Hono + D1 + R2) in `astrebar-web/`:**
  - Built full Cloudflare-native version in `astrebar-web/` using Astro 7 (`@astrojs/cloudflare@15`), React 19 Islands, `motion` (`LazyMotion` + `domAnimation`), Astro `<ClientRouter />` View Transitions, and Hono API (`/api/[...route].ts`).
  - Migrated schema + all 75 original exam papers to Cloudflare D1 (`migrations/0001_init.sql`, `0002_seed_mock_tests.sql`) and created HTTP Range-enabled R2 streaming endpoint (`/pdfs/[...key].ts`) + bulk upload script (`scripts/upload-pdfs-r2.mjs`).
  - Verified locally against workerd (`astro build` + `astro preview`): all 6 pages `200`, `/api/health` (`dbConnected: true`), 75 mock tests from D1, 4 bilingual practice lessons, R2 PDF `200` + `206` Range streaming, and Auth register/login.
- [x] **Deploy Live to Cloudflare Production (`https://astrebar.febre.workers.dev`):**
  - Provisioned production D1 database `astrebar-db` (`fb7e9bef-6c44-45b9-93f0-9a32877ffd30`, APAC) and applied both migrations (`0001_init.sql`, `0002_seed_mock_tests.sql` — 75 mock tests).
  - Deployed Astro 7 + React + Motion + Hono Worker live (14 ms startup, 198.38 KiB gzip) and verified all pages (`200 OK`), `/api/health` (`dbConnected: true`), 75 mock tests, and 4 bilingual practice lessons.
- [x] **PDF Storage Connected via GitHub Releases (`StephanHunt/Astrebar` `v2.0`, 31 Cadet PDFs):**
  - Migrated release from `v1.0` (75 PDFs) to `v2.0` (deleted 44 `police-exam-*` assets; kept 31 Cadet PDFs) and updated `GITHUB_PDF_BASE_URL` = `https://github.com/StephanHunt/Astrebar/releases/download/v2.0` in `astrebar-web/cloudflare.config.ts`.
  - Verified live `206 Partial Content` Range streaming, `Content-Type: application/pdf`, `Content-Disposition: inline`, and `%PDF-` header on `police-exam-01.pdf`, `navy-cadet-51.pdf` (38 MB), `navy-cadet-52.pdf` (36.7 MB), and `crma-cadet-62.pdf` (35.6 MB).
- [x] **Removed All Police NCO References & Upgraded to Armed Forces Prep Cadet Focus (2026-12-22):**
  - Removed all 44 `police-exam-*` NCO mock tests and NCO-only subjects (`General Ability`, `Law & Police Act`, `English`, `Thai & IT`) from D1 migration (`0003_remove_nco_and_add_answer_key.sql`), `0002_seed_mock_tests.sql`, `mock_tests_data.json`, and `database.sql` — leaving the **31 Cadet exam papers** (16 CRMA, 8 Naval, 7 Air Force).
  - Converted the `police` branch across badges, Resource Hub, Fitness Calculator, and About to **Armed Forces Prep — Police Branch / Royal Police Cadet Academy (เตรียมทหาร เหล่าตำรวจ / นรต.)**.
  - Replaced Practice Lesson 2 with **Physics & Mechanics Fundamentals / บทที่ 2: ฟิสิกส์และกลศาสตร์พื้นฐาน** (10 bilingual questions) and cleaned wording across Lessons 1 & 3.
- [x] **Admin Answer Key & Auto-Graded Answer Sheet PDF (2026-12-22):**
  - Added `answer_key` and `question_count` columns to `mock_tests` (`0001_init.sql`, `0003_remove_nco_and_add_answer_key.sql`) and admin-only `PUT /api/mock-tests/answer-key` endpoint in `astrebar-web/src/lib/api-app.ts` (`Cache-Control: no-cache` on `GET /api/mock-tests`).
  - Added Admin Answer Key modal in `MockTestCatalogIsland.tsx` supporting both interactive clickable bubbles (`A–D` / `ก–ง`) and bulk text paste (`ABCD...`, `กขคง...`, `1234...`, `1.A 2.ข`).
  - Updated `exportAnswerSheet` in `astrebar-web/src/lib/answer-sheet.ts` to auto-grade answers when a key exists (Green = correct, Red = wrong, Green outline ring = correct answer hint, Score header auto-filled, and legend summary bar), plus on-screen **Check Answers / ตรวจคำตอบ** grading in Exam Mode.
- [x] **Pistachio Green Theme Accent (`#93C572`) (2026-12-22):**
  - Updated Light and Dark mode design tokens (`--accent`, `--accent-hover`, `--accent-ink`, `--accent-tint`, `--accent-yellow-soft`, `--highlight-bg`, `--border-focus`, `--focus-ring`, `::selection`, `.error-page` glow, and Discord embed accent) across `astrebar-web/src/styles/astrebar.css`, `styles.css`, `api-app.ts`, and `server.js` to `#93C572`, while keeping semantic warning alerts distinct (`--warn-soft`, `--warn-ink`).
- [x] **Login & Session Security Hardening (`astrebar-web`, 2026-12-23):**
  - Added D1-backed HttpOnly `SameSite=Lax` sessions (`user_sessions` table storing SHA-256 token hashes only; `migrations/0004_auth_sessions_and_security.sql` + `0001_init.sql` + lazy `ensureSessionsTable` guard).
  - Hardened `astrebar-web/src/lib/api-app.ts` with Origin CSRF protection on mutating requests, `GET /api/auth/session`, `POST /api/auth/logout`, `POST /api/auth/logout-all`, login rate limiting (8 failed attempts → 5-min lockout), 2FA challenge brute-force cap (5 attempts), Discord OAuth2 server-side `state` cookie/D1 validation (`POST /api/auth/discord/init`), disabled legacy `POST /api/auth/discord` (`410`), and strict session/admin guards on all `/api/user/*`, `/api/mock-tests` write routes, and `/api/practice-lessons` write routes.
  - Fixed Discord profile preservation (only links by verified email, never overwrites custom avatars or non-empty names), revoked other sessions on password change and all sessions on password reset, and blocked enabling `/api/user/2fa` without verified TOTP setup.
  - Upgraded `NavbarAuthIsland.tsx` (plus `store.ts`, `i18n.ts`, `astrebar.css`, `MockTestCatalogIsland.tsx`, `PracticeHubIsland.tsx`, `focus-timer.ts`) with server session hydration, cross-tab logout sync, inline form errors, show/hide password toggle, confirm password, Escape close, "Sign out other devices", Discord `return_to` handling, and 15 new bilingual EN/TH keys (519/519 parity).
  - Verified with `npm run build` (5.71s, exit 0) and 12/12 end-to-end checks against local `astro preview` (`workerd` + D1).
  - **Deploy note:** Run `npx cf d1 migrations apply fb7e9bef-6c44-45b9-93f0-9a32877ffd30` (or apply `0004_auth_sessions_and_security.sql` remotely) and `npm run deploy` inside `astrebar-web/` when ready to push live.
- [x] **Multi-Device Responsive Layout & Mobile Slide-Out Drawer (2026-12-25, refined 2026-12-28):**
  - Added clean mobile/portrait-tablet (`≤ 768px`) single-row top navbar (`[≡]` bordered hamburger button + compact Astrebar logo + wordmark with `aria-label="Astrebar"` on the left; `Log in` button removed on mobile since it's in the drawer, keeping only the compact avatar pill when logged in) and left slide-out drawer with a non-clickable `MENU` header (`<div>`), close (`✕`) button, 5 navigation links with Pistachio Green (`#93C572`) active bar, EN/TH language & Light/Dark theme toggles, and pinned footer CTAs (side-by-side 2-column `Log in` / `Join for free` row via `.mobile-drawer-auth-row`, or user summary + `Account & Preferences` + `Log out`).
  - Removed the `Your Account` callout card from the bottom of the Home page (`index.astro`, `index.html`) and updated the Home skeleton row count to 3 (`router.js`).
  - Removed conflicting `.nav-*` wrapping rules in `astrebar-web/src/styles/motion-perf.css` (`@media (max-width: 820px)`) so the single-row mobile navbar stays consistent across both `astrebar-web/` (`MobileNavDrawerIsland.tsx`, `BaseLayout.astro`, `astrebar.css`) and the root vanilla site (all 6 HTML pages, `auth.js`, `styles.css`).
- [x] **3D Uniform Atelier Page (`/uniform` & `uniform.html`, 2026-12-28):**
  - Added interactive **Uniform** (`เครื่องแบบ`) 3D studio showcase powered by Three.js (strictly client-only dynamic import so `0` bytes enter the Cloudflare Worker SSR bundle) across both `astrebar-web/` (`uniform.astro`, `UniformStudioIsland.tsx`, `uniform-scene.ts`, `uniform-presets.ts`) and root vanilla site (`uniform.html`, `uniform-studio.js` via `esm.sh`).
  - Calibrated all **15 uniform presets** (`5 branches × 3 dress styles`) to real-world Thai cadet uniform regulations: **AFAPS Prep** (white fold-collar shirt + khaki-green trousers + grey peaked cap; white dress; white/black full dress), **CRMA Army** (khaki-green lapel dress; white dress; Royal Guard red wool tunic with black velvet collar/cuffs + white spiked helmet & black plume), **RTNA Navy** (khaki fold-collar shirt + khaki cap with gold chinstrap; white dress with white shoes; full dress), **NKRAFA Air Force** (grey lapel dress; white dress; Royal Guard blue tunic + plumed helmet with light-blue plume), and **RPCA Police** (khaki/white/ceremonial dress with signature crimson-silver shoulder boards & silver buttons/trim).
  - Added per-uniform photorealistic **`.glb` manifest loading pipeline** (`/models/uniforms/manifest.json` + authoring guide `models/uniforms/README.md`) with **Draco + KTX2 + Meshopt** decoders, live download progress bar, automatic bounding-box scaling/grounding (`1.78 m`), optional `Cap` node toggle, 3D nameplate & Year 1–4 rank `anchors` overlays, CC-BY `credit` badge, and graceful fallback to the regulation mannequin when no `.glb` is registered.
  - Added `Uniform` to desktop navbar & mobile drawer everywhere and synced 56 EN/TH keys (`i18n.ts` / `i18n.js` 100% parity).
- [x] **Mobile Account & Preferences Sheet Redesign & Unselect Service Badge (2026-12-28):**
  - Upgraded the Account & Preferences modal on mobile (`≤ 768px`) to a bottom sheet with a grab handle, 4-column segmented icon tabs with short EN/TH labels (`acc.tab*Short`), 2×2 tactile service badge tiles, 16px touch-friendly inputs, full-width primary submit/OTP actions, 2×2 Study Progress stat cards (with Mistakes count), and visual Language/Theme selector cards in Settings.
  - Added unselect / clear service badge support (`Clear badge` / `ล้างป้าย` button via `.branch-clear-btn` + tap-selected-badge-again toggle + `aria-pressed`) across both `astrebar-web/` (`NavbarAuthIsland.tsx`, `astrebar.css`, `i18n.ts`) and root vanilla site (`auth.js`, `styles.css`, `i18n.js`), and removed conflicting `!important` Account modal overrides from `motion-perf.css`.
  - Refined responsive breakpoints (`960px`, `860px`, `820px`, `768px`, `480px`) across Home, Mock Test (scrollable pill filters, responsive PDF Viewer Exam Mode split layout), Practice (desktop `470px` stage lock preserved; mobile auto-height), Resource, About, Account modal, and 404 page; replaced hidden brand/login mobile overrides and added `overflow-x: clip` to prevent horizontal overflow while keeping sticky elements working.
  - Static checks verified (EN/TH parity, balanced CSS braces, HTML hooks, `store.ts` exports); run `npm run build` in `astrebar-web/` and visual browser QA when Node.js/Chrome DevTools are available.
- [ ] **Optional Production Secrets:** Upload production secrets (`DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN`, `DISCORD_OTP_BOT_TOKEN`, `DISCORD_GUILD_ID`, `DISCORD_AUTO_ROLE_ID`, `RESEND_API_KEY`) + add `https://astrebar.febre.workers.dev/` to Discord OAuth2 Redirect URIs if Discord login / Email OTP is needed on prod.
- [ ] **Remove Unused Local Folders (Optional):** Clean up `Example pdf/` or duplicate Thai-named PDFs in `pdfs/` only if explicitly requested by the user.
