# AGENTS.md — Astrebar Project Guide for AI Agents

> Read this file before making changes to the **Astrebar** codebase. Also read `Progress.md` to understand the current development state and completed work.

---

## 1. Project Concept & Identity

**Astrebar** is a focused, distraction-free web platform for Thai uniformed-service exam preparation — specifically **Armed Forces Academies Preparatory School (เตรียมทหาร: จปร. / นายเรือ / นายเรืออากาศ / นายร้อยตำรวจ นรต.)**.

- **Primary audience:** Thai & English-speaking exam candidates preparing for timed written exams.
- **Core features:**
  - **Mock Test Archive (`mock-test.html`):** Browse, filter by subject, search, and open/download 75 exam PDFs (`pdfs/`) with an integrated Focus Timer.
  - **Practice Hub (`practice.html`):** Guided topic lessons, interactive quizzes, and study checklists.
  - **Resource Hub (`resource.html`):** Curated study references, schedules, and preparation materials.
  - **About Page (`about.html`):** Platform overview, 4-step study workflow, covered uniformed branches, and team/credits.
  - **Account & Auth System (`auth.html`, `auth.js`, `server.js`):** Email/Password + Discord OAuth2 (with automatic Discord server join via `guilds.join` + automatic Discord role assignment via Gateway `GUILD_MEMBER_ADD` and OAuth2 join), TOTP 2FA (QR code), Hybrid Phone OTP verification (Discord DM + Gmail SMTP), and Account & Preferences modal.

---

## 2. Visual Theme, Concept & Design Style

Astrebar follows a **Notion-inspired editorial minimalism** paired with a crisp **Astrebar Pistachio Green (`#93C572`)** brand accent.

### Color System (`styles.css`)
| Role | Light Mode (`:root`) | Dark Mode (`[data-theme="dark"]`) |
| :--- | :--- | :--- |
| Page Background (`--bg`) | `#F5F5F7` | `#191919` |
| Surface / Card (`--surface`) | `#FFFFFF` | `#202020` |
| Subtle Surface (`--surface-subtle`) | `#ECECEF` | `#252525` |
| Hover / Active | `#E4E4E9` / `#DCDCE2` | `#2C2C2C` / `#373737` |
| Primary Text (`--text`) | `#37352F` | `rgba(255, 255, 255, 0.86)` |
| Muted Text (`--text-muted`) | `rgba(55, 53, 47, 0.65)` | `rgba(255, 255, 255, 0.55)` |
| Hairline Border (`--border`) | `#E2E2E7` | `#2F2F2F` |
| **Brand Accent (`--accent`)** | **`#93C572`** (hover `#80B65E`) | **`#93C572`** (hover `#A4D086`) |
| Text Highlight (`--highlight-bg`) | `#D7EBCA` (soft badge `#E3F0D8`) | `#2B3B24` |
| Text on Accent (`--on-accent`) | `#1F1D1A` | `#1F1D1A` |
| Semantic Green / Red | `#448361` / `#D44C47` | `#4DAB9A` / `#FF7369` |

### Typography & Aesthetic Rules
- **Font stack:** `'Inter', 'Noto Sans Thai', ui-sans-serif, system-ui, sans-serif`.
- **Spacing & Geometry:** Clean hairline borders (`1px solid var(--border)`), crisp low radii (`--radius-sm: 4px`, `--radius-md: 6px`), restrained subtle elevation (`--shadow-sm` / `--shadow-md`).
- **Avoid:** Heavy gradients, neon/glassmorphism clutter, oversized cards, unnecessary animations, or generic SaaS marketing tropes. Keep everything calm, legible, and study-focused.
- **Brand Mark:** Four vertical pillars above a four-point star (`logo.svg`, `logo-transparent.png`, `favicon.png`).

### Key UI / UX Conventions (Do Not Regress)
1. **Minimal Footer:** Footer must NOT contain `Mock Test`, `Practice`, or `Resource` navigation links (explicitly removed by the user).
2. **Account & Preferences Modal:**
   - **Upload Photo** button uses the primary Astrebar yellow style (`btn-primary`).
   - **Service Badges (`service_branch`):** Users are prompted once on the first login/sign-in of each account (`branch_onboarded`) with an Astrebar-styled modal (`#branchOnboardingModal`) — and can change anytime in `Personal Information` — to choose one of 4 uniformed service badges (`army`, `navy`, `airforce`, `police`), shown in `.user-pill`, `#userDropdown`, and `#profileIdentityBadges` alongside `.badge-admin` if applicable.
   - Background scroll is locked via `syncModalScrollLock()` (`modal-open` class with scrollbar compensation) so there is never double/overlapping scrolling.
   - Phone Number changes require Hybrid OTP verification with an explicit UI indicator telling the user which delivery channel (Discord DM or Email) will receive the code.
3. **Zero-Flicker Soft Navigation (`router.js`):**
   - Clicking the Astrebar logo or switching pages performs smooth client-side swaps without full-page flicker.
   - Page-specific skeleton loaders appear **only** during real async loading — never artificial fixed delays.
4. **Minimal 404 & Offline / Server-Down Page (`404.html`, `sw.js`, `router.js`):**
   - Full-viewport giant subtle `404` watermark, centered yellow Astrebar SVG mark, concise title + 2-line subtitle, pill `Back to homepage` CTA button.
   - Minimal top navbar showing only `Astrebar`, `Mock Test`, `Practice`, `Resource` (`.nav-right` and `footer` hidden).
   - Service Worker (`sw.js`, cache `astrebar-offline-shell-v4`) serves cached `404.html` patched with `data-error-mode="down"` when the server is unreachable.
