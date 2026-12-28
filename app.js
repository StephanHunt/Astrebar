const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));

function _t(key, vars) {
  return typeof t === "function" ? t(key, vars) : key;
}

function getLang() {
  return typeof getCurrentLanguage === "function" ? getCurrentLanguage() : "en";
}

/* ============================================================================
   STUDY PROGRESS STORE (Local + Backend Sync)
============================================================================ */
const STUDY_PROGRESS_STORAGE_KEY = "astrebar_study_progress";
let studyProgressSyncTimer = null;

function getDefaultStudyProgress() {
  return {
    completedMocks: {},
    bookmarkedMocks: [],
    checklistByBranch: {},
    focusSessions: [],
    mistakes: [],
    quizStats: { totalAnswered: 0, totalCorrect: 0 },
    studyDates: [],
    examDates: {}
  };
}

function normalizeProgressObj(raw) {
  const base = getDefaultStudyProgress();
  if (!raw || typeof raw !== "object") return base;
  return {
    completedMocks: raw.completedMocks && typeof raw.completedMocks === "object" && !Array.isArray(raw.completedMocks) ? raw.completedMocks : {},
    bookmarkedMocks: Array.isArray(raw.bookmarkedMocks) ? [...new Set(raw.bookmarkedMocks.map(String))] : [],
    checklistByBranch: raw.checklistByBranch && typeof raw.checklistByBranch === "object" && !Array.isArray(raw.checklistByBranch) ? raw.checklistByBranch : {},
    focusSessions: Array.isArray(raw.focusSessions) ? raw.focusSessions.slice(0, 200) : [],
    mistakes: Array.isArray(raw.mistakes) ? raw.mistakes.slice(0, 200) : [],
    quizStats: {
      totalAnswered: Math.max(0, Number(raw.quizStats?.totalAnswered) || 0),
      totalCorrect: Math.max(0, Number(raw.quizStats?.totalCorrect) || 0)
    },
    studyDates: Array.isArray(raw.studyDates) ? [...new Set(raw.studyDates.map(String))].sort().slice(-365) : [],
    examDates: raw.examDates && typeof raw.examDates === "object" && !Array.isArray(raw.examDates) ? raw.examDates : {}
  };
}

function loadStudyProgress() {
  try {
    const raw = localStorage.getItem(STUDY_PROGRESS_STORAGE_KEY);
    if (raw) return normalizeProgressObj(JSON.parse(raw));
  } catch (e) {}
  const fresh = getDefaultStudyProgress();
  // Migrate legacy police checklist if present
  try {
    const legacy = JSON.parse(localStorage.getItem("astrebar_checklist") || "null");
    if (Array.isArray(legacy) && legacy.length) {
      const policeKeys = ["p1", "p2", "p3", "p4", "p5"];
      fresh.checklistByBranch.police = {};
      legacy.forEach((v, i) => {
        if (policeKeys[i]) fresh.checklistByBranch.police[policeKeys[i]] = Boolean(v);
      });
    }
  } catch (e) {}
  return fresh;
}

let STUDY_PROGRESS = loadStudyProgress();

function getTodayIsoDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function recordTodayActivity(progressObj = STUDY_PROGRESS) {
  const today = getTodayIsoDate();
  if (!progressObj.studyDates.includes(today)) {
    progressObj.studyDates.push(today);
    progressObj.studyDates.sort();
  }
}

