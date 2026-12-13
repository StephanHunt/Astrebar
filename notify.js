const NOTIF_STORAGE_KEY = "astrebar_notifications";
const MAX_STORED_NOTIFS = 25;

function _nt(key, vars) {
  return typeof t === "function" ? t(key, vars) : key;
}

function _escHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]
  ));
}

function _notifIconSvg(type) {
  if (type === "success") {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`;
  }
  if (type === "error") {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
  }
  if (type === "warning") {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
}

function _formatRelativeTime(ts) {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return _nt("notif.justNow");
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return _nt("notif.minsAgo", { n: mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return _nt("notif.hoursAgo", { n: hrs });
  const days = Math.floor(hrs / 24);
  return _nt("notif.daysAgo", { n: days });
}

function loadNotifications() {
  try {
    const raw = localStorage.getItem(NOTIF_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveNotifications(list) {
  try {
    localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(list.slice(0, MAX_STORED_NOTIFS)));
  } catch (e) {}
}

function addNotificationItem({ type = "info", title = "", message = "", titleKey = "", messageKey = "", vars = null, link = "" }) {
  const list = loadNotifications();
  const item = {
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    title,
    message,
    titleKey,
    messageKey,
    vars,
    link,
    read: false,
    createdAt: Date.now()
  };
  list.unshift(item);
  saveNotifications(list);
  renderNotificationMenu();
  return item;
}

function getUnreadNotificationCount() {
  return loadNotifications().filter((n) => !n.read).length;
}

function markNotificationRead(id) {
  const list = loadNotifications();
  const target = list.find((n) => n.id === id);
  if (!target) return;
  target.read = true;
  saveNotifications(list);
  renderNotificationMenu();
  if (target.link) {
    if (window.AstrebarRouter && typeof window.AstrebarRouter.navigateTo === "function") {
      window.AstrebarRouter.navigateTo(target.link, { pushState: true });
    } else {
      window.location.href = target.link;
    }
  }
}

function dismissNotificationItem(id, e) {
  if (e) e.stopPropagation();
  const list = loadNotifications().filter((n) => n.id !== id);
  saveNotifications(list);
  renderNotificationMenu();
}

function markAllNotificationsRead(e) {
  if (e) e.stopPropagation();
  const list = loadNotifications().map((n) => ({ ...n, read: true }));
  saveNotifications(list);
  renderNotificationMenu();
}

function clearAllNotifications(e) {
  if (e) e.stopPropagation();
  saveNotifications([]);
  renderNotificationMenu();
}

function ensureToastContainer() {
  let container = document.getElementById("toastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    container.setAttribute("aria-live", "polite");
    container.setAttribute("aria-atomic", "true");
    document.body.appendChild(container);
  }
  return container;
}

function showToast(options) {
  const opts = typeof options === "string" ? { message: options } : (options || {});
  const type = opts.type || "info";
  const title = opts.titleKey ? _nt(opts.titleKey, opts.vars) : (opts.title || "");
  const message = opts.messageKey ? _nt(opts.messageKey, opts.vars) : (opts.message || "");
  const duration = typeof opts.duration === "number" ? opts.duration : 3800;

  if (opts.saveToInbox) {
    addNotificationItem({
      type,
      title,
      message,
      titleKey: opts.titleKey || "",
      messageKey: opts.messageKey || "",
      vars: opts.vars || null,
      link: opts.link || ""
    });
  }

  const container = ensureToastContainer();
  while (container.children.length >= 4) {
    container.firstElementChild?.remove();
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${_notifIconSvg(type)}</span>
    <div class="toast-body">
      ${title ? `<div class="toast-title">${_escHtml(title)}</div>` : ""}
      ${message ? `<div class="toast-msg">${_escHtml(message)}</div>` : ""}
    </div>
    <button type="button" class="toast-close" aria-label="Close">✕</button>
  `;

  let timer = null;
  const dismiss = () => {
    if (timer) clearTimeout(timer);
    toast.classList.add("leaving");
    setTimeout(() => toast.remove(), 180);
  };

  toast.querySelector(".toast-close")?.addEventListener("click", dismiss);
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("visible"));

  if (duration > 0) {
    timer = setTimeout(dismiss, duration);
  }
}

