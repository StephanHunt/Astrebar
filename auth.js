const DISCORD_CLIENT_ID = "1573746529884311582";
const AUTH_API_ENDPOINT = "/api/auth/discord";
const STORAGE_KEY = "astrebar_user";
const THEME_STORAGE_KEY = "astrebar_theme";
const LOGOUT_GUARD_KEY = "astrebar_logged_out";

let currentTheme = localStorage.getItem(THEME_STORAGE_KEY) || "system";
let systemThemeMediaQuery = null;

function applyTheme(theme, animate = false) {
  currentTheme = theme;
  localStorage.setItem(THEME_STORAGE_KEY, theme);

  let effectiveTheme = theme;
  if (theme === "system") {
    effectiveTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  if (animate) {
    document.documentElement.classList.add("theme-transition");
  }

  if (effectiveTheme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    document.documentElement.style.colorScheme = "dark";
  } else {
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.style.colorScheme = "light";
  }

  if (animate) {
    setTimeout(() => {
      document.documentElement.classList.remove("theme-transition");
    }, 250);
  }

  updateThemeUI();
}

function handleSystemThemeChange(e) {
  if (currentTheme === "system") {
    applyTheme("system");
  }
}

function initTheme() {
  systemThemeMediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  if (systemThemeMediaQuery.addEventListener) {
    systemThemeMediaQuery.addEventListener("change", handleSystemThemeChange);
  } else if (systemThemeMediaQuery.addListener) {
    systemThemeMediaQuery.addListener(handleSystemThemeChange);
  }

  const saved = localStorage.getItem(THEME_STORAGE_KEY) || "system";
  applyTheme(saved);
}

function toggleQuickTheme() {
  const isCurrentlyDark = document.documentElement.getAttribute("data-theme") === "dark";
  const newTheme = isCurrentlyDark ? "light" : "dark";
  applyTheme(newTheme, true);

  const user = getCurrentUser();
  if (user) {
    user.theme = newTheme;
    setCurrentUser(user);
    saveUserSettings({ theme: newTheme });
  }
}

function updateThemeUI() {
  const toggleBtn = document.getElementById("headerThemeToggle");
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  if (toggleBtn) {
    toggleBtn.innerHTML = isDark
      ? `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>`
      : `<svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
    toggleBtn.title = isDark ? (typeof t === "function" ? t("theme.toLight") : "Switch to Light Mode") : (typeof t === "function" ? t("theme.toDark") : "Switch to Dark Mode");
  }

  document.querySelectorAll(".theme-option-card").forEach(card => {
    const cardTheme = card.getAttribute("data-theme-val");
    if (cardTheme === currentTheme) {
      card.classList.add("active");
    } else {
      card.classList.remove("active");
    }
  });
  if (typeof renderMobileNavDrawer === "function") renderMobileNavDrawer();
}

initTheme();

function parseJwt(token) {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

const SERVICE_BRANCH_KEYS = ["army", "navy", "airforce", "police"];
const BRANCH_MODAL_PROMPT_KEY = "astrebar_prompt_branch_modal";
const ONBOARDED_ACCOUNTS_KEY = "astrebar_onboarded_accounts";
let pendingOnboardingBranch = "";
let pendingProfileBranch = null;
let branchModalOnDone = null;

function getAccountOnboardKey(user) {
  if (!user) return "";
  if (user.discord_id) return `discord:${user.discord_id}`;
  if (user.email) return `email:${String(user.email).trim().toLowerCase()}`;
  if (user.id) return `id:${user.id}`;
  return "";
}

function isAccountMarkedOnboardedLocal(user) {
  const key = getAccountOnboardKey(user);
  if (!key) return false;
  try {
    const map = JSON.parse(localStorage.getItem(ONBOARDED_ACCOUNTS_KEY) || "{}");
    return Boolean(map && map[key]);
  } catch {
    return false;
  }
}

function markAccountOnboardedLocal(user) {
  const key = getAccountOnboardKey(user);
  if (!key) return;
  try {
    const map = JSON.parse(localStorage.getItem(ONBOARDED_ACCOUNTS_KEY) || "{}") || {};
    map[key] = true;
    localStorage.setItem(ONBOARDED_ACCOUNTS_KEY, JSON.stringify(map));
  } catch {}
}

function normalizeUserBranch(val) {
  const v = String(val || "").trim().toLowerCase();
  return SERVICE_BRANCH_KEYS.includes(v) ? v : "";
}

function getUserBranchBadgeMarkup(user, extraClass = "") {
  const branch = normalizeUserBranch(user && user.service_branch);
  if (!branch) return "";
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const cls = ["badge", "badge-branch", `badge-branch-${branch}`, extraClass].filter(Boolean).join(" ");
  return `<span class="${cls}"><img src="/badges/${branch}.webp" alt="" class="badge-branch-icon" decoding="async"><span class="badge-branch-label">${_t(`badge.${branch}`)}</span></span>`;
}

function isAdminUser(user = getCurrentUser()) {
  return Boolean(user && user.role === "admin");
}

function setCurrentUser(userObj) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(userObj));
  try { sessionStorage.removeItem(LOGOUT_GUARD_KEY); } catch (e) {}
  renderAuthNavbar();
  if (typeof renderMockTests === "function") renderMockTests();
  if (typeof updateAdminUI === "function") updateAdminUI();
  if (typeof syncStudyProgressFromServer === "function") syncStudyProgressFromServer();
  if (typeof renderHomeStudyDashboard === "function") renderHomeStudyDashboard();
  if (typeof syncResourceBranchWithUser === "function") syncResourceBranchWithUser();
}

function isLogoutGuardActive() {
  try {
    return !getCurrentUser() && sessionStorage.getItem(LOGOUT_GUARD_KEY) === "1";
  } catch (e) {
    return false;
  }
}

function syncLoggedOutUI() {
  activeTwoFaRawSecret = "";
  pendingLoginChallengeToken = "";
  window.__pendingPdfAction = null;

  closeSettingsModal();
  if (typeof closeViewerModal === "function") closeViewerModal();
  if (typeof closeAddPdfModal === "function") closeAddPdfModal();
  renderAuthNavbar();
  if (typeof renderMockTests === "function") renderMockTests();
  if (typeof updateAdminUI === "function") updateAdminUI();
}

function armLogoutBackGuard() {
  if (!isLogoutGuardActive()) return;
  try {
    history.replaceState({ loggedOutGuard: true }, "", window.location.href);
    history.pushState({ loggedOutGuard: true }, "", window.location.href);
  } catch (e) {}
}

function initLogoutBackGuard() {
  if (isLogoutGuardActive()) {
    armLogoutBackGuard();
  }

  window.addEventListener("popstate", () => {
    if (!isLogoutGuardActive()) return;
    try {
      history.pushState({ loggedOutGuard: true }, "", window.location.href);
    } catch (e) {}
    syncLoggedOutUI();
  });

  window.addEventListener("pageshow", (event) => {
    if (!getCurrentUser()) {
      syncLoggedOutUI();
      if (event.persisted && isLogoutGuardActive()) {
        window.location.replace("index.html");
      }
    }
  });

  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY && !e.newValue) {
      try { sessionStorage.setItem(LOGOUT_GUARD_KEY, "1"); } catch (err) {}
      syncLoggedOutUI();
      armLogoutBackGuard();
    }
  });
}

function signOutUser() {
  localStorage.removeItem(STORAGE_KEY);
  try { sessionStorage.setItem(LOGOUT_GUARD_KEY, "1"); } catch (e) {}
  syncLoggedOutUI();
  window.location.replace("index.html");
}

async function syncCurrentUserFromServer() {
  const user = getCurrentUser();
  if (!user || (!user.email && !user.discord_id)) {
    if (typeof updateAdminUI === "function") updateAdminUI();
    return;
  }
  try {
    const res = await fetch("/api/user/me", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email || "", discord_id: user.discord_id || "" })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.user) {
        const merged = { ...user, ...data.user };
        const navChanged =
          merged.full_name !== user.full_name ||
          merged.avatar_url !== user.avatar_url ||
          merged.email !== user.email ||
          merged.role !== user.role ||
          merged.service_branch !== user.service_branch;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        if (navChanged) renderAuthNavbar();
        if (typeof updateAdminUI === "function") updateAdminUI();
      }
    }
  } catch (e) {}
}

async function signInWithDiscord() {
  if (!DISCORD_CLIENT_ID) return;
  sessionStorage.setItem("discord_return_to", window.location.href);
  const redirectUri = encodeURIComponent(window.location.origin + "/");
  const discordAuthUrl = `https://discord.com/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&response_type=code&redirect_uri=${redirectUri}&scope=identify%20guilds.join`;
  window.location.href = discordAuthUrl;
}

async function checkDiscordOAuthCallback() {
  const urlParams = new URLSearchParams(window.location.search);
  const code = urlParams.get("code");
  if (code) {
    const cleanUrl = window.location.origin + window.location.pathname;
    history.replaceState(null, document.title, cleanUrl);
    try {
      const res = await fetch("/api/auth/discord/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          redirect_uri: window.location.origin + "/"
        })
      });
      const data = await res.json();
      if (data.success && data.requires_2fa && data.challenge_token) {
        show2FALoginChallenge(data.challenge_token, data.email);
        return;
      }
      if (data.success && data.user) {
        setCurrentUser(data.user);
        if (data.user.language && typeof applyLanguage === "function") applyLanguage(data.user.language);
        if (data.user.theme) applyTheme(data.user.theme);
        closeAuthModal(false);
        const returnTo = sessionStorage.getItem("discord_return_to");
        sessionStorage.removeItem("discord_return_to");
        if (returnTo && returnTo !== window.location.href) {
          if (shouldPromptBranchModal(data.user)) {
            try { sessionStorage.setItem(BRANCH_MODAL_PROMPT_KEY, "1"); } catch (e) {}
          }
          window.location.href = returnTo;
          return;
        }
        maybePromptBranchBadgeModal(data.user);
        return;
      }
    } catch (err) {
      console.error("Error exchanging Discord code:", err);
    }
  }

  if (window.location.hash && window.location.hash.includes("access_token=")) {
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const accessToken = params.get("access_token");
    if (accessToken) {
      history.replaceState(null, document.title, window.location.origin + window.location.pathname);
      try {
        const userRes = await fetch("https://discord.com/api/users/@me", {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        if (userRes.ok) {
          const profile = await userRes.json();
          const avatarUrl = profile.avatar
            ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png`
            : `https://cdn.discordapp.com/embed/avatars/${parseInt(profile.discriminator || "0") % 5}.png`;

          const discordUser = {
            discord_id: profile.id,
            email: profile.email || `${profile.username}@discord.gg`,
            full_name: profile.global_name || profile.username,
            avatar_url: avatarUrl,
            phone_number: "",
            two_factor_enabled: Boolean(profile.mfa_enabled),
            language: "en",
            theme: currentTheme,
            preferences: { examReminders: true, timerChime: true, autoSave: true }
          };

          const res = await fetch("/api/auth/discord", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(discordUser)
          });
          const data = await res.json();
          const resolvedDiscordUser = data.user || discordUser;
          setCurrentUser(resolvedDiscordUser);
          closeAuthModal();

          const returnTo = sessionStorage.getItem("discord_return_to");
          sessionStorage.removeItem("discord_return_to");
          if (returnTo && returnTo !== window.location.href) {
            if (shouldPromptBranchModal(resolvedDiscordUser)) {
              try { sessionStorage.setItem(BRANCH_MODAL_PROMPT_KEY, "1"); } catch (e) {}
            }
            window.location.href = returnTo;
            return;
          }
          maybePromptBranchBadgeModal(resolvedDiscordUser);
        }
      } catch (err) {
        console.error("Error processing Discord OAuth callback:", err);
      }
    }
  }
}

let isSignUpMode = false;
let isForgotPwdMode = false;
let forgotPwdOtpSent = false;
let forgotPwdEmail = "";
let currentAuthNoticeKey = "";
let pendingLoginChallengeToken = "";

function runPendingPdfAction() {
  const pending = window.__pendingPdfAction;
  if (!pending) return;
  window.__pendingPdfAction = null;
  if (pending.type === "preview" && typeof previewPdf === "function") {
    previewPdf(pending.index);
  } else if (pending.type === "download" && typeof downloadPdf === "function") {
    downloadPdf(pending.index);
  }
}