function computeStudyStreak(dates) {
  if (!Array.isArray(dates) || dates.length === 0) return 0;
  const set = new Set(dates);
  const d = new Date();
  const fmt = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  if (!set.has(fmt(d))) {
    d.setDate(d.getDate() - 1);
    if (!set.has(fmt(d))) return 0;
  }
  let streak = 0;
  while (set.has(fmt(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

function getTotalFocusMinutes(progressObj = STUDY_PROGRESS) {
  return (progressObj.focusSessions || []).reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0);
}

function formatFocusMinutes(totalMins) {
  const mins = Math.max(0, Math.round(totalMins || 0));
  const lang = getLang();
  if (mins < 60) return lang === "th" ? `${mins} นาที` : `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (lang === "th") return m > 0 ? `${h} ชม. ${m} น.` : `${h} ชม.`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function persistStudyProgress(pushServer = true) {
  try {
    localStorage.setItem(STUDY_PROGRESS_STORAGE_KEY, JSON.stringify(STUDY_PROGRESS));
  } catch (e) {}
  renderHomeStudyDashboard();
  if (typeof renderAccountProgressTab === "function" && document.getElementById("tabPanel-progress")?.classList.contains("active")) {
    renderAccountProgressTab();
  }
  if (!pushServer) return;
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  if (!user || (!user.email && !user.discord_id)) return;
  clearTimeout(studyProgressSyncTimer);
  studyProgressSyncTimer = setTimeout(() => {
    fetch("/api/user/progress/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email || "",
        discord_id: user.discord_id || "",
        progress: STUDY_PROGRESS
      })
    }).catch(() => {});
  }, 450);
}

function mergeProgressData(localP, serverP) {
  const merged = getDefaultStudyProgress();
  merged.completedMocks = { ...(localP.completedMocks || {}), ...(serverP.completedMocks || {}) };
  merged.bookmarkedMocks = [...new Set([...(localP.bookmarkedMocks || []), ...(serverP.bookmarkedMocks || [])])];
  const branches = new Set([...Object.keys(localP.checklistByBranch || {}), ...Object.keys(serverP.checklistByBranch || {})]);
  branches.forEach((br) => {
    merged.checklistByBranch[br] = { ...(localP.checklistByBranch?.[br] || {}), ...(serverP.checklistByBranch?.[br] || {}) };
  });
  const sessMap = new Map();
  [...(serverP.focusSessions || []), ...(localP.focusSessions || [])].forEach((s) => {
    if (s && (s.id || s.completedAt)) sessMap.set(String(s.id || s.completedAt), s);
  });
  merged.focusSessions = [...sessMap.values()].sort((a, b) => String(b.completedAt || "").localeCompare(String(a.completedAt || ""))).slice(0, 200);
  const mistakeMap = new Map();
  [...(localP.mistakes || []), ...(serverP.mistakes || [])].forEach((m) => {
    if (m && m.key) mistakeMap.set(m.key, m);
  });
  merged.mistakes = [...mistakeMap.values()].slice(0, 200);
  merged.quizStats = {
    totalAnswered: Math.max(Number(localP.quizStats?.totalAnswered) || 0, Number(serverP.quizStats?.totalAnswered) || 0),
    totalCorrect: Math.max(Number(localP.quizStats?.totalCorrect) || 0, Number(serverP.quizStats?.totalCorrect) || 0)
  };
  merged.studyDates = [...new Set([...(localP.studyDates || []), ...(serverP.studyDates || [])])].sort().slice(-365);
  merged.examDates = { ...(localP.examDates || {}), ...(serverP.examDates || {}) };
  return merged;
}

async function syncStudyProgressFromServer() {
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  if (!user || (!user.email && !user.discord_id)) return;
  try {
    const res = await fetch("/api/user/progress/get", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email || "", discord_id: user.discord_id || "" })
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data.success && data.progress) {
      STUDY_PROGRESS = mergeProgressData(STUDY_PROGRESS, normalizeProgressObj(data.progress));
      persistStudyProgress(false);
      if (document.getElementById("mockTestGrid")) renderMockTests();
      if (document.getElementById("lessonMenu")) {
        updateMistakeBadge();
        renderPracticeAccuracyBadge();
        if (practiceMode === "mistakes") renderMistakesWorkspace();
      }
      if (document.getElementById("resourceBranchTabs")) renderResourcePage();
    }
  } catch (e) {}
}
window.syncStudyProgressFromServer = syncStudyProgressFromServer;

/* ============================================================================
   HOME STUDY DASHBOARD & ACCOUNT PROGRESS TAB
============================================================================ */
function renderHomeStudyDashboard() {
  const sec = document.getElementById("homeStudyDashboard");
  if (!sec) return;
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  const doneCount = Object.keys(STUDY_PROGRESS.completedMocks || {}).length;
  const focusMins = getTotalFocusMinutes();
  const streak = computeStudyStreak(STUDY_PROGRESS.studyDates);
  const mistakes = (STUDY_PROGRESS.mistakes || []).length;
  const hasAny = Boolean(user || doneCount > 0 || focusMins > 0 || streak > 0 || mistakes > 0);
  sec.style.display = hasAny ? "" : "none";
  if (!hasAny) return;

  const totalMocks = MOCK_TESTS.length || 75;
  const mockEl = document.getElementById("dashMockDone");
  const focusEl = document.getElementById("dashFocusTime");
  const streakEl = document.getElementById("dashStreak");
  const mistakeEl = document.getElementById("dashMistakes");
  if (mockEl) mockEl.textContent = `${doneCount} / ${totalMocks}`;
  if (focusEl) focusEl.textContent = formatFocusMinutes(focusMins);
  if (streakEl) streakEl.textContent = getLang() === "th" ? `${streak} วัน` : `${streak}d`;
  if (mistakeEl) mistakeEl.textContent = String(mistakes);
}
window.renderHomeStudyDashboard = renderHomeStudyDashboard;

function renderAccountProgressTab() {
  const wrap = document.getElementById("accountProgressContent");
  if (!wrap) return;
  const doneEntries = Object.entries(STUDY_PROGRESS.completedMocks || {})
    .sort((a, b) => String(b[1]?.completedAt || "").localeCompare(String(a[1]?.completedAt || "")));
  const totalMocks = MOCK_TESTS.length || 75;
  const focusMins = getTotalFocusMinutes();
  const streak = computeStudyStreak(STUDY_PROGRESS.studyDates);
  const mistakesCount = (STUDY_PROGRESS.mistakes || []).length;
  const sessions = STUDY_PROGRESS.focusSessions || [];
  const totalQ = Number(STUDY_PROGRESS.quizStats?.totalAnswered) || 0;
  const correctQ = Number(STUDY_PROGRESS.quizStats?.totalCorrect) || 0;
  const accPct = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0;

  const recentMocksHtml = doneEntries.length === 0
    ? `<div class="progress-empty-note">${esc(_t("acc.progressNoMocks"))}</div>`
    : doneEntries.slice(0, 8).map(([key, info]) => {
        const scoreTag = info && info.score !== null && info.score !== undefined && info.total
          ? `<span class="badge badge-success">${esc(info.score)} / ${esc(info.total)}</span>`
          : `<span class="badge">${esc(_t("mock.doneBadge"))}</span>`;
        const dateStr = info?.completedAt ? new Date(info.completedAt).toLocaleDateString(getLang() === "th" ? "th-TH" : "en-US", { month: "short", day: "numeric" }) : "";
        return `
          <div class="progress-history-row">
            <div class="progress-history-main">
              <div class="progress-history-title">${esc(info?.title || key)}</div>
              <div class="progress-history-sub">${esc(dateStr)}</div>
            </div>
            ${scoreTag}
          </div>
        `;
      }).join("");

  const recentFocusHtml = sessions.length === 0
    ? `<div class="progress-empty-note">${esc(_t("acc.progressNoFocus"))}</div>`
    : sessions.slice(0, 8).map((s) => {
        const dateStr = s.completedAt ? new Date(s.completedAt).toLocaleDateString(getLang() === "th" ? "th-TH" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
        return `
          <div class="progress-history-row">
            <div class="progress-history-main">
              <div class="progress-history-title">${esc(s.lessonTitle || _t("practice.timerLabel"))}</div>
              <div class="progress-history-sub">${esc(dateStr)}</div>
            </div>
            <span class="badge badge-pdf">${esc(formatFocusMinutes(s.durationMinutes))}</span>
          </div>
        `;
      }).join("");

  wrap.innerHTML = `
    <div class="acc-progress-stats">
      <div class="acc-progress-card">
        <div class="acc-progress-val">${doneEntries.length} / ${totalMocks}</div>
        <div class="acc-progress-lbl">${esc(_t("dash.mocksCompleted"))}</div>
      </div>
      <div class="acc-progress-card">
        <div class="acc-progress-val">${esc(formatFocusMinutes(focusMins))}</div>
        <div class="acc-progress-lbl">${esc(_t("dash.focusTime"))}</div>
      </div>
      <div class="acc-progress-card">
        <div class="acc-progress-val">${esc(getLang() === "th" ? `${streak} วัน` : `${streak}d`)}</div>
        <div class="acc-progress-lbl">${esc(_t("dash.studyStreak"))}</div>
      </div>
      <div class="acc-progress-card">
        <div class="acc-progress-val">${totalQ > 0 ? `${accPct}%` : "—"}</div>
        <div class="acc-progress-lbl">${esc(_t("acc.progressAccuracy"))} (${mistakesCount} ${esc(_t("acc.progressMistakesShort"))})</div>
      </div>
    </div>

    <div class="security-card">
      <h4 class="security-card-title">${esc(_t("acc.progressRecentMocks"))}</h4>
      <div class="progress-history-list">${recentMocksHtml}</div>
    </div>

    <div class="security-card">
      <h4 class="security-card-title">${esc(_t("acc.progressRecentFocus"))}</h4>
      <div class="progress-history-list">${recentFocusHtml}</div>
    </div>
  `;
}
window.renderAccountProgressTab = renderAccountProgressTab;

/* ============================================================================
   MOCK TEST PAGE (Search, Status Filters, Bookmarks, Done, Admin CRUD, Exam Mode)
============================================================================ */
let MOCK_TESTS = [];
let mockTestsLoaded = false;
let mockTestsFetchPromise = null;
let mockTestsError = false;
const DATA_SKELETON_THRESHOLD_MS = 90;

let currentFilter = "All";
let mockSearchQuery = "";
let mockStatusFilter = "all";

function getMockKey(test) {
  return String(test?.pdfUrl || test?.title || test?.id || "");
}

function renderMockLoadError(grid) {
  if (!grid) return;
  grid.innerHTML = `
    <div class="inline-error-card" role="alert">
      <div class="inline-error-head">
        <span class="inline-error-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></span>
        <div class="inline-error-title" data-i18n="err.mockLoadTitle">${esc(_t("err.mockLoadTitle"))}</div>
      </div>
      <div class="inline-error-desc" data-i18n="err.mockLoadDesc">${esc(_t("err.mockLoadDesc"))}</div>
      <button type="button" class="btn btn-primary btn-sm" onclick="fetchMockTests(true)" data-i18n="err.retry">${esc(_t("err.retry"))}</button>
    </div>
  `;
}

async function fetchMockTests(force = false, immediateSkeleton = false) {
  const grid = document.getElementById("mockTestGrid");
  if (!grid) return;

  if (mockTestsLoaded && !force) {
    renderMockTests();
    return;
  }

  if (mockTestsFetchPromise && !force) {
    if (immediateSkeleton && window.AstrebarSkeletons) {
      grid.innerHTML = window.AstrebarSkeletons.buildMockGridSkeleton(6);
    }
    return mockTestsFetchPromise;
  }

  mockTestsError = false;
  let skeletonTimer = null;
  const showSkeletonNow = () => {
    const currentGrid = document.getElementById("mockTestGrid");
    if (currentGrid && !mockTestsLoaded && !mockTestsError && window.AstrebarSkeletons) {
      currentGrid.innerHTML = window.AstrebarSkeletons.buildMockGridSkeleton(6);
    }
  };

  if (force || immediateSkeleton) {
    showSkeletonNow();
  } else {
    skeletonTimer = setTimeout(showSkeletonNow, DATA_SKELETON_THRESHOLD_MS);
  }

  mockTestsFetchPromise = (async () => {
    try {
      const res = await fetch("/api/mock-tests", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error("Invalid mock test payload");
      MOCK_TESTS = data;
      mockTestsLoaded = true;
      mockTestsError = false;
      clearTimeout(skeletonTimer);
      renderMockTests();
      renderHomeStudyDashboard();
    } catch (err) {
      clearTimeout(skeletonTimer);
      mockTestsError = true;
      renderMockLoadError(document.getElementById("mockTestGrid"));
    } finally {
      mockTestsFetchPromise = null;
    }
  })();

  return mockTestsFetchPromise;
}

function updateMockProgressStrip() {
  const statEl = document.getElementById("mockCompletedStat");
  const bmEl = document.getElementById("mockBookmarkStat");
  const fillEl = document.getElementById("mockProgressFill");
  if (!statEl || !fillEl) return;
  const total = MOCK_TESTS.length || 75;
  const doneKeys = new Set(Object.keys(STUDY_PROGRESS.completedMocks || {}));
  const doneCount = MOCK_TESTS.length
    ? MOCK_TESTS.filter(test => doneKeys.has(getMockKey(test))).length
    : doneKeys.size;
  const bmCount = (STUDY_PROGRESS.bookmarkedMocks || []).length;
  const pct = total > 0 ? Math.min(100, Math.round((doneCount / total) * 100)) : 0;
  statEl.textContent = _t("mock.completedStat", { done: doneCount, total, pct });
  if (bmEl) bmEl.textContent = _t("mock.bookmarkedStat", { count: bmCount });
  fillEl.style.width = `${pct}%`;
}

function handleMockSearchInput(val) {
  mockSearchQuery = String(val || "");
  const clearBtn = document.getElementById("mockSearchClear");
  if (clearBtn) clearBtn.style.display = mockSearchQuery ? "inline-flex" : "none";
  renderMockTests();
}

function clearMockSearch() {
  mockSearchQuery = "";
  const input = document.getElementById("mockSearchInput");
  if (input) input.value = "";
  const clearBtn = document.getElementById("mockSearchClear");
  if (clearBtn) clearBtn.style.display = "none";
  renderMockTests();
}

function toggleMockBookmark(index) {
  const test = MOCK_TESTS[index];
  if (!test) return;
  const key = getMockKey(test);
  const idx = STUDY_PROGRESS.bookmarkedMocks.indexOf(key);
  if (idx === -1) {
    STUDY_PROGRESS.bookmarkedMocks.push(key);
  } else {
    STUDY_PROGRESS.bookmarkedMocks.splice(idx, 1);
  }
  persistStudyProgress(true);
  renderMockTests();
}

function toggleMockDone(index) {
  const test = MOCK_TESTS[index];
  if (!test) return;
  const key = getMockKey(test);
  if (STUDY_PROGRESS.completedMocks[key]) {
    delete STUDY_PROGRESS.completedMocks[key];
  } else {
    STUDY_PROGRESS.completedMocks[key] = {
      title: test.title,
      completedAt: new Date().toISOString(),
      score: null,
      total: null
    };
    recordTodayActivity();
  }
  persistStudyProgress(true);
  renderMockTests();
}

function renderMockTests() {
  const grid = document.getElementById("mockTestGrid");
  if (!grid) return;
  if (!mockTestsLoaded) {
    if (mockTestsError) renderMockLoadError(grid);
    return;
  }
  updateMockProgressStrip();

  const isLoggedIn = typeof getCurrentUser === "function" && Boolean(getCurrentUser());
  const isAdmin = typeof isAdminUser === "function" && isAdminUser();
  const lockSvg = isLoggedIn ? "" : `<svg class="btn-lock-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;

  const q = mockSearchQuery.trim().toLowerCase();
  const filtered = MOCK_TESTS.filter(test => {
    if (currentFilter !== "All" && test.subject !== currentFilter) return false;
    const key = getMockKey(test);
    const isDone = Boolean(STUDY_PROGRESS.completedMocks[key]);
    const isBookmarked = STUDY_PROGRESS.bookmarkedMocks.includes(key);
    if (mockStatusFilter === "done" && !isDone) return false;
    if (mockStatusFilter === "todo" && isDone) return false;
    if (mockStatusFilter === "bookmarked" && !isBookmarked) return false;
    if (q) {
      const subjectLabel = _t(`subject.${test.subject}`);
      const hay = `${test.title} ${test.subject} ${subjectLabel} ${test.meta || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="mock-empty-state">
        <div class="mock-empty-title">${esc(_t("mock.noResultsTitle"))}</div>
        <div class="mock-empty-desc">${esc(_t("mock.noResultsDesc"))}</div>
        <button type="button" class="btn btn-outline btn-sm" onclick="resetMockFilters()">${esc(_t("mock.resetFilters"))}</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(test => {
    const hasPdf = Boolean(test.pdfUrl);
    const originalIndex = MOCK_TESTS.indexOf(test);
    const key = getMockKey(test);
    const doneInfo = STUDY_PROGRESS.completedMocks[key];
    const isDone = Boolean(doneInfo);
    const isBookmarked = STUDY_PROGRESS.bookmarkedMocks.includes(key);
    const subjectLabel = _t(`subject.${test.subject}`) === `subject.${test.subject}` ? test.subject : _t(`subject.${test.subject}`);
    const metaText = typeof translateMockMeta === "function" ? translateMockMeta(test.meta) : test.meta;
    const scoreBadgeHtml = isDone
      ? (doneInfo.score !== null && doneInfo.score !== undefined && doneInfo.total
          ? `<span class="badge badge-success">${esc(doneInfo.score)}/${esc(doneInfo.total)}</span>`
          : `<span class="badge badge-success">${esc(_t("mock.doneBadge"))}</span>`)
      : "";
    const adminBtnsHtml = isAdmin
      ? `
        <button type="button" class="mock-icon-btn" onclick="openEditPdfModal(${originalIndex})" title="${esc(_t("mock.editBtn"))}">
          <svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
        </button>
        <button type="button" class="mock-icon-btn danger" onclick="deleteMockTest(${originalIndex})" title="${esc(_t("mock.deleteBtn"))}">
          <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
        </button>
      `
      : "";

    return `
      <div class="card ${isDone ? "card-completed" : ""}">
        <div>
          <div class="card-top-bar">
            <div class="badge-row" style="margin-bottom:0;">
              <span class="badge">${esc(subjectLabel)}</span>
              <span class="badge badge-pdf">${esc(hasPdf ? _t("mock.pdfReady") : _t("mock.slotReady"))}</span>
              ${scoreBadgeHtml}
            </div>
            <div class="mock-card-tools">
              <button type="button" class="mock-icon-btn ${isDone ? "active-done" : ""}" onclick="toggleMockDone(${originalIndex})" title="${esc(isDone ? _t("mock.unmarkDone") : _t("mock.markDone"))}">
                <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
              </button>
              <button type="button" class="mock-icon-btn ${isBookmarked ? "active-bookmark" : ""}" onclick="toggleMockBookmark(${originalIndex})" title="${esc(isBookmarked ? _t("mock.unbookmark") : _t("mock.bookmark"))}">
                <svg viewBox="0 0 24 24"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
              </button>
              ${adminBtnsHtml}
            </div>
          </div>
          <h3 class="card-title" style="margin-top:10px;">${esc(test.title)}</h3>
          <div class="card-meta"><span>${esc(metaText)}</span></div>
        </div>
        <div class="card-actions">
          <button class="btn btn-outline" onclick="previewPdf(${originalIndex})">${lockSvg}${esc(_t("mock.preview"))}</button>
          <button class="btn btn-primary" onclick="downloadPdf(${originalIndex})">${lockSvg}${esc(_t("mock.download"))}</button>
        </div>
      </div>
    `;
  }).join("");
}

function resetMockFilters() {
  currentFilter = "All";
  mockStatusFilter = "all";
  clearMockSearch();
  document.querySelectorAll("#subjectFilters .pill").forEach(p => p.classList.toggle("active", p.dataset.filter === "All"));
  document.querySelectorAll("#mockStatusFilters .pill").forEach(p => p.classList.toggle("active", p.dataset.status === "all"));
  renderMockTests();
}

function bindSubjectFilters() {
  const subjectFiltersEl = document.getElementById("subjectFilters");
  if (subjectFiltersEl && subjectFiltersEl.dataset.bound !== "1") {
    subjectFiltersEl.dataset.bound = "1";
    subjectFiltersEl.querySelectorAll(".pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.filter === currentFilter);
    });
    subjectFiltersEl.addEventListener("click", (e) => {
      if (!e.target.classList.contains("pill")) return;
      document.querySelectorAll("#subjectFilters .pill").forEach(p => p.classList.remove("active"));
      e.target.classList.add("active");
      currentFilter = e.target.dataset.filter;
      renderMockTests();
    });
  }

  const statusFiltersEl = document.getElementById("mockStatusFilters");
  if (statusFiltersEl && statusFiltersEl.dataset.bound !== "1") {
    statusFiltersEl.dataset.bound = "1";
    statusFiltersEl.querySelectorAll(".pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.status === mockStatusFilter);
    });
    statusFiltersEl.addEventListener("click", (e) => {
      if (!e.target.classList.contains("pill")) return;
      document.querySelectorAll("#mockStatusFilters .pill").forEach(p => p.classList.remove("active"));
      e.target.classList.add("active");
      mockStatusFilter = e.target.dataset.status;
      renderMockTests();
    });
  }

  const searchInput = document.getElementById("mockSearchInput");
  if (searchInput && mockSearchQuery) {
    searchInput.value = mockSearchQuery;
    const clearBtn = document.getElementById("mockSearchClear");
    if (clearBtn) clearBtn.style.display = "inline-flex";
  }
}

function requireAuthForPdf(actionType, index) {
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  if (user) return true;
  window.__pendingPdfAction = { type: actionType, index };
  if (typeof openAuthModal === "function") {
    openAuthModal(false, "auth.loginRequiredPdf");
  }
  return false;
}

/* --- PDF Viewer + Exam Mode Companion --- */
let activePdfPreviewToken = 0;
let activeViewerMockIndex = -1;
let viewerExamModeOpen = false;
let examTimerInitialSec = 180 * 60;
let examTimerRemainingSec = 180 * 60;
let examTimerInterval = null;
let examTimerState = "ready";
let examQuestionCount = 50;
let examAnswers = {};

function formatExamClock(sec) {
  const safe = Math.max(0, Math.floor(sec || 0));
  const m = String(Math.floor(safe / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function updateExamTimerUI() {
  const disp = document.getElementById("examTimerDisplay");
  const statusEl = document.getElementById("examTimerStatus");
  const btn = document.getElementById("examTimerToggleBtn");
  if (disp) disp.textContent = formatExamClock(examTimerRemainingSec);
  if (statusEl) {
    statusEl.textContent = examTimerState === "running"
      ? _t("practice.timerFocusing")
      : examTimerState === "paused"
        ? _t("practice.timerPaused")
        : examTimerState === "complete"
          ? _t("practice.timerComplete")
          : _t("practice.timerReady");
  }
  if (btn) {
    btn.textContent = examTimerState === "running"
      ? _t("practice.timerPause")
      : examTimerState === "paused"
        ? _t("practice.timerResume")
        : _t("exam.startTimer");
  }
  const mins = Math.round(examTimerInitialSec / 60);
  document.querySelectorAll("[data-exam-mins]").forEach(b => {
    b.classList.toggle("active", Number(b.getAttribute("data-exam-mins")) === mins);
  });
}

function setExamTimerMinutes(mins) {
  clearInterval(examTimerInterval);
  examTimerInterval = null;
  examTimerState = "ready";
  examTimerInitialSec = Math.max(1, Number(mins) || 60) * 60;
  examTimerRemainingSec = examTimerInitialSec;
  updateExamTimerUI();
}

function toggleExamTimer() {
  if (examTimerState === "running") {
    clearInterval(examTimerInterval);
    examTimerInterval = null;
    examTimerState = "paused";
    updateExamTimerUI();
    return;
  }
  if (examTimerState === "complete" || examTimerRemainingSec <= 0) {
    examTimerRemainingSec = examTimerInitialSec;
  }
  examTimerState = "running";
  updateExamTimerUI();
  clearInterval(examTimerInterval);
  examTimerInterval = setInterval(() => {
    examTimerRemainingSec = Math.max(0, examTimerRemainingSec - 1);
    updateExamTimerUI();
    if (examTimerRemainingSec <= 0) {
      clearInterval(examTimerInterval);
      examTimerInterval = null;
      examTimerState = "complete";
      updateExamTimerUI();
      playTimerChime();
      if (typeof showToast === "function") {
        showToast({ type: "warning", message: _t("exam.timeUpToast"), duration: 5000 });
      }
    }
  }, 1000);
}

function resetExamTimer() {
  clearInterval(examTimerInterval);
  examTimerInterval = null;
  examTimerState = "ready";
  examTimerRemainingSec = examTimerInitialSec;
  updateExamTimerUI();
}

function renderExamAnswerSheet() {
  const grid = document.getElementById("examAnswerGrid");
  const badge = document.getElementById("examAnsweredBadge");
  if (!grid) return;
  const letters = getLang() === "th" ? ["ก", "ข", "ค", "ง"] : ["A", "B", "C", "D"];
  const keys = ["A", "B", "C", "D"];
  const answered = Object.keys(examAnswers).filter(k => Number(k) <= examQuestionCount && examAnswers[k]).length;
  if (badge) badge.textContent = `${answered} / ${examQuestionCount}`;

  let html = "";
  for (let i = 1; i <= examQuestionCount; i++) {
    const picked = examAnswers[i] || "";
    html += `
      <div class="exam-sheet-row">
        <span class="exam-sheet-num">${i}</span>
        <div class="exam-bubble-group">
          ${keys.map((k, idx) => `<button type="button" class="exam-bubble ${picked === k ? "selected" : ""}" onclick="selectExamAnswer(${i}, '${k}')">${letters[idx]}</button>`).join("")}
        </div>
      </div>
    `;
  }
  grid.innerHTML = html;
}

function selectExamAnswer(qNum, letter) {
  if (examAnswers[qNum] === letter) {
    delete examAnswers[qNum];
  } else {
    examAnswers[qNum] = letter;
  }
  renderExamAnswerSheet();
}

function changeExamQuestionCount(val) {
  examQuestionCount = Math.max(10, Math.min(200, Number(val) || 50));
  const totalInput = document.getElementById("examTotalInput");
  if (totalInput && !totalInput.value) totalInput.placeholder = String(examQuestionCount);
  renderExamAnswerSheet();
}

function clearExamAnswers() {
  examAnswers = {};
  renderExamAnswerSheet();
}

function toggleViewerExamMode(forceState) {
  viewerExamModeOpen = typeof forceState === "boolean" ? forceState : !viewerExamModeOpen;
  const box = document.getElementById("viewerModalBox");
  const layout = document.getElementById("viewerSplitLayout");
  const btn = document.getElementById("examModeToggleBtn");
  if (box) box.classList.toggle("exam-mode", viewerExamModeOpen);
  if (layout) layout.classList.toggle("exam-mode", viewerExamModeOpen);
  if (btn) btn.classList.toggle("active-exam-btn", viewerExamModeOpen);
  if (viewerExamModeOpen) {
    updateExamTimerUI();
    renderExamAnswerSheet();
  }
}

function saveExamAttemptFromViewer() {
  const test = MOCK_TESTS[activeViewerMockIndex];
  if (!test) return;
  const key = getMockKey(test);
  const scoreRaw = document.getElementById("examScoreInput")?.value;
  const totalRaw = document.getElementById("examTotalInput")?.value;
  const score = scoreRaw !== "" && scoreRaw !== undefined ? Math.max(0, Number(scoreRaw)) : null;
  const total = totalRaw !== "" && totalRaw !== undefined ? Math.max(1, Number(totalRaw)) : (score !== null ? examQuestionCount : null);

  STUDY_PROGRESS.completedMocks[key] = {
    title: test.title,
    completedAt: new Date().toISOString(),
    score,
    total,
    questionCount: examQuestionCount,
    answers: { ...examAnswers }
  };
  recordTodayActivity();
  persistStudyProgress(true);
  renderMockTests();
  if (typeof showToast === "function") {
    showToast({ type: "success", message: _t("exam.savedToast", { title: test.title }), saveToInbox: true });
  }
}

function showPdfOverlayError(overlay, index) {
  if (!overlay) return;
  overlay.innerHTML = `
    <div class="inline-error-card" style="max-width:440px;margin:0 auto;">
      <div class="inline-error-head">
        <span class="inline-error-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg></span>
        <div class="inline-error-title">${esc(_t("err.pdfLoadTitle"))}</div>
      </div>
      <div class="inline-error-desc">${esc(_t("err.pdfLoadDesc"))}</div>
      <button type="button" class="btn btn-primary btn-sm" onclick="previewPdf(${index})">${esc(_t("err.retry"))}</button>
    </div>
  `;
  overlay.classList.add("visible");
}

async function previewPdf(index) {
  if (!requireAuthForPdf("preview", index)) return;
  const test = MOCK_TESTS[index];
  if (!test || !test.pdfUrl) {
    if (typeof showToast === "function") showToast({ type: "warning", message: _t("mock.noPdf", { title: test?.title || "" }) });
    return;
  }

  activeViewerMockIndex = index;
  const key = getMockKey(test);
  const existingRecord = STUDY_PROGRESS.completedMocks[key];
  examAnswers = existingRecord && existingRecord.answers ? { ...existingRecord.answers } : {};
  examQuestionCount = existingRecord && existingRecord.questionCount ? existingRecord.questionCount : 50;
  const qSel = document.getElementById("examQuestionCountSelect");
  if (qSel) qSel.value = String(examQuestionCount);
  const scoreIn = document.getElementById("examScoreInput");
  const totalIn = document.getElementById("examTotalInput");
  if (scoreIn) scoreIn.value = existingRecord?.score !== null && existingRecord?.score !== undefined ? String(existingRecord.score) : "";
  if (totalIn) totalIn.value = existingRecord?.total ? String(existingRecord.total) : "";
  resetExamTimer();
  toggleViewerExamMode(false);

  const token = ++activePdfPreviewToken;
  const viewerTitle = document.getElementById("viewerTitle");
  const iframe = document.getElementById("pdfIframe");
  const overlay = document.getElementById("pdfViewerOverlay");
  const dl = document.getElementById("viewerDownloadLink");
  const modal = document.getElementById("viewerModal");
  if (!iframe || !modal) return;

  viewerTitle.textContent = test.title;
  dl.href = test.pdfUrl;
  dl.setAttribute("download", `${test.title}.pdf`);
  iframe.onload = null;
  iframe.src = "about:blank";
  modal.classList.add("open");
  if (typeof syncModalScrollLock === "function") syncModalScrollLock();

  let skTimer = null;
  if (overlay && window.AstrebarSkeletons) {
    overlay.classList.remove("visible");
    skTimer = setTimeout(() => {
      if (token !== activePdfPreviewToken) return;
      overlay.innerHTML = window.AstrebarSkeletons.buildPdfViewerSkeleton();
      overlay.classList.add("visible");
    }, 80);
  }

  if (!test.pdfUrl.startsWith("blob:")) {
    try {
      const check = await fetch(test.pdfUrl, { method: "HEAD", cache: "no-store" });
      if (token !== activePdfPreviewToken) return;
      if (!check.ok) {
        clearTimeout(skTimer);
        showPdfOverlayError(overlay, index);
        return;
      }
    } catch (err) {
      if (token !== activePdfPreviewToken) return;
      clearTimeout(skTimer);
      showPdfOverlayError(overlay, index);
      return;
    }
  }

  iframe.onload = () => {
    if (token !== activePdfPreviewToken) return;
    clearTimeout(skTimer);
    if (overlay) overlay.classList.remove("visible");
  };
  iframe.src = test.pdfUrl;
}

function downloadPdf(index) {
  if (!requireAuthForPdf("download", index)) return;
  const test = MOCK_TESTS[index];
  if (!test.pdfUrl) {
    if (typeof showToast === "function") showToast({ type: "warning", message: _t("mock.noPdf", { title: test.title }) });
    return;
  }
  const a = document.createElement("a");
  a.href = test.pdfUrl;
  a.download = `${test.title}.pdf`;
  a.click();
}

function updateAdminUI() {
  const addBtn = document.getElementById("addPdfBtn");
  const addLessonBtn = document.getElementById("addLessonBtn");
  const isAdmin = typeof isAdminUser === "function" && isAdminUser();
  if (addBtn) addBtn.style.display = isAdmin ? "" : "none";
  if (addLessonBtn) addLessonBtn.style.display = isAdmin ? "" : "none";
  if (!isAdmin) {
    const modal = document.getElementById("addPdfModal");
    if (modal && modal.classList.contains("open")) closeAddPdfModal();
    const lModal = document.getElementById("addLessonModal");
    if (lModal && lModal.classList.contains("open")) closeAddLessonModal();
  }
  if (document.getElementById("lessonMenu") && practiceLessonsLoaded) {
    renderLessonMenu();
  }
}

function openAddPdfModal() {
  if (typeof isAdminUser !== "function" || !isAdminUser()) {
    if (typeof showToast === "function") showToast({ type: "error", message: _t("mock.adminOnly") });
    return;
  }
  const form = document.getElementById("addPdfForm");
  if (form) form.reset();
  const idInput = document.getElementById("pdfEditIdInput");
  const origInput = document.getElementById("pdfEditOrigTitleInput");
  const titleEl = document.getElementById("addPdfModalTitle");
  if (idInput) idInput.value = "";
  if (origInput) origInput.value = "";
  if (titleEl) titleEl.textContent = _t("mock.modalAddTitle");
  document.getElementById("addPdfModal").classList.add("open");
  if (typeof syncModalScrollLock === "function") syncModalScrollLock();
}

function openEditPdfModal(index) {
  if (typeof isAdminUser !== "function" || !isAdminUser()) {
    if (typeof showToast === "function") showToast({ type: "error", message: _t("mock.adminOnly") });
    return;
  }
  const test = MOCK_TESTS[index];
  if (!test) return;
  document.getElementById("pdfEditIdInput").value = test.id !== undefined ? String(test.id) : "";
  document.getElementById("pdfEditOrigTitleInput").value = test.title || "";
  document.getElementById("pdfTitleInput").value = test.title || "";
  document.getElementById("pdfSubjectInput").value = test.subject || "General Ability";
  document.getElementById("pdfMetaInput").value = test.meta || "";
  document.getElementById("pdfUrlInput").value = test.pdfUrl || "";
  const titleEl = document.getElementById("addPdfModalTitle");
  if (titleEl) titleEl.textContent = _t("mock.modalEditTitle");
  document.getElementById("addPdfModal").classList.add("open");
  if (typeof syncModalScrollLock === "function") syncModalScrollLock();
}

async function deleteMockTest(index) {
  if (typeof isAdminUser !== "function" || !isAdminUser()) return;
  const test = MOCK_TESTS[index];
  if (!test) return;
  const confirmed = typeof showConfirm === "function"
    ? await showConfirm({
        title: _t("mock.deleteConfirmTitle"),
        message: _t("mock.deleteConfirmMsg", { title: test.title }),
        confirmText: _t("mock.deleteBtn"),
        danger: true
      })
    : window.confirm(`Delete "${test.title}"?`);
  if (!confirmed) return;

  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  try {
    const res = await fetch("/api/mock-tests", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: test.id,
        title: test.title,
        email: user?.email || "",
        discord_id: user?.discord_id || ""
      })
    });
    if (!res.ok) {
      if (typeof showToast === "function") showToast({ type: "error", message: _t("mock.adminOnly") });
      return;
    }
    MOCK_TESTS.splice(index, 1);
    renderMockTests();
    if (typeof showToast === "function") showToast({ type: "success", message: _t("mock.deletedToast", { title: test.title }) });
  } catch (e) {}
}

function closeAddPdfModal() {
  document.getElementById("addPdfModal")?.classList.remove("open");
  if (typeof syncModalScrollLock === "function") syncModalScrollLock();
}

function closeViewerModal() {
  activePdfPreviewToken++;
  clearInterval(examTimerInterval);
  examTimerInterval = null;
  viewerExamModeOpen = false;
  document.getElementById("viewerModalBox")?.classList.remove("exam-mode");
  document.getElementById("viewerSplitLayout")?.classList.remove("exam-mode");
  document.getElementById("viewerModal")?.classList.remove("open");
  if (typeof syncModalScrollLock === "function") syncModalScrollLock();
  const overlay = document.getElementById("pdfViewerOverlay");
  if (overlay) overlay.classList.remove("visible");
  const iframe = document.getElementById("pdfIframe");
  if (iframe) { iframe.onload = null; iframe.src = ""; }
}

async function handleAddPdfSubmit(e) {
  e.preventDefault();
  if (typeof isAdminUser !== "function" || !isAdminUser()) {
    if (typeof showToast === "function") showToast({ type: "error", message: _t("mock.adminOnly") });
    closeAddPdfModal();
    return;
  }
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  const editId = document.getElementById("pdfEditIdInput")?.value || "";
  const origTitle = document.getElementById("pdfEditOrigTitleInput")?.value || "";
  const isEditing = Boolean(editId || origTitle);

  const title = document.getElementById("pdfTitleInput").value.trim();
  const subject = document.getElementById("pdfSubjectInput").value;
  const meta = document.getElementById("pdfMetaInput").value.trim();
  const fileInput = document.getElementById("pdfFileInput");
  const urlInput = document.getElementById("pdfUrlInput").value.trim();
  let finalUrl = urlInput;
  if (fileInput.files && fileInput.files[0]) {
    finalUrl = URL.createObjectURL(fileInput.files[0]);
  }
  const payloadTest = { title, subject, meta, pdfUrl: finalUrl };

  try {
    const res = await fetch("/api/mock-tests", {
      method: isEditing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(isEditing ? { id: editId || undefined, originalTitle: origTitle } : {}),
        ...payloadTest,
        email: user?.email || "",
        discord_id: user?.discord_id || ""
      })
    });
    if (res.status === 403) {
      if (typeof showToast === "function") showToast({ type: "error", message: _t("mock.adminOnly") });
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (isEditing) {
      const idx = MOCK_TESTS.findIndex(t => (editId && String(t.id) === String(editId)) || (origTitle && t.title === origTitle));
      if (idx !== -1) MOCK_TESTS[idx] = { ...MOCK_TESTS[idx], ...(data.test || payloadTest) };
      if (typeof showToast === "function") showToast({ type: "success", message: _t("mock.updatedToast", { title }) });
    } else {
      MOCK_TESTS.unshift(data.test || payloadTest);
      if (typeof showToast === "function") {
        showToast({
          type: "success",
          titleKey: "notif.testAddedTitle",
          messageKey: "notif.testAddedMsg",
          vars: { title },
          saveToInbox: true,
          link: "mock-test.html"
        });
      }
    }
  } catch (err) {}

  renderMockTests();
  e.target.reset();
  closeAddPdfModal();
}

/* ============================================================================
   PERSISTENT FOCUS TIMER (with Backend Focus Session Logging)
============================================================================ */
const TIMER_STORAGE_KEY = "astrebar_focus_timer";
let timerSeconds = 25 * 60;
let initialSeconds = 25 * 60;
let timerEndAt = null;
let timerInterval = null;
let timerState = "ready";
let timerDismissed = false;
let timerMinimized = false;
let timerPos = null;

function isPracticePage() {
  return Boolean(document.getElementById("timerDisplay"));
}

function formatTime(sec) {
  const safe = Math.max(0, Math.floor(sec || 0));
  const m = String(Math.floor(safe / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function saveTimerState() {
  try {
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify({
      initialSeconds,
      remainingSeconds: timerSeconds,
      endAt: timerState === "running" ? timerEndAt : null,
      state: timerState,
      dismissed: timerDismissed,
      minimized: timerMinimized,
      pos: timerPos
    }));
  } catch (e) {}
}

function loadTimerState() {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function playTimerChime() {
  try {
    const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    if (user && user.preferences && user.preferences.timerChime === false) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.52);
  } catch (e) {}
}

function recordCompletedFocusSession(durationMins) {
  const mins = Math.max(1, Math.round(durationMins || 25));
  const activeLesson = getLocalizedLesson(currentLessonIdx);
  const title = activeLesson?.title || _t("practice.timerLabel");
  const entry = { id: Date.now(), lessonTitle: title, durationMinutes: mins, completedAt: new Date().toISOString() };
  STUDY_PROGRESS.focusSessions.unshift(entry);
  STUDY_PROGRESS.focusSessions = STUDY_PROGRESS.focusSessions.slice(0, 200);
  recordTodayActivity();
  persistStudyProgress(false);

  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  if (user && (user.email || user.discord_id)) {
    fetch("/api/user/focus-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email || "",
        discord_id: user.discord_id || "",
        lesson_title: title,
        duration_minutes: mins
      })
    }).catch(() => {});
  }
}

function updateTimerDisplay() {
  const formatted = formatTime(timerSeconds);
  const display = document.getElementById("timerDisplay");
  if (display) display.textContent = formatted;
  const floatDisplay = document.getElementById("floatingTimerDisplay");
  if (floatDisplay) floatDisplay.textContent = formatted;
  const miniDisplay = document.getElementById("floatingTimerMiniTime");
  if (miniDisplay) miniDisplay.textContent = formatted;
}

function refreshTimerLanguage() {
  let toggleText = _t("practice.timerStart");
  let statusText = _t("practice.timerReady");
  if (timerState === "running") {
    toggleText = _t("practice.timerPause");
    statusText = _t("practice.timerFocusing");
  } else if (timerState === "paused") {
    toggleText = _t("practice.timerResume");
    statusText = _t("practice.timerPaused");
  } else if (timerState === "complete") {
    toggleText = _t("practice.timerStart");
    statusText = _t("practice.timerComplete");
  }

  const btn = document.getElementById("timerToggleBtn");
  const status = document.getElementById("timerStatus");
  if (btn) btn.textContent = toggleText;
  if (status) status.textContent = statusText;

  const floatEl = document.getElementById("floatingFocusTimer");
  if (floatEl) {
    floatEl.classList.remove("state-ready", "state-running", "state-paused", "state-complete");
    floatEl.classList.add(`state-${timerState}`);
    const fTitle = floatEl.querySelector(".floating-timer-title");
    if (fTitle) fTitle.textContent = _t("practice.timerLabel");
    const fBtn = document.getElementById("floatingTimerToggleBtn");
    if (fBtn) fBtn.textContent = toggleText;
    const fReset = document.getElementById("floatingTimerResetBtn");
    if (fReset) fReset.textContent = _t("practice.timerReset");
    const fStatus = document.getElementById("floatingTimerStatus");
    if (fStatus) fStatus.textContent = statusText;
    const openLink = document.getElementById("floatingTimerOpenPractice");
    if (openLink) openLink.title = _t("practice.openPractice");
    const minBtn = document.getElementById("floatingTimerMinBtn");
    if (minBtn) {
      minBtn.textContent = timerMinimized ? "+" : "−";
      minBtn.title = timerMinimized ? _t("practice.expand") : _t("practice.minimize");
    }
    const closeBtn = document.getElementById("floatingTimerCloseBtn");
    if (closeBtn) closeBtn.title = _t("practice.closeTimer");
    floatEl.querySelectorAll(".floating-preset-btn").forEach((pBtn) => {
      const mins = pBtn.getAttribute("data-mins");
      if (mins) pBtn.textContent = _t(`practice.preset${mins}`);
    });
    const fCustomInput = document.getElementById("floatingTimerCustomInput");
    if (fCustomInput) fCustomInput.placeholder = _t("practice.customPh");
    const fCustomBtn = document.getElementById("floatingTimerCustomBtn");
    if (fCustomBtn) fCustomBtn.textContent = _t("practice.setCustom");
  }
}

function clampFloatingTimerPos(el, left, top) {
  const rect = el.getBoundingClientRect();
  const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
  const maxTop = Math.max(56, window.innerHeight - rect.height - 8);
  return {
    left: Math.min(Math.max(8, left), maxLeft),
    top: Math.min(Math.max(56, top), maxTop)
  };
}

function applyFloatingTimerPos(el) {
  if (!el || !timerPos || typeof timerPos.left !== "number" || typeof timerPos.top !== "number") return;
  el.style.right = "auto";
  el.style.bottom = "auto";
  const clamped = clampFloatingTimerPos(el, timerPos.left, timerPos.top);
  el.style.left = `${clamped.left}px`;
  el.style.top = `${clamped.top}px`;
}

function setupFloatingTimerDrag(el) {
  const handle = el.querySelector("#floatingTimerDragHandle");
  if (!handle) return;

  let dragging = false;
  let offsetX = 0;
  let offsetY = 0;

  handle.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, a")) return;
    dragging = true;
    const rect = el.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    el.classList.add("dragging");
    handle.setPointerCapture?.(e.pointerId);
  });

  handle.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const clamped = clampFloatingTimerPos(el, e.clientX - offsetX, e.clientY - offsetY);
    el.style.right = "auto";
    el.style.bottom = "auto";
    el.style.left = `${clamped.left}px`;
    el.style.top = `${clamped.top}px`;
    timerPos = clamped;
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove("dragging");
    saveTimerState();
  };

  handle.addEventListener("pointerup", endDrag);
  handle.addEventListener("pointercancel", endDrag);
}

function ensureFloatingTimer() {
  if (isPracticePage()) return null;
  let el = document.getElementById("floatingFocusTimer");
  if (!el) {
    const html = `
      <div class="floating-timer" id="floatingFocusTimer" role="region" aria-label="Focus Timer">
        <div class="floating-timer-header" id="floatingTimerDragHandle">
          <div class="floating-timer-title-group">
            <span class="floating-timer-dot"></span>
            <span class="floating-timer-title">${esc(_t("practice.timerLabel"))}</span>
            <span class="floating-timer-mini-time" id="floatingTimerMiniTime">${formatTime(timerSeconds)}</span>
          </div>
          <div class="floating-timer-head-actions">
            <a href="practice.html" class="floating-timer-icon-btn" id="floatingTimerOpenPractice" title="${esc(_t("practice.openPractice"))}">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            </a>
            <button type="button" class="floating-timer-icon-btn" id="floatingTimerMinBtn" onclick="toggleFloatingTimerMinimize()" title="${esc(_t("practice.minimize"))}">−</button>
            <button type="button" class="floating-timer-icon-btn" id="floatingTimerCloseBtn" onclick="dismissFloatingTimer()" title="${esc(_t("practice.closeTimer"))}">✕</button>
          </div>
        </div>
        <div class="floating-timer-body">
          <div class="floating-timer-row">
            <div class="floating-timer-display" id="floatingTimerDisplay">${formatTime(timerSeconds)}</div>
            <span class="floating-timer-status" id="floatingTimerStatus"></span>
          </div>
          <div class="floating-timer-presets">
            <button type="button" class="floating-preset-btn" data-mins="15" onclick="setTimerMinutes(15)">${esc(_t("practice.preset15"))}</button>
            <button type="button" class="floating-preset-btn" data-mins="25" onclick="setTimerMinutes(25)">${esc(_t("practice.preset25"))}</button>
            <button type="button" class="floating-preset-btn" data-mins="45" onclick="setTimerMinutes(45)">${esc(_t("practice.preset45"))}</button>
            <button type="button" class="floating-preset-btn" data-mins="60" onclick="setTimerMinutes(60)">${esc(_t("practice.preset60"))}</button>
          </div>
          <div class="timer-custom-row">
            <input type="number" id="floatingTimerCustomInput" class="timer-custom-input" min="1" max="300" step="1" placeholder="${esc(_t("practice.customPh"))}" onkeydown="if(event.key==='Enter'){event.preventDefault();applyCustomTimer('floatingTimerCustomInput');}">
            <button type="button" id="floatingTimerCustomBtn" class="timer-custom-btn" onclick="applyCustomTimer('floatingTimerCustomInput')">${esc(_t("practice.setCustom"))}</button>
          </div>
          <div class="floating-timer-controls">
            <button type="button" class="btn-timer-start" id="floatingTimerToggleBtn" onclick="toggleTimer()"></button>
            <button type="button" class="btn-timer-reset" id="floatingTimerResetBtn" onclick="resetTimer()"></button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", html);
    el = document.getElementById("floatingFocusTimer");
    setupFloatingTimerDrag(el);
  }
  el.classList.toggle("minimized", Boolean(timerMinimized));
  applyFloatingTimerPos(el);
  syncPresetHighlight();
  updateTimerDisplay();
  refreshTimerLanguage();
  return el;
}

function removeFloatingTimer() {
  const el = document.getElementById("floatingFocusTimer");
  if (el) el.remove();
}

function toggleFloatingTimerMinimize() {
  timerMinimized = !timerMinimized;
  const el = document.getElementById("floatingFocusTimer");
  if (el) {
    el.classList.toggle("minimized", timerMinimized);
    applyFloatingTimerPos(el);
  }
  refreshTimerLanguage();
  saveTimerState();
}

function dismissFloatingTimer() {
  timerDismissed = true;
  removeFloatingTimer();
  saveTimerState();
}

function startTimerInterval() {
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timerSeconds = Math.max(0, Math.round((timerEndAt - Date.now()) / 1000));
    updateTimerDisplay();
    if (timerSeconds > 0) return;

    clearInterval(timerInterval);
    timerInterval = null;
    timerEndAt = null;
    timerState = "complete";
    timerDismissed = false;
    saveTimerState();
    recordCompletedFocusSession(Math.round(initialSeconds / 60));
    if (!isPracticePage()) ensureFloatingTimer();
    refreshTimerLanguage();
    playTimerChime();
    if (typeof showToast === "function") {
      showToast({
        type: "success",
        titleKey: "notif.timerDoneTitle",
        messageKey: "practice.timerCompleteAlert",
        saveToInbox: true,
        link: "practice.html",
        duration: 5000
      });
    }
  }, 500);
}

function syncPresetHighlight() {
  const mins = Math.round(initialSeconds / 60);
  document.querySelectorAll(".preset-btn[data-mins], .floating-preset-btn").forEach((b) => {
    const btnMins = Number(b.getAttribute("data-mins"));
    b.classList.toggle("active", btnMins === mins);
  });
}

function setTimerMinutes(mins) {
  const parsed = Math.min(300, Math.max(1, Math.round(Number(mins))));
  if (!Number.isFinite(parsed)) return;
  clearInterval(timerInterval);
  timerInterval = null;
  timerEndAt = null;
  timerState = "ready";
  timerDismissed = false;
  initialSeconds = parsed * 60;
  timerSeconds = initialSeconds;
  syncPresetHighlight();
  updateTimerDisplay();
  refreshTimerLanguage();
  saveTimerState();
}

function applyCustomTimer(inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const val = parseInt(input.value, 10);
  if (!Number.isFinite(val) || val < 1) {
    input.focus();
    return;
  }
  const clamped = Math.min(300, Math.max(1, val));
  input.value = "";
  setTimerMinutes(clamped);
}

function toggleTimer() {
  if (timerState === "running") {
    clearInterval(timerInterval);
    timerInterval = null;
    if (timerEndAt) {
      timerSeconds = Math.max(0, Math.round((timerEndAt - Date.now()) / 1000));
    }
    timerEndAt = null;
    timerState = "paused";
    updateTimerDisplay();
    refreshTimerLanguage();
    saveTimerState();
  } else {
    if (timerState === "complete" || timerSeconds <= 0) {
      timerSeconds = initialSeconds;
    }
    timerState = "running";
    timerDismissed = false;
    timerEndAt = Date.now() + timerSeconds * 1000;
    updateTimerDisplay();
    refreshTimerLanguage();
    saveTimerState();
    startTimerInterval();
  }
}

function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  timerEndAt = null;
  timerState = "ready";
  timerSeconds = initialSeconds;
  updateTimerDisplay();
  refreshTimerLanguage();
  saveTimerState();
}

function initPersistentTimer() {
  const saved = loadTimerState();
  if (saved) {
    initialSeconds = typeof saved.initialSeconds === "number" && saved.initialSeconds > 0 ? saved.initialSeconds : 25 * 60;
    timerDismissed = Boolean(saved.dismissed);
    timerMinimized = Boolean(saved.minimized);
    timerPos = saved.pos || null;

    if (saved.state === "running" && saved.endAt) {
      const remaining = Math.max(0, Math.round((saved.endAt - Date.now()) / 1000));
      if (remaining > 0) {
        timerSeconds = remaining;
        timerEndAt = saved.endAt;
        timerState = "running";
        startTimerInterval();
      } else {
        timerSeconds = 0;
        timerEndAt = null;
        timerState = "complete";
        timerDismissed = false;
        saveTimerState();
      }
    } else if (saved.state === "paused") {
      timerSeconds = typeof saved.remainingSeconds === "number" ? saved.remainingSeconds : initialSeconds;
      timerEndAt = null;
      timerState = "paused";
    } else if (saved.state === "complete") {
      timerSeconds = 0;
      timerEndAt = null;
      timerState = "complete";
    } else {
      timerSeconds = initialSeconds;
      timerEndAt = null;
      timerState = "ready";
    }
  }

  if (isPracticePage()) {
    removeFloatingTimer();
    syncPresetHighlight();
    updateTimerDisplay();
    refreshTimerLanguage();
  } else if (timerState !== "ready" && !timerDismissed) {
    ensureFloatingTimer();
  } else {
    removeFloatingTimer();
  }
}

window.addEventListener("resize", () => {
  const el = document.getElementById("floatingFocusTimer");
  if (el) applyFloatingTimerPos(el);
});

window.addEventListener("storage", (e) => {
  if (e.key !== TIMER_STORAGE_KEY) return;
  clearInterval(timerInterval);
  timerInterval = null;
  const saved = loadTimerState();
  if (!saved) {
    timerState = "ready";
    initialSeconds = 25 * 60;
    timerSeconds = initialSeconds;
    timerEndAt = null;
    timerDismissed = false;
    removeFloatingTimer();
    updateTimerDisplay();
    refreshTimerLanguage();
    return;
  }
  initPersistentTimer();
  if (!isPracticePage() && (timerState === "ready" || timerDismissed)) {
    removeFloatingTimer();
  }
});

/* ============================================================================
   PRACTICE PAGE (Lessons, Mistake Bank, Accuracy Tracking, Admin Manager)
============================================================================ */
let LESSONS = [];
let practiceLessonsLoaded = false;
let practiceLessonsFetchPromise = null;
let practiceLessonsError = false;

let currentLessonIdx = 0, currentQuestionIdx = 0, selectedOptionIdx = null, answerChecked = false;
let practiceMode = "lessons"; // "lessons" | "mistakes"

function getLessonId(idx) {
  const raw = LESSONS[idx];
  return String(raw?.id || `lesson-${idx + 1}`);
}

function getLocalizedLesson(idx) {
  const lang = getLang();
  const raw = LESSONS[idx];
  if (!raw) return null;
  return raw[lang] || raw.en;
}

function renderPracticeLoadError() {
  const menu = document.getElementById("lessonMenu");
  const summaryEl = document.getElementById("lessonSummary");
  const counterEl = document.getElementById("questionCounter");
  const qTextEl = document.getElementById("questionText");
  const optsEl = document.getElementById("optionsList");
  const expBox = document.getElementById("explanationBox");
  if (menu) menu.innerHTML = "";
  if (counterEl) counterEl.textContent = "";
  if (qTextEl) qTextEl.textContent = "";
  if (expBox) { expBox.classList.remove("visible"); expBox.innerHTML = ""; }
  if (summaryEl) summaryEl.style.display = "none";
  if (optsEl) {
    optsEl.innerHTML = `
      <div class="inline-error-card" role="alert">
        <div class="inline-error-head">
          <span class="inline-error-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></span>
          <div class="inline-error-title" data-i18n="err.practiceLoadTitle">${esc(_t("err.practiceLoadTitle"))}</div>
        </div>
        <div class="inline-error-desc" data-i18n="err.practiceLoadDesc">${esc(_t("err.practiceLoadDesc"))}</div>
        <button type="button" class="btn btn-primary btn-sm" onclick="fetchPracticeLessons(true)" data-i18n="err.retry">${esc(_t("err.retry"))}</button>
      </div>
    `;
  }
}

function showPracticeDataSkeleton() {
  const menu = document.getElementById("lessonMenu");
  const summaryEl = document.getElementById("lessonSummary");
  const counterEl = document.getElementById("questionCounter");
  const qTextEl = document.getElementById("questionText");
  const optsEl = document.getElementById("optionsList");
  if (!window.AstrebarSkeletons) return;
  if (menu) menu.innerHTML = window.AstrebarSkeletons.buildPracticeLessonMenuSkeleton(3);
  if (summaryEl) {
    summaryEl.style.display = "";
    summaryEl.innerHTML = `<div class="sk sk-line" style="width:45%;margin-bottom:6px;"></div><div class="sk sk-line sm" style="width:90%;"></div>`;
  }
  if (counterEl) counterEl.innerHTML = `<span class="sk sk-inline sk-line sm" style="width:100px;"></span>`;
  if (qTextEl) qTextEl.innerHTML = `<div class="sk sk-line lg" style="width:85%;height:22px;margin-bottom:8px;"></div><div class="sk sk-line lg" style="width:52%;height:22px;"></div>`;
  if (optsEl) {
    optsEl.innerHTML = Array.from({ length: 4 }, (_, i) => `
      <div class="sk-option-row" aria-hidden="true">
        <span class="sk sk-line sm" style="width:18px;flex-shrink:0;"></span>
        <span class="sk sk-line" style="width:${["54%", "70%", "60%", "48%"][i]};"></span>
      </div>
    `).join("");
  }
}

async function fetchPracticeLessons(force = false, immediateSkeleton = false) {
  const menu = document.getElementById("lessonMenu");
  if (!menu) return;

  if (practiceLessonsLoaded && !force) {
    const summaryEl = document.getElementById("lessonSummary");
    if (summaryEl) summaryEl.style.display = "";
    renderLessonMenu();
    renderPracticeQuestion();
    updateMistakeBadge();
    renderPracticeAccuracyBadge();
    if (practiceMode === "mistakes") renderMistakesWorkspace();
    return;
  }

  if (practiceLessonsFetchPromise && !force) {
    if (immediateSkeleton) showPracticeDataSkeleton();
    return practiceLessonsFetchPromise;
  }

  practiceLessonsError = false;
  let skeletonTimer = null;
  if (force || immediateSkeleton) {
    showPracticeDataSkeleton();
  } else {
    skeletonTimer = setTimeout(() => {
      if (!practiceLessonsLoaded && !practiceLessonsError && document.getElementById("lessonMenu")) {
        showPracticeDataSkeleton();
      }
    }, DATA_SKELETON_THRESHOLD_MS);
  }

  practiceLessonsFetchPromise = (async () => {
    try {
      const res = await fetch("/api/practice-lessons", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error("Invalid practice lessons payload");
      LESSONS = data;
      if (currentLessonIdx >= LESSONS.length) currentLessonIdx = 0;
      practiceLessonsLoaded = true;
      practiceLessonsError = false;
      clearTimeout(skeletonTimer);
      const summaryEl = document.getElementById("lessonSummary");
      if (summaryEl) summaryEl.style.display = "";
      renderLessonMenu();
      renderPracticeQuestion();
      updateMistakeBadge();
      renderPracticeAccuracyBadge();
      if (practiceMode === "mistakes") renderMistakesWorkspace();
    } catch (err) {
      clearTimeout(skeletonTimer);
      practiceLessonsError = true;
      renderPracticeLoadError();
    } finally {
      practiceLessonsFetchPromise = null;
    }
  })();

  return practiceLessonsFetchPromise;
}

function updateMistakeBadge() {
  const badge = document.getElementById("mistakeCountBadge");
  if (badge) badge.textContent = String((STUDY_PROGRESS.mistakes || []).length);
}

function renderPracticeAccuracyBadge() {
  const el = document.getElementById("practiceAccuracyBadge");
  if (!el) return;
  const total = Number(STUDY_PROGRESS.quizStats?.totalAnswered) || 0;
  const correct = Number(STUDY_PROGRESS.quizStats?.totalCorrect) || 0;
  if (total === 0) {
    el.textContent = "";
    return;
  }
  const pct = Math.round((correct / total) * 100);
  el.textContent = _t("practice.accuracyChip", { correct, total, pct });
}

function setPracticeMode(mode) {
  practiceMode = mode === "mistakes" ? "mistakes" : "lessons";
  document.getElementById("practiceTabLessons")?.classList.toggle("active", practiceMode === "lessons");
  document.getElementById("practiceTabMistakes")?.classList.toggle("active", practiceMode === "mistakes");
  const lessonsWs = document.getElementById("lessonsWorkspace");
  const mistakesWs = document.getElementById("mistakesWorkspace");
  if (lessonsWs) lessonsWs.style.display = practiceMode === "lessons" ? "" : "none";
  if (mistakesWs) mistakesWs.style.display = practiceMode === "mistakes" ? "" : "none";
  if (practiceMode === "mistakes") renderMistakesWorkspace();
}

function renderMistakesWorkspace() {
  const wrap = document.getElementById("mistakesWorkspace");
  if (!wrap) return;
  const mistakes = STUDY_PROGRESS.mistakes || [];
  if (mistakes.length === 0) {
    wrap.innerHTML = `
      <div class="mistake-empty-card">
        <div class="mock-empty-title">${esc(_t("practice.mistakesEmptyTitle"))}</div>
        <div class="mock-empty-desc">${esc(_t("practice.mistakesEmptyDesc"))}</div>
        <button type="button" class="btn btn-primary btn-sm" onclick="setPracticeMode('lessons')">${esc(_t("practice.backToLessons"))}</button>
      </div>
    `;
    return;
  }

  const letters = ["A", "B", "C", "D"];
  wrap.innerHTML = mistakes.map((m, mIdx) => {
    const lessonIdx = LESSONS.findIndex((l, i) => String(l.id || `lesson-${i + 1}`) === String(m.lessonId));
    const loc = lessonIdx !== -1 ? getLocalizedLesson(lessonIdx) : null;
    const qObj = loc?.questions?.[m.questionIdx];
    if (!qObj) return "";
    return `
      <div class="mistake-item-card" id="mistakeCard-${mIdx}">
        <div class="mistake-item-head">
          <span class="badge">${esc(loc.title)}</span>
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="badge badge-danger-soft">${esc(_t("practice.missedCount", { count: m.wrongCount || 1 }))}</span>
            <button type="button" class="btn btn-outline btn-sm" onclick="markMistakeMastered('${esc(m.key)}')">${esc(_t("practice.markMastered"))}</button>
          </div>
        </div>
        <div class="mistake-item-q">${esc(qObj.q)}</div>
        <div class="mistake-options-list">
          ${qObj.options.map((opt, oIdx) => `
            <button type="button" class="option-btn mistake-opt-btn" onclick="answerMistakeOption(${mIdx}, ${oIdx}, ${qObj.answer}, '${esc(m.key)}')">
              <strong>${letters[oIdx]}.</strong><span>${esc(opt)}</span>
            </button>
          `).join("")}
        </div>
        <div class="explanation-box" id="mistakeExp-${mIdx}">
          <strong>${esc(_t("practice.explanation"))}</strong> ${esc(qObj.explanation)}
        </div>
      </div>
    `;
  }).join("");
}
window.renderMistakesWorkspace = renderMistakesWorkspace;

function answerMistakeOption(mIdx, chosenIdx, correctIdx) {
  const card = document.getElementById(`mistakeCard-${mIdx}`);
  if (!card) return;
  card.querySelectorAll(".mistake-opt-btn").forEach((btn, i) => {
    btn.classList.remove("selected", "correct", "wrong");
    if (i === correctIdx) btn.classList.add("correct");
    else if (i === chosenIdx) btn.classList.add("wrong");
  });
  const exp = document.getElementById(`mistakeExp-${mIdx}`);
  if (exp) exp.classList.add("visible");
}

function markMistakeMastered(key) {
  STUDY_PROGRESS.mistakes = (STUDY_PROGRESS.mistakes || []).filter(m => m.key !== key);
  persistStudyProgress(true);
  updateMistakeBadge();
  renderMistakesWorkspace();
  if (typeof showToast === "function") showToast({ type: "success", message: _t("practice.masteredToast") });
}

function renderLessonMenu() {
  const menu = document.getElementById("lessonMenu");
  if (!menu) return;
  if (!practiceLessonsLoaded || !LESSONS.length) return;
  const isAdmin = typeof isAdminUser === "function" && isAdminUser();
  menu.innerHTML = LESSONS.map((raw, i) => {
    const lesson = getLocalizedLesson(i);
    if (!lesson) return "";
    const lessonId = getLessonId(i);
    const delBtn = isAdmin && LESSONS.length > 1
      ? `<span class="lesson-del-btn" role="button" tabindex="0" onclick="event.stopPropagation(); deletePracticeLesson('${esc(lessonId)}')" title="${esc(_t("mock.deleteBtn"))}">✕</span>`
      : "";
    return `
      <button class="lesson-item ${i === currentLessonIdx ? "active" : ""}" onclick="selectLesson(${i})">
        <span class="lesson-item-head"><span>${esc(lesson.title)}</span>${delBtn}</span>
        <span>${esc(lesson.subtitle)}</span>
      </button>
    `;
  }).join("");
}

function selectLesson(idx) {
  if (!LESSONS[idx]) return;
  currentLessonIdx = idx; currentQuestionIdx = 0; selectedOptionIdx = null; answerChecked = false;
  setPracticeMode("lessons");
  renderLessonMenu(); renderPracticeQuestion();
}

function renderPracticeQuestion() {
  const summaryEl = document.getElementById("lessonSummary");
  if (!summaryEl) return;
  const qBody = document.querySelector(".practice-question-body");
  if (qBody) qBody.scrollTop = 0;
  if (!practiceLessonsLoaded || !LESSONS.length) {
    if (practiceLessonsError) renderPracticeLoadError();
    return;
  }
  const lesson = getLocalizedLesson(currentLessonIdx);
  if (!lesson) return;
  const qObj = lesson.questions[currentQuestionIdx];
  summaryEl.innerHTML = `<strong>${esc(lesson.summaryTitle)}</strong><span>${esc(lesson.summaryText)}</span>`;
  document.getElementById("questionCounter").textContent = _t("practice.questionCounter", {
    current: currentQuestionIdx + 1,
    total: lesson.questions.length
  });
  document.getElementById("questionText").textContent = qObj.q;
  const letters = ["A", "B", "C", "D"];
  document.getElementById("optionsList").innerHTML = qObj.options.map((opt, idx) => {
    let cls = "option-btn";
    if (answerChecked) {
      if (idx === qObj.answer) cls += " correct";
      else if (idx === selectedOptionIdx) cls += " wrong";
    } else if (selectedOptionIdx === idx) {
      cls += " selected";
    }
    return `
      <button class="${cls}" onclick="chooseOption(${idx})">
        <strong>${letters[idx]}.</strong><span>${esc(opt)}</span>
      </button>
    `;
  }).join("");
  const expBox = document.getElementById("explanationBox");
  if (answerChecked) {
    expBox.innerHTML = `<strong>${esc(_t("practice.explanation"))}</strong> ${esc(qObj.explanation)}`;
    expBox.classList.add("visible");
  } else {
    expBox.classList.remove("visible");
    expBox.innerHTML = "";
  }

  const prevBtn = document.getElementById("prevQuestionBtn");
  const nextBtn = document.getElementById("nextQuestionBtn");
  const hidePrev = currentQuestionIdx <= 0;
  const hideNext = currentQuestionIdx >= lesson.questions.length - 1;
  if (prevBtn) {
    prevBtn.style.display = hidePrev ? "none" : "";
  }
  if (nextBtn) {
    nextBtn.style.display = hideNext ? "none" : "";
  }
}

function chooseOption(idx) {
  if (answerChecked) return;
  selectedOptionIdx = idx;
  document.querySelectorAll("#optionsList .option-btn").forEach((btn, i) => {
    btn.classList.remove("selected", "correct", "wrong");
    if (i === idx) btn.classList.add("selected");
  });
}

function checkAnswer() {
  if (answerChecked || !LESSONS.length) return;
  if (selectedOptionIdx === null) {
    if (typeof showToast === "function") showToast({ type: "warning", message: _t("practice.selectFirst") });
    return;
  }
  answerChecked = true;
  const lesson = getLocalizedLesson(currentLessonIdx);
  if (!lesson) return;
  const qObj = lesson.questions[currentQuestionIdx];
  const isCorrect = selectedOptionIdx === qObj.answer;

  const buttons = document.querySelectorAll("#optionsList .option-btn");
  buttons.forEach((btn, i) => {
    btn.classList.remove("selected");
    if (i === qObj.answer) btn.classList.add("correct");
    else if (i === selectedOptionIdx) btn.classList.add("wrong");
  });
  const expBox = document.getElementById("explanationBox");
  expBox.innerHTML = `<strong>${esc(_t("practice.explanation"))}</strong> ${esc(qObj.explanation)}`;
  expBox.classList.add("visible");

  STUDY_PROGRESS.quizStats.totalAnswered = (Number(STUDY_PROGRESS.quizStats.totalAnswered) || 0) + 1;
  if (isCorrect) {
    STUDY_PROGRESS.quizStats.totalCorrect = (Number(STUDY_PROGRESS.quizStats.totalCorrect) || 0) + 1;
  } else {
    const lessonId = getLessonId(currentLessonIdx);
    const key = `${lessonId}:${currentQuestionIdx}`;
    const existing = STUDY_PROGRESS.mistakes.find(m => m.key === key);
    if (existing) {
      existing.wrongCount = (existing.wrongCount || 1) + 1;
      existing.lastWrongAt = new Date().toISOString();
    } else {
      STUDY_PROGRESS.mistakes.unshift({
        key,
        lessonId,
        questionIdx: currentQuestionIdx,
        wrongCount: 1,
        lastWrongAt: new Date().toISOString()
      });
    }
    updateMistakeBadge();
  }
  recordTodayActivity();
  renderPracticeAccuracyBadge();
  persistStudyProgress(true);
}

function nextQuestion() {
  const lesson = getLocalizedLesson(currentLessonIdx);
  if (!lesson) return;
  if (currentQuestionIdx < lesson.questions.length - 1) {
    currentQuestionIdx++; selectedOptionIdx = null; answerChecked = false; renderPracticeQuestion();
  }
}

function prevQuestion() {
  if (!LESSONS.length) return;
  if (currentQuestionIdx > 0) {
    currentQuestionIdx--; selectedOptionIdx = null; answerChecked = false; renderPracticeQuestion();
  }
}

function openAddLessonModal() {
  if (typeof isAdminUser !== "function" || !isAdminUser()) return;
  document.getElementById("addLessonForm")?.reset();
  document.getElementById("addLessonModal")?.classList.add("open");
  if (typeof syncModalScrollLock === "function") syncModalScrollLock();
}

function closeAddLessonModal() {
  document.getElementById("addLessonModal")?.classList.remove("open");
  if (typeof syncModalScrollLock === "function") syncModalScrollLock();
}

async function handleAddLessonSubmit(e) {
  e.preventDefault();
  if (typeof isAdminUser !== "function" || !isAdminUser()) return;
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  const title = document.getElementById("lessonTitleInput").value.trim();
  const subtitle = document.getElementById("lessonSubtitleInput").value.trim();
  const summaryText = document.getElementById("lessonSummaryInput").value.trim();
  const q = document.getElementById("lessonQuestionInput").value.trim();
  const options = [
    document.getElementById("lessonOpt0").value.trim(),
    document.getElementById("lessonOpt1").value.trim(),
    document.getElementById("lessonOpt2").value.trim(),
    document.getElementById("lessonOpt3").value.trim()
  ];
  const answer = Number(document.getElementById("lessonAnswerInput").value) || 0;
  const explanation = document.getElementById("lessonExplanationInput").value.trim();

  const block = {
    title,
    subtitle,
    summaryTitle: title,
    summaryText,
    questions: [{ q, options, answer, explanation }]
  };

  try {
    const res = await fetch("/api/practice-lessons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lesson: { en: block, th: block },
        email: user?.email || "",
        discord_id: user?.discord_id || ""
      })
    });
    const data = await res.json();
    if (res.ok && data.success && Array.isArray(data.lessons)) {
      LESSONS = data.lessons;
      currentLessonIdx = LESSONS.length - 1;
      currentQuestionIdx = 0;
      selectedOptionIdx = null;
      answerChecked = false;
      renderLessonMenu();
      renderPracticeQuestion();
      closeAddLessonModal();
      if (typeof showToast === "function") showToast({ type: "success", message: _t("practice.lessonSavedToast") });
    }
  } catch (err) {}
}

