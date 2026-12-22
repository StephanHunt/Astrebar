export type CanonicalChoice = 'A' | 'B' | 'C' | 'D';

export const CANONICAL_CHOICES: CanonicalChoice[] = ['A', 'B', 'C', 'D'];

export interface AnswerSheetOptions {
	title: string;
	count: number;
	letters: string[];
	answers: Record<number, string>;
	answerKey?: Record<number, string>;
	lang?: 'en' | 'th';
	studentName?: string;
	labels: { name: string; date: string; score: string };
	legendLabels?: { correct: string; wrong: string; key: string; unanswered: string };
}

export interface QuestionGradeResult {
	status: 'correct' | 'wrong' | 'unanswered' | 'unkeyed';
	userChoice: CanonicalChoice | null;
	correctChoice: CanonicalChoice | null;
}

export interface AnswerSheetGrading {
	hasKey: boolean;
	correct: number;
	wrong: number;
	unanswered: number;
	gradedTotal: number;
	perQuestion: Record<number, QuestionGradeResult>;
}

export function normalizeChoice(val: string | undefined | null): CanonicalChoice | null {
	const s = String(val ?? '').trim().toUpperCase();
	if (s === 'A' || s === 'ก' || s === '1') return 'A';
	if (s === 'B' || s === 'ข' || s === '2') return 'B';
	if (s === 'C' || s === 'ค' || s === '3') return 'C';
	if (s === 'D' || s === 'ง' || s === '4') return 'D';
	return null;
}

export function choiceToDisplay(choice: CanonicalChoice | string, letters: string[]): string {
	const norm = normalizeChoice(choice);
	if (!norm) return '';
	const idx = CANONICAL_CHOICES.indexOf(norm);
	return letters[idx] || norm;
}

export function parseBulkAnswerKey(raw: string): Record<number, CanonicalChoice> {
	const text = String(raw || '').trim();
	if (!text) return {};
	const out: Record<number, CanonicalChoice> = {};

	// Check for numbered pairs like "1.A", "2:ข", "3)ค", "4 - D", "5 ง"
	const numberedPattern = /(\d{1,3})\s*[.):\-–\s]\s*([A-Da-dกขคง1-4])(?![A-Za-zก-๙0-9])/g;
	const matches = Array.from(text.matchAll(numberedPattern));
	const hasNumberedTokens = matches.length >= 2 || (matches.length === 1 && /^\s*\d{1,3}\s*[.):\-–\s]/.test(text));

	if (hasNumberedTokens) {
		for (const m of matches) {
			const qNum = Number(m[1]);
			const ch = normalizeChoice(m[2]);
			if (Number.isInteger(qNum) && qNum >= 1 && qNum <= 200 && ch) {
				out[qNum] = ch;
			}
		}
		if (Object.keys(out).length > 0) return out;
	}

	// Sequential fallback: strip separators/whitespace and map each valid choice character
	let q = 1;
	for (const char of text) {
		const ch = normalizeChoice(char);
		if (ch) {
			out[q] = ch;
			q++;
			if (q > 200) break;
		}
	}
	return out;
}

export function formatAnswerKeyToText(
	key: Record<number | string, string>,
	count: number,
	letters: string[],
): string {
	const parts: string[] = [];
	for (let q = 1; q <= count; q++) {
		const raw = key[q] ?? key[String(q)];
		const norm = normalizeChoice(raw);
		if (norm) {
			parts.push(`${q}.${choiceToDisplay(norm, letters)}`);
		}
	}
	return parts.join(' ');
}