function injectAuthModal() {
  if (document.getElementById("authModal")) return;

  const modalHTML = `
    <div class="modal-backdrop" id="authModal" onclick="if(event.target===this) closeAuthModal()">
      <div class="modal-box auth-modal-box">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:8px; font-weight:700;">
            <svg width="18" height="26" viewBox="0 0 336 498" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
              <rect x="0" y="0" width="72" height="291" rx="23" fill="var(--text)" />
              <path d="M 124 0 L 143 0 L 144 1 L 146 1 L 150 4 L 151 4 L 156 9 L 158 13 L 158 15 L 159 16 L 159 20 L 160 21 L 160 159 L 155 167 L 155 169 L 146 186 L 146 188 L 140 199 L 140 201 L 134 212 L 134 214 L 125 231 L 125 233 L 119 244 L 119 246 L 109 266 L 104 272 L 104 273 L 95 282 L 93 282 L 91 280 L 89 276 L 89 274 L 88 273 L 88 17 L 89 16 L 89 14 L 91 10 L 98 3 L 104 0 L 124 0 Z" fill="var(--text)" />
              <path d="M 211 0 L 231 0 L 237 3 L 244 10 L 246 14 L 246 16 L 247 17 L 247 273 L 246 274 L 246 276 L 244 280 L 242 282 L 240 282 L 231 273 L 231 272 L 226 266 L 216 246 L 216 244 L 210 233 L 210 231 L 201 214 L 201 212 L 195 201 L 195 199 L 189 188 L 189 186 L 180 169 L 180 167 L 175 159 L 175 21 L 176 20 L 176 16 L 177 15 L 177 13 L 179 9 L 184 4 L 185 4 L 189 1 L 191 1 L 192 0 L 211 0 Z" fill="var(--text)" />
              <rect x="263" y="0" width="72" height="291" rx="23" fill="var(--text)" />
              <path d="M 167 193 L 170 193 L 174 195 L 176 197 L 181 207 L 181 209 L 190 226 L 190 228 L 195 237 L 195 239 L 203 254 L 203 256 L 214 278 L 225 291 L 226 291 L 231 296 L 232 296 L 237 300 L 247 305 L 249 305 L 266 314 L 268 314 L 279 320 L 281 320 L 292 326 L 294 326 L 311 335 L 313 335 L 315 337 L 316 337 L 319 341 L 319 349 L 315 354 L 303 360 L 301 360 L 284 369 L 282 369 L 271 375 L 269 375 L 256 382 L 254 382 L 236 391 L 234 393 L 230 395 L 217 408 L 217 409 L 213 414 L 206 428 L 206 430 L 197 447 L 197 449 L 192 458 L 192 460 L 184 475 L 184 477 L 176 493 L 171 497 L 164 497 L 159 494 L 153 482 L 153 480 L 144 463 L 144 461 L 139 452 L 139 450 L 131 435 L 131 433 L 121 413 L 116 407 L 116 406 L 107 397 L 106 397 L 102 393 L 99 392 L 97 390 L 89 386 L 87 386 L 70 377 L 68 377 L 40 363 L 38 363 L 25 356 L 21 355 L 19 353 L 18 353 L 15 347 L 15 343 L 16 342 L 16 340 L 20 336 L 28 332 L 30 332 L 58 318 L 60 318 L 75 310 L 77 310 L 90 303 L 92 303 L 96 301 L 98 299 L 101 298 L 104 295 L 105 295 L 117 283 L 117 282 L 120 279 L 121 276 L 123 274 L 125 270 L 125 268 L 134 251 L 134 249 L 140 238 L 140 236 L 156 204 L 156 202 L 158 198 L 162 194 L 167 193 Z" fill="var(--text)" />
            </svg>
            <span>Astrebar</span>
          </div>
          <button type="button" class="btn btn-ghost modal-close-btn" onclick="closeAuthModal()" aria-label="Close" style="font-size:16px;">✕</button>
        </div>

        <h2 id="authTitle" style="font-size:24px; font-weight:800; letter-spacing:-0.02em; margin-bottom:6px;">
          Welcome back.
        </h2>
        <p id="authDesc" style="font-size:14px; color:var(--text-muted); margin-bottom:18px;">
          Sign in to save your mock test progress and study checklist.
        </p>

        <div class="auth-notice" id="authNotice">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          <span id="authNoticeText"></span>
        </div>

        <div id="authMainSection">
          <form id="basicAuthForm" onsubmit="submitBasicAuth(event)">
            <div class="auth-form-group" id="nameGroup" style="display:none;">
              <input type="text" id="authName" class="auth-input" placeholder="Full Name" data-i18n-placeholder="auth.fullNamePh">
            </div>
            <div class="auth-form-group">
              <input type="email" id="authEmail" class="auth-input" placeholder="Email address" data-i18n-placeholder="auth.emailPh" required>
            </div>
            <div class="auth-form-group">
              <input type="password" id="authPassword" class="auth-input" placeholder="Password" data-i18n-placeholder="auth.passwordPh" required>
            </div>
            <div class="auth-forgot-row" id="authForgotRow">
              <button type="button" class="auth-link-btn" onclick="openForgotPasswordStep()" data-i18n="auth.forgotLink">Forgot password?</button>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; margin-top:8px;" id="authSubmitBtn">Sign In</button>
          </form>

          <div class="auth-toggle">
            <span id="authToggleText" onclick="toggleAuthMode()">Don't have an account? Sign up</span>
          </div>

          <div class="auth-divider" data-i18n="auth.or">OR</div>

          <button type="button" class="btn btn-discord" onclick="signInWithDiscord()">
            <svg viewBox="0 0 127.14 96.36">
              <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,45.91,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,45.91,96.12,53,91.08,65.69,84.69,65.69Z"/>
            </svg>
            <span data-i18n="auth.discordBtn">Continue with Discord</span>
          </button>
        </div>

        <div id="forgotPwdSection" style="display:none;">
          <form id="forgotPwdRequestForm" onsubmit="sendForgotPasswordOtp(event)">
            <div class="auth-form-group">
              <input type="email" id="forgotEmailInput" class="auth-input" placeholder="Email address" data-i18n-placeholder="auth.emailPh" required>
            </div>
            <div id="forgotRequestError" class="auth-error-msg"></div>
            <button type="submit" class="btn btn-primary" style="width:100%; margin-top:6px;" id="forgotSendOtpBtn" data-i18n="auth.forgotSendBtn">Send Reset Code</button>
          </form>

          <form id="forgotPwdConfirmForm" onsubmit="submitForgotPasswordReset(event)" style="display:none;">
            <div class="forgot-info-banner" id="forgotDeliveryInfo"></div>
            <div class="phone-otp-dev-banner" id="forgotDevOtpBanner"></div>
            <div class="auth-form-group">
              <input type="text" id="forgotOtpCodeInput" class="auth-input two-fa-login-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,6)" required>
            </div>
            <div class="auth-form-group">
              <input type="password" id="forgotNewPwdInput" class="auth-input" placeholder="New password (min 6 chars)" data-i18n-placeholder="auth.forgotNewPwdPh" minlength="6" required>
            </div>
            <div class="auth-form-group">
              <input type="password" id="forgotConfirmPwdInput" class="auth-input" placeholder="Confirm new password" data-i18n-placeholder="auth.forgotConfirmPwdPh" minlength="6" required>
            </div>
            <div id="forgotResetError" class="auth-error-msg"></div>
            <button type="submit" class="btn btn-primary" style="width:100%; margin-top:6px;" id="forgotResetSubmitBtn" data-i18n="auth.forgotResetBtn">Reset Password</button>
          </form>

          <div class="auth-toggle" style="margin-top:14px;">
            <span id="forgotBackBtn" onclick="exitForgotPasswordStep()" data-i18n="auth.twoFaBack">← Back to Sign In</span>
          </div>
        </div>

        <div id="twoFaLoginSection" style="display:none;">
          <form id="twoFaLoginForm" onsubmit="submit2FALogin(event)">
            <div class="auth-form-group">
              <input type="text" id="loginTwoFaCode" class="auth-input two-fa-login-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" data-i18n-placeholder="auth.twoFaCodePh" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,6)" required>
              <div id="twoFaLoginError" class="auth-error-msg"></div>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; margin-top:8px;" id="twoFaLoginSubmitBtn" data-i18n="auth.twoFaVerifyBtn">Verify & Sign In</button>
          </form>
          <div class="auth-toggle" style="margin-top:14px;">
            <span id="twoFaLoginBackBtn" onclick="exit2FALoginStep()" data-i18n="auth.twoFaBack">← Back to Sign In</span>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML("beforeend", modalHTML);
}

function updateAuthUI() {
  const _t = (k) => (typeof t === "function" ? t(k) : k);
  const mainSec = document.getElementById("authMainSection");
  const twoFaSec = document.getElementById("twoFaLoginSection");
  const forgotSec = document.getElementById("forgotPwdSection");
  const isTwoFaStep = Boolean(pendingLoginChallengeToken);

  if (mainSec) mainSec.style.display = (isTwoFaStep || isForgotPwdMode) ? "none" : "block";
  if (twoFaSec) twoFaSec.style.display = isTwoFaStep ? "block" : "none";
  if (forgotSec) forgotSec.style.display = (!isTwoFaStep && isForgotPwdMode) ? "block" : "none";

  if (isTwoFaStep) {
    document.getElementById("authTitle").textContent = _t("auth.twoFaTitle");
    document.getElementById("authDesc").textContent = _t("auth.twoFaDesc");
    const verifyBtn = document.getElementById("twoFaLoginSubmitBtn");
    const backBtn = document.getElementById("twoFaLoginBackBtn");
    if (verifyBtn) verifyBtn.textContent = _t("auth.twoFaVerifyBtn");
    if (backBtn) backBtn.textContent = _t("auth.twoFaBack");
    const noticeEl = document.getElementById("authNotice");
    if (noticeEl) noticeEl.classList.remove("visible");
    return;
  }

  if (isForgotPwdMode) {
    document.getElementById("authTitle").textContent = _t("auth.forgotTitle");
    document.getElementById("authDesc").textContent = forgotPwdOtpSent ? _t("auth.forgotStep2Desc") : _t("auth.forgotDesc");
    const reqForm = document.getElementById("forgotPwdRequestForm");
    const confForm = document.getElementById("forgotPwdConfirmForm");
    if (reqForm) reqForm.style.display = forgotPwdOtpSent ? "none" : "block";
    if (confForm) confForm.style.display = forgotPwdOtpSent ? "block" : "none";
    const noticeEl = document.getElementById("authNotice");
    if (noticeEl) noticeEl.classList.remove("visible");
    return;
  }

  const nameGroup = document.getElementById("nameGroup");
  const authName = document.getElementById("authName");
  const forgotRow = document.getElementById("authForgotRow");
  if (nameGroup) nameGroup.style.display = isSignUpMode ? "block" : "none";
  if (forgotRow) forgotRow.style.display = isSignUpMode ? "none" : "flex";
  if (authName) authName.required = isSignUpMode;
  document.getElementById("authTitle").textContent = isSignUpMode ? _t("auth.createAccountTitle") : _t("auth.welcomeBack");
  document.getElementById("authDesc").textContent = isSignUpMode ? _t("auth.signUpDesc") : _t("auth.signInDesc");
  document.getElementById("authSubmitBtn").textContent = isSignUpMode ? _t("auth.createAccountBtn") : _t("auth.signInBtn");
  document.getElementById("authToggleText").textContent = isSignUpMode ? _t("auth.haveAccount") : _t("auth.noAccount");

  const noticeEl = document.getElementById("authNotice");
  const noticeText = document.getElementById("authNoticeText");
  if (noticeEl && noticeText) {
    if (currentAuthNoticeKey) {
      noticeText.textContent = _t(currentAuthNoticeKey);
      noticeEl.classList.add("visible");
    } else {
      noticeText.textContent = "";
      noticeEl.classList.remove("visible");
    }
  }
}

function openForgotPasswordStep() {
  isForgotPwdMode = true;
  forgotPwdOtpSent = false;
  forgotPwdEmail = document.getElementById("authEmail")?.value?.trim() || "";
  const emailInput = document.getElementById("forgotEmailInput");
  if (emailInput) emailInput.value = forgotPwdEmail;
  const reqErr = document.getElementById("forgotRequestError");
  const resErr = document.getElementById("forgotResetError");
  if (reqErr) { reqErr.textContent = ""; reqErr.classList.remove("visible"); }
  if (resErr) { resErr.textContent = ""; resErr.classList.remove("visible"); }
  const devBanner = document.getElementById("forgotDevOtpBanner");
  if (devBanner) { devBanner.textContent = ""; devBanner.classList.remove("visible"); }
  updateAuthUI();
  setTimeout(() => emailInput?.focus(), 60);
}

function exitForgotPasswordStep() {
  isForgotPwdMode = false;
  forgotPwdOtpSent = false;
  updateAuthUI();
}

async function sendForgotPasswordOtp(e) {
  e.preventDefault();
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const emailInput = document.getElementById("forgotEmailInput");
  const errEl = document.getElementById("forgotRequestError");
  const btn = document.getElementById("forgotSendOtpBtn");
  const email = (emailInput?.value || "").trim();
  if (!email) return;

  if (errEl) { errEl.textContent = ""; errEl.classList.remove("visible"); }
  if (btn) { btn.disabled = true; btn.textContent = _t("auth.forgotSending"); }

  try {
    const res = await fetch("/api/auth/forgot-password/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      if (errEl) {
        errEl.textContent = data.message || _t("auth.forgotSendFail");
        errEl.classList.add("visible");
      }
      return;
    }
    forgotPwdEmail = email;
    forgotPwdOtpSent = true;
    const infoEl = document.getElementById("forgotDeliveryInfo");
    if (infoEl) {
      infoEl.textContent = _t("auth.forgotSentInfo", {
        dest: data.destination || email,
        ref: data.ref_code || "----"
      });
    }
    const devBanner = document.getElementById("forgotDevOtpBanner");
    if (devBanner) {
      if (data.dev_otp) {
        devBanner.textContent = `DEV OTP: ${data.dev_otp} (Ref: ${data.ref_code || ""})`;
        devBanner.classList.add("visible");
      } else {
        devBanner.textContent = "";
        devBanner.classList.remove("visible");
      }
    }
    updateAuthUI();
    setTimeout(() => document.getElementById("forgotOtpCodeInput")?.focus(), 60);
  } catch (err) {
    if (errEl) {
      errEl.textContent = _t("auth.forgotSendFail");
      errEl.classList.add("visible");
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = _t("auth.forgotSendBtn"); }
  }
}

async function submitForgotPasswordReset(e) {
  e.preventDefault();
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const code = (document.getElementById("forgotOtpCodeInput")?.value || "").replace(/\D/g, "");
  const newPwd = document.getElementById("forgotNewPwdInput")?.value || "";
  const confirmPwd = document.getElementById("forgotConfirmPwdInput")?.value || "";
  const errEl = document.getElementById("forgotResetError");
  const btn = document.getElementById("forgotResetSubmitBtn");

  if (errEl) { errEl.textContent = ""; errEl.classList.remove("visible"); }
  if (newPwd.length < 6) {
    if (errEl) { errEl.textContent = _t("toast.pwdTooShort"); errEl.classList.add("visible"); }
    return;
  }
  if (newPwd !== confirmPwd) {
    if (errEl) { errEl.textContent = _t("toast.pwdMismatch"); errEl.classList.add("visible"); }
    return;
  }

  if (btn) { btn.disabled = true; }
  try {
    const res = await fetch("/api/auth/forgot-password/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: forgotPwdEmail, code, new_password: newPwd })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      if (errEl) {
        errEl.textContent = data.message || _t("auth.forgotResetFail");
        errEl.classList.add("visible");
      }
      return;
    }
    if (typeof showToast === "function") {
      showToast({ type: "success", message: _t("auth.forgotSuccess"), saveToInbox: true });
    }
    document.getElementById("forgotPwdConfirmForm")?.reset();
    document.getElementById("forgotPwdRequestForm")?.reset();
    const authEmailEl = document.getElementById("authEmail");
    if (authEmailEl && forgotPwdEmail) authEmailEl.value = forgotPwdEmail;
    isForgotPwdMode = false;
    forgotPwdOtpSent = false;
    isSignUpMode = false;
    updateAuthUI();
  } catch (err) {
    if (errEl) {
      errEl.textContent = _t("auth.forgotResetFail");
      errEl.classList.add("visible");
    }
  } finally {
    if (btn) { btn.disabled = false; }
  }
}

function syncModalScrollLock() {
  const hasOpenModal = Boolean(document.querySelector(".modal-backdrop.open"));
  const root = document.documentElement;
  if (hasOpenModal) {
    if (!root.classList.contains("modal-open")) {
      const sbWidth = window.innerWidth - root.clientWidth;
      if (sbWidth > 0) {
        document.body.style.paddingRight = `${sbWidth}px`;
      }
      root.classList.add("modal-open");
      document.body.classList.add("modal-open");
    }
  } else if (root.classList.contains("modal-open")) {
    root.classList.remove("modal-open");
    document.body.classList.remove("modal-open");
    document.body.style.paddingRight = "";
  }
}
window.syncModalScrollLock = syncModalScrollLock;

function show2FALoginChallenge(challengeToken) {
  injectAuthModal();
  pendingLoginChallengeToken = challengeToken;
  updateAuthUI();
  const errEl = document.getElementById("twoFaLoginError");
  if (errEl) {
    errEl.textContent = "";
    errEl.classList.remove("visible");
  }
  const codeInput = document.getElementById("loginTwoFaCode");
  if (codeInput) codeInput.value = "";
  const modal = document.getElementById("authModal");
  if (modal) modal.classList.add("open");
  syncModalScrollLock();
  setTimeout(() => codeInput?.focus(), 60);
}

function exit2FALoginStep() {
  pendingLoginChallengeToken = "";
  updateAuthUI();
}

async function submit2FALogin(e) {
  e.preventDefault();
  const _t = (k) => (typeof t === "function" ? t(k) : k);
  const codeInput = document.getElementById("loginTwoFaCode");
  const errEl = document.getElementById("twoFaLoginError");
  const code = (codeInput?.value || "").replace(/\D/g, "");

  if (code.length !== 6) {
    if (errEl) {
      errEl.textContent = _t("auth.twoFaWrongCode");
      errEl.classList.add("visible");
    }
    return;
  }

  try {
    const res = await fetch("/api/auth/2fa/verify-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challenge_token: pendingLoginChallengeToken, code })
    });
    const data = await res.json();
    if (data.success && data.user) {
      pendingLoginChallengeToken = "";
      setCurrentUser(data.user);
      if (data.user.theme) applyTheme(data.user.theme);
      if (data.user.language && typeof applyLanguage === "function") applyLanguage(data.user.language);
      closeAuthModal(false);
      document.getElementById("basicAuthForm")?.reset();
      if (typeof showToast === "function") {
        showToast({ type: "success", titleKey: "notif.signedInTitle", messageKey: "notif.signedInMsg", vars: { name: data.user.full_name || data.user.email }, saveToInbox: true });
      }
      maybePromptBranchBadgeModal(data.user, runPendingPdfAction);
    } else {
      if (errEl) {
        errEl.textContent = data.message || _t("auth.twoFaWrongCode");
        errEl.classList.add("visible");
      }
      codeInput?.select();
    }
  } catch (err) {
    if (errEl) {
      errEl.textContent = _t("auth.twoFaWrongCode");
      errEl.classList.add("visible");
    }
  }
}

function toggleAuthMode() {
  isSignUpMode = !isSignUpMode;
  updateAuthUI();
}

async function submitBasicAuth(e) {
  e.preventDefault();
  const email = document.getElementById("authEmail").value;
  const password = document.getElementById("authPassword").value;
  const fullName = document.getElementById("authName")?.value || "";
  const endpoint = isSignUpMode ? "/api/auth/register" : "/api/auth/login";
  const payload = isSignUpMode ? { fullName, email, password } : { email, password };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success && data.requires_2fa && data.challenge_token) {
      show2FALoginChallenge(data.challenge_token);
      return;
    }
    if (data.success) {
      setCurrentUser(data.user);
      if (data.user.theme) applyTheme(data.user.theme);
      if (data.user.language && typeof applyLanguage === "function") applyLanguage(data.user.language);
      closeAuthModal(false);
      document.getElementById("basicAuthForm").reset();
      if (typeof showToast === "function") {
        showToast({ type: "success", titleKey: "notif.signedInTitle", messageKey: "notif.signedInMsg", vars: { name: data.user.full_name || data.user.email }, saveToInbox: true });
      }
      maybePromptBranchBadgeModal(data.user, runPendingPdfAction);
    } else {
      const errMsg = data.message || (typeof t === "function" ? t("auth.failed") : "Authentication failed");
      if (typeof showToast === "function") showToast({ type: "error", message: errMsg });
    }
  } catch (err) {
    const errMsg = typeof t === "function" ? t("auth.failed") : "Authentication failed";
    if (typeof showToast === "function") showToast({ type: "error", message: errMsg });
  }
}

function openAuthModal(forceSignUp = false, noticeKey = "") {
  injectAuthModal();
  pendingLoginChallengeToken = "";
  isForgotPwdMode = false;
  forgotPwdOtpSent = false;
  isSignUpMode = forceSignUp;
  currentAuthNoticeKey = noticeKey || "";
  updateAuthUI();

  const modal = document.getElementById("authModal");
  if (modal) modal.classList.add("open");
  syncModalScrollLock();
}

function closeAuthModal(clearPending = true) {
  currentAuthNoticeKey = "";
  pendingLoginChallengeToken = "";
  isForgotPwdMode = false;
  forgotPwdOtpSent = false;
  if (clearPending) window.__pendingPdfAction = null;
  const noticeEl = document.getElementById("authNotice");
  if (noticeEl) noticeEl.classList.remove("visible");
  const modal = document.getElementById("authModal");
  if (modal) modal.classList.remove("open");
  syncModalScrollLock();
}

const COUNTRY_CODES = [
  { iso: "TH", name: "Thailand", dial: "+66", aliases: "thai ไทย" },
  { iso: "US", name: "United States", dial: "+1", aliases: "usa america" },
  { iso: "GB", name: "United Kingdom", dial: "+44", aliases: "uk britain england" },
  { iso: "AF", name: "Afghanistan", dial: "+93" },
  { iso: "AL", name: "Albania", dial: "+355" },
  { iso: "DZ", name: "Algeria", dial: "+213" },
  { iso: "AD", name: "Andorra", dial: "+376" },
  { iso: "AO", name: "Angola", dial: "+244" },
  { iso: "AR", name: "Argentina", dial: "+54" },
  { iso: "AM", name: "Armenia", dial: "+374" },
  { iso: "AU", name: "Australia", dial: "+61" },
  { iso: "AT", name: "Austria", dial: "+43" },
  { iso: "AZ", name: "Azerbaijan", dial: "+994" },
  { iso: "BS", name: "Bahamas", dial: "+1242" },
  { iso: "BH", name: "Bahrain", dial: "+973" },
  { iso: "BD", name: "Bangladesh", dial: "+880" },
  { iso: "BB", name: "Barbados", dial: "+1246" },
  { iso: "BY", name: "Belarus", dial: "+375" },
  { iso: "BE", name: "Belgium", dial: "+32" },
  { iso: "BZ", name: "Belize", dial: "+501" },
  { iso: "BJ", name: "Benin", dial: "+229" },
  { iso: "BT", name: "Bhutan", dial: "+975" },
  { iso: "BO", name: "Bolivia", dial: "+591" },
  { iso: "BA", name: "Bosnia and Herzegovina", dial: "+387" },
  { iso: "BW", name: "Botswana", dial: "+267" },
  { iso: "BR", name: "Brazil", dial: "+55" },
  { iso: "BN", name: "Brunei", dial: "+673" },
  { iso: "BG", name: "Bulgaria", dial: "+359" },
  { iso: "BF", name: "Burkina Faso", dial: "+226" },
  { iso: "BI", name: "Burundi", dial: "+257" },
  { iso: "KH", name: "Cambodia", dial: "+855" },
  { iso: "CM", name: "Cameroon", dial: "+237" },
  { iso: "CA", name: "Canada", dial: "+1" },
  { iso: "CV", name: "Cape Verde", dial: "+238" },
  { iso: "CF", name: "Central African Republic", dial: "+236" },
  { iso: "TD", name: "Chad", dial: "+235" },
  { iso: "CL", name: "Chile", dial: "+56" },
  { iso: "CN", name: "China", dial: "+86", aliases: "prc" },
  { iso: "CO", name: "Colombia", dial: "+57" },
  { iso: "KM", name: "Comoros", dial: "+269" },
  { iso: "CG", name: "Congo", dial: "+242" },
  { iso: "CD", name: "Congo (DRC)", dial: "+243" },
  { iso: "CR", name: "Costa Rica", dial: "+506" },
  { iso: "HR", name: "Croatia", dial: "+385" },
  { iso: "CU", name: "Cuba", dial: "+53" },
  { iso: "CY", name: "Cyprus", dial: "+357" },
  { iso: "CZ", name: "Czech Republic", dial: "+420", aliases: "czechia" },
  { iso: "DK", name: "Denmark", dial: "+45" },
  { iso: "DJ", name: "Djibouti", dial: "+253" },
  { iso: "DM", name: "Dominica", dial: "+1767" },
  { iso: "DO", name: "Dominican Republic", dial: "+1809" },
  { iso: "EC", name: "Ecuador", dial: "+593" },
  { iso: "EG", name: "Egypt", dial: "+20" },
  { iso: "SV", name: "El Salvador", dial: "+503" },
  { iso: "GQ", name: "Equatorial Guinea", dial: "+240" },
  { iso: "ER", name: "Eritrea", dial: "+291" },
  { iso: "EE", name: "Estonia", dial: "+372" },
  { iso: "SZ", name: "Eswatini", dial: "+268" },
  { iso: "ET", name: "Ethiopia", dial: "+251" },
  { iso: "FJ", name: "Fiji", dial: "+679" },
  { iso: "FI", name: "Finland", dial: "+358" },
  { iso: "FR", name: "France", dial: "+33" },
  { iso: "GA", name: "Gabon", dial: "+241" },
  { iso: "GM", name: "Gambia", dial: "+220" },
  { iso: "GE", name: "Georgia", dial: "+995" },
  { iso: "DE", name: "Germany", dial: "+49", aliases: "deutschland" },
  { iso: "GH", name: "Ghana", dial: "+233" },
  { iso: "GR", name: "Greece", dial: "+30" },
  { iso: "GD", name: "Grenada", dial: "+1473" },
  { iso: "GT", name: "Guatemala", dial: "+502" },
  { iso: "GN", name: "Guinea", dial: "+224" },
  { iso: "GW", name: "Guinea-Bissau", dial: "+245" },
  { iso: "GY", name: "Guyana", dial: "+592" },
  { iso: "HT", name: "Haiti", dial: "+509" },
  { iso: "HN", name: "Honduras", dial: "+504" },
  { iso: "HK", name: "Hong Kong", dial: "+852" },
  { iso: "HU", name: "Hungary", dial: "+36" },
  { iso: "IS", name: "Iceland", dial: "+354" },
  { iso: "IN", name: "India", dial: "+91" },
  { iso: "ID", name: "Indonesia", dial: "+62" },
  { iso: "IR", name: "Iran", dial: "+98" },
  { iso: "IQ", name: "Iraq", dial: "+964" },
  { iso: "IE", name: "Ireland", dial: "+353" },
  { iso: "IL", name: "Israel", dial: "+972" },
  { iso: "IT", name: "Italy", dial: "+39" },
  { iso: "CI", name: "Ivory Coast", dial: "+225" },
  { iso: "JM", name: "Jamaica", dial: "+1876" },
  { iso: "JP", name: "Japan", dial: "+81", aliases: "nihon nippon" },
  { iso: "JO", name: "Jordan", dial: "+962" },
  { iso: "KZ", name: "Kazakhstan", dial: "+7" },
  { iso: "KE", name: "Kenya", dial: "+254" },
  { iso: "KI", name: "Kiribati", dial: "+686" },
  { iso: "XK", name: "Kosovo", dial: "+383" },
  { iso: "KW", name: "Kuwait", dial: "+965" },
  { iso: "KG", name: "Kyrgyzstan", dial: "+996" },
  { iso: "LA", name: "Laos", dial: "+856" },
  { iso: "LV", name: "Latvia", dial: "+371" },
  { iso: "LB", name: "Lebanon", dial: "+961" },
  { iso: "LS", name: "Lesotho", dial: "+266" },
  { iso: "LR", name: "Liberia", dial: "+231" },
  { iso: "LY", name: "Libya", dial: "+218" },
  { iso: "LI", name: "Liechtenstein", dial: "+423" },
  { iso: "LT", name: "Lithuania", dial: "+370" },
  { iso: "LU", name: "Luxembourg", dial: "+352" },
  { iso: "MO", name: "Macau", dial: "+853" },
  { iso: "MG", name: "Madagascar", dial: "+261" },
  { iso: "MW", name: "Malawi", dial: "+265" },
  { iso: "MY", name: "Malaysia", dial: "+60" },
  { iso: "MV", name: "Maldives", dial: "+960" },
  { iso: "ML", name: "Mali", dial: "+223" },
  { iso: "MT", name: "Malta", dial: "+356" },
  { iso: "MH", name: "Marshall Islands", dial: "+692" },
  { iso: "MR", name: "Mauritania", dial: "+222" },
  { iso: "MU", name: "Mauritius", dial: "+230" },
  { iso: "MX", name: "Mexico", dial: "+52" },
  { iso: "FM", name: "Micronesia", dial: "+691" },
  { iso: "MD", name: "Moldova", dial: "+373" },
  { iso: "MC", name: "Monaco", dial: "+377" },
  { iso: "MN", name: "Mongolia", dial: "+976" },
  { iso: "ME", name: "Montenegro", dial: "+382" },
  { iso: "MA", name: "Morocco", dial: "+212" },
  { iso: "MZ", name: "Mozambique", dial: "+258" },
  { iso: "MM", name: "Myanmar", dial: "+95", aliases: "burma" },
  { iso: "NA", name: "Namibia", dial: "+264" },
  { iso: "NR", name: "Nauru", dial: "+674" },
  { iso: "NP", name: "Nepal", dial: "+977" },
  { iso: "NL", name: "Netherlands", dial: "+31", aliases: "holland" },
  { iso: "NZ", name: "New Zealand", dial: "+64" },
  { iso: "NI", name: "Nicaragua", dial: "+505" },
  { iso: "NE", name: "Niger", dial: "+227" },
  { iso: "NG", name: "Nigeria", dial: "+234" },
  { iso: "KP", name: "North Korea", dial: "+850" },
  { iso: "MK", name: "North Macedonia", dial: "+389" },
  { iso: "NO", name: "Norway", dial: "+47" },
  { iso: "OM", name: "Oman", dial: "+968" },
  { iso: "PK", name: "Pakistan", dial: "+92" },
  { iso: "PW", name: "Palau", dial: "+680" },
  { iso: "PS", name: "Palestine", dial: "+970" },
  { iso: "PA", name: "Panama", dial: "+507" },
  { iso: "PG", name: "Papua New Guinea", dial: "+675" },
  { iso: "PY", name: "Paraguay", dial: "+595" },
  { iso: "PE", name: "Peru", dial: "+51" },
  { iso: "PH", name: "Philippines", dial: "+63" },
  { iso: "PL", name: "Poland", dial: "+48" },
  { iso: "PT", name: "Portugal", dial: "+351" },
  { iso: "PR", name: "Puerto Rico", dial: "+1787" },
  { iso: "QA", name: "Qatar", dial: "+974" },
  { iso: "RO", name: "Romania", dial: "+40" },
  { iso: "RU", name: "Russia", dial: "+7" },
  { iso: "RW", name: "Rwanda", dial: "+250" },
  { iso: "KN", name: "Saint Kitts and Nevis", dial: "+1869" },
  { iso: "LC", name: "Saint Lucia", dial: "+1758" },
  { iso: "VC", name: "Saint Vincent", dial: "+1784" },
  { iso: "WS", name: "Samoa", dial: "+685" },
  { iso: "SM", name: "San Marino", dial: "+378" },
  { iso: "ST", name: "Sao Tome and Principe", dial: "+239" },
  { iso: "SA", name: "Saudi Arabia", dial: "+966" },
  { iso: "SN", name: "Senegal", dial: "+221" },
  { iso: "RS", name: "Serbia", dial: "+381" },
  { iso: "SC", name: "Seychelles", dial: "+248" },
  { iso: "SL", name: "Sierra Leone", dial: "+232" },
  { iso: "SG", name: "Singapore", dial: "+65" },
  { iso: "SK", name: "Slovakia", dial: "+421" },
  { iso: "SI", name: "Slovenia", dial: "+386" },
  { iso: "SB", name: "Solomon Islands", dial: "+677" },
  { iso: "SO", name: "Somalia", dial: "+252" },
  { iso: "ZA", name: "South Africa", dial: "+27" },
  { iso: "KR", name: "South Korea", dial: "+82", aliases: "korea" },
  { iso: "SS", name: "South Sudan", dial: "+211" },
  { iso: "ES", name: "Spain", dial: "+34" },
  { iso: "LK", name: "Sri Lanka", dial: "+94" },
  { iso: "SD", name: "Sudan", dial: "+249" },
  { iso: "SR", name: "Suriname", dial: "+597" },
  { iso: "SE", name: "Sweden", dial: "+46" },
  { iso: "CH", name: "Switzerland", dial: "+41" },
  { iso: "SY", name: "Syria", dial: "+963" },
  { iso: "TW", name: "Taiwan", dial: "+886" },
  { iso: "TJ", name: "Tajikistan", dial: "+992" },
  { iso: "TZ", name: "Tanzania", dial: "+255" },
  { iso: "TL", name: "Timor-Leste", dial: "+670" },
  { iso: "TG", name: "Togo", dial: "+228" },
  { iso: "TO", name: "Tonga", dial: "+676" },
  { iso: "TT", name: "Trinidad and Tobago", dial: "+1868" },
  { iso: "TN", name: "Tunisia", dial: "+216" },
  { iso: "TR", name: "Turkey", dial: "+90", aliases: "turkiye" },
  { iso: "TM", name: "Turkmenistan", dial: "+993" },
  { iso: "TV", name: "Tuvalu", dial: "+688" },
  { iso: "UG", name: "Uganda", dial: "+256" },
  { iso: "UA", name: "Ukraine", dial: "+380" },
  { iso: "AE", name: "United Arab Emirates", dial: "+971", aliases: "uae dubai" },
  { iso: "UY", name: "Uruguay", dial: "+598" },
  { iso: "UZ", name: "Uzbekistan", dial: "+998" },
  { iso: "VU", name: "Vanuatu", dial: "+678" },
  { iso: "VA", name: "Vatican City", dial: "+379" },
  { iso: "VE", name: "Venezuela", dial: "+58" },
  { iso: "VN", name: "Vietnam", dial: "+84" },
  { iso: "YE", name: "Yemen", dial: "+967" },
  { iso: "ZM", name: "Zambia", dial: "+260" },
  { iso: "ZW", name: "Zimbabwe", dial: "+263" }
];

let selectedPhoneCountry = COUNTRY_CODES[0];
let filteredCountries = [...COUNTRY_CODES];
let highlightedCountryIndex = -1;

function formatLocalDigits(digits) {
  const d = (digits || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.length <= 2) return d;
  if (d.length <= 5) return `${d.slice(0, 2)} ${d.slice(2)}`;
  if (d.length <= 9) return `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`;
  if (d.length === 10) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  return `${d.slice(0, 3)} ${d.slice(3, 7)} ${d.slice(7, 11)}${d.length > 11 ? " " + d.slice(11) : ""}`;
}

function matchCountryByDigits(digitsOnly, preferredCountry) {
  if (!digitsOnly) return null;
  if (preferredCountry) {
    const prefDial = preferredCountry.dial.slice(1);
    if (digitsOnly.startsWith(prefDial)) {
      return preferredCountry;
    }
  }
  let best = null;
  for (let i = 0; i < COUNTRY_CODES.length; i++) {
    const c = COUNTRY_CODES[i];
    const d = c.dial.slice(1);
    if (digitsOnly.startsWith(d)) {
      if (!best || d.length > best.dial.slice(1).length) {
        best = c;
      }
    }
  }
  return best;
}

function formatPhoneNumber(raw, country = selectedPhoneCountry) {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("+")) {
    const digitsOnly = trimmed.slice(1).replace(/\D/g, "");
    if (!digitsOnly) return "";
    const matched = matchCountryByDigits(digitsOnly, country);
    if (matched) {
      const dialDigits = matched.dial.slice(1);
      const localDigits = digitsOnly.slice(dialDigits.length);
      return localDigits ? `${matched.dial} ${formatLocalDigits(localDigits)}` : matched.dial;
    }
    return `+${digitsOnly}`;
  }

  const digitsOnly = trimmed.replace(/\D/g, "");
  if (!digitsOnly) return "";

  if (digitsOnly.startsWith("0")) {
    const localDigits = digitsOnly.slice(1);
    if (!localDigits) return "";
    return `${country.dial} ${formatLocalDigits(localDigits)}`;
  }

  return `${country.dial} ${formatLocalDigits(digitsOnly)}`;
}

function setSelectedPhoneCountry(country) {
  selectedPhoneCountry = country || COUNTRY_CODES[0];
  const isoEl = document.getElementById("phoneCountryIso");
  const dialEl = document.getElementById("phoneCountryDial");
  const btnEl = document.getElementById("phoneCountryBtn");
  const phoneInput = document.getElementById("accPhoneInput");

  if (isoEl) isoEl.textContent = selectedPhoneCountry.iso;
  if (dialEl) dialEl.textContent = selectedPhoneCountry.dial;
  if (btnEl) btnEl.title = `${selectedPhoneCountry.name} (${selectedPhoneCountry.dial})`;
  if (phoneInput) phoneInput.placeholder = `${selectedPhoneCountry.dial} 12 345 6789`;
}

function renderCountryList(query = "") {
  const listEl = document.getElementById("phoneCountryList");
  if (!listEl) return;

  const q = query.trim().toLowerCase();
  const qNoPlus = q.replace(/^\+/, "");

  filteredCountries = COUNTRY_CODES.filter((c) => {
    if (!q) return true;
    const dialNoPlus = c.dial.slice(1);
    return (
      c.name.toLowerCase().includes(q) ||
      c.iso.toLowerCase().includes(q) ||
      c.dial.includes(q) ||
      (qNoPlus && dialNoPlus.startsWith(qNoPlus)) ||
      (c.aliases && c.aliases.toLowerCase().includes(q))
    );
  });

  if (filteredCountries.length === 0) {
    highlightedCountryIndex = -1;
    const emptyMsg = typeof t === "function" ? t("acc.phoneNoCountry") : "No matching country found";
    listEl.innerHTML = `<div class="phone-country-empty">${emptyMsg}</div>`;
    return;
  }

  highlightedCountryIndex = q ? 0 : filteredCountries.findIndex((c) => c.iso === selectedPhoneCountry.iso);

  listEl.innerHTML = filteredCountries
    .map((c, idx) => {
      const isSelected = c.iso === selectedPhoneCountry.iso;
      const isHighlighted = idx === highlightedCountryIndex;
      return `
        <button type="button" class="phone-country-item${isSelected ? " selected" : ""}${isHighlighted ? " highlighted" : ""}" role="option" aria-selected="${isSelected}" onclick="selectPhoneCountry('${c.iso}')">
          <span class="phone-country-item-left">
            <span class="phone-country-iso">${c.iso}</span>
            <span class="phone-country-item-name">${c.name}</span>
          </span>
          <span class="phone-country-item-dial">${c.dial}</span>
        </button>
      `;
    })
    .join("");
}

function filterCountryList(query) {
  renderCountryList(query);
}

function toggleCountryDropdown(e) {
  if (e) e.stopPropagation();
  const dropdown = document.getElementById("phoneCountryDropdown");
  const btn = document.getElementById("phoneCountryBtn");
  const wrapper = document.getElementById("phoneInputWrapper");
  if (!dropdown || !btn || !wrapper) return;

  const isOpen = dropdown.classList.contains("open");
  if (isOpen) {
    closeCountryDropdown();
    return;
  }

  const pane = wrapper.closest(".account-content-pane");
  if (pane) {
    const wrapperRect = wrapper.getBoundingClientRect();
    const paneRect = pane.getBoundingClientRect();
    const spaceBelow = paneRect.bottom - wrapperRect.bottom;
    const spaceAbove = wrapperRect.top - paneRect.top;
    if (spaceBelow < 250 && spaceAbove > spaceBelow) {
      dropdown.classList.add("drop-up");
    } else {
      dropdown.classList.remove("drop-up");
    }
  }

  dropdown.classList.add("open");
  btn.setAttribute("aria-expanded", "true");

  const searchInput = document.getElementById("phoneCountrySearch");
  if (searchInput) {
    searchInput.value = "";
    renderCountryList("");
    setTimeout(() => {
      searchInput.focus();
      const selectedEl = document.querySelector("#phoneCountryList .phone-country-item.selected");
      if (selectedEl) selectedEl.scrollIntoView({ block: "nearest" });
    }, 10);
  }
}

function closeCountryDropdown() {
  const dropdown = document.getElementById("phoneCountryDropdown");
  const btn = document.getElementById("phoneCountryBtn");
  if (dropdown) dropdown.classList.remove("open");
  if (btn) btn.setAttribute("aria-expanded", "false");
}

function selectPhoneCountry(iso) {
  const country = COUNTRY_CODES.find((c) => c.iso === iso);
  if (!country) return;

  const prevCountry = selectedPhoneCountry;
  setSelectedPhoneCountry(country);
  closeCountryDropdown();

  const input = document.getElementById("accPhoneInput");
  if (!input) return;

  const currentVal = input.value.trim();
  if (currentVal) {
    if (currentVal.startsWith("+")) {
      const digitsOnly = currentVal.slice(1).replace(/\D/g, "");
      const prevMatched = matchCountryByDigits(digitsOnly, prevCountry);
      const localDigits = prevMatched
        ? digitsOnly.slice(prevMatched.dial.slice(1).length)
        : digitsOnly;
      input.value = localDigits
        ? `${country.dial} ${formatLocalDigits(localDigits)}`
        : `${country.dial} `;
    } else {
      const digitsOnly = currentVal.replace(/\D/g, "");
      if (digitsOnly.startsWith("0") && digitsOnly.length >= 10) {
        input.value = `${country.dial} ${formatLocalDigits(digitsOnly.slice(1))}`;
      }
    }
  }
  input.focus();
  updatePhoneVerificationUI();
}

function handleCountrySearchKeydown(e) {
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    closeCountryDropdown();
    const btn = document.getElementById("phoneCountryBtn");
    if (btn) btn.focus();
    return;
  }
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (filteredCountries.length === 0) return;
    highlightedCountryIndex = (highlightedCountryIndex + 1) % filteredCountries.length;
    updateHighlightedCountryItem();
    return;
  }
  if (e.key === "ArrowUp") {
    e.preventDefault();
    if (filteredCountries.length === 0) return;
    highlightedCountryIndex = (highlightedCountryIndex - 1 + filteredCountries.length) % filteredCountries.length;
    updateHighlightedCountryItem();
    return;
  }
  if (e.key === "Enter") {
    e.preventDefault();
    const target = filteredCountries[highlightedCountryIndex >= 0 ? highlightedCountryIndex : 0];
    if (target) selectPhoneCountry(target.iso);
  }
}

function updateHighlightedCountryItem() {
  const items = document.querySelectorAll("#phoneCountryList .phone-country-item");
  items.forEach((el, idx) => {
    if (idx === highlightedCountryIndex) {
      el.classList.add("highlighted");
      el.scrollIntoView({ block: "nearest" });
    } else {
      el.classList.remove("highlighted");
    }
  });
}

function handlePhoneInput(e) {
  const input = e.target;
  const raw = input.value;
  const isDeleting = e.inputType && e.inputType.startsWith("delete");
  const atEnd = input.selectionStart === raw.length;

  const cleaned = raw.replace(/[^\d+\s\-()]/g, "");
  if (cleaned !== raw) {
    input.value = cleaned;
  }

  const trimmed = cleaned.trim();
  if (!trimmed) return;

  if (trimmed.startsWith("+")) {
    const digitsOnly = trimmed.slice(1).replace(/\D/g, "");
    const matched = matchCountryByDigits(digitsOnly, selectedPhoneCountry);
    if (matched) {
      if (matched.iso !== selectedPhoneCountry.iso) {
        setSelectedPhoneCountry(matched);
      }
      const dialDigits = matched.dial.slice(1);
      const localDigits = digitsOnly.slice(dialDigits.length);
      if (!isDeleting && atEnd && localDigits.length > 0) {
        input.value = `${matched.dial} ${formatLocalDigits(localDigits)}`;
      }
    }
    return;
  }

  const digitsOnly = trimmed.replace(/\D/g, "");
  if (!isDeleting && digitsOnly.startsWith("0") && digitsOnly.length >= 10) {
    const localDigits = digitsOnly.slice(1);
    input.value = `${selectedPhoneCountry.dial} ${formatLocalDigits(localDigits)}`;
  }
  updatePhoneVerificationUI();
}

function handlePhoneBlur() {
  const input = document.getElementById("accPhoneInput");
  if (!input) return;
  const val = input.value.trim();
  if (!val) {
    updatePhoneVerificationUI();
    return;
  }

  if (val.startsWith("+")) {
    const digitsOnly = val.slice(1).replace(/\D/g, "");
    const matched = matchCountryByDigits(digitsOnly, selectedPhoneCountry);
    if (matched) setSelectedPhoneCountry(matched);
  }
  input.value = formatPhoneNumber(val, selectedPhoneCountry);
  updatePhoneVerificationUI();
}

function initPhoneFieldValue(phoneValue) {
  const input = document.getElementById("accPhoneInput");
  const raw = (phoneValue || "").trim();

  if (raw.startsWith("+")) {
    const digitsOnly = raw.slice(1).replace(/\D/g, "");
    const matched = matchCountryByDigits(digitsOnly, null);
    setSelectedPhoneCountry(matched || COUNTRY_CODES[0]);
    if (input) input.value = formatPhoneNumber(raw, selectedPhoneCountry);
  } else {
    setSelectedPhoneCountry(COUNTRY_CODES[0]);
    if (input) input.value = raw ? formatPhoneNumber(raw, selectedPhoneCountry) : "";
  }
  resetPhoneOtpDrawer();
  updatePhoneVerificationUI();
}

let phoneOtpCooldownSec = 0;
let phoneOtpCooldownTimer = null;
let pendingOtpPhoneNormalized = "";
let pendingOtpRefCode = "";
let pendingOtpDevCode = "";
let pendingOtpChannel = "";
let pendingOtpDestination = "";

function normalizePhoneForCompare(raw, country = selectedPhoneCountry) {
  const formatted = formatPhoneNumber(raw, country);
  if (!formatted) return "";
  return "+" + formatted.replace(/\D/g, "");
}

function isCurrentPhoneVerified(rawInput) {
  const user = getCurrentUser();
  if (!user || !user.phone_verified || !user.phone_number) return false;
  const enteredNorm = normalizePhoneForCompare(rawInput, selectedPhoneCountry);
  const savedNorm = normalizePhoneForCompare(user.phone_number, selectedPhoneCountry);
  return Boolean(enteredNorm && enteredNorm === savedNorm);
}

function stopPhoneOtpCooldown() {
  if (phoneOtpCooldownTimer) {
    clearInterval(phoneOtpCooldownTimer);
    phoneOtpCooldownTimer = null;
  }
  phoneOtpCooldownSec = 0;
}

function startPhoneOtpCooldown(seconds = 60) {
  stopPhoneOtpCooldown();
  phoneOtpCooldownSec = Math.max(0, Math.floor(seconds));
  updatePhoneVerificationUI();
  if (phoneOtpCooldownSec <= 0) return;
  phoneOtpCooldownTimer = setInterval(() => {
    phoneOtpCooldownSec = Math.max(0, phoneOtpCooldownSec - 1);
    updatePhoneVerificationUI();
    if (phoneOtpCooldownSec <= 0) {
      stopPhoneOtpCooldown();
    }
  }, 1000);
}

function resetPhoneOtpDrawer() {
  pendingOtpPhoneNormalized = "";
  pendingOtpRefCode = "";
  pendingOtpDevCode = "";
  pendingOtpChannel = "";
  pendingOtpDestination = "";
  const drawer = document.getElementById("phoneOtpDrawer");
  const codeInput = document.getElementById("phoneOtpCodeInput");
  const errEl = document.getElementById("phoneOtpError");
  const devBanner = document.getElementById("phoneOtpDevBanner");
  if (drawer) drawer.classList.remove("open");
  if (codeInput) codeInput.value = "";
  if (errEl) { errEl.textContent = ""; errEl.classList.remove("visible"); }
  if (devBanner) { devBanner.innerHTML = ""; devBanner.classList.remove("visible"); }
}

function getOtpChannelBadgeHtml(user) {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  if (user && user.discord_id) {
    return {
      isDiscord: true,
      html: `<svg viewBox="0 0 127.14 96.36" aria-hidden="true"><path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,45.91,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,45.91,96.12,53,91.08,65.69,84.69,65.69Z"/></svg><span>${_t("acc.phoneChannelDiscord")}</span>`
    };
  }
  const email = (user && user.email) || "";
  return {
    isDiscord: false,
    html: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg><span>${_t("acc.phoneChannelEmail", { email })}</span>`
  };
}

function formatOtpSentDescription(formattedPhone) {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  if (pendingOtpChannel === "discord_dm") {
    return _t("acc.phoneOtpDescDiscord", { phone: formattedPhone });
  }
  if (pendingOtpChannel === "email") {
    const user = getCurrentUser();
    return _t("acc.phoneOtpDescEmail", { email: pendingOtpDestination || user?.email || "", phone: formattedPhone });
  }
  return _t("acc.phoneOtpDesc", { phone: formattedPhone });
}

function updatePhoneVerificationUI() {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const user = getCurrentUser();
  const input = document.getElementById("accPhoneInput");
  const badge = document.getElementById("phoneVerifiedBadge");
  const sendBtn = document.getElementById("phoneSendOtpBtn");
  const drawer = document.getElementById("phoneOtpDrawer");
  const channelNote = document.getElementById("phoneOtpChannelNote");
  if (!input || !badge || !sendBtn) return;

  const rawVal = input.value.trim();
  const currentNorm = normalizePhoneForCompare(rawVal, selectedPhoneCountry);

  if (pendingOtpPhoneNormalized && currentNorm !== pendingOtpPhoneNormalized) {
    resetPhoneOtpDrawer();
  }

  if (!rawVal) {
    badge.style.display = "none";
    sendBtn.style.display = "none";
    if (drawer) drawer.classList.remove("open");
    if (channelNote) channelNote.classList.remove("visible");
    return;
  }

  const verified = isCurrentPhoneVerified(rawVal);
  if (verified) {
    badge.style.display = "inline-flex";
    badge.className = "badge badge-success";
    badge.textContent = _t("acc.verified");
    sendBtn.style.display = "none";
    if (drawer) drawer.classList.remove("open");
    if (channelNote) channelNote.classList.remove("visible");
  } else {
    badge.style.display = "inline-flex";
    badge.className = "badge badge-warn";
    badge.textContent = _t("acc.phoneUnverified");
    sendBtn.style.display = "inline-flex";
    if (channelNote) {
      const ch = getOtpChannelBadgeHtml(user);
      channelNote.className = `phone-otp-channel-note visible ${ch.isDiscord ? "is-discord" : "is-email"}`;
      channelNote.innerHTML = ch.html;
    }
    if (phoneOtpCooldownSec > 0) {
      sendBtn.disabled = true;
      sendBtn.textContent = _t("acc.phoneResendIn", { s: phoneOtpCooldownSec });
    } else {
      sendBtn.disabled = false;
      sendBtn.textContent = pendingOtpPhoneNormalized ? _t("acc.phoneResend") : _t("acc.phoneSendOtp");
    }
  }

  if (drawer && drawer.classList.contains("open")) {
    const descEl = document.getElementById("phoneOtpDesc");
    const refEl = document.getElementById("phoneOtpRef");
    const devBanner = document.getElementById("phoneOtpDevBanner");
    if (descEl) descEl.textContent = formatOtpSentDescription(formatPhoneNumber(rawVal, selectedPhoneCountry));
    if (refEl && pendingOtpRefCode) refEl.textContent = _t("acc.phoneOtpRef", { ref: pendingOtpRefCode });
    if (devBanner && pendingOtpDevCode) {
      devBanner.innerHTML = _t("acc.phoneOtpDevNote", { code: `<strong>${pendingOtpDevCode}</strong>` });
      devBanner.classList.add("visible");
    }
  }
}

async function requestPhoneOtp() {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const user = getCurrentUser();
  const input = document.getElementById("accPhoneInput");
  const sendBtn = document.getElementById("phoneSendOtpBtn");
  if (!user || (!user.email && !user.discord_id) || !input) return;

  const formatted = formatPhoneNumber(input.value, selectedPhoneCountry);
  input.value = formatted;
  if (!formatted) {
    showAccountToast(_t("toast.phoneInvalid"), true);
    input.focus();
    return;
  }

  if (sendBtn) {
    sendBtn.disabled = true;
    sendBtn.textContent = _t("acc.phoneSending");
  }

  try {
    const res = await fetch("/api/user/phone/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email || "",
        discord_id: user.discord_id || "",
        phone_number: formatted
      })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      if (data.code === "COOLDOWN" && data.retry_after) {
        startPhoneOtpCooldown(data.retry_after);
        showAccountToast(_t("toast.phoneOtpCooldown", { s: data.retry_after }), true);
      } else if (data.code === "DISCORD_DM_CLOSED") {
        showAccountToast(_t("toast.phoneOtpDiscordDmClosed"), true);
      } else if (data.code === "INVALID_PHONE") {
        showAccountToast(data.message || _t("toast.phoneInvalid"), true);
        input.focus();
      } else {
        showAccountToast(data.message || _t("toast.phoneOtpSendFailed"), true);
      }
      updatePhoneVerificationUI();
      return;
    }

    pendingOtpPhoneNormalized = normalizePhoneForCompare(formatted, selectedPhoneCountry);
    pendingOtpRefCode = data.ref_code || "";
    pendingOtpChannel = data.delivery_channel || (user.discord_id ? "discord_dm" : "email");
    pendingOtpDestination = data.destination || user.email || "";
    pendingOtpDevCode = data.delivery_mode === "dev" && data.dev_otp ? data.dev_otp : "";

    const drawer = document.getElementById("phoneOtpDrawer");
    const descEl = document.getElementById("phoneOtpDesc");
    const refEl = document.getElementById("phoneOtpRef");
    const devBanner = document.getElementById("phoneOtpDevBanner");
    const codeInput = document.getElementById("phoneOtpCodeInput");
    const errEl = document.getElementById("phoneOtpError");

    if (descEl) descEl.textContent = formatOtpSentDescription(formatted);
    if (refEl) refEl.textContent = _t("acc.phoneOtpRef", { ref: pendingOtpRefCode });
    if (errEl) { errEl.textContent = ""; errEl.classList.remove("visible"); }
    if (codeInput) codeInput.value = "";
    if (devBanner) {
      if (pendingOtpDevCode) {
        devBanner.innerHTML = _t("acc.phoneOtpDevNote", { code: `<strong>${pendingOtpDevCode}</strong>` });
        devBanner.classList.add("visible");
      } else {
        devBanner.innerHTML = "";
        devBanner.classList.remove("visible");
      }
    }
    if (drawer) drawer.classList.add("open");

    startPhoneOtpCooldown(data.cooldown || 60);
    if (pendingOtpChannel === "discord_dm") {
      showAccountToast(_t("toast.phoneOtpSentDiscord", { ref: pendingOtpRefCode }));
    } else {
      showAccountToast(_t("toast.phoneOtpSentEmail", { email: pendingOtpDestination || user.email, ref: pendingOtpRefCode }));
    }
    setTimeout(() => codeInput?.focus(), 60);
  } catch (err) {
    showAccountToast(_t("toast.phoneOtpSendFailed"), true);
    updatePhoneVerificationUI();
  }
}

async function verifyPhoneOtp() {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const user = getCurrentUser();
  const input = document.getElementById("accPhoneInput");
  const codeInput = document.getElementById("phoneOtpCodeInput");
  const verifyBtn = document.getElementById("phoneOtpVerifyBtn");
  const errEl = document.getElementById("phoneOtpError");
  if (!user || (!user.email && !user.discord_id) || !input || !codeInput) return;

  const code = (codeInput.value || "").replace(/\D/g, "");
  if (code.length !== 6) {
    if (errEl) {
      errEl.textContent = _t("toast.phoneOtpWrong");
      errEl.classList.add("visible");
    }
    codeInput.focus();
    return;
  }

  const formatted = formatPhoneNumber(input.value, selectedPhoneCountry);
  if (verifyBtn) {
    verifyBtn.disabled = true;
    verifyBtn.textContent = _t("acc.phoneOtpVerifying");
  }

  try {
    const res = await fetch("/api/user/phone/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email || "",
        discord_id: user.discord_id || "",
        phone_number: formatted,
        code
      })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const msg = data.code === "EXPIRED" ? _t("toast.phoneOtpExpired") : (data.message || _t("toast.phoneOtpWrong"));
      if (errEl) {
        errEl.textContent = msg;
        errEl.classList.add("visible");
      }
      codeInput.select();
      return;
    }

    const updatedUser = data.user ? { ...user, ...data.user } : { ...user, phone_number: formatted, phone_verified: true };
    setCurrentUser(updatedUser);
    input.value = updatedUser.phone_number || formatted;
    stopPhoneOtpCooldown();
    resetPhoneOtpDrawer();
    updatePhoneVerificationUI();
    showAccountToast(_t("toast.phoneOtpVerified"), false, true);
  } catch (err) {
    if (errEl) {
      errEl.textContent = _t("toast.phoneOtpWrong");
      errEl.classList.add("visible");
    }
  } finally {
    if (verifyBtn) {
      verifyBtn.disabled = false;
      verifyBtn.textContent = _t("acc.phoneOtpVerifyBtn");
    }
  }
}

function injectAccountSettingsModal() {
  if (document.getElementById("accountSettingsModal")) return;

  const modalHTML = `
    <div class="modal-backdrop" id="accountSettingsModal" onclick="if(event.target===this) closeSettingsModal()">
      <div class="modal-box account-modal-box">
        <div class="account-modal-header">
          <div>
            <h2 style="font-size:18px; font-weight:800; letter-spacing:-0.02em;" data-i18n="acc.title">Account & Preferences</h2>
            <p style="font-size:12px; color:var(--text-muted);" data-i18n="acc.subtitle">Manage your profile, security, and learning experience.</p>
          </div>
          <button type="button" class="btn btn-ghost modal-close-btn" onclick="closeSettingsModal()" aria-label="Close" style="font-size:16px;">✕</button>
        </div>

        <div class="account-modal-body">
          <div class="account-sidebar">
            <button class="account-tab-btn active" id="tabBtn-personal" onclick="switchSettingsTab('personal')">
              <svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              <span class="account-tab-label-full" data-i18n="acc.tabPersonal">Personal Information</span>
              <span class="account-tab-label-short" data-i18n="acc.tabPersonalShort">Profile</span>
            </button>

            <button class="account-tab-btn" id="tabBtn-security" onclick="switchSettingsTab('security')">
              <svg viewBox="0 0 24 24"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <span class="account-tab-label-full" data-i18n="acc.tabSecurity">Security</span>
              <span class="account-tab-label-short" data-i18n="acc.tabSecurityShort">Security</span>
            </button>

            <button class="account-tab-btn" id="tabBtn-progress" onclick="switchSettingsTab('progress')">
              <svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
              <span class="account-tab-label-full" data-i18n="acc.tabProgress">Study Progress</span>
              <span class="account-tab-label-short" data-i18n="acc.tabProgressShort">Progress</span>
            </button>

            <button class="account-tab-btn" id="tabBtn-settings" onclick="switchSettingsTab('settings')">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              <span class="account-tab-label-full" data-i18n="acc.tabSettings">Settings</span>
              <span class="account-tab-label-short" data-i18n="acc.tabSettingsShort">Settings</span>
            </button>
          </div>

          <div class="account-content-pane">
            <div id="accountToast" class="account-toast"></div>

            <div class="account-tab-panel active" id="tabPanel-personal">
              <h3 class="panel-title" data-i18n="acc.personalTitle">Personal Information</h3>
              <p class="panel-desc" data-i18n="acc.personalDesc">Update your identity and contact information visible on your Astrebar account.</p>

              <div class="profile-photo-container">
                <div id="profilePhotoDisplay"></div>
                <div class="profile-photo-actions">
                  <div class="profile-identity-row">
                    <div style="font-weight:600; font-size:14px;" data-i18n="acc.profilePhoto">Profile Photo</div>
                    <span id="profileIdentityBadges" style="display:inline-flex; flex-wrap:wrap; gap:5px;"></span>
                  </div>
                  <div style="font-size:12px; color:var(--text-muted);" data-i18n="acc.profilePhotoHint">Recommended: Square JPG or PNG. Max 2MB.</div>
                  <div class="profile-photo-btns">
                    <label class="btn btn-primary btn-sm" style="cursor:pointer;">
                      <span data-i18n="acc.uploadPhoto">Upload Photo</span>
                      <input type="file" id="photoFileInput" accept="image/*" style="display:none;" onchange="handlePhotoUpload(event)">
                    </label>
                    <button type="button" class="btn btn-ghost btn-sm" onclick="removePhoto()" data-i18n="acc.removePhoto">Remove</button>
                  </div>
                </div>
              </div>

              <form onsubmit="savePersonalInformation(event)">
                <div class="form-group">
                  <label for="accNameInput" data-i18n="acc.nameLabel">Name</label>
                  <input type="text" id="accNameInput" placeholder="Your full name" data-i18n-placeholder="acc.namePh" required>
                </div>

                <div class="form-group">
                  <div class="branch-label-row">
                    <label data-i18n="acc.branchLabel">Service Badge</label>
                    <button type="button" id="branchClearBtn" class="branch-clear-btn" onclick="clearServiceBranch()" data-i18n="acc.branchClear" style="display:none;">Clear badge</button>
                  </div>
                  <div class="branch-selector-grid" id="branchSelectorGrid">
                    <button type="button" class="branch-option-card" data-branch="army" onclick="selectServiceBranch('army')">
                      <span class="branch-option-dot"><img src="/badges/army.webp" alt="" class="branch-option-emblem" decoding="async"></span>
                      <span class="branch-option-name" data-i18n="badge.army">Royal Thai Army</span>
                      <span class="branch-option-check"><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span>
                    </button>
                    <button type="button" class="branch-option-card" data-branch="navy" onclick="selectServiceBranch('navy')">
                      <span class="branch-option-dot"><img src="/badges/navy.webp" alt="" class="branch-option-emblem" decoding="async"></span>
                      <span class="branch-option-name" data-i18n="badge.navy">Royal Thai Navy</span>
                      <span class="branch-option-check"><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span>
                    </button>
                    <button type="button" class="branch-option-card" data-branch="airforce" onclick="selectServiceBranch('airforce')">
                      <span class="branch-option-dot"><img src="/badges/airforce.webp" alt="" class="branch-option-emblem" decoding="async"></span>
                      <span class="branch-option-name" data-i18n="badge.airforce">Royal Thai Air Force</span>
                      <span class="branch-option-check"><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span>
                    </button>
                    <button type="button" class="branch-option-card" data-branch="police" onclick="selectServiceBranch('police')">
                      <span class="branch-option-dot"><img src="/badges/police.webp" alt="" class="branch-option-emblem" decoding="async"></span>
                      <span class="branch-option-name" data-i18n="badge.police">Royal Thai Police</span>
                      <span class="branch-option-check"><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span>
                    </button>
                  </div>
                  <div class="form-hint" data-i18n="acc.branchHint">Select your uniformed service branch badge displayed on your profile.</div>
                </div>

                <div class="form-group">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                    <label for="accEmailInput" style="margin-bottom:0;" data-i18n="acc.emailLabel">Email</label>
                    <span class="badge badge-success" style="font-size:10px; padding:2px 8px;" data-i18n="acc.verified">Verified</span>
                  </div>
                  <input type="email" id="accEmailInput" placeholder="your.email@example.com" required readonly style="opacity:0.85; background:var(--bg);">
                  <div class="form-hint" data-i18n="acc.emailHint">Used to log in and receive critical exam updates.</div>
                </div>

                <div class="form-group">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                    <label for="accPhoneInput" style="margin-bottom:0;" data-i18n="acc.phoneLabel">Phone Number</label>
                    <span id="phoneVerifiedBadge" class="badge badge-success" style="font-size:10px; padding:2px 8px; display:none;">Verified</span>
                  </div>
                  <div class="phone-field-row">
                    <div class="phone-input-wrapper" id="phoneInputWrapper">
                      <button type="button" class="phone-country-btn" id="phoneCountryBtn" onclick="toggleCountryDropdown(event)" aria-haspopup="listbox" aria-expanded="false" title="Thailand (+66)">
                        <span class="phone-country-iso" id="phoneCountryIso">TH</span>
                        <span class="phone-country-dial" id="phoneCountryDial">+66</span>
                        <svg class="phone-country-chevron" viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
                      </button>
                      <input type="tel" id="accPhoneInput" class="phone-number-input" placeholder="+66 12 345 6789" autocomplete="tel" oninput="handlePhoneInput(event)" onblur="handlePhoneBlur()">
                      <div class="phone-country-dropdown" id="phoneCountryDropdown" role="listbox">
                        <div class="phone-country-search-wrap">
                          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                          <input type="text" id="phoneCountrySearch" class="phone-country-search" placeholder="Search country or code..." data-i18n-placeholder="acc.phoneSearchPh" oninput="filterCountryList(this.value)" onkeydown="handleCountrySearchKeydown(event)" autocomplete="off">
                        </div>
                        <div class="phone-country-list" id="phoneCountryList"></div>
                      </div>
                    </div>
                    <button type="button" id="phoneSendOtpBtn" class="btn btn-outline phone-otp-send-btn" style="display:none;" onclick="requestPhoneOtp()" data-i18n="acc.phoneSendOtp">Send OTP</button>
                  </div>

                  <div class="phone-otp-channel-note" id="phoneOtpChannelNote"></div>

                  <div class="phone-otp-drawer" id="phoneOtpDrawer">
                    <div class="phone-otp-header">
                      <span class="phone-otp-title" data-i18n="acc.phoneOtpTitle">Verify mobile number</span>
                      <span class="phone-otp-ref" id="phoneOtpRef"></span>
                    </div>
                    <div class="phone-otp-desc" id="phoneOtpDesc"></div>
                    <div class="phone-otp-dev-banner" id="phoneOtpDevBanner"></div>
                    <div class="phone-otp-input-row">
                      <input type="text" id="phoneOtpCodeInput" class="phone-otp-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" data-i18n-placeholder="acc.phoneOtpPh" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,6)" onkeydown="if(event.key==='Enter'){event.preventDefault();verifyPhoneOtp();}">
                      <button type="button" id="phoneOtpVerifyBtn" class="btn btn-primary" onclick="verifyPhoneOtp()" data-i18n="acc.phoneOtpVerifyBtn">Verify OTP</button>
                    </div>
                    <div id="phoneOtpError" class="auth-error-msg"></div>
                  </div>

                  <div class="form-hint" data-i18n="acc.phoneHint">Verify your mobile number via SMS OTP to prevent fake numbers. Numbers starting with 0 auto-convert to international format.</div>
                </div>

                <div style="margin-top:24px;">
                  <button type="submit" class="btn btn-primary account-submit-btn" data-i18n="acc.savePersonalBtn">Save Personal Information</button>
                </div>
              </form>
            </div>

            <div class="account-tab-panel" id="tabPanel-security">
              <h3 class="panel-title" data-i18n="acc.securityTitle">Security</h3>
              <p class="panel-desc" data-i18n="acc.securityDesc">Manage your password and safeguard your account with multi-factor authentication.</p>

              <div class="security-card">
                <div class="security-card-header">
                  <div>
                    <h4 class="security-card-title" data-i18n="acc.changePwdTitle">Change Password</h4>
                    <p class="security-card-desc" data-i18n="acc.changePwdDesc">Choose a strong, unique password to prevent unauthorized access.</p>
                  </div>
                </div>

                <form onsubmit="handleChangePassword(event)" style="margin-top:14px;">
                  <div class="form-group">
                    <label for="currentPassword" data-i18n="acc.currentPwdLabel">Current Password</label>
                    <input type="password" id="currentPassword" placeholder="Enter current password" data-i18n-placeholder="acc.currentPwdPh" required>
                  </div>

                  <div class="form-group">
                    <label for="newPassword" data-i18n="acc.newPwdLabel">New Password</label>
                    <input type="password" id="newPassword" placeholder="Minimum 6 characters" data-i18n-placeholder="acc.newPwdPh" required oninput="checkPasswordStrength(this.value)">
                    <div id="pwdStrengthBar" style="height:4px; border-radius:2px; background:var(--border); margin-top:6px; overflow:hidden; transition:all 0.2s;">
                      <div id="pwdStrengthFill" style="height:100%; width:0%; background:var(--accent-red); transition:all 0.3s;"></div>
                    </div>
                    <div id="pwdStrengthText" class="form-hint" data-i18n="acc.pwdStrengthNone">Password strength: None</div>
                  </div>

                  <div class="form-group">
                    <label for="confirmPassword" data-i18n="acc.confirmPwdLabel">Confirm New Password</label>
                    <input type="password" id="confirmPassword" placeholder="Repeat new password" data-i18n-placeholder="acc.confirmPwdPh" required>
                  </div>

                  <button type="submit" class="btn btn-primary account-submit-btn" style="margin-top:6px;" data-i18n="acc.updatePwdBtn">Update Password</button>
                </form>
              </div>

              <div class="security-card">
                <div class="security-card-header">
                  <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <h4 class="security-card-title" style="margin-bottom:0;" data-i18n="acc.twoFaTitle">Two-Factor Authentication (2FA)</h4>
                      <span id="twoFaBadge" class="badge" data-i18n="acc.twoFaDisabled">Disabled</span>
                    </div>
                    <p class="security-card-desc" style="margin-top:6px;" data-i18n="acc.twoFaDesc">
                      Require a 6-digit verification code from Google Authenticator or Authy when signing in.
                    </p>
                  </div>
                  <button type="button" id="twoFaToggleBtn" class="btn btn-outline btn-sm" onclick="toggle2FASetupView()" data-i18n="acc.twoFaSetupBtn">Set up 2FA</button>
                </div>

                <div id="twoFaSetupDrawer" class="two-fa-setup-box" style="display:none;">
                  <div style="font-weight:700; font-size:14px; margin-bottom:6px;" data-i18n="acc.twoFaStep1">Step 1: Scan Authenticator QR Code</div>
                  <div style="font-size:12px; color:var(--text-muted);" data-i18n="acc.twoFaStep1Desc">
                    Open Google Authenticator, 1Password, or Authy on your phone and scan the code below.
                  </div>

                  <div class="qr-code-wrapper">
                    <div class="qr-code-graphic" id="twoFaQrContainer">
                      <span class="qr-code-loading" data-i18n="acc.twoFaLoadingQr">Generating QR code...</span>
                    </div>
                    <div style="flex:1; min-width:170px;">
                      <div style="font-size:12px; font-weight:600; margin-bottom:6px;" data-i18n="acc.twoFaCantScan">Can't scan? Enter this setup key manually:</div>
                      <div class="secret-key-badge" id="twoFaSecretText">•••• •••• •••• ••••</div>
                      <div style="display:flex; gap:6px; margin-top:8px; flex-wrap:wrap;">
                        <button type="button" class="btn btn-outline btn-sm" onclick="copySecretKey()" data-i18n="acc.twoFaCopyKey">Copy Key</button>
                        <button type="button" class="btn btn-ghost btn-sm" onclick="loadTwoFaSetupQR()" data-i18n="acc.twoFaRegenerate">New QR</button>
                      </div>
                    </div>
                  </div>

                  <div style="font-weight:700; font-size:14px; margin-top:14px; margin-bottom:6px;" data-i18n="acc.twoFaStep2">Step 2: Enter 6-digit Code</div>
                  <div class="two-fa-verify-row" style="max-width:340px;">
                    <input type="text" id="twoFaCodeInput" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" style="font-family:monospace; font-size:18px; letter-spacing:0.25em; text-align:center;" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,6)" onkeydown="if(event.key==='Enter'){event.preventDefault();confirmEnable2FA();}">
                    <button type="button" class="btn btn-primary" onclick="confirmEnable2FA()" data-i18n="acc.twoFaVerifyBtn">Verify & Enable</button>
                  </div>
                </div>
              </div>
            </div>

            <div class="account-tab-panel" id="tabPanel-progress">
              <h3 class="panel-title" data-i18n="acc.progressTitle">Study Progress</h3>
              <p class="panel-desc" data-i18n="acc.progressDesc">Track your completed PDF exams, Focus Timer history, study streak, and mistakes to review.</p>
              <div id="accountProgressContent"></div>
            </div>

            <div class="account-tab-panel" id="tabPanel-settings">
              <h3 class="panel-title" data-i18n="acc.settingsTitle">Settings</h3>
              <p class="panel-desc" data-i18n="acc.settingsDesc">Customize your interface language, visual theme, and learning preferences.</p>

              <div class="form-group" style="margin-bottom:28px;">
                <label for="languageSelect" data-i18n="acc.languageLabel">Language</label>
                <select id="languageSelect" onchange="changeLanguage(this.value)">
                  <option value="en">English (US)</option>
                  <option value="th">ภาษาไทย (Thai)</option>
                </select>
                <div class="form-hint" data-i18n="acc.languageHint">Controls exam terms, user interface, and mock test instructions.</div>
              </div>

              <div class="form-group" style="margin-bottom:28px;">
                <label data-i18n="acc.themeLabel">Theme</label>
                <div class="theme-selector-grid">
                  <div class="theme-option-card" data-theme-val="light" onclick="selectTheme('light')">
                    <svg viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="5"/>
                      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
                    </svg>
                    <div>
                      <div class="theme-option-name" data-i18n="acc.themeLight">Light Mode</div>
                      <div class="theme-option-desc" data-i18n="acc.themeLightDesc">Sun • High clarity</div>
                    </div>
                  </div>

                  <div class="theme-option-card" data-theme-val="dark" onclick="selectTheme('dark')">
                    <svg viewBox="0 0 24 24">
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                    </svg>
                    <div>
                      <div class="theme-option-name" data-i18n="acc.themeDark">Dark Mode</div>
                      <div class="theme-option-desc" data-i18n="acc.themeDarkDesc">Moon • Reduced glare</div>
                    </div>
                  </div>

                  <div class="theme-option-card" data-theme-val="system" onclick="selectTheme('system')">
                    <svg viewBox="0 0 24 24">
                      <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
                      <line x1="8" y1="21" x2="16" y2="21"/>
                      <line x1="12" y1="17" x2="12" y2="21"/>
                    </svg>
                    <div>
                      <div class="theme-option-name" data-i18n="acc.themeSystem">System</div>
                      <div class="theme-option-desc" data-i18n="acc.themeSystemDesc">Match OS preference</div>
                    </div>
                  </div>
                </div>
              </div>

              <div style="margin-bottom:24px;">
                <label style="font-size:14px; font-weight:700; margin-bottom:12px; display:block;" data-i18n="acc.otherPrefs">Other Preferences</label>

                <div class="setting-toggle-row">
                  <div class="setting-toggle-info">
                    <span class="setting-toggle-title" data-i18n="acc.prefRemindersTitle">Weekly Mock Exam Reminders</span>
                    <span class="setting-toggle-desc" data-i18n="acc.prefRemindersDesc">Get notified of newly added PDF drills and high-yield questions.</span>
                  </div>
                  <label class="switch">
                    <input type="checkbox" id="prefExamReminders" onchange="updatePref('examReminders', this.checked)">
                    <span class="slider"></span>
                  </label>
                </div>

                <div class="setting-toggle-row">
                  <div class="setting-toggle-info">
                    <span class="setting-toggle-title" data-i18n="acc.prefChimeTitle">Focus Timer Chime</span>
                    <span class="setting-toggle-desc" data-i18n="acc.prefChimeDesc">Play an audio notification when a study session concludes.</span>
                  </div>
                  <label class="switch">
                    <input type="checkbox" id="prefTimerChime" onchange="updatePref('timerChime', this.checked)">
                    <span class="slider"></span>
                  </label>
                </div>

                <div class="setting-toggle-row">
                  <div class="setting-toggle-info">
                    <span class="setting-toggle-title" data-i18n="acc.prefAutoSaveTitle">Auto-Save Practice Answers</span>
                    <span class="setting-toggle-desc" data-i18n="acc.prefAutoSaveDesc">Automatically retain answered questions and explanations on this device.</span>
                  </div>
                  <label class="switch">
                    <input type="checkbox" id="prefAutoSave" onchange="updatePref('autoSave', this.checked)">
                    <span class="slider"></span>
                  </label>
                </div>
              </div>

              <div style="padding-top:16px; border-top:1px solid var(--border); display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <div style="font-weight:600; font-size:13px;" data-i18n="acc.clearDataTitle">Clear Local Data</div>
                  <div style="font-size:12px; color:var(--text-muted);" data-i18n="acc.clearDataDesc">Reset saved checklist and timer history on this browser.</div>
                </div>
                <button type="button" class="btn btn-outline btn-sm" onclick="clearLocalStudyData()" data-i18n="acc.resetDataBtn">Reset Data</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML("beforeend", modalHTML);
}