async function deletePracticeLesson(lessonId) {
  if (typeof isAdminUser !== "function" || !isAdminUser()) return;
  const confirmed = typeof showConfirm === "function"
    ? await showConfirm({
        title: _t("practice.deleteLessonTitle"),
        message: _t("practice.deleteLessonMsg"),
        confirmText: _t("mock.deleteBtn"),
        danger: true
      })
    : window.confirm("Delete this lesson?");
  if (!confirmed) return;
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  try {
    const res = await fetch("/api/practice-lessons", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: lessonId,
        email: user?.email || "",
        discord_id: user?.discord_id || ""
      })
    });
    const data = await res.json();
    if (res.ok && data.success && Array.isArray(data.lessons)) {
      LESSONS = data.lessons;
      currentLessonIdx = Math.min(currentLessonIdx, LESSONS.length - 1);
      currentQuestionIdx = 0;
      selectedOptionIdx = null;
      answerChecked = false;
      renderLessonMenu();
      renderPracticeQuestion();
      if (typeof showToast === "function") showToast({ type: "success", message: _t("practice.lessonDeletedToast") });
    }
  } catch (err) {}
}

/* ============================================================================
   RESOURCE PAGE (Branch-Tailored Checklist, Formulas, Countdown, Fitness Calc)
============================================================================ */
const BRANCH_RESOURCE_DATA = {
  police: {
    defaultDate: "2027-03-14",
    en: {
      examTitle: "Royal Police Cadet Academy Prep Exam",
      examNote: "Typical written exam window: March. Customize your exact exam date on the right.",
      checklistTitle: "Police Cadet Core Study Checklist",
      checklistDesc: "Track mastery across all 6 core Armed Forces Prep (Police branch / RPCA) exam subjects.",
      fitnessHint: "Armed Forces Prep Cadet Stage 2 physical score estimator (1,000m Run, Pull-ups, Sit-ups, Push-ups, 50m Swim).",
      checklist: [
        { key: "p1", html: "<strong>Mathematics (High Weight):</strong> Sets, logic, functions, trigonometry, vectors & probability" },
        { key: "p2", html: "<strong>Physics:</strong> Kinematics, Newton's laws, work-energy, electricity & fluids" },
        { key: "p3", html: "<strong>Chemistry & Biology:</strong> Stoichiometry, acid-base, atomic structure & basic genetics" },
        { key: "p4", html: "<strong>English:</strong> Reading passages, cloze tests, grammar accuracy & vocabulary" },
        { key: "p5", html: "<strong>Thai Language:</strong> Reading comprehension, formal idioms, royal vocabulary & literature" },
        { key: "p6", html: "<strong>Social Studies & History:</strong> Constitution, Thai history, geography & civic duties" }
      ],
      formulas: [
        { tag: "Uniform Acceleration (Physics)", val: "v = u + at &nbsp;|&nbsp; s = ut + ½at² &nbsp;|&nbsp; v² = u² + 2as" },
        { tag: "Work & Kinetic Energy", val: "W = F·s·cosθ &nbsp;|&nbsp; Ek = ½mv² &nbsp;|&nbsp; Ep = mgh" },
        { tag: "Quadratic Formula", val: "x = [−b ± √(b² − 4ac)] ÷ 2a" },
        { tag: "If-Clause Type 2", val: "If + Past Simple (V.2 / were), Subject + would + V.inf" }
      ],
      standards: [
        { tag: "8-Station Cadet Physical Test", val: "Includes 1,000m run, pull-ups, sit-ups, push-ups, 50m swim, shuttle run, sit-and-reach & standing jump." },
        { tag: "Swimming Requirement", val: "50m freestyle/breaststroke — under 45s yields top tier points; no resting on pool floor." },
        { tag: "Stage 2 Medical & Documents", val: "National ID, transcript, medical/vision certificate & Royal Police Cadet application slip." }
      ]
    },
    th: {
      examTitle: "สอบภาควิชาการนักเรียนเตรียมทหาร เหล่าตำรวจ (นรต.)",
      examNote: "ช่วงสอบรอบแรกโดยประมาณ: มีนาคม สามารถกำหนดวันสอบเป้าหมายจริงของตนเองได้ด้านขวา",
      checklistTitle: "เช็กลิสต์เตรียมสอบเตรียมทหาร เหล่าตำรวจ (นรต.)",
      checklistDesc: "ติดตามความคืบหน้าการอ่านครบ 6 กลุ่มวิชาหลักของสนามสอบเตรียมทหาร เหล่าตำรวจ (นายร้อยตำรวจ)",
      fitnessHint: "ประมาณการคะแนนพลศึกษารอบ 2 เตรียมทหาร (วิ่ง 1,000 ม., ดึงข้อ, ลุกนั่ง, ดันพื้น, ว่ายน้ำ 50 ม.)",
      checklist: [
        { key: "p1", html: "<strong>คณิตศาสตร์ (น้ำหนักสูง):</strong> เซต ตรรกศาสตร์ ฟังก์ชัน ตรีโกณมิติ เวกเตอร์ และความน่าจะเป็น" },
        { key: "p2", html: "<strong>ฟิสิกส์:</strong> การเคลื่อนที่ กฎนิวตัน งาน-พลังงาน ไฟฟ้า และของไหล" },
        { key: "p3", html: "<strong>เคมีและชีววิทยา:</strong> ปริมาณสารสัมพันธ์ กรด-เบส โครงสร้างอะตอม และพันธุศาสตร์พื้นฐาน" },
        { key: "p4", html: "<strong>ภาษาอังกฤษ:</strong> Reading, Cloze Test, ไวยากรณ์ และคำศัพท์เชิงวิชาการ" },
        { key: "p5", html: "<strong>ภาษาไทย:</strong> การอ่านจับใจความ สำนวน คำราชาศัพท์ และวรรณคดี" },
        { key: "p6", html: "<strong>สังคมศึกษาและประวัติศาสตร์:</strong> รัฐธรรมนูญ ประวัติศาสตร์ไทย ภูมิศาสตร์ และหน้าที่พลเมือง" }
      ],
      formulas: [
        { tag: "การเคลื่อนที่ความเร่งคงที่", val: "v = u + at &nbsp;|&nbsp; s = ut + ½at² &nbsp;|&nbsp; v² = u² + 2as" },
        { tag: "งานและพลังงาน", val: "W = F·s·cosθ &nbsp;|&nbsp; Ek = ½mv² &nbsp;|&nbsp; Ep = mgh" },
        { tag: "สูตรสมการกำลังสอง", val: "x = [−b ± √(b² − 4ac)] ÷ 2a" },
        { tag: "If-Clause แบบที่ 2", val: "If + Past Simple (V.2 / were), Subject + would + V.inf" }
      ],
      standards: [
        { tag: "ทดสอบพลศึกษา 8 สถานี", val: "วิ่ง 1,000 ม., ดึงข้อ, ลุกนั่ง, ดันพื้น, ว่ายน้ำ 50 ม., วิ่งเก็บของ, นั่งงอตัว และยืนกระโดดไกล" },
        { tag: "เกณฑ์ว่ายน้ำ 50 เมตร", val: "ว่ายน้ำ 50 ม. ต่อเนื่อง ทำเวลาต่ำกว่า 45 วินาทีเพื่อเก็บคะแนนระดับสูง" },
        { tag: "เอกสารและตรวจร่างกายรอบ 2", val: "บัตรประชาชน ปพ.1 ใบรับรองแพทย์/ตรวจสายตา และหลักฐานการสมัครสอบนายร้อยตำรวจ" }
      ]
    }
  },
  army: {
    defaultDate: "2027-03-21",
    en: {
      examTitle: "CRMA Armed Forces Prep Cadet Exam (Army)",
      examNote: "Typical written exam window: March. Customize your exact exam date on the right.",
      checklistTitle: "CRMA Cadet Core Study Checklist",
      checklistDesc: "Track coverage across the 6 high-weight subjects for Chulachomklao Royal Military Academy.",
      fitnessHint: "Armed Forces Prep Cadet Stage 2 physical score estimator (1,000m Run, Pull-ups, Sit-ups, Push-ups, 50m Swim).",
      checklist: [
        { key: "a1", html: "<strong>Mathematics (High Weight):</strong> Sets, logic, functions, trigonometry, vectors & probability" },
        { key: "a2", html: "<strong>Physics:</strong> Kinematics, Newton's laws, work-energy, electricity & waves" },
        { key: "a3", html: "<strong>Chemistry & Biology:</strong> Stoichiometry, acid-base, atomic structure & basic ecology" },
        { key: "a4", html: "<strong>English:</strong> Reading passages, cloze tests, grammar & military/academic vocab" },
        { key: "a5", html: "<strong>Thai Language:</strong> Literature analysis, royal vocabulary & formal composition" },
        { key: "a6", html: "<strong>Social Studies & History:</strong> Thai military history, geography & civic law" }
      ],
      formulas: [
        { tag: "Uniform Acceleration (Physics)", val: "v = u + at &nbsp;|&nbsp; s = ut + ½at² &nbsp;|&nbsp; v² = u² + 2as" },
        { tag: "Work & Kinetic Energy", val: "W = F·s·cosθ &nbsp;|&nbsp; Ek = ½mv² &nbsp;|&nbsp; Ep = mgh" },
        { tag: "Quadratic Formula", val: "x = [−b ± √(b² − 4ac)] ÷ 2a" },
        { tag: "Ohm's Law & Power", val: "V = IR &nbsp;|&nbsp; P = IV = I²R = V²/R" }
      ],
      standards: [
        { tag: "8-Station Cadet Physical Test", val: "Includes 1,000m run, pull-ups, sit-ups, push-ups, 50m swim, shuttle run, sit-and-reach & standing jump." },
        { tag: "Swimming Requirement", val: "50m freestyle/breaststroke — under 45s yields top tier points; no resting on pool floor." },
        { tag: "Stage 2 Medical & Vision", val: "Strict color-vision, dental, posture, and orthopedic screening required before interview." }
      ]
    },
    th: {
      examTitle: "สอบภาควิชาการนักเรียนเตรียมทหาร เหล่าทหารบก (จปร.)",
      examNote: "ช่วงสอบรอบแรกโดยประมาณ: มีนาคม สามารถกำหนดวันสอบเป้าหมายจริงของตนเองได้ด้านขวา",
      checklistTitle: "เช็กลิสต์เตรียมสอบเตรียมทหาร เหล่า ทบ. (จปร.)",
      checklistDesc: "ติดตามความคืบหน้าการอ่านครบ 6 กลุ่มวิชาหลักของสนามสอบนายร้อย จปร.",
      fitnessHint: "ประมาณการคะแนนพลศึกษารอบ 2 เตรียมทหาร (วิ่ง 1,000 ม., ดึงข้อ, ลุกนั่ง, ดันพื้น, ว่ายน้ำ 50 ม.)",
      checklist: [
        { key: "a1", html: "<strong>คณิตศาสตร์ (น้ำหนักสูง):</strong> เซต ตรรกศาสตร์ ฟังก์ชัน ตรีโกณมิติ เวกเตอร์ และความน่าจะเป็น" },
        { key: "a2", html: "<strong>ฟิสิกส์:</strong> การเคลื่อนที่ กฎนิวตัน งาน-พลังงาน ไฟฟ้า และคลื่น" },
        { key: "a3", html: "<strong>เคมีและชีววิทยา:</strong> ปริมาณสารสัมพันธ์ กรด-เบส โครงสร้างอะตอม และระบบนิเวศ" },
        { key: "a4", html: "<strong>ภาษาอังกฤษ:</strong> Reading, Cloze Test, ไวยากรณ์ และคำศัพท์เชิงวิชาการ" },
        { key: "a5", html: "<strong>ภาษาไทย:</strong> หลักภาษา วรรณคดี คำราชาศัพท์ และการตีความบทความ" },
        { key: "a6", html: "<strong>สังคมศึกษาและประวัติศาสตร์:</strong> ประวัติศาสตร์ชาติไทย ภูมิศาสตร์ และหน้าที่พลเมือง" }
      ],
      formulas: [
        { tag: "การเคลื่อนที่ความเร่งคงที่", val: "v = u + at &nbsp;|&nbsp; s = ut + ½at² &nbsp;|&nbsp; v² = u² + 2as" },
        { tag: "งานและพลังงาน", val: "W = F·s·cosθ &nbsp;|&nbsp; Ek = ½mv² &nbsp;|&nbsp; Ep = mgh" },
        { tag: "สูตรสมการกำลังสอง", val: "x = [−b ± √(b² − 4ac)] ÷ 2a" },
        { tag: "กฎของโอห์มและกำลังไฟฟ้า", val: "V = IR &nbsp;|&nbsp; P = IV = I²R = V²/R" }
      ],
      standards: [
        { tag: "ทดสอบพลศึกษา 8 สถานี", val: "วิ่ง 1,000 ม., ดึงข้อ, ลุกนั่ง, ดันพื้น, ว่ายน้ำ 50 ม., วิ่งเก็บของ, นั่งงอตัว และยืนกระโดดไกล" },
        { tag: "เกณฑ์ว่ายน้ำ 50 เมตร", val: "ว่ายน้ำ 50 ม. ต่อเนื่อง ทำเวลาต่ำกว่า 45 วินาทีเพื่อเก็บคะแนนระดับสูง" },
        { tag: "ตรวจร่างกายและสายตารอบ 2", val: "ตรวจตาบอดสี ฟัน โครงสร้างร่างกาย และเอกซเรย์ปอดก่อนเข้าสอบสัมภาษณ์" }
      ]
    }
  },
  navy: {
    defaultDate: "2027-03-28",
    en: {
      examTitle: "Royal Thai Naval Academy Prep Cadet Exam",
      examNote: "Typical written exam window: Late March. Customize your target exam date on the right.",
      checklistTitle: "Naval Cadet Core Study Checklist",
      checklistDesc: "Track your preparation across Math, Science, English, and Naval Stage 2 water readiness.",
      fitnessHint: "Naval Cadet Stage 2 physical score estimator — swimming speed carries critical weight.",
      checklist: [
        { key: "n1", html: "<strong>Mathematics:</strong> Algebra, geometry, trigonometry, matrices & analytic geometry" },
        { key: "n2", html: "<strong>Physics (Fluids & Mechanics):</strong> Buoyancy, pressure, forces, optics & electromagnetism" },
        { key: "n3", html: "<strong>Chemistry:</strong> Periodic trends, solutions, gas laws & chemical reactions" },
        { key: "n4", html: "<strong>English:</strong> Maritime/general reading comprehension, grammar & vocabulary" },
        { key: "n5", html: "<strong>Thai & Social Studies:</strong> Thai maritime history, geography & reading analysis" },
        { key: "n6", html: "<strong>50m Swim Endurance:</strong> Practice smooth breathing & flip-turn / wall push efficiency" }
      ],
      formulas: [
        { tag: "Hydrostatic Pressure & Buoyancy", val: "P = ρgh &nbsp;|&nbsp; Fb = ρVg (Archimedes' Principle)" },
        { tag: "Ideal Gas Law", val: "PV = nRT &nbsp;|&nbsp; P₁V₁/T₁ = P₂V₂/T₂" },
        { tag: "Trigonometric Identities", val: "sin²θ + cos²θ = 1 &nbsp;|&nbsp; sin(2θ) = 2sinθcosθ" },
        { tag: "Wave Speed", val: "v = fλ &nbsp;|&nbsp; T = 1/f" }
      ],
      standards: [
        { tag: "Swimming Priority (Navy)", val: "50m swim is mandatory — disqualification if unable to complete without touching bottom/ropes." },
        { tag: "1,000m Run & Upper Body", val: "Aim under 3:45 mins (1,000m) and 12+ strict pull-ups for competitive Naval ranking." },
        { tag: "Stage 2 Documents", val: "Transcript, parent consent, medical records & Naval Academy application slip." }
      ]
    },
    th: {
      examTitle: "สอบภาควิชาการนักเรียนเตรียมทหาร เหล่าทหารเรือ",
      examNote: "ช่วงสอบรอบแรกโดยประมาณ: ปลายเดือนมีนาคม สามารถปรับวันสอบจริงของตนเองได้ด้านขวา",
      checklistTitle: "เช็กลิสต์เตรียมสอบเตรียมทหาร เหล่า ทร. (นายเรือ)",
      checklistDesc: "ติดตามความคืบหน้าวิชาคณิตศาสตร์ วิทยาศาสตร์ ภาษาอังกฤษ และความพร้อมว่ายน้ำ",
      fitnessHint: "ประมาณการคะแนนพลศึกษารอบ 2 เหล่าทหารเรือ (เน้นความเร็วว่ายน้ำ 50 ม. และวิ่ง 1,000 ม.)",
      checklist: [
        { key: "n1", html: "<strong>คณิตศาสตร์:</strong> พีชคณิต เรขาคณิต ตรีโกณมิติ เมทริกซ์ และเรขาคณิตวิเคราะห์" },
        { key: "n2", html: "<strong>ฟิสิกส์ (เน้นกลศาสตร์และของไหล):</strong> แรงลอยตัว ความดัน แสง และแม่เหล็กไฟฟ้า" },
        { key: "n3", html: "<strong>เคมี:</strong> ตารางธาตุ สารละลาย กฎของแก๊ส และปฏิกิริยาเคมี" },
        { key: "n4", html: "<strong>ภาษาอังกฤษ:</strong> การอ่านบทความ ไวยากรณ์ และคำศัพท์วิชาการ" },
        { key: "n5", html: "<strong>ภาษาไทยและสังคมศึกษา:</strong> ประวัติศาสตร์ทางทะเล ภูมิศาสตร์ และการจับใจความ" },
        { key: "n6", html: "<strong>ทักษะว่ายน้ำ 50 เมตร:</strong> ฝึกจังหวะหายใจและออกตัวเพื่อทำเวลาให้ดีที่สุด" }
      ],
      formulas: [
        { tag: "ความดันของไหลและแรงพยุง", val: "P = ρgh &nbsp;|&nbsp; Fb = ρVg (หลักอาร์คิมีดีส)" },
        { tag: "กฎของแก๊สอุดมคติ", val: "PV = nRT &nbsp;|&nbsp; P₁V₁/T₁ = P₂V₂/T₂" },
        { tag: "เอกลักษณ์ตรีโกณมิติ", val: "sin²θ + cos²θ = 1 &nbsp;|&nbsp; sin(2θ) = 2sinθcosθ" },
        { tag: "อัตราเร็วคลื่น", val: "v = fλ &nbsp;|&nbsp; T = 1/f" }
      ],
      standards: [
        { tag: "เกณฑ์ว่ายน้ำ (เหล่า ทร. สำคัญมาก)", val: "ต้องว่ายน้ำ 50 ม. ให้ผ่านโดยไม่แตะพื้นหรือจับลู่ หากไม่ผ่านถือว่าตกทันที" },
        { tag: "วิ่ง 1,000 ม. และดึงข้อ", val: "ตั้งเป้าวิ่งต่ำกว่า 3:45 นาที และดึงข้อ 12 ครั้งขึ้นไปเพื่อเก็บคะแนนแข่งขัน" },
        { tag: "เอกสารสอบรอบ 2", val: "ปพ.1 หนังสือยินยอมผู้ปกครอง ใบสมัครสอบ และหลักฐานตรวจร่างกาย" }
      ]
    }
  },
  airforce: {
    defaultDate: "2027-04-04",
    en: {
      examTitle: "Royal Thai Air Force Academy Prep Cadet Exam",
      examNote: "Typical written exam window: Late March – Early April. Customize your date on the right.",
      checklistTitle: "Air Force Cadet Core Study Checklist",
      checklistDesc: "Track high-yield STEM, English, and aviation-grade medical & physical readiness.",
      fitnessHint: "Air Force Cadet Stage 2 physical score estimator (1,000m Run, Pull-ups, Sit-ups, Push-ups, 50m Swim).",
      checklist: [
        { key: "af1", html: "<strong>Mathematics:</strong> Functions, exponential/log, vectors, calculus basics & statistics" },
        { key: "af2", html: "<strong>Physics (Aerodynamics & Electricity):</strong> Projectile motion, circular motion, circuits & fluids" },
        { key: "af3", html: "<strong>Chemistry & General Science:</strong> Gases, thermochemistry, atomic models & earth science" },
        { key: "af4", html: "<strong>English (High Priority):</strong> Aviation/technical reading, grammar accuracy & vocabulary" },
        { key: "af5", html: "<strong>Thai & Social Studies:</strong> Reading comprehension, civic ethics & Thai history" },
        { key: "af6", html: "<strong>Vision & Vestibular Health:</strong> Protect eyesight (20/20 target) and maintain cardio fitness" }
      ],
      formulas: [
        { tag: "Projectile Range & Max Height", val: "R = (u²·sin2θ) ÷ g &nbsp;|&nbsp; H = (u²·sin²θ) ÷ 2g" },
        { tag: "Centripetal Force", val: "Fc = mv² ÷ r = mω²r" },
        { tag: "Logarithm Rules", val: "log(ab) = log a + log b &nbsp;|&nbsp; log(aⁿ) = n·log a" },
        { tag: "Bernoulli / Continuity", val: "A₁v₁ = A₂v₂ &nbsp;|&nbsp; P + ½ρv² + ρgh = constant" }
      ],
      standards: [
        { tag: "Pilot-Grade Vision Screening", val: "Strict visual acuity, depth perception, and color vision tests for Air Force candidates." },
        { tag: "8-Station Physical Benchmark", val: "Target 1,000m under 3:45 mins, 12+ pull-ups, 50+ sit-ups/push-ups & sub-45s 50m swim." },
        { tag: "Stage 2 Aptitude & Interview", val: "Includes spatial orientation aptitude test, psychological screening, and board interview." }
      ]
    },
    th: {
      examTitle: "สอบภาควิชาการนักเรียนเตรียมทหาร เหล่าทหารอากาศ",
      examNote: "ช่วงสอบรอบแรกโดยประมาณ: ปลาย มี.ค. – ต้น เม.ย. สามารถปรับวันสอบจริงของตนเองได้ด้านขวา",
      checklistTitle: "เช็กลิสต์เตรียมสอบเตรียมทหาร เหล่า ทอ. (นายเรืออากาศ)",
      checklistDesc: "ติดตามความคืบหน้าวิชาคณิต วิทย์ อังกฤษ และความพร้อมสายตา/ร่างกายสำหรับเหล่านักบิน",
      fitnessHint: "ประมาณการคะแนนพลศึกษารอบ 2 เหล่าทหารอากาศ (วิ่ง 1,000 ม., ดึงข้อ, ลุกนั่ง, ดันพื้น, ว่ายน้ำ 50 ม.)",
      checklist: [
        { key: "af1", html: "<strong>คณิตศาสตร์:</strong> ฟังก์ชัน เอกซ์โปเนนเชียล-ลอการิทึม เวกเตอร์ และสถิติ" },
        { key: "af2", html: "<strong>ฟิสิกส์ (โพรเจกไทล์และไฟฟ้า):</strong> การเคลื่อนที่วิถีโค้ง วงกลม วงจรไฟฟ้า และของไหล" },
        { key: "af3", html: "<strong>เคมีและวิทยาศาสตร์:</strong> แก๊ส อุณหพลศาสตร์ แบบจำลองอะตอม และวิทยาศาสตร์โลก" },
        { key: "af4", html: "<strong>ภาษาอังกฤษ (เน้นมาก):</strong> การอ่านบทความเชิงวิชาการ ไวยากรณ์ และคำศัพท์" },
        { key: "af5", html: "<strong>ภาษาไทยและสังคมศึกษา:</strong> การอ่านจับใจความ จริยธรรม และประวัติศาสตร์ไทย" },
        { key: "af6", html: "<strong>ดูแลสายตาและสมรรถภาพ:</strong> ถนอมสายตา (เกณฑ์ตรวจสายตาเข้มงวด) และฝึกความอึดหัวใจ" }
      ],
      formulas: [
        { tag: "การเคลื่อนที่แบบโพรเจกไทล์", val: "R = (u²·sin2θ) ÷ g &nbsp;|&nbsp; H = (u²·sin²θ) ÷ 2g" },
        { tag: "แรงสู่ศูนย์กลาง", val: "Fc = mv² ÷ r = mω²r" },
        { tag: "สมบัติลอการิทึม", val: "log(ab) = log a + log b &nbsp;|&nbsp; log(aⁿ) = n·log a" },
        { tag: "สมการความต่อเนื่องและแบร์นูลลี", val: "A₁v₁ = A₂v₂ &nbsp;|&nbsp; P + ½ρv² + ρgh = ค่าคงที่" }
      ],
      standards: [
        { tag: "ตรวจสายตาเกณฑ์นักบิน (ทอ.)", val: "ตรวจความคมชัดสายตา การมองภาพสามมิติ และตาบอดสีอย่างละเอียด" },
        { tag: "เกณฑ์พลศึกษา 8 สถานี", val: "ตั้งเป้าวิ่ง 1,000 ม. ต่ำกว่า 3:45 นาที, ดึงข้อ 12+, ลุกนั่ง/ดันพื้น 50+, ว่ายน้ำ 50 ม. ต่ำกว่า 45 วิ" },
        { tag: "สอบความถนัดและสัมภาษณ์รอบ 2", val: "มีการทดสอบมิติสัมพันธ์ แบบทดสอบจิตวิทยา และสัมภาษณ์คณะกรรมการ" }
      ]
    }
  }
};

