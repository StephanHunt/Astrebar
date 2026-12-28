import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'motion/react';
import { MotionProvider } from './MotionPrimitives';
import { t, type Lang } from '../../lib/i18n';
import {
	applyTheme,
	clearLocalSessionState,
	emitToast,
	getActiveLang,
	getStoredTheme,
	getStoredUser,
	handleUnauthorizedSession,
	openAccountModalEvent,
	openAuthModalEvent,
	setAppLanguage,
	type PublicUser,
	type ServiceBranchKey,
	type ThemeMode,
} from '../../lib/store';

function BrandSvg({ width = 16, height = 24 }: { width?: number; height?: number }) {
	return (
		<svg width={width} height={height} viewBox="0 0 336 498" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
			<rect x="0" y="0" width="72" height="291" rx="23" fill="currentColor" />
			<path d="M 124 0 L 143 0 L 144 1 L 146 1 L 150 4 L 151 4 L 156 9 L 158 13 L 158 15 L 159 16 L 159 20 L 160 21 L 160 159 L 155 167 L 155 169 L 146 186 L 146 188 L 140 199 L 140 201 L 134 212 L 134 214 L 125 231 L 125 233 L 119 244 L 119 246 L 109 266 L 104 272 L 104 273 L 95 282 L 93 282 L 91 280 L 89 276 L 89 274 L 88 273 L 88 17 L 89 16 L 89 14 L 91 10 L 98 3 L 104 0 L 124 0 Z" fill="currentColor" />
			<path d="M 211 0 L 231 0 L 237 3 L 244 10 L 246 14 L 246 16 L 247 17 L 247 273 L 246 274 L 246 276 L 244 280 L 242 282 L 240 282 L 231 273 L 231 272 L 226 266 L 216 246 L 216 244 L 210 233 L 210 231 L 201 214 L 201 212 L 195 201 L 195 199 L 189 188 L 189 186 L 180 169 L 180 167 L 175 159 L 175 21 L 176 20 L 176 16 L 177 15 L 177 13 L 179 9 L 184 4 L 185 4 L 189 1 L 191 1 L 192 0 L 211 0 Z" fill="currentColor" />
			<rect x="263" y="0" width="72" height="291" rx="23" fill="currentColor" />
			<path d="M 167 193 L 170 193 L 174 195 L 176 197 L 181 207 L 181 209 L 190 226 L 190 228 L 195 237 L 195 239 L 203 254 L 203 256 L 214 278 L 225 291 L 226 291 L 231 296 L 232 296 L 237 300 L 247 305 L 249 305 L 266 314 L 268 314 L 279 320 L 281 320 L 292 326 L 294 326 L 311 335 L 313 335 L 315 337 L 316 337 L 319 341 L 319 349 L 315 354 L 303 360 L 301 360 L 284 369 L 282 369 L 271 375 L 269 375 L 256 382 L 254 382 L 236 391 L 234 393 L 230 395 L 217 408 L 217 409 L 213 414 L 206 428 L 206 430 L 197 447 L 197 449 L 192 458 L 192 460 L 184 475 L 184 477 L 176 493 L 171 497 L 164 497 L 159 494 L 153 482 L 153 480 L 144 463 L 144 461 L 139 452 L 139 450 L 131 435 L 131 433 L 121 413 L 116 407 L 116 406 L 107 397 L 106 397 L 102 393 L 99 392 L 97 390 L 89 386 L 87 386 L 70 377 L 68 377 L 40 363 L 38 363 L 25 356 L 21 355 L 19 353 L 18 353 L 15 347 L 15 343 L 16 342 L 16 340 L 20 336 L 28 332 L 30 332 L 58 318 L 60 318 L 75 310 L 77 310 L 90 303 L 92 303 L 96 301 L 98 299 L 101 298 L 104 295 L 105 295 L 117 283 L 117 282 L 120 279 L 121 276 L 123 274 L 125 270 L 125 268 L 134 251 L 134 249 L 140 238 L 140 236 L 156 204 L 156 202 L 158 198 L 162 194 L 167 193 Z" fill="currentColor" />
		</svg>
	);
}

