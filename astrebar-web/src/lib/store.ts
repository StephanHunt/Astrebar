import { applyDomI18n, getLang, LANG_STORAGE_KEY, type Lang } from './i18n';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ServiceBranchKey = '' | 'army' | 'navy' | 'airforce' | 'police';

export interface PublicUser {
	id: number;
	discord_id: string;
	email: string;
	full_name: string;
	avatar_url: string;
	phone_number: string;
	phone_verified: boolean;
	has_password?: boolean;
	role: string;
	service_branch: ServiceBranchKey;
	branch_onboarded: boolean;
	two_factor_enabled: boolean;
	language: Lang;
	theme: ThemeMode;
	preferences: {
		examReminders: boolean;
		timerChime: boolean;
		autoSave: boolean;
	};
}

export interface StudyProgressState {
	completedMocks: Record<string, { score?: number; total?: number; completedAt: string }>;
	bookmarkedMocks: string[];
	checklistByBranch: Record<string, Record<string, boolean>>;
	focusSessions: Array<{
		id: number;
		lessonTitle: string;
		durationMinutes: number;
		completedAt: string;
	}>;
	mistakes: Array<{
		key: string;
		lessonId: string;
		qIdx: number;
		q: string;
		options: string[];
		answer: number;
		explanation: string;
		lang: string;
		missedAt: string;
	}>;
	quizStats: { totalAnswered: number; totalCorrect: number };
	studyDates: string[];
	examDates: Record<string, string>;
}

export interface ToastMessage {
	id: number;
	type: 'success' | 'error' | 'info';
	message: string;
}

const USER_KEY = 'astrebar_user';
const THEME_KEY = 'astrebar_theme';
const PROGRESS_KEY = 'astrebar_study_progress';

export function getDefaultProgress(): StudyProgressState {
	return {
		completedMocks: {},
		bookmarkedMocks: [],
		checklistByBranch: {},
		focusSessions: [],
		mistakes: [],
		quizStats: { totalAnswered: 0, totalCorrect: 0 },
		studyDates: [],
		examDates: {},
	};
}

export function getStoredUser(): PublicUser | null {
	if (typeof window === 'undefined') return null;
	try {
		const raw = localStorage.getItem(USER_KEY);
		return raw ? (JSON.parse(raw) as PublicUser) : null;
	} catch {
		return null;
	}
}

export function setStoredUser(user: PublicUser | null): void {
	if (typeof window === 'undefined') return;
	if (user) {
		localStorage.setItem(USER_KEY, JSON.stringify(user));
	} else {
		localStorage.removeItem(USER_KEY);
	}
	window.dispatchEvent(new CustomEvent('astrebar:user', { detail: user }));
}

export function getStoredTheme(): ThemeMode {
	if (typeof window === 'undefined') return 'system';
	const t = localStorage.getItem(THEME_KEY);
	return t === 'light' || t === 'dark' || t === 'system' ? t : 'system';
}

export function applyTheme(mode: ThemeMode): void {
	if (typeof window === 'undefined') return;
	localStorage.setItem(THEME_KEY, mode);
	const isDark =
		mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

	const commitTheme = () => {
		if (isDark) {
			document.documentElement.setAttribute('data-theme', 'dark');
			document.documentElement.style.colorScheme = 'dark';
		} else {
			document.documentElement.removeAttribute('data-theme');
			document.documentElement.style.colorScheme = 'light';
		}
	};

	const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const docWithVT = document as Document & {
		startViewTransition?: (cb: () => void) => { finished: Promise<void> };
	};

	if (!prefersReduced && typeof docWithVT.startViewTransition === 'function') {
		document.documentElement.classList.add('theme-vt-active');
		const vt = docWithVT.startViewTransition(() => commitTheme());
		vt.finished.finally(() => {
			document.documentElement.classList.remove('theme-vt-active');
		});
	} else {
		document.documentElement.classList.add('theme-transition');
		commitTheme();
		window.setTimeout(() => document.documentElement.classList.remove('theme-transition'), 420);
	}

	window.dispatchEvent(new CustomEvent('astrebar:theme', { detail: mode }));
}