let activeResourceBranch = "police";
let fitnessGender = "male";

function syncResourceBranchWithUser() {
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  const userBranch = user?.service_branch;
  if (userBranch && BRANCH_RESOURCE_DATA[userBranch]) {
    activeResourceBranch = userBranch;
  }
  if (document.getElementById("resourceBranchTabs")) {
    renderResourcePage();
  }
}
window.syncResourceBranchWithUser = syncResourceBranchWithUser;

function selectResourceBranch(branch) {
  if (!BRANCH_RESOURCE_DATA[branch]) return;
  activeResourceBranch = branch;
  renderResourcePage();
}

function updateCustomExamDate(dateStr) {
  if (!dateStr) return;
  STUDY_PROGRESS.examDates[activeResourceBranch] = dateStr;
  persistStudyProgress(true);
  renderExamCountdown();
}

function renderExamCountdown() {
  const daysEl = document.getElementById("countdownDaysValue");
  const titleEl = document.getElementById("countdownExamTitle");
  const noteEl = document.getElementById("countdownExamNote");
  const branchLbl = document.getElementById("countdownBranchLabel");
  const dateInput = document.getElementById("customExamDateInput");
  if (!daysEl) return;

  const lang = getLang();
  const cfg = BRANCH_RESOURCE_DATA[activeResourceBranch] || BRANCH_RESOURCE_DATA.police;
  const loc = cfg[lang] || cfg.en;
  const targetStr = STUDY_PROGRESS.examDates?.[activeResourceBranch] || cfg.defaultDate;

  if (titleEl) titleEl.textContent = loc.examTitle;
  if (noteEl) noteEl.textContent = loc.examNote;
  if (branchLbl) branchLbl.textContent = _t(`badge.${activeResourceBranch}`);
  if (dateInput && dateInput.value !== targetStr) dateInput.value = targetStr;

  const targetDate = new Date(`${targetStr}T08:00:00`);
  const diffMs = targetDate.getTime() - Date.now();
  const days = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  daysEl.textContent = Number.isFinite(days) ? String(days) : "--";
}

