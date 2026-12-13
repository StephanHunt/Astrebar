import { useEffect, useMemo, useState } from 'react';
import { m } from 'motion/react';
import { MotionProvider } from './MotionPrimitives';
import { BRANCH_RESOURCE_DATA, type ServiceBranch } from '../../lib/resource-data';
import { t, type Lang } from '../../lib/i18n';
import {
	getActiveLang,
	getStoredUser,
	getStudyProgress,
	recordTodayDate,
	saveStudyProgress,
	type PublicUser,
	type StudyProgressState,
} from '../../lib/store';

const BRANCH_LIST: Array<{ id: ServiceBranch; icon: string }> = [
	{ id: 'police', icon: '/badges/police.webp' },
	{ id: 'army', icon: '/badges/army.webp' },
	{ id: 'navy', icon: '/badges/navy.webp' },
	{ id: 'airforce', icon: '/badges/airforce.webp' },
];

function scoreLowerIsBetter(val: number, fullVal: number, minVal: number): number | null {
	if (!Number.isFinite(val) || val <= 0) return null;
	if (val <= fullVal) return 100;
	if (val >= minVal) return 0;
	return Math.round(((minVal - val) / (minVal - fullVal)) * 100);
}

function scoreHigherIsBetter(val: number, fullVal: number, minVal: number): number | null {
	if (!Number.isFinite(val) || val < 0) return null;
	if (val >= fullVal) return 100;
	if (val <= minVal) return 0;
	return Math.round(((val - minVal) / (fullVal - minVal)) * 100);
}

