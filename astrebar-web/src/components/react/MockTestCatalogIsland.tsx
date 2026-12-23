import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'motion/react';
import { MotionProvider } from './MotionPrimitives';
import { t, type Lang } from '../../lib/i18n';
import {
	CANONICAL_CHOICES,
	exportAnswerSheet,
	gradeAnswerSheet,
	normalizeChoice,
	parseBulkAnswerKey,
	type CanonicalChoice,
} from '../../lib/answer-sheet';
import {
	emitToast,
	getActiveLang,
	getStoredUser,
	getStudyProgress,
	handleUnauthorizedSession,
	openAuthModalEvent,
	recordTodayDate,
	saveStudyProgress,
	type PublicUser,
	type StudyProgressState,
} from '../../lib/store';

interface MockTestItem {
	id: number;
	title: string;
	subject: string;
	meta: string;
	pdfUrl: string;
	pages?: number;
	size_kb?: number;
	answerKey?: Record<string, string>;
	questionCount?: number;
}

const SUBJECTS = ['All', 'CRMA Cadet', 'Naval Cadet', 'Air Force Cadet', 'Police Cadet'];

function LockSvg() {
	return (
		<svg className="btn-lock-icon" viewBox="0 0 24 24" aria-hidden="true">
			<rect x="3" y="11" width="18" height="11" rx="2" />
			<path d="M7 11V7a5 5 0 0 1 10 0v4" />
		</svg>
	);
}

function CloseSvg() {
	return (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<line x1="18" y1="6" x2="6" y2="18" />
			<line x1="6" y1="6" x2="18" y2="18" />
		</svg>
	);
}

function KeySvg() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<circle cx="7.5" cy="15.5" r="5.5" />
			<path d="m21 2-9.6 9.6" />
			<path d="m15.5 7.5 3 3L22 7l-3-3" />
		</svg>
	);
}

function toNumericKeyMap(raw?: Record<string, string>): Record<number, string> {
	const out: Record<number, string> = {};
	if (!raw) return out;
	for (const [k, v] of Object.entries(raw)) {
		const n = Number(k);
		const norm = normalizeChoice(v);
		if (Number.isInteger(n) && n >= 1 && n <= 200 && norm) out[n] = norm;
	}
	return out;
}

