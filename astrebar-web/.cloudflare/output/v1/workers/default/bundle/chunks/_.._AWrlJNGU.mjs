globalThis.process ??= {};
globalThis.process.env ??= {};
import { n as __exportAll } from "./rolldown-runtime_SJECZJSh.mjs";
import { env } from "cloudflare:workers";
// src/pages/pdfs/[...key].ts
var ____key__exports = /* @__PURE__ */ __exportAll({
	GET: () => GET,
	prerender: () => false
});
var GET = async ({ params, request }) => {
	const rawKey = params.key || "";
	const key = decodeURIComponent(rawKey).replace(/^\/+/, "");
	if (!key || key.includes("..") || !key.toLowerCase().endsWith(".pdf")) return new Response("Not found", { status: 404 });
	const workerEnv = env;
	const rangeHeader = request.headers.get("range");
	const filename = key.split("/").pop() || "exam.pdf";
	if (workerEnv.PDF_BUCKET) {
		const bucket = workerEnv.PDF_BUCKET;
		if (rangeHeader) {
			const headObj = await bucket.head(key);
			if (headObj) {
				const size = headObj.size;
				const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
				if (match) {
					const start = match[1] ? parseInt(match[1], 10) : 0;
					const end = match[2] ? Math.min(parseInt(match[2], 10), size - 1) : size - 1;
					if (start >= size || start > end) return new Response("Range Not Satisfiable", {
						status: 416,
						headers: { "Content-Range": `bytes */${size}` }
					});
					const length = end - start + 1;
					const obj = await bucket.get(key, { range: {
						offset: start,
						length
					} });
					if (obj) {
						const headers = new Headers();
						headers.set("Content-Type", "application/pdf");
						headers.set("Accept-Ranges", "bytes");
						headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
						headers.set("Content-Length", String(length));
						headers.set("ETag", obj.httpEtag);
						headers.set("Cache-Control", "public, max-age=31536000, immutable");
						return new Response(obj.body, {
							status: 206,
							headers
						});
					}
				}
			}
		} else {
			const obj = await bucket.get(key);
			if (obj) {
				const headers = new Headers();
				headers.set("Content-Type", "application/pdf");
				headers.set("Accept-Ranges", "bytes");
				headers.set("Content-Length", String(obj.size));
				headers.set("ETag", obj.httpEtag);
				headers.set("Cache-Control", "public, max-age=31536000, immutable");
				headers.set("Content-Disposition", `inline; filename="${filename}"`);
				return new Response(obj.body, {
					status: 200,
					headers
				});
			}
		}
	}
	const baseUrl = (workerEnv.GITHUB_PDF_BASE_URL || "").replace(/\/+$/, "");
	if (baseUrl) {
		const upstreamUrl = `${baseUrl}/${encodeURIComponent(key).replace(/%2F/g, "/")}`;
		const upstreamHeaders = new Headers();
		if (rangeHeader) upstreamHeaders.set("Range", rangeHeader);
		const upstreamRes = await fetch(upstreamUrl, {
			headers: upstreamHeaders,
			redirect: "follow",
			cf: {
				cacheEverything: true,
				cacheTtl: 86400
			}
		});
		if (!upstreamRes.ok && upstreamRes.status !== 206) return new Response("PDF not found upstream", { status: 404 });
		const headers = new Headers();
		headers.set("Content-Type", "application/pdf");
		headers.set("Content-Disposition", `inline; filename="${filename}"`);
		headers.set("Accept-Ranges", "bytes");
		headers.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
		const contentLength = upstreamRes.headers.get("content-length");
		const contentRange = upstreamRes.headers.get("content-range");
		const etag = upstreamRes.headers.get("etag");
		if (contentLength) headers.set("Content-Length", contentLength);
		if (contentRange) headers.set("Content-Range", contentRange);
		if (etag) headers.set("ETag", etag);
		return new Response(upstreamRes.body, {
			status: upstreamRes.status === 206 ? 206 : 200,
			headers
		});
	}
	return new Response("PDF storage is not configured yet. Configure GITHUB_PDF_BASE_URL or enable Cloudflare R2 (PDF_BUCKET).", { status: 404 });
};
// \0virtual:astro:page:src/pages/pdfs/[...key]@_@ts
var page = () => ____key__exports;
export { page };

//# sourceMappingURL=_.._AWrlJNGU.mjs.map