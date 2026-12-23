import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'motion/react';
import { MotionProvider } from './MotionPrimitives';
import { DEFAULT_PRACTICE_LESSONS, type PracticeLesson } from '../../lib/default-lessons';
import { t, type Lang } from '../../lib/i18n';
import {
	formatTimerClock,
	loadTimerState,
	resetFocusTimer,
	setTimerPresetMinutes,
	toggleFocusTimer,
	type FocusTimerState,
} from '../../lib/focus-timer';
import {
	emitToast,
	getActiveLang,
	getStoredUser,
	getStudyProgress,
	handleUnauthorizedSession,
	recordTodayDate,
	saveStudyProgress,
	type PublicUser,
	type StudyProgressState,
} from '../../lib/store';

function CloseSvg() {
	return (
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<line x1="18" y1="6" x2="6" y2="18" />
			<line x1="6" y1="6" x2="18" y2="18" />
		</svg>
	);
}

export default function PracticeHubIsland() {
	const [lang, setLang] = useState<Lang>('en');
	const [user, setUser] = useState<PublicUser | null>(null);
	const [lessons, setLessons] = useState<PracticeLesson[]>(DEFAULT_PRACTICE_LESSONS);
	const [progress, setProgress] = useState<StudyProgressState>(() => getStudyProgress());
	const [mode, setMode] = useState<'lessons' | 'mistakes'>('lessons');

	const [lessonIdx, setLessonIdx] = useState(0);
	const [qIdx, setQIdx] = useState(0);
	const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
	const [checked, setChecked] = useState(false);

	// Shared persistent Focus Timer state
	const [timer, setTimer] = useState<FocusTimerState>(() => loadTimerState());
	const [customMins, setCustomMins] = useState('');

	// Admin Add Lesson Modal
	const [addOpen, setAddOpen] = useState(false);
	const [lTitle, setLTitle] = useState('');
	const [lSub, setLSub] = useState('');
	const [lSummary, setLSummary] = useState('');
	const [lQ, setLQ] = useState('');
	const [lOpts, setLOpts] = useState(['', '', '', '']);
	const [lAns, setLAns] = useState(0);
	const [lExp, setLExp] = useState('');

	useEffect(() => {
		setLang(getActiveLang());
		setUser(getStoredUser());
		setProgress(getStudyProgress());
		if (window.location.hash === '#mistakes') setMode('mistakes');

		const onLang = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
		const onUser = (e: Event) => setUser((e as CustomEvent<PublicUser | null>).detail);
		const onProgress = (e: Event) => setProgress((e as CustomEvent<StudyProgressState>).detail);
		const onTimer = (e: Event) => setTimer((e as CustomEvent<FocusTimerState>).detail);
		setTimer(loadTimerState());
		window.addEventListener('astrebar:lang', onLang);
		window.addEventListener('astrebar:user', onUser);
		window.addEventListener('astrebar:progress', onProgress);
		window.addEventListener('astrebar:timer', onTimer);

		fetch('/api/practice-lessons')
			.then((r) => r.json())
			.then((data) => {
				if (Array.isArray(data) && data.length > 0) setLessons(data);
			})
			.catch(() => {});

		return () => {
			window.removeEventListener('astrebar:lang', onLang);
			window.removeEventListener('astrebar:user', onUser);
			window.removeEventListener('astrebar:progress', onProgress);
			window.removeEventListener('astrebar:timer', onTimer);
		};
	}, []);

	const activeLesson = lessons[lessonIdx] || lessons[0];
	const loc = activeLesson?.[lang] || activeLesson?.en;
	const question = loc?.questions[qIdx];

	const selectLesson = (idx: number) => {
		setLessonIdx(idx);
		setQIdx(0);
		setSelectedOpt(null);
		setChecked(false);
		setMode('lessons');
	};

	const checkAnswer = () => {
		if (checked || !question) return;
		if (selectedOpt === null) {
			emitToast(t('practice.selectFirst', undefined, lang) || 'Please select an answer first', 'info');
			return;
		}
		setChecked(true);
		const isCorrect = selectedOpt === question.answer;
		const key = `${activeLesson.id}:${qIdx}`;
		let nextMistakes = [...progress.mistakes];
		if (!isCorrect) {
			if (!nextMistakes.some((mItem) => mItem.key === key)) {
				nextMistakes.unshift({
					key,
					lessonId: activeLesson.id,
					qIdx,
					q: question.q,
					options: question.options,
					answer: question.answer,
					explanation: question.explanation,
					lang,
					missedAt: new Date().toISOString(),
				});
			}
		} else {
			nextMistakes = nextMistakes.filter((mItem) => mItem.key !== key);
		}
		const next = recordTodayDate({
			...progress,
			mistakes: nextMistakes.slice(0, 200),
			quizStats: {
				totalAnswered: progress.quizStats.totalAnswered + 1,
				totalCorrect: progress.quizStats.totalCorrect + (isCorrect ? 1 : 0),
			},
		});
		setProgress(next);
		saveStudyProgress(next);
	};

	const activeTimerMins = Math.round(timer.initialSeconds / 60);
	const timerStatusLabel =
		timer.status === 'running'
			? t('practice.timerFocusing', undefined, lang)
			: timer.status === 'paused'
				? t('practice.timerPaused', undefined, lang)
				: timer.status === 'complete'
					? t('practice.timerComplete', undefined, lang)
					: t('practice.timerReady', undefined, lang);

	const accuracy =
		progress.quizStats.totalAnswered > 0
			? Math.round((progress.quizStats.totalCorrect / progress.quizStats.totalAnswered) * 100)
			: null;

	const saveNewLesson = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!user) return;
		const block = {
			title: lTitle.trim(),
			subtitle: lSub.trim(),
			summaryTitle: lTitle.trim(),
			summaryText: lSummary.trim(),
			questions: [{ q: lQ.trim(), options: lOpts.map((o) => o.trim()), answer: lAns, explanation: lExp.trim() }],
		};
		try {
			const res = await fetch('/api/practice-lessons', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ lesson: { en: block, th: block } }),
			});
			if (res.status === 401) {
				handleUnauthorizedSession(t('auth.sessionExpired', undefined, lang));
				return;
			}
			const data = (await res.json().catch(() => ({}))) as any;
			if (res.ok && data.success && Array.isArray(data.lessons)) {
				setLessons(data.lessons);
				setLessonIdx(data.lessons.length - 1);
				setQIdx(0);
				setAddOpen(false);
				emitToast(t('practice.lessonSavedToast', undefined, lang) || 'Practice lesson saved', 'success');
			} else {
				emitToast(data.message || 'Failed to save practice lesson', 'error');
			}
		} catch {
			emitToast(t('auth.networkError', undefined, lang), 'error');
		}
	};

	const removeMistake = (key: string) => {
		const next = { ...progress, mistakes: progress.mistakes.filter((mItem) => mItem.key !== key) };
		setProgress(next);
		saveStudyProgress(next);
		emitToast(t('practice.masteredToast', undefined, lang) || 'Removed from Mistake Bank', 'success');
	};

	const letters = ['A', 'B', 'C', 'D'];

	return (
		<MotionProvider>
			<div className="page-header">
				<div>
					<div className="page-icon">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
							<path d="m15 5 4 4" />
						</svg>
					</div>
					<h1 className="page-title" dangerouslySetInnerHTML={{ __html: t('practice.title', undefined, lang) }} />
					<p className="page-subtitle">{t('practice.subtitle', undefined, lang)}</p>
				</div>
				{user?.role === 'admin' && (
					<button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
						{t('practice.addLessonBtn', undefined, lang)}
					</button>
				)}
			</div>

			<div className="practice-layout">
				<aside>
					{/* Focus Timer — synced with global persistent timer & FloatingTimerIsland */}
					<div className="timer-widget">
						<div className="timer-label">
							<span>{t('practice.timerLabel', undefined, lang)}</span>
							<span>{timerStatusLabel}</span>
						</div>
						<div className="timer-display">{formatTimerClock(timer.remainingSeconds)}</div>
						<div className="timer-presets">
							{[15, 25, 45, 60].map((mVal) => (
								<button
									key={mVal}
									type="button"
									className={`preset-btn ${activeTimerMins === mVal ? 'active' : ''}`}
									onClick={() => setTimerPresetMinutes(mVal, loc?.title)}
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
										if (v) setTimerPresetMinutes(v, loc?.title);
									}
								}}
							/>
							<button
								type="button"
								className="timer-custom-btn"
								onClick={() => {
									const v = Math.max(1, Math.min(300, Math.round(Number(customMins) || 0)));
									if (v) setTimerPresetMinutes(v, loc?.title);
								}}
							>
								{t('practice.setCustom', undefined, lang)}
							</button>
						</div>
						<div className="timer-controls">
							<button type="button" className="btn-timer-start" onClick={() => toggleFocusTimer(loc?.title)}>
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

					{/* Lesson Menu — exact original .lesson-list */}
					<div className="lesson-list">
						<div className="lesson-list-title">{t('practice.lessonsTitle', undefined, lang)}</div>
						<div>
							{lessons.map((l, idx) => {
								const lLoc = l[lang] || l.en;
								return (
									<button
										key={l.id}
										type="button"
										className={`lesson-item ${idx === lessonIdx && mode === 'lessons' ? 'active' : ''}`}
										onClick={() => selectLesson(idx)}
									>
										<span className="lesson-item-head">
											<span>{lLoc.title}</span>
										</span>
										<span>{lLoc.subtitle}</span>
									</button>
								);
							})}
						</div>
					</div>
				</aside>

				<div className="practice-workspace">
					<div className="practice-mode-bar">
						<div className="pill-group">
							<button type="button" className={`pill ${mode === 'lessons' ? 'active' : ''}`} onClick={() => setMode('lessons')}>
								{t('practice.tabLessons', undefined, lang)}
							</button>
							<button type="button" className={`pill ${mode === 'mistakes' ? 'active' : ''}`} onClick={() => setMode('mistakes')}>
								<span>{t('practice.tabMistakes', undefined, lang)}</span>
								{progress.mistakes.length > 0 && (
									<span className="mistake-pill-count">{progress.mistakes.length}</span>
								)}
							</button>
						</div>
						{accuracy !== null && (
							<div className="practice-stats-chip">
								{t('practice.accuracyChip', { pct: accuracy, correct: progress.quizStats.totalCorrect, total: progress.quizStats.totalAnswered }, lang)}
							</div>
						)}
					</div>

					{mode === 'lessons' && loc && question ? (
						<div>
							{/* Fixed-height question stage (Button Symmetry & Zero Position Shift) */}
							<div className="practice-question-body">
								<div className="lesson-notes">
									<strong>{loc.summaryTitle}</strong>
									<span>{loc.summaryText}</span>
								</div>
								<div className="question-counter">
									{t('practice.questionCounter', { current: qIdx + 1, total: loc.questions.length }, lang)}
								</div>
								<AnimatePresence mode="wait">
									<m.div
										key={`${activeLesson.id}-${qIdx}-${lang}`}
										initial={{ opacity: 0, x: 6 }}
										animate={{ opacity: 1, x: 0 }}
										exit={{ opacity: 0, x: -6 }}
										transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
									>
										<div className="question-text">{question.q}</div>
										<div className="options-list">
											{question.options.map((opt, idx) => {
												let cls = 'option-btn';
												if (checked) {
													if (idx === question.answer) cls += ' correct';
													else if (idx === selectedOpt) cls += ' wrong';
												} else if (idx === selectedOpt) {
													cls += ' selected';
												}
												return (
													<button
														key={idx}
														type="button"
														className={cls}
														onClick={() => {
															if (!checked) setSelectedOpt(idx);
														}}
													>
														<strong>{letters[idx]}.</strong>
														<span>{opt}</span>
													</button>
												);
											})}
										</div>
									</m.div>
								</AnimatePresence>
							</div>

							{/* Zero-shift navigation bar using .btn-slot-hidden */}
							<div className="workspace-nav">
								<button
									type="button"
									className={`btn btn-outline ${qIdx === 0 ? 'btn-slot-hidden' : ''}`}
									onClick={() => {
										if (qIdx > 0) {
											setQIdx((i) => i - 1);
											setSelectedOpt(null);
											setChecked(false);
										}
									}}
								>
									{t('practice.prev', undefined, lang)}
								</button>
								<div className="workspace-nav-actions">
									<button type="button" className="btn btn-primary" onClick={checkAnswer}>
										{t('practice.check', undefined, lang)}
									</button>
									<button
										type="button"
										className={`btn btn-outline ${qIdx >= loc.questions.length - 1 ? 'btn-slot-hidden' : ''}`}
										onClick={() => {
											if (qIdx < loc.questions.length - 1) {
												setQIdx((i) => i + 1);
												setSelectedOpt(null);
												setChecked(false);
											}
										}}
									>
										{t('practice.next', undefined, lang)}
									</button>
								</div>
							</div>

							{/* Explanation rendered BELOW workspace-nav using .explanation-box.visible */}
							<div className={`explanation-box ${checked ? 'visible' : ''}`}>
								{checked && (
									<>
										<strong>{t('practice.explanation', undefined, lang)}</strong> {question.explanation}
									</>
								)}
							</div>
						</div>
					) : (
						<div>
							{progress.mistakes.length === 0 ? (
								<div className="mock-empty-state">
									<div className="mock-empty-title">{t('practice.mistakesEmptyTitle', undefined, lang)}</div>
									<div className="mock-empty-desc">{t('practice.mistakesEmptyDesc', undefined, lang)}</div>
								</div>
							) : (
								<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
									{progress.mistakes.map((mItem) => (
										<div key={mItem.key} className="card">
											<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
												<strong style={{ fontSize: '0.95rem' }}>{mItem.q}</strong>
												<button type="button" className="btn btn-outline btn-sm" onClick={() => removeMistake(mItem.key)}>
													{t('practice.markMastered', undefined, lang)}
												</button>
											</div>
											<div className="explanation-box visible" style={{ marginTop: 10 }}>
												<strong>{mItem.options[mItem.answer]}</strong> — {mItem.explanation}
											</div>
										</div>
									))}
								</div>
							)}
						</div>
					)}
				</div>
			</div>

			{/* Admin Add Lesson Modal — rendered via Portal into document.body */}
			{typeof document !== 'undefined' &&
				createPortal(
					<MotionProvider>
						<AnimatePresence>
							{addOpen && (
					<m.div
						className="modal-backdrop open"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={(e) => {
							if (e.target === e.currentTarget) setAddOpen(false);
						}}
					>
						<m.div className="modal-box" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
							<div className="modal-header">
								<h3>{t('practice.modalAddTitle', undefined, lang)}</h3>
								<button type="button" className="btn btn-ghost" onClick={() => setAddOpen(false)} aria-label="Close">
									<CloseSvg />
								</button>
							</div>
							<form onSubmit={saveNewLesson}>
								<div className="form-group">
									<label>{t('practice.fieldTitle', undefined, lang)}</label>
									<input type="text" value={lTitle} onChange={(e) => setLTitle(e.target.value)} required />
								</div>
								<div className="form-group">
									<label>{t('practice.fieldSubject', undefined, lang)}</label>
									<input type="text" value={lSub} onChange={(e) => setLSub(e.target.value)} required />
								</div>
								<div className="form-group">
									<label>{t('practice.fieldSummary', undefined, lang)}</label>
									<textarea rows={2} className="auth-input" value={lSummary} onChange={(e) => setLSummary(e.target.value)} required />
								</div>
								<div className="form-group">
									<label>{t('practice.fieldQuestion', undefined, lang)}</label>
									<textarea rows={2} className="auth-input" value={lQ} onChange={(e) => setLQ(e.target.value)} required />
								</div>
								<div className="lesson-opts-grid">
									{letters.map((ltr, idx) => (
										<div key={ltr} className="form-group">
											<label>{ltr}</label>
											<input
												type="text"
												value={lOpts[idx]}
												onChange={(e) => {
													const next = [...lOpts];
													next[idx] = e.target.value;
													setLOpts(next);
												}}
												required
											/>
										</div>
									))}
								</div>
								<div className="form-group">
									<label>{t('practice.fieldCorrect', undefined, lang)}</label>
									<select value={lAns} onChange={(e) => setLAns(Number(e.target.value))}>
										<option value={0}>A</option>
										<option value={1}>B</option>
										<option value={2}>C</option>
										<option value={3}>D</option>
									</select>
								</div>
								<div className="form-group">
									<label>{t('practice.fieldExplanation', undefined, lang)}</label>
									<textarea rows={2} className="auth-input" value={lExp} onChange={(e) => setLExp(e.target.value)} required />
								</div>
								<div className="modal-actions">
									<button type="button" className="btn btn-outline" onClick={() => setAddOpen(false)}>
										{t('mock.cancel', undefined, lang)}
									</button>
									<button type="submit" className="btn btn-primary">
										{t('practice.saveLessonBtn', undefined, lang)}
									</button>
								</div>
							</form>
						</m.div>
					</m.div>
				)}
			</AnimatePresence>
					</MotionProvider>,
					document.body,
				)}
		</MotionProvider>
	);
}