function setFitnessGender(g) {
  fitnessGender = g === "female" ? "female" : "male";
  document.querySelectorAll("#fitnessGenderToggle .pill").forEach(p => {
    p.classList.toggle("active", p.dataset.gender === fitnessGender);
  });
  calculateFitnessScore();
}

function renderFitnessCalculatorInputs() {
  const grid = document.getElementById("fitnessInputsGrid");
  const genderToggle = document.getElementById("fitnessGenderToggle");
  if (!grid) return;
  const isPolice = activeResourceBranch === "police";
  if (genderToggle) {
    genderToggle.classList.toggle("btn-slot-hidden", !isPolice);
    genderToggle.setAttribute("aria-hidden", isPolice ? "false" : "true");
  }

  if (isPolice) {
    grid.innerHTML = `
      <div class="fitness-field">
        <label for="fitRun1000">${esc(_t("fit.run1000"))}</label>
        <input type="number" id="fitRun1000" min="150" max="600" placeholder="255" oninput="calculateFitnessScore()">
        <span class="fitness-unit">${esc(_t("fit.unitSec"))}</span>
      </div>
      <div class="fitness-field">
        <label for="fitSprint50">${esc(_t("fit.sprint50"))}</label>
        <input type="number" id="fitSprint50" step="0.1" min="5" max="20" placeholder="7.2" oninput="calculateFitnessScore()">
        <span class="fitness-unit">${esc(_t("fit.unitSec"))}</span>
      </div>
      <div class="fitness-field">
        <label for="fitBroadJump">${esc(_t("fit.broadJump"))}</label>
        <input type="number" id="fitBroadJump" min="80" max="320" placeholder="220" oninput="calculateFitnessScore()">
        <span class="fitness-unit">${esc(_t("fit.unitCm"))}</span>
      </div>
      <div class="fitness-field">
        <label for="fitSwimPass">${esc(_t("fit.swim25"))}</label>
        <select id="fitSwimPass" onchange="calculateFitnessScore()">
          <option value="pass">${esc(_t("fit.pass"))}</option>
          <option value="fail">${esc(_t("fit.fail"))}</option>
        </select>
      </div>
    `;
  } else {
    grid.innerHTML = `
      <div class="fitness-field">
        <label for="fitRun1000">${esc(_t("fit.run1000"))}</label>
        <input type="number" id="fitRun1000" min="150" max="600" placeholder="225" oninput="calculateFitnessScore()">
        <span class="fitness-unit">${esc(_t("fit.unitSec"))}</span>
      </div>
      <div class="fitness-field">
        <label for="fitPullups">${esc(_t("fit.pullups"))}</label>
        <input type="number" id="fitPullups" min="0" max="40" placeholder="12" oninput="calculateFitnessScore()">
        <span class="fitness-unit">${esc(_t("fit.unitReps"))}</span>
      </div>
      <div class="fitness-field">
        <label for="fitSitups">${esc(_t("fit.situps"))}</label>
        <input type="number" id="fitSitups" min="0" max="100" placeholder="55" oninput="calculateFitnessScore()">
        <span class="fitness-unit">${esc(_t("fit.unitReps"))}</span>
      </div>
      <div class="fitness-field">
        <label for="fitPushups">${esc(_t("fit.pushups"))}</label>
        <input type="number" id="fitPushups" min="0" max="100" placeholder="50" oninput="calculateFitnessScore()">
        <span class="fitness-unit">${esc(_t("fit.unitReps"))}</span>
      </div>
      <div class="fitness-field">
        <label for="fitSwim50">${esc(_t("fit.swim50"))}</label>
        <input type="number" id="fitSwim50" min="20" max="180" placeholder="45" oninput="calculateFitnessScore()">
        <span class="fitness-unit">${esc(_t("fit.unitSec"))}</span>
      </div>
    `;
  }
  calculateFitnessScore();
}

