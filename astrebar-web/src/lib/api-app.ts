import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import QRCode from 'qrcode';
import {
	formatSecretKey,
	generateOtpRef,
	generateSessionToken,
	generateSixDigitOtp,
	generateTotpSecret,
	hashOtpCode,
	hashPassword,
	hashSessionToken,
	isValidEmail,
	normalizeE164Phone,
	randomHex,
	timingSafeHexEqual,
	validateMobilePhone,
	verifyPassword,
	verifyTotpCode,
} from './crypto';
import { DEFAULT_PRACTICE_LESSONS, type PracticeLesson } from './default-lessons';

export interface WorkerEnv {
	DB: D1Database;
	PDF_BUCKET: R2Bucket;
	DISCORD_CLIENT_ID?: string;
	DISCORD_CLIENT_SECRET?: string;
	DISCORD_BOT_TOKEN?: string;
	DISCORD_OTP_BOT_TOKEN?: string;
	DISCORD_GUILD_ID?: string;
	DISCORD_AUTO_ROLE_ID?: string;
	RESEND_API_KEY?: string;
	SMTP_FROM?: string;
}

interface UserRow {
	id: number;
	discord_id: string | null;
	email: string;
	password_hash: string | null;
	full_name: string;
	avatar_url: string | null;
	phone_number: string | null;
	phone_verified: number;
	two_factor_enabled: number;
	two_factor_secret: string | null;
	language: string;
	theme: string;
	preferences: string | null;
	role: string;
	service_branch: string | null;
	branch_onboarded: number;
	created_at: string;
	last_login_at: string;
}

export interface StudyProgress {
	completedMocks: Record<string, { score?: number; total?: number; completedAt: string }>;
	bookmarkedMocks: string[];
	checklistByBranch: Record<string, Record<string, boolean>>;
	focusSessions: Array<{
		id: number;
		lessonTitle: string;
		durationMinutes: number;
		completedAt: string;
	}>;
	mistakes: Array<{
		key: string;
		lessonId: string;
		qIdx: number;
		q: string;
		options: string[];
		answer: number;
		explanation: string;
		lang: string;
		missedAt: string;
	}>;
	quizStats: { totalAnswered: number; totalCorrect: number };
	studyDates: string[];
	examDates: Record<string, string>;
}

const VALID_SERVICE_BRANCHES = new Set(['', 'army', 'navy', 'airforce', 'police']);

function normalizeServiceBranch(val: unknown): string {
	const v = String(val || '').trim().toLowerCase();
	return VALID_SERVICE_BRANCHES.has(v) ? v : '';
}

function defaultStudyProgress(): StudyProgress {
	return {
		completedMocks: {},
		bookmarkedMocks: [],
		checklistByBranch: {},
		focusSessions: [],
		mistakes: [],
		quizStats: { totalAnswered: 0, totalCorrect: 0 },
		studyDates: [],
		examDates: {},
	};
}

function normalizeStudyProgress(raw: unknown): StudyProgress {
	const base = defaultStudyProgress();
	if (!raw || typeof raw !== 'object') return base;
	const r = raw as Record<string, unknown>;
	const qs = (r.quizStats && typeof r.quizStats === 'object' ? r.quizStats : {}) as Record<string, unknown>;
	return {
		completedMocks:
			r.completedMocks && typeof r.completedMocks === 'object' && !Array.isArray(r.completedMocks)
				? (r.completedMocks as StudyProgress['completedMocks'])
				: {},
		bookmarkedMocks: Array.isArray(r.bookmarkedMocks)
			? [...new Set(r.bookmarkedMocks.map(String))]
			: [],
		checklistByBranch:
			r.checklistByBranch && typeof r.checklistByBranch === 'object' && !Array.isArray(r.checklistByBranch)
				? (r.checklistByBranch as StudyProgress['checklistByBranch'])
				: {},
		focusSessions: Array.isArray(r.focusSessions)
			? (r.focusSessions as StudyProgress['focusSessions']).slice(0, 200)
			: [],
		mistakes: Array.isArray(r.mistakes)
			? (r.mistakes as StudyProgress['mistakes']).slice(0, 200)
			: [],
		quizStats: {
			totalAnswered: Math.max(0, Number(qs.totalAnswered) || 0),
			totalCorrect: Math.max(0, Number(qs.totalCorrect) || 0),
		},
		studyDates: Array.isArray(r.studyDates)
			? [...new Set(r.studyDates.map(String))].sort().slice(-365)
			: [],
		examDates:
			r.examDates && typeof r.examDates === 'object' && !Array.isArray(r.examDates)
				? (r.examDates as Record<string, string>)
				: {},
	};
}

const SESSION_COOKIE = 'astrebar_session';
const OAUTH_STATE_COOKIE = 'astrebar_oauth_state';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SESSION_TTL_SEC = 30 * 24 * 60 * 60;
const SESSION_TOUCH_INTERVAL_MS = 24 * 60 * 60 * 1000;
const LOGIN_LOCK_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_LOCK_DURATION_MS = 5 * 60 * 1000;
const LOGIN_MAX_FAILS = 8;

let sessionsTableInitialized = false;

async function ensureSessionsTable(db: D1Database): Promise<void> {
	if (sessionsTableInitialized) return;
	try {
		await db
			.prepare(
				`CREATE TABLE IF NOT EXISTS user_sessions (
          token_hash TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL,
          created_at INTEGER NOT NULL,
          expires_at INTEGER NOT NULL,
          last_seen_at INTEGER NOT NULL,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )`,
			)
			.run();
		await db.prepare('CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions (user_id)').run();
		await db.prepare('CREATE INDEX IF NOT EXISTS idx_user_sessions_expires ON user_sessions (expires_at)').run();
		sessionsTableInitialized = true;
	} catch (err) {
		sessionsTableInitialized = false;
		throw err;
	}
}

function isSecureRequest(reqUrl: string): boolean {
	try {
		return new URL(reqUrl).protocol === 'https:';
	} catch {
		return false;
	}
}

function sanitizeReturnTo(raw: unknown): string {
	const s = String(raw || '').trim();
	if (!s || s.length > 300 || !s.startsWith('/') || s.startsWith('//')) return '/';
	return s;
}

function setSessionCookie(c: Context, rawToken: string): void {
	setCookie(c, SESSION_COOKIE, rawToken, {
		httpOnly: true,
		sameSite: 'Lax',
		path: '/',
		maxAge: SESSION_TTL_SEC,
		secure: isSecureRequest(c.req.url),
	});
}

function clearSessionCookie(c: Context): void {
	deleteCookie(c, SESSION_COOKIE, {
		path: '/',
		httpOnly: true,
		sameSite: 'Lax',
		secure: isSecureRequest(c.req.url),
	});
}

async function createUserSession(c: Context, db: D1Database, userId: number): Promise<string> {
	await ensureSessionsTable(db);
	const rawToken = generateSessionToken();
	const tokenHash = hashSessionToken(rawToken);
	const now = Date.now();
	await db
		.prepare(
			'INSERT INTO user_sessions (token_hash, user_id, created_at, expires_at, last_seen_at) VALUES (?, ?, ?, ?, ?)',
		)
		.bind(tokenHash, userId, now, now + SESSION_TTL_MS, now)
		.run();
	await db
		.prepare('DELETE FROM user_sessions WHERE user_id = ? AND expires_at <= ?')
		.bind(userId, now)
		.run()
		.catch(() => {});
	setSessionCookie(c, rawToken);
	return tokenHash;
}

interface SessionContext {
	user: UserRow;
	tokenHash: string;
}

async function getSessionContext(c: Context, db: D1Database): Promise<SessionContext | null> {
	const rawToken = getCookie(c, SESSION_COOKIE);
	if (!rawToken || !/^[a-f0-9]{64}$/i.test(rawToken)) {
		return null;
	}
	await ensureSessionsTable(db);
	const tokenHash = hashSessionToken(rawToken);
	const row = await db
		.prepare(
			`SELECT u.*, s.token_hash AS __token_hash, s.expires_at AS __expires_at, s.last_seen_at AS __last_seen_at
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?
       LIMIT 1`,
		)
		.bind(tokenHash)
		.first<UserRow & { __token_hash: string; __expires_at: number; __last_seen_at: number }>();

	const now = Date.now();
	if (!row || row.__expires_at <= now) {
		if (row) {
			await db.prepare('DELETE FROM user_sessions WHERE token_hash = ?').bind(tokenHash).run().catch(() => {});
		}
		clearSessionCookie(c);
		return null;
	}

	if (now - row.__last_seen_at > SESSION_TOUCH_INTERVAL_MS) {
		await db
			.prepare('UPDATE user_sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?')
			.bind(now, now + SESSION_TTL_MS, tokenHash)
			.run()
			.catch(() => {});
		setSessionCookie(c, rawToken);
	}

	return {
		user: row,
		tokenHash: row.__token_hash,
	};
}