export function gradeAnswerSheet(
	answers: Record<number | string, string>,
	answerKey: Record<number | string, string> | undefined,
	count: number,
): AnswerSheetGrading {
	const perQuestion: Record<number, QuestionGradeResult> = {};
	let correct = 0;
	let wrong = 0;
	let unanswered = 0;
	let gradedTotal = 0;

	const safeCount = Math.max(1, Math.min(200, Math.round(Number(count) || 0)));
	for (let q = 1; q <= safeCount; q++) {
		const userChoice = normalizeChoice(answers[q] ?? answers[String(q)]);
		const correctChoice = answerKey ? normalizeChoice(answerKey[q] ?? answerKey[String(q)]) : null;
		if (!correctChoice) {
			perQuestion[q] = { status: 'unkeyed', userChoice, correctChoice: null };
			continue;
		}
		gradedTotal++;
		if (!userChoice) {
			unanswered++;
			perQuestion[q] = { status: 'unanswered', userChoice: null, correctChoice };
		} else if (userChoice === correctChoice) {
			correct++;
			perQuestion[q] = { status: 'correct', userChoice, correctChoice };
		} else {
			wrong++;
			perQuestion[q] = { status: 'wrong', userChoice, correctChoice };
		}
	}

	return {
		hasKey: gradedTotal > 0,
		correct,
		wrong,
		unanswered,
		gradedTotal,
		perQuestion,
	};
}

function drawAstrebarMark(ctx: CanvasRenderingContext2D, x: number, y: number, h: number) {
	const scale = h / 498;
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	ctx.fillStyle = '#1F1D1A';

	const roundRect = (rx: number, ry: number, rw: number, rh: number, r: number) => {
		ctx.beginPath();
		ctx.moveTo(rx + r, ry);
		ctx.arcTo(rx + rw, ry, rx + rw, ry + rh, r);
		ctx.arcTo(rx + rw, ry + rh, rx, ry + rh, r);
		ctx.arcTo(rx, ry + rh, rx, ry, r);
		ctx.arcTo(rx, ry, rx + rw, ry, r);
		ctx.closePath();
		ctx.fill();
	};
	roundRect(0, 0, 72, 291, 23);
	roundRect(263, 0, 72, 291, 23);

	const p1 = new Path2D(
		'M 124 0 L 143 0 L 156 9 L 160 21 L 160 159 L 104 272 L 95 282 L 89 276 L 88 17 L 98 3 L 104 0 Z',
	);
	const p2 = new Path2D(
		'M 211 0 L 231 0 L 237 3 L 247 17 L 247 273 L 240 282 L 231 273 L 175 159 L 175 21 L 184 4 L 192 0 Z',
	);
	const star = new Path2D(
		'M 167 193 L 174 195 L 225 291 L 315 337 L 319 349 L 315 354 L 230 395 L 176 493 L 171 497 L 164 497 L 159 494 L 107 397 L 21 355 L 15 347 L 20 336 L 104 295 L 162 194 Z',
	);
	ctx.fill(p1);
	ctx.fill(p2);
	ctx.fill(star);
	ctx.restore();
}