export default function ResourceHubIsland() {
	const [lang, setLang] = useState<Lang>('en');
	const [branch, setBranch] = useState<ServiceBranch>('police');
	const [progress, setProgress] = useState<StudyProgressState>(() => getStudyProgress());
	const [gender, setGender] = useState<'male' | 'female'>('male');

	const [run1000, setRun1000] = useState('');
	const [sprint50, setSprint50] = useState('');
	const [broadJump, setBroadJump] = useState('');
	const [swimPass, setSwimPass] = useState<'pass' | 'fail'>('pass');
	const [pullups, setPullups] = useState('');
	const [situps, setSitups] = useState('');
	const [pushups, setPushups] = useState('');
	const [swim50, setSwim50] = useState('');

	useEffect(() => {
		setLang(getActiveLang());
		setProgress(getStudyProgress());
		const u = getStoredUser();
		if (u?.service_branch && u.service_branch in BRANCH_RESOURCE_DATA) {
			setBranch(u.service_branch as ServiceBranch);
		}
		const onLang = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
		const onUser = (e: Event) => {
			const usr = (e as CustomEvent<PublicUser | null>).detail;
			if (usr?.service_branch && usr.service_branch in BRANCH_RESOURCE_DATA) {
				setBranch(usr.service_branch as ServiceBranch);
			}
		};
		const onProgress = (e: Event) => setProgress((e as CustomEvent<StudyProgressState>).detail);
		window.addEventListener('astrebar:lang', onLang);
		window.addEventListener('astrebar:user', onUser);
		window.addEventListener('astrebar:progress', onProgress);
		return () => {
			window.removeEventListener('astrebar:lang', onLang);
			window.removeEventListener('astrebar:user', onUser);
			window.removeEventListener('astrebar:progress', onProgress);
		};
	}, []);

	const cfg = BRANCH_RESOURCE_DATA[branch];
	const loc = cfg[lang] || cfg.en;
	const targetDateStr = progress.examDates?.[branch] || cfg.defaultDate;
	const daysLeft = Math.max(
		0,
		Math.ceil((new Date(`${targetDateStr}T08:00:00`).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
	);

	const branchChecks = progress.checklistByBranch?.[branch] || {};
	const checkedCount = loc.checklist.filter((c) => Boolean(branchChecks[c.key])).length;

	const toggleCheck = (key: string) => {
		const nextBranchMap = { ...branchChecks, [key]: !branchChecks[key] };
		const next = recordTodayDate({
			...progress,
			checklistByBranch: { ...progress.checklistByBranch, [branch]: nextBranchMap },
		});
		setProgress(next);
		saveStudyProgress(next);
	};

	const updateDate = (dateStr: string) => {
		if (!dateStr) return;
		const next = { ...progress, examDates: { ...progress.examDates, [branch]: dateStr } };
		setProgress(next);
		saveStudyProgress(next);
	};

	const fitnessResult = useMemo(() => {
		const rows: Array<{ label: string; score: number }> = [];
		if (branch === 'police') {
			const isFemale = gender === 'female';
			const sRun = scoreLowerIsBetter(parseFloat(run1000), isFemale ? 315 : 255, isFemale ? 420 : 345);
			const sSprint = scoreLowerIsBetter(parseFloat(sprint50), isFemale ? 8.5 : 7.2, isFemale ? 11.5 : 9.8);
			const sJump = scoreHigherIsBetter(parseFloat(broadJump), isFemale ? 185 : 230, isFemale ? 120 : 155);
			if (sRun !== null) rows.push({ label: t('fit.run1000', undefined, lang), score: sRun });
			if (sSprint !== null) rows.push({ label: t('fit.sprint50', undefined, lang), score: sSprint });
			if (sJump !== null) rows.push({ label: t('fit.broadJump', undefined, lang), score: sJump });
			const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length) : null;
			const swimFailed = swimPass === 'fail';
			return { rows, score: avg === null ? null : swimFailed ? 0 : avg, swimFailed };
		} else {
			const sRun = scoreLowerIsBetter(parseFloat(run1000), 215, 315);
			const sPull = scoreHigherIsBetter(parseFloat(pullups), 16, 2);
			const sSit = scoreHigherIsBetter(parseFloat(situps), 65, 25);
			const sPush = scoreHigherIsBetter(parseFloat(pushups), 60, 20);
			const sSwim = scoreLowerIsBetter(parseFloat(swim50), 42, 95);
			if (sRun !== null) rows.push({ label: t('fit.run1000', undefined, lang), score: sRun });
			if (sPull !== null) rows.push({ label: t('fit.pullups', undefined, lang), score: sPull });
			if (sSit !== null) rows.push({ label: t('fit.situps', undefined, lang), score: sSit });
			if (sPush !== null) rows.push({ label: t('fit.pushups', undefined, lang), score: sPush });
			if (sSwim !== null) rows.push({ label: t('fit.swim50', undefined, lang), score: sSwim });
			const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length) : null;
			return { rows, score: avg, swimFailed: false };
		}
	}, [branch, gender, run1000, sprint50, broadJump, swimPass, pullups, situps, pushups, swim50, lang]);

	return (
		<MotionProvider>
			<div className="page-header">
				<div>
					<div className="page-icon">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
							<path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
						</svg>
					</div>
					<h1 className="page-title" dangerouslySetInnerHTML={{ __html: t('resource.title', undefined, lang) }} />
					<p className="page-subtitle">{t('resource.subtitle', undefined, lang)}</p>
				</div>
			</div>

			{/* Branch Switcher */}
			<div className="branch-switcher-bar" role="tablist">
				{BRANCH_LIST.map((b) => (
					<button
						key={b.id}
						type="button"
						className={`branch-tab-btn ${branch === b.id ? 'active' : ''}`}
						onClick={() => setBranch(b.id)}
					>
						<img src={b.icon} alt="" className="branch-tab-icon" decoding="async" />
						<span>{t(`badge.${b.id}`, undefined, lang)}</span>
					</button>
				))}
			</div>

			{/* Exam Countdown */}
			<m.div
				key={`countdown-${branch}`}
				className="card countdown-card"
				initial={{ opacity: 0, y: 6 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.2 }}
			>
				<div className="countdown-left">
					<div className="badge-row">
						<span className="badge badge-pdf">{t('resource.countdownBadge', undefined, lang)}</span>
						<span className="badge">{t(`badge.${branch}`, undefined, lang)}</span>
					</div>
					<h2 className="card-title">{loc.examTitle}</h2>
					<p className="card-desc" style={{ marginBottom: 0 }}>
						{loc.examNote}
					</p>
				</div>
				<div className="countdown-right">
					<div className="countdown-number-box">
						<span className="countdown-days">{Number.isFinite(daysLeft) ? daysLeft : '--'}</span>
						<span className="countdown-unit">{t('resource.daysLeft', undefined, lang)}</span>
					</div>
					<label className="countdown-date-picker">
						<span>{t('resource.targetDateLabel', undefined, lang)}</span>
						<input type="date" value={targetDateStr} onChange={(e) => updateDate(e.target.value)} />
					</label>
				</div>
			</m.div>

			{/* Resource Grid — exact .formula-row and .checklist-item classes */}
			<div className="resource-grid">
				<div className="card">
					<div>
						<div className="badge-row">
							<span className="badge">{t('resource.badgeRoadmap', undefined, lang)}</span>
							<span className="badge badge-pdf">
								{t('resource.progressDone', { done: checkedCount, total: loc.checklist.length }, lang)}
							</span>
						</div>
						<h2 className="card-title">{loc.checklistTitle}</h2>
						<p className="card-desc">{loc.checklistDesc}</p>
						<div>
							{loc.checklist.map((item) => {
								const done = Boolean(branchChecks[item.key]);
								return (
									<label key={item.key} className={`checklist-item ${done ? 'done' : ''}`}>
										<input type="checkbox" checked={done} onChange={() => toggleCheck(item.key)} />
										<span dangerouslySetInnerHTML={{ __html: item.html }} />
									</label>
								);
							})}
						</div>
					</div>
				</div>

				<div className="card">
					<div>
						<div className="badge-row">
							<span className="badge">{t('resource.badgeCheat', undefined, lang)}</span>
							<span className="badge">{t('resource.badgeHighYield', undefined, lang)}</span>
						</div>
						<h2 className="card-title">{t('resource.card2Title', undefined, lang)}</h2>
						<p className="card-desc">{t('resource.card2Desc', undefined, lang)}</p>
						<div>
							{loc.formulas.map((f, i) => (
								<div key={i} className="formula-row">
									<span className="formula-tag">{f.tag}</span>
									<span dangerouslySetInnerHTML={{ __html: f.val }} />
								</div>
							))}
						</div>
					</div>
				</div>

				<div className="card fitness-calc-card">
					<div>
						<div className="badge-row">
							<span className="badge">{t('resource.badgeStage2', undefined, lang)}</span>
							<span className="badge badge-pdf">{t('resource.fitnessCalcBadge', undefined, lang)}</span>
						</div>
						<div className="fitness-calc-head">
							<div>
								<h2 className="card-title">{t('resource.fitnessTitle', undefined, lang)}</h2>
								<p className="card-desc" style={{ marginBottom: 10 }}>
									{loc.fitnessHint}
								</p>
							</div>
							<div className={`fitness-gender-toggle ${branch !== 'police' ? 'btn-slot-hidden' : ''}`}>
								<button type="button" className={`pill ${gender === 'male' ? 'active' : ''}`} onClick={() => setGender('male')}>
									{t('resource.male', undefined, lang)}
								</button>
								<button type="button" className={`pill ${gender === 'female' ? 'active' : ''}`} onClick={() => setGender('female')}>
									{t('resource.female', undefined, lang)}
								</button>
							</div>
						</div>

						<div className="fitness-inputs-grid">
							<div className="fitness-field">
								<label>{t('fit.run1000', undefined, lang)}</label>
								<input type="number" value={run1000} onChange={(e) => setRun1000(e.target.value)} placeholder={branch === 'police' ? '255' : '225'} />
								<span className="fitness-unit">{t('fit.unitSec', undefined, lang)}</span>
							</div>

							{branch === 'police' ? (
								<>
									<div className="fitness-field">
										<label>{t('fit.sprint50', undefined, lang)}</label>
										<input type="number" step="0.1" value={sprint50} onChange={(e) => setSprint50(e.target.value)} placeholder="7.2" />
										<span className="fitness-unit">{t('fit.unitSec', undefined, lang)}</span>
									</div>
									<div className="fitness-field">
										<label>{t('fit.broadJump', undefined, lang)}</label>
										<input type="number" value={broadJump} onChange={(e) => setBroadJump(e.target.value)} placeholder="220" />
										<span className="fitness-unit">{t('fit.unitCm', undefined, lang)}</span>
									</div>
									<div className="fitness-field">
										<label>{t('fit.swim25', undefined, lang)}</label>
										<select value={swimPass} onChange={(e) => setSwimPass(e.target.value as 'pass' | 'fail')}>
											<option value="pass">{t('fit.pass', undefined, lang)}</option>
											<option value="fail">{t('fit.fail', undefined, lang)}</option>
										</select>
									</div>
								</>
							) : (
								<>
									<div className="fitness-field">
										<label>{t('fit.pullups', undefined, lang)}</label>
										<input type="number" value={pullups} onChange={(e) => setPullups(e.target.value)} placeholder="12" />
										<span className="fitness-unit">{t('fit.unitReps', undefined, lang)}</span>
									</div>
									<div className="fitness-field">
										<label>{t('fit.situps', undefined, lang)}</label>
										<input type="number" value={situps} onChange={(e) => setSitups(e.target.value)} placeholder="55" />
										<span className="fitness-unit">{t('fit.unitReps', undefined, lang)}</span>
									</div>
									<div className="fitness-field">
										<label>{t('fit.pushups', undefined, lang)}</label>
										<input type="number" value={pushups} onChange={(e) => setPushups(e.target.value)} placeholder="50" />
										<span className="fitness-unit">{t('fit.unitReps', undefined, lang)}</span>
									</div>
									<div className="fitness-field">
										<label>{t('fit.swim50', undefined, lang)}</label>
										<input type="number" value={swim50} onChange={(e) => setSwim50(e.target.value)} placeholder="45" />
										<span className="fitness-unit">{t('fit.unitSec', undefined, lang)}</span>
									</div>
								</>
							)}
						</div>

						<div className="fitness-result-bar">
							<div className="fitness-result-score">
								<span className="fitness-score-label">{t('resource.estimatedScore', undefined, lang)}</span>
								<strong>{fitnessResult.score !== null ? `${fitnessResult.score} / 100` : '— / 100'}</strong>
							</div>
							<span
								className={`badge ${
									fitnessResult.score === null
										? ''
										: fitnessResult.swimFailed || fitnessResult.score < 60
											? 'badge-danger-soft'
											: fitnessResult.score >= 80
												? 'badge-success'
												: 'badge-pdf'
								}`}
							>
								{fitnessResult.score === null
									? t('fit.enterValues', undefined, lang)
									: fitnessResult.swimFailed
										? t('fit.swimFailVerdict', undefined, lang)
										: fitnessResult.score >= 80
											? t('fit.verdictStrong', undefined, lang)
											: fitnessResult.score >= 60
												? t('fit.verdictPass', undefined, lang)
												: t('fit.verdictTrain', undefined, lang)}
							</span>
						</div>

						<div className="fitness-breakdown">
							{fitnessResult.rows.map((r) => (
								<div key={r.label} className="fitness-break-row">
									<span>{r.label}</span>
									<div className="fitness-break-bar">
										<m.div initial={{ width: 0 }} animate={{ width: `${r.score}%` }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} />
									</div>
									<strong>{r.score}%</strong>
								</div>
							))}
						</div>
					</div>
				</div>

				<div className="card">
					<div>
						<div className="badge-row">
							<span className="badge">{t('resource.badgeStage2', undefined, lang)}</span>
							<span className="badge">{t('resource.badgePhysical', undefined, lang)}</span>
						</div>
						<h2 className="card-title">{t('resource.card3Title', undefined, lang)}</h2>
						<p className="card-desc">{t('resource.card3Desc', undefined, lang)}</p>
						<div>
							{loc.standards.map((s, i) => (
								<div key={i} className="formula-row">
									<span className="formula-tag">{s.tag}</span>
									<span>{s.val}</span>
								</div>
							))}
						</div>
					</div>
					<div className="card-actions">
						<a href="/mock-test" className="btn btn-outline">
							{t('resource.practicePdfsBtn', undefined, lang)}
						</a>
					</div>
				</div>
			</div>
		</MotionProvider>
	);
}
