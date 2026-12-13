import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { MotionProvider } from './MotionPrimitives';
import { t, type Lang } from '../../lib/i18n';
import { getActiveLang } from '../../lib/store';
import {
	completeTimerSession,
	dismissFloating,
	formatTimerClock,
	loadTimerState,
	resetFocusTimer,
	saveTimerState,
	setTimerPresetMinutes,
	toggleFloatingMinimized,
	toggleFocusTimer,
	type FocusTimerState,
} from '../../lib/focus-timer';

export default function FloatingTimerIsland() {
	const [timer, setTimer] = useState<FocusTimerState>(() => loadTimerState());
	const [lang, setLang] = useState<Lang>('en');
	const [isPractice, setIsPractice] = useState(false);
	const [customMins, setCustomMins] = useState('');
	const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

	const dragRef = useRef<{ active: boolean; offsetX: number; offsetY: number }>({
		active: false,
		offsetX: 0,
		offsetY: 0,
	});
	const boxRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		setLang(getActiveLang());
		setTimer(loadTimerState());
		const checkPath = () => {
			setIsPractice(window.location.pathname.startsWith('/practice'));
		};
		checkPath();

		const onLang = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
		const onTimer = (e: Event) => setTimer((e as CustomEvent<FocusTimerState>).detail);
		window.addEventListener('astrebar:lang', onLang);
		window.addEventListener('astrebar:timer', onTimer);
		document.addEventListener('astro:page-load', checkPath);
		return () => {
			window.removeEventListener('astrebar:lang', onLang);
			window.removeEventListener('astrebar:timer', onTimer);
			document.removeEventListener('astro:page-load', checkPath);
		};
	}, []);

	// Single global tick loop while running (persists across ALL pages)
	const lastDispatchedSecRef = useRef<number>(-1);
	useEffect(() => {
		if (timer.status !== 'running' || !timer.endAt) {
			lastDispatchedSecRef.current = -1;
			return;
		}
		const tick = () => {
			const cur = loadTimerState();
			if (cur.status !== 'running' || !cur.endAt) return;
			const rem = Math.max(0, Math.round((cur.endAt - Date.now()) / 1000));
			if (rem <= 0) {
				lastDispatchedSecRef.current = 0;
				completeTimerSession(cur);
			} else if (rem !== lastDispatchedSecRef.current) {
				lastDispatchedSecRef.current = rem;
				saveTimerState({ ...cur, remainingSeconds: rem });
			}
		};
		tick();
		const id = window.setInterval(tick, 250);
		return () => window.clearInterval(id);
	}, [timer.status, timer.endAt]);

	// Pointer drag handlers
	useEffect(() => {
		const onMove = (e: PointerEvent) => {
			if (!dragRef.current.active || !boxRef.current) return;
			const rect = boxRef.current.getBoundingClientRect();
			const maxLeft = Math.max(12, window.innerWidth - rect.width - 12);
			const maxTop = Math.max(12, window.innerHeight - rect.height - 12);
			const nextLeft = Math.min(maxLeft, Math.max(12, e.clientX - dragRef.current.offsetX));
			const nextTop = Math.min(maxTop, Math.max(12, e.clientY - dragRef.current.offsetY));
			setPos({ left: nextLeft, top: nextTop });
		};
		const onUp = () => {
			dragRef.current.active = false;
		};
		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);
		return () => {
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
		};
	}, []);

	const onDragStart = (e: React.PointerEvent) => {
		if ((e.target as HTMLElement).closest('button, a')) return;
		if (!boxRef.current) return;
		const rect = boxRef.current.getBoundingClientRect();
		dragRef.current = {
			active: true,
			offsetX: e.clientX - rect.left,
			offsetY: e.clientY - rect.top,
		};
	};

	const shouldShow = !isPractice && !timer.dismissed && (timer.floatingActive || timer.status !== 'ready');
	const activeMins = Math.round(timer.initialSeconds / 60);

	const statusLabel =
		timer.status === 'running'
			? t('practice.timerFocusing', undefined, lang)
			: timer.status === 'paused'
				? t('practice.timerPaused', undefined, lang)
				: timer.status === 'complete'
					? t('practice.timerComplete', undefined, lang)
					: t('practice.timerReady', undefined, lang);

	return (
		<MotionProvider>
			<AnimatePresence>
				{shouldShow && (
					<m.div
						ref={boxRef}
						className={`floating-timer ${timer.minimized ? 'minimized' : ''}`}
						id="floatingFocusTimer"
						role="region"
						aria-label={t('practice.timerLabel', undefined, lang)}
						style={pos ? { left: pos.left, top: pos.top, right: 'auto', bottom: 'auto' } : undefined}
						initial={{ opacity: 0, y: 14, scale: 0.96 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 10, scale: 0.96 }}
						transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
					>
						<div className="floating-timer-header" onPointerDown={onDragStart}>
							<div className="floating-timer-title-group">
								<span className="floating-timer-dot" />
								<span className="floating-timer-title">{t('practice.timerLabel', undefined, lang)}</span>
								<span className="floating-timer-mini-time">{formatTimerClock(timer.remainingSeconds)}</span>
							</div>
							<div className="floating-timer-head-actions">
								<a href="/practice" className="floating-timer-icon-btn" title={t('practice.openPractice', undefined, lang)}>
									<svg viewBox="0 0 24 24" aria-hidden="true">
										<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
										<polyline points="15 3 21 3 21 9" />
										<line x1="10" y1="14" x2="21" y2="3" />
									</svg>
								</a>
								<button
									type="button"
									className="floating-timer-icon-btn"
									onClick={() => toggleFloatingMinimized()}
									title={t(timer.minimized ? 'practice.expand' : 'practice.minimize', undefined, lang)}
								>
									{timer.minimized ? (
										<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
											<line x1="12" y1="5" x2="12" y2="19" />
											<line x1="5" y1="12" x2="19" y2="12" />
										</svg>
									) : (
										<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
											<line x1="5" y1="12" x2="19" y2="12" />
										</svg>
									)}
								</button>
								<button
									type="button"
									className="floating-timer-icon-btn"
									onClick={() => dismissFloating()}
									title={t('practice.closeTimer', undefined, lang)}
								>
									<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
										<line x1="18" y1="6" x2="6" y2="18" />
										<line x1="6" y1="6" x2="18" y2="18" />
									</svg>
								</button>
							</div>
						</div>

						{!timer.minimized && (
							<div className="floating-timer-body">
								<div className="floating-timer-row">
									<div className="floating-timer-display">{formatTimerClock(timer.remainingSeconds)}</div>
									<span className="floating-timer-status">{statusLabel}</span>
								</div>
								<div className="floating-timer-presets">
									{[15, 25, 45, 60].map((mVal) => (
										<button
											key={mVal}
											type="button"
											className={`floating-preset-btn ${activeMins === mVal ? 'active' : ''}`}
											onClick={() => setTimerPresetMinutes(mVal)}
										>
											{t(`practice.preset${mVal}`, undefined, lang)}
										</button>
									))}
								</div>
								<div className="timer-custom-row">
									<input
										type="number"
										className="timer-custom-input"
										min={1}
										max={300}
										value={customMins}
										onChange={(e) => setCustomMins(e.target.value)}
										placeholder={t('practice.customPh', undefined, lang)}
										onKeyDown={(e) => {
											if (e.key === 'Enter') {
												e.preventDefault();
												const v = Math.max(1, Math.min(300, Math.round(Number(customMins) || 0)));
												if (v) setTimerPresetMinutes(v);
											}
										}}
									/>
									<button
										type="button"
										className="timer-custom-btn"
										onClick={() => {
											const v = Math.max(1, Math.min(300, Math.round(Number(customMins) || 0)));
											if (v) setTimerPresetMinutes(v);
										}}
									>
										{t('practice.setCustom', undefined, lang)}
									</button>
								</div>
								<div className="floating-timer-controls">
									<button type="button" className="btn-timer-start" onClick={() => toggleFocusTimer()}>
										{timer.status === 'running'
											? t('practice.timerPause', undefined, lang)
											: timer.status === 'paused'
												? t('practice.timerResume', undefined, lang)
												: t('practice.timerStart', undefined, lang)}
									</button>
									<button type="button" className="btn-timer-reset" onClick={() => resetFocusTimer()}>
										{t('practice.timerReset', undefined, lang)}
									</button>
								</div>
							</div>
						)}
					</m.div>
				)}
			</AnimatePresence>
		</MotionProvider>
	);
}