async function revokeCurrentSession(c: Context, db: D1Database): Promise<void> {
	const rawToken = getCookie(c, SESSION_COOKIE);
	if (rawToken && /^[a-f0-9]{64}$/i.test(rawToken)) {
		await ensureSessionsTable(db);
		const tokenHash = hashSessionToken(rawToken);
		await db.prepare('DELETE FROM user_sessions WHERE token_hash = ?').bind(tokenHash).run().catch(() => {});
	}
	clearSessionCookie(c);
}

async function revokeUserSessions(db: D1Database, userId: number, keepTokenHash?: string): Promise<void> {
	await ensureSessionsTable(db);
	if (keepTokenHash) {
		await db
			.prepare('DELETE FROM user_sessions WHERE user_id = ? AND token_hash != ?')
			.bind(userId, keepTokenHash)
			.run();
	} else {
		await db.prepare('DELETE FROM user_sessions WHERE user_id = ?').bind(userId).run();
	}
}

function unauthorizedResponse(c: Context) {
	c.header('Cache-Control', 'no-store');
	return c.json(
		{ success: false, code: 'UNAUTHORIZED', message: 'Authentication required. Please sign in.' },
		401,
	);
}

function forbiddenResponse(c: Context, message = 'Administrator access required.') {
	return c.json({ success: false, code: 'FORBIDDEN', message }, 403);
}

function buildPublicUser(u: UserRow) {
	let prefs = { examReminders: true, timerChime: true, autoSave: true };
	try {
		if (u.preferences) {
			prefs = { ...prefs, ...JSON.parse(u.preferences) };
		}
	} catch {}
	return {
		id: u.id,
		discord_id: u.discord_id || '',
		email: u.email,
		full_name: u.full_name,
		avatar_url: u.avatar_url || '',
		phone_number: u.phone_number || '',
		phone_verified: Boolean(u.phone_verified && u.phone_number),
		has_password: Boolean(u.password_hash),
		role: u.role || 'student',
		service_branch: normalizeServiceBranch(u.service_branch),
		branch_onboarded: Boolean(u.branch_onboarded),
		two_factor_enabled: Boolean(u.two_factor_enabled && u.two_factor_secret),
		language: u.language || 'en',
		theme: u.theme || 'system',
		preferences: prefs,
	};
}

async function findUser(db: D1Database, email?: string, discordId?: string): Promise<UserRow | null> {
	const cleanEmail = String(email || '').trim().toLowerCase();
	const cleanDiscord = String(discordId || '').trim();
	if (!cleanEmail && !cleanDiscord) return null;

	const row = await db
		.prepare(
			`SELECT * FROM users
       WHERE (discord_id IS NOT NULL AND discord_id != '' AND discord_id = ?)
          OR (email IS NOT NULL AND lower(email) = ?)
       LIMIT 1`,
		)
		.bind(cleanDiscord || '__none__', cleanEmail || '__none__')
		.first<UserRow>();
	return row || null;
}

async function putChallenge(
	db: D1Database,
	otpKey: string,
	kind: string,
	payload: unknown,
	expiresAt: number,
	cooldownUntil = 0,
) {
	await db
		.prepare(
			`INSERT INTO otp_challenges (otp_key, kind, payload_json, expires_at, cooldown_until)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(otp_key) DO UPDATE SET
         kind = excluded.kind,
         payload_json = excluded.payload_json,
         expires_at = excluded.expires_at,
         cooldown_until = excluded.cooldown_until`,
		)
		.bind(otpKey, kind, JSON.stringify(payload), expiresAt, cooldownUntil)
		.run();
}

async function getChallenge<T>(db: D1Database, otpKey: string) {
	const row = await db
		.prepare('SELECT otp_key, kind, payload_json, expires_at, cooldown_until FROM otp_challenges WHERE otp_key = ?')
		.bind(otpKey)
		.first<{
			otp_key: string;
			kind: string;
			payload_json: string;
			expires_at: number;
			cooldown_until: number;
		}>();
	if (!row) return null;
	return {
		...row,
		payload: JSON.parse(row.payload_json) as T,
	};
}

async function deleteChallenge(db: D1Database, otpKey: string) {
	await db.prepare('DELETE FROM otp_challenges WHERE otp_key = ?').bind(otpKey).run();
}

async function sendDiscordDm(
	env: WorkerEnv,
	discordId: string,
	title: string,
	description: string,
	code: string,
	refCode: string,
) {
	const botToken = env.DISCORD_OTP_BOT_TOKEN || env.DISCORD_BOT_TOKEN || '';
	if (!botToken) throw new Error('Discord OTP bot token is not configured');

	const dmChanRes = await fetch('https://discord.com/api/v10/users/@me/channels', {
		method: 'POST',
		headers: {
			Authorization: `Bot ${botToken}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({ recipient_id: String(discordId) }),
	});
	if (!dmChanRes.ok) {
		const errText = await dmChanRes.text();
		const err = new Error(`Discord DM channel error (${dmChanRes.status}): ${errText}`) as Error & { code?: string };
		if (errText.includes('50007') || dmChanRes.status === 403) err.code = 'DISCORD_DM_CLOSED';
		throw err;
	}
	const dmChannel = (await dmChanRes.json()) as { id: string };
	const msgRes = await fetch(`https://discord.com/api/v10/channels/${dmChannel.id}/messages`, {
		method: 'POST',
		headers: {
			Authorization: `Bot ${botToken}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			embeds: [
				{
					title,
					description,
					color: 0x93c572,
					fields: [
						{ name: 'Verification Code', value: `**\`${code}\`**`, inline: true },
						{ name: 'Reference', value: `\`${refCode}\``, inline: true },
					],
					footer: { text: 'Astrebar Security • Expires in 5 minutes' },
					timestamp: new Date().toISOString(),
				},
			],
		}),
	});
	if (!msgRes.ok) {
		const errText = await msgRes.text();
		const err = new Error(`Discord DM send error (${msgRes.status}): ${errText}`) as Error & { code?: string };
		if (errText.includes('50007') || msgRes.status === 403) err.code = 'DISCORD_DM_CLOSED';
		throw err;
	}
	return { channel: 'discord_dm', deliveryMode: 'discord_dm', destination: 'Discord DM' };
}

async function sendResendEmail(
	env: WorkerEnv,
	toEmail: string,
	subject: string,
	html: string,
) {
	if (!env.RESEND_API_KEY) {
		return { channel: 'email', deliveryMode: 'dev', destination: toEmail };
	}
	const fromAddr = env.SMTP_FROM || 'Astrebar <onboarding@resend.dev>';
	const res = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${env.RESEND_API_KEY}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({ from: fromAddr, to: [toEmail], subject, html }),
	});
	if (!res.ok) {
		const txt = await res.text();
		throw new Error(`Resend API error (${res.status}): ${txt}`);
	}
	return { channel: 'email', deliveryMode: 'email', destination: toEmail };
}

async function assignDiscordAutoRole(env: WorkerEnv, userId: string, reason: string) {
	if (!env.DISCORD_BOT_TOKEN || !env.DISCORD_GUILD_ID || !env.DISCORD_AUTO_ROLE_ID || !userId) return;
	await fetch(
		`https://discord.com/api/v10/guilds/${env.DISCORD_GUILD_ID}/members/${userId}/roles/${env.DISCORD_AUTO_ROLE_ID}`,
		{
			method: 'PUT',
			headers: {
				Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
				'X-Audit-Log-Reason': encodeURIComponent(reason),
			},
		},
	).catch(() => {});
}

async function loadPracticeLessons(db: D1Database): Promise<PracticeLesson[]> {
	const { results } = await db
		.prepare('SELECT id, data_json FROM practice_lessons ORDER BY sort_order ASC, created_at ASC')
		.all<{ id: string; data_json: string }>();
	if (!results || results.length === 0) {
		return DEFAULT_PRACTICE_LESSONS;
	}
	return results.map((r) => JSON.parse(r.data_json) as PracticeLesson);
}