export default function MockTestCatalogIsland() {
	const [lang, setLang] = useState<Lang>('en');
	const [user, setUser] = useState<PublicUser | null>(null);
	const [tests, setTests] = useState<MockTestItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [progress, setProgress] = useState<StudyProgressState>(() => getStudyProgress());

	const [search, setSearch] = useState('');
	const [subject, setSubject] = useState('All');
	const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'done' | 'bookmarked'>('all');

	// Viewer + Exam Mode
	const [viewerTest, setViewerTest] = useState<MockTestItem | null>(null);
	const [examMode, setExamMode] = useState(false);
	const [examMins, setExamMins] = useState(180);
	const [examSecLeft, setExamSecLeft] = useState(180 * 60);
	const [examRunning, setExamRunning] = useState(false);
	const [examQCount, setExamQCount] = useState(50);
	// Internally stored canonically as 'A'|'B'|'C'|'D' so EN/TH switches preserve answers & grading
	const [examAnswers, setExamAnswers] = useState<Record<number, CanonicalChoice>>({});
	const [showGrading, setShowGrading] = useState(false);
	const [sheetName, setSheetName] = useState('');
	const [scoreVal, setScoreVal] = useState('');
	const [totalVal, setTotalVal] = useState('50');

	// Admin Add/Edit Modal
	const [adminModalOpen, setAdminModalOpen] = useState(false);
	const [editTestId, setEditTestId] = useState<number | null>(null);
	const [formTitle, setFormTitle] = useState('');
	const [formSubject, setFormSubject] = useState('CRMA Cadet');
	const [formMeta, setFormMeta] = useState('150 Questions • 180 Mins');
	const [formPdfUrl, setFormPdfUrl] = useState('');

	// Admin Answer Key Modal
	const [keyModalTest, setKeyModalTest] = useState<MockTestItem | null>(null);
	const [keyCount, setKeyCount] = useState(50);
	const [keyDraft, setKeyDraft] = useState<Record<number, CanonicalChoice>>({});
	const [keyBulkText, setKeyBulkText] = useState('');
	const [keySaving, setKeySaving] = useState(false);

	const examTimerRef = useRef<number | null>(null);

	useEffect(() => {
		setLang(getActiveLang());
		setUser(getStoredUser());
		setProgress(getStudyProgress());

		const onLang = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
		const onUser = (e: Event) => setUser((e as CustomEvent<PublicUser | null>).detail);
		const onProgress = (e: Event) => setProgress((e as CustomEvent<StudyProgressState>).detail);
		window.addEventListener('astrebar:lang', onLang);
		window.addEventListener('astrebar:user', onUser);
		window.addEventListener('astrebar:progress', onProgress);

		fetch('/api/mock-tests', { cache: 'no-cache' })
			.then((r) => {
				if (!r.ok) throw new Error('Failed to load');
				return r.json();
			})
			.then((data) => {
				setTests(Array.isArray(data) ? data : []);
				setLoading(false);
			})
			.catch(() => {
				setError('Unable to load mock tests from server.');
				setLoading(false);
			});

		return () => {
			window.removeEventListener('astrebar:lang', onLang);
			window.removeEventListener('astrebar:user', onUser);
			window.removeEventListener('astrebar:progress', onProgress);
		};
	}, []);

	useEffect(() => {
		if (!examRunning) {
			if (examTimerRef.current) window.clearInterval(examTimerRef.current);
			return;
		}
		examTimerRef.current = window.setInterval(() => {
			setExamSecLeft((prev) => {
				if (prev <= 1) {
					setExamRunning(false);
					emitToast(t('exam.timeUpToast', undefined, lang) || 'Exam time is up.', 'info');
					return 0;
				}
				return prev - 1;
			});
		}, 1000);
		return () => {
			if (examTimerRef.current) window.clearInterval(examTimerRef.current);
		};
	}, [examRunning, lang]);

	useEffect(() => {
		const anyOpen = Boolean(viewerTest) || adminModalOpen || Boolean(keyModalTest);
		if (anyOpen) {
			const sw = window.innerWidth - document.documentElement.clientWidth;
			document.body.style.paddingRight = sw > 0 ? `${sw}px` : '';
			document.body.classList.add('modal-open');
		} else {
			document.body.classList.remove('modal-open');
			document.body.style.paddingRight = '';
		}
		return () => {
			document.body.classList.remove('modal-open');
			document.body.style.paddingRight = '';
		};
	}, [viewerTest, adminModalOpen, keyModalTest]);

	const getMockKey = (item: MockTestItem) => String(item.id || item.title);

	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();
		return tests.filter((item) => {
			if (subject !== 'All' && item.subject !== subject) return false;
			const key = getMockKey(item);
			const isDone = Boolean(progress.completedMocks[key]);
			const isBookmarked = progress.bookmarkedMocks.includes(key);
			if (statusFilter === 'done' && !isDone) return false;
			if (statusFilter === 'todo' && isDone) return false;
			if (statusFilter === 'bookmarked' && !isBookmarked) return false;
			if (q) {
				const subjectLabel = t(`subject.${item.subject}`, undefined, lang);
				const hay = `${item.title} ${item.subject} ${subjectLabel} ${item.meta || ''}`.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			return true;
		});
	}, [tests, search, subject, statusFilter, progress, lang]);

	const completedCount = Object.keys(progress.completedMocks || {}).length;
	const bookmarkCount = (progress.bookmarkedMocks || []).length;
	const pct = tests.length ? Math.min(100, Math.round((completedCount / tests.length) * 100)) : 0;

	const viewerKeyMap = useMemo(() => toNumericKeyMap(viewerTest?.answerKey), [viewerTest]);
	const viewerHasKey = Object.keys(viewerKeyMap).length > 0;
	const viewerGrading = useMemo(
		() => gradeAnswerSheet(examAnswers, viewerHasKey ? viewerKeyMap : undefined, examQCount),
		[examAnswers, viewerHasKey, viewerKeyMap, examQCount],
	);

	const qCountOptions = useMemo(() => {
		const base = [20, 50, 100, 150];
		if (!base.includes(examQCount)) base.push(examQCount);
		return base.sort((a, b) => a - b);
	}, [examQCount]);

	const toggleBookmark = (item: MockTestItem) => {
		const key = getMockKey(item);
		const exists = progress.bookmarkedMocks.includes(key);
		const next: StudyProgressState = {
			...progress,
			bookmarkedMocks: exists
				? progress.bookmarkedMocks.filter((k) => k !== key)
				: [...progress.bookmarkedMocks, key],
		};
		setProgress(next);
		saveStudyProgress(next);
	};

	const toggleDone = (item: MockTestItem) => {
		const key = getMockKey(item);
		const nextCompleted = { ...progress.completedMocks };
		if (nextCompleted[key]) delete nextCompleted[key];
		else nextCompleted[key] = { completedAt: new Date().toISOString() };
		const next = recordTodayDate({ ...progress, completedMocks: nextCompleted });
		setProgress(next);
		saveStudyProgress(next);
	};

	const openPdfViewer = (item: MockTestItem) => {
		if (!user) {
			openAuthModalEvent(false, 'auth.loginRequiredPdf');
			return;
		}
		const keyEntries = toNumericKeyMap(item.answerKey);
		const maxKeyQ = Object.keys(keyEntries).reduce((mVal, k) => Math.max(mVal, Number(k) || 0), 0);
		const initialCount = item.questionCount && item.questionCount > 0 ? item.questionCount : maxKeyQ > 0 ? maxKeyQ : 50;

		setViewerTest(item);
		setExamMode(false);
		setExamRunning(false);
		setExamSecLeft(examMins * 60);
		setExamQCount(initialCount);
		setTotalVal(String(initialCount));
		setScoreVal('');
		setExamAnswers({});
		setShowGrading(false);
		setSheetName(user.full_name || '');
	};

	const downloadPdf = (item: MockTestItem) => {
		if (!user) {
			openAuthModalEvent(false, 'auth.loginRequiredPdf');
			return;
		}
		const a = document.createElement('a');
		a.href = item.pdfUrl.replace(/^\.\//, '/');
		a.download = `${item.title}.pdf`;
		document.body.appendChild(a);
		a.click();
		a.remove();
	};

	const handleToggleCheckAnswers = () => {
		if (!viewerHasKey) return;
		const nextShow = !showGrading;
		setShowGrading(nextShow);
		if (nextShow && viewerGrading.hasKey) {
			setScoreVal(String(viewerGrading.correct));
			setTotalVal(String(viewerGrading.gradedTotal));
		}
	};

	const saveExamAttempt = () => {
		if (!viewerTest) return;
		const key = getMockKey(viewerTest);
		let scoreNum = scoreVal !== '' ? Number(scoreVal) : NaN;
		let totalNum = totalVal !== '' ? Number(totalVal) : NaN;
		if (viewerGrading.hasKey && scoreVal === '') {
			scoreNum = viewerGrading.correct;
			totalNum = viewerGrading.gradedTotal;
			setScoreVal(String(scoreNum));
			setTotalVal(String(totalNum));
		}
		const nextCompleted = {
			...progress.completedMocks,
			[key]: {
				completedAt: new Date().toISOString(),
				...(Number.isFinite(scoreNum) ? { score: scoreNum } : {}),
				...(Number.isFinite(totalNum) && totalNum > 0 ? { total: totalNum } : {}),
			},
		};
		const next = recordTodayDate({ ...progress, completedMocks: nextCompleted });
		setProgress(next);
		saveStudyProgress(next);
		emitToast(t('exam.savedToast', { title: viewerTest.title }, lang) || 'Exam attempt saved', 'success');
	};

	const formatClock = (sec: number) =>
		`${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

	const openAdminModal = (item?: MockTestItem) => {
		if (item) {
			setEditTestId(item.id);
			setFormTitle(item.title);
			setFormSubject(item.subject);
			setFormMeta(item.meta);
			setFormPdfUrl(item.pdfUrl);
		} else {
			setEditTestId(null);
			setFormTitle('');
			setFormSubject('CRMA Cadet');
			setFormMeta('150 Questions • 180 Mins');
			setFormPdfUrl('/pdfs/');
		}
		setAdminModalOpen(true);
	};

	const saveAdminTest = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!user) return;
		const res = await fetch('/api/mock-tests', {
			method: editTestId ? 'PUT' : 'POST',
			credentials: 'same-origin',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				id: editTestId,
				title: formTitle,
				subject: formSubject,
				meta: formMeta,
				pdfUrl: formPdfUrl,
			}),
		});
		if (res.status === 401) {
			handleUnauthorizedSession(t('auth.sessionExpired', undefined, lang));
			return;
		}
		const data = (await res.json()) as any;
		if (!res.ok || !data.success) {
			emitToast(data.message || 'Failed to save mock test', 'error');
			return;
		}
		const list = (await fetch('/api/mock-tests', { cache: 'no-cache' }).then((r) => r.json())) as MockTestItem[];
		setTests(list);
		setAdminModalOpen(false);
		emitToast(
			t(editTestId ? 'mock.updatedToast' : 'mock.saved', { title: formTitle }, lang) ||
				(editTestId ? 'Mock test updated' : 'Mock test added'),
			'success',
		);
	};

	const deleteAdminTest = async (item: MockTestItem) => {
		if (!user || !window.confirm(`Delete "${item.title}"?`)) return;
		const res = await fetch('/api/mock-tests', {
			method: 'DELETE',
			credentials: 'same-origin',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ id: item.id }),
		});
		if (res.status === 401) {
			handleUnauthorizedSession(t('auth.sessionExpired', undefined, lang));
			return;
		}
		if (res.ok) {
			setTests((prev) => prev.filter((x) => x.id !== item.id));
			emitToast(t('mock.deletedToast', { title: item.title }, lang) || 'Mock test deleted', 'success');
		}
	};

	const openKeyModal = (item: MockTestItem) => {
		const existing = toNumericKeyMap(item.answerKey) as Record<number, CanonicalChoice>;
		const maxQ = Object.keys(existing).reduce((mVal, k) => Math.max(mVal, Number(k) || 0), 0);
		const cnt = item.questionCount && item.questionCount > 0 ? item.questionCount : maxQ > 0 ? maxQ : 50;
		setKeyModalTest(item);
		setKeyDraft({ ...existing });
		setKeyCount(Math.max(1, Math.min(200, cnt)));
		setKeyBulkText('');
	};

	const applyBulkKey = () => {
		const parsed = parseBulkAnswerKey(keyBulkText);
		const keys = Object.keys(parsed).map(Number);
		if (keys.length === 0) {
			emitToast(t('key.bulkInvalid', undefined, lang), 'error');
			return;
		}
		const maxParsed = Math.max(...keys);
		if (maxParsed > keyCount) {
			setKeyCount(Math.min(200, maxParsed));
		}
		setKeyDraft((prev) => ({ ...prev, ...parsed }));
		emitToast(t('key.bulkApplied', { count: keys.length }, lang), 'success');
	};

	const saveKeyModal = async () => {
		if (!user || !keyModalTest) return;
		setKeySaving(true);
		try {
			const cleanKey: Record<string, CanonicalChoice> = {};
			for (const [k, v] of Object.entries(keyDraft)) {
				const qNum = Number(k);
				if (qNum >= 1 && qNum <= keyCount && CANONICAL_CHOICES.includes(v)) {
					cleanKey[String(qNum)] = v;
				}
			}
			const res = await fetch('/api/mock-tests/answer-key', {
				method: 'PUT',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					id: keyModalTest.id,
					answerKey: cleanKey,
					questionCount: keyCount,
				}),
			});
			if (res.status === 401) {
				handleUnauthorizedSession(t('auth.sessionExpired', undefined, lang));
				return;
			}
			const data = (await res.json()) as any;
			if (!res.ok || !data.success) {
				emitToast(data.message || 'Failed to save answer key', 'error');
				return;
			}
			const nextKey = data.answerKey || cleanKey;
			const nextCount = data.questionCount || keyCount;
			setTests((prev) =>
				prev.map((item) =>
					item.id === keyModalTest.id ? { ...item, answerKey: nextKey, questionCount: nextCount } : item,
				),
			);
			if (viewerTest && viewerTest.id === keyModalTest.id) {
				setViewerTest({ ...viewerTest, answerKey: nextKey, questionCount: nextCount });
			}
			emitToast(t('key.savedToast', { title: keyModalTest.title }, lang), 'success');
			setKeyModalTest(null);
		} catch {
			emitToast('Failed to save answer key', 'error');
		} finally {
			setKeySaving(false);
		}
	};

	const choiceLetters = lang === 'th' ? ['ก', 'ข', 'ค', 'ง'] : ['A', 'B', 'C', 'D'];
	const isAdmin = user?.role === 'admin';
	const keyedDraftCount = Object.keys(keyDraft).filter((k) => Number(k) >= 1 && Number(k) <= keyCount).length;

	return (
		<MotionProvider>
			<div className="page-header">
				<div>
					<div className="page-icon">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
							<polyline points="14 2 14 8 20 8" />
							<line x1="16" y1="13" x2="8" y2="13" />
							<line x1="16" y1="17" x2="8" y2="17" />
						</svg>
					</div>
					<h1 className="page-title" dangerouslySetInnerHTML={{ __html: t('mock.title', undefined, lang) }} />
					<p className="page-subtitle">{t('mock.subtitle', undefined, lang)}</p>
				</div>
				{isAdmin && (
					<button type="button" className="btn btn-primary" onClick={() => openAdminModal()}>
						{t('mock.addBtn', undefined, lang)}
					</button>
				)}
			</div>

			{/* Progress strip */}
			<div className="mock-progress-strip">
				<div className="mock-progress-meta">
					<span>{t('mock.completedStat', { done: completedCount, total: tests.length || 31, pct }, lang)}</span>
					<span>{t('mock.bookmarkedStat', { count: bookmarkCount }, lang)}</span>
				</div>
				<div className="mock-progress-track">
					<m.div
						className="mock-progress-fill"
						initial={false}
						animate={{ width: `${pct}%` }}
						transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
					/>
				</div>
			</div>

			{/* Search + Status Filters */}
			<div className="mock-toolbar">
				<div className="mock-search-box">
					<svg className="mock-search-icon" viewBox="0 0 24 24" aria-hidden="true">
						<circle cx="11" cy="11" r="8" />
						<line x1="21" y1="21" x2="16.65" y2="16.65" />
					</svg>
					<input
						type="text"
						className="mock-search-input"
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						placeholder={t('mock.searchPh', undefined, lang)}
					/>
					{search && (
						<button type="button" className="mock-search-clear" onClick={() => setSearch('')} aria-label="Clear search">
							<CloseSvg />
						</button>
					)}
				</div>

				<div className="pill-group mock-status-pills">
					{(
						[
							['all', 'mock.statusAll'],
							['todo', 'mock.statusTodo'],
							['done', 'mock.statusDone'],
							['bookmarked', 'mock.statusBookmarked'],
						] as const
					).map(([st, i18nKey]) => (
						<button
							key={st}
							type="button"
							className={`pill ${statusFilter === st ? 'active' : ''}`}
							onClick={() => setStatusFilter(st)}
						>
							{t(i18nKey, undefined, lang)}
						</button>
					))}
				</div>
			</div>

			{/* Subject Filters */}
			<div className="filter-bar">
				<div className="pill-group">
					{SUBJECTS.map((subj) => (
						<button
							key={subj}
							type="button"
							className={`pill ${subject === subj ? 'active' : ''}`}
							onClick={() => setSubject(subj)}
						>
							{t(`subject.${subj}`, undefined, lang)}
						</button>
					))}
				</div>
			</div>

			{/* Grid */}
			{loading ? (
				<div className="test-grid">
					{Array.from({ length: 6 }).map((_, i) => (
						<div key={i} className="card" style={{ minHeight: 160, opacity: 0.55 }}>
							<div style={{ height: 18, width: '42%', background: 'var(--surface-subtle)', borderRadius: 4 }} />
							<div style={{ height: 22, width: '78%', background: 'var(--surface-subtle)', borderRadius: 4, marginTop: 12 }} />
						</div>
					))}
				</div>
			) : error ? (
				<div className="mock-empty-state">
					<div className="mock-empty-title">{error}</div>
				</div>
			) : filtered.length === 0 ? (
				<div className="mock-empty-state">
					<div className="mock-empty-title">{t('mock.noResultsTitle', undefined, lang)}</div>
					<div className="mock-empty-desc">{t('mock.noResultsDesc', undefined, lang)}</div>
					<button
						type="button"
						className="btn btn-outline btn-sm"
						onClick={() => {
							setSearch('');
							setSubject('All');
							setStatusFilter('all');
						}}
					>
						{t('mock.resetFilters', undefined, lang)}
					</button>
				</div>
			) : (
				<div className="test-grid">
					{filtered.map((item) => {
						const key = getMockKey(item);
						const doneInfo = progress.completedMocks[key];
						const isDone = Boolean(doneInfo);
						const isBookmarked = progress.bookmarkedMocks.includes(key);
						const hasPdf = Boolean(item.pdfUrl);
						const keyCountForCard = Object.keys(item.answerKey || {}).length;
						const subjectLabel = t(`subject.${item.subject}`, undefined, lang);
						return (
							<m.div
								key={key}
								className={`card ${isDone ? 'card-completed' : ''}`}
								initial={{ opacity: 0, y: 6 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
							>
								<div>
									<div className="card-top-bar">
										<div className="badge-row" style={{ marginBottom: 0 }}>
											<span className="badge">{subjectLabel}</span>
											<span className="badge badge-pdf">
												{hasPdf ? t('mock.pdfReady', undefined, lang) : t('mock.slotReady', undefined, lang)}
											</span>
											{keyCountForCard > 0 && (
												<span className="badge badge-key">
													{t('mock.keyReady', { count: keyCountForCard }, lang)}
												</span>
											)}
											{isDone && (
												<span className="badge badge-success">
													{doneInfo.score !== undefined && doneInfo.total
														? `${doneInfo.score}/${doneInfo.total}`
														: t('mock.doneBadge', undefined, lang)}
												</span>
											)}
										</div>
										<div className="mock-card-tools">
											<button
												type="button"
												className={`mock-icon-btn ${isDone ? 'active-done' : ''}`}
												onClick={() => toggleDone(item)}
												title={t(isDone ? 'mock.unmarkDone' : 'mock.markDone', undefined, lang)}
											>
												<svg viewBox="0 0 24 24" aria-hidden="true">
													<polyline points="20 6 9 17 4 12" />
												</svg>
											</button>
											<button
												type="button"
												className={`mock-icon-btn ${isBookmarked ? 'active-bookmark' : ''}`}
												onClick={() => toggleBookmark(item)}
												title={t(isBookmarked ? 'mock.unbookmark' : 'mock.bookmark', undefined, lang)}
											>
												<svg viewBox="0 0 24 24" aria-hidden="true">
													<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
												</svg>
											</button>
											{isAdmin && (
												<>
													<button
														type="button"
														className={`mock-icon-btn ${keyCountForCard > 0 ? 'active-key' : ''}`}
														onClick={() => openKeyModal(item)}
														title={t('mock.answerKeyBtn', undefined, lang)}
													>
														<KeySvg />
													</button>
													<button
														type="button"
														className="mock-icon-btn"
														onClick={() => openAdminModal(item)}
														title={t('mock.editBtn', undefined, lang)}
													>
														<svg viewBox="0 0 24 24" aria-hidden="true">
															<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
														</svg>
													</button>
													<button
														type="button"
														className="mock-icon-btn danger"
														onClick={() => deleteAdminTest(item)}
														title={t('mock.deleteBtn', undefined, lang)}
													>
														<svg viewBox="0 0 24 24" aria-hidden="true">
															<polyline points="3 6 5 6 21 6" />
															<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
															<path d="M10 11v6M14 11v6" />
															<path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
														</svg>
													</button>
												</>
											)}
										</div>
									</div>
									<h3 className="card-title" style={{ marginTop: 10 }}>
										{item.title}
									</h3>
									<div className="card-meta">
										<span>{item.meta}</span>
									</div>
								</div>

								<div className="card-actions">
									<button type="button" className="btn btn-outline" onClick={() => openPdfViewer(item)}>
										{!user && <LockSvg />}
										{t('mock.preview', undefined, lang)}
									</button>
									<button type="button" className="btn btn-primary" onClick={() => downloadPdf(item)}>
										{!user && <LockSvg />}
										{t('mock.download', undefined, lang)}
									</button>
								</div>
							</m.div>
						);
					})}
				</div>
			)}

			{/* Portaled Modals */}
			{typeof document !== 'undefined' &&
				createPortal(
					<MotionProvider>
						{/* PDF Viewer & Exam Mode Modal */}
						<AnimatePresence>
							{viewerTest && (
								<m.div
									className="modal-backdrop open"
									id="viewerModal"
									initial={{ opacity: 0 }}
									animate={{ opacity: 1 }}
									exit={{ opacity: 0 }}
									onClick={(e) => {
										if (e.target === e.currentTarget) setViewerTest(null);
									}}
								>
									<m.div
										className={`modal-box wide ${examMode ? 'exam-mode' : ''}`}
										initial={{ opacity: 0, scale: 0.98 }}
										animate={{ opacity: 1, scale: 1 }}
										exit={{ opacity: 0, scale: 0.98 }}
										transition={{ duration: 0.16 }}
									>
										<div className="modal-header">
											<h3>{viewerTest.title}</h3>
											<div className="viewer-header-actions">
												<button
													type="button"
													className={`btn btn-sm ${examMode ? 'btn-primary' : 'btn-outline'}`}
													onClick={() => setExamMode((v) => !v)}
												>
													{t('mock.examModeBtn', undefined, lang)}
												</button>
												<a href={viewerTest.pdfUrl.replace(/^\.\//, '/')} download className="btn btn-primary btn-sm">
													{t('mock.downloadPdf', undefined, lang)}
												</a>
												<button type="button" className="btn btn-outline btn-sm" onClick={() => setViewerTest(null)}>
													{t('mock.close', undefined, lang)}
												</button>
											</div>
										</div>

										<div className={`viewer-split-layout ${examMode ? 'exam-mode' : ''}`}>
											<div className="pdf-viewer-stage">
												<iframe src={viewerTest.pdfUrl.replace(/^\.\//, '/')} className="pdf-frame" title={viewerTest.title} />
											</div>

											{examMode && (
												<aside className="exam-companion-panel">
													<div className="exam-companion-section">
														<div className="exam-companion-head">
															<span className="exam-companion-label">{t('exam.timerTitle', undefined, lang)}</span>
															<span className="exam-timer-status">
																{examRunning ? t('practice.timerFocusing', undefined, lang) : t('practice.timerReady', undefined, lang)}
															</span>
														</div>
														<div className="exam-timer-display">{formatClock(examSecLeft)}</div>
														<div className="exam-timer-presets">
															{[60, 120, 180].map((mVal) => (
																<button
																	key={mVal}
																	type="button"
																	className={`preset-btn ${examMins === mVal ? 'active' : ''}`}
																	onClick={() => {
																		setExamMins(mVal);
																		setExamSecLeft(mVal * 60);
																		setExamRunning(false);
																	}}
																>
																	{mVal}m
																</button>
															))}
														</div>
														<div className="exam-timer-controls">
															<button type="button" className="btn btn-primary btn-sm" onClick={() => setExamRunning((r) => !r)}>
																{examRunning ? t('practice.timerPause', undefined, lang) : t('exam.startTimer', undefined, lang)}
															</button>
															<button
																type="button"
																className="btn btn-outline btn-sm"
																onClick={() => {
																	setExamRunning(false);
																	setExamSecLeft(examMins * 60);
																}}
															>
																{t('practice.timerReset', undefined, lang)}
															</button>
														</div>
													</div>

													<div className="exam-companion-section exam-sheet-section">
														<div className="exam-companion-head">
															<span className="exam-companion-label">{t('exam.sheetTitle', undefined, lang)}</span>
															<span className="badge">
																{Object.keys(examAnswers).length} / {examQCount}
															</span>
														</div>
														<div className="exam-sheet-toolbar">
															<select
																className="exam-count-select"
																value={examQCount}
																onChange={(e) => {
																	const cnt = Number(e.target.value);
																	setExamQCount(cnt);
																	setTotalVal(String(cnt));
																}}
															>
																{qCountOptions.map((c) => (
																	<option key={c} value={c}>
																		{c} Qs
																	</option>
																))}
															</select>
															<div style={{ display: 'flex', gap: 6 }}>
																<button
																	type="button"
																	className="btn btn-outline btn-sm"
																	onClick={() =>
																		exportAnswerSheet({
																			title: viewerTest.title,
																			count: examQCount,
																			letters: choiceLetters,
																			answers: examAnswers,
																			answerKey: viewerHasKey ? viewerKeyMap : undefined,
																			lang,
																			studentName: sheetName,
																			labels: {
																				name: t('exam.sheetName', undefined, lang),
																				date: t('exam.sheetDate', undefined, lang),
																				score: t('exam.sheetScore', undefined, lang),
																			},
																			legendLabels: {
																				correct: t('exam.legendCorrect', undefined, lang),
																				wrong: t('exam.legendWrong', undefined, lang),
																				key: t('exam.legendKey', undefined, lang),
																				unanswered: t('exam.legendBlank', undefined, lang),
																			},
																		})
																	}
																>
																	{t('exam.exportSheet', undefined, lang)}
																</button>
																<button
																	type="button"
																	className="btn btn-ghost btn-sm"
																	onClick={() => {
																		setExamAnswers({});
																		setShowGrading(false);
																		setScoreVal('');
																	}}
																>
																	{t('exam.clearSheet', undefined, lang)}
																</button>
															</div>
														</div>

														{viewerHasKey && (
															<div className="exam-grade-actions">
																<button
																	type="button"
																	className={`btn btn-sm ${showGrading ? 'btn-outline' : 'btn-primary'}`}
																	style={{ width: '100%' }}
																	onClick={handleToggleCheckAnswers}
																>
																	{t(showGrading ? 'exam.hideGrading' : 'exam.checkAnswers', undefined, lang)}
																</button>
																{showGrading && viewerGrading.hasKey && (
																	<div className="exam-grade-summary">
																		<span className="exam-grade-score">
																			{viewerGrading.correct} / {viewerGrading.gradedTotal} (
																			{Math.round((viewerGrading.correct / viewerGrading.gradedTotal) * 100)}%)
																		</span>
																		<div className="exam-grade-chips">
																			<span className="exam-grade-chip correct">
																				{t('exam.legendCorrect', undefined, lang)}: {viewerGrading.correct}
																			</span>
																			<span className="exam-grade-chip wrong">
																				{t('exam.legendWrong', undefined, lang)}: {viewerGrading.wrong}
																			</span>
																			<span className="exam-grade-chip blank">
																				{t('exam.legendBlank', undefined, lang)}: {viewerGrading.unanswered}
																			</span>
																		</div>
																	</div>
																)}
															</div>
														)}

														<input
															type="text"
															className="exam-name-input"
															value={sheetName}
															onChange={(e) => setSheetName(e.target.value)}
															placeholder={t('exam.sheetNamePh', undefined, lang)}
														/>
														<div className="exam-answer-grid">
															{Array.from({ length: examQCount }, (_, idx) => idx + 1).map((qNum) => {
																const qGrade = showGrading && viewerHasKey ? viewerGrading.perQuestion[qNum] : null;
																const selected = examAnswers[qNum];
																return (
																	<div
																		key={qNum}
																		className={`exam-answer-row ${
																			qGrade?.status === 'correct'
																				? 'row-correct'
																				: qGrade?.status === 'wrong'
																					? 'row-wrong'
																					: ''
																		}`}
																	>
																		<span className="exam-q-num">{qNum}.</span>
																		<div className="exam-bubbles">
																			{CANONICAL_CHOICES.map((canon, bIdx) => {
																				const displayLetter = choiceLetters[bIdx];
																				const isSelected = selected === canon;
																				let cls = 'exam-bubble';
																				if (qGrade && qGrade.correctChoice) {
																					if (isSelected && canon === qGrade.correctChoice) {
																						cls += ' correct';
																					} else if (isSelected && canon !== qGrade.correctChoice) {
																						cls += ' wrong';
																					} else if (!isSelected && canon === qGrade.correctChoice) {
																						cls += ' key-hint';
																					}
																				} else if (isSelected) {
																					cls += ' selected';
																				}
																				return (
																					<button
																						key={canon}
																						type="button"
																						className={cls}
																						onClick={() =>
																							setExamAnswers((prev) => {
																								const next = { ...prev };
																								if (next[qNum] === canon) delete next[qNum];
																								else next[qNum] = canon;
																								return next;
																							})
																						}
																					>
																						{displayLetter}
																					</button>
																				);
																			})}
																		</div>
																	</div>
																);
															})}
														</div>
													</div>

													<div className="exam-companion-section exam-log-section">
														<div className="exam-companion-head">
															<span className="exam-companion-label">{t('exam.logScoreTitle', undefined, lang)}</span>
														</div>
														<div className="exam-score-inputs">
															<input
																type="number"
																className="exam-score-input"
																value={scoreVal}
																onChange={(e) => setScoreVal(e.target.value)}
																placeholder={t('exam.scorePh', undefined, lang)}
															/>
															<span className="exam-score-sep">/</span>
															<input
																type="number"
																className="exam-score-input"
																value={totalVal}
																onChange={(e) => setTotalVal(e.target.value)}
																placeholder={t('exam.totalPh', undefined, lang)}
															/>
														</div>
														<button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={saveExamAttempt}>
															{t('exam.saveCompleteBtn', undefined, lang)}
														</button>
													</div>
												</aside>
											)}
										</div>
									</m.div>
								</m.div>
							)}
						</AnimatePresence>

						{/* Admin Answer Key Editor Modal */}
						<AnimatePresence>
							{keyModalTest && (
								<m.div
									className="modal-backdrop open"
									initial={{ opacity: 0 }}
									animate={{ opacity: 1 }}
									exit={{ opacity: 0 }}
									onClick={(e) => {
										if (e.target === e.currentTarget) setKeyModalTest(null);
									}}
								>
									<m.div className="modal-box admin-key-modal" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
										<div className="modal-header">
											<div style={{ minWidth: 0 }}>
												<h3 style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
													<span>{t('key.modalTitle', undefined, lang)}</span>
													<span className="badge badge-key">
														{t('key.keyedStat', { done: keyedDraftCount, total: keyCount }, lang)}
													</span>
												</h3>
												<div className="admin-key-subtitle">{keyModalTest.title}</div>
											</div>
											<button type="button" className="btn btn-ghost" onClick={() => setKeyModalTest(null)} aria-label="Close">
												<CloseSvg />
											</button>
										</div>

										<div className="admin-key-controls">
											<span className="admin-key-label">{t('key.countLabel', undefined, lang)}</span>
											<div className="admin-key-presets">
												{[20, 50, 100, 150].map((cnt) => (
													<button
														key={cnt}
														type="button"
														className={`preset-btn ${keyCount === cnt ? 'active' : ''}`}
														onClick={() => setKeyCount(cnt)}
													>
														{cnt}
													</button>
												))}
											</div>
											<input
												type="number"
												className="admin-key-count-input"
												min={1}
												max={200}
												value={keyCount}
												onChange={(e) => {
													const n = Math.max(1, Math.min(200, Math.round(Number(e.target.value) || 1)));
													setKeyCount(n);
												}}
											/>
										</div>

										<div className="admin-key-bulk">
											<label className="admin-key-label">{t('key.bulkLabel', undefined, lang)}</label>
											<div className="admin-key-bulk-row">
												<textarea
													rows={2}
													value={keyBulkText}
													onChange={(e) => setKeyBulkText(e.target.value)}
													placeholder={t('key.bulkPh', undefined, lang)}
												/>
												<button type="button" className="btn btn-outline btn-sm" onClick={applyBulkKey}>
													{t('key.applyBulk', undefined, lang)}
												</button>
											</div>
										</div>

										<div className="admin-key-grid">
											{Array.from({ length: keyCount }, (_, i) => i + 1).map((qNum) => (
												<div key={qNum} className="admin-key-row">
													<span className="exam-q-num">{qNum}.</span>
													<div className="exam-bubbles">
														{CANONICAL_CHOICES.map((canon, bIdx) => {
															const active = keyDraft[qNum] === canon;
															return (
																<button
																	key={canon}
																	type="button"
																	className={`exam-bubble ${active ? 'correct' : ''}`}
																	onClick={() =>
																		setKeyDraft((prev) => {
																			const next = { ...prev };
																			if (next[qNum] === canon) delete next[qNum];
																			else next[qNum] = canon;
																			return next;
																		})
																	}
																>
																	{choiceLetters[bIdx]}
																</button>
															);
														})}
													</div>
												</div>
											))}
										</div>

										<div className="modal-actions admin-key-footer">
											<button
												type="button"
												className="btn btn-ghost"
												onClick={() => {
													setKeyDraft({});
													setKeyBulkText('');
												}}
											>
												{t('key.clearAll', undefined, lang)}
											</button>
											<div style={{ display: 'flex', gap: 8 }}>
												<button type="button" className="btn btn-outline" onClick={() => setKeyModalTest(null)}>
													{t('mock.cancel', undefined, lang)}
												</button>
												<button type="button" className="btn btn-primary" disabled={keySaving} onClick={saveKeyModal}>
													{t('key.saveBtn', undefined, lang)}
												</button>
											</div>
										</div>
									</m.div>
								</m.div>
							)}
						</AnimatePresence>

						{/* Admin Add/Edit Modal */}
						<AnimatePresence>
							{adminModalOpen && (
								<m.div
									className="modal-backdrop open"
									initial={{ opacity: 0 }}
									animate={{ opacity: 1 }}
									exit={{ opacity: 0 }}
									onClick={(e) => {
										if (e.target === e.currentTarget) setAdminModalOpen(false);
									}}
								>
									<m.div className="modal-box" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
										<div className="modal-header">
											<h3>{editTestId ? t('mock.modalEditTitle', undefined, lang) : t('mock.modalAddTitle', undefined, lang)}</h3>
											<button type="button" className="btn btn-ghost" onClick={() => setAdminModalOpen(false)} aria-label="Close">
												<CloseSvg />
											</button>
										</div>
										<form onSubmit={saveAdminTest}>
											<div className="form-group">
												<label>{t('mock.fieldTitle', undefined, lang)}</label>
												<input type="text" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} required />
											</div>
											<div className="form-group">
												<label>{t('mock.fieldSubject', undefined, lang)}</label>
												<select value={formSubject} onChange={(e) => setFormSubject(e.target.value)}>
													{SUBJECTS.filter((s) => s !== 'All').map((s) => (
														<option key={s} value={s}>
															{t(`subject.${s}`, undefined, lang)}
														</option>
													))}
												</select>
											</div>
											<div className="form-group">
												<label>{t('mock.fieldMeta', undefined, lang)}</label>
												<input type="text" value={formMeta} onChange={(e) => setFormMeta(e.target.value)} required />
											</div>
											<div className="form-group">
												<label>{t('mock.fieldUrl', undefined, lang)}</label>
												<input type="text" value={formPdfUrl} onChange={(e) => setFormPdfUrl(e.target.value)} required />
											</div>
											<div className="modal-actions">
												<button type="button" className="btn btn-outline" onClick={() => setAdminModalOpen(false)}>
													{t('mock.cancel', undefined, lang)}
												</button>
												<button type="submit" className="btn btn-primary">
													{t('mock.save', undefined, lang)}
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
