import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const legacyRoot = path.resolve(projectRoot, '..');
const isRemote = process.argv.includes('--remote');
const bucketName = 'astrebar-pdfs';

const catalogPath = path.join(legacyRoot, 'mock_tests_data.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

const seen = new Set();
const files = [];
for (const entry of catalog) {
	const rel = String(entry.pdfUrl || '').replace(/^\.\//, '').replace(/^\/+/, '');
	if (!rel.startsWith('pdfs/')) continue;
	const key = rel.slice('pdfs/'.length);
	if (seen.has(key)) continue;
	seen.add(key);
	const abs = path.join(legacyRoot, rel);
	if (fs.existsSync(abs)) {
		files.push({ key, abs });
	} else {
		console.warn(`Missing PDF: ${abs}`);
	}
}

console.log(`Uploading ${files.length} PDFs to R2 bucket "${bucketName}" (${isRemote ? 'REMOTE' : 'LOCAL'})...`);

let uploaded = 0;
for (const { key, abs } of files) {
	const args = [
		'cf',
		'r2',
		'objects',
		'put',
		key,
		'--bucket-name',
		bucketName,
		'--file',
		abs,
		'--content-type',
		'application/pdf',
		...(isRemote ? [] : ['--local']),
	];
	execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', args, {
		cwd: projectRoot,
		stdio: 'pipe',
	});
	uploaded++;
	if (uploaded % 10 === 0 || uploaded === files.length) {
		console.log(`  [${uploaded}/${files.length}] uploaded (${key})`);
	}
}

console.log('Done uploading all PDFs to R2!');