function scoreLowerIsBetter(val, fullVal, minVal) {
  if (!Number.isFinite(val) || val <= 0) return null;
  if (val <= fullVal) return 100;
  if (val >= minVal) return 0;
  return Math.round(((minVal - val) / (minVal - fullVal)) * 100);
}

function scoreHigherIsBetter(val, fullVal, minVal) {
  if (!Number.isFinite(val) || val < 0) return null;
  if (val >= fullVal) return 100;
  if (val <= minVal) return 0;
  return Math.round(((val - minVal) / (fullVal - minVal)) * 100);
}

function calculateFitnessScore() {
  const totalEl = document.getElementById("fitnessTotalScore");
  const verdictEl = document.getElementById("fitnessVerdictBadge");
  const breakdownEl = document.getElementById("fitnessBreakdown");
  if (!totalEl || !verdictEl || !breakdownEl) return;

  const isPolice = activeResourceBranch === "police";
  const rows = [];

  if (isPolice) {
    const isFemale = fitnessGender === "female";
    const run = parseFloat(document.getElementById("fitRun1000")?.value);
    const sprint = parseFloat(document.getElementById("fitSprint50")?.value);
    const jump = parseFloat(document.getElementById("fitBroadJump")?.value);
    const swim = document.getElementById("fitSwimPass")?.value || "pass";

    const sRun = scoreLowerIsBetter(run, isFemale ? 315 : 255, isFemale ? 420 : 345);
    const sSprint = scoreLowerIsBetter(sprint, isFemale ? 8.5 : 7.2, isFemale ? 11.5 : 9.8);
    const sJump = scoreHigherIsBetter(jump, isFemale ? 185 : 230, isFemale ? 120 : 155);

    if (sRun !== null) rows.push({ label: _t("fit.run1000"), score: sRun });
    if (sSprint !== null) rows.push({ label: _t("fit.sprint50"), score: sSprint });
    if (sJump !== null) rows.push({ label: _t("fit.broadJump"), score: sJump });

    const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length) : 0;
    const swimFailed = swim === "fail";
    totalEl.textContent = rows.length ? `${swimFailed ? 0 : avg} / 100` : "— / 100";

    if (!rows.length) {
      verdictEl.className = "badge";
      verdictEl.textContent = _t("fit.enterValues");
    } else if (swimFailed) {
      verdictEl.className = "badge badge-danger-soft";
      verdictEl.textContent = _t("fit.swimFailVerdict");
    } else if (avg >= 80) {
      verdictEl.className = "badge badge-success";
      verdictEl.textContent = _t("fit.verdictStrong");
    } else if (avg >= 60) {
      verdictEl.className = "badge badge-pdf";
      verdictEl.textContent = _t("fit.verdictPass");
    } else {
      verdictEl.className = "badge badge-danger-soft";
      verdictEl.textContent = _t("fit.verdictTrain");
    }
  } else {
    const run = parseFloat(document.getElementById("fitRun1000")?.value);
    const pull = parseFloat(document.getElementById("fitPullups")?.value);
    const sit = parseFloat(document.getElementById("fitSitups")?.value);
    const push = parseFloat(document.getElementById("fitPushups")?.value);
    const swim = parseFloat(document.getElementById("fitSwim50")?.value);

    const sRun = scoreLowerIsBetter(run, 215, 315);
    const sPull = scoreHigherIsBetter(pull, 16, 2);
    const sSit = scoreHigherIsBetter(sit, 65, 25);
    const sPush = scoreHigherIsBetter(push, 60, 20);
    const sSwim = scoreLowerIsBetter(swim, 42, 95);

    if (sRun !== null) rows.push({ label: _t("fit.run1000"), score: sRun });
    if (sPull !== null) rows.push({ label: _t("fit.pullups"), score: sPull });
    if (sSit !== null) rows.push({ label: _t("fit.situps"), score: sSit });
    if (sPush !== null) rows.push({ label: _t("fit.pushups"), score: sPush });
    if (sSwim !== null) rows.push({ label: _t("fit.swim50"), score: sSwim });

    const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length) : 0;
    totalEl.textContent = rows.length ? `${avg} / 100` : "— / 100";
    if (!rows.length) {
      verdictEl.className = "badge";
      verdictEl.textContent = _t("fit.enterValues");
    } else if (avg >= 80) {
      verdictEl.className = "badge badge-success";
      verdictEl.textContent = _t("fit.verdictStrong");
    } else if (avg >= 60) {
      verdictEl.className = "badge badge-pdf";
      verdictEl.textContent = _t("fit.verdictPass");
    } else {
      verdictEl.className = "badge badge-danger-soft";
      verdictEl.textContent = _t("fit.verdictTrain");
    }
  }

  breakdownEl.innerHTML = rows.map(r => `
    <div class="fitness-break-row">
      <span>${esc(r.label)}</span>
      <div class="fitness-break-bar"><div style="width:${r.score}%;"></div></div>
      <strong>${r.score}%</strong>
    </div>
  `).join("");
}

