export interface AnswerSheetOptions {
	title: string;
	count: number;
	letters: string[];
	answers: Record<number, string>;
	lang?: 'en' | 'th';
	studentName?: string;
	labels: { name: string; date: string; score: string };
}

function drawAstrebarMark(ctx: CanvasRenderingContext2D, x: number, y: number, h: number) {
	const scale = h / 498;
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	ctx.fillStyle = '#1F1D1A';

	// Left & right pillars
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

	// Inner left & right angled pillars
	const p1 = new Path2D(
		'M 124 0 L 143 0 L 156 9 L 160 21 L 160 159 L 104 272 L 95 282 L 89 276 L 88 17 L 98 3 L 104 0 Z',
	);
	const p2 = new Path2D(
		'M 211 0 L 231 0 L 237 3 L 247 17 L 247 273 L 240 282 L 231 273 L 175 159 L 175 21 L 184 4 L 192 0 Z',
	);
	// Four-point star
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

	// Standard A4 in PDF points (72 pt/in)
	const pageW = 595.28;
	const pageH = 841.89;

	pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

	// 1: Catalog
	offsets.push(byteLen);
	pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

	// 2: Pages
	offsets.push(byteLen);
	pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

	// 3: Page
	offsets.push(byteLen);
	pushStr(
		`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
	);

	// 4: Image XObject (DCTDecode / JPEG)
	offsets.push(byteLen);
	pushStr(
		`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
	);
	pushBytes(jpegBytes);
	pushStr('\nendstream\nendobj\n');

	// 5: Content stream placing image full-bleed on A4
	const content = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
	offsets.push(byteLen);
	pushStr(`5 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

	// XRef table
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
	const { title, count, letters, answers, lang = 'en', studentName = '', labels } = opts;
	if (typeof document === 'undefined') return;
	if (document.fonts?.ready) await document.fonts.ready;

	// 200 DPI A4 canvas (1654 x 2339 px) for razor-sharp Thai + English typography
	const W = 1654;
	const H = 2339;
	const padX = 118;
	const padY = 110;
	const innerW = W - padX * 2;

	const canvas = document.createElement('canvas');
	canvas.width = W;
	canvas.height = H;
	const ctx = canvas.getContext('2d');
	if (!ctx) return;

	// Crisp white A4 sheet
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

	// Minimal 3-field info row: Name | Date | Score / count
	const fieldsY = headLineY + 56;
	ctx.font = `500 24px ${fontFamily}`;
	ctx.fillStyle = '#57554F';
	ctx.textBaseline = 'alphabetic';
	ctx.strokeStyle = '#B8B6B0';
	ctx.lineWidth = 2;

	const drawField = (label: string, x: number, w: number, value = '', suffix = '') => {
		ctx.fillStyle = '#57554F';
		ctx.font = `500 24px ${fontFamily}`;
		ctx.fillText(label, x, fieldsY);
		const lw = ctx.measureText(label).width + 14;
		const sw = suffix ? ctx.measureText(suffix).width + 10 : 0;
		ctx.beginPath();
		ctx.moveTo(x + lw, fieldsY + 4);
		ctx.lineTo(x + w - sw, fieldsY + 4);
		ctx.stroke();
		if (value) {
			ctx.fillStyle = '#1F1D1A';
			ctx.font = `600 22px ${fontFamily}`;
			ctx.fillText(value, x + lw + 6, fieldsY - 2, Math.max(40, w - lw - sw - 12));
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
	const nameW = Math.round(innerW * 0.44);
	const dateW = Math.round(innerW * 0.30);
	const scoreW = innerW - nameW - dateW - fGap * 2;
	drawField(labels.name, padX, nameW, studentName.trim());
	drawField(labels.date, padX + nameW + fGap, dateW, formattedDateTime);
	drawField(labels.score, padX + nameW + dateW + fGap * 2, scoreW, '', `/ ${count}`);

	// Symmetric full-width bubble grid proportioned to A4
	const layout =
		count <= 20
			? { perCol: 10, r: 28, bubbleFont: 23, numFont: 27, rowH: 106, bGap: 24 }
			: count <= 50
				? { perCol: 25, r: 24, bubbleFont: 20, numFont: 24, rowH: 72, bGap: 20 }
				: count <= 100
					? { perCol: 25, r: 21, bubbleFont: 18, numFont: 22, rowH: 72, bGap: 12 }
					: { perCol: 30, r: 19, bubbleFont: 16, numFont: 20, rowH: 60, bGap: 9 };

	const numCols = Math.ceil(count / layout.perCol);
	const gridTop = fieldsY + 74;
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

			// Question number
			ctx.fillStyle = '#1F1D1A';
			ctx.font = `600 ${layout.numFont}px ${fontFamily}`;
			ctx.textAlign = 'right';
			ctx.textBaseline = 'middle';
			ctx.fillText(String(q), colOriginX + numW, cy + 1);

			// Choice bubbles
			for (let b = 0; b < letters.length; b++) {
				const letter = letters[b];
				const cx = colOriginX + numW + 16 + layout.r + b * (layout.r * 2 + layout.bGap);
				const isSelected = answers[q] === letter;

				ctx.beginPath();
				ctx.arc(cx, cy, layout.r, 0, Math.PI * 2);
				if (isSelected) {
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

	// Encode high-quality JPEG -> valid 1-page A4 PDF binary -> direct browser download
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