function showAccountToast(msg, isError = false, saveToInbox = false) {
  if (typeof showToast === "function") {
    showToast({ type: isError ? "error" : "success", message: msg, saveToInbox });
    return;
  }
  const toast = document.getElementById("accountToast");
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `account-toast ${isError ? "error" : "success"}`;
  setTimeout(() => {
    toast.className = "account-toast";
  }, 3500);
}

function switchSettingsTab(tabName) {
  closeCountryDropdown();
  document.querySelectorAll(".account-tab-btn").forEach(btn => btn.classList.remove("active"));
  document.querySelectorAll(".account-tab-panel").forEach(p => p.classList.remove("active"));

  const targetBtn = document.getElementById(`tabBtn-${tabName}`);
  const targetPanel = document.getElementById(`tabPanel-${tabName}`);
  if (targetBtn) targetBtn.classList.add("active");
  if (targetPanel) targetPanel.classList.add("active");
  const pane = document.querySelector("#accountSettingsModal .account-content-pane");
  if (pane) pane.scrollTop = 0;
  if (tabName === "progress" && typeof renderAccountProgressTab === "function") {
    renderAccountProgressTab();
  }
}

function openSettingsModal(tab = "personal") {
  injectAccountSettingsModal();
  populateAccountModalData();
  switchSettingsTab(tab);

  const dropdown = document.getElementById("userDropdown");
  if (dropdown) dropdown.classList.remove("show");

  const modal = document.getElementById("accountSettingsModal");
  if (modal) modal.classList.add("open");
  syncModalScrollLock();
}

