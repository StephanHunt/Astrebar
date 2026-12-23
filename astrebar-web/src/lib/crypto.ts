import crypto from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function normalizeE164Phone(rawPhone: unknown): string {
	const trimmed = String(rawPhone || '').trim();
	if (!trimmed) return '';
	const digits = trimmed.replace(/\D/g, '');
	if (!digits) return '';
	if (trimmed.startsWith('+')) return `+${digits}`;
	if (digits.startsWith('0')) return `+66${digits.slice(1)}`;
	return `+${digits}`;
}

export function validateMobilePhone(rawPhone: unknown): {
	valid: boolean;
	e164: string;
	reason?: string;
} {
	const e164 = normalizeE164Phone(rawPhone);
	if (!e164) return { valid: false, e164: '', reason: 'Phone number is required' };
	const digits = e164.slice(1);
	if (digits.length < 8 || digits.length > 15) {
		return { valid: false, e164, reason: 'Invalid phone number length' };
	}
	const tail = digits.startsWith('66') ? digits.slice(2) : digits.slice(-7);
	if (/^(\d)\1+$/.test(tail)) {
		return { valid: false, e164, reason: 'Please enter a real mobile phone number' };
	}
	if (digits.startsWith('66')) {
		const local = digits.slice(2);
		if (!/^[689]\d{8}$/.test(local)) {
			return {
				valid: false,
				e164,
				reason: 'Thai mobile numbers must be 10 digits starting with 06, 08, or 09',
			};
		}
	}
	return { valid: true, e164 };
}

export function hashOtpCode(code: string, salt: string): string {
	return crypto.createHash('sha256').update(`${salt}:${code}`).digest('hex');
}

export function generateOtpRef(): string {
	const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
	let out = '';
	for (let i = 0; i < 4; i++) {
		out += chars[crypto.randomInt(0, chars.length)];
	}
	return out;
}

export function generateSixDigitOtp(): string {
	return String(crypto.randomInt(100000, 1000000));
}

export function randomHex(bytes = 16): string {
	return crypto.randomBytes(bytes).toString('hex');
}

export function generateSessionToken(): string {
	return randomHex(32);
}

export function hashSessionToken(token: string): string {
	return crypto.createHash('sha256').update(token).digest('hex');
}

export function isValidEmail(email: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function hashPassword(password: string): string {
	const salt = crypto.randomBytes(16).toString('hex');
	const hash = crypto.scryptSync(password, salt, 64).toString('hex');
	return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash?: string | null): boolean {
	if (!storedHash) return false;
	if (storedHash.includes(':')) {
		const [salt, key] = storedHash.split(':');
		if (!salt || !key) return false;
		const derived = crypto.scryptSync(password, salt, 64);
		const keyBuf = Buffer.from(key, 'hex');
		return keyBuf.length === derived.length && crypto.timingSafeEqual(keyBuf, derived);
	}
	const sha = crypto.createHash('sha256').update(password).digest();
	const storedBuf = Buffer.from(storedHash, 'hex');
	return storedBuf.length === sha.length && crypto.timingSafeEqual(storedBuf, sha);
}

export function timingSafeHexEqual(aHex: string, bHex: string): boolean {
	const a = Buffer.from(aHex, 'hex');
	const b = Buffer.from(bHex, 'hex');
	return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function base32Encode(buffer: Uint8Array): string {
	let bits = 0;
	let value = 0;
	let output = '';
	for (let i = 0; i < buffer.length; i++) {
		value = (value << 8) | buffer[i];
		bits += 8;
		while (bits >= 5) {
			output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
			bits -= 5;
		}
	}
	if (bits > 0) {
		output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
	}
	return output;
}

export function base32Decode(str: string): Buffer {
	const cleaned = String(str || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
	let bits = 0;
	let value = 0;
	const bytes: number[] = [];
	for (let i = 0; i < cleaned.length; i++) {
		const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
		if (idx === -1) continue;
		value = (value << 5) | idx;
		bits += 5;
		if (bits >= 8) {
			bytes.push((value >>> (bits - 8)) & 255);
			bits -= 8;
		}
	}
	return Buffer.from(bytes);
}

export function generateTotpSecret(): string {
	return base32Encode(crypto.randomBytes(20));
}

export function formatSecretKey(secret: string): string {
	return String(secret || '').replace(/(.{4})/g, '$1 ').trim();
}

export function generateTotpCode(
	secret: string,
	stepOffset = 0,
	period = 30,
	nowMs = Date.now(),
): string {
	const key = base32Decode(secret);
	const counter = Math.floor(nowMs / 1000 / period) + stepOffset;
	const counterBuf = Buffer.alloc(8);
	counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
	counterBuf.writeUInt32BE(counter >>> 0, 4);

	const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
	const offset = hmac[hmac.length - 1] & 0x0f;
	const binary =
		((hmac[offset] & 0x7f) << 24) |
		((hmac[offset + 1] & 0xff) << 16) |
		((hmac[offset + 2] & 0xff) << 8) |
		(hmac[offset + 3] & 0xff);

	return String(binary % 1000000).padStart(6, '0');
}

export function verifyTotpCode(secret: string, token: unknown, window = 1): boolean {
	const cleaned = String(token || '').replace(/\D/g, '');
	if (cleaned.length !== 6 || !secret) return false;
	const tokenBuf = Buffer.from(cleaned, 'utf8');
	for (let offset = -window; offset <= window; offset++) {
		const expected = generateTotpCode(secret, offset);
		const expectedBuf = Buffer.from(expected, 'utf8');
		if (crypto.timingSafeEqual(tokenBuf, expectedBuf)) {
			return true;
		}
	}
	return false;
}