export function applyLanguageFromUser(lang: Lang): void {
	if (typeof window === 'undefined') return;
	localStorage.setItem(LANG_STORAGE_KEY, lang);
	applyDomI18n(lang);
	window.dispatchEvent(new CustomEvent('astrebar:lang', { detail: lang }));
}

export function clearLocalSessionState(): void {
	if (typeof window === 'undefined') return;
	localStorage.removeItem(USER_KEY);
	localStorage.removeItem(PROGRESS_KEY);
	try {
		sessionStorage.removeItem('astrebar_pending_2fa_setup');
	} catch {}
	window.dispatchEvent(new CustomEvent('astrebar:user', { detail: null }));
	window.dispatchEvent(new CustomEvent('astrebar:progress', { detail: getDefaultProgress() }));
}

export function handleUnauthorizedSession(message?: string): void {
	clearLocalSessionState();
	if (message) emitToast(message, 'info');
	if (typeof window !== 'undefined') {
		window.dispatchEvent(new CustomEvent('astrebar:session-expired'));
	}
}

export function setAppLanguage(lang: Lang): void {
	if (typeof window === 'undefined') return;
	localStorage.setItem(LANG_STORAGE_KEY, lang);
	applyDomI18n(lang);
	window.dispatchEvent(new CustomEvent('astrebar:lang', { detail: lang }));
	const user = getStoredUser();
	if (user) {
		user.language = lang;
		setStoredUser(user);
		fetch('/api/user/settings', {
			method: 'POST',
			credentials: 'same-origin',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ language: lang }),
		})
			.then((r) => {
				if (r.status === 401) clearLocalSessionState();
			})
			.catch(() => {});
	}
}

export function getStudyProgress(): StudyProgressState {
	if (typeof window === 'undefined') return getDefaultProgress();
	try {
		const raw = localStorage.getItem(PROGRESS_KEY);
		if (!raw) return getDefaultProgress();
		const parsed = JSON.parse(raw) as Partial<StudyProgressState>;
		return { ...getDefaultProgress(), ...parsed };
	} catch {
		return getDefaultProgress();
	}
}

export function saveStudyProgress(next: StudyProgressState, pushServer = true): void {
	if (typeof window === 'undefined') return;
	localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
	window.dispatchEvent(new CustomEvent('astrebar:progress', { detail: next }));
	if (pushServer) {
		const user = getStoredUser();
		if (user) {
			fetch('/api/user/progress/sync', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ progress: next }),
			})
				.then((r) => {
					if (r.status === 401) clearLocalSessionState();
				})
				.catch(() => {});
		}
	}
}

export function computeStreak(dates: string[]): number {
	if (!dates.length) return 0;
	const unique = [...new Set(dates)].sort().reverse();
	const today = new Date().toISOString().slice(0, 10);
	const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
	if (unique[0] !== today && unique[0] !== yesterday) return 0;
	let streak = 1;
	let prev = new Date(`${unique[0]}T00:00:00Z`).getTime();
	for (let i = 1; i < unique.length; i++) {
		const cur = new Date(`${unique[i]}T00:00:00Z`).getTime();
		if (Math.round((prev - cur) / 86400000) === 1) {
			streak++;
			prev = cur;
		} else {
			break;
		}
	}
	return streak;
}

export function recordTodayDate(progress: StudyProgressState): StudyProgressState {
	const today = new Date().toISOString().slice(0, 10);
	if (progress.studyDates.includes(today)) return progress;
	return { ...progress, studyDates: [...progress.studyDates, today].sort().slice(-365) };
}

export function emitToast(message: string, type: ToastMessage['type'] = 'info'): void {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(
		new CustomEvent('astrebar:toast', {
			detail: { id: Date.now() + Math.random(), type, message },
		}),
	);
}

export function openAuthModalEvent(registerMode = false, noticeKey = ''): void {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(new CustomEvent('astrebar:open-auth', { detail: { registerMode, noticeKey } }));
}

export function openAccountModalEvent(tab: 'personal' | 'progress' | 'security' | 'settings' = 'personal'): void {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(new CustomEvent('astrebar:open-account', { detail: { tab } }));
}

export function getActiveLang(): Lang {
	return getLang();
}
