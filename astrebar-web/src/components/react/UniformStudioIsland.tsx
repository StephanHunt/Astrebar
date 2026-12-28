import { useEffect, useRef, useState } from 'react';
import { t, type Lang } from '../../lib/i18n';
import { emitToast, getActiveLang, getStoredTheme, getStoredUser, type PublicUser, type ThemeMode } from '../../lib/store';
import {
	MANNEQUIN_FINISH_SWATCHES,
	UNIFORM_BRANCHES,
	UNIFORM_BRANCH_ORDER,
	UNIFORM_HOTSPOTS,
	type CameraPresetId,
	type LightingPresetId,
	type MannequinFinishId,
	type UniformBranchId,
	type UniformConfig,
	type UniformModelStatus,
	type UniformStyleId,
} from '../../lib/uniform-presets';
import type { UniformStudioEngine } from '../../lib/uniform-scene';

function resolveIsDark(mode: ThemeMode): boolean {
	if (typeof window === 'undefined') return false;
	return mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

function getInitialBranch(user: PublicUser | null): UniformBranchId {
	const b = user?.service_branch;
	if (b === 'army' || b === 'navy' || b === 'airforce' || b === 'police') return b;
	return 'prep';
}

function getInitialNameplate(user: PublicUser | null): string {
	const raw = (user?.full_name || '').trim();
	return raw ? raw.slice(0, 22) : 'ASTREBAR';
}

export default function UniformStudioIsland() {
	const [lang, setLang] = useState<Lang>('en');
	const [isDark, setIsDark] = useState(false);
	const [webglError, setWebglError] = useState(false);
	const [customModelActive, setCustomModelActive] = useState(false);
	const [modelStatus, setModelStatus] = useState<UniformModelStatus>({ state: 'mannequin' });
	const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
	const [config, setConfig] = useState<UniformConfig>({
		branch: 'prep',
		style: 'service',
		year: 1,
		showCap: true,
		showSash: false,
		showHotspots: true,
		nameplateText: 'ASTREBAR',
		mannequinFinish: 'obsidian',
		lighting: 'softbox',
		cameraPreset: 'full',
		autoRotate: false,
	});

	const stageHostRef = useRef<HTMLDivElement>(null);
	const engineRef = useRef<UniformStudioEngine | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const hotspotElsRef = useRef<Record<string, HTMLButtonElement | null>>({});
	const configRef = useRef(config);
	configRef.current = config;

	// Hydrate user/lang/theme once on client mount
	useEffect(() => {
		const initialUser = getStoredUser();
		const initialLang = getActiveLang();
		const initialDark = resolveIsDark(getStoredTheme());
		setLang(initialLang);
		setIsDark(initialDark);
		setConfig((prev) => ({
			...prev,
			branch: getInitialBranch(initialUser),
			nameplateText: getInitialNameplate(initialUser),
		}));

		const onLang = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
		const onTheme = (e: Event) => {
			const nextDark = resolveIsDark((e as CustomEvent<ThemeMode>).detail);
			setIsDark(nextDark);
			engineRef.current?.applyTheme(nextDark);
		};
		const mqDark = window.matchMedia('(prefers-color-scheme: dark)');
		const onSysDark = () => {
			if (getStoredTheme() === 'system') {
				setIsDark(mqDark.matches);
				engineRef.current?.applyTheme(mqDark.matches);
			}
		};

		window.addEventListener('astrebar:lang', onLang);
		window.addEventListener('astrebar:theme', onTheme);
		if (mqDark.addEventListener) mqDark.addEventListener('change', onSysDark);
		else mqDark.addListener(onSysDark);

		return () => {
			window.removeEventListener('astrebar:lang', onLang);
			window.removeEventListener('astrebar:theme', onTheme);
			if (mqDark.removeEventListener) mqDark.removeEventListener('change', onSysDark);
			else mqDark.removeListener(onSysDark);
		};
	}, []);

	// Mount Three.js engine STRICTLY on client via dynamic import (0 bytes in Worker SSR bundle)
	useEffect(() => {
		const host = stageHostRef.current;
		if (!host) return;
		let cancelled = false;

		(async () => {
			try {
				const testCanvas = document.createElement('canvas');
				const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
				if (!gl) {
					setWebglError(true);
					return;
				}
				const mod = await import('../../lib/uniform-scene');
				if (cancelled || !stageHostRef.current) return;

				const engine = new mod.UniformStudioEngine(
					stageHostRef.current,
					configRef.current,
					resolveIsDark(getStoredTheme()),
					{
						onHotspotPositions: (positions) => {
							for (const hs of UNIFORM_HOTSPOTS) {
								const el = hotspotElsRef.current[hs.id];
								const pos = positions[hs.id];
								if (!el || !pos) continue;
								el.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
								el.style.opacity = pos.visible ? '1' : '0';
								el.style.pointerEvents = pos.visible ? 'auto' : 'none';
							}
						},
						onUserInteract: () => {
							setConfig((prev) => (prev.autoRotate ? { ...prev, autoRotate: false } : prev));
						},
						onCustomModelChange: (active) => {
							setCustomModelActive(active);
							if (active) setActiveHotspotId(null);
						},
						onModelStatus: (st) => {
							setModelStatus(st);
							if (st.state === 'ready') setActiveHotspotId(null);
							if (st.state === 'error') {
								emitToast(t('uniform.modelFallbackError', undefined, getActiveLang()), 'error');
							}
						},
					},
				);
				engineRef.current = engine;
			} catch {
				if (!cancelled) setWebglError(true);
			}
		})();

		const disposeNow = () => {
			engineRef.current?.dispose();
			engineRef.current = null;
		};
		document.addEventListener('astro:before-swap', disposeNow);

		return () => {
			cancelled = true;
			document.removeEventListener('astro:before-swap', disposeNow);
			disposeNow();
		};
	}, []);

	// Push reactive config updates to Three.js engine
	useEffect(() => {
		engineRef.current?.applyConfig(config, true);
	}, [config]);

	const updateConfig = <K extends keyof UniformConfig>(key: K, value: UniformConfig[K]) => {
		setConfig((prev) => ({ ...prev, [key]: value }));
	};

	const selectStyle = (style: UniformStyleId) => {
		setConfig((prev) => ({
			...prev,
			style,
			showSash: style === 'ceremonial' ? true : prev.showSash,
		}));
	};

	const selectCamera = (preset: CameraPresetId) => {
		setConfig((prev) => ({ ...prev, cameraPreset: preset, autoRotate: false }));
		engineRef.current?.setCameraPreset(preset);
	};

	const handleResetView = () => {
		setActiveHotspotId(null);
		setConfig((prev) => ({ ...prev, cameraPreset: 'full', autoRotate: false }));
		engineRef.current?.setCameraPreset('full');
	};

	const handleHotspotClick = (id: string, camPreset: CameraPresetId) => {
		if (activeHotspotId === id) {
			setActiveHotspotId(null);
			return;
		}
		setActiveHotspotId(id);
		selectCamera(camPreset);
	};

	const handleSnapshot = () => {
		if (!engineRef.current) return;
		const branchLabel = t(UNIFORM_BRANCHES[config.branch].labelKey, undefined, lang);
		const styleKey =
			config.style === 'white'
				? 'uniform.styleWhite'
				: config.style === 'ceremonial'
					? 'uniform.styleCeremonial'
					: 'uniform.styleService';
		const styleLabel = t(styleKey, undefined, lang);
		const dataUrl = engineRef.current.captureSnapshot(branchLabel, styleLabel, config.nameplateText);
		const a = document.createElement('a');
		a.href = dataUrl;
		a.download = `astrebar-uniform-${config.branch}-${config.style}.png`;
		a.click();
		emitToast(t('uniform.snapshotDone', undefined, lang), 'success');
	};

	const handleGlbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		e.target.value = '';
		if (!file || !engineRef.current) return;
		const objectUrl = URL.createObjectURL(file);
		try {
			await engineRef.current.loadCustomGlb(objectUrl);
			emitToast(t('uniform.glbLoaded', { name: file.name }, lang), 'success');
		} catch {
			emitToast(t('uniform.glbError', undefined, lang), 'error');
		} finally {
			URL.revokeObjectURL(objectUrl);
		}
	};

	const activeBranch = UNIFORM_BRANCHES[config.branch];
	const activeHotspot = UNIFORM_HOTSPOTS.find((h) => h.id === activeHotspotId) || null;
	const manifestReady = !customModelActive && modelStatus.state === 'ready';
	const externalModelActive = customModelActive || manifestReady;
	const capToggleDisabled = customModelActive || (manifestReady && !modelStatus.hasCap);
	const styleLabelKey =
		config.style === 'white'
			? 'uniform.styleWhite'
			: config.style === 'ceremonial'
				? 'uniform.styleCeremonial'
				: 'uniform.styleService';

	return (
		<main className="main-container uniform-page-container">
			<div className="uniform-page-header">
				<div>
					<div className="uniform-eyebrow">{t('uniform.eyebrow', undefined, lang)}</div>
					<h1 className="page-title uniform-page-title" dangerouslySetInnerHTML={{ __html: t('uniform.title', undefined, lang) }} />
					<p className="page-subtitle">{t('uniform.subtitle', undefined, lang)}</p>
				</div>
			</div>

			<div className="uniform-studio-shell">
				{/* Left / Primary 3D Studio Stage */}
				<section className={`uniform-stage-card ${isDark ? 'is-dark' : 'is-light'}`} aria-label="3D Uniform Studio">
					{/* Top Floating HUD */}
					<div className="uniform-hud-top">
						<div className="uniform-stage-pill">
							{activeBranch.badgeSrc ? (
								<img src={activeBranch.badgeSrc} alt="" className="uniform-stage-emblem" />
							) : (
								<span className="uniform-stage-dot" style={{ background: activeBranch.accentColor }} />
							)}
							<span className="uniform-stage-branch">{t(activeBranch.labelKey, undefined, lang)}</span>
							<span className="uniform-stage-sep">/</span>
							<span className="uniform-stage-style">{t(styleLabelKey, undefined, lang)}</span>
							{manifestReady && (
								<span className="uniform-model-badge">{t('uniform.modelReadyBadge', undefined, lang)}</span>
							)}
						</div>

						<div className="uniform-hud-actions">
							<input
								ref={fileInputRef}
								type="file"
								accept=".glb,.gltf"
								style={{ display: 'none' }}
								onChange={handleGlbUpload}
							/>
							{customModelActive ? (
								<button
									type="button"
									className="uniform-hud-btn"
									onClick={() => engineRef.current?.clearCustomGlb()}
								>
									{t('uniform.resetMannequin', undefined, lang)}
								</button>
							) : (
								<button
									type="button"
									className="uniform-hud-btn"
									onClick={() => fileInputRef.current?.click()}
									title={t('uniform.loadGlb', undefined, lang)}
								>
									<svg viewBox="0 0 24 24" aria-hidden="true">
										<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
										<polyline points="17 8 12 3 7 8" />
										<line x1="12" y1="3" x2="12" y2="15" />
									</svg>
									<span>{t('uniform.loadGlb', undefined, lang)}</span>
								</button>
							)}
							<button
								type="button"
								className="uniform-hud-btn primary"
								onClick={handleSnapshot}
								disabled={webglError}
							>
								<svg viewBox="0 0 24 24" aria-hidden="true">
									<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
									<circle cx="12" cy="13" r="4" />
								</svg>
								<span>{t('uniform.snapshot', undefined, lang)}</span>
							</button>
						</div>
					</div>

					{/* 3D Canvas Viewport */}
					<div className="uniform-canvas-wrap">
						{webglError ? (
							<div className="uniform-webgl-fallback">
								<p>{t('uniform.webglFallback', undefined, lang)}</p>
							</div>
						) : (
							<>
								<div ref={stageHostRef} className="uniform-canvas-host" />
								{config.showHotspots && !externalModelActive && (
									<div className="uniform-hotspots-layer" aria-hidden="false">
										{UNIFORM_HOTSPOTS.map((hs, idx) => (
											<button
												key={hs.id}
												ref={(el) => {
													hotspotElsRef.current[hs.id] = el;
												}}
												type="button"
												className={`uniform-hotspot-pin ${activeHotspotId === hs.id ? 'active' : ''}`}
												onClick={() => handleHotspotClick(hs.id, hs.cameraPreset)}
												aria-label={t(hs.titleKey, undefined, lang)}
											>
												<span>{idx + 1}</span>
											</button>
										))}
									</div>
								)}
							</>
						)}

						{/* Per-Uniform GLB Loading Progress Pill */}
						{!webglError && modelStatus.state === 'loading' && (
							<div className="uniform-model-loader" role="status" aria-live="polite">
								<span>
									{modelStatus.progress > 0
										? t('uniform.modelLoading', { pct: modelStatus.progress }, lang)
										: t('uniform.modelLoadingIndet', undefined, lang)}
								</span>
								<div className="uniform-model-loader-bar">
									<div
										className={`uniform-model-loader-fill ${modelStatus.progress === 0 ? 'indeterminate' : ''}`}
										style={modelStatus.progress > 0 ? { width: `${modelStatus.progress}%` } : undefined}
									/>
								</div>
							</div>
						)}

						{/* Subtle Drag Hint */}
						{!webglError && modelStatus.state !== 'loading' && (
							<div className="uniform-drag-hint">{t('uniform.dragHint', undefined, lang)}</div>
						)}

						{/* Optional Model Credit / Attribution */}
						{!webglError && manifestReady && modelStatus.credit && (
							<div className="uniform-model-credit">
								{t('uniform.modelCredit', { credit: modelStatus.credit }, lang)}
							</div>
						)}

						{/* Active Hotspot Info Card */}
						{activeHotspot && !externalModelActive && (
							<div className="uniform-hotspot-card" role="dialog" aria-label={t(activeHotspot.titleKey, undefined, lang)}>
								<div className="uniform-hotspot-card-head">
									<strong>{t(activeHotspot.titleKey, undefined, lang)}</strong>
									<button
										type="button"
										className="uniform-hotspot-close"
										onClick={() => setActiveHotspotId(null)}
										aria-label="Close"
									>
										✕
									</button>
								</div>
								<p>{t(activeHotspot.descKey, undefined, lang)}</p>
							</div>
						)}
					</div>

					{/* Bottom Floating Camera & Orbit Dock */}
					<div className="uniform-hud-bottom">
						<div className="uniform-cam-dock">
							{(
								[
									['full', 'uniform.camFull'],
									['torso', 'uniform.camTorso'],
									['cap', 'uniform.camCap'],
									['profile', 'uniform.camProfile'],
								] as Array<[CameraPresetId, string]>
							).map(([camId, key]) => (
								<button
									key={camId}
									type="button"
									className={`uniform-cam-btn ${config.cameraPreset === camId ? 'active' : ''}`}
									onClick={() => selectCamera(camId)}
								>
									{t(key, undefined, lang)}
								</button>
							))}
							<span className="uniform-cam-divider" aria-hidden="true" />
							<button
								type="button"
								className={`uniform-cam-btn ${config.autoRotate ? 'active' : ''}`}
								onClick={() => updateConfig('autoRotate', !config.autoRotate)}
							>
								{t('uniform.autoSpin', undefined, lang)}
							</button>
							<button type="button" className="uniform-cam-btn" onClick={handleResetView}>
								{t('uniform.resetView', undefined, lang)}
							</button>
						</div>
					</div>
				</section>

				{/* Right Configurator Sidebar */}
				<aside className="uniform-controls-panel" aria-label="Uniform Configuration">
					{/* Branch Selector */}
					<div className="uniform-ctrl-group">
						<div className="uniform-ctrl-label">{t('uniform.secBranch', undefined, lang)}</div>
						<div className="uniform-branch-grid">
							{UNIFORM_BRANCH_ORDER.map((bId) => {
								const bp = UNIFORM_BRANCHES[bId];
								const active = config.branch === bId;
								return (
									<button
										key={bId}
										type="button"
										className={`uniform-branch-btn ${active ? 'active' : ''}`}
										aria-pressed={active}
										onClick={() => updateConfig('branch', bId)}
									>
										{bp.badgeSrc ? (
											<img src={bp.badgeSrc} alt="" className="uniform-branch-icon" />
										) : (
											<span className="uniform-branch-swatch" style={{ background: bp.accentColor }} />
										)}
										<span>{t(bp.labelKey, undefined, lang)}</span>
									</button>
								);
							})}
						</div>
					</div>

					{/* Uniform Dress Style */}
					<div className="uniform-ctrl-group">
						<div className="uniform-ctrl-label">{t('uniform.secStyle', undefined, lang)}</div>
						<div className="uniform-seg-3">
							{(
								[
									['service', 'uniform.styleService'],
									['white', 'uniform.styleWhite'],
									['ceremonial', 'uniform.styleCeremonial'],
								] as Array<[UniformStyleId, string]>
							).map(([stId, key]) => (
								<button
									key={stId}
									type="button"
									className={`uniform-seg-btn ${config.style === stId ? 'active' : ''}`}
									aria-pressed={config.style === stId}
									onClick={() => selectStyle(stId)}
								>
									{t(key, undefined, lang)}
								</button>
							))}
						</div>
					</div>

					{/* Cadet Year Rank */}
					<div className="uniform-ctrl-group">
						<div className="uniform-ctrl-label">{t('uniform.secYear', undefined, lang)}</div>
						<div className="uniform-seg-4">
							{([1, 2, 3, 4] as const).map((yr) => (
								<button
									key={yr}
									type="button"
									className={`uniform-seg-btn ${config.year === yr ? 'active' : ''}`}
									aria-pressed={config.year === yr}
									onClick={() => updateConfig('year', yr)}
								>
									{t('uniform.yearShort', { n: yr }, lang)}
								</button>
							))}
						</div>
					</div>

					{/* Live 3D Nameplate */}
					<div className="uniform-ctrl-group">
						<label className="uniform-ctrl-label" htmlFor="uniformNameplateInput">
							{t('uniform.secNameplate', undefined, lang)}
						</label>
						<input
							id="uniformNameplateInput"
							type="text"
							className="uniform-text-input"
							maxLength={22}
							value={config.nameplateText}
							onChange={(e) => updateConfig('nameplateText', e.target.value)}
							placeholder={t('uniform.nameplatePh', undefined, lang)}
						/>
					</div>

					{/* Accessories Toggles */}
					<div className="uniform-ctrl-group">
						<div className="uniform-ctrl-label">{t('uniform.secGear', undefined, lang)}</div>
						<div className="uniform-toggle-list">
							<label className={`uniform-toggle-item ${capToggleDisabled ? 'is-disabled' : ''}`}>
								<span>{t('uniform.toggleCap', undefined, lang)}</span>
								<span className="switch">
									<input
										type="checkbox"
										checked={config.showCap}
										disabled={capToggleDisabled}
										onChange={(e) => updateConfig('showCap', e.target.checked)}
									/>
									<span className="slider" />
								</span>
							</label>
							<label className={`uniform-toggle-item ${externalModelActive ? 'is-disabled' : ''}`}>
								<span>{t('uniform.toggleSash', undefined, lang)}</span>
								<span className="switch">
									<input
										type="checkbox"
										checked={config.showSash}
										disabled={externalModelActive}
										onChange={(e) => updateConfig('showSash', e.target.checked)}
									/>
									<span className="slider" />
								</span>
							</label>
							<label className={`uniform-toggle-item ${externalModelActive ? 'is-disabled' : ''}`}>
								<span>{t('uniform.toggleHotspots', undefined, lang)}</span>
								<span className="switch">
									<input
										type="checkbox"
										checked={config.showHotspots}
										disabled={externalModelActive}
										onChange={(e) => {
											const on = e.target.checked;
											updateConfig('showHotspots', on);
											if (!on) setActiveHotspotId(null);
										}}
									/>
									<span className="slider" />
								</span>
							</label>
						</div>
					</div>

					{/* Mannequin Finish */}
					<div className="uniform-ctrl-group">
						<div className="uniform-ctrl-label">{t('uniform.secMannequin', undefined, lang)}</div>
						<div className="uniform-seg-3">
							{(
								[
									['obsidian', 'uniform.finishObsidian'],
									['ivory', 'uniform.finishIvory'],
									['chrome', 'uniform.finishChrome'],
								] as Array<[MannequinFinishId, string]>
							).map(([fid, key]) => (
								<button
									key={fid}
									type="button"
									className={`uniform-finish-btn ${config.mannequinFinish === fid ? 'active' : ''}`}
									aria-pressed={config.mannequinFinish === fid}
									disabled={externalModelActive}
									onClick={() => updateConfig('mannequinFinish', fid)}
								>
									<span
										className="uniform-finish-swatch"
										style={{ background: MANNEQUIN_FINISH_SWATCHES[fid].swatch }}
									/>
									<span>{t(key, undefined, lang)}</span>
								</button>
							))}
						</div>
					</div>

					{/* Studio Lighting */}
					<div className="uniform-ctrl-group">
						<div className="uniform-ctrl-label">{t('uniform.secLighting', undefined, lang)}</div>
						<div className="uniform-seg-3">
							{(
								[
									['softbox', 'uniform.lightSoftbox'],
									['runway', 'uniform.lightRunway'],
									['golden', 'uniform.lightGolden'],
								] as Array<[LightingPresetId, string]>
							).map(([lid, key]) => (
								<button
									key={lid}
									type="button"
									className={`uniform-seg-btn ${config.lighting === lid ? 'active' : ''}`}
									aria-pressed={config.lighting === lid}
									onClick={() => updateConfig('lighting', lid)}
								>
									{t(key, undefined, lang)}
								</button>
							))}
						</div>
					</div>
				</aside>
			</div>
		</main>
	);
}