function closeSettingsModal() {
  closeCountryDropdown();
  pendingProfileBranch = null;
  const modal = document.getElementById("accountSettingsModal");
  if (modal) modal.classList.remove("open");
  syncModalScrollLock();
}

function populateAccountModalData() {
  const user = getCurrentUser();
  if (!user) return;

  pendingProfileBranch = normalizeUserBranch(user.service_branch);
  const nameInput = document.getElementById("accNameInput");
  const emailInput = document.getElementById("accEmailInput");
  if (nameInput) nameInput.value = user.full_name || "";
  if (emailInput) emailInput.value = user.email || "";
  initPhoneFieldValue(user.phone_number || "");

  updateProfilePhotoPreview(user);
  updateServiceBranchUI(user);
  update2FAStateUI(user.two_factor_enabled);

  const langSelect = document.getElementById("languageSelect");
  if (langSelect) langSelect.value = (typeof getCurrentLanguage === "function" ? getCurrentLanguage() : (user.language || "en"));

  updateThemeUI();

  const prefs = user.preferences || { examReminders: true, timerChime: true, autoSave: true };
  const examBox = document.getElementById("prefExamReminders");
  const chimeBox = document.getElementById("prefTimerChime");
  const autoSaveBox = document.getElementById("prefAutoSave");
  if (examBox) examBox.checked = prefs.examReminders !== false;
  if (chimeBox) chimeBox.checked = prefs.timerChime !== false;
  if (autoSaveBox) autoSaveBox.checked = prefs.autoSave !== false;
}