function renderResourcePage() {
  const tabsWrap = document.getElementById("resourceBranchTabs");
  if (!tabsWrap) return;

  tabsWrap.querySelectorAll(".branch-tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.branch === activeResourceBranch);
  });

  const lang = getLang();
  const cfg = BRANCH_RESOURCE_DATA[activeResourceBranch] || BRANCH_RESOURCE_DATA.police;
  const loc = cfg[lang] || cfg.en;

  const titleEl = document.getElementById("checklistCardTitle");
  const descEl = document.getElementById("checklistCardDesc");
  const fitHintEl = document.getElementById("fitnessBranchHint");
  if (titleEl) titleEl.textContent = loc.checklistTitle;
  if (descEl) descEl.textContent = loc.checklistDesc;
  if (fitHintEl) fitHintEl.textContent = loc.fitnessHint;

  const checklistEl = document.getElementById("studyChecklist");
  const savedBranchChecks = STUDY_PROGRESS.checklistByBranch?.[activeResourceBranch] || {};
  if (checklistEl) {
    checklistEl.innerHTML = loc.checklist.map(item => {
      const checked = Boolean(savedBranchChecks[item.key]);
      return `
        <label class="checklist-item ${checked ? "done" : ""}">
          <input type="checkbox" data-check-key="${esc(item.key)}" ${checked ? "checked" : ""} onchange="updateChecklistProgress()">
          <span>${item.html}</span>
        </label>
      `;
    }).join("");
  }

  const formulasEl = document.getElementById("branchFormulasList");
  if (formulasEl) {
    formulasEl.innerHTML = loc.formulas.map(f => `
      <div class="formula-row">
        <span class="formula-tag">${esc(f.tag)}</span>
        <span>${f.val}</span>
      </div>
    `).join("");
  }

  const standardsEl = document.getElementById("branchStandardsList");
  if (standardsEl) {
    standardsEl.innerHTML = loc.standards.map(s => `
      <div class="formula-row">
        <span class="formula-tag">${esc(s.tag)}</span>
        <span>${esc(s.val)}</span>
      </div>
    `).join("");
  }

  refreshChecklistBadge();
  renderExamCountdown();
  renderFitnessCalculatorInputs();
}
window.renderResourcePage = renderResourcePage;