function DrawerBranchBadge({ branch, lang }: { branch: ServiceBranchKey; lang: Lang }) {
	if (!branch) return null;
	return (
		<span className={`badge badge-branch badge-branch-${branch}`}>
			<img src={`/badges/${branch}.webp`} alt="" className="badge-branch-icon" decoding="async" />
			<span className="badge-branch-label">{t(`badge.${branch}`, undefined, lang)}</span>
		</span>
	);
}

type NavKey = 'home' | 'mock' | 'practice' | 'resource' | 'uniform' | 'about';

const NAV_ITEMS: Array<{ key: NavKey; href: string; i18nKey: string }> = [
	{ key: 'home', href: '/', i18nKey: 'nav.home' },
	{ key: 'mock', href: '/mock-test', i18nKey: 'nav.mock' },
	{ key: 'practice', href: '/practice', i18nKey: 'nav.practice' },
	{ key: 'resource', href: '/resource', i18nKey: 'nav.resource' },
	{ key: 'uniform', href: '/uniform', i18nKey: 'nav.uniform' },
	{ key: 'about', href: '/about', i18nKey: 'nav.about' },
];

function resolveNavKey(pathname: string, isErrorPage: boolean): NavKey | '' {
	if (isErrorPage) return '';
	const clean = (pathname || '/').replace(/\/+$/, '') || '/';
	const lower = clean.toLowerCase();
	if (lower === '/' || lower === '/index.html') return 'home';
	if (lower === '/mock-test' || lower === '/mock-test.html') return 'mock';
	if (lower === '/practice' || lower === '/practice.html') return 'practice';
	if (lower === '/resource' || lower === '/resource.html') return 'resource';
	if (lower === '/uniform' || lower === '/uniform.html') return 'uniform';
	if (lower === '/about' || lower === '/about.html') return 'about';
	return '';
}