function updateProfilePhotoPreview(user) {
  const container = document.getElementById("profilePhotoDisplay");
  if (!container) return;
  const initial = (user.full_name || user.email || "U").charAt(0).toUpperCase();

  if (user.avatar_url) {
    container.innerHTML = `<img src="${user.avatar_url}" alt="${user.full_name}" class="profile-photo-preview" referrerpolicy="no-referrer">`;
  } else {
    container.innerHTML = `<div class="profile-photo-fallback">${initial}</div>`;
  }
}

function handlePhotoUpload(e) {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  if (file.size > 2 * 1024 * 1024) {
    showAccountToast(_t("toast.photoTooLarge"), true);
    return;
  }

  const reader = new FileReader();
  reader.onload = function(evt) {
    const dataUrl = evt.target.result;
    let user = getCurrentUser();
    if (!user) return;
    user.avatar_url = dataUrl;
    setCurrentUser(user);
    updateProfilePhotoPreview(user);
    showAccountToast(_t("toast.photoUpdated"));

    fetch("/api/user/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, avatar_url: dataUrl })
    }).catch(() => {});
  };
  reader.readAsDataURL(file);
}

function removePhoto() {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  let user = getCurrentUser();
  if (!user) return;
  user.avatar_url = "";
  setCurrentUser(user);
  updateProfilePhotoPreview(user);
  showAccountToast(_t("toast.photoRemoved"));

  fetch("/api/user/profile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: user.email, discord_id: user.discord_id || "", avatar_url: "" })
  }).catch(() => {});
}

