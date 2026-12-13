import { useEffect, useState } from 'react';
import { m } from 'motion/react';
import { MotionProvider } from './MotionPrimitives';
import { t, type Lang } from '../../lib/i18n';
import {
	computeStreak,
	getActiveLang,
	getStoredUser,
	getStudyProgress,
	openAccountModalEvent,
	openAuthModalEvent,
	type PublicUser,
	type StudyProgressState,
} from '../../lib/store';

export default function HomeProgressIsland() {
	const [user, setUser] = useState<PublicUser | null>(null);
	const [lang, setLang] = useState<Lang>('en');
	const [progress, setProgress] = useState<StudyProgressState | null>(null);

	useEffect(() => {
		setUser(getStoredUser());
		setLang(getActiveLang());
		setProgress(getStudyProgress());

		const onUser = (e: Event) => setUser((e as CustomEvent<PublicUser | null>).detail);
		const onLang = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
		const onProgress = (e: Event) => setProgress((e as CustomEvent<StudyProgressState>).detail);
		window.addEventListener('astrebar:user', onUser);
		window.addEventListener('astrebar:lang', onLang);
		window.addEventListener('astrebar:progress', onProgress);
		return () => {
			window.removeEventListener('astrebar:user', onUser);
			window.removeEventListener('astrebar:lang', onLang);
			window.removeEventListener('astrebar:progress', onProgress);
		};
	}, []);

	if (!progress) return null;
	const mocksDone = Object.keys(progress.completedMocks || {}).length;
	const focusMins = (progress.focusSessions || []).reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
	const streak = computeStreak(progress.studyDates || []);
	const mistakes = (progress.mistakes || []).length;
	const hasAnyActivity = Boolean(user) || mocksDone > 0 || focusMins > 0 || mistakes > 0;
	if (!hasAnyActivity) return null;

	return (
		<MotionProvider>
			<m.section
				className="study-dashboard-section"
				initial={{ opacity: 0, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
			>
				<div className="main-container" style={{ paddingTop: 32, paddingBottom: 0 }}>
					<div className="study-dash-header">
						<div>
							<h2 className="study-dash-title">{t('dash.title', undefined, lang)}</h2>
							<p className="study-dash-sub">{t('dash.subtitle', undefined, lang)}</p>
						</div>
						<button
							type="button"
							className="btn btn-outline btn-sm"
							onClick={() => (user ? openAccountModalEvent('progress') : openAuthModalEvent(false))}
						>
							{t('dash.viewDetails', undefined, lang)}
						</button>
					</div>
					<div className="about-stats-grid study-dash-grid">
						<a href="/mock-test" className="about-stat-card study-stat-link">
							<div className="about-stat-value">{mocksDone} / 75</div>
							<div className="about-stat-label">{t('dash.mocksCompleted', undefined, lang)}</div>
						</a>
						<a href="/practice" className="about-stat-card study-stat-link">
							<div className="about-stat-value">{focusMins}m</div>
							<div className="about-stat-label">{t('dash.focusTime', undefined, lang)}</div>
						</a>
						<div className="about-stat-card">
							<div className="about-stat-value">{streak}d</div>
							<div className="about-stat-label">{t('dash.studyStreak', undefined, lang)}</div>
						</div>
						<a href="/practice#mistakes" className="about-stat-card study-stat-link">
							<div className="about-stat-value">{mistakes}</div>
							<div className="about-stat-label">{t('dash.mistakesReview', undefined, lang)}</div>
						</a>
					</div>
				</div>
			</m.section>
		</MotionProvider>
	);
}
