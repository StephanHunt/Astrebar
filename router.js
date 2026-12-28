(function () {
  const SKELETON_THRESHOLD_MS = 110;
  let activeAbortController = null;
  let isShowingErrorView = document.body?.getAttribute("data-error-page") === "true";

  function _rt(key, vars) {
    return typeof t === "function" ? t(key, vars) : key;
  }

  function _rEsc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]
    ));
  }

  function normalizePathname(pathname) {
    if (!pathname || pathname === "/") return "/index.html";
    return pathname.replace(/\/+$/, "") || "/index.html";
  }

  function getPageKeyFromPath(pathname) {
    const norm = normalizePathname(pathname).toLowerCase();
    if (norm === "/index.html") return "home";
    if (norm === "/mock-test.html") return "mock";
    if (norm === "/practice.html") return "practice";
    if (norm === "/resource.html") return "resource";
    if (norm === "/uniform.html") return "uniform";
    if (norm === "/about.html") return "about";
    return "generic";
  }

  function buildHomeSkeleton() {
    const calloutRows = Array.from({ length: 3 }, () => `
      <div class="callout sk-callout">
        <span class="sk sk-callout-icon"></span>
        <span class="callout-body" style="display:flex;flex-direction:column;gap:8px;">
          <span class="sk sk-line lg" style="width:160px;"></span>
          <span class="sk sk-line" style="width:88%;"></span>
        </span>
      </div>
    `).join("");

    return `
      <section class="hero-section" aria-busy="true" aria-label="Loading Home">
        <div class="hero-container">
          <div class="hero-content">
            <div class="sk sk-hero-line" style="width:52%;"></div>
            <div class="sk sk-hero-line" style="width:68%;"></div>
            <div class="sk sk-hero-line" style="width:42%;margin-bottom:20px;"></div>
            <div class="sk sk-subtitle"></div>
            <div class="sk sk-subtitle short" style="margin-bottom:24px;"></div>
            <div class="hero-actions">
              <div class="sk sk-btn" style="width:132px;"></div>
              <div class="sk sk-btn" style="width:146px;"></div>
            </div>
          </div>
        </div>
      </section>
      <section class="credits-bar" aria-hidden="true">
        <div class="credits-container">
          <div class="credits-group" style="gap:12px;">
            <div class="sk sk-line" style="width:148px;"></div>
            <div class="sk sk-badge" style="width:180px;height:24px;"></div>
          </div>
          <div class="credits-group" style="gap:12px;">
            <div class="sk sk-line" style="width:120px;"></div>
            <div class="sk sk-badge" style="width:136px;height:24px;"></div>
          </div>
        </div>
      </section>
      <section class="features-section" aria-hidden="true">
        <div class="main-container">
          <div class="section-heading">
            <div class="sk sk-line lg" style="width:290px;height:26px;margin-bottom:8px;"></div>
            <div class="sk sk-line" style="width:360px;max-width:85%;"></div>
          </div>
          <div class="callout-list">${calloutRows}</div>
        </div>
      </section>
    `;
  }

  function buildMockGridSkeleton(count = 6) {
    return Array.from({ length: count }, (_, idx) => {
      const titleWidths = ["78%", "64%", "86%", "72%", "82%", "68%"];
      const w = titleWidths[idx % titleWidths.length];
      return `
        <div class="card sk-card" aria-hidden="true">
          <div>
            <div class="badge-row">
              <span class="sk sk-badge"></span>
              <span class="sk sk-badge sm"></span>
            </div>
            <div class="sk sk-line lg" style="width:${w};margin-bottom:8px;"></div>
            <div class="sk sk-line sm" style="width:46%;margin-bottom:16px;"></div>
          </div>
          <div class="card-actions">
            <div class="sk sk-btn" style="flex:1;"></div>
            <div class="sk sk-btn" style="flex:1;"></div>
          </div>
        </div>
      `;
    }).join("");
  }

  function buildMockPageSkeleton() {
    const pillWidths = [86, 94, 88, 108, 102, 114, 68, 78];
    const pills = pillWidths.map((w) => `<span class="sk sk-pill" style="width:${w}px;"></span>`).join("");
    return `
      <main class="main-container" aria-busy="true" aria-label="Loading Mock Tests">
        <div class="page-header">
          <div style="flex:1;min-width:240px;">
            <div class="sk sk-icon"></div>
            <div class="sk sk-title"></div>
            <div class="sk sk-subtitle"></div>
            <div class="sk sk-subtitle short"></div>
          </div>
        </div>
        <div class="filter-bar">
          <div class="pill-group">${pills}</div>
        </div>
        <div class="test-grid">${buildMockGridSkeleton(6)}</div>
      </main>
    `;
  }

  function buildPracticeLessonMenuSkeleton(count = 2) {
    return Array.from({ length: count }, (_, i) => `
      <div class="sk-lesson-item" aria-hidden="true">
        <div class="sk sk-line" style="width:${i % 2 === 0 ? "88%" : "76%"};"></div>
        <div class="sk sk-line sm" style="width:58%;"></div>
      </div>
    `).join("");
  }

  function buildPracticeWorkspaceSkeleton() {
    const options = Array.from({ length: 4 }, (_, i) => {
      const widths = ["54%", "72%", "62%", "48%"];
      return `
        <div class="sk-option-row" aria-hidden="true">
          <span class="sk sk-line sm" style="width:18px;flex-shrink:0;"></span>
          <span class="sk sk-line" style="width:${widths[i]};"></span>
        </div>
      `;
    }).join("");

    return `
      <div class="practice-question-body" aria-busy="true">
        <div class="lesson-notes" style="padding-left:16px;">
          <div class="sk sk-line" style="width:42%;margin-bottom:6px;"></div>
          <div class="sk sk-line sm" style="width:94%;margin-bottom:4px;"></div>
          <div class="sk sk-line sm" style="width:76%;"></div>
        </div>
        <div class="sk sk-line sm" style="width:110px;margin-bottom:10px;"></div>
        <div class="sk sk-line lg" style="width:86%;height:22px;margin-bottom:8px;"></div>
        <div class="sk sk-line lg" style="width:54%;height:22px;margin-bottom:18px;"></div>
        <div class="options-list">${options}</div>
      </div>
      <div class="workspace-nav">
        <div class="sk sk-btn" style="width:110px;"></div>
        <div class="workspace-nav-actions">
          <div class="sk sk-btn" style="width:124px;"></div>
          <div class="sk sk-btn" style="width:92px;"></div>
        </div>
      </div>
    `;
  }

  function buildPracticePageSkeleton() {
    return `
      <main class="main-container" aria-busy="true" aria-label="Loading Practice">
        <div class="page-header">
          <div style="flex:1;min-width:240px;">
            <div class="sk sk-icon"></div>
            <div class="sk sk-title" style="width:56%;"></div>
            <div class="sk sk-subtitle"></div>
            <div class="sk sk-subtitle short"></div>
          </div>
        </div>
        <div class="practice-layout">
          <aside>
            <div class="sk-timer-widget">
              <div style="display:flex;justify-content:space-between;margin-bottom:10px;">
                <span class="sk sk-line sm" style="width:72px;"></span>
                <span class="sk sk-line sm" style="width:44px;"></span>
              </div>
              <div class="sk" style="height:44px;width:116px;margin:8px 0 14px;border-radius:6px;"></div>
              <div class="timer-presets">
                <div class="sk" style="height:28px;"></div>
                <div class="sk" style="height:28px;"></div>
                <div class="sk" style="height:28px;"></div>
                <div class="sk" style="height:28px;"></div>
              </div>
              <div class="timer-custom-row">
                <div class="sk" style="flex:1;height:28px;"></div>
                <div class="sk" style="width:48px;height:28px;"></div>
              </div>
              <div class="timer-controls">
                <div class="sk" style="flex:1;height:32px;"></div>
                <div class="sk" style="flex:1;height:32px;"></div>
              </div>
            </div>
            <div class="lesson-list">
              <div style="padding:6px 8px;"><div class="sk sk-line sm" style="width:96px;"></div></div>
              ${buildPracticeLessonMenuSkeleton(2)}
            </div>
          </aside>
          <div class="practice-workspace">
            ${buildPracticeWorkspaceSkeleton()}
          </div>
        </div>
      </main>
    `;
  }

  function buildResourcePageSkeleton() {
    const checkRows = Array.from({ length: 5 }, (_, i) => `
      <div class="sk-check-row">
        <span class="sk sk-checkbox"></span>
        <span class="sk sk-line" style="width:${[82, 76, 86, 70, 84][i]}%;"></span>
      </div>
    `).join("");

    const formulaRows = Array.from({ length: 4 }, (_, i) => `
      <div class="sk-formula-row">
        <span class="sk sk-line" style="width:${[32, 28, 38, 34][i]}%;"></span>
        <span class="sk sk-line sm" style="width:${[74, 58, 66, 80][i]}%;"></span>
      </div>
    `).join("");

    const physRows = Array.from({ length: 3 }, (_, i) => `
      <div class="sk-formula-row">
        <span class="sk sk-line" style="width:${[30, 34, 38][i]}%;"></span>
        <span class="sk sk-line sm" style="width:${[68, 72, 78][i]}%;"></span>
      </div>
    `).join("");

    return `
      <main class="main-container" aria-busy="true" aria-label="Loading Resources">
        <div class="page-header">
          <div style="flex:1;min-width:240px;">
            <div class="sk sk-icon"></div>
            <div class="sk sk-title" style="width:54%;"></div>
            <div class="sk sk-subtitle"></div>
            <div class="sk sk-subtitle short"></div>
          </div>
        </div>
        <div class="resource-grid">
          <div class="card sk-card">
            <div class="badge-row">
              <span class="sk sk-badge" style="width:112px;"></span>
              <span class="sk sk-badge sm" style="width:74px;"></span>
            </div>
            <div class="sk sk-line lg" style="width:46%;margin-bottom:8px;"></div>
            <div class="sk sk-line sm" style="width:62%;margin-bottom:14px;"></div>
            ${checkRows}
          </div>
          <div class="card sk-card">
            <div class="badge-row">
              <span class="sk sk-badge" style="width:88px;"></span>
              <span class="sk sk-badge sm" style="width:78px;"></span>
            </div>
            <div class="sk sk-line lg" style="width:44%;margin-bottom:8px;"></div>
            <div class="sk sk-line sm" style="width:56%;margin-bottom:12px;"></div>
            ${formulaRows}
          </div>
          <div class="card sk-card">
            <div class="badge-row">
              <span class="sk sk-badge" style="width:94px;"></span>
              <span class="sk sk-badge sm" style="width:96px;"></span>
            </div>
            <div class="sk sk-line lg" style="width:42%;margin-bottom:8px;"></div>
            <div class="sk sk-line sm" style="width:60%;margin-bottom:12px;"></div>
            ${physRows}
            <div class="card-actions" style="margin-top:12px;">
              <div class="sk sk-btn" style="flex:1;"></div>
            </div>
          </div>
        </div>
      </main>
    `;
  }

  function buildPdfViewerSkeleton() {
    return `
      <div class="pdf-doc-skeleton" aria-busy="true">
        <div class="sk sk-line lg" style="width:48%;height:22px;margin-bottom:8px;"></div>
        <div class="sk sk-line" style="width:94%;"></div>
        <div class="sk sk-line" style="width:88%;"></div>
        <div class="sk sk-line" style="width:72%;margin-bottom:10px;"></div>
        <div class="sk" style="height:140px;border-radius:6px;margin-bottom:10px;"></div>
        <div class="sk sk-line" style="width:96%;"></div>
        <div class="sk sk-line" style="width:82%;"></div>
        <div class="sk sk-line" style="width:64%;"></div>
      </div>
    `;
  }

  function buildAboutPageSkeleton() {
    const stepCards = Array.from({ length: 4 }, (_, i) => `
      <div class="card sk-card" aria-hidden="true">
        <div class="sk sk-badge sm" style="width:36px;margin-bottom:10px;"></div>
        <div class="sk sk-line lg" style="width:${["68%", "74%", "70%", "76%"][i]};margin-bottom:8px;"></div>
        <div class="sk sk-line sm" style="width:92%;margin-bottom:5px;"></div>
        <div class="sk sk-line sm" style="width:74%;"></div>
      </div>
    `).join("");

    return `
      <main class="main-container" aria-busy="true" aria-label="Loading About">
        <div class="page-header">
          <div style="flex:1;min-width:240px;">
            <div class="sk sk-icon"></div>
            <div class="sk sk-title" style="width:58%;"></div>
            <div class="sk sk-subtitle"></div>
            <div class="sk sk-subtitle short"></div>
          </div>
        </div>
        <div class="about-stats-grid" aria-hidden="true">
          <div class="about-stat-card"><div class="sk sk-line lg" style="width:48px;height:28px;margin-bottom:6px;"></div><div class="sk sk-line sm" style="width:78%;"></div></div>
          <div class="about-stat-card"><div class="sk sk-line lg" style="width:36px;height:28px;margin-bottom:6px;"></div><div class="sk sk-line sm" style="width:82%;"></div></div>
          <div class="about-stat-card"><div class="sk sk-line lg" style="width:76px;height:28px;margin-bottom:6px;"></div><div class="sk sk-line sm" style="width:72%;"></div></div>
          <div class="about-stat-card"><div class="sk sk-line lg" style="width:56px;height:28px;margin-bottom:6px;"></div><div class="sk sk-line sm" style="width:74%;"></div></div>
        </div>
        <div class="card sk-card" style="margin-bottom:32px;" aria-hidden="true">
          <span class="sk sk-badge" style="width:92px;margin-bottom:12px;"></span>
          <div class="sk sk-line lg" style="width:44%;margin-bottom:10px;"></div>
          <div class="sk sk-line" style="width:96%;margin-bottom:6px;"></div>
          <div class="sk sk-line" style="width:88%;"></div>
        </div>
        <div class="about-steps-grid">${stepCards}</div>
      </main>
    `;
  }

  function buildUniformPageSkeleton() {
    return `
      <main class="main-container uniform-page-container" aria-busy="true" aria-label="Loading Uniform Studio">
        <div class="uniform-page-header">
          <div style="flex:1;">
            <div class="sk sk-badge" style="width:130px;margin-bottom:8px;"></div>
            <div class="sk sk-title" style="width:52%;"></div>
            <div class="sk sk-subtitle"></div>
          </div>
        </div>
        <div class="uniform-studio-shell">
          <div class="sk" style="height:min(74vh,720px);min-height:540px;border-radius:14px;"></div>
          <div class="sk" style="height:560px;border-radius:14px;"></div>
        </div>
      </main>
    `;
  }

  function getPageSkeleton(pageKey) {
    if (pageKey === "home") return buildHomeSkeleton();
    if (pageKey === "mock") return buildMockPageSkeleton();
    if (pageKey === "practice") return buildPracticePageSkeleton();
    if (pageKey === "resource") return buildResourcePageSkeleton();
    if (pageKey === "uniform") return buildUniformPageSkeleton();
    if (pageKey === "about") return buildAboutPageSkeleton();
    return buildHomeSkeleton();
  }

  const ASTREBAR_LOGO_MARK_SVG = `
    <svg viewBox="0 0 336 498" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="72" height="291" rx="23" fill="currentColor" />
      <path d="M 124 0 L 143 0 L 144 1 L 146 1 L 150 4 L 151 4 L 156 9 L 158 13 L 158 15 L 159 16 L 159 20 L 160 21 L 160 159 L 155 167 L 155 169 L 146 186 L 146 188 L 140 199 L 140 201 L 134 212 L 134 214 L 125 231 L 125 233 L 119 244 L 119 246 L 109 266 L 104 272 L 104 273 L 95 282 L 93 282 L 91 280 L 89 276 L 89 274 L 88 273 L 88 17 L 89 16 L 89 14 L 91 10 L 98 3 L 104 0 L 124 0 Z" fill="currentColor" />
      <path d="M 211 0 L 231 0 L 237 3 L 244 10 L 246 14 L 246 16 L 247 17 L 247 273 L 246 274 L 246 276 L 244 280 L 242 282 L 240 282 L 231 273 L 231 272 L 226 266 L 216 246 L 216 244 L 210 233 L 210 231 L 201 214 L 201 212 L 195 201 L 195 199 L 189 188 L 189 186 L 180 169 L 180 167 L 175 159 L 175 21 L 176 20 L 176 16 L 177 15 L 177 13 L 179 9 L 184 4 L 185 4 L 189 1 L 191 1 L 192 0 L 211 0 Z" fill="currentColor" />
      <rect x="263" y="0" width="72" height="291" rx="23" fill="currentColor" />
      <path d="M 167 193 L 170 193 L 174 195 L 176 197 L 181 207 L 181 209 L 190 226 L 190 228 L 195 237 L 195 239 L 203 254 L 203 256 L 214 278 L 225 291 L 226 291 L 231 296 L 232 296 L 237 300 L 247 305 L 249 305 L 266 314 L 268 314 L 279 320 L 281 320 L 292 326 L 294 326 L 311 335 L 313 335 L 315 337 L 316 337 L 319 341 L 319 349 L 315 354 L 303 360 L 301 360 L 284 369 L 282 369 L 271 375 L 269 375 L 256 382 L 254 382 L 236 391 L 234 393 L 230 395 L 217 408 L 217 409 L 213 414 L 206 428 L 206 430 L 197 447 L 197 449 L 192 458 L 192 460 L 184 475 L 184 477 L 176 493 L 171 497 L 164 497 L 159 494 L 153 482 L 153 480 L 144 463 L 144 461 L 139 452 L 139 450 L 131 435 L 131 433 L 121 413 L 116 407 L 116 406 L 107 397 L 106 397 L 102 393 L 99 392 L 97 390 L 89 386 L 87 386 L 70 377 L 68 377 L 40 363 L 38 363 L 25 356 L 21 355 L 19 353 L 18 353 L 15 347 L 15 343 L 16 342 L 16 340 L 20 336 L 28 332 L 30 332 L 58 318 L 60 318 L 75 310 L 77 310 L 90 303 L 92 303 L 96 301 L 98 299 L 101 298 L 104 295 L 105 295 L 117 283 L 117 282 L 120 279 L 121 276 L 123 274 L 125 270 L 125 268 L 134 251 L 134 249 L 140 238 L 140 236 L 156 204 L 156 202 L 158 198 L 162 194 L 167 193 Z" fill="currentColor" />
    </svg>
  `;

  function buildErrorPageHtml({ status = 404, path = "/", retryUrl = null } = {}) {
    const isServerErr = status >= 500 || status === 0 || !navigator.onLine;
    const watermark = "404";
    const titleKey = isServerErr ? "err.titleDown" : "err.title404";
    const descKey = isServerErr ? "err.descDown" : "err.desc404";
    const safeRetry = _rEsc(retryUrl || path || window.location.href);

    return `
      <main class="error-page">
        <div class="error-watermark" aria-hidden="true">${_rEsc(watermark)}</div>
        <div class="error-center">
          <div class="error-mark" aria-hidden="true">${ASTREBAR_LOGO_MARK_SVG}</div>
          <h1 class="error-headline" data-i18n="${titleKey}">${_rEsc(_rt(titleKey))}</h1>
          <p class="error-desc" data-i18n="${descKey}">${_rEsc(_rt(descKey))}</p>
          <div class="error-actions">
            <a href="/index.html" class="btn btn-error-pill" data-i18n="err.backHome">${_rEsc(_rt("err.backHome"))}</a>
            ${isServerErr ? `<button type="button" class="btn btn-error-pill-outline" onclick="window.AstrebarRouter.retry('${safeRetry}')" data-i18n="err.retry">${_rEsc(_rt("err.retry"))}</button>` : ""}
          </div>
        </div>
      </main>
    `;
  }

  function updateHeaderActiveLink(pathname) {
    const norm = normalizePathname(pathname);
    document.querySelectorAll("header .nav-link, .mobile-drawer-link").forEach((link) => {
      try {
        const linkNorm = normalizePathname(new URL(link.getAttribute("href"), window.location.origin).pathname);
        link.classList.toggle("active", !isShowingErrorView && linkNorm === norm);
      } catch (e) {
        link.classList.remove("active");
      }
    });
  }

  function translateSubtree(root) {
    if (!root || typeof t !== "function") return;
    root.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });
    root.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      if (key) el.innerHTML = t(key);
    });
    root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) el.setAttribute("placeholder", t(key));
    });
  }

  function closeOpenOverlays() {
    document.getElementById("userDropdown")?.classList.remove("show");
    if (typeof window.destroyUniformStudio === "function") window.destroyUniformStudio();
    if (typeof window.closeMobileNavDrawer === "function") window.closeMobileNavDrawer();
    if (typeof closeNotificationMenu === "function") closeNotificationMenu();
    if (typeof closeViewerModal === "function" && document.getElementById("viewerModal")?.classList.contains("open")) {
      closeViewerModal();
    }
    if (typeof closeAddPdfModal === "function" && document.getElementById("addPdfModal")?.classList.contains("open")) {
      closeAddPdfModal();
    }
    if (typeof closeAddLessonModal === "function" && document.getElementById("addLessonModal")?.classList.contains("open")) {
      closeAddLessonModal();
    }
  }

  function renderErrorState(container, { status, urlObj, pushState }) {
    isShowingErrorView = true;
    const reqPath = urlObj.pathname + urlObj.search;
    container.innerHTML = buildErrorPageHtml({
      status,
      path: reqPath,
      retryUrl: urlObj.href
    });
    const titleKey = status === 404 ? "page.title.404" : "page.title.error";
    document.body.setAttribute("data-page-title", titleKey);
    document.body.setAttribute("data-error-page", "true");
    document.title = _rt(titleKey);
    if (pushState) {
      history.pushState({ astrebarUrl: urlObj.href }, "", urlObj.pathname + urlObj.search + urlObj.hash);
    }
    updateHeaderActiveLink("");
    if (typeof window.renderMobileNavDrawer === "function") window.renderMobileNavDrawer();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  async function navigateTo(rawUrl, { pushState = true, forceReload = false } = {}) {
    const container = document.getElementById("pageContent");
    if (!container) {
      window.location.href = rawUrl;
      return;
    }

    let urlObj;
    try {
      urlObj = new URL(rawUrl, window.location.href);
    } catch (e) {
      window.location.href = rawUrl;
      return;
    }

    if (urlObj.origin !== window.location.origin) {
      window.location.href = urlObj.href;
      return;
    }

    const currentNorm = normalizePathname(window.location.pathname);
    const targetNorm = normalizePathname(urlObj.pathname);

    // Same page click (e.g. clicking "Astrebar" while already on Home) -> zero reload, zero flicker!
    if (!forceReload && !isShowingErrorView && currentNorm === targetNorm && urlObj.search === window.location.search) {
      closeOpenOverlays();
      if (urlObj.hash) {
        const targetEl = document.querySelector(urlObj.hash);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "smooth" });
          return;
        }
      }
      if (window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    if (activeAbortController) {
      activeAbortController.abort();
    }
    const controller = new AbortController();
    activeAbortController = controller;

    closeOpenOverlays();

    const targetPageKey = getPageKeyFromPath(urlObj.pathname);
    isShowingErrorView = false;
    updateHeaderActiveLink(urlObj.pathname);

    // Only show skeleton if real network load exceeds SKELETON_THRESHOLD_MS (never fake-delay!)
    let skeletonShown = false;
    const skeletonTimer = setTimeout(() => {
      if (controller.signal.aborted) return;
      skeletonShown = true;
      container.innerHTML = getPageSkeleton(targetPageKey);
      window.scrollTo({ top: 0, behavior: "instant" });
    }, SKELETON_THRESHOLD_MS);

    try {
      const response = await fetch(urlObj.href, {
        method: "GET",
        signal: controller.signal,
        headers: {
          "Accept": "text/html",
          "X-Astrebar-Nav": "1"
        }
      });

      clearTimeout(skeletonTimer);
      if (controller.signal.aborted) return;

      if (!response.ok) {
        renderErrorState(container, {
          status: response.status,
          urlObj,
          pushState
        });
        return;
      }

      const htmlText = await response.text();
      if (controller.signal.aborted) return;

      const parsed = new DOMParser().parseFromString(htmlText, "text/html");
      const newContent = parsed.getElementById("pageContent");

      if (!newContent || parsed.body?.getAttribute("data-error-page") === "true") {
        renderErrorState(container, {
          status: 404,
          urlObj,
          pushState
        });
        return;
      }

      // Apply current language BEFORE inserting into live DOM to guarantee zero EN->TH flicker
      translateSubtree(newContent);

      // Update footer links to match target page cleanly
      const newFooterLinks = parsed.querySelector("footer .footer-links");
      const currentFooterLinks = document.querySelector("footer .footer-links");
      if (newFooterLinks && currentFooterLinks) {
        translateSubtree(newFooterLinks);
        currentFooterLinks.innerHTML = newFooterLinks.innerHTML;
      }

      const newTitleKey = parsed.body?.getAttribute("data-page-title") || "";
      document.body.removeAttribute("data-error-page");
      if (newTitleKey) {
        document.body.setAttribute("data-page-title", newTitleKey);
        document.title = _rt(newTitleKey);
      } else if (parsed.title) {
        document.title = parsed.title;
      }

      container.innerHTML = newContent.innerHTML;
      isShowingErrorView = false;

      if (pushState) {
        history.pushState({ astrebarUrl: urlObj.href }, "", urlObj.pathname + urlObj.search + urlObj.hash);
      }

      updateHeaderActiveLink(urlObj.pathname);

      if (typeof window.initAstrebarPage === "function") {
        window.initAstrebarPage(targetPageKey, { hadSkeleton: skeletonShown });
      }

      if (urlObj.hash) {
        const hashTarget = document.querySelector(urlObj.hash);
        if (hashTarget) {
          hashTarget.scrollIntoView({ behavior: "smooth" });
        } else {
          window.scrollTo({ top: 0, behavior: "instant" });
        }
      } else if (!skeletonShown) {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    } catch (err) {
      clearTimeout(skeletonTimer);
      if (err && err.name === "AbortError") return;
      renderErrorState(container, {
        status: navigator.onLine ? 503 : 0,
        urlObj,
        pushState
      });
    } finally {
      if (activeAbortController === controller) {
        activeAbortController = null;
      }
    }
  }

  function isInterceptableLink(anchor, event) {
    if (!anchor) return false;
    if (event.defaultPrevented || event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (anchor.hasAttribute("download")) return false;
    const target = anchor.getAttribute("target");
    if (target && target !== "_self") return false;

    const href = anchor.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
      return false;
    }

    let urlObj;
    try {
      urlObj = new URL(href, window.location.href);
    } catch (e) {
      return false;
    }

    if (urlObj.origin !== window.location.origin) return false;
    if (urlObj.pathname.startsWith("/api/") || urlObj.pathname.startsWith("/pdfs/")) return false;
    if (/\.(pdf|png|jpe?g|gif|svg|ico|css|js|json|zip)$/i.test(urlObj.pathname)) return false;

    return true;
  }

  document.addEventListener("click", (event) => {
    const anchor = event.target.closest("a[href]");
    if (!isInterceptableLink(anchor, event)) return;
    event.preventDefault();
    navigateTo(anchor.href, { pushState: true });
  });

  window.addEventListener("popstate", (event) => {
    if (event.state && event.state.loggedOutGuard) return;
    navigateTo(window.location.href, { pushState: false, forceReload: isShowingErrorView });
  });

  window.addEventListener("offline", () => {
    if (typeof showToast === "function") {
      showToast({ type: "warning", message: _rt("err.offlineToast"), duration: 4500 });
    }
  });

  window.addEventListener("online", () => {
    if (typeof showToast === "function") {
      showToast({ type: "success", message: _rt("err.onlineToast"), duration: 3000 });
    }
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }

  window.AstrebarSkeletons = {
    getPageSkeleton,
    buildMockGridSkeleton,
    buildPracticeLessonMenuSkeleton,
    buildPracticeWorkspaceSkeleton,
    buildPdfViewerSkeleton
  };

  window.AstrebarRouter = {
    navigateTo,
    getPageKeyFromPath,
    retry(url) {
      navigateTo(url || window.location.href, { pushState: false, forceReload: true });
    }
  };
})();