function refreshChecklistBadge() {
  const items = document.querySelectorAll("#studyChecklist .checklist-item");
  const badge = document.getElementById("progressBadge");
  if (!items.length || !badge) return;
  const n = [...items].filter(i => i.querySelector("input").checked).length;
  badge.textContent = _t("resource.progressDone", { done: n, total: items.length });
}

function updateChecklistProgress() {
  const items = document.querySelectorAll("#studyChecklist .checklist-item");
  if (!items.length) return;
  if (!STUDY_PROGRESS.checklistByBranch[activeResourceBranch]) {
    STUDY_PROGRESS.checklistByBranch[activeResourceBranch] = {};
  }
  let checkedCount = 0;
  items.forEach(item => {
    const box = item.querySelector("input");
    const key = box.getAttribute("data-check-key");
    item.classList.toggle("done", box.checked);
    if (key) STUDY_PROGRESS.checklistByBranch[activeResourceBranch][key] = box.checked;
    if (box.checked) checkedCount++;
  });
  recordTodayActivity();
  persistStudyProgress(true);
  refreshChecklistBadge();
  if (checkedCount === items.length && typeof showToast === "function") {
    showToast({
      type: "success",
      titleKey: "notif.checklistCompleteTitle",
      messageKey: "notif.checklistCompleteMsg",
      saveToInbox: true,
      link: "resource.html"
    });
  }
}

/* ============================================================================
   PAGE INITIALIZATION & ROUTER HOOK
============================================================================ */
function initAstrebarPage(_pageKey, opts = {}) {
  const immediateSk = Boolean(opts && opts.hadSkeleton);
  bindSubjectFilters();
  updateAdminUI();
  renderHomeStudyDashboard();

  if (document.getElementById("mockTestGrid")) {
    fetchMockTests(false, immediateSk);
  }
  if (document.getElementById("lessonMenu")) {
    if (window.location.hash === "#mistakes") {
      setPracticeMode("mistakes");
    } else {
      setPracticeMode("lessons");
    }
    fetchPracticeLessons(false, immediateSk);
  }
  if (document.getElementById("resourceBranchTabs")) {
    syncResourceBranchWithUser();
  }
  if (document.getElementById("uniformStudioRoot")) {
    import("/uniform-studio.js")
      .then((m) => m.mountUniformStudio && m.mountUniformStudio())
      .catch(() => {});
  } else if (typeof window.destroyUniformStudio === "function") {
    window.destroyUniformStudio();
  }
  initPersistentTimer();
}

window.initAstrebarPage = initAstrebarPage;
initAstrebarPage();
syncStudyProgressFromServer();

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (document.getElementById("viewerModal")?.classList.contains("open")) closeViewerModal();
  if (document.getElementById("addPdfModal")?.classList.contains("open")) closeAddPdfModal();
  if (document.getElementById("addLessonModal")?.classList.contains("open")) closeAddLessonModal();
});