function buildSinglePagePdfFromJpeg(jpegBytes: Uint8Array, imgW: number, imgH: number): Uint8Array {
	const enc = new TextEncoder();
	const chunks: Uint8Array[] = [];
	const offsets: number[] = [];
	let byteLen = 0;

	const pushStr = (s: string) => {
		const b = enc.encode(s);
		chunks.push(b);
		byteLen += b.length;
	};
	const pushBytes = (b: Uint8Array) => {
		chunks.push(b);
		byteLen += b.length;
	};

	const pageW = 595.28;
	const pageH = 841.89;

	pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

	offsets.push(byteLen);
	pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

	offsets.push(byteLen);
	pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

	offsets.push(byteLen);
	pushStr(
		`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
	);

	offsets.push(byteLen);
	pushStr(
		`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
	);
	pushBytes(jpegBytes);
	pushStr('\nendstream\nendobj\n');

	const content = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
	offsets.push(byteLen);
	pushStr(`5 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

	const xrefPos = byteLen;
	pushStr(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
	for (const off of offsets) {
		pushStr(`${String(off).padStart(10, '0')} 00000 n \n`);
	}
	pushStr(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

	const out = new Uint8Array(byteLen);
	let pos = 0;
	for (const c of chunks) {
		out.set(c, pos);
		pos += c.length;
	}
	return out;
}

export async function exportAnswerSheet(opts: AnswerSheetOptions): Promise<void> {
	const {
		title,
		count,
		letters,
		answers,
		answerKey,
		lang = 'en',
		studentName = '',
		labels,
		legendLabels = lang === 'th'
			? { correct: 'ถูก', wrong: 'ผิด', key: 'เฉลยที่ถูก', unanswered: 'เว้นว่าง' }
			: { correct: 'Correct', wrong: 'Wrong', key: 'Answer Key', unanswered: 'Blank' },
	} = opts;
	if (typeof document === 'undefined') return;
	if (document.fonts?.ready) await document.fonts.ready;

	const grading = gradeAnswerSheet(answers, answerKey, count);

	// 200 DPI A4 canvas (1654 x 2339 px)
	const W = 1654;
	const H = 2339;
	const padX = 118;
	const padY = 104;
	const innerW = W - padX * 2;

	const canvas = document.createElement('canvas');
	canvas.width = W;
	canvas.height = H;
	const ctx = canvas.getContext('2d');
	if (!ctx) return;

	ctx.fillStyle = '#FFFFFF';
	ctx.fillRect(0, 0, W, H);

	const fontFamily = "'Inter', 'Noto Sans Thai', ui-sans-serif, system-ui, sans-serif";

	// Header: Astrebar brand mark + exam title
	drawAstrebarMark(ctx, padX, padY, 44);
	ctx.fillStyle = '#1F1D1A';
	ctx.font = `700 32px ${fontFamily}`;
	ctx.textBaseline = 'middle';
	ctx.fillText('Astrebar', padX + 44, padY + 23);

	ctx.font = `700 40px ${fontFamily}`;
	ctx.textBaseline = 'top';
	ctx.fillText(title, padX, padY + 66, innerW);

	const headLineY = padY + 130;
	ctx.strokeStyle = '#1F1D1A';
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(padX, headLineY);
	ctx.lineTo(W - padX, headLineY);
	ctx.stroke();

	// 3-field info row: Name | Date | Score / total
	const fieldsY = headLineY + 54;
	ctx.strokeStyle = '#B8B6B0';
	ctx.lineWidth = 2;
	ctx.textBaseline = 'alphabetic';

	const drawField = (
		label: string,
		x: number,
		w: number,
		value = '',
		suffix = '',
		valueColor = '#1F1D1A',
		valueFont = `600 22px ${fontFamily}`,
		alignCenter = false,
	) => {
		ctx.fillStyle = '#57554F';
		ctx.font = `500 24px ${fontFamily}`;
		ctx.textAlign = 'left';
		ctx.fillText(label, x, fieldsY);
		const lw = ctx.measureText(label).width + 14;
		const sw = suffix ? ctx.measureText(suffix).width + 10 : 0;
		const lineStart = x + lw;
		const lineEnd = x + w - sw;
		ctx.beginPath();
		ctx.moveTo(lineStart, fieldsY + 4);
		ctx.lineTo(lineEnd, fieldsY + 4);
		ctx.stroke();
		if (value) {
			ctx.fillStyle = valueColor;
			ctx.font = valueFont;
			if (alignCenter) {
				ctx.textAlign = 'center';
				ctx.fillText(value, (lineStart + lineEnd) / 2, fieldsY - 3, Math.max(40, lineEnd - lineStart - 8));
				ctx.textAlign = 'left';
			} else {
				ctx.fillText(value, lineStart + 6, fieldsY - 2, Math.max(40, lineEnd - lineStart - 12));
			}
		}
		if (suffix) {
			ctx.fillStyle = '#57554F';
			ctx.font = `500 24px ${fontFamily}`;
			ctx.fillText(suffix, x + w - sw + 8, fieldsY);
		}
	};

	const now = new Date();
	const formattedDateTime = new Intl.DateTimeFormat(lang === 'th' ? 'th-TH' : 'en-GB', {
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	}).format(now);

	const fGap = 36;
	const nameW = Math.round(innerW * 0.43);
	const dateW = Math.round(innerW * 0.29);
	const scoreW = innerW - nameW - dateW - fGap * 2;
	drawField(labels.name, padX, nameW, studentName.trim());
	drawField(labels.date, padX + nameW + fGap, dateW, formattedDateTime);
	if (grading.hasKey) {
		const scoreColor = grading.correct / grading.gradedTotal >= 0.5 ? '#15803D' : '#DC2626';
		drawField(
			labels.score,
			padX + nameW + dateW + fGap * 2,
			scoreW,
			String(grading.correct),
			`/ ${grading.gradedTotal}`,
			scoreColor,
			`700 30px ${fontFamily}`,
			true,
		);
	} else {
		drawField(labels.score, padX + nameW + dateW + fGap * 2, scoreW, '', `/ ${count}`);
	}

	// Summary Legend bar when graded
	let gridTop = fieldsY + 72;
	if (grading.hasKey) {
		const barY = fieldsY + 26;
		const barH = 44;
		ctx.fillStyle = '#F5F5F7';
		ctx.strokeStyle = '#E2E2E7';
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.roundRect(padX, barY, innerW, barH, 8);
		ctx.fill();
		ctx.stroke();

		const items: Array<{ type: 'fill' | 'ring' | 'neutral'; color: string; bg?: string; text: string }> = [
			{ type: 'fill', color: '#16A34A', text: `${legendLabels.correct}: ${grading.correct}` },
			{ type: 'fill', color: '#DC2626', text: `${legendLabels.wrong}: ${grading.wrong}` },
			{ type: 'ring', color: '#16A34A', bg: '#DCFCE7', text: legendLabels.key },
			{ type: 'neutral', color: '#7A7873', text: `${legendLabels.unanswered}: ${grading.unanswered}` },
		];

		ctx.font = `600 20px ${fontFamily}`;
		ctx.textBaseline = 'middle';
		ctx.textAlign = 'left';
		const itemGap = 44;
		const dotR = 9;
		let totalLegendW = 0;
		const widths = items.map((it) => {
			const w = dotR * 2 + 10 + ctx.measureText(it.text).width;
			totalLegendW += w;
			return w;
		});
		totalLegendW += itemGap * (items.length - 1);

		let lx = padX + Math.max(20, (innerW - totalLegendW) / 2);
		const ly = barY + barH / 2;

		items.forEach((it, idx) => {
			ctx.beginPath();
			ctx.arc(lx + dotR, ly, dotR, 0, Math.PI * 2);
			if (it.type === 'fill') {
				ctx.fillStyle = it.color;
				ctx.fill();
			} else if (it.type === 'ring') {
				ctx.fillStyle = it.bg || '#DCFCE7';
				ctx.fill();
				ctx.strokeStyle = it.color;
				ctx.lineWidth = 3;
				ctx.stroke();
			} else {
				ctx.strokeStyle = it.color;
				ctx.lineWidth = 2;
				ctx.stroke();
			}
			ctx.fillStyle = '#37352F';
			ctx.fillText(it.text, lx + dotR * 2 + 10, ly + 1);
			lx += widths[idx] + itemGap;
		});

		const pct = Math.round((grading.correct / grading.gradedTotal) * 100);
		ctx.fillStyle = '#57554F';
		ctx.font = `600 18px ${fontFamily}`;
		ctx.textAlign = 'right';
		ctx.fillText(`${pct}%`, W - padX - 20, ly + 1);
		ctx.textAlign = 'left';

		gridTop = barY + barH + 36;
	}

	// Symmetric bubble grid proportioned to A4
	const layout =
		count <= 20
			? { perCol: 10, r: 28, bubbleFont: 23, numFont: 27, rowH: 102, bGap: 24 }
			: count <= 50
				? { perCol: 25, r: 24, bubbleFont: 20, numFont: 24, rowH: 70, bGap: 20 }
				: count <= 100
					? { perCol: 25, r: 21, bubbleFont: 18, numFont: 22, rowH: 70, bGap: 12 }
					: count <= 150
						? { perCol: 30, r: 19, bubbleFont: 16, numFont: 20, rowH: 58, bGap: 9 }
						: { perCol: 40, r: 16, bubbleFont: 14, numFont: 17, rowH: 45, bGap: 7 };

	const numCols = Math.ceil(count / layout.perCol);
	const colW = innerW / numCols;

	for (let c = 0; c < numCols; c++) {
		const startQ = c * layout.perCol + 1;
		const endQ = Math.min(count, startQ + layout.perCol - 1);
		const numW = layout.numFont * 2.1;
		const bubblesW = letters.length * (layout.r * 2) + (letters.length - 1) * layout.bGap;
		const rowTotalW = numW + 16 + bubblesW;
		const colOriginX = padX + c * colW + (colW - rowTotalW) / 2;

		for (let q = startQ; q <= endQ; q++) {
			const rowIdx = q - startQ;
			const cy = gridTop + rowIdx * layout.rowH + layout.r;
			const qGrade = grading.perQuestion[q];
			const normUser = qGrade?.userChoice || normalizeChoice(answers[q]);
			const normKey = qGrade?.correctChoice || null;

			// Question number (subtle color cue when graded)
			ctx.fillStyle =
				qGrade?.status === 'correct'
					? '#15803D'
					: qGrade?.status === 'wrong'
						? '#DC2626'
						: '#1F1D1A';
			ctx.font = `600 ${layout.numFont}px ${fontFamily}`;
			ctx.textAlign = 'right';
			ctx.textBaseline = 'middle';
			ctx.fillText(String(q), colOriginX + numW, cy + 1);

			for (let b = 0; b < letters.length; b++) {
				const letter = letters[b];
				const normBubble = CANONICAL_CHOICES[b] || normalizeChoice(letter);
				const cx = colOriginX + numW + 16 + layout.r + b * (layout.r * 2 + layout.bGap);

				ctx.beginPath();
				ctx.arc(cx, cy, layout.r, 0, Math.PI * 2);

				if (normKey) {
					if (normBubble === normUser && normUser === normKey) {
						// Selected and correct -> Solid Green
						ctx.fillStyle = '#16A34A';
						ctx.fill();
						ctx.fillStyle = '#FFFFFF';
					} else if (normBubble === normUser && normUser !== normKey) {
						// Selected and wrong -> Solid Red
						ctx.fillStyle = '#DC2626';
						ctx.fill();
						ctx.fillStyle = '#FFFFFF';
					} else if (normBubble === normKey && normUser !== normKey) {
						// Correct answer hint ring (wrong or unanswered) -> Soft green fill + Green outline
						ctx.fillStyle = '#DCFCE7';
						ctx.fill();
						ctx.strokeStyle = '#16A34A';
						ctx.lineWidth = 3.5;
						ctx.stroke();
						ctx.fillStyle = '#15803D';
					} else {
						ctx.strokeStyle = '#7A7873';
						ctx.lineWidth = 2.4;
						ctx.stroke();
						ctx.fillStyle = '#4B4944';
					}
				} else if (normBubble && normBubble === normUser) {
					ctx.fillStyle = '#1F1D1A';
					ctx.fill();
					ctx.fillStyle = '#FFFFFF';
				} else {
					ctx.strokeStyle = '#7A7873';
					ctx.lineWidth = 2.4;
					ctx.stroke();
					ctx.fillStyle = '#4B4944';
				}

				ctx.font = `600 ${layout.bubbleFont}px ${fontFamily}`;
				ctx.textAlign = 'center';
				ctx.textBaseline = 'middle';
				ctx.fillText(letter, cx, cy + 1);
			}
		}
	}

	const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
	const b64 = dataUrl.split(',')[1];
	const raw = atob(b64);
	const jpegBytes = new Uint8Array(raw.length);
	for (let i = 0; i < raw.length; i++) jpegBytes[i] = raw.charCodeAt(i);

	const pdfBytes = buildSinglePagePdfFromJpeg(jpegBytes, W, H);
	const blob = new Blob([pdfBytes], { type: 'application/pdf' });
	const url = URL.createObjectURL(blob);
	const safeName = title.replace(/[\\/:*?"<>|]/g, '').trim() || 'astrebar-answer-sheet';

	const a = document.createElement('a');
	a.href = url;
	a.download = `${safeName} - Answer Sheet.pdf`;
	document.body.appendChild(a);
	a.click();
	a.remove();
	window.setTimeout(() => URL.revokeObjectURL(url), 3000);
}