function updateServiceBranchUI(user = getCurrentUser()) {
  const branch = pendingProfileBranch !== null
    ? pendingProfileBranch
    : normalizeUserBranch(user && user.service_branch);
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);

  document.querySelectorAll("#branchSelectorGrid .branch-option-card").forEach((card) => {
    const isActive = card.getAttribute("data-branch") === branch;
    card.classList.toggle("active", isActive);
    card.setAttribute("aria-pressed", isActive ? "true" : "false");
  });

  const clearBtn = document.getElementById("branchClearBtn");
  if (clearBtn) {
    clearBtn.style.display = branch ? "inline-flex" : "none";
  }

  const badgesWrap = document.getElementById("profileIdentityBadges");
  if (badgesWrap) {
    const adminHtml = isAdminUser(user) ? `<span class="badge badge-admin">${_t("nav.adminBadge")}</span>` : "";
    const previewUser = user ? { ...user, service_branch: branch } : null;
    const branchHtml = getUserBranchBadgeMarkup(previewUser);
    badgesWrap.innerHTML = `${adminHtml}${branchHtml}`;
  }
}

function selectServiceBranch(branchKey) {
  const user = getCurrentUser();
  if (!user) return;

  const currentDraft = pendingProfileBranch !== null
    ? pendingProfileBranch
    : normalizeUserBranch(user.service_branch);
  const requested = normalizeUserBranch(branchKey);
  if (!requested) return;

  pendingProfileBranch = requested === currentDraft ? "" : requested;
  updateServiceBranchUI(user);
}

function clearServiceBranch() {
  const user = getCurrentUser();
  if (!user) return;
  pendingProfileBranch = "";
  updateServiceBranchUI(user);
}

function shouldPromptBranchModal(user = getCurrentUser()) {
  if (!user) return false;
  return !user.branch_onboarded && !isAccountMarkedOnboardedLocal(user);
}