5. **Button Symmetry & Zero Position Shift (Global Rule):**
   - Never shift the horizontal OR vertical position of any button across any page when toggling states, switching questions/lessons, showing explanations, or switching languages.
   - Use fixed-height content stages (e.g., `.practice-question-body` with locked `height: 470px` and `#explanationBox` rendered below `.workspace-nav`) and `.btn-slot-hidden` (`visibility: hidden; pointer-events: none;`) instead of `display: none` so buttons keep their original compact style and never jump.

---

## 3. Codebase Architecture & Tech Stack

Astrebar is intentionally a **zero-build, zero-framework vanilla web application**.

- **Frontend:** Pure HTML5, CSS3 (`styles.css`), Vanilla JavaScript (ES6+, no bundler, no React/Vue/Tailwind).
- **Backend:** Pure Node.js CommonJS built-in `http` server (`server.js`, no Express).
- **Installed npm dependencies (`package.json`):**
  - `mysql2` — optional MySQL connection pool (`database.sql`).
  - `nodemailer` — Gmail SMTP delivery for Hybrid Phone OTP.
  - `qrcode` — QR code generation for TOTP 2FA setup.
- **Data Storage Strategy (Hybrid MySQL + JSON Fallback):**
  - If MySQL is reachable (`DB_*` env vars), `server.js` uses MySQL (`database.sql`).
  - If MySQL is offline, `server.js` automatically falls back to local JSON files:
    - `.users_data.json` (gitignored user records & auth state)
    - `mock_tests_data.json` (75 mock test catalog entries pointing to `./pdfs/...`)

### File Map
| File / Folder | Purpose |
| :--- | :--- |
| `server.js` | Node.js HTTP server, static file serving, `.env` loader, MySQL/JSON fallback, Discord Gateway auto-role listener, all `/api/*` routes |
| `database.sql` | MySQL schema (`users`, `mock_tests`, `focus_sessions`, `user_checklist_progress`) + 75 mock test seed rows |
| `index.html` | Landing / Home page |
| `mock-test.html` | Mock Test catalog, filters, search, PDF launcher & Focus Timer |
| `practice.html` | Practice lessons, interactive quizzes & checklists |
| `resource.html` | Study resources & exam guides |
| `about.html` | About Astrebar, how it works, covered branches & team credits |
| `auth.html` | Sign-in / Register / Discord OAuth2 callback & 2FA verification page |
| `404.html` | Minimal 404 / Offline / Server-down page |
| `styles.css` | Global design tokens (Light & Dark), components, modals, responsive layout |
| `app.js` | Main client UI logic (Mock Tests, Practice, Focus Timer, theme toggle, modal behavior) |
| `auth.js` | Client auth flows, Discord OAuth2 (`identify guilds.join`), Account & Preferences modal, Hybrid Phone OTP UI, 2FA UI |
| `i18n.js` | Bilingual dictionary (`en` & `th`) with 100% key parity (`data-i18n`, `data-i18n-html`, `data-i18n-placeholder`) |
| `router.js` | Soft client-side page router, zero-flicker navigation, real skeleton states, client-side error/404 view |
| `notify.js` | Toast notification system |
| `sw.js` | Service Worker for offline / server-down fallback shell |
| `mock_tests_data.json` | JSON catalog for all 75 mock test PDFs |
| `badges/` | Official uniformed-service emblem WebP icons (`army.webp`, `navy.webp`, `airforce.webp`, `police.webp`) |
| `pdfs/` | Original Armed Forces Prep Cadet exam PDFs (31 papers via GitHub Releases) |

### Backend API Endpoints (`server.js`)
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/2fa/verify-login`, `POST /api/auth/discord`, `POST /api/auth/discord/token`
- **User & Security:** `POST /api/user/me`, `POST /api/user/profile`, `POST /api/user/change-password`, `POST /api/user/settings`, `POST /api/user/phone/send-otp`, `POST /api/user/phone/verify-otp`, `POST /api/user/2fa/setup`, `POST /api/user/2fa/verify-setup`, `POST /api/user/2fa`, `POST /api/user/2fa/disable`
- **Content & Health:** `GET /api/mock-tests`, `POST /api/mock-tests`, `GET /api/practice-lessons`, `GET /api/health`

---

## 4. Coding Rules & Guidelines for AI Agents

1. **Stay Vanilla:** Do not introduce frameworks, build steps, TypeScript, or CSS preprocessors unless the user explicitly asks for them.
2. **Maintain Light + Dark Mode:** Always use CSS custom properties from `styles.css` — never hardcode light-only hex colors that break `[data-theme="dark"]`.
3. **Maintain EN / TH Parity:** Every new user-facing string must be added to both `en` and `th` objects in `i18n.js`. Verify key parity after edits.
4. **Protect Secrets:** NEVER read, echo, commit, or hardcode values from `.env` or `.users_data.json`. Both must remain listed in `.gitignore`.
5. **Respect Exam Archive Preference:** The user explicitly prefers keeping the **original 75 exam PDFs** in `pdfs/`, `mock_tests_data.json`, and `database.sql`. Do not replace or delete them unless explicitly requested.
6. **OS / Shell Context:** Workspace runs on **Windows PowerShell 5.1** — chain commands with `;` (not `&&`). Start the server with `node server.js` (`http://localhost:3000`).
7. **Keep `Progress.md` Fresh:** Whenever a significant feature, bugfix, or architectural decision is completed, update `Progress.md` concisely so the next agent has accurate context.
