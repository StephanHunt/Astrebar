import { emitToast, getStoredUser, getStudyProgress, recordTodayDate, saveStudyProgress } from './store';
import { getLang, t } from './i18n';

export type TimerStatus = 'ready' | 'running' | 'paused' | 'complete';

export interface FocusTimerState {
	initialSeconds: number;
	remainingSeconds: number;
	status: TimerStatus;
	endAt: number | null;
	dismissed: boolean;
	floatingActive: boolean;
	minimized: boolean;
	lessonTitle: string;
}

const TIMER_KEY = 'astrebar_focus_timer_v2';

export function getDefaultTimerState(): FocusTimerState {
	return {
		initialSeconds: 25 * 60,
		remainingSeconds: 25 * 60,
		status: 'ready',
		endAt: null,
		dismissed: false,
		floatingActive: false,
		minimized: false,
		lessonTitle: 'Focus Session',
	};
}

export function loadTimerState(): FocusTimerState {
	if (typeof window === 'undefined') return getDefaultTimerState();
	try {
		const raw = localStorage.getItem(TIMER_KEY);
		if (!raw) return getDefaultTimerState();
		const parsed = JSON.parse(raw) as Partial<FocusTimerState>;
		const base: FocusTimerState = { ...getDefaultTimerState(), ...parsed };
		if (base.status === 'running' && base.endAt) {
			const rem = Math.max(0, Math.round((base.endAt - Date.now()) / 1000));
			base.remainingSeconds = rem;
			if (rem <= 0) {
				base.status = 'complete';
				base.endAt = null;
				base.dismissed = false;
			}
		}
		return base;
	} catch {
		return getDefaultTimerState();
	}
}

export function saveTimerState(next: FocusTimerState): FocusTimerState {
	if (typeof window !== 'undefined') {
		try {
			localStorage.setItem(TIMER_KEY, JSON.stringify(next));
		} catch {}
		window.dispatchEvent(new CustomEvent('astrebar:timer', { detail: next }));
	}
	return next;
}

export function setTimerPresetMinutes(mins: number, lessonTitle?: string): FocusTimerState {
	const cur = loadTimerState();
	const secs = Math.max(1, Math.min(300, Math.round(mins))) * 60;
	return saveTimerState({
		...cur,
		initialSeconds: secs,
		remainingSeconds: secs,
		status: 'ready',
		endAt: null,
		dismissed: false,
		...(lessonTitle ? { lessonTitle } : {}),
	});
}

export function toggleFocusTimer(lessonTitle?: string): FocusTimerState {
	const cur = loadTimerState();
	if (cur.status === 'running') {
		const rem = cur.endAt ? Math.max(0, Math.round((cur.endAt - Date.now()) / 1000)) : cur.remainingSeconds;
		return saveTimerState({
			...cur,
			remainingSeconds: rem,
			status: 'paused',
			endAt: null,
			dismissed: false,
		});
	}
	const startSecs = cur.remainingSeconds > 0 ? cur.remainingSeconds : cur.initialSeconds;
	return saveTimerState({
		...cur,
		remainingSeconds: startSecs,
		status: 'running',
		endAt: Date.now() + startSecs * 1000,
		dismissed: false,
		floatingActive: true,
		...(lessonTitle ? { lessonTitle } : {}),
	});
}

export function resetFocusTimer(): FocusTimerState {
	const cur = loadTimerState();
	return saveTimerState({
		...cur,
		remainingSeconds: cur.initialSeconds,
		status: 'ready',
		endAt: null,
	});
}

export function toggleFloatingMinimized(): FocusTimerState {
	const cur = loadTimerState();
	return saveTimerState({ ...cur, minimized: !cur.minimized });
}

export function dismissFloating(): FocusTimerState {
	const cur = loadTimerState();
	return saveTimerState({ ...cur, dismissed: true, floatingActive: false });
}

export function completeTimerSession(state: FocusTimerState): FocusTimerState {
	const mins = Math.max(1, Math.round(state.initialSeconds / 60));
	const title = state.lessonTitle || 'Focus Session';
	const progress = getStudyProgress();
	const entry = {
		id: Date.now(),
		lessonTitle: title,
		durationMinutes: mins,
		completedAt: new Date().toISOString(),
	};
	const nextProgress = recordTodayDate({
		...progress,
		focusSessions: [entry, ...progress.focusSessions].slice(0, 200),
	});
	saveStudyProgress(nextProgress, false);

	const user = getStoredUser();
	if (user) {
		fetch('/api/user/focus-session', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				email: user.email,
				discord_id: user.discord_id,
				lesson_title: title,
				duration_minutes: mins,
			}),
		}).catch(() => {});
	}

	emitToast(t('practice.timerCompleteAlert', undefined, getLang()), 'success');
	return saveTimerState({
		...state,
		remainingSeconds: 0,
		status: 'complete',
		endAt: null,
		dismissed: false,
	});
}

export function formatTimerClock(sec: number): string {
	const s = Math.max(0, Math.floor(sec));
	return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