function injectBranchOnboardingModal() {
  if (document.getElementById("branchOnboardingModal")) return;

  const modalHtml = `
    <div class="modal-backdrop" id="branchOnboardingModal" onclick="if(event.target===this) skipOnboardingBranch()" role="dialog" aria-modal="true" aria-labelledby="branchOnboardTitle">
      <div class="modal-box branch-onboard-modal-box">
        <div class="branch-onboard-top">
          <div class="branch-onboard-brand">
            <span class="branch-onboard-mark" aria-hidden="true">
              <svg viewBox="0 0 336 498" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="0" y="0" width="72" height="291" rx="23" fill="currentColor" />
                <path d="M 124 0 L 143 0 L 144 1 L 146 1 L 150 4 L 151 4 L 156 9 L 158 13 L 158 15 L 159 16 L 159 20 L 160 21 L 160 159 L 155 167 L 155 169 L 146 186 L 146 188 L 140 199 L 140 201 L 134 212 L 134 214 L 125 231 L 125 233 L 119 244 L 119 246 L 109 266 L 104 272 L 104 273 L 95 282 L 93 282 L 91 280 L 89 276 L 89 274 L 88 273 L 88 17 L 89 16 L 89 14 L 91 10 L 98 3 L 104 0 L 124 0 Z" fill="currentColor" />
                <path d="M 211 0 L 231 0 L 237 3 L 244 10 L 246 14 L 246 16 L 247 17 L 247 273 L 246 274 L 246 276 L 244 280 L 242 282 L 240 282 L 231 273 L 231 272 L 226 266 L 216 246 L 216 244 L 210 233 L 210 231 L 201 214 L 201 212 L 195 201 L 195 199 L 189 188 L 189 186 L 180 169 L 180 167 L 175 159 L 175 21 L 176 20 L 176 16 L 177 15 L 177 13 L 179 9 L 184 4 L 185 4 L 189 1 L 191 1 L 192 0 L 211 0 Z" fill="currentColor" />
                <rect x="263" y="0" width="72" height="291" rx="23" fill="currentColor" />
                <path d="M 167 193 L 170 193 L 174 195 L 176 197 L 181 207 L 181 209 L 190 226 L 190 228 L 195 237 L 195 239 L 203 254 L 203 256 L 214 278 L 225 291 L 226 291 L 231 296 L 232 296 L 237 300 L 247 305 L 249 305 L 266 314 L 268 314 L 279 320 L 281 320 L 292 326 L 294 326 L 311 335 L 313 335 L 315 337 L 316 337 L 319 341 L 319 349 L 315 354 L 303 360 L 301 360 L 284 369 L 282 369 L 271 375 L 269 375 L 256 382 L 254 382 L 236 391 L 234 393 L 230 395 L 217 408 L 217 409 L 213 414 L 206 428 L 206 430 L 197 447 L 197 449 L 192 458 L 192 460 L 184 475 L 184 477 L 176 493 L 171 497 L 164 497 L 159 494 L 153 482 L 153 480 L 144 463 L 144 461 L 139 452 L 139 450 L 131 435 L 131 433 L 121 413 L 116 407 L 116 406 L 107 397 L 106 397 L 102 393 L 99 392 L 97 390 L 89 386 L 87 386 L 70 377 L 68 377 L 40 363 L 38 363 L 25 356 L 21 355 L 19 353 L 18 353 L 15 347 L 15 343 L 16 342 L 16 340 L 20 336 L 28 332 L 30 332 L 58 318 L 60 318 L 75 310 L 77 310 L 90 303 L 92 303 L 96 301 L 98 299 L 101 298 L 104 295 L 105 295 L 117 283 L 117 282 L 120 279 L 121 276 L 123 274 L 125 270 L 125 268 L 134 251 L 134 249 L 140 238 L 140 236 L 156 204 L 156 202 L 158 198 L 162 194 L 167 193 Z" fill="currentColor" />
              </svg>
            </span>
            <span class="branch-onboard-tag" data-i18n="onboard.tag">Profile Badge</span>
          </div>
          <button type="button" class="btn btn-ghost" onclick="skipOnboardingBranch()" style="font-size:16px; width:30px; padding:0;">✕</button>
        </div>

        <h2 class="branch-onboard-title" id="branchOnboardTitle" data-i18n-html="onboard.title">
          Choose your <span class="highlight-yellow">service</span> badge.
        </h2>
        <p class="branch-onboard-desc" data-i18n="onboard.desc">
          Select the Armed Forces or Police branch you want displayed on your profile. You can change this anytime in Personal Information.
        </p>

        <div class="branch-onboard-list" id="branchOnboardingList">
          <button type="button" class="branch-option-card branch-onboard-card" data-branch="army" onclick="pickOnboardingBranch('army')">
            <span class="branch-option-dot"><img src="/badges/army.webp" alt="" class="branch-option-emblem" decoding="async"></span>
            <span class="branch-option-name" data-i18n="badge.army">Royal Thai Army</span>
            <span class="branch-option-check"><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span>
          </button>
          <button type="button" class="branch-option-card branch-onboard-card" data-branch="navy" onclick="pickOnboardingBranch('navy')">
            <span class="branch-option-dot"><img src="/badges/navy.webp" alt="" class="branch-option-emblem" decoding="async"></span>
            <span class="branch-option-name" data-i18n="badge.navy">Royal Thai Navy</span>
            <span class="branch-option-check"><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span>
          </button>
          <button type="button" class="branch-option-card branch-onboard-card" data-branch="airforce" onclick="pickOnboardingBranch('airforce')">
            <span class="branch-option-dot"><img src="/badges/airforce.webp" alt="" class="branch-option-emblem" decoding="async"></span>
            <span class="branch-option-name" data-i18n="badge.airforce">Royal Thai Air Force</span>
            <span class="branch-option-check"><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span>
          </button>
          <button type="button" class="branch-option-card branch-onboard-card" data-branch="police" onclick="pickOnboardingBranch('police')">
            <span class="branch-option-dot"><img src="/badges/police.webp" alt="" class="branch-option-emblem" decoding="async"></span>
            <span class="branch-option-name" data-i18n="badge.police">Royal Thai Police</span>
            <span class="branch-option-check"><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span>
          </button>
        </div>

        <div class="branch-onboard-actions">
          <button type="button" class="btn btn-ghost" onclick="skipOnboardingBranch()" data-i18n="onboard.skipBtn">Skip for now</button>
          <button type="button" class="btn btn-primary" id="branchOnboardConfirmBtn" onclick="confirmOnboardingBranch()" disabled data-i18n="onboard.confirmBtn">Confirm Badge</button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML("beforeend", modalHtml);
}

function syncBranchOnboardingSelectionUI() {
  document.querySelectorAll("#branchOnboardingList .branch-onboard-card").forEach((card) => {
    const isActive = card.getAttribute("data-branch") === pendingOnboardingBranch;
    card.classList.toggle("active", isActive);
    card.setAttribute("aria-pressed", isActive ? "true" : "false");
  });
  const confirmBtn = document.getElementById("branchOnboardConfirmBtn");
  if (confirmBtn) {
    confirmBtn.disabled = !pendingOnboardingBranch;
  }
}

function openBranchOnboardingModal(onDone = null) {
  injectBranchOnboardingModal();
  branchModalOnDone = typeof onDone === "function" ? onDone : null;

  const modal = document.getElementById("branchOnboardingModal");
  if (!modal) return;

  if (typeof t === "function") {
    modal.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (k) el.textContent = t(k);
    });
    modal.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const k = el.getAttribute("data-i18n-html");
      if (k) el.innerHTML = t(k);
    });
  }

  const user = getCurrentUser();
  if (user) {
    user.branch_onboarded = true;
    markAccountOnboardedLocal(user);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    fetch("/api/user/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email || "",
        discord_id: user.discord_id || "",
        branch_onboarded: true
      })
    }).catch(() => {});
  }
  pendingOnboardingBranch = normalizeUserBranch(user && user.service_branch);
  syncBranchOnboardingSelectionUI();

  modal.classList.add("open");
  syncModalScrollLock();
}

function closeBranchOnboardingModal() {
  const modal = document.getElementById("branchOnboardingModal");
  if (modal) modal.classList.remove("open");
  syncModalScrollLock();
  const doneFn = branchModalOnDone;
  branchModalOnDone = null;
  if (typeof doneFn === "function") doneFn();
}

function pickOnboardingBranch(branchKey) {
  const requested = normalizeUserBranch(branchKey);
  pendingOnboardingBranch = pendingOnboardingBranch === requested ? "" : requested;
  syncBranchOnboardingSelectionUI();
}

function skipOnboardingBranch() {
  const user = getCurrentUser();
  if (user) {
    user.branch_onboarded = true;
    markAccountOnboardedLocal(user);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  }
  closeBranchOnboardingModal();
}

function confirmOnboardingBranch() {
  const branch = normalizeUserBranch(pendingOnboardingBranch);
  if (!branch) return;
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);

  let user = getCurrentUser();
  if (user) {
    user.service_branch = branch;
    user.branch_onboarded = true;
    markAccountOnboardedLocal(user);
    setCurrentUser(user);
    updateServiceBranchUI(user);

    fetch("/api/user/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email || "",
        discord_id: user.discord_id || "",
        service_branch: branch,
        branch_onboarded: true
      })
    }).catch(() => {});
  }

  closeBranchOnboardingModal();
  if (typeof showToast === "function") {
    showToast({ type: "success", message: _t("toast.badgeUpdated", { badge: _t(`badge.${branch}`) }) });
  }
}

function maybePromptBranchBadgeModal(user = getCurrentUser(), onDone = null) {
  if (shouldPromptBranchModal(user)) {
    openBranchOnboardingModal(onDone);
  } else if (typeof onDone === "function") {
    onDone();
  }
}

async function savePersonalInformation(e) {
  e.preventDefault();
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  let user = getCurrentUser();
  if (!user) return;
  const newName = document.getElementById("accNameInput").value.trim();
  const phoneInput = document.getElementById("accPhoneInput");
  const newPhone = formatPhoneNumber(phoneInput.value, selectedPhoneCountry);
  phoneInput.value = newPhone;

  // Enforce OTP verification for any non-empty phone number that isn't already verified
  if (newPhone && !isCurrentPhoneVerified(newPhone)) {
    showAccountToast(_t("toast.phoneOtpRequired"), true);
    const sendBtn = document.getElementById("phoneSendOtpBtn");
    const otpInput = document.getElementById("phoneOtpCodeInput");
    const drawer = document.getElementById("phoneOtpDrawer");
    if (drawer && drawer.classList.contains("open") && otpInput) {
      otpInput.focus();
    } else if (sendBtn) {
      sendBtn.focus();
    }
    return;
  }

  const nextBranch = pendingProfileBranch !== null
    ? pendingProfileBranch
    : normalizeUserBranch(user.service_branch);

  try {
    const res = await fetch("/api/user/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email,
        discord_id: user.discord_id || "",
        full_name: newName,
        phone_number: newPhone,
        avatar_url: user.avatar_url,
        service_branch: nextBranch,
        branch_onboarded: true
      })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      showAccountToast(data.code === "PHONE_OTP_REQUIRED" ? _t("toast.phoneOtpRequired") : (data.message || "Failed to update profile"), true);
      return;
    }

    user.full_name = newName;
    user.phone_number = newPhone;
    user.service_branch = nextBranch;
    user.branch_onboarded = true;
    markAccountOnboardedLocal(user);
    if (!newPhone) user.phone_verified = false;
    if (data.user) {
      user = { ...user, ...data.user };
    }
    pendingProfileBranch = normalizeUserBranch(user.service_branch);
    setCurrentUser(user);
    updateProfilePhotoPreview(user);
    updateServiceBranchUI(user);
    updatePhoneVerificationUI();
    showAccountToast(_t("toast.personalSaved"), false, true);
  } catch (err) {
    showAccountToast("Failed to update profile", true);
  }
}

function checkPasswordStrength(pwd) {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const bar = document.getElementById("pwdStrengthFill");
  const text = document.getElementById("pwdStrengthText");
  if (!bar || !text) return;

  if (!pwd) {
    bar.style.width = "0%";
    text.textContent = _t("acc.pwdStrengthNone");
    return;
  }

  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 10) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  if (score <= 1) {
    bar.style.width = "25%";
    bar.style.backgroundColor = "var(--accent-red)";
    text.textContent = _t("acc.pwdStrengthWeak");
  } else if (score === 2 || score === 3) {
    bar.style.width = "65%";
    bar.style.backgroundColor = "var(--accent-yellow)";
    text.textContent = _t("acc.pwdStrengthGood");
  } else {
    bar.style.width = "100%";
    bar.style.backgroundColor = "var(--accent-green)";
    text.textContent = _t("acc.pwdStrengthStrong");
  }
}

async function handleChangePassword(e) {
  e.preventDefault();
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const current = document.getElementById("currentPassword").value;
  const newPwd = document.getElementById("newPassword").value;
  const confirm = document.getElementById("confirmPassword").value;

  if (newPwd !== confirm) {
    showAccountToast(_t("toast.pwdMismatch"), true);
    return;
  }
  if (newPwd.length < 6) {
    showAccountToast(_t("toast.pwdShort"), true);
    return;
  }

  const user = getCurrentUser();
  if (user && user.email) {
    try {
      const res = await fetch("/api/user/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          current_password: current,
          new_password: newPwd
        })
      });
      const data = await res.json();
      if (data.success) {
        showAccountToast(_t("toast.pwdUpdated"), false, true);
        e.target.reset();
        checkPasswordStrength("");
      } else {
        showAccountToast(data.message || _t("toast.pwdFailed"), true);
      }
      return;
    } catch (err) {}
  }

  showAccountToast(_t("toast.pwdFailed"), true);
}

function update2FAStateUI(isEnabled) {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const badge = document.getElementById("twoFaBadge");
  const toggleBtn = document.getElementById("twoFaToggleBtn");
  const drawer = document.getElementById("twoFaSetupDrawer");

  if (badge) {
    badge.textContent = isEnabled ? _t("acc.twoFaActive") : _t("acc.twoFaDisabled");
    badge.className = `badge ${isEnabled ? "badge-success" : ""}`;
  }
  if (toggleBtn) {
    toggleBtn.textContent = isEnabled ? _t("acc.twoFaDisableBtn") : _t("acc.twoFaSetupBtn");
    toggleBtn.className = isEnabled ? "btn btn-danger btn-sm" : "btn btn-outline btn-sm";
  }
  if (drawer) {
    drawer.style.display = "none";
  }
}

let activeTwoFaRawSecret = "";

async function loadTwoFaSetupQR() {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const qrContainer = document.getElementById("twoFaQrContainer");
  const secretEl = document.getElementById("twoFaSecretText");
  const codeInput = document.getElementById("twoFaCodeInput");
  const user = getCurrentUser();
  if (!user || !user.email) return;

  if (qrContainer) qrContainer.innerHTML = `<div class="sk qr-skeleton-box" aria-busy="true" aria-label="${_t("acc.twoFaLoadingQr")}"></div>`;
  if (secretEl) secretEl.textContent = "•••• •••• •••• ••••";
  if (codeInput) codeInput.value = "";
  activeTwoFaRawSecret = "";

  try {
    const res = await fetch("/api/user/2fa/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email })
    });
    const data = await res.json();
    if (data.success && data.qrDataUrl && data.secret) {
      activeTwoFaRawSecret = data.secret;
      if (qrContainer) {
        qrContainer.innerHTML = `<img src="${data.qrDataUrl}" alt="2FA Authenticator QR Code">`;
      }
      if (secretEl) {
        secretEl.textContent = data.formattedSecret || data.secret;
      }
    } else {
      showAccountToast(data.message || _t("toast.twoFaSetupError"), true);
    }
  } catch (err) {
    showAccountToast(_t("toast.twoFaSetupError"), true);
  }
}

async function toggle2FASetupView() {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const user = getCurrentUser() || {};
  if (user.two_factor_enabled) {
    const confirmed = typeof showConfirm === "function"
      ? await showConfirm({
          title: _t("confirm.disable2faTitle"),
          message: _t("confirm.disable2fa"),
          confirmText: _t("confirm.disableBtn"),
          danger: true
        })
      : false;
    if (confirmed) {
      try {
        await fetch("/api/user/2fa/disable", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: user.email })
        });
      } catch (e) {}
      user.two_factor_enabled = false;
      setCurrentUser(user);
      update2FAStateUI(false);
      showAccountToast(_t("toast.twoFaDisabled"), false, true);
    }
  } else {
    const drawer = document.getElementById("twoFaSetupDrawer");
    if (drawer) {
      const opening = drawer.style.display === "none";
      drawer.style.display = opening ? "block" : "none";
      if (opening) {
        await loadTwoFaSetupQR();
      }
    }
  }
}

function copySecretKey() {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const key = activeTwoFaRawSecret || (document.getElementById("twoFaSecretText")?.textContent || "").replace(/\s+/g, "");
  if (!key || key.includes("•")) return;
  navigator.clipboard?.writeText(key).then(() => {
    showAccountToast(_t("toast.keyCopied"));
  }).catch(() => {
    showAccountToast(_t("toast.keyFallback", { key }));
  });
}

async function confirmEnable2FA() {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const codeInput = document.getElementById("twoFaCodeInput");
  const code = (codeInput?.value || "").replace(/\D/g, "");
  if (code.length !== 6) {
    showAccountToast(_t("toast.twoFaInvalidCode"), true);
    codeInput?.focus();
    return;
  }

  let user = getCurrentUser();
  if (!user || !user.email) return;
  try {
    const res = await fetch("/api/user/2fa/verify-setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, code })
    });
    const data = await res.json();
    if (data.success && data.enabled) {
      user.two_factor_enabled = true;
      activeTwoFaRawSecret = "";
      if (codeInput) codeInput.value = "";
      setCurrentUser(user);
      update2FAStateUI(true);
      showAccountToast(_t("toast.twoFaEnabled"), false, true);
    } else {
      showAccountToast(data.message || _t("toast.twoFaInvalidCode"), true);
      codeInput?.select();
    }
  } catch (err) {
    showAccountToast(_t("toast.twoFaSetupError"), true);
  }
}

function changeLanguage(lang) {
  const normalized = lang === "th" ? "th" : "en";
  const user = getCurrentUser();
  if (user) {
    user.language = normalized;
    setCurrentUser(user);
    saveUserSettings({ language: normalized });
  }
  if (typeof applyLanguage === "function") {
    applyLanguage(normalized);
  }
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  showAccountToast(_t("toast.langChanged"));
}

function selectTheme(theme) {
  applyTheme(theme, true);
  const user = getCurrentUser();
  if (user) {
    user.theme = theme;
    setCurrentUser(user);
    saveUserSettings({ theme });
  }
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const modeKey = theme === "dark" ? "acc.themeDark" : (theme === "light" ? "acc.themeLight" : "acc.themeSystem");
  showAccountToast(_t("toast.themeChanged", { mode: _t(modeKey) }));
}

function updatePref(key, val) {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  let user = getCurrentUser() || {};
  if (!user.preferences) user.preferences = {};
  user.preferences[key] = val;
  setCurrentUser(user);
  saveUserSettings({ preferences: user.preferences });
  showAccountToast(_t("toast.prefSaved"));
}

async function saveUserSettings(settingsPayload) {
  const user = getCurrentUser();
  if (!user || !user.email) return;
  try {
    await fetch("/api/user/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, ...settingsPayload })
    });
  } catch (e) {}
}

async function clearLocalStudyData() {
  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const confirmed = typeof showConfirm === "function"
    ? await showConfirm({
        title: _t("confirm.clearDataTitle"),
        message: _t("confirm.clearData"),
        confirmText: _t("confirm.resetBtn"),
        danger: true
      })
    : false;
  if (confirmed) {
    localStorage.removeItem("astrebar_checklist");
    localStorage.removeItem("astrebar_focus_timer");
    localStorage.removeItem("astrebar_study_progress");
    showAccountToast(_t("toast.dataReset"), false, true);
    setTimeout(() => window.location.reload(), 650);
  }
}

function toggleQuickLanguage() {
  const currentLang = typeof getCurrentLanguage === "function" ? getCurrentLanguage() : "en";
  const nextLang = currentLang === "th" ? "en" : "th";
  changeLanguage(nextLang);
}

function renderAuthNavbar() {
  const navRight = document.querySelector(".nav-right");
  if (!navRight) return;

  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const currentLang = typeof getCurrentLanguage === "function" ? getCurrentLanguage() : "en";
  const quickLangBtnHtml = `
    <button type="button" class="lang-quick-toggle" id="headerLangToggle" onclick="toggleQuickLanguage()" title="${currentLang === 'th' ? _t('lang.switchToEn') : _t('lang.switchToTh')}">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10"/>
        <line x1="2" y1="12" x2="22" y2="12"/>
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
      </svg>
      <span>${currentLang === "th" ? "TH" : "EN"}</span>
    </button>
  `;
  const quickThemeBtnHtml = `
    <button type="button" class="theme-quick-toggle" id="headerThemeToggle" onclick="toggleQuickTheme()" title="${isDark ? _t('theme.toLight') : _t('theme.toDark')}">
      ${isDark 
        ? `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>`
        : `<svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`}
    </button>
  `;

  const quickNotifHtml = typeof getNotifBellMarkup === "function" ? getNotifBellMarkup() : "";
  const user = getCurrentUser();
  if (user) {
    const initial = (user.full_name || user.email || "U").charAt(0).toUpperCase();
    const avatarMarkup = user.avatar_url
      ? `<img src="${user.avatar_url}" alt="${user.full_name}" class="user-avatar" referrerpolicy="no-referrer">`
      : `<div class="user-avatar-fallback">${initial}</div>`;

    const adminBadgeHtml = isAdminUser(user) ? `<span class="badge badge-admin">${_t("nav.adminBadge")}</span>` : "";
    const branchBadgeHtml = getUserBranchBadgeMarkup(user);
    const pillBadgeHtml = getUserBranchBadgeMarkup(user, "user-pill-badge") || (isAdminUser(user) ? `<span class="badge badge-admin user-pill-badge">${_t("nav.adminBadge")}</span>` : "");

    navRight.innerHTML = `
      ${quickNotifHtml}
      ${quickLangBtnHtml}
      ${quickThemeBtnHtml}
      <div class="user-menu-container">
        <div class="user-pill" onclick="toggleUserDropdown(event)">
          ${avatarMarkup}
          <span class="user-name">${user.full_name}</span>
          ${pillBadgeHtml}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text-muted);"><path d="m6 9 6 6 6-6"/></svg>
        </div>

        <div class="dropdown-menu" id="userDropdown">
          <div style="padding: 10px 16px 12px; border-bottom: 1px solid var(--border); margin-bottom: 8px;">
            <div style="font-weight:700; font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:2px;">${user.full_name}</div>
            <div style="font-size:12px; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${user.email}</div>
            ${(adminBadgeHtml || branchBadgeHtml) ? `<div class="dropdown-user-badges">${adminBadgeHtml}${branchBadgeHtml}</div>` : ""}
          </div>

          <button class="dropdown-item" onclick="openSettingsModal('personal')">
            <svg class="dropdown-icon" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            ${_t("nav.personal")}
          </button>

          <button class="dropdown-item" onclick="openSettingsModal('progress')">
            <svg class="dropdown-icon" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            ${_t("nav.progress")}
          </button>

          <button class="dropdown-item" onclick="openSettingsModal('security')">
            <svg class="dropdown-icon" viewBox="0 0 24 24"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            ${_t("nav.security")}
          </button>

          <button class="dropdown-item" onclick="openSettingsModal('settings')">
            <svg class="dropdown-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            ${_t("nav.settings")}
          </button>

          <div class="dropdown-divider"></div>

          <button class="dropdown-item" onclick="signOutUser()" style="color: var(--accent-red);">
            <svg class="dropdown-icon" viewBox="0 0 24 24" style="stroke:var(--accent-red);"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            ${_t("nav.logout")}
          </button>
        </div>
      </div>
    `;
  } else {
    navRight.innerHTML = `
      ${quickNotifHtml}
      ${quickLangBtnHtml}
      ${quickThemeBtnHtml}
      <button type="button" class="btn btn-ghost nav-login-btn" onclick="openAuthModal(false)">${_t("nav.login")}</button>
      <button type="button" class="btn btn-primary nav-join-btn" onclick="openAuthModal(true)">${_t("nav.join")}</button>
    `;
  }

  if (typeof renderNotificationMenu === "function") {
    renderNotificationMenu();
  }
  if (typeof renderMobileNavDrawer === "function") {
    renderMobileNavDrawer();
  }
  document.documentElement.classList.remove("nav-pending");
}

function escapeDrawerHtml(val) {
  return String(val ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]
  ));
}

function normalizeDrawerPath(pathname) {
  if (!pathname || pathname === "/") return "/index.html";
  return pathname.replace(/\/+$/, "").toLowerCase() || "/index.html";
}

function injectMobileNavDrawer() {
  if (document.getElementById("mobileNavDrawer") || !document.body) return;
  const backdrop = document.createElement("div");
  backdrop.id = "mobileNavBackdrop";
  backdrop.className = "mobile-drawer-backdrop";
  backdrop.setAttribute("aria-hidden", "true");
  backdrop.addEventListener("click", closeMobileNavDrawer);

  const drawer = document.createElement("aside");
  drawer.id = "mobileNavDrawer";
  drawer.className = "mobile-drawer mobile-drawer-vanilla";
  drawer.setAttribute("role", "dialog");
  drawer.setAttribute("aria-modal", "true");
  drawer.setAttribute("aria-hidden", "true");

  document.body.appendChild(backdrop);
  document.body.appendChild(drawer);

  const mqDesktop = window.matchMedia("(min-width: 769px)");
  const onDesktopChange = (e) => {
    if (e.matches) closeMobileNavDrawer();
  };
  if (mqDesktop.addEventListener) mqDesktop.addEventListener("change", onDesktopChange);
  else if (mqDesktop.addListener) mqDesktop.addListener(onDesktopChange);
}

function renderMobileNavDrawer() {
  injectMobileNavDrawer();
  const drawer = document.getElementById("mobileNavDrawer");
  if (!drawer) return;

  const _t = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const isErrorPage = document.body?.getAttribute("data-error-page") === "true";
  const currentNorm = normalizeDrawerPath(window.location.pathname);
  const currentLang = typeof getCurrentLanguage === "function" ? getCurrentLanguage() : "en";
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const user = getCurrentUser();

  const menuBtn = document.getElementById("mobileMenuBtn");
  if (menuBtn) menuBtn.setAttribute("aria-label", _t("nav.openMenu"));
  drawer.setAttribute("aria-label", _t("nav.menu"));

  const items = [
    { href: "/index.html", norm: "/index.html", label: _t("nav.home") },
    { href: "/mock-test.html", norm: "/mock-test.html", label: _t("nav.mock") },
    { href: "/practice.html", norm: "/practice.html", label: _t("nav.practice") },
    { href: "/resource.html", norm: "/resource.html", label: _t("nav.resource") },
    { href: "/uniform.html", norm: "/uniform.html", label: _t("nav.uniform") },
    { href: "/about.html", norm: "/about.html", label: _t("nav.about") },
  ];

  const navHtml = items.map((item) => {
    const isActive = !isErrorPage && currentNorm === item.norm;
    return `<a href="${item.href}" class="mobile-drawer-link${isActive ? " active" : ""}"${isActive ? ' aria-current="page"' : ""} onclick="closeMobileNavDrawer()">${escapeDrawerHtml(item.label)}</a>`;
  }).join("");

  const themeIcon = isDark
    ? `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>`
    : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;

  const brandMark = `<svg width="15" height="22" viewBox="0 0 336 498" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="0" y="0" width="72" height="291" rx="23" fill="currentColor"/><path d="M 124 0 L 143 0 L 144 1 L 146 1 L 150 4 L 151 4 L 156 9 L 158 13 L 158 15 L 159 16 L 159 20 L 160 21 L 160 159 L 155 167 L 155 169 L 146 186 L 146 188 L 140 199 L 140 201 L 134 212 L 134 214 L 125 231 L 125 233 L 119 244 L 119 246 L 109 266 L 104 272 L 104 273 L 95 282 L 93 282 L 91 280 L 89 276 L 89 274 L 88 273 L 88 17 L 89 16 L 89 14 L 91 10 L 98 3 L 104 0 L 124 0 Z" fill="currentColor"/><path d="M 211 0 L 231 0 L 237 3 L 244 10 L 246 14 L 246 16 L 247 17 L 247 273 L 246 274 L 246 276 L 244 280 L 242 282 L 240 282 L 231 273 L 231 272 L 226 266 L 216 246 L 216 244 L 210 233 L 210 231 L 201 214 L 201 212 L 195 201 L 195 199 L 189 188 L 189 186 L 180 169 L 180 167 L 175 159 L 175 21 L 176 20 L 176 16 L 177 15 L 177 13 L 179 9 L 184 4 L 185 4 L 189 1 L 191 1 L 192 0 L 211 0 Z" fill="currentColor"/><rect x="263" y="0" width="72" height="291" rx="23" fill="currentColor"/><path d="M 167 193 L 170 193 L 174 195 L 176 197 L 181 207 L 181 209 L 190 226 L 190 228 L 195 237 L 195 239 L 203 254 L 203 256 L 214 278 L 225 291 L 226 291 L 231 296 L 232 296 L 237 300 L 247 305 L 249 305 L 266 314 L 268 314 L 279 320 L 281 320 L 292 326 L 294 326 L 311 335 L 313 335 L 315 337 L 316 337 L 319 341 L 319 349 L 315 354 L 303 360 L 301 360 L 284 369 L 282 369 L 271 375 L 269 375 L 256 382 L 254 382 L 236 391 L 234 393 L 230 395 L 217 408 L 217 409 L 213 414 L 206 428 L 206 430 L 197 447 L 197 449 L 192 458 L 192 460 L 184 475 L 184 477 L 176 493 L 171 497 L 164 497 L 159 494 L 153 482 L 153 480 L 144 463 L 144 461 L 139 452 L 139 450 L 131 435 L 131 433 L 121 413 L 116 407 L 116 406 L 107 397 L 106 397 L 102 393 L 99 392 L 97 390 L 89 386 L 87 386 L 70 377 L 68 377 L 40 363 L 38 363 L 25 356 L 21 355 L 19 353 L 18 353 L 15 347 L 15 343 L 16 342 L 16 340 L 20 336 L 28 332 L 30 332 L 58 318 L 60 318 L 75 310 L 77 310 L 90 303 L 92 303 L 96 301 L 98 299 L 101 298 L 104 295 L 105 295 L 117 283 L 117 282 L 120 279 L 121 276 L 123 274 L 125 270 L 125 268 L 134 251 L 134 249 L 140 238 L 140 236 L 156 204 L 156 202 L 158 198 L 162 194 L 167 193 Z" fill="currentColor"/></svg>`;

  let footerHtml = "";
  if (!isErrorPage) {
    if (user) {
      const initial = escapeDrawerHtml((user.full_name || user.email || "U").charAt(0).toUpperCase());
      const safeName = escapeDrawerHtml(user.full_name || user.email || "");
      const safeEmail = escapeDrawerHtml(user.email || "");
      const avatarHtml = user.avatar_url
        ? `<img src="${escapeDrawerHtml(user.avatar_url)}" alt="${safeName}" class="user-avatar mobile-drawer-avatar" referrerpolicy="no-referrer">`
        : `<div class="user-avatar-fallback mobile-drawer-avatar">${initial}</div>`;
      const adminBadge = isAdminUser(user) ? `<span class="badge badge-admin">${_t("nav.adminBadge")}</span>` : "";
      const branchBadge = getUserBranchBadgeMarkup(user);
      footerHtml = `
        <div class="mobile-drawer-footer">
          <div class="mobile-drawer-user">
            ${avatarHtml}
            <div class="mobile-drawer-user-meta">
              <div class="mobile-drawer-user-name">${safeName}</div>
              <div class="mobile-drawer-user-email">${safeEmail}</div>
              ${(adminBadge || branchBadge) ? `<div class="dropdown-user-badges">${adminBadge}${branchBadge}</div>` : ""}
            </div>
          </div>
          <button type="button" class="btn btn-outline mobile-drawer-cta" onclick="closeMobileNavDrawer(); openSettingsModal('personal');">${escapeDrawerHtml(_t("nav.account"))}</button>
          <button type="button" class="btn btn-danger mobile-drawer-cta" onclick="closeMobileNavDrawer(); signOutUser();">${escapeDrawerHtml(_t("nav.logout"))}</button>
        </div>
      `;
    } else {
      footerHtml = `
        <div class="mobile-drawer-footer">
          <div class="mobile-drawer-auth-row">
            <button type="button" class="btn btn-outline mobile-drawer-cta" onclick="closeMobileNavDrawer(); openAuthModal(false);">${escapeDrawerHtml(_t("nav.login"))}</button>
            <button type="button" class="btn btn-primary mobile-drawer-cta" onclick="closeMobileNavDrawer(); openAuthModal(true);">${escapeDrawerHtml(_t("nav.join"))}</button>
          </div>
        </div>
      `;
    }
  }

  drawer.innerHTML = `
    <div class="mobile-drawer-header">
      <div class="mobile-drawer-brand">
        ${brandMark}
        <span>${escapeDrawerHtml(_t("nav.menu"))}</span>
      </div>
      <button type="button" class="mobile-drawer-close" onclick="closeMobileNavDrawer()" aria-label="${escapeDrawerHtml(_t("nav.closeMenu"))}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>
    <nav class="mobile-drawer-nav" aria-label="${escapeDrawerHtml(_t("nav.menu"))}">${navHtml}</nav>
    <div class="mobile-drawer-prefs">
      <button type="button" class="mobile-drawer-pref-btn" onclick="toggleQuickLanguage()" title="${escapeDrawerHtml(currentLang === "th" ? _t("lang.switchToEn") : _t("lang.switchToTh"))}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
        <span>${currentLang === "th" ? "ไทย (TH)" : "EN / ไทย"}</span>
      </button>
      <button type="button" class="mobile-drawer-pref-btn" onclick="toggleQuickTheme()" title="${escapeDrawerHtml(isDark ? _t("theme.toLight") : _t("theme.toDark"))}">
        ${themeIcon}
        <span>${escapeDrawerHtml(_t(isDark ? "nav.themeLight" : "nav.themeDark"))}</span>
      </button>
    </div>
    ${footerHtml}
  `;
}

function openMobileNavDrawer() {
  renderMobileNavDrawer();
  const backdrop = document.getElementById("mobileNavBackdrop");
  const drawer = document.getElementById("mobileNavDrawer");
  const btn = document.getElementById("mobileMenuBtn");
  if (!drawer || !backdrop) return;
  backdrop.classList.add("open");
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  if (btn) btn.setAttribute("aria-expanded", "true");
  document.documentElement.classList.add("drawer-open");
  document.body.classList.add("drawer-open");
}

function closeMobileNavDrawer() {
  const backdrop = document.getElementById("mobileNavBackdrop");
  const drawer = document.getElementById("mobileNavDrawer");
  const btn = document.getElementById("mobileMenuBtn");
  if (backdrop) backdrop.classList.remove("open");
  if (drawer) {
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
  }
  if (btn) btn.setAttribute("aria-expanded", "false");
  document.documentElement.classList.remove("drawer-open");
  document.body.classList.remove("drawer-open");
}

function toggleMobileNavDrawer() {
  const drawer = document.getElementById("mobileNavDrawer");
  if (drawer && drawer.classList.contains("open")) {
    closeMobileNavDrawer();
  } else {
    openMobileNavDrawer();
  }
}

window.renderMobileNavDrawer = renderMobileNavDrawer;
window.openMobileNavDrawer = openMobileNavDrawer;
window.closeMobileNavDrawer = closeMobileNavDrawer;
window.toggleMobileNavDrawer = toggleMobileNavDrawer;

function toggleUserDropdown(e) {
  if (e) e.stopPropagation();
  if (typeof closeNotificationMenu === "function") closeNotificationMenu();
  const dropdown = document.getElementById("userDropdown");
  if (dropdown) dropdown.classList.toggle("show");
}

document.addEventListener("click", (e) => {
  const dropdown = document.getElementById("userDropdown");
  if (dropdown && dropdown.classList.contains("show")) {
    const isClickInside = e.target.closest(".user-menu-container");
    if (!isClickInside) {
      dropdown.classList.remove("show");
    }
  }

  const countryDropdown = document.getElementById("phoneCountryDropdown");
  if (countryDropdown && countryDropdown.classList.contains("open")) {
    const isClickInsidePhone = e.target.closest("#phoneInputWrapper");
    if (!isClickInsidePhone) {
      closeCountryDropdown();
    }
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    const mobileDrawer = document.getElementById("mobileNavDrawer");
    if (mobileDrawer && mobileDrawer.classList.contains("open")) {
      closeMobileNavDrawer();
      return;
    }
    const countryDropdown = document.getElementById("phoneCountryDropdown");
    if (countryDropdown && countryDropdown.classList.contains("open")) {
      closeCountryDropdown();
      return;
    }
    const onboardModal = document.getElementById("branchOnboardingModal");
    if (onboardModal && onboardModal.classList.contains("open")) {
      skipOnboardingBranch();
      return;
    }
    closeSettingsModal();
    closeAuthModal();
  }
});

// Synchronously hydrate navbar & i18n immediately (scripts sit at end of body) to eliminate initial paint flicker
(function hydrateInitialShell() {
  renderAuthNavbar();
  if (typeof applyLanguage === "function" && typeof getCurrentLanguage === "function") {
    applyLanguage(getCurrentLanguage());
  } else {
    document.documentElement.classList.remove("i18n-pending");
  }
})();

document.addEventListener("DOMContentLoaded", () => {
  injectAuthModal();
  injectAccountSettingsModal();
  if (typeof applyLanguage === "function" && typeof getCurrentLanguage === "function") {
    const lang = getCurrentLanguage();
    const authModal = document.getElementById("authModal");
    const accModal = document.getElementById("accountSettingsModal");
    if (lang === "th") {
      [authModal, accModal].forEach((root) => {
        if (!root) return;
        root.querySelectorAll("[data-i18n]").forEach((el) => {
          const key = el.getAttribute("data-i18n");
          if (key) el.textContent = t(key);
        });
        root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
          const key = el.getAttribute("data-i18n-placeholder");
          if (key) el.setAttribute("placeholder", t(key));
        });
      });
    }
  }
  initLogoutBackGuard();
  syncCurrentUserFromServer();
  checkDiscordOAuthCallback();
  try {
    if (sessionStorage.getItem(BRANCH_MODAL_PROMPT_KEY) === "1") {
      sessionStorage.removeItem(BRANCH_MODAL_PROMPT_KEY);
      maybePromptBranchBadgeModal(getCurrentUser());
    }
  } catch (e) {}
});