function resolveIsDark(mode: ThemeMode): boolean {
	if (typeof window === 'undefined') return false;
	return mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

export default function MobileNavDrawerIsland() {
	const [open, setOpen] = useState(false);
	const [mounted, setMounted] = useState(false);
	const [user, setUser] = useState<PublicUser | null>(null);
	const [lang, setLang] = useState<Lang>('en');
	const [isDarkResolved, setIsDarkResolved] = useState(false);
	const [activeKey, setActiveKey] = useState<NavKey | ''>('home');
	const [isErrorPage, setIsErrorPage] = useState(false);

	useEffect(() => {
		setMounted(true);
		const syncLocation = () => {
			const errPage = document.body?.getAttribute('data-error-page') === 'true';
			setIsErrorPage(errPage);
			setActiveKey(resolveNavKey(window.location.pathname, errPage));
		};

		const initialTheme = getStoredTheme();
		setUser(getStoredUser());
		setLang(getActiveLang());
		setIsDarkResolved(resolveIsDark(initialTheme));
		syncLocation();

		const onOpen = () => setOpen(true);
		const onToggle = () => setOpen((prev) => !prev);
		const onClose = () => setOpen(false);
		const onUser = (e: Event) => setUser((e as CustomEvent<PublicUser | null>).detail);
		const onLang = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
		const onTheme = (e: Event) => {
			const mode = (e as CustomEvent<ThemeMode>).detail;
			setIsDarkResolved(resolveIsDark(mode));
		};
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') setOpen(false);
		};
		const onBeforePrep = () => setOpen(false);
		const onPageSync = () => {
			syncLocation();
			setOpen(false);
		};

		const mqDesktop = window.matchMedia('(min-width: 769px)');
		const onDesktopResize = (e: MediaQueryListEvent) => {
			if (e.matches) setOpen(false);
		};
		const mqDark = window.matchMedia('(prefers-color-scheme: dark)');
		const onSystemTheme = () => {
			if (getStoredTheme() === 'system') {
				setIsDarkResolved(mqDark.matches);
			}
		};

		window.addEventListener('astrebar:open-mobile-nav', onOpen);
		window.addEventListener('astrebar:toggle-mobile-nav', onToggle);
		window.addEventListener('astrebar:close-mobile-nav', onClose);
		window.addEventListener('astrebar:user', onUser);
		window.addEventListener('astrebar:lang', onLang);
		window.addEventListener('astrebar:theme', onTheme);
		document.addEventListener('keydown', onKeyDown);
		document.addEventListener('astro:before-preparation', onBeforePrep);
		document.addEventListener('astro:after-swap', syncLocation);
		document.addEventListener('astro:page-load', onPageSync);
		if (mqDesktop.addEventListener) mqDesktop.addEventListener('change', onDesktopResize);
		else mqDesktop.addListener(onDesktopResize);
		if (mqDark.addEventListener) mqDark.addEventListener('change', onSystemTheme);
		else mqDark.addListener(onSystemTheme);

		return () => {
			window.removeEventListener('astrebar:open-mobile-nav', onOpen);
			window.removeEventListener('astrebar:toggle-mobile-nav', onToggle);
			window.removeEventListener('astrebar:close-mobile-nav', onClose);
			window.removeEventListener('astrebar:user', onUser);
			window.removeEventListener('astrebar:lang', onLang);
			window.removeEventListener('astrebar:theme', onTheme);
			document.removeEventListener('keydown', onKeyDown);
			document.removeEventListener('astro:before-preparation', onBeforePrep);
			document.removeEventListener('astro:after-swap', syncLocation);
			document.removeEventListener('astro:page-load', onPageSync);
			if (mqDesktop.removeEventListener) mqDesktop.removeEventListener('change', onDesktopResize);
			else mqDesktop.removeListener(onDesktopResize);
			if (mqDark.removeEventListener) mqDark.removeEventListener('change', onSystemTheme);
			else mqDark.removeListener(onSystemTheme);
		};
	}, []);

	useEffect(() => {
		const btn = document.getElementById('mobileMenuBtn');
		if (btn) {
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
			btn.setAttribute('aria-label', t('nav.openMenu', undefined, lang));
		}
	}, [open, lang, isErrorPage]);

	useEffect(() => {
		if (!open) {
			document.documentElement.classList.remove('drawer-open');
			document.body.classList.remove('drawer-open');
			return;
		}
		document.documentElement.classList.add('drawer-open');
		document.body.classList.add('drawer-open');
		return () => {
			document.documentElement.classList.remove('drawer-open');
			document.body.classList.remove('drawer-open');
		};
	}, [open]);

	const toggleLanguage = () => {
		setAppLanguage(lang === 'en' ? 'th' : 'en');
	};

	const toggleTheme = () => {
		const next: ThemeMode = isDarkResolved ? 'light' : 'dark';
		applyTheme(next);
		if (user) {
			fetch('/api/user/settings', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ theme: next }),
			})
				.then((r) => {
					if (r.status === 401) {
						setOpen(false);
						handleUnauthorizedSession(t('auth.sessionExpired', undefined, getActiveLang()));
					}
				})
				.catch(() => {});
		}
	};

	const handleLogout = async () => {
		setOpen(false);
		try {
			await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
		} catch {}
		clearLocalSessionState();
		emitToast(t('auth.loggedOut', undefined, lang), 'info');
	};

	if (!mounted || typeof document === 'undefined') return null;

	return createPortal(
		<MotionProvider>
			<AnimatePresence>
				{open && (
					<>
						<m.div
							className="mobile-drawer-backdrop"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.18 }}
							onClick={() => setOpen(false)}
							aria-hidden="true"
						/>
						<m.aside
							id="mobileNavDrawer"
							className="mobile-drawer"
							role="dialog"
							aria-modal="true"
							aria-label={t('nav.menu', undefined, lang)}
							initial={{ x: '-100%' }}
							animate={{ x: 0 }}
							exit={{ x: '-100%' }}
							transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
						>
							<div className="mobile-drawer-header">
								<div className="mobile-drawer-brand">
									<BrandSvg width={15} height={22} />
									<span>{t('nav.menu', undefined, lang)}</span>
								</div>
								<button
									type="button"
									className="mobile-drawer-close"
									onClick={() => setOpen(false)}
									aria-label={t('nav.closeMenu', undefined, lang)}
								>
									<svg viewBox="0 0 24 24" aria-hidden="true">
										<line x1="18" y1="6" x2="6" y2="18" />
										<line x1="6" y1="6" x2="18" y2="18" />
									</svg>
								</button>
							</div>

							<nav className="mobile-drawer-nav" aria-label={t('nav.menu', undefined, lang)}>
								{NAV_ITEMS.map((item) => (
									<a
										key={item.key}
										href={item.href}
										className={`mobile-drawer-link${activeKey === item.key ? ' active' : ''}`}
										onClick={() => setOpen(false)}
										aria-current={activeKey === item.key ? 'page' : undefined}
									>
										{t(item.i18nKey, undefined, lang)}
									</a>
								))}
							</nav>

							<div className="mobile-drawer-prefs">
								<button
									type="button"
									className="mobile-drawer-pref-btn"
									onClick={toggleLanguage}
									title={t(lang === 'th' ? 'lang.switchToEn' : 'lang.switchToTh', undefined, lang)}
								>
									<svg viewBox="0 0 24 24" aria-hidden="true">
										<circle cx="12" cy="12" r="10" />
										<line x1="2" y1="12" x2="22" y2="12" />
										<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
									</svg>
									<span>{lang === 'th' ? 'ไทย (TH)' : 'EN / ไทย'}</span>
								</button>

								<button
									type="button"
									className="mobile-drawer-pref-btn"
									onClick={toggleTheme}
									title={t(isDarkResolved ? 'theme.toLight' : 'theme.toDark', undefined, lang)}
								>
									{isDarkResolved ? (
										<svg viewBox="0 0 24 24" aria-hidden="true">
											<circle cx="12" cy="12" r="5" />
											<path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
										</svg>
									) : (
										<svg viewBox="0 0 24 24" aria-hidden="true">
											<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
										</svg>
									)}
									<span>{t(isDarkResolved ? 'nav.themeLight' : 'nav.themeDark', undefined, lang)}</span>
								</button>
							</div>

							{!isErrorPage && (
								<div className="mobile-drawer-footer">
									{!user ? (
										<div className="mobile-drawer-auth-row">
											<button
												type="button"
												className="btn btn-outline mobile-drawer-cta"
												onClick={() => {
													setOpen(false);
													openAuthModalEvent(false);
												}}
											>
												{t('nav.login', undefined, lang)}
											</button>
											<button
												type="button"
												className="btn btn-primary mobile-drawer-cta"
												onClick={() => {
													setOpen(false);
													openAuthModalEvent(true);
												}}
											>
												{t('nav.join', undefined, lang)}
											</button>
										</div>
									) : (
										<>
											<div className="mobile-drawer-user">
												{user.avatar_url ? (
													<img
														src={user.avatar_url}
														alt={user.full_name}
														className="user-avatar mobile-drawer-avatar"
														referrerPolicy="no-referrer"
													/>
												) : (
													<div className="user-avatar-fallback mobile-drawer-avatar">
														{(user.full_name || user.email || 'U').charAt(0).toUpperCase()}
													</div>
												)}
												<div className="mobile-drawer-user-meta">
													<div className="mobile-drawer-user-name">{user.full_name}</div>
													<div className="mobile-drawer-user-email">{user.email}</div>
													{(user.role === 'admin' || user.service_branch) && (
														<div className="dropdown-user-badges">
															{user.role === 'admin' && (
																<span className="badge badge-admin">{t('nav.adminBadge', undefined, lang)}</span>
															)}
															<DrawerBranchBadge branch={user.service_branch} lang={lang} />
														</div>
													)}
												</div>
											</div>
											<button
												type="button"
												className="btn btn-outline mobile-drawer-cta"
												onClick={() => {
													setOpen(false);
													openAccountModalEvent('personal');
												}}
											>
												{t('nav.account', undefined, lang)}
											</button>
											<button
												type="button"
												className="btn btn-danger mobile-drawer-cta"
												onClick={handleLogout}
											>
												{t('nav.logout', undefined, lang)}
											</button>
										</>
									)}
								</div>
							)}
						</m.aside>
					</>
				)}
			</AnimatePresence>
		</MotionProvider>,
		document.body,
	);
}