let activeConfirmResolver = null;

function ensureConfirmModal() {
  if (document.getElementById("confirmModal")) return;
  const html = `
    <div class="modal-backdrop confirm-backdrop" id="confirmModal" role="dialog" aria-modal="true" aria-labelledby="confirmTitle">
      <div class="modal-box confirm-modal-box">
        <div class="confirm-header">
          <span class="confirm-icon" id="confirmIcon"></span>
          <div>
            <h3 id="confirmTitle" class="confirm-title"></h3>
            <p id="confirmMsg" class="confirm-msg"></p>
          </div>
        </div>
        <div class="modal-actions" style="margin-top:20px;">
          <button type="button" class="btn btn-outline" id="confirmCancelBtn"></button>
          <button type="button" class="btn btn-primary" id="confirmOkBtn"></button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML("beforeend", html);

  const backdrop = document.getElementById("confirmModal");
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) resolveConfirmModal(false);
  });
  document.getElementById("confirmCancelBtn").addEventListener("click", () => resolveConfirmModal(false));
  document.getElementById("confirmOkBtn").addEventListener("click", () => resolveConfirmModal(true));
}

function resolveConfirmModal(result) {
  const modal = document.getElementById("confirmModal");
  if (modal) modal.classList.remove("open");
  if (typeof syncModalScrollLock === "function") syncModalScrollLock();
  if (activeConfirmResolver) {
    const fn = activeConfirmResolver;
    activeConfirmResolver = null;
    fn(Boolean(result));
  }
}

function showConfirm({ title = "", message = "", confirmText = "", cancelText = "", danger = false } = {}) {
  ensureConfirmModal();
  const modal = document.getElementById("confirmModal");
  const iconEl = document.getElementById("confirmIcon");
  const titleEl = document.getElementById("confirmTitle");
  const msgEl = document.getElementById("confirmMsg");
  const cancelBtn = document.getElementById("confirmCancelBtn");
  const okBtn = document.getElementById("confirmOkBtn");

  iconEl.className = `confirm-icon ${danger ? "danger" : "warning"}`;
  iconEl.innerHTML = _notifIconSvg(danger ? "warning" : "info");
  titleEl.textContent = title || _nt("confirm.defaultTitle");
  msgEl.textContent = message || "";
  cancelBtn.textContent = cancelText || _nt("mock.cancel");
  okBtn.textContent = confirmText || _nt("confirm.okBtn");
  okBtn.className = danger ? "btn btn-danger" : "btn btn-primary";

  modal.classList.add("open");
  if (typeof syncModalScrollLock === "function") syncModalScrollLock();
  setTimeout(() => okBtn.focus(), 40);

  return new Promise((resolve) => {
    activeConfirmResolver = resolve;
  });
}

function getNotifBellMarkup() {
  const unread = getUnreadNotificationCount();
  const badgeHtml = unread > 0
    ? `<span class="notif-badge" id="headerNotifBadge">${unread > 9 ? "9+" : unread}</span>`
    : `<span class="notif-badge" id="headerNotifBadge" style="display:none;">0</span>`;

  return `
    <div class="notif-menu-container" id="notifMenuContainer">
      <button type="button" class="theme-quick-toggle notif-bell-btn" id="headerNotifBtn" onclick="toggleNotificationMenu(event)" title="${_escHtml(_nt("notif.title"))}" aria-haspopup="true" aria-expanded="false">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
        ${badgeHtml}
      </button>
      <div class="notif-dropdown" id="notifDropdown" role="menu">
        <div class="notif-dropdown-header">
          <span class="notif-dropdown-title">${_escHtml(_nt("notif.title"))}</span>
          <div class="notif-header-actions">
            <button type="button" class="notif-action-link" onclick="markAllNotificationsRead(event)">${_escHtml(_nt("notif.markAllRead"))}</button>
            <button type="button" class="notif-action-link danger" onclick="clearAllNotifications(event)">${_escHtml(_nt("notif.clearAll"))}</button>
          </div>
        </div>
        <div class="notif-list" id="notifList"></div>
      </div>
    </div>
  `;
}

function renderNotificationMenu() {
  const listEl = document.getElementById("notifList");
  const badgeEl = document.getElementById("headerNotifBadge");
  const headerTitle = document.querySelector("#notifDropdown .notif-dropdown-title");
  const markBtn = document.querySelector("#notifDropdown .notif-action-link:not(.danger)");
  const clearBtn = document.querySelector("#notifDropdown .notif-action-link.danger");
  const bellBtn = document.getElementById("headerNotifBtn");

  const items = loadNotifications();
  const unread = items.filter((n) => !n.read).length;

  if (bellBtn) bellBtn.title = _nt("notif.title");
  if (headerTitle) headerTitle.textContent = _nt("notif.title");
  if (markBtn) markBtn.textContent = _nt("notif.markAllRead");
  if (clearBtn) clearBtn.textContent = _nt("notif.clearAll");

  if (badgeEl) {
    if (unread > 0) {
      badgeEl.textContent = unread > 9 ? "9+" : String(unread);
      badgeEl.style.display = "inline-flex";
    } else {
      badgeEl.style.display = "none";
    }
  }

  if (!listEl) return;

  if (items.length === 0) {
    listEl.innerHTML = `
      <div class="notif-empty">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
        <div class="notif-empty-title">${_escHtml(_nt("notif.emptyTitle"))}</div>
        <div class="notif-empty-desc">${_escHtml(_nt("notif.emptyDesc"))}</div>
      </div>
    `;
    return;
  }

  listEl.innerHTML = items.map((item) => {
    const title = item.titleKey ? _nt(item.titleKey, item.vars) : (item.title || "");
    const message = item.messageKey ? _nt(item.messageKey, item.vars) : (item.message || "");
    return `
      <div class="notif-item ${item.read ? "read" : "unread"}" onclick="markNotificationRead('${item.id}')" role="menuitem">
        <span class="notif-item-icon notif-type-${item.type || "info"}">${_notifIconSvg(item.type)}</span>
        <div class="notif-item-content">
          ${title ? `<div class="notif-item-title">${_escHtml(title)}</div>` : ""}
          ${message ? `<div class="notif-item-msg">${_escHtml(message)}</div>` : ""}
          <div class="notif-item-time">${_escHtml(_formatRelativeTime(item.createdAt))}</div>
        </div>
        ${!item.read ? `<span class="notif-unread-dot" aria-hidden="true"></span>` : ""}
        <button type="button" class="notif-item-dismiss" onclick="dismissNotificationItem('${item.id}', event)" title="${_escHtml(_nt("mock.close"))}">✕</button>
      </div>
    `;
  }).join("");
}

function toggleNotificationMenu(e) {
  if (e) e.stopPropagation();
  const dropdown = document.getElementById("notifDropdown");
  const btn = document.getElementById("headerNotifBtn");
  if (!dropdown) return;

  const userDropdown = document.getElementById("userDropdown");
  if (userDropdown) userDropdown.classList.remove("show");

  const willOpen = !dropdown.classList.contains("show");
  dropdown.classList.toggle("show", willOpen);
  if (btn) btn.setAttribute("aria-expanded", String(willOpen));
  if (willOpen) renderNotificationMenu();
}

function closeNotificationMenu() {
  const dropdown = document.getElementById("notifDropdown");
  const btn = document.getElementById("headerNotifBtn");
  if (dropdown) dropdown.classList.remove("show");
  if (btn) btn.setAttribute("aria-expanded", "false");
}

document.addEventListener("click", (e) => {
  const dropdown = document.getElementById("notifDropdown");
  if (dropdown && dropdown.classList.contains("show")) {
    if (!e.target.closest("#notifMenuContainer")) {
      closeNotificationMenu();
    }
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (activeConfirmResolver) {
    e.stopImmediatePropagation();
    resolveConfirmModal(false);
    return;
  }
  const dropdown = document.getElementById("notifDropdown");
  if (dropdown && dropdown.classList.contains("show")) {
    closeNotificationMenu();
  }
});
