import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'motion/react';
import { MotionProvider } from './MotionPrimitives';
import { t, type Lang } from '../../lib/i18n';
import { COUNTRY_CODES, type CountryCode } from '../../lib/country-codes';
import {
	applyTheme,
	computeStreak,
	emitToast,
	getActiveLang,
	getStoredTheme,
	getStoredUser,
	getStudyProgress,
	saveStudyProgress,
	setAppLanguage,
	setStoredUser,
	type PublicUser,
	type ServiceBranchKey,
	type StudyProgressState,
	type ThemeMode,
} from '../../lib/store';

const DISCORD_CLIENT_ID = '1573746529884311582';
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
	const [twoFaChallenge, setTwoFaChallenge] = useState('');
	const [twoFaCode, setTwoFaCode] = useState('');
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
	const [twoFaSetupQr, setTwoFaSetupQr] = useState('');
	const [twoFaSetupSecret, setTwoFaSetupSecret] = useState('');
	const [twoFaSetupCode, setTwoFaSetupCode] = useState('');

	// One-time branch onboarding modal
	const [branchOnboardOpen, setBranchOnboardOpen] = useState(false);
	const [branchOnboardChoice, setBranchOnboardChoice] = useState<ServiceBranchKey>('');

	const dropdownRef = useRef<HTMLDivElement>(null);
	const countryWrapRef = useRef<HTMLDivElement>(null);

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

	useEffect(() => {
		const initialTheme = getStoredTheme();
		const initialUser = getStoredUser();
		setUser(initialUser);
		if (initialUser?.email) restorePending2fa(initialUser.email);
		setLang(getActiveLang());
		setTheme(initialTheme);
		setIsDarkResolved(resolveIsDark(initialTheme));
		setProgress(getStudyProgress());

		const params = new URLSearchParams(window.location.search);
		const code = params.get('code');
		if (code) {
			const cleanUrl = `${window.location.origin}${window.location.pathname}`;
			window.history.replaceState({}, '', cleanUrl);
			fetch('/api/auth/discord/token', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ code, redirect_uri: `${window.location.origin}/` }),
			})
				.then((r) => r.json())
				.then((data: any) => {
					if (data.success && data.requires_2fa) {
						setTwoFaChallenge(data.challenge_token);
						setAuthEmail(data.email || '');
						setAuthMode('2fa');
						setAuthOpen(true);
					} else if (data.success && data.user) {
						handleSignedInUser(data.user);
					} else {
						emitToast(data.message || 'Discord sign-in failed', 'error');
					}
				})
				.catch(() => emitToast('Discord sign-in failed', 'error'));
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
			const reg = Boolean((e as CustomEvent<{ registerMode?: boolean }>).detail?.registerMode);
			setAuthMode(reg ? 'register' : 'login');
			setAuthOpen(true);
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
		document.addEventListener('click', onDocClick);
		return () => {
			window.removeEventListener('astrebar:user', onUser);
			window.removeEventListener('astrebar:lang', onLang);
			window.removeEventListener('astrebar:theme', onTheme);
			window.removeEventListener('astrebar:progress', onProgress);
			window.removeEventListener('astrebar:open-auth', onOpenAuth);
			window.removeEventListener('astrebar:open-account', onOpenAccount);
			document.removeEventListener('click', onDocClick);
		};
	}, []);

	useEffect(() => {
		const anyOpen = authOpen || accountOpen || branchOnboardOpen;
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
	}, [authOpen, accountOpen, branchOnboardOpen]);

	const handleSignedInUser = (u: PublicUser) => {
		setStoredUser(u);
		setAuthOpen(false);
		emitToast(t('auth.welcomeBack', { name: u.full_name }, lang) || `Welcome, ${u.full_name}`, 'success');
		fetch('/api/user/progress/get', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: u.email, discord_id: u.discord_id }),
		})
			.then((r) => r.json())
			.then((d: any) => {
				if (d.success && d.progress) saveStudyProgress(d.progress, false);
			})
			.catch(() => {});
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
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email: user.email, theme: next }),
			}).catch(() => {});
		}
	};

	const toggleLanguage = () => setAppLanguage(lang === 'en' ? 'th' : 'en');

	const startDiscordOAuth = () => {
		const redirectUri = encodeURIComponent(`${window.location.origin}/`);
		window.location.href = `https://discord.com/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&response_type=code&redirect_uri=${redirectUri}&scope=identify%20guilds.join`;
	};

	const submitAuth = async (e: React.FormEvent) => {
		e.preventDefault();
		setAuthBusy(true);
		try {
			if (authMode === 'login') {
				const res = await fetch('/api/auth/login', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ email: authEmail, password: authPassword }),
				});
				const data = (await res.json()) as any;
				if (!res.ok || !data.success) emitToast(data.message || 'Invalid credentials', 'error');
				else if (data.requires_2fa) {
					setTwoFaChallenge(data.challenge_token);
					setAuthMode('2fa');
				} else if (data.user) handleSignedInUser(data.user);
			} else if (authMode === 'register') {
				const res = await fetch('/api/auth/register', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ fullName: authName, email: authEmail, password: authPassword }),
				});
				const data = (await res.json()) as any;
				if (!res.ok || !data.success) emitToast(data.message || 'Registration failed', 'error');
				else if (data.user) handleSignedInUser(data.user);
			} else if (authMode === '2fa') {
				const res = await fetch('/api/auth/2fa/verify-login', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ challenge_token: twoFaChallenge, code: twoFaCode }),
				});
				const data = (await res.json()) as any;
				if (!res.ok || !data.success) emitToast(data.message || 'Invalid 2FA code', 'error');
				else if (data.user) handleSignedInUser(data.user);
			} else if (authMode === 'forgot') {
				if (forgotStep === 'send') {
					const res = await fetch('/api/auth/forgot-password/send', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ email: authEmail }),
					});
					const data = (await res.json()) as any;
					if (!res.ok || !data.success) emitToast(data.message || 'Failed to send reset code', 'error');
					else {
						setForgotStep('reset');
						const devHint = data.dev_otp ? ` (Dev OTP: ${data.dev_otp})` : '';
						setForgotChannelHint(`Ref: ${data.ref_code} • ${data.destination}${devHint}`);
						emitToast(`Reset code sent (Ref: ${data.ref_code})`, 'success');
					}
				} else {
					if (forgotNewPwd !== forgotConfirmPwd) {
						emitToast('Passwords do not match', 'error');
						return;
					}
					const res = await fetch('/api/auth/forgot-password/reset', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ email: authEmail, code: forgotCode, new_password: forgotNewPwd }),
					});
					const data = (await res.json()) as any;
					if (!res.ok || !data.success) emitToast(data.message || 'Reset failed', 'error');
					else {
						emitToast('Password reset successfully', 'success');
						setAuthMode('login');
						setForgotStep('send');
					}
				}
			}
		} finally {
			setAuthBusy(false);
		}
	};

	const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;
		if (file.size > 2 * 1024 * 1024) {
			emitToast('Please choose an image under 2 MB', 'error');
			return;
		}
		const reader = new FileReader();
		reader.onload = () => setProfileAvatar(String(reader.result || ''));
		reader.readAsDataURL(file);
	};

	const sendPhoneOtp = async () => {
		if (!user) return;
		const fullPhone = formatPhoneWithCountry(profilePhone, selectedCountry);
		const res = await fetch('/api/user/phone/send-otp', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: user.email, discord_id: user.discord_id, phone_number: fullPhone }),
		});
		const data = (await res.json()) as any;
		if (!res.ok || !data.success) {
			emitToast(data.message || 'Failed to send OTP', 'error');
			return;
		}
		if (data.phone_e164) setProfilePhone(data.phone_e164);
		setPhoneOtpStep(true);
		const devHint = data.dev_otp ? ` (Dev OTP: ${data.dev_otp})` : '';
		setPhoneOtpHint(`Ref: ${data.ref_code} • ${data.destination}${devHint}`);
		emitToast(`OTP sent via ${data.destination}`, 'success');
	};

	const verifyPhoneOtp = async () => {
		if (!user) return;
		const fullPhone = formatPhoneWithCountry(profilePhone, selectedCountry);
		const res = await fetch('/api/user/phone/verify-otp', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				email: user.email,
				discord_id: user.discord_id,
				phone_number: fullPhone,
				code: phoneOtpCode,
			}),
		});
		const data = (await res.json()) as any;
		if (!res.ok || !data.success) {
			emitToast(data.message || 'Invalid OTP', 'error');
			return;
		}
		if (data.user) setStoredUser(data.user);
		setPhoneOtpStep(false);
		setPhoneOtpCode('');
		emitToast('Phone number verified', 'success');
	};

	const saveProfile = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!user) return;
		const phoneChanged = profilePhone.trim() !== (user.phone_number || '').trim();
		const res = await fetch('/api/user/profile', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				email: user.email,
				discord_id: user.discord_id,
				full_name: profileName,
				avatar_url: profileAvatar,
				service_branch: profileBranch,
				branch_onboarded: true,
				...(phoneChanged && !profilePhone.trim() ? { phone_number: '' } : {}),
			}),
		});
		const data = (await res.json()) as any;
		if (!res.ok || !data.success) {
			emitToast(data.message || 'Failed to update profile', 'error');
			return;
		}
		if (data.user) setStoredUser(data.user);
		emitToast('Profile saved', 'success');
	};

	const saveBranchOnboarding = async (skip = false) => {
		if (!user) return;
		const res = await fetch('/api/user/profile', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				email: user.email,
				discord_id: user.discord_id,
				service_branch: skip ? '' : branchOnboardChoice,
				branch_onboarded: true,
			}),
		});
		const data = (await res.json()) as any;
		if (data.success && data.user) setStoredUser(data.user);
		setBranchOnboardOpen(false);
	};

	const changePassword = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!user) return;
		const res = await fetch('/api/user/change-password', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: user.email, current_password: curPwd, new_password: newPwd }),
		});
		const data = (await res.json()) as any;
		if (!res.ok || !data.success) emitToast(data.message || 'Failed to change password', 'error');
		else {
			setCurPwd('');
			setNewPwd('');
			emitToast('Password updated', 'success');
		}
	};

	const start2faSetup = async () => {
		if (!user) return;
		const res = await fetch('/api/user/2fa/setup', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: user.email }),
		});
		const data = (await res.json()) as any;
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
		}
	};

	const verify2faSetup = async () => {
		if (!user) return;
		const res = await fetch('/api/user/2fa/verify-setup', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: user.email, code: twoFaSetupCode }),
		});
		const data = (await res.json()) as any;
		if (!res.ok || !data.success) emitToast(data.message || 'Invalid 2FA code', 'error');
		else {
			setStoredUser({ ...user, two_factor_enabled: true });
			clearPending2fa();
			emitToast('Two-Factor Authentication enabled', 'success');
		}
	};

	const disable2fa = async () => {
		if (!user) return;
		const res = await fetch('/api/user/2fa/disable', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: user.email }),
		});
		const data = (await res.json()) as any;
		if (data.success) {
			setStoredUser({ ...user, two_factor_enabled: false });
			emitToast('Two-Factor Authentication disabled', 'info');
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

	const totalFocusMins = (progress?.focusSessions || []).reduce((s, f) => s + (f.durationMinutes || 0), 0);
	const completedCount = Object.keys(progress?.completedMocks || {}).length;
	const streak = computeStreak(progress?.studyDates || []);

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
						className="btn btn-ghost"
						onClick={() => {
							setAuthMode('login');
							setAuthOpen(true);
						}}
					>
						{t('nav.login', undefined, lang)}
					</button>
					<button
						type="button"
						className="btn btn-primary"
						onClick={() => {
							setAuthMode('register');
							setAuthOpen(true);
						}}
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
									onClick={() => {
										setStoredUser(null);
										setDropdownOpen(false);
										emitToast(t('nav.logout', undefined, lang), 'info');
									}}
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
							if (e.target === e.currentTarget) setAuthOpen(false);
						}}
					>
						<m.div
							className="modal-box auth-modal-box"
							initial={{ opacity: 0, y: 12, scale: 0.98 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, y: 8, scale: 0.98 }}
							transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
						>
							<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
								<div className="brand" style={{ pointerEvents: 'none' }}>
									<BrandSvg width={18} height={26} />
									<span>Astrebar</span>
								</div>
								<button type="button" className="btn btn-ghost modal-close-btn" onClick={() => setAuthOpen(false)} aria-label="Close">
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
								{authMode === 'forgot' && t('auth.forgotDesc', undefined, lang)}
							</p>

							<form onSubmit={submitAuth}>
								{authMode === 'register' && (
									<div className="auth-form-group">
										<input
											type="text"
											className="auth-input"
											value={authName}
											onChange={(e) => setAuthName(e.target.value)}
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
											value={authEmail}
											onChange={(e) => setAuthEmail(e.target.value)}
											placeholder={t('auth.emailPh', undefined, lang)}
											required
										/>
									</div>
								)}
								{(authMode === 'login' || authMode === 'register') && (
									<div className="auth-form-group">
										<input
											type="password"
											className="auth-input"
											value={authPassword}
											onChange={(e) => setAuthPassword(e.target.value)}
											placeholder={t('auth.passwordPh', undefined, lang)}
											minLength={6}
											required
										/>
									</div>
								)}
								{authMode === 'login' && (
									<div className="auth-forgot-row">
										<button
											type="button"
											className="auth-link-btn"
											onClick={() => {
												setForgotStep('send');
												setAuthMode('forgot');
											}}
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
											maxLength={6}
											value={twoFaCode}
											onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
											placeholder="000000"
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
												maxLength={6}
												value={forgotCode}
												onChange={(e) => setForgotCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
												placeholder="000000"
												required
											/>
										</div>
										<div className="auth-form-group">
											<input
												type="password"
												className="auth-input"
												minLength={6}
												value={forgotNewPwd}
												onChange={(e) => setForgotNewPwd(e.target.value)}
												placeholder={t('auth.forgotNewPwdPh', undefined, lang)}
												required
											/>
										</div>
										<div className="auth-form-group">
											<input
												type="password"
												className="auth-input"
												minLength={6}
												value={forgotConfirmPwd}
												onChange={(e) => setForgotConfirmPwd(e.target.value)}
												placeholder={t('auth.forgotConfirmPwdPh', undefined, lang)}
												required
											/>
										</div>
									</>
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
										<span onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
											{authMode === 'login' ? t('auth.noAccount', undefined, lang) : t('auth.haveAccount', undefined, lang)}
										</span>
									</div>
									<div className="auth-divider">{t('auth.or', undefined, lang)}</div>
									<button type="button" className="btn btn-discord" onClick={startDiscordOAuth}>
										<svg viewBox="0 0 127.14 96.36" aria-hidden="true">
											<path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,45.91,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,45.91,96.12,53,91.08,65.69,84.69,65.69Z" />
										</svg>
										<span>{t('auth.discordBtn', undefined, lang)}</span>
									</button>
								</>
							) : (
								<div className="auth-toggle" style={{ marginTop: 14 }}>
									<span onClick={() => setAuthMode('login')}>{t('auth.twoFaBack', undefined, lang)}</span>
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
										<span>{t('acc.tabPersonal', undefined, lang)}</span>
									</button>
									<button type="button" className={`account-tab-btn ${accountTab === 'security' ? 'active' : ''}`} onClick={() => setAccountTab('security')}>
										<svg viewBox="0 0 24 24"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
										<span>{t('acc.tabSecurity', undefined, lang)}</span>
									</button>
									<button type="button" className={`account-tab-btn ${accountTab === 'progress' ? 'active' : ''}`} onClick={() => setAccountTab('progress')}>
										<svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>
										<span>{t('acc.tabProgress', undefined, lang)}</span>
									</button>
									<button type="button" className={`account-tab-btn ${accountTab === 'settings' ? 'active' : ''}`} onClick={() => setAccountTab('settings')}>
										<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
										<span>{t('acc.tabSettings', undefined, lang)}</span>
									</button>
								</div>

								<div className="account-content-pane">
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
													<label>{t('acc.branchLabel', undefined, lang)}</label>
													<div className="branch-selector-grid">
														{BRANCHES.map((b) => (
															<button
																key={b.id}
																type="button"
																className={`branch-option-card ${profileBranch === b.id ? 'active' : ''}`}
																onClick={() => setProfileBranch(b.id)}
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
															<div style={{ display: 'flex', gap: 8 }}>
																<input type="text" inputMode="numeric" maxLength={6} value={phoneOtpCode} onChange={(e) => setPhoneOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" />
																<button type="button" className="btn btn-primary btn-sm" onClick={verifyPhoneOtp}>Verify</button>
															</div>
														</div>
													)}
												</div>

												<button type="submit" className="btn btn-primary">{t('acc.savePersonalBtn', undefined, lang)}</button>
											</form>
										</div>
									)}

									{accountTab === 'progress' && (
										<div className="account-tab-panel active">
											<h3 className="panel-title">{t('dash.title', undefined, lang)}</h3>
											<p className="panel-desc">{t('dash.subtitle', undefined, lang)}</p>
											<div className="about-stats-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
												<div className="about-stat-card">
													<div className="about-stat-value">{completedCount} / 75</div>
													<div className="about-stat-label">{t('dash.mocksCompleted', undefined, lang)}</div>
												</div>
												<div className="about-stat-card">
													<div className="about-stat-value">{totalFocusMins}m</div>
													<div className="about-stat-label">{t('dash.focusTime', undefined, lang)}</div>
												</div>
												<div className="about-stat-card">
													<div className="about-stat-value">{streak}d</div>
													<div className="about-stat-label">{t('dash.studyStreak', undefined, lang)}</div>
												</div>
											</div>
										</div>
									)}

									{accountTab === 'security' && (
										<div className="account-tab-panel active">
											<h3 className="panel-title">{t('acc.securityTitle', undefined, lang)}</h3>
											<p className="panel-desc">{t('acc.securityDesc', undefined, lang)}</p>
											<form onSubmit={changePassword} style={{ marginBottom: 20 }}>
												<div className="form-group">
													<label>{t('acc.currentPwdLabel', undefined, lang)}</label>
													<input type="password" value={curPwd} onChange={(e) => setCurPwd(e.target.value)} />
												</div>
												<div className="form-group">
													<label>{t('acc.newPwdLabel', undefined, lang)}</label>
													<input type="password" minLength={6} value={newPwd} onChange={(e) => setNewPwd(e.target.value)} required />
												</div>
												<button type="submit" className="btn btn-primary btn-sm">{t('acc.updatePwdBtn', undefined, lang)}</button>
											</form>

											<div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
												<h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>{t('acc.twoFaTitle', undefined, lang)}</h4>
												{user.two_factor_enabled ? (
													<button type="button" className="btn btn-outline btn-sm" onClick={disable2fa}>{t('acc.twoFaDisableBtn', undefined, lang)}</button>
												) : twoFaSetupQr ? (
													<div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
														<img src={twoFaSetupQr} alt="2FA QR" style={{ width: 160, height: 160, borderRadius: 6, background: '#fff', padding: 6 }} />
														<code style={{ fontSize: 13 }}>{twoFaSetupSecret}</code>
														<div style={{ display: 'flex', gap: 8 }}>
															<input type="text" inputMode="numeric" maxLength={6} value={twoFaSetupCode} onChange={(e) => setTwoFaSetupCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" />
															<button type="button" className="btn btn-primary btn-sm" onClick={verify2faSetup}>{t('acc.twoFaVerifyBtn', undefined, lang)}</button>
															<button type="button" className="btn btn-outline btn-sm" onClick={clearPending2fa}>{t('mock.cancel', undefined, lang)}</button>
														</div>
													</div>
												) : (
													<button type="button" className="btn btn-primary btn-sm" onClick={start2faSetup}>{t('acc.twoFaSetupBtn', undefined, lang)}</button>
												)}
											</div>
										</div>
									)}

									{accountTab === 'settings' && (
										<div className="account-tab-panel active">
											<h3 className="panel-title">{t('acc.settingsTitle', undefined, lang)}</h3>
											<p className="panel-desc">{t('acc.settingsDesc', undefined, lang)}</p>
											<div className="form-group">
												<label>{t('acc.languageLabel', undefined, lang)}</label>
												<select value={lang} onChange={(e) => setAppLanguage(e.target.value as Lang)}>
													<option value="en">English</option>
													<option value="th">ภาษาไทย</option>
												</select>
											</div>
											<div className="form-group">
												<label>{t('acc.themeLabel', undefined, lang)}</label>
												<select value={theme} onChange={(e) => applyTheme(e.target.value as ThemeMode)}>
													<option value="system">{t('acc.themeSystem', undefined, lang)}</option>
													<option value="light">{t('acc.themeLight', undefined, lang)}</option>
													<option value="dark">{t('acc.themeDark', undefined, lang)}</option>
												</select>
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
										className={`branch-option-card branch-onboard-card ${branchOnboardChoice === b.id ? 'active' : ''}`}
										onClick={() => setBranchOnboardChoice(b.id)}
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