export function createApiApp(env: WorkerEnv) {
	const app = new Hono().basePath('/api');

	// CSRF Origin guard for mutating API requests
	app.use('*', async (c, next) => {
		const method = c.req.method.toUpperCase();
		if (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
			const originHeader = c.req.header('origin');
			if (originHeader) {
				try {
					const reqOrigin = new URL(c.req.url).origin;
					const srcOrigin = new URL(originHeader).origin;
					if (srcOrigin !== reqOrigin) {
						return c.json(
							{ success: false, code: 'CSRF_ORIGIN_MISMATCH', message: 'Cross-origin request blocked' },
							403,
						);
					}
				} catch {
					return c.json(
						{ success: false, code: 'CSRF_ORIGIN_MISMATCH', message: 'Cross-origin request blocked' },
						403,
					);
				}
			}
		}
		await next();
	});

	app.get('/health', async (c) => {
		let dbConnected = false;
		try {
			await env.DB.prepare('SELECT 1').first();
			dbConnected = true;
		} catch {}
		return c.json({ ok: true, dbConnected, runtime: 'cloudflare-workers', timestamp: Date.now() });
	});

	// --- AUTH & SESSIONS ---
	app.get('/auth/session', async (c) => {
		c.header('Cache-Control', 'no-store');
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) {
				return c.json({ success: true, authenticated: false, user: null });
			}
			return c.json({ success: true, authenticated: true, user: buildPublicUser(ctx.user) });
		} catch (err) {
			console.error('Session check error:', err);
			return c.json({ success: true, authenticated: false, user: null });
		}
	});

	app.post('/auth/logout', async (c) => {
		c.header('Cache-Control', 'no-store');
		try {
			await revokeCurrentSession(c, env.DB);
			return c.json({ success: true });
		} catch (err) {
			console.error('Logout error:', err);
			clearSessionCookie(c);
			return c.json({ success: true });
		}
	});

	app.post('/auth/logout-all', async (c) => {
		c.header('Cache-Control', 'no-store');
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			await revokeUserSessions(env.DB, ctx.user.id, ctx.tokenHash);
			return c.json({ success: true });
		} catch (err) {
			console.error('Logout-all error:', err);
			return c.json({ success: false, message: 'Failed to sign out other devices' }, 500);
		}
	});

	app.post('/auth/register', async (c) => {
		c.header('Cache-Control', 'no-store');
		try {
			const { fullName, email, password } = await c.req.json();
			const cleanEmail = String(email || '').trim().toLowerCase();
			if (!isValidEmail(cleanEmail)) {
				return c.json({ success: false, code: 'INVALID_EMAIL', message: 'Please enter a valid email address' }, 400);
			}
			if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
				return c.json(
					{ success: false, code: 'INVALID_PASSWORD', message: 'Password must be between 6 and 128 characters' },
					400,
				);
			}
			const existing = await findUser(env.DB, cleanEmail);
			if (existing) {
				return c.json({ success: false, code: 'EMAIL_EXISTS', message: 'Email already in use' }, 400);
			}
			const name = (String(fullName || '').trim() || cleanEmail.split('@')[0]).slice(0, 100);
			const pwHash = hashPassword(password);
			const defaultPrefs = JSON.stringify({ examReminders: true, timerChime: true, autoSave: true });
			const res = await env.DB.prepare(
				`INSERT INTO users (email, password_hash, full_name, language, theme, preferences)
         VALUES (?, ?, ?, 'en', 'system', ?)`,
			)
				.bind(cleanEmail, pwHash, name, defaultPrefs)
				.run();
			const created = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
				.bind(res.meta.last_row_id)
				.first<UserRow>();
			if (!created) {
				return c.json({ success: false, message: 'Server error' }, 500);
			}
			await createUserSession(c, env.DB, created.id);
			return c.json({ success: true, user: buildPublicUser(created) });
		} catch (err) {
			console.error('Register error:', err);
			return c.json({ success: false, message: 'Server error' }, 500);
		}
	});

	app.post('/auth/login', async (c) => {
		c.header('Cache-Control', 'no-store');
		try {
			const { email, password } = await c.req.json();
			const cleanEmail = String(email || '').trim().toLowerCase();
			if (!cleanEmail || typeof password !== 'string' || !password || password.length > 128) {
				return c.json({ success: false, code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' }, 400);
			}

			const now = Date.now();
			const lockKey = `login_lock:${cleanEmail}`;
			const lockEntry = await getChallenge<{ attempts: number }>(env.DB, lockKey);
			if (lockEntry && lockEntry.cooldown_until > now) {
				const waitSec = Math.ceil((lockEntry.cooldown_until - now) / 1000);
				return c.json(
					{
						success: false,
						code: 'RATE_LIMITED',
						retry_after: waitSec,
						message: `Too many failed login attempts. Please wait ${waitSec}s and try again.`,
					},
					429,
				);
			}

			const user = await findUser(env.DB, cleanEmail);
			if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
				const prevAttempts = lockEntry && lockEntry.expires_at > now ? Number(lockEntry.payload?.attempts) || 0 : 0;
				const nextAttempts = prevAttempts + 1;
				const cooldownUntil = nextAttempts >= LOGIN_MAX_FAILS ? now + LOGIN_LOCK_DURATION_MS : 0;
				await putChallenge(
					env.DB,
					lockKey,
					'login_lock',
					{ attempts: nextAttempts },
					now + LOGIN_LOCK_WINDOW_MS,
					cooldownUntil,
				);
				return c.json({ success: false, code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' }, 401);
			}

			if (lockEntry) {
				await deleteChallenge(env.DB, lockKey);
			}

			const publicUser = buildPublicUser(user);
			if (user.two_factor_enabled && user.two_factor_secret) {
				const challengeToken = randomHex(24);
				await putChallenge(
					env.DB,
					`2fa_login:${challengeToken}`,
					'2fa_login',
					{ userId: user.id, secret: user.two_factor_secret, attempts: 0, returnTo: '/' },
					now + 5 * 60 * 1000,
				);
				return c.json({
					success: true,
					requires_2fa: true,
					challenge_token: challengeToken,
					email: user.email,
				});
			}
			await env.DB.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").bind(user.id).run();
			await createUserSession(c, env.DB, user.id);
			return c.json({ success: true, user: publicUser });
		} catch (err) {
			console.error('Login error:', err);
			return c.json({ success: false, message: 'Server error' }, 500);
		}
	});

	app.post('/auth/2fa/verify-login', async (c) => {
		c.header('Cache-Control', 'no-store');
		try {
			const { challenge_token, code } = await c.req.json();
			if (!challenge_token || !code) {
				return c.json({ success: false, message: 'Verification code is required' }, 400);
			}
			const key = `2fa_login:${String(challenge_token)}`;
			const ch = await getChallenge<{
				userId?: number;
				userPayload?: ReturnType<typeof buildPublicUser>;
				secret: string;
				attempts?: number;
				returnTo?: string;
			}>(env.DB, key);
			if (!ch || Date.now() > ch.expires_at) {
				await deleteChallenge(env.DB, key);
				return c.json(
					{ success: false, code: 'CHALLENGE_EXPIRED', message: 'Verification session expired. Please sign in again.' },
					401,
				);
			}
			if (!verifyTotpCode(ch.payload.secret, code, 1)) {
				const attempts = (Number(ch.payload.attempts) || 0) + 1;
				if (attempts >= 5) {
					await deleteChallenge(env.DB, key);
					return c.json(
						{ success: false, code: 'CHALLENGE_EXPIRED', message: 'Too many invalid attempts. Please sign in again.' },
						401,
					);
				}
				await putChallenge(
					env.DB,
					key,
					'2fa_login',
					{ ...ch.payload, attempts },
					ch.expires_at,
					ch.cooldown_until,
				);
				return c.json(
					{
						success: false,
						code: 'INVALID_2FA_CODE',
						remaining_attempts: 5 - attempts,
						message: 'Invalid 6-digit code. Check your authenticator app and try again.',
					},
					401,
				);
			}
			await deleteChallenge(env.DB, key);
			const userId = ch.payload.userId || ch.payload.userPayload?.id;
			if (!userId) {
				return c.json({ success: false, code: 'CHALLENGE_EXPIRED', message: 'Invalid verification session.' }, 401);
			}
			const freshUser = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first<UserRow>();
			if (!freshUser) {
				return c.json({ success: false, message: 'User account not found.' }, 404);
			}
			await env.DB.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?")
				.bind(freshUser.id)
				.run()
				.catch(() => {});
			await createUserSession(c, env.DB, freshUser.id);
			return c.json({
				success: true,
				user: buildPublicUser(freshUser),
				...(ch.payload.returnTo ? { return_to: sanitizeReturnTo(ch.payload.returnTo) } : {}),
			});
		} catch (err) {
			console.error('2FA login verify error:', err);
			return c.json({ success: false, message: 'Server error verifying 2FA code' }, 500);
		}
	});

	app.post('/auth/discord', async (c) => {
		return c.json(
			{
				success: false,
				code: 'ENDPOINT_DISABLED',
				message: 'Direct Discord profile login is disabled. Use Discord OAuth2.',
			},
			410,
		);
	});

	app.post('/auth/discord/init', async (c) => {
		c.header('Cache-Control', 'no-store');
		try {
			const clientId = env.DISCORD_CLIENT_ID || '';
			const clientSecret = env.DISCORD_CLIENT_SECRET || '';
			if (!clientId || !clientSecret) {
				return c.json(
					{
						success: false,
						code: 'DISCORD_NOT_CONFIGURED',
						message: 'Discord sign-in is not configured on this server.',
					},
					503,
				);
			}
			let returnTo = '/';
			try {
				const body = (await c.req.json()) as { return_to?: unknown };
				returnTo = sanitizeReturnTo(body?.return_to);
			} catch {}
			const origin = new URL(c.req.url).origin;
			const redirectUri = `${origin}/`;
			const state = randomHex(24);
			await putChallenge(
				env.DB,
				`oauth_state:${state}`,
				'oauth_state',
				{ redirectUri, returnTo },
				Date.now() + 10 * 60 * 1000,
			);
			setCookie(c, OAUTH_STATE_COOKIE, state, {
				httpOnly: true,
				sameSite: 'Lax',
				path: '/',
				maxAge: 600,
				secure: isSecureRequest(c.req.url),
			});
			const authorizeUrl =
				`https://discord.com/oauth2/authorize?client_id=${encodeURIComponent(clientId)}` +
				`&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}` +
				`&scope=${encodeURIComponent('identify email guilds.join')}` +
				`&state=${encodeURIComponent(state)}`;
			return c.json({ success: true, authorizeUrl });
		} catch (err) {
			console.error('Discord init error:', err);
			return c.json({ success: false, message: 'Failed to start Discord sign-in' }, 500);
		}
	});

	app.post('/auth/discord/token', async (c) => {
		c.header('Cache-Control', 'no-store');
		try {
			const { code, state } = await c.req.json();
			const stateStr = String(state || '');
			const cookieState = getCookie(c, OAUTH_STATE_COOKIE) || '';
			deleteCookie(c, OAUTH_STATE_COOKIE, {
				path: '/',
				httpOnly: true,
				sameSite: 'Lax',
				secure: isSecureRequest(c.req.url),
			});

			if (!code || !stateStr || !cookieState || !/^[a-f0-9]{48}$/i.test(stateStr) || !/^[a-f0-9]{48}$/i.test(cookieState)) {
				return c.json(
					{
						success: false,
						code: 'INVALID_OAUTH_STATE',
						message: 'Discord sign-in session expired or invalid. Please try again.',
					},
					400,
				);
			}
			if (!timingSafeHexEqual(stateStr, cookieState)) {
				return c.json(
					{
						success: false,
						code: 'INVALID_OAUTH_STATE',
						message: 'Discord sign-in session expired or invalid. Please try again.',
					},
					400,
				);
			}

			const stateKey = `oauth_state:${stateStr}`;
			const stateRecord = await getChallenge<{ redirectUri: string; returnTo: string }>(env.DB, stateKey);
			await deleteChallenge(env.DB, stateKey);
			if (!stateRecord || Date.now() > stateRecord.expires_at) {
				return c.json(
					{
						success: false,
						code: 'INVALID_OAUTH_STATE',
						message: 'Discord sign-in session expired or invalid. Please try again.',
					},
					400,
				);
			}

			const clientId = env.DISCORD_CLIENT_ID || '';
			const clientSecret = env.DISCORD_CLIENT_SECRET || '';
			if (!clientId || !clientSecret) {
				return c.json(
					{
						success: false,
						code: 'DISCORD_NOT_CONFIGURED',
						message: 'Discord OAuth2 is not configured on this server.',
					},
					503,
				);
			}

			const origin = new URL(c.req.url).origin;
			const redirectUri = stateRecord.payload.redirectUri || `${origin}/`;
			const returnTo = sanitizeReturnTo(stateRecord.payload.returnTo);

			const tokenParams = new URLSearchParams({
				client_id: clientId,
				client_secret: clientSecret,
				grant_type: 'authorization_code',
				code: String(code),
				redirect_uri: redirectUri,
			});
			const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
				method: 'POST',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				body: tokenParams.toString(),
			});
			if (!tokenRes.ok) {
				return c.json({ success: false, message: 'Discord token exchange failed' }, 400);
			}
			const tokenData = (await tokenRes.json()) as { access_token: string };
			const userRes = await fetch('https://discord.com/api/users/@me', {
				headers: { Authorization: `Bearer ${tokenData.access_token}` },
			});
			if (!userRes.ok) {
				return c.json({ success: false, message: 'Failed to fetch Discord user profile' }, 400);
			}
			const profile = (await userRes.json()) as {
				id: string;
				username: string;
				global_name?: string;
				email?: string;
				verified?: boolean;
				avatar?: string;
				discriminator?: string;
			};

			let guildJoined = false;
			if (env.DISCORD_BOT_TOKEN && env.DISCORD_GUILD_ID && profile.id && tokenData.access_token) {
				try {
					const joinBody: Record<string, unknown> = { access_token: tokenData.access_token };
					if (env.DISCORD_AUTO_ROLE_ID) joinBody.roles = [env.DISCORD_AUTO_ROLE_ID];
					const joinRes = await fetch(
						`https://discord.com/api/v10/guilds/${env.DISCORD_GUILD_ID}/members/${profile.id}`,
						{
							method: 'PUT',
							headers: {
								Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
								'Content-Type': 'application/json',
							},
							body: JSON.stringify(joinBody),
						},
					);
					if (joinRes.status === 201 || joinRes.status === 204) {
						guildJoined = true;
						if (joinRes.status === 204 && env.DISCORD_AUTO_ROLE_ID) {
							await assignDiscordAutoRole(env, profile.id, 'Auto-role via Astrebar Discord sign-in');
						}
					}
				} catch {}
			}

			const avatarUrl = profile.avatar
				? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png`
				: `https://cdn.discordapp.com/embed/avatars/${parseInt(profile.discriminator || '0', 10) % 5}.png`;
			const verifiedEmail =
				profile.email && profile.verified === true ? profile.email.trim().toLowerCase() : '';
			const resolvedEmail = verifiedEmail || `${profile.id}@discord.gg`;
			const displayName = (profile.global_name || profile.username || 'Discord Cadet').trim().slice(0, 100);

			// First look up strictly by discord_id; only fall back to verified email
			let user = await env.DB.prepare('SELECT * FROM users WHERE discord_id = ? LIMIT 1')
				.bind(profile.id)
				.first<UserRow>();
			if (!user && verifiedEmail) {
				user = await env.DB.prepare('SELECT * FROM users WHERE lower(email) = ? LIMIT 1')
					.bind(verifiedEmail)
					.first<UserRow>();
			}

			if (user) {
				const shouldUpdateAvatar = !user.avatar_url || user.avatar_url.startsWith('https://cdn.discordapp.com/');
				const nextAvatar = shouldUpdateAvatar ? avatarUrl : user.avatar_url;
				const nextName = user.full_name && user.full_name.trim() ? user.full_name : displayName;
				await env.DB.prepare(
					`UPDATE users SET discord_id = ?, avatar_url = ?, full_name = ?, last_login_at = datetime('now') WHERE id = ?`,
				)
					.bind(profile.id, nextAvatar, nextName, user.id)
					.run();
				user = (await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(user.id).first<UserRow>()) || user;
			} else {
				const defaultPrefs = JSON.stringify({ examReminders: true, timerChime: true, autoSave: true });
				const res = await env.DB.prepare(
					`INSERT INTO users (discord_id, email, full_name, avatar_url, language, theme, preferences)
           VALUES (?, ?, ?, ?, 'en', 'system', ?)`,
				)
					.bind(profile.id, resolvedEmail, displayName, avatarUrl, defaultPrefs)
					.run();
				user = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
					.bind(res.meta.last_row_id)
					.first<UserRow>();
			}
			if (!user) return c.json({ success: false, message: 'Failed to create Discord user' }, 500);
			const publicUser = buildPublicUser(user);
			if (user.two_factor_enabled && user.two_factor_secret) {
				const challengeToken = randomHex(24);
				await putChallenge(
					env.DB,
					`2fa_login:${challengeToken}`,
					'2fa_login',
					{ userId: user.id, secret: user.two_factor_secret, attempts: 0, returnTo },
					Date.now() + 5 * 60 * 1000,
				);
				return c.json({
					success: true,
					requires_2fa: true,
					challenge_token: challengeToken,
					email: user.email,
					return_to: returnTo,
					guild_joined: guildJoined,
				});
			}
			await createUserSession(c, env.DB, user.id);
			return c.json({ success: true, user: publicUser, return_to: returnTo, guild_joined: guildJoined });
		} catch (err) {
			console.error('Discord token error:', err);
			return c.json({ success: false, message: 'Server error during Discord OAuth2' }, 500);
		}
	});

	// --- PHONE OTP ---
	app.post('/user/phone/send-otp', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			const { phone_number } = await c.req.json();
			const validation = validateMobilePhone(phone_number);
			if (!validation.valid) {
				return c.json({ success: false, code: 'INVALID_PHONE', message: validation.reason }, 400);
			}
			const account = ctx.user;
			const resolvedEmail = (account.email || '').trim().toLowerCase();
			const resolvedDiscordId = String(account.discord_id || '').trim();
			const otpKey = `phone:uid:${account.id}`;

			const now = Date.now();
			const existing = await getChallenge<Record<string, unknown>>(env.DB, otpKey);
			if (existing && existing.cooldown_until > now) {
				const waitSec = Math.ceil((existing.cooldown_until - now) / 1000);
				return c.json(
					{
						success: false,
						code: 'COOLDOWN',
						retry_after: waitSec,
						message: `Please wait ${waitSec}s before requesting another OTP`,
					},
					429,
				);
			}

			const otpCode = generateSixDigitOtp();
			const salt = randomHex(12);
			const refCode = generateOtpRef();
			const displayPhone = String(phone_number || '').trim() || validation.e164;

			let delivery: { channel: string; deliveryMode: string; destination: string };
			const hasRealEmail = Boolean(resolvedEmail && !resolvedEmail.endsWith('@discord.gg'));
			if (resolvedDiscordId && (env.DISCORD_OTP_BOT_TOKEN || env.DISCORD_BOT_TOKEN)) {
				try {
					delivery = await sendDiscordDm(
						env,
						resolvedDiscordId,
						'Astrebar Phone Verification',
						`Confirm changing your phone number to **${displayPhone}**.`,
						otpCode,
						refCode,
					);
				} catch (err) {
					const e = err as Error & { code?: string };
					if (e.code === 'DISCORD_DM_CLOSED' && hasRealEmail) {
						delivery = await sendResendEmail(
							env,
							resolvedEmail,
							`Astrebar Verification Code: ${otpCode} (Ref: ${refCode})`,
							`<p>Your Astrebar phone verification code for <strong>${displayPhone}</strong> is <strong>${otpCode}</strong> (Ref: ${refCode}). Expires in 5 minutes.</p>`,
						);
					} else {
						throw err;
					}
				}
			} else {
				delivery = await sendResendEmail(
					env,
					resolvedEmail,
					`Astrebar Verification Code: ${otpCode} (Ref: ${refCode})`,
					`<p>Your Astrebar phone verification code for <strong>${displayPhone}</strong> is <strong>${otpCode}</strong> (Ref: ${refCode}). Expires in 5 minutes.</p>`,
				);
			}

			await putChallenge(
				env.DB,
				otpKey,
				'phone',
				{
					salt,
					codeHash: hashOtpCode(otpCode, salt),
					refCode,
					phoneE164: validation.e164,
					displayPhone,
					attempts: 0,
				},
				now + 5 * 60 * 1000,
				now + 60 * 1000,
			);

			const payload: Record<string, unknown> = {
				success: true,
				phone_e164: validation.e164,
				ref_code: refCode,
				expires_in: 300,
				cooldown: 60,
				delivery_channel: delivery.channel,
				delivery_mode: delivery.deliveryMode,
				destination: delivery.destination,
			};
			if (delivery.deliveryMode === 'dev') payload.dev_otp = otpCode;
			return c.json(payload);
		} catch (err) {
			const e = err as Error & { code?: string };
			if (e?.code === 'DISCORD_DM_CLOSED') {
				return c.json(
					{
						success: false,
						code: 'DISCORD_DM_CLOSED',
						message: 'Could not send Discord DM. Please allow direct messages from server members in Discord.',
					},
					400,
				);
			}
			return c.json({ success: false, message: 'Failed to send OTP' }, 500);
		}
	});

	app.post('/user/phone/verify-otp', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			const { phone_number, code } = await c.req.json();
			const cleanedCode = String(code || '').replace(/\D/g, '');
			if (cleanedCode.length !== 6) {
				return c.json({ success: false, code: 'INVALID_CODE', message: 'Please enter a valid 6-digit OTP' }, 400);
			}
			const otpKey = `phone:uid:${ctx.user.id}`;

			const ch = await getChallenge<{
				salt: string;
				codeHash: string;
				refCode: string;
				phoneE164: string;
				displayPhone: string;
				attempts: number;
			}>(env.DB, otpKey);
			if (!ch || Date.now() > ch.expires_at) {
				await deleteChallenge(env.DB, otpKey);
				return c.json({ success: false, code: 'EXPIRED', message: 'OTP expired. Please request a new code.' }, 400);
			}
			const targetE164 = normalizeE164Phone(phone_number);
			if (targetE164 && targetE164 !== ch.payload.phoneE164) {
				return c.json(
					{ success: false, code: 'PHONE_MISMATCH', message: 'Phone number changed. Please send a new OTP.' },
					400,
				);
			}
			const isMatch = timingSafeHexEqual(hashOtpCode(cleanedCode, ch.payload.salt), ch.payload.codeHash);
			if (!isMatch) {
				const attempts = ch.payload.attempts + 1;
				if (attempts >= 5) {
					await deleteChallenge(env.DB, otpKey);
					return c.json(
						{ success: false, code: 'EXPIRED', message: 'Too many failed attempts. Please request a new OTP.' },
						400,
					);
				}
				await putChallenge(
					env.DB,
					otpKey,
					'phone',
					{ ...ch.payload, attempts },
					ch.expires_at,
					ch.cooldown_until,
				);
				return c.json(
					{
						success: false,
						code: 'INVALID_CODE',
						remaining_attempts: 5 - attempts,
						message: 'Invalid 6-digit OTP code',
					},
					400,
				);
			}

			const verifiedPhone = String(phone_number || '').trim() || ch.payload.displayPhone;
			await deleteChallenge(env.DB, otpKey);
			await env.DB.prepare('UPDATE users SET phone_number = ?, phone_verified = 1 WHERE id = ?')
				.bind(verifiedPhone, ctx.user.id)
				.run();
			const updated = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(ctx.user.id).first<UserRow>();
			return c.json({
				success: true,
				phone_number: verifiedPhone,
				phone_verified: true,
				user: updated ? buildPublicUser(updated) : null,
			});
		} catch (err) {
			console.error('Verify phone OTP error:', err);
			return c.json({ success: false, message: 'Server error verifying OTP' }, 500);
		}
	});

	// --- USER PROFILE & SETTINGS ---
	app.post('/user/profile', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			const existingAccount = ctx.user;
			const { full_name, phone_number, avatar_url, service_branch, branch_onboarded } = await c.req.json();

			let nextPhone = existingAccount.phone_number || '';
			let nextPhoneVerified = existingAccount.phone_verified;
			if (phone_number !== undefined) {
				const trimmed = String(phone_number || '').trim();
				if (!trimmed) {
					nextPhone = '';
					nextPhoneVerified = 0;
				} else {
					const same =
						Boolean(existingAccount.phone_verified) &&
						normalizeE164Phone(trimmed) === normalizeE164Phone(existingAccount.phone_number || '');
					if (!same) {
						return c.json(
							{
								success: false,
								code: 'PHONE_OTP_REQUIRED',
								message: 'Please verify your new phone number with OTP before saving.',
							},
							400,
						);
					}
					nextPhone = trimmed;
				}
			}

			let nextFullName = existingAccount.full_name;
			if (full_name !== undefined) {
				const trimmedName = String(full_name).trim();
				if (!trimmedName || trimmedName.length > 100) {
					return c.json({ success: false, message: 'Name must be between 1 and 100 characters' }, 400);
				}
				nextFullName = trimmedName;
			}

			let nextAvatar = existingAccount.avatar_url || '';
			if (avatar_url !== undefined) {
				const avatarStr = String(avatar_url || '');
				if (avatarStr.length > 3 * 1024 * 1024) {
					return c.json({ success: false, message: 'Avatar image is too large (max 2 MB)' }, 400);
				}
				nextAvatar = avatarStr;
			}

			const nextBranch =
				service_branch !== undefined ? normalizeServiceBranch(service_branch) : existingAccount.service_branch || '';
			const nextOnboarded =
				branch_onboarded !== undefined ? (branch_onboarded ? 1 : 0) : existingAccount.branch_onboarded;

			await env.DB.prepare(
				`UPDATE users
         SET full_name = ?, phone_number = ?, phone_verified = ?, avatar_url = ?, service_branch = ?, branch_onboarded = ?
         WHERE id = ?`,
			)
				.bind(nextFullName, nextPhone, nextPhoneVerified, nextAvatar, nextBranch, nextOnboarded, existingAccount.id)
				.run();

			const updated = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
				.bind(existingAccount.id)
				.first<UserRow>();
			return c.json({
				success: true,
				message: 'Profile updated successfully',
				user: updated ? buildPublicUser(updated) : null,
			});
		} catch (err) {
			console.error('Profile error:', err);
			return c.json({ success: false, message: 'Failed to update profile' }, 500);
		}
	});

	app.post('/user/change-password', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			const user = ctx.user;
			const { current_password, new_password } = await c.req.json();
			if (user.password_hash && !verifyPassword(String(current_password || ''), user.password_hash)) {
				return c.json({ success: false, message: 'Current password is incorrect' }, 400);
			}
			if (typeof new_password !== 'string' || new_password.length < 6 || new_password.length > 128) {
				return c.json({ success: false, message: 'New password must be between 6 and 128 characters' }, 400);
			}
			const newHash = hashPassword(new_password);
			await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(newHash, user.id).run();
			await revokeUserSessions(env.DB, user.id, ctx.tokenHash);
			return c.json({ success: true, message: 'Password updated successfully' });
		} catch {
			return c.json({ success: false, message: 'Server error changing password' }, 500);
		}
	});

	app.post('/user/2fa/setup', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			const user = ctx.user;
			const secret = generateTotpSecret();
			const issuer = 'Astrebar';
			const label = encodeURIComponent(`${issuer}:${user.email}`);
			const otpauthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
			await putChallenge(
				env.DB,
				`2fa_setup:uid:${user.id}`,
				'2fa_setup',
				{ secret },
				Date.now() + 15 * 60 * 1000,
			);
			const svg = await QRCode.toString(otpauthUrl, {
				type: 'svg',
				width: 176,
				margin: 2,
				errorCorrectionLevel: 'M',
				color: { dark: '#111111', light: '#FFFFFF' },
			});
			const qrDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
			return c.json({
				success: true,
				secret,
				formattedSecret: formatSecretKey(secret),
				otpauthUrl,
				qrDataUrl,
			});
		} catch (err) {
			console.error('2FA setup error:', err);
			return c.json({ success: false, message: 'Failed to generate 2FA setup QR code' }, 500);
		}
	});

	app.post('/user/2fa/verify-setup', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			const { code } = await c.req.json();
			const key = `2fa_setup:uid:${ctx.user.id}`;
			const ch = await getChallenge<{ secret: string }>(env.DB, key);
			if (!ch || Date.now() > ch.expires_at) {
				await deleteChallenge(env.DB, key);
				return c.json({ success: false, message: 'Setup session expired. Please generate a new QR code.' }, 400);
			}
			if (!verifyTotpCode(ch.payload.secret, code, 1)) {
				return c.json(
					{ success: false, message: 'Invalid 6-digit code. Please check your authenticator app and try again.' },
					400,
				);
			}
			await env.DB.prepare('UPDATE users SET two_factor_enabled = 1, two_factor_secret = ? WHERE id = ?')
				.bind(ch.payload.secret, ctx.user.id)
				.run();
			await deleteChallenge(env.DB, key);
			return c.json({ success: true, enabled: true, message: 'Two-Factor Authentication is now active!' });
		} catch {
			return c.json({ success: false, message: 'Server error enabling 2FA' }, 500);
		}
	});

	const handle2faDisable = async (c: Context, rejectEnable = false) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			if (rejectEnable) {
				const body = (await c.req.json().catch(() => ({}))) as { enabled?: boolean };
				if (Boolean(body?.enabled)) {
					return c.json(
						{
							success: false,
							message: 'Use /api/user/2fa/setup and /api/user/2fa/verify-setup to enable 2FA.',
						},
						400,
					);
				}
			}
			await env.DB.prepare('UPDATE users SET two_factor_enabled = 0, two_factor_secret = NULL WHERE id = ?')
				.bind(ctx.user.id)
				.run();
			return c.json({
				success: true,
				enabled: false,
				message: 'Two-Factor Authentication disabled',
			});
		} catch {
			return c.json({ success: false, message: 'Server error setting 2FA' }, 500);
		}
	};
	app.post('/user/2fa', (c) => handle2faDisable(c, true));
	app.post('/user/2fa/disable', (c) => handle2faDisable(c, false));

	app.post('/user/settings', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			const user = ctx.user;
			const { language, theme, preferences } = await c.req.json();
			const validLang = language === 'th' || language === 'en' ? language : null;
			const validTheme = theme === 'light' || theme === 'dark' || theme === 'system' ? theme : null;
			let currentPrefs = {};
			try {
				if (user.preferences) currentPrefs = JSON.parse(user.preferences);
			} catch {}
			const mergedPrefs = { ...currentPrefs, ...(preferences && typeof preferences === 'object' ? preferences : {}) };
			await env.DB.prepare(
				'UPDATE users SET language = COALESCE(?, language), theme = COALESCE(?, theme), preferences = ? WHERE id = ?',
			)
				.bind(validLang, validTheme, JSON.stringify(mergedPrefs), user.id)
				.run();
			return c.json({
				success: true,
				message: 'Settings saved',
				language: validLang || user.language,
				theme: validTheme || user.theme,
				preferences: mergedPrefs,
			});
		} catch {
			return c.json({ success: false, message: 'Failed to save settings' }, 500);
		}
	});

	app.post('/user/me', async (c) => {
		c.header('Cache-Control', 'no-store');
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			return c.json({ success: true, user: buildPublicUser(ctx.user) });
		} catch {
			return c.json({ success: false, message: 'Failed to fetch user' }, 500);
		}
	});

	// --- FORGOT PASSWORD ---
	app.post('/auth/forgot-password/send', async (c) => {
		try {
			const { email } = await c.req.json();
			const cleanEmail = String(email || '').trim().toLowerCase();
			if (!isValidEmail(cleanEmail)) {
				return c.json({ success: false, message: 'Please enter a valid email address' }, 400);
			}
			const account = await findUser(env.DB, cleanEmail);
			if (!account) {
				return c.json(
					{ success: false, code: 'USER_NOT_FOUND', message: 'No account found with that email address' },
					404,
				);
			}
			const otpKey = `reset:${cleanEmail}`;
			const now = Date.now();
			const existing = await getChallenge<Record<string, unknown>>(env.DB, otpKey);
			if (existing && existing.cooldown_until > now) {
				const waitSec = Math.ceil((existing.cooldown_until - now) / 1000);
				return c.json(
					{
						success: false,
						code: 'COOLDOWN',
						retry_after: waitSec,
						message: `Please wait ${waitSec}s before requesting another reset code`,
					},
					429,
				);
			}
			const otpCode = generateSixDigitOtp();
			const salt = randomHex(12);
			const refCode = generateOtpRef();
			const hasRealEmail = Boolean(account.email && !account.email.toLowerCase().endsWith('@discord.gg'));
			let delivery: { channel: string; deliveryMode: string; destination: string };
			if (account.discord_id && (env.DISCORD_OTP_BOT_TOKEN || env.DISCORD_BOT_TOKEN)) {
				try {
					delivery = await sendDiscordDm(
						env,
						account.discord_id,
						'Astrebar Password Reset',
						'Use this verification code to reset your Astrebar password.',
						otpCode,
						refCode,
					);
				} catch (err) {
					const e = err as Error & { code?: string };
					if (e.code === 'DISCORD_DM_CLOSED' && hasRealEmail) {
						delivery = await sendResendEmail(
							env,
							account.email,
							`Astrebar Password Reset Code: ${otpCode} (Ref: ${refCode})`,
							`<p>Your Astrebar password reset code is <strong>${otpCode}</strong> (Ref: ${refCode}). Expires in 5 minutes.</p>`,
						);
					} else {
						throw err;
					}
				}
			} else {
				delivery = await sendResendEmail(
					env,
					account.email,
					`Astrebar Password Reset Code: ${otpCode} (Ref: ${refCode})`,
					`<p>Your Astrebar password reset code is <strong>${otpCode}</strong> (Ref: ${refCode}). Expires in 5 minutes.</p>`,
				);
			}

			await putChallenge(
				env.DB,
				otpKey,
				'reset',
				{ salt, codeHash: hashOtpCode(otpCode, salt), refCode, attempts: 0 },
				now + 5 * 60 * 1000,
				now + 60 * 1000,
			);
			const payload: Record<string, unknown> = {
				success: true,
				ref_code: refCode,
				expires_in: 300,
				cooldown: 60,
				delivery_channel: delivery.channel,
				delivery_mode: delivery.deliveryMode,
				destination: delivery.destination,
			};
			if (delivery.deliveryMode === 'dev') payload.dev_otp = otpCode;
			return c.json(payload);
		} catch {
			return c.json({ success: false, message: 'Failed to send password reset code' }, 500);
		}
	});

	app.post('/auth/forgot-password/reset', async (c) => {
		try {
			const { email, code, new_password } = await c.req.json();
			const cleanEmail = String(email || '').trim().toLowerCase();
			const cleanedCode = String(code || '').replace(/\D/g, '');
			if (!cleanEmail || cleanedCode.length !== 6) {
				return c.json({ success: false, message: 'Email and 6-digit OTP code are required' }, 400);
			}
			if (typeof new_password !== 'string' || new_password.length < 6 || new_password.length > 128) {
				return c.json({ success: false, message: 'New password must be between 6 and 128 characters' }, 400);
			}
			const otpKey = `reset:${cleanEmail}`;
			const ch = await getChallenge<{ salt: string; codeHash: string; attempts: number }>(env.DB, otpKey);
			if (!ch || Date.now() > ch.expires_at) {
				await deleteChallenge(env.DB, otpKey);
				return c.json({ success: false, message: 'Reset code expired. Please request a new code.' }, 400);
			}
			if (!timingSafeHexEqual(hashOtpCode(cleanedCode, ch.payload.salt), ch.payload.codeHash)) {
				const attempts = ch.payload.attempts + 1;
				if (attempts >= 5) {
					await deleteChallenge(env.DB, otpKey);
					return c.json(
						{ success: false, message: 'Too many failed attempts. Please request a new code.' },
						400,
					);
				}
				await putChallenge(env.DB, otpKey, 'reset', { ...ch.payload, attempts }, ch.expires_at, ch.cooldown_until);
				return c.json({ success: false, message: 'Invalid 6-digit verification code' }, 400);
			}
			await deleteChallenge(env.DB, otpKey);
			await deleteChallenge(env.DB, `login_lock:${cleanEmail}`);
			const newHash = hashPassword(new_password);
			const account = await findUser(env.DB, cleanEmail);
			await env.DB.prepare('UPDATE users SET password_hash = ? WHERE lower(email) = ?')
				.bind(newHash, cleanEmail)
				.run();
			if (account) {
				await revokeUserSessions(env.DB, account.id);
			}
			return c.json({ success: true, message: 'Password has been reset successfully' });
		} catch {
			return c.json({ success: false, message: 'Server error resetting password' }, 500);
		}
	});

	// --- STUDY PROGRESS & FOCUS SESSIONS ---
	app.post('/user/progress/get', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			const row = await env.DB.prepare('SELECT progress_json FROM user_study_progress WHERE user_id = ?')
				.bind(ctx.user.id)
				.first<{ progress_json: string }>();
			const parsed = row?.progress_json ? JSON.parse(row.progress_json) : null;
			return c.json({ success: true, progress: normalizeStudyProgress(parsed) });
		} catch {
			return c.json({ success: false, message: 'Failed to load study progress' }, 500);
		}
	});

	app.post('/user/progress/sync', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			const { progress } = await c.req.json();
			const normalized = normalizeStudyProgress(progress);
			await env.DB.prepare(
				`INSERT INTO user_study_progress (user_id, progress_json, updated_at)
         VALUES (?, ?, datetime('now'))
         ON CONFLICT(user_id) DO UPDATE SET progress_json = excluded.progress_json, updated_at = datetime('now')`,
			)
				.bind(ctx.user.id, JSON.stringify(normalized))
				.run();
			return c.json({ success: true, progress: normalized });
		} catch {
			return c.json({ success: false, message: 'Failed to save study progress' }, 500);
		}
	});

	app.post('/user/focus-session', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			const { lesson_title, duration_minutes } = await c.req.json();
			const mins = Math.max(1, Math.min(300, Math.round(Number(duration_minutes) || 25)));
			const title = String(lesson_title || 'Focus Session').trim().slice(0, 200);
			const nowIso = new Date().toISOString();
			const todayStr = nowIso.slice(0, 10);
			const entry = { id: Date.now(), lessonTitle: title, durationMinutes: mins, completedAt: nowIso };
			await env.DB.prepare(
				'INSERT INTO focus_sessions (user_id, lesson_title, duration_minutes) VALUES (?, ?, ?)',
			)
				.bind(ctx.user.id, title, mins)
				.run();
			const row = await env.DB.prepare('SELECT progress_json FROM user_study_progress WHERE user_id = ?')
				.bind(ctx.user.id)
				.first<{ progress_json: string }>();
			const cur = normalizeStudyProgress(row?.progress_json ? JSON.parse(row.progress_json) : null);
			cur.focusSessions.unshift(entry);
			cur.focusSessions = cur.focusSessions.slice(0, 200);
			if (!cur.studyDates.includes(todayStr)) {
				cur.studyDates.push(todayStr);
				cur.studyDates.sort();
			}
			await env.DB.prepare(
				`INSERT INTO user_study_progress (user_id, progress_json, updated_at)
         VALUES (?, ?, datetime('now'))
         ON CONFLICT(user_id) DO UPDATE SET progress_json = excluded.progress_json, updated_at = datetime('now')`,
			)
				.bind(ctx.user.id, JSON.stringify(cur))
				.run();
			return c.json({ success: true, session: entry, progress: cur });
		} catch {
			return c.json({ success: false, message: 'Failed to record focus session' }, 500);
		}
	});

	// --- MOCK TESTS ---
	const normalizeAnswerKeyInput = (raw: unknown): Record<string, 'A' | 'B' | 'C' | 'D'> => {
		const mapChoice = (val: unknown): 'A' | 'B' | 'C' | 'D' | null => {
			const s = String(val ?? '').trim().toUpperCase();
			if (s === 'A' || s === 'ก' || s === '1') return 'A';
			if (s === 'B' || s === 'ข' || s === '2') return 'B';
			if (s === 'C' || s === 'ค' || s === '3') return 'C';
			if (s === 'D' || s === 'ง' || s === '4') return 'D';
			return null;
		};
		let source: unknown = raw;
		if (typeof raw === 'string') {
			const trimmed = raw.trim();
			if (!trimmed) return {};
			try {
				source = JSON.parse(trimmed);
			} catch {
				return {};
			}
		}
		if (!source || typeof source !== 'object' || Array.isArray(source)) return {};
		const out: Record<string, 'A' | 'B' | 'C' | 'D'> = {};
		for (const [k, v] of Object.entries(source as Record<string, unknown>)) {
			const qNum = Number(k);
			const ch = mapChoice(v);
			if (Number.isInteger(qNum) && qNum >= 1 && qNum <= 200 && ch) {
				out[String(qNum)] = ch;
			}
		}
		return out;
	};

	const normalizeQuestionCount = (raw: unknown, keyObj: Record<string, string>): number => {
		const maxKey = Object.keys(keyObj).reduce((m, k) => Math.max(m, Number(k) || 0), 0);
		const n = Math.round(Number(raw) || 0);
		if (n >= 1 && n <= 200) return Math.max(n, maxKey);
		return maxKey > 0 ? maxKey : 0;
	};

	app.get('/mock-tests', async (c) => {
		try {
			const { results } = await env.DB.prepare(
				'SELECT id, title, subject, meta_info, pdf_url, pages, size_kb, answer_key, question_count FROM mock_tests ORDER BY id ASC',
			).all<{
				id: number;
				title: string;
				subject: string;
				meta_info: string;
				pdf_url: string;
				pages: number;
				size_kb: number;
				answer_key: string;
				question_count: number;
			}>();
			const list = (results || []).map((r) => {
				const answerKey = normalizeAnswerKeyInput(r.answer_key);
				return {
					id: r.id,
					title: r.title,
					subject: r.subject,
					meta: r.meta_info,
					pdfUrl: r.pdf_url,
					pages: r.pages,
					size_kb: r.size_kb,
					answerKey,
					questionCount: normalizeQuestionCount(r.question_count, answerKey),
				};
			});
			c.header('Cache-Control', 'no-cache');
			return c.json(list);
		} catch (err) {
			console.error('Error fetching mock tests:', err);
			return c.json({ error: 'Failed to load mock tests' }, 500);
		}
	});

	app.post('/mock-tests', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			if (ctx.user.role !== 'admin') return forbiddenResponse(c, 'Only administrators can add PDF mock tests.');
			const { title, subject, meta, pdfUrl, answerKey, questionCount } = await c.req.json();
			const requester = ctx.user;
			if (!title || !subject) {
				return c.json({ success: false, message: 'Title and subject are required' }, 400);
			}
			const cleanUrl = String(pdfUrl || '').replace(/^\.\//, '/');
			const normKey = normalizeAnswerKeyInput(answerKey);
			const normCount = normalizeQuestionCount(questionCount, normKey);
			const keyJson = Object.keys(normKey).length > 0 ? JSON.stringify(normKey) : '';
			const res = await env.DB.prepare(
				'INSERT INTO mock_tests (title, subject, meta_info, pdf_url, answer_key, question_count, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
			)
				.bind(
					String(title).trim(),
					String(subject).trim(),
					meta || '150 Questions • 180 Mins',
					cleanUrl,
					keyJson,
					normCount,
					requester.id,
				)
				.run();
			return c.json({
				success: true,
				test: {
					id: res.meta.last_row_id,
					title: String(title).trim(),
					subject: String(subject).trim(),
					meta: meta || '150 Questions • 180 Mins',
					pdfUrl: cleanUrl,
					answerKey: normKey,
					questionCount: normCount,
				},
			});
		} catch {
			return c.json({ success: false, message: 'Failed to save mock test' }, 500);
		}
	});

	app.put('/mock-tests/answer-key', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			if (ctx.user.role !== 'admin') return forbiddenResponse(c, 'Only administrators can edit answer keys.');
			const { id, answerKey, questionCount } = await c.req.json();
			if (!id) {
				return c.json({ success: false, message: 'Mock test ID is required' }, 400);
			}
			const normKey = normalizeAnswerKeyInput(answerKey);
			const normCount = normalizeQuestionCount(questionCount, normKey);
			const keyJson = Object.keys(normKey).length > 0 ? JSON.stringify(normKey) : '';
			await env.DB.prepare('UPDATE mock_tests SET answer_key = ?, question_count = ? WHERE id = ?')
				.bind(keyJson, normCount, id)
				.run();
			return c.json({
				success: true,
				id,
				answerKey: normKey,
				questionCount: normCount,
			});
		} catch {
			return c.json({ success: false, message: 'Failed to save answer key' }, 500);
		}
	});

	app.put('/mock-tests', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			if (ctx.user.role !== 'admin') return forbiddenResponse(c, 'Only administrators can edit PDF mock tests.');
			const { id, title, subject, meta, pdfUrl, answerKey, questionCount } = await c.req.json();
			if (!id || !title || !subject) {
				return c.json({ success: false, message: 'ID, title, and subject are required' }, 400);
			}
			const cleanUrl = String(pdfUrl || '').replace(/^\.\//, '/');
			if (answerKey !== undefined || questionCount !== undefined) {
				const existing = await env.DB.prepare('SELECT answer_key, question_count FROM mock_tests WHERE id = ?')
					.bind(id)
					.first<{ answer_key: string; question_count: number }>();
				const normKey =
					answerKey !== undefined
						? normalizeAnswerKeyInput(answerKey)
						: normalizeAnswerKeyInput(existing?.answer_key);
				const normCount =
					questionCount !== undefined
						? normalizeQuestionCount(questionCount, normKey)
						: normalizeQuestionCount(existing?.question_count, normKey);
				const keyJson = Object.keys(normKey).length > 0 ? JSON.stringify(normKey) : '';
				await env.DB.prepare(
					'UPDATE mock_tests SET title = ?, subject = ?, meta_info = ?, pdf_url = ?, answer_key = ?, question_count = ? WHERE id = ?',
				)
					.bind(String(title).trim(), String(subject).trim(), meta || '', cleanUrl, keyJson, normCount, id)
					.run();
				return c.json({
					success: true,
					test: {
						id,
						title: String(title).trim(),
						subject: String(subject).trim(),
						meta,
						pdfUrl: cleanUrl,
						answerKey: normKey,
						questionCount: normCount,
					},
				});
			}
			await env.DB.prepare(
				'UPDATE mock_tests SET title = ?, subject = ?, meta_info = ?, pdf_url = ? WHERE id = ?',
			)
				.bind(String(title).trim(), String(subject).trim(), meta || '', cleanUrl, id)
				.run();
			const updated = await env.DB.prepare('SELECT answer_key, question_count FROM mock_tests WHERE id = ?')
				.bind(id)
				.first<{ answer_key: string; question_count: number }>();
			const normKey = normalizeAnswerKeyInput(updated?.answer_key);
			return c.json({
				success: true,
				test: {
					id,
					title: String(title).trim(),
					subject: String(subject).trim(),
					meta,
					pdfUrl: cleanUrl,
					answerKey: normKey,
					questionCount: normalizeQuestionCount(updated?.question_count, normKey),
				},
			});
		} catch {
			return c.json({ success: false, message: 'Failed to update mock test' }, 500);
		}
	});

	app.delete('/mock-tests', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			if (ctx.user.role !== 'admin') return forbiddenResponse(c, 'Only administrators can delete PDF mock tests.');
			const { id } = await c.req.json();
			await env.DB.prepare('DELETE FROM mock_tests WHERE id = ?').bind(id).run();
			return c.json({ success: true });
		} catch {
			return c.json({ success: false, message: 'Failed to delete mock test' }, 500);
		}
	});

	// --- PRACTICE LESSONS ---
	app.get('/practice-lessons', async (c) => {
		const lessons = await loadPracticeLessons(env.DB);
		c.header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
		return c.json(lessons);
	});

	app.post('/practice-lessons', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			if (ctx.user.role !== 'admin') return forbiddenResponse(c, 'Only administrators can manage practice lessons.');
			const { lesson } = await c.req.json();
			if (!lesson?.en?.title || !Array.isArray(lesson.en.questions) || lesson.en.questions.length === 0) {
				return c.json({ success: false, message: 'Lesson title and at least one question are required' }, 400);
			}
			const current = await loadPracticeLessons(env.DB);
			// Ensure default lessons exist in D1 before inserting a custom lesson
			const existingCount = await env.DB.prepare('SELECT COUNT(*) as cnt FROM practice_lessons').first<{ cnt: number }>();
			if (!existingCount || existingCount.cnt === 0) {
				for (let i = 0; i < current.length; i++) {
					await env.DB.prepare(
						'INSERT OR IGNORE INTO practice_lessons (id, sort_order, data_json) VALUES (?, ?, ?)',
					)
						.bind(current[i].id, i, JSON.stringify(current[i]))
						.run();
				}
			}
			const newLesson: PracticeLesson = {
				id: `lesson-${Date.now()}`,
				en: lesson.en,
				th: lesson.th || lesson.en,
			};
			await env.DB.prepare('INSERT INTO practice_lessons (id, sort_order, data_json) VALUES (?, ?, ?)')
				.bind(newLesson.id, current.length, JSON.stringify(newLesson))
				.run();
			const lessons = await loadPracticeLessons(env.DB);
			return c.json({ success: true, lesson: newLesson, lessons });
		} catch {
			return c.json({ success: false, message: 'Failed to save practice lesson' }, 500);
		}
	});

	app.delete('/practice-lessons', async (c) => {
		try {
			const ctx = await getSessionContext(c, env.DB);
			if (!ctx) return unauthorizedResponse(c);
			if (ctx.user.role !== 'admin') return forbiddenResponse(c, 'Only administrators can manage practice lessons.');
			const { id } = await c.req.json();
			const current = await loadPracticeLessons(env.DB);
			if (current.length <= 1) {
				return c.json({ success: false, message: 'Cannot delete the last remaining lesson' }, 400);
			}
			await env.DB.prepare('DELETE FROM practice_lessons WHERE id = ?').bind(String(id)).run();
			const lessons = await loadPracticeLessons(env.DB);
			return c.json({ success: true, lessons });
		} catch {
			return c.json({ success: false, message: 'Failed to delete practice lesson' }, 500);
		}
	});

	app.all('*', (c) => c.json({ success: false, error: 'API endpoint not found' }, 404));

	return app;
}
