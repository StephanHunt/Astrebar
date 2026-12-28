import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'motion/react';
import { MotionProvider } from './MotionPrimitives';
import { t, type Lang } from '../../lib/i18n';
import { COUNTRY_CODES, type CountryCode } from '../../lib/country-codes';
import {
	applyLanguageFromUser,
	applyTheme,
	clearLocalSessionState,
	computeStreak,
	emitToast,
	getActiveLang,
	getStoredTheme,
	getStoredUser,
	getStudyProgress,
	handleUnauthorizedSession,
	saveStudyProgress,
	setAppLanguage,
	setStoredUser,
	type PublicUser,
	type ServiceBranchKey,
	type StudyProgressState,
	type ThemeMode,
} from '../../lib/store';

const PENDING_2FA_STORAGE_KEY = 'astrebar_pending_2fa_setup';
const BRANCHES: Array<{ id: Exclude<ServiceBranchKey, ''>; img: string }> = [
	{ id: 'army', img: '/badges/army.webp' },
	{ id: 'navy', img: '/badges/navy.webp' },
	{ id: 'airforce', img: '/badges/airforce.webp' },
	{ id: 'police', img: '/badges/police.webp' },
];

function BrandSvg({ width = 20, height = 28 }: { width?: number; height?: number }) {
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

function CloseIcon() {
	return (
		<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<line x1="18" y1="6" x2="6" y2="18" />
			<line x1="6" y1="6" x2="18" y2="18" />
		</svg>
	);
}

function BranchBadge({ branch, extraClass = '', lang }: { branch: ServiceBranchKey; extraClass?: string; lang: Lang }) {
	if (!branch) return null;
	return (
		<span className={`badge badge-branch badge-branch-${branch} ${extraClass}`.trim()}>
			<img src={`/badges/${branch}.webp`} alt="" className="badge-branch-icon" decoding="async" />
			<span className="badge-branch-label">{t(`badge.${branch}`, undefined, lang)}</span>
		</span>
	);
}

export default function NavbarAuthIsland() {
	const [user, setUser] = useState<PublicUser | null>(null);
	const [lang, setLang] = useState<Lang>('en');
	const [theme, setTheme] = useState<ThemeMode>('system');
	const [isDarkResolved, setIsDarkResolved] = useState(false);
	const [progress, setProgress] = useState<StudyProgressState | null>(null);
	const [dropdownOpen, setDropdownOpen] = useState(false);

	// Auth modal state
	const [authOpen, setAuthOpen] = useState(false);
	const [authMode, setAuthMode] = useState<'login' | 'register' | '2fa' | 'forgot'>('login');
	const [authEmail, setAuthEmail] = useState('');
	const [authPassword, setAuthPassword] = useState('');
	const [authName, setAuthName] = useState('');
	const [authBusy, setAuthBusy] = useState(false);
	const [authError, setAuthError] = useState('');
	const [authNoticeKey, setAuthNoticeKey] = useState('');
	const [showPassword, setShowPassword] = useState(false);
	const [twoFaChallenge, setTwoFaChallenge] = useState('');
	const [twoFaCode, setTwoFaCode] = useState('');
	const [discordReturnTo, setDiscordReturnTo] = useState('');
	const [forgotStep, setForgotStep] = useState<'send' | 'reset'>('send');
	const [forgotCode, setForgotCode] = useState('');
	const [forgotNewPwd, setForgotNewPwd] = useState('');
	const [forgotConfirmPwd, setForgotConfirmPwd] = useState('');
	const [forgotChannelHint, setForgotChannelHint] = useState('');

	// Account modal state
	const [accountOpen, setAccountOpen] = useState(false);
	const [accountTab, setAccountTab] = useState<'personal' | 'security' | 'progress' | 'settings'>('personal');
	const [profileName, setProfileName] = useState('');
	const [profilePhone, setProfilePhone] = useState('');
	const [profileBranch, setProfileBranch] = useState<ServiceBranchKey>('');
	const [profileAvatar, setProfileAvatar] = useState('');
	const [phoneOtpStep, setPhoneOtpStep] = useState(false);
	const [phoneOtpCode, setPhoneOtpCode] = useState('');
	const [phoneOtpHint, setPhoneOtpHint] = useState('');
	const [selectedCountry, setSelectedCountry] = useState<CountryCode>(COUNTRY_CODES[0]);
	const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
	const [countryQuery, setCountryQuery] = useState('');
	const [curPwd, setCurPwd] = useState('');
	const [newPwd, setNewPwd] = useState('');
	const [confirmNewPwd, setConfirmNewPwd] = useState('');
	const [twoFaSetupQr, setTwoFaSetupQr] = useState('');
	const [twoFaSetupSecret, setTwoFaSetupSecret] = useState('');
	const [twoFaSetupCode, setTwoFaSetupCode] = useState('');

	// One-time branch onboarding modal
	const [branchOnboardOpen, setBranchOnboardOpen] = useState(false);
	const [branchOnboardChoice, setBranchOnboardChoice] = useState<ServiceBranchKey>('');

	const dropdownRef = useRef<HTMLDivElement>(null);
	const countryWrapRef = useRef<HTMLDivElement>(null);
	const contentPaneRef = useRef<HTMLDivElement>(null);

	const restorePending2fa = (email?: string) => {
		if (!email || typeof window === 'undefined') return;
		try {
			const raw = sessionStorage.getItem(PENDING_2FA_STORAGE_KEY);
			if (!raw) return;
			const parsed = JSON.parse(raw) as { email: string; qr: string; secret: string; expiresAt: number };
			if (parsed.email === email.toLowerCase() && parsed.expiresAt > Date.now() && parsed.qr) {
				setTwoFaSetupQr(parsed.qr);
				setTwoFaSetupSecret(parsed.secret || '');
			} else if (parsed.expiresAt <= Date.now()) {
				sessionStorage.removeItem(PENDING_2FA_STORAGE_KEY);
			}
		} catch {}
	};

	const clearPending2fa = () => {
		setTwoFaSetupQr('');
		setTwoFaSetupSecret('');
		setTwoFaSetupCode('');
		try {
			sessionStorage.removeItem(PENDING_2FA_STORAGE_KEY);
		} catch {}
	};

	const formatPhoneWithCountry = (raw: string, country: CountryCode): string => {
		const trimmed = raw.trim();
		if (!trimmed) return '';
		if (trimmed.startsWith('+')) return trimmed;
		const digits = trimmed.replace(/\D/g, '');
		if (!digits) return '';
		const local = digits.startsWith('0') ? digits.slice(1) : digits;
		return `${country.dial}${local}`;
	};

	const detectCountryFromPhone = (val: string) => {
		const trimmed = val.trim();
		if (!trimmed.startsWith('+')) return;
		const digits = trimmed.slice(1).replace(/\D/g, '');
		if (!digits) return;
		const sorted = [...COUNTRY_CODES].sort((a, b) => b.dial.length - a.dial.length);
		const matched = sorted.find((c) => digits.startsWith(c.dial.slice(1)));
		if (matched) setSelectedCountry(matched);
	};

	const resolveIsDark = (mode: ThemeMode) =>
		mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

	const openAuthWithMode = (mode: 'login' | 'register' | '2fa' | 'forgot', noticeKey = '') => {
		setAuthMode(mode);
		setAuthError('');
		setAuthNoticeKey(noticeKey);
		setShowPassword(false);
		setAuthPassword('');
		setTwoFaCode('');
		setForgotStep('send');
		setForgotCode('');
		setForgotNewPwd('');
		setForgotConfirmPwd('');
		setForgotChannelHint('');
		if (mode !== '2fa') {
			setTwoFaChallenge('');
			setDiscordReturnTo('');
		}
		setAuthOpen(true);
	};

	const closeAuthModal = () => {
		setAuthOpen(false);
		setAuthError('');
		setAuthNoticeKey('');
		setShowPassword(false);
		setAuthPassword('');
		setTwoFaCode('');
		setTwoFaChallenge('');
		setDiscordReturnTo('');
		setForgotStep('send');
		setForgotCode('');
		setForgotNewPwd('');
		setForgotConfirmPwd('');
		setForgotChannelHint('');
	};

	const handleSessionExpired = () => {
		setAccountOpen(false);
		setDropdownOpen(false);
		handleUnauthorizedSession(t('auth.sessionExpired', undefined, getActiveLang()));
	};

	useEffect(() => {
		const initialTheme = getStoredTheme();
		const initialUser = getStoredUser();
		const initialLang = getActiveLang();
		setUser(initialUser);
		if (initialUser?.email) restorePending2fa(initialUser.email);
		setLang(initialLang);
		setTheme(initialTheme);
		setIsDarkResolved(resolveIsDark(initialTheme));
		setProgress(getStudyProgress());

		const params = new URLSearchParams(window.location.search);
		const oauthError = params.get('error');
		const code = params.get('code');
		const oauthState = params.get('state') || '';

		const hydrateSession = () => {
			fetch('/api/auth/session', { credentials: 'same-origin', cache: 'no-store' })
				.then((r) => r.json())
				.then((data: any) => {
					if (data?.authenticated && data.user) {
						setStoredUser(data.user);
						if (data.user.email) restorePending2fa(data.user.email);
						fetch('/api/user/progress/get', {
							method: 'POST',
							credentials: 'same-origin',
							headers: { 'Content-Type': 'application/json' },
						})
							.then((pr) => (pr.ok ? pr.json() : null))
							.then((pd: any) => {
								if (pd?.success && pd.progress) saveStudyProgress(pd.progress, false);
							})
							.catch(() => {});
					} else if (data?.authenticated === false && getStoredUser()) {
						clearLocalSessionState();
					}
				})
				.catch(() => {});
		};

		if (oauthError) {
			window.history.replaceState({}, '', `${window.location.origin}${window.location.pathname}`);
			emitToast(t('auth.discordCancelled', undefined, initialLang), 'info');
			hydrateSession();
		} else if (code) {
			window.history.replaceState({}, '', `${window.location.origin}${window.location.pathname}`);
			fetch('/api/auth/discord/token', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ code, state: oauthState }),
			})
				.then(async (r) => ({ ok: r.ok, data: (await r.json().catch(() => ({}))) as any }))
				.then(({ ok, data }) => {
					if (ok && data.success && data.requires_2fa) {
						setTwoFaChallenge(data.challenge_token);
						setDiscordReturnTo(data.return_to || '');
						setAuthEmail(data.email || '');
						setAuthError('');
						setAuthNoticeKey('');
						setTwoFaCode('');
						setAuthMode('2fa');
						setAuthOpen(true);
					} else if (ok && data.success && data.user) {
						handleSignedInUser(data.user, data.return_to);
					} else {
						emitToast(data.message || t('auth.discordFailed', undefined, initialLang), 'error');
						hydrateSession();
					}
				})
				.catch(() => {
					emitToast(t('auth.discordFailed', undefined, initialLang), 'error');
					hydrateSession();
				});
		} else {
			hydrateSession();
		}

		const onUser = (e: Event) => setUser((e as CustomEvent<PublicUser | null>).detail);
		const onLang = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
		const onTheme = (e: Event) => {
			const mVal = (e as CustomEvent<ThemeMode>).detail;
			setTheme(mVal);
			setIsDarkResolved(resolveIsDark(mVal));
		};
		const onProgress = (e: Event) => setProgress((e as CustomEvent<StudyProgressState>).detail);
		const onOpenAuth = (e: Event) => {
			const detail = (e as CustomEvent<{ registerMode?: boolean; noticeKey?: string }>).detail || {};
			openAuthWithMode(detail.registerMode ? 'register' : 'login', detail.noticeKey || '');
		};
		const onOpenAccount = (e: Event) => {
			const tab = (e as CustomEvent<{ tab?: typeof accountTab }>).detail?.tab || 'personal';
			const u = getStoredUser();
			if (u) {
				setProfileName(u.full_name || '');
				setProfilePhone(u.phone_number || '');
				detectCountryFromPhone(u.phone_number || '');
				setProfileBranch(u.service_branch || '');
				setProfileAvatar(u.avatar_url || '');
				restorePending2fa(u.email);
				setAccountTab(tab);
				setAccountOpen(true);
			}
		};
		const onStorage = (e: StorageEvent) => {
			if (e.key === 'astrebar_user') {
				if (!e.newValue) {
					setUser(null);
					setAccountOpen(false);
					setDropdownOpen(false);
				} else {
					try {
						setUser(JSON.parse(e.newValue) as PublicUser);
					} catch {}
				}
			}
		};
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				setDropdownOpen(false);
				setCountryDropdownOpen(false);
				setAuthOpen((open) => {
					if (open) setAuthError('');
					return false;
				});
				setAccountOpen(false);
			}
		};
		const onDocClick = (e: MouseEvent) => {
			if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
				setDropdownOpen(false);
			}
			if (countryWrapRef.current && !countryWrapRef.current.contains(e.target as Node)) {
				setCountryDropdownOpen(false);
			}
		};

		window.addEventListener('astrebar:user', onUser);
		window.addEventListener('astrebar:lang', onLang);
		window.addEventListener('astrebar:theme', onTheme);
		window.addEventListener('astrebar:progress', onProgress);
		window.addEventListener('astrebar:open-auth', onOpenAuth);
		window.addEventListener('astrebar:open-account', onOpenAccount);
		window.addEventListener('storage', onStorage);
		document.addEventListener('keydown', onKeyDown);
		document.addEventListener('click', onDocClick);
		return () => {
			window.removeEventListener('astrebar:user', onUser);
			window.removeEventListener('astrebar:lang', onLang);
			window.removeEventListener('astrebar:theme', onTheme);
			window.removeEventListener('astrebar:progress', onProgress);
			window.removeEventListener('astrebar:open-auth', onOpenAuth);
			window.removeEventListener('astrebar:open-account', onOpenAccount);
			window.removeEventListener('storage', onStorage);
			document.removeEventListener('keydown', onKeyDown);
			document.removeEventListener('click', onDocClick);
		};
	}, []);

	useEffect(() => {
		const anyOpen = authOpen || accountOpen || branchOnboardOpen;
		if (anyOpen) {
			const sw = window.innerWidth - document.documentElement.clientWidth;
			document.body.style.paddingRight = sw > 0 ? `${sw}px` : '';
			document.documentElement.classList.add('modal-open');
			document.body.classList.add('modal-open');
		} else {
			document.documentElement.classList.remove('modal-open');
			document.body.classList.remove('modal-open');
			document.body.style.paddingRight = '';
		}
		return () => {
			document.documentElement.classList.remove('modal-open');
			document.body.classList.remove('modal-open');
			document.body.style.paddingRight = '';
		};
	}, [authOpen, accountOpen, branchOnboardOpen]);

	useEffect(() => {
		if (contentPaneRef.current) {
			contentPaneRef.current.scrollTop = 0;
		}
	}, [accountTab]);

	const handleSignedInUser = (u: PublicUser, returnTo?: string) => {
		const activeLang = u.language === 'th' || u.language === 'en' ? u.language : getActiveLang();
		setStoredUser(u);
		if (u.language === 'th' || u.language === 'en') {
			applyLanguageFromUser(u.language);
		}
		if (u.theme === 'light' || u.theme === 'dark' || u.theme === 'system') {
			applyTheme(u.theme);
		}
		closeAuthModal();
		emitToast(t('notif.signedInMsg', { name: u.full_name || u.email }, activeLang), 'success');
		fetch('/api/user/progress/get', {
			method: 'POST',
			credentials: 'same-origin',
			headers: { 'Content-Type': 'application/json' },
		})
			.then((r) => (r.ok ? r.json() : null))
			.then((d: any) => {
				if (d?.success && d.progress) saveStudyProgress(d.progress, false);
			})
			.catch(() => {});

		const currentPath = `${window.location.pathname}${window.location.search}`;
		if (returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') && returnTo !== currentPath) {
			window.location.assign(returnTo);
			return;
		}
		if (!u.branch_onboarded) {
			setBranchOnboardChoice(u.service_branch || '');
			setBranchOnboardOpen(true);
		}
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
					if (r.status === 401) handleSessionExpired();
				})
				.catch(() => {});
		}
	};

	const toggleLanguage = () => setAppLanguage(lang === 'en' ? 'th' : 'en');

	const startDiscordOAuth = async () => {
		setAuthBusy(true);
		setAuthError('');
		try {
			const res = await fetch('/api/auth/discord/init', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ return_to: `${window.location.pathname}${window.location.search}` }),
			});
			const data = (await res.json().catch(() => ({}))) as any;
			if (!res.ok || !data.success || !data.authorizeUrl) {
				const msg =
					data.code === 'DISCORD_NOT_CONFIGURED'
						? t('auth.discordNotConfigured', undefined, lang)
						: data.message || t('auth.discordFailed', undefined, lang);
				setAuthError(msg);
				emitToast(msg, 'error');
				return;
			}
			window.location.href = data.authorizeUrl;
		} catch {
			const msg = t('auth.networkError', undefined, lang);
			setAuthError(msg);
			emitToast(msg, 'error');
		} finally {
			setAuthBusy(false);
		}
	};

	const handleLogout = async () => {
		setDropdownOpen(false);
		setAccountOpen(false);
		try {
			await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
		} catch {}
		clearLocalSessionState();
		emitToast(t('auth.loggedOut', undefined, lang), 'info');
	};

	const submitAuth = async (e: React.FormEvent) => {
		e.preventDefault();
		setAuthError('');
		const trimmedEmail = authEmail.trim();

		if (authMode === 'login' || authMode === 'register' || authMode === 'forgot') {
			if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
				setAuthError(t('auth.invalidEmail', undefined, lang));
				return;
			}
		}
		if (authMode === 'register' && authPassword.length < 6) {
			setAuthError(t('auth.pwdTooShort', undefined, lang));
			return;
		}

		setAuthBusy(true);
		try {
			if (authMode === 'login') {
				const res = await fetch('/api/auth/login', {
					method: 'POST',
					credentials: 'same-origin',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ email: trimmedEmail, password: authPassword }),
				});
				const data = (await res.json().catch(() => ({}))) as any;
				if (!res.ok || !data.success) {
					const msg =
						data.code === 'RATE_LIMITED'
							? t('auth.rateLimited', { s: data.retry_after || 60 }, lang)
							: data.message || t('auth.failed', undefined, lang);
					setAuthError(msg);
				} else if (data.requires_2fa) {
					setTwoFaChallenge(data.challenge_token);
					setDiscordReturnTo('');
					setTwoFaCode('');
					setAuthMode('2fa');
				} else if (data.user) {
					handleSignedInUser(data.user);
				}
			} else if (authMode === 'register') {
				const res = await fetch('/api/auth/register', {
					method: 'POST',
					credentials: 'same-origin',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ fullName: authName.trim(), email: trimmedEmail, password: authPassword }),
				});
				const data = (await res.json().catch(() => ({}))) as any;
				if (!res.ok || !data.success) {
					setAuthError(data.message || t('auth.failed', undefined, lang));
				} else if (data.user) {
					handleSignedInUser(data.user);
				}
			} else if (authMode === '2fa') {
				const res = await fetch('/api/auth/2fa/verify-login', {
					method: 'POST',
					credentials: 'same-origin',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ challenge_token: twoFaChallenge, code: twoFaCode }),
				});
				const data = (await res.json().catch(() => ({}))) as any;
				if (!res.ok || !data.success) {
					setAuthError(data.message || t('auth.twoFaWrongCode', undefined, lang));
					if (data.code === 'CHALLENGE_EXPIRED') {
						setTwoFaChallenge('');
						setTwoFaCode('');
						setAuthMode('login');
					}
				} else if (data.user) {
					handleSignedInUser(data.user, data.return_to || discordReturnTo);
				}
			} else if (authMode === 'forgot') {
				if (forgotStep === 'send') {
					const res = await fetch('/api/auth/forgot-password/send', {
						method: 'POST',
						credentials: 'same-origin',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ email: trimmedEmail }),
					});
					const data = (await res.json().catch(() => ({}))) as any;
					if (!res.ok || !data.success) {
						setAuthError(data.message || t('auth.forgotSendFail', undefined, lang));
					} else {
						setForgotStep('reset');
						const devHint = data.dev_otp ? ` (Dev OTP: ${data.dev_otp})` : '';
						setForgotChannelHint(
							`${t('auth.forgotSentInfo', { dest: data.destination, ref: data.ref_code }, lang)}${devHint}`,
						);
						emitToast(t('auth.forgotSentInfo', { dest: data.destination, ref: data.ref_code }, lang), 'success');
					}
				} else {
					if (forgotNewPwd.length < 6) {
						setAuthError(t('toast.pwdShort', undefined, lang));
						return;
					}
					if (forgotNewPwd !== forgotConfirmPwd) {
						setAuthError(t('toast.pwdMismatch', undefined, lang));
						return;
					}
					const res = await fetch('/api/auth/forgot-password/reset', {
						method: 'POST',
						credentials: 'same-origin',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ email: trimmedEmail, code: forgotCode, new_password: forgotNewPwd }),
					});
					const data = (await res.json().catch(() => ({}))) as any;
					if (!res.ok || !data.success) {
						setAuthError(data.message || t('auth.forgotResetFail', undefined, lang));
					} else {
						emitToast(t('auth.forgotSuccess', undefined, lang), 'success');
						openAuthWithMode('login');
					}
				}
			}
		} catch {
			setAuthError(t('auth.networkError', undefined, lang));
		} finally {
			setAuthBusy(false);
		}
	};

	const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;
		if (file.size > 2 * 1024 * 1024) {
			emitToast(t('toast.photoTooLarge', undefined, lang), 'error');
			return;
		}
		const reader = new FileReader();
		reader.onload = () => setProfileAvatar(String(reader.result || ''));
		reader.readAsDataURL(file);
	};

	const sendPhoneOtp = async () => {
		if (!user) return;
		try {
			const fullPhone = formatPhoneWithCountry(profilePhone, selectedCountry);
			const res = await fetch('/api/user/phone/send-otp', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ phone_number: fullPhone }),
			});
			if (res.status === 401) return handleSessionExpired();
			const data = (await res.json().catch(() => ({}))) as any;
			if (!res.ok || !data.success) {
				emitToast(data.message || t('toast.phoneOtpSendFailed', undefined, lang), 'error');
				return;
			}
			if (data.phone_e164) setProfilePhone(data.phone_e164);
			setPhoneOtpStep(true);
			const devHint = data.dev_otp ? ` (Dev OTP: ${data.dev_otp})` : '';
			setPhoneOtpHint(`Ref: ${data.ref_code} • ${data.destination}${devHint}`);
			emitToast(`OTP sent via ${data.destination}`, 'success');
		} catch {
			emitToast(t('auth.networkError', undefined, lang), 'error');
		}
	};

	const verifyPhoneOtp = async () => {
		if (!user) return;
		try {
			const fullPhone = formatPhoneWithCountry(profilePhone, selectedCountry);
			const res = await fetch('/api/user/phone/verify-otp', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ phone_number: fullPhone, code: phoneOtpCode }),
			});
			if (res.status === 401) return handleSessionExpired();
			const data = (await res.json().catch(() => ({}))) as any;
			if (!res.ok || !data.success) {
				emitToast(data.message || t('toast.phoneOtpWrong', undefined, lang), 'error');
				return;
			}
			if (data.user) setStoredUser(data.user);
			setPhoneOtpStep(false);
			setPhoneOtpCode('');
			emitToast(t('toast.phoneOtpVerified', undefined, lang), 'success');
		} catch {
			emitToast(t('auth.networkError', undefined, lang), 'error');
		}
	};

	const saveProfile = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!user) return;
		try {
			const phoneChanged = profilePhone.trim() !== (user.phone_number || '').trim();
			const res = await fetch('/api/user/profile', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					full_name: profileName,
					avatar_url: profileAvatar,
					service_branch: profileBranch,
					branch_onboarded: true,
					...(phoneChanged && !profilePhone.trim() ? { phone_number: '' } : {}),
				}),
			});
			if (res.status === 401) return handleSessionExpired();
			const data = (await res.json().catch(() => ({}))) as any;
			if (!res.ok || !data.success) {
				emitToast(data.message || 'Failed to update profile', 'error');
				return;
			}
			if (data.user) setStoredUser(data.user);
			emitToast(t('toast.personalSaved', undefined, lang), 'success');
		} catch {
			emitToast(t('auth.networkError', undefined, lang), 'error');
		}
	};

	const saveBranchOnboarding = async (skip = false) => {
		if (!user) return;
		try {
			const res = await fetch('/api/user/profile', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					service_branch: skip ? '' : branchOnboardChoice,
					branch_onboarded: true,
				}),
			});
			if (res.status === 401) return handleSessionExpired();
			const data = (await res.json().catch(() => ({}))) as any;
			if (data.success && data.user) setStoredUser(data.user);
			setBranchOnboardOpen(false);
		} catch {
			emitToast(t('auth.networkError', undefined, lang), 'error');
		}
	};

	const changePassword = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!user) return;
		if (newPwd.length < 6) {
			emitToast(t('toast.pwdShort', undefined, lang), 'error');
			return;
		}
		if (newPwd !== confirmNewPwd) {
			emitToast(t('toast.pwdMismatch', undefined, lang), 'error');
			return;
		}
		try {
			const res = await fetch('/api/user/change-password', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ current_password: curPwd, new_password: newPwd }),
			});
			if (res.status === 401) return handleSessionExpired();
			const data = (await res.json().catch(() => ({}))) as any;
			if (!res.ok || !data.success) {
				emitToast(data.message || t('toast.pwdFailed', undefined, lang), 'error');
			} else {
				setCurPwd('');
				setNewPwd('');
				setConfirmNewPwd('');
				setStoredUser({ ...user, has_password: true });
				emitToast(t('toast.pwdUpdated', undefined, lang), 'success');
			}
		} catch {
			emitToast(t('auth.networkError', undefined, lang), 'error');
		}
	};

	const signOutOtherDevices = async () => {
		if (!user) return;
		try {
			const res = await fetch('/api/auth/logout-all', {
				method: 'POST',
				credentials: 'same-origin',
			});
			if (res.status === 401) return handleSessionExpired();
			const data = (await res.json().catch(() => ({}))) as any;
			if (!res.ok || !data.success) {
				emitToast(data.message || 'Failed to sign out other devices', 'error');
			} else {
				emitToast(t('auth.signOutAllDone', undefined, lang), 'success');
			}
		} catch {
			emitToast(t('auth.networkError', undefined, lang), 'error');
		}
	};

	const start2faSetup = async () => {
		if (!user) return;
		try {
			const res = await fetch('/api/user/2fa/setup', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
			});
			if (res.status === 401) return handleSessionExpired();
			const data = (await res.json().catch(() => ({}))) as any;
			if (data.success) {
				setTwoFaSetupQr(data.qrDataUrl);
				setTwoFaSetupSecret(data.formattedSecret);
				try {
					sessionStorage.setItem(
						PENDING_2FA_STORAGE_KEY,
						JSON.stringify({
							email: user.email.toLowerCase(),
							qr: data.qrDataUrl,
							secret: data.formattedSecret,
							expiresAt: Date.now() + 15 * 60 * 1000,
						}),
					);
				} catch {}
			} else {
				emitToast(data.message || t('toast.twoFaSetupError', undefined, lang), 'error');
			}
		} catch {
			emitToast(t('auth.networkError', undefined, lang), 'error');
		}
	};

	const verify2faSetup = async () => {
		if (!user) return;
		try {
			const res = await fetch('/api/user/2fa/verify-setup', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ code: twoFaSetupCode }),
			});
			if (res.status === 401) return handleSessionExpired();
			const data = (await res.json().catch(() => ({}))) as any;
			if (!res.ok || !data.success) {
				emitToast(data.message || t('toast.twoFaInvalidCode', undefined, lang), 'error');
			} else {
				setStoredUser({ ...user, two_factor_enabled: true });
				clearPending2fa();
				emitToast(t('toast.twoFaEnabled', undefined, lang), 'success');
			}
		} catch {
			emitToast(t('auth.networkError', undefined, lang), 'error');
		}
	};

	const disable2fa = async () => {
		if (!user) return;
		try {
			const res = await fetch('/api/user/2fa/disable', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
			});
			if (res.status === 401) return handleSessionExpired();
			const data = (await res.json().catch(() => ({}))) as any;
			if (data.success) {
				setStoredUser({ ...user, two_factor_enabled: false });
				emitToast(t('toast.twoFaDisabled', undefined, lang), 'info');
			}
		} catch {
			emitToast(t('auth.networkError', undefined, lang), 'error');
		}
	};

	const openAccountTab = (tab: typeof accountTab) => {
		if (!user) return;
		setProfileName(user.full_name || '');
		setProfilePhone(user.phone_number || '');
		detectCountryFromPhone(user.phone_number || '');
		setProfileBranch(user.service_branch || '');
		setProfileAvatar(user.avatar_url || '');
		restorePending2fa(user.email);
		setAccountTab(tab);
		setDropdownOpen(false);
		setAccountOpen(true);
	};

	const selectAccountTheme = (next: ThemeMode) => {
		applyTheme(next);
		if (user) {
			fetch('/api/user/settings', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ theme: next }),
			})
				.then((r) => {
					if (r.status === 401) handleSessionExpired();
				})
				.catch(() => {});
		}
	};

	const totalFocusMins = (progress?.focusSessions || []).reduce((s, f) => s + (f.durationMinutes || 0), 0);
	const completedCount = Object.keys(progress?.completedMocks || {}).length;
	const streak = computeStreak(progress?.studyDates || []);
	const mistakesCount = (progress?.mistakes || []).length;

	return (
		<MotionProvider>
			{/* Exact original header controls: .lang-quick-toggle + .theme-quick-toggle + auth */}
			<button
				type="button"
				className="lang-quick-toggle"
				id="headerLangToggle"
				onClick={toggleLanguage}
				title={t(lang === 'th' ? 'lang.switchToEn' : 'lang.switchToTh', undefined, lang)}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<circle cx="12" cy="12" r="10" />
					<line x1="2" y1="12" x2="22" y2="12" />
					<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
				</svg>
				<span>{lang === 'th' ? 'TH' : 'EN'}</span>
			</button>

			<button
				type="button"
				className="theme-quick-toggle"
				id="headerThemeToggle"
				onClick={toggleTheme}
				title={t(isDarkResolved ? 'theme.toLight' : 'theme.toDark', undefined, lang)}
				aria-label={t(isDarkResolved ? 'theme.toLight' : 'theme.toDark', undefined, lang)}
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
			</button>

			{!user ? (
				<>
					<button
						type="button"
						className="btn btn-ghost nav-login-btn"
						onClick={() => openAuthWithMode('login')}
					>
						{t('nav.login', undefined, lang)}
					</button>
					<button
						type="button"
						className="btn btn-primary nav-join-btn"
						onClick={() => openAuthWithMode('register')}
					>
						{t('nav.join', undefined, lang)}
					</button>
				</>
			) : (
				<div className="user-menu-container" ref={dropdownRef}>
					<div className="user-pill" onClick={() => setDropdownOpen((o) => !o)} role="button" tabIndex={0}>
						{user.avatar_url ? (
							<img src={user.avatar_url} alt={user.full_name} className="user-avatar" referrerPolicy="no-referrer" />
						) : (
							<div className="user-avatar-fallback">
								{(user.full_name || user.email || 'U').charAt(0).toUpperCase()}
							</div>
						)}
						<span className="user-name">{user.full_name}</span>
						{user.service_branch ? (
							<BranchBadge branch={user.service_branch} extraClass="user-pill-badge" lang={lang} />
						) : user.role === 'admin' ? (
							<span className="badge badge-admin user-pill-badge">{t('nav.adminBadge', undefined, lang)}</span>
						) : null}
						<svg
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
							style={{ color: 'var(--text-muted)' }}
							aria-hidden="true"
						>
							<path d="m6 9 6 6 6-6" />
						</svg>
					</div>

					<AnimatePresence>
						{dropdownOpen && (
							<m.div
								className="dropdown-menu show"
								id="userDropdown"
								initial={{ opacity: 0, y: 6, scale: 0.98 }}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								exit={{ opacity: 0, y: 4, scale: 0.98 }}
								transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
							>
								<div style={{ padding: '10px 16px 12px', borderBottom: '1px solid var(--border)', marginBottom: 8 }}>
									<div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: 2 }}>
										{user.full_name}
									</div>
									<div style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
										{user.email}
									</div>
									{(user.role === 'admin' || user.service_branch) && (
										<div className="dropdown-user-badges">
											{user.role === 'admin' && <span className="badge badge-admin">{t('nav.adminBadge', undefined, lang)}</span>}
											<BranchBadge branch={user.service_branch} lang={lang} />
										</div>
									)}
								</div>

								<button type="button" className="dropdown-item" onClick={() => openAccountTab('personal')}>
									<svg className="dropdown-icon" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
									{t('nav.personal', undefined, lang)}
								</button>
								<button type="button" className="dropdown-item" onClick={() => openAccountTab('progress')}>
									<svg className="dropdown-icon" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>
									{t('nav.progress', undefined, lang)}
								</button>
								<button type="button" className="dropdown-item" onClick={() => openAccountTab('security')}>
									<svg className="dropdown-icon" viewBox="0 0 24 24"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
									{t('nav.security', undefined, lang)}
								</button>
								<button type="button" className="dropdown-item" onClick={() => openAccountTab('settings')}>
									<svg className="dropdown-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
									{t('nav.settings', undefined, lang)}
								</button>
								<div className="dropdown-divider" />
								<button
									type="button"
									className="dropdown-item"
									style={{ color: 'var(--accent-red)' }}
									onClick={handleLogout}
								>
									<svg className="dropdown-icon" viewBox="0 0 24 24" style={{ stroke: 'var(--accent-red)' }}>
										<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
										<polyline points="16 17 21 12 16 7" />
										<line x1="21" y1="12" x2="9" y2="12" />
									</svg>
									{t('nav.logout', undefined, lang)}
								</button>
							</m.div>
						)}
					</AnimatePresence>
				</div>
			)}

			{/* Auth Modal — rendered via Portal into document.body so header backdrop-filter never traps position:fixed */}
			{typeof document !== 'undefined' &&
				createPortal(
					<MotionProvider>
						<AnimatePresence>
							{authOpen && (
					<m.div
						className="modal-backdrop open"
						id="authModal"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.15 }}
						onClick={(e) => {
							if (e.target === e.currentTarget) closeAuthModal();
						}}
					>
						<m.div
							className="modal-box auth-modal-box"
							initial={{ opacity: 0, y: 12, scale: 0.98 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, y: 8, scale: 0.98 }}
							transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
						>
							<div className="modal-header" style={{ marginBottom: 16 }}>
								<div className="brand" style={{ pointerEvents: 'none' }}>
									<BrandSvg width={18} height={26} />
									<span>Astrebar</span>
								</div>
								<button type="button" className="btn btn-ghost modal-close-btn" onClick={closeAuthModal} aria-label="Close">
									<CloseIcon />
								</button>
							</div>

							<h2 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>
								{authMode === 'login' && t('auth.welcomeBack', undefined, lang)}
								{authMode === 'register' && t('auth.createAccountTitle', undefined, lang)}
								{authMode === '2fa' && t('auth.twoFaTitle', undefined, lang)}
								{authMode === 'forgot' && t('auth.forgotTitle', undefined, lang)}
							</h2>
							<p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 18 }}>
								{authMode === 'login' && t('auth.signInDesc', undefined, lang)}
								{authMode === 'register' && t('auth.signUpDesc', undefined, lang)}
								{authMode === '2fa' && t('auth.twoFaDesc', undefined, lang)}
								{authMode === 'forgot' && (forgotStep === 'reset' ? t('auth.forgotStep2Desc', undefined, lang) : t('auth.forgotDesc', undefined, lang))}
							</p>

							{authNoticeKey && (authMode === 'login' || authMode === 'register') && (
								<div className="auth-notice visible">
									<svg viewBox="0 0 24 24" aria-hidden="true">
										<rect x="3" y="11" width="18" height="11" rx="2" />
										<path d="M7 11V7a5 5 0 0 1 10 0v4" />
									</svg>
									<span>{t(authNoticeKey, undefined, lang)}</span>
								</div>
							)}

							<form onSubmit={submitAuth} noValidate={false}>
								{authMode === 'register' && (
									<div className="auth-form-group">
										<input
											type="text"
											className="auth-input"
											autoComplete="name"
											value={authName}
											onChange={(e) => {
												setAuthName(e.target.value);
												if (authError) setAuthError('');
											}}
											placeholder={t('auth.fullNamePh', undefined, lang)}
											required
										/>
									</div>
								)}
								{(authMode === 'login' || authMode === 'register' || authMode === 'forgot') && (
									<div className="auth-form-group">
										<input
											type="email"
											className="auth-input"
											autoComplete="email"
											value={authEmail}
											onChange={(e) => {
												setAuthEmail(e.target.value);
												if (authError) setAuthError('');
											}}
											placeholder={t('auth.emailPh', undefined, lang)}
											required
										/>
									</div>
								)}
								{(authMode === 'login' || authMode === 'register') && (
									<div className="auth-form-group">
										<div className="auth-password-wrap">
											<input
												type={showPassword ? 'text' : 'password'}
												className="auth-input"
												autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
												value={authPassword}
												onChange={(e) => {
													setAuthPassword(e.target.value);
													if (authError) setAuthError('');
												}}
												placeholder={t('auth.passwordPh', undefined, lang)}
												minLength={authMode === 'register' ? 6 : undefined}
												required
											/>
											<button
												type="button"
												className="auth-password-toggle"
												onClick={() => setShowPassword((s) => !s)}
												aria-label={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword', undefined, lang)}
												title={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword', undefined, lang)}
											>
												{showPassword ? (
													<svg viewBox="0 0 24 24" aria-hidden="true">
														<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
														<path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
														<line x1="1" y1="1" x2="23" y2="23" />
													</svg>
												) : (
													<svg viewBox="0 0 24 24" aria-hidden="true">
														<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
														<circle cx="12" cy="12" r="3" />
													</svg>
												)}
											</button>
										</div>
									</div>
								)}
								{authMode === 'login' && (
									<div className="auth-forgot-row">
										<button
											type="button"
											className="auth-link-btn"
											onClick={() => openAuthWithMode('forgot')}
										>
											{t('auth.forgotLink', undefined, lang)}
										</button>
									</div>
								)}
								{authMode === '2fa' && (
									<div className="auth-form-group">
										<input
											type="text"
											className="auth-input two-fa-login-input"
											inputMode="numeric"
											autoComplete="one-time-code"
											maxLength={6}
											value={twoFaCode}
											onChange={(e) => {
												setTwoFaCode(e.target.value.replace(/\D/g, '').slice(0, 6));
												if (authError) setAuthError('');
											}}
											placeholder="000000"
											autoFocus
											required
										/>
									</div>
								)}
								{authMode === 'forgot' && forgotStep === 'reset' && (
									<>
										{forgotChannelHint && <div className="forgot-info-banner" style={{ display: 'block', marginBottom: 10 }}>{forgotChannelHint}</div>}
										<div className="auth-form-group">
											<input
												type="text"
												className="auth-input two-fa-login-input"
												inputMode="numeric"
												autoComplete="one-time-code"
												maxLength={6}
												value={forgotCode}
												onChange={(e) => {
													setForgotCode(e.target.value.replace(/\D/g, '').slice(0, 6));
													if (authError) setAuthError('');
												}}
												placeholder="000000"
												required
											/>
										</div>
										<div className="auth-form-group">
											<input
												type="password"
												className="auth-input"
												autoComplete="new-password"
												minLength={6}
												value={forgotNewPwd}
												onChange={(e) => {
													setForgotNewPwd(e.target.value);
													if (authError) setAuthError('');
												}}
												placeholder={t('auth.forgotNewPwdPh', undefined, lang)}
												required
											/>
										</div>
										<div className="auth-form-group">
											<input
												type="password"
												className="auth-input"
												autoComplete="new-password"
												minLength={6}
												value={forgotConfirmPwd}
												onChange={(e) => {
													setForgotConfirmPwd(e.target.value);
													if (authError) setAuthError('');
												}}
												placeholder={t('auth.forgotConfirmPwdPh', undefined, lang)}
												required
											/>
										</div>
									</>
								)}
								{authError && (
									<div className="auth-error-msg visible" role="alert" style={{ marginBottom: 8 }}>
										{authError}
									</div>
								)}
								<button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={authBusy}>
									{authBusy
										? '...'
										: authMode === 'login'
											? t('auth.signInBtn', undefined, lang)
											: authMode === 'register'
												? t('auth.createAccountBtn', undefined, lang)
												: authMode === '2fa'
													? t('auth.twoFaVerifyBtn', undefined, lang)
													: forgotStep === 'send'
														? t('auth.forgotSendBtn', undefined, lang)
														: t('auth.forgotResetBtn', undefined, lang)}
								</button>
							</form>

							{(authMode === 'login' || authMode === 'register') ? (
								<>
									<div className="auth-toggle">
										<span onClick={() => openAuthWithMode(authMode === 'login' ? 'register' : 'login', authNoticeKey)}>
											{authMode === 'login' ? t('auth.noAccount', undefined, lang) : t('auth.haveAccount', undefined, lang)}
										</span>
									</div>
									<div className="auth-divider">{t('auth.or', undefined, lang)}</div>
									<button type="button" className="btn btn-discord" onClick={startDiscordOAuth} disabled={authBusy}>
										<svg viewBox="0 0 127.14 96.36" aria-hidden="true">
											<path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,45.91,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,45.91,96.12,53,91.08,65.69,84.69,65.69Z" />
										</svg>
										<span>{t('auth.discordBtn', undefined, lang)}</span>
									</button>
								</>
							) : (
								<div className="auth-toggle" style={{ marginTop: 14 }}>
									<span onClick={() => openAuthWithMode('login')}>{t('auth.twoFaBack', undefined, lang)}</span>
								</div>
							)}
						</m.div>
					</m.div>
				)}
						</AnimatePresence>

			{/* Account & Preferences Modal — exact 2-column .account-modal-box */}
			<AnimatePresence>
				{accountOpen && user && (
					<m.div
						className="modal-backdrop open"
						id="accountSettingsModal"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.15 }}
						onClick={(e) => {
							if (e.target === e.currentTarget) setAccountOpen(false);
						}}
					>
						<m.div
							className="modal-box account-modal-box"
							initial={{ opacity: 0, y: 12, scale: 0.98 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, y: 8, scale: 0.98 }}
							transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
						>
							<div className="account-modal-header">
								<div>
									<h2 style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>{t('acc.title', undefined, lang)}</h2>
									<p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('acc.subtitle', undefined, lang)}</p>
								</div>
								<button type="button" className="btn btn-ghost modal-close-btn" onClick={() => setAccountOpen(false)} aria-label="Close">
									<CloseIcon />
								</button>
							</div>

							<div className="account-modal-body">
								<div className="account-sidebar">
									<button type="button" className={`account-tab-btn ${accountTab === 'personal' ? 'active' : ''}`} onClick={() => setAccountTab('personal')}>
										<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
										<span className="account-tab-label-full">{t('acc.tabPersonal', undefined, lang)}</span>
										<span className="account-tab-label-short">{t('acc.tabPersonalShort', undefined, lang)}</span>
									</button>
									<button type="button" className={`account-tab-btn ${accountTab === 'security' ? 'active' : ''}`} onClick={() => setAccountTab('security')}>
										<svg viewBox="0 0 24 24"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
										<span className="account-tab-label-full">{t('acc.tabSecurity', undefined, lang)}</span>
										<span className="account-tab-label-short">{t('acc.tabSecurityShort', undefined, lang)}</span>
									</button>
									<button type="button" className={`account-tab-btn ${accountTab === 'progress' ? 'active' : ''}`} onClick={() => setAccountTab('progress')}>
										<svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>
										<span className="account-tab-label-full">{t('acc.tabProgress', undefined, lang)}</span>
										<span className="account-tab-label-short">{t('acc.tabProgressShort', undefined, lang)}</span>
									</button>
									<button type="button" className={`account-tab-btn ${accountTab === 'settings' ? 'active' : ''}`} onClick={() => setAccountTab('settings')}>
										<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
										<span className="account-tab-label-full">{t('acc.tabSettings', undefined, lang)}</span>
										<span className="account-tab-label-short">{t('acc.tabSettingsShort', undefined, lang)}</span>
									</button>
								</div>

								<div className="account-content-pane" ref={contentPaneRef}>
									{accountTab === 'personal' && (
										<div className="account-tab-panel active">
											<h3 className="panel-title">{t('acc.personalTitle', undefined, lang)}</h3>
											<p className="panel-desc">{t('acc.personalDesc', undefined, lang)}</p>

											<div className="profile-photo-container">
												<div>
													{profileAvatar ? (
														<img src={profileAvatar} alt="" className="profile-photo-preview" />
													) : (
														<div className="profile-photo-fallback">
															{(user.full_name || 'A').charAt(0).toUpperCase()}
														</div>
													)}
												</div>
												<div className="profile-photo-actions">
													<div className="profile-identity-row">
														<div style={{ fontWeight: 600, fontSize: 14 }}>{t('acc.profilePhoto', undefined, lang)}</div>
														<span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 5 }}>
															{user.role === 'admin' && <span className="badge badge-admin">{t('nav.adminBadge', undefined, lang)}</span>}
															<BranchBadge branch={profileBranch} lang={lang} />
														</span>
													</div>
													<div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('acc.profilePhotoHint', undefined, lang)}</div>
													<div className="profile-photo-btns">
														<label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
															<span>{t('acc.uploadPhoto', undefined, lang)}</span>
															<input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarUpload} />
														</label>
														{profileAvatar && (
															<button type="button" className="btn btn-ghost btn-sm" onClick={() => setProfileAvatar('')}>
																{t('acc.removePhoto', undefined, lang)}
															</button>
														)}
													</div>
												</div>
											</div>

											<form onSubmit={saveProfile}>
												<div className="form-group">
													<label>{t('acc.nameLabel', undefined, lang)}</label>
													<input type="text" value={profileName} onChange={(e) => setProfileName(e.target.value)} required />
												</div>

												<div className="form-group">
													<div className="branch-label-row">
														<label>{t('acc.branchLabel', undefined, lang)}</label>
														{profileBranch && (
															<button
																type="button"
																className="branch-clear-btn"
																onClick={() => setProfileBranch('')}
															>
																{t('acc.branchClear', undefined, lang)}
															</button>
														)}
													</div>
													<div className="branch-selector-grid">
														{BRANCHES.map((b) => (
															<button
																key={b.id}
																type="button"
																data-branch={b.id}
																aria-pressed={profileBranch === b.id}
																className={`branch-option-card ${profileBranch === b.id ? 'active' : ''}`}
																onClick={() => setProfileBranch((prev) => (prev === b.id ? '' : b.id))}
															>
																<span className="branch-option-dot">
																	<img src={b.img} alt="" className="branch-option-emblem" decoding="async" />
																</span>
																<span className="branch-option-name">{t(`badge.${b.id}`, undefined, lang)}</span>
																<span className="branch-option-check">
																	<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
																</span>
															</button>
														))}
													</div>
													<div className="form-hint">{t('acc.branchHint', undefined, lang)}</div>
												</div>

												<div className="form-group">
													<label>{t('acc.emailLabel', undefined, lang)}</label>
													<input type="email" value={user.email} readOnly style={{ opacity: 0.85, background: 'var(--bg)' }} />
												</div>

												<div className="form-group">
													<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
														<label style={{ marginBottom: 0 }}>
															{t('acc.phoneLabel', undefined, lang)} ({user.discord_id ? 'Discord DM OTP' : 'Email OTP'})
														</label>
														{user.phone_verified && (
															<span className="badge badge-success" style={{ fontSize: 10, padding: '2px 8px' }}>
																{t('acc.verified', undefined, lang)}
															</span>
														)}
													</div>
													<div className="phone-field-row">
														<div className="phone-input-wrapper" ref={countryWrapRef}>
															<button
																type="button"
																className="phone-country-btn"
																onClick={() => {
																	setCountryDropdownOpen((o) => !o);
																	setCountryQuery('');
																}}
																aria-haspopup="listbox"
																aria-expanded={countryDropdownOpen}
																title={`${selectedCountry.name} (${selectedCountry.dial})`}
															>
																<span className="phone-country-iso">{selectedCountry.iso}</span>
																<span className="phone-country-dial">{selectedCountry.dial}</span>
																<svg className="phone-country-chevron" viewBox="0 0 24 24" aria-hidden="true">
																	<polyline points="6 9 12 15 18 9" />
																</svg>
															</button>
															<input
																type="tel"
																className="phone-number-input"
																value={profilePhone}
																onChange={(e) => {
																	setProfilePhone(e.target.value);
																	detectCountryFromPhone(e.target.value);
																}}
																placeholder={`${selectedCountry.dial} 81 234 5678`}
																autoComplete="tel"
															/>
															{countryDropdownOpen && (
																<div className="phone-country-dropdown drop-up open" role="listbox">
																	<div className="phone-country-search-wrap">
																		<svg viewBox="0 0 24 24" aria-hidden="true">
																			<circle cx="11" cy="11" r="8" />
																			<line x1="21" y1="21" x2="16.65" y2="16.65" />
																		</svg>
																		<input
																			type="text"
																			className="phone-country-search"
																			value={countryQuery}
																			onChange={(e) => setCountryQuery(e.target.value)}
																			placeholder={t('acc.phoneSearchPh', undefined, lang)}
																			autoFocus
																		/>
																	</div>
																	<div className="phone-country-list">
																		{COUNTRY_CODES.filter((c) => {
																			const q = countryQuery.trim().toLowerCase();
																			if (!q) return true;
																			return `${c.iso} ${c.name} ${c.dial} ${c.aliases || ''}`.toLowerCase().includes(q);
																		}).map((c) => (
																			<button
																				key={c.iso}
																				type="button"
																				className={`phone-country-item ${c.iso === selectedCountry.iso ? 'selected' : ''}`}
																				role="option"
																				aria-selected={c.iso === selectedCountry.iso}
																				onClick={() => {
																					setSelectedCountry(c);
																					setCountryDropdownOpen(false);
																				}}
																			>
																				<span className="phone-country-item-left">
																					<span className="phone-country-iso">{c.iso}</span>
																					<span className="phone-country-item-name">{c.name}</span>
																				</span>
																				<span className="phone-country-item-dial">{c.dial}</span>
																			</button>
																		))}
																	</div>
																</div>
															)}
														</div>
														<button type="button" className="btn btn-outline phone-otp-send-btn" onClick={sendPhoneOtp}>
															{t('acc.phoneSendOtp', undefined, lang)}
														</button>
													</div>
													{phoneOtpStep && (
														<div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
															<span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{phoneOtpHint}</span>
															<div className="phone-otp-input-row">
																<input type="text" className="phone-otp-input" inputMode="numeric" maxLength={6} value={phoneOtpCode} onChange={(e) => setPhoneOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" />
																<button type="button" className="btn btn-primary btn-sm" onClick={verifyPhoneOtp}>Verify</button>
															</div>
														</div>
													)}
												</div>

												<button type="submit" className="btn btn-primary account-submit-btn">{t('acc.savePersonalBtn', undefined, lang)}</button>
											</form>
										</div>
									)}

									{accountTab === 'progress' && (
										<div className="account-tab-panel active">
											<h3 className="panel-title">{t('dash.title', undefined, lang)}</h3>
											<p className="panel-desc">{t('dash.subtitle', undefined, lang)}</p>
											<div className="acc-progress-stats">
												<div className="acc-progress-card">
													<div className="acc-progress-val">{completedCount} / 31</div>
													<div className="acc-progress-lbl">{t('dash.mocksCompleted', undefined, lang)}</div>
												</div>
												<div className="acc-progress-card">
													<div className="acc-progress-val">{totalFocusMins}m</div>
													<div className="acc-progress-lbl">{t('dash.focusTime', undefined, lang)}</div>
												</div>
												<div className="acc-progress-card">
													<div className="acc-progress-val">{streak}d</div>
													<div className="acc-progress-lbl">{t('dash.studyStreak', undefined, lang)}</div>
												</div>
												<div className="acc-progress-card">
													<div className="acc-progress-val">{mistakesCount}</div>
													<div className="acc-progress-lbl">{t('dash.mistakesReview', undefined, lang)}</div>
												</div>
											</div>
										</div>
									)}

									{accountTab === 'security' && (
										<div className="account-tab-panel active">
											<h3 className="panel-title">{t('acc.securityTitle', undefined, lang)}</h3>
											<p className="panel-desc">{t('acc.securityDesc', undefined, lang)}</p>

											<div className="security-card">
												<div className="security-card-header">
													<div>
														<h4 className="security-card-title">{t('acc.changePwdTitle', undefined, lang)}</h4>
														<p className="security-card-desc">{t('acc.changePwdDesc', undefined, lang)}</p>
													</div>
												</div>
												<form onSubmit={changePassword} style={{ marginTop: 12 }}>
													{user.has_password === false ? (
														<p className="form-hint" style={{ marginBottom: 10 }}>
															{t('auth.setPasswordHint', undefined, lang)}
														</p>
													) : (
														<div className="form-group">
															<label>{t('acc.currentPwdLabel', undefined, lang)}</label>
															<input type="password" autoComplete="current-password" value={curPwd} onChange={(e) => setCurPwd(e.target.value)} required />
														</div>
													)}
													<div className="form-group">
														<label>{t('acc.newPwdLabel', undefined, lang)}</label>
														<input type="password" autoComplete="new-password" minLength={6} value={newPwd} onChange={(e) => setNewPwd(e.target.value)} required />
													</div>
													<div className="form-group">
														<label>{t('auth.confirmNewPwdLabel', undefined, lang)}</label>
														<input type="password" autoComplete="new-password" minLength={6} value={confirmNewPwd} onChange={(e) => setConfirmNewPwd(e.target.value)} required />
													</div>
													<button type="submit" className="btn btn-primary account-submit-btn">{t('acc.updatePwdBtn', undefined, lang)}</button>
												</form>
											</div>

											<div className="security-card">
												<div className="security-card-header">
													<div>
														<div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
															<h4 className="security-card-title" style={{ marginBottom: 0 }}>{t('acc.twoFaTitle', undefined, lang)}</h4>
															<span className={`badge ${user.two_factor_enabled ? 'badge-success' : ''}`}>
																{t(user.two_factor_enabled ? 'acc.twoFaActive' : 'acc.twoFaDisabled', undefined, lang)}
															</span>
														</div>
														<p className="security-card-desc" style={{ marginTop: 4 }}>{t('acc.twoFaDesc', undefined, lang)}</p>
													</div>
													{user.two_factor_enabled ? (
														<button type="button" className="btn btn-outline btn-sm" onClick={disable2fa}>{t('acc.twoFaDisableBtn', undefined, lang)}</button>
													) : !twoFaSetupQr ? (
														<button type="button" className="btn btn-primary btn-sm" onClick={start2faSetup}>{t('acc.twoFaSetupBtn', undefined, lang)}</button>
													) : null}
												</div>
												{!user.two_factor_enabled && twoFaSetupQr && (
													<div className="two-fa-setup-box">
														<div className="qr-code-wrapper">
															<div className="qr-code-graphic">
																<img src={twoFaSetupQr} alt="2FA QR" />
															</div>
															<code className="secret-key-badge">{twoFaSetupSecret}</code>
														</div>
														<div className="two-fa-verify-row">
															<input type="text" id="twoFaCodeInput" inputMode="numeric" maxLength={6} value={twoFaSetupCode} onChange={(e) => setTwoFaSetupCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" />
															<button type="button" className="btn btn-primary btn-sm" onClick={verify2faSetup}>{t('acc.twoFaVerifyBtn', undefined, lang)}</button>
															<button type="button" className="btn btn-outline btn-sm" onClick={clearPending2fa}>{t('mock.cancel', undefined, lang)}</button>
														</div>
													</div>
												)}
											</div>

											<div className="security-card">
												<div className="security-card-header">
													<div>
														<h4 className="security-card-title">{t('auth.signOutAllBtn', undefined, lang)}</h4>
													</div>
													<button type="button" className="btn btn-outline btn-sm" onClick={signOutOtherDevices}>
														{t('auth.signOutAllBtn', undefined, lang)}
													</button>
												</div>
											</div>
										</div>
									)}

									{accountTab === 'settings' && (
										<div className="account-tab-panel active">
											<h3 className="panel-title">{t('acc.settingsTitle', undefined, lang)}</h3>
											<p className="panel-desc">{t('acc.settingsDesc', undefined, lang)}</p>
											<div className="form-group">
												<label>{t('acc.languageLabel', undefined, lang)}</label>
												<div className="lang-selector-grid">
													<button
														type="button"
														className={`lang-option-card ${lang === 'en' ? 'active' : ''}`}
														aria-pressed={lang === 'en'}
														onClick={() => setAppLanguage('en')}
													>
														<span>English</span>
													</button>
													<button
														type="button"
														className={`lang-option-card ${lang === 'th' ? 'active' : ''}`}
														aria-pressed={lang === 'th'}
														onClick={() => setAppLanguage('th')}
													>
														<span>ภาษาไทย</span>
													</button>
												</div>
											</div>
											<div className="form-group">
												<label>{t('acc.themeLabel', undefined, lang)}</label>
												<div className="theme-selector-grid">
													<button
														type="button"
														className={`theme-option-card ${theme === 'light' ? 'active' : ''}`}
														aria-pressed={theme === 'light'}
														onClick={() => selectAccountTheme('light')}
													>
														<svg viewBox="0 0 24 24" aria-hidden="true">
															<circle cx="12" cy="12" r="5" />
															<path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
														</svg>
														<span className="theme-option-name">{t('acc.themeLight', undefined, lang)}</span>
													</button>
													<button
														type="button"
														className={`theme-option-card ${theme === 'dark' ? 'active' : ''}`}
														aria-pressed={theme === 'dark'}
														onClick={() => selectAccountTheme('dark')}
													>
														<svg viewBox="0 0 24 24" aria-hidden="true">
															<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
														</svg>
														<span className="theme-option-name">{t('acc.themeDark', undefined, lang)}</span>
													</button>
													<button
														type="button"
														className={`theme-option-card ${theme === 'system' ? 'active' : ''}`}
														aria-pressed={theme === 'system'}
														onClick={() => selectAccountTheme('system')}
													>
														<svg viewBox="0 0 24 24" aria-hidden="true">
															<rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
															<line x1="8" y1="21" x2="16" y2="21" />
															<line x1="12" y1="17" x2="12" y2="21" />
														</svg>
														<span className="theme-option-name">{t('acc.themeSystem', undefined, lang)}</span>
													</button>
												</div>
											</div>
										</div>
									)}
								</div>
							</div>
						</m.div>
					</m.div>
				)}
			</AnimatePresence>

			{/* First-Login Branch Onboarding Modal — exact .branch-onboard-modal-box */}
			<AnimatePresence>
				{branchOnboardOpen && (
					<m.div
						className="modal-backdrop open"
						id="branchOnboardingModal"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={(e) => {
							if (e.target === e.currentTarget) saveBranchOnboarding(true);
						}}
					>
						<m.div className="modal-box branch-onboard-modal-box" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
							<div className="branch-onboard-top">
								<div className="branch-onboard-brand">
									<span className="branch-onboard-mark" aria-hidden="true">
										<BrandSvg width={18} height={26} />
									</span>
									<span className="branch-onboard-tag">{t('onboard.tag', undefined, lang)}</span>
								</div>
								<button type="button" className="btn btn-ghost modal-close-btn" onClick={() => saveBranchOnboarding(true)} aria-label="Close">
									<CloseIcon />
								</button>
							</div>

							<h2 className="branch-onboard-title" dangerouslySetInnerHTML={{ __html: t('onboard.title', undefined, lang) }} />
							<p className="branch-onboard-desc">{t('onboard.desc', undefined, lang)}</p>

							<div className="branch-onboard-list">
								{BRANCHES.map((b) => (
									<button
										key={b.id}
										type="button"
										data-branch={b.id}
										aria-pressed={branchOnboardChoice === b.id}
										className={`branch-option-card branch-onboard-card ${branchOnboardChoice === b.id ? 'active' : ''}`}
										onClick={() => setBranchOnboardChoice((prev) => (prev === b.id ? '' : b.id))}
									>
										<span className="branch-option-dot">
											<img src={b.img} alt="" className="branch-option-emblem" decoding="async" />
										</span>
										<span className="branch-option-name">{t(`badge.${b.id}`, undefined, lang)}</span>
										<span className="branch-option-check">
											<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
										</span>
									</button>
								))}
							</div>

							<div className="branch-onboard-actions">
								<button type="button" className="btn btn-ghost" onClick={() => saveBranchOnboarding(true)}>
									{t('onboard.skipBtn', undefined, lang)}
								</button>
								<button
									type="button"
									className="btn btn-primary"
									disabled={!branchOnboardChoice}
									onClick={() => saveBranchOnboarding(false)}
								>
									{t('onboard.confirmBtn', undefined, lang)}
								</button>
							</div>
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
