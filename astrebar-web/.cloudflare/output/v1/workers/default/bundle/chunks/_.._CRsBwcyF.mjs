globalThis.process ??= {};
globalThis.process.env ??= {};
import { n as __exportAll, r as __toESM, t as __commonJSMin } from "./rolldown-runtime_SJECZJSh.mjs";
import { env } from "cloudflare:workers";
import * as m$5 from "fs";
import * as m$4 from "util";
import * as m$3 from "stream";
import * as m$2 from "zlib";
import * as m$1 from "assert";
import * as m from "buffer";
import crypto from "node:crypto";
// node_modules/hono/dist/request/constants.js
var GET_MATCH_RESULT = Symbol();
// node_modules/hono/dist/utils/buffer.js
var bufferToFormData = (arrayBuffer, contentType) => {
	return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
};
// node_modules/hono/dist/utils/body.js
var MAX_NESTED_OBJECTS = 1e4;
var isRawRequest = (request) => "headers" in request;
var parseBody = async (request, options = Object.create(null)) => {
	const { all = false, dot = false } = options;
	const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
	if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded") return parseFormData(request, {
		all,
		dot
	});
	return {};
};
async function parseFormData(request, options) {
	if (!isRawRequest(request) && request.bodyCache.formData) return convertFormDataToBodyData(await request.bodyCache.formData, options);
	const headers = isRawRequest(request) ? request.headers : request.raw.headers;
	const formDataPromise = bufferToFormData(await request.arrayBuffer(), headers.get("Content-Type") || "");
	if (!isRawRequest(request)) request.bodyCache.formData = formDataPromise;
	const formData = await formDataPromise;
	if (formData) return convertFormDataToBodyData(formData, options);
	return {};
}
function convertFormDataToBodyData(formData, options) {
	const form = Object.create(null);
	const nestingState = { count: 0 };
	formData.forEach((value, key) => {
		if (!(options.all || key.endsWith("[]"))) form[key] = value;
		else handleParsingAllValues(form, key, value);
	});
	if (options.dot) Object.entries(form).forEach(([key, value]) => {
		if (key.includes(".")) {
			handleParsingNestedValues(form, key, value, nestingState);
			delete form[key];
		}
	});
	return form;
}
var handleParsingAllValues = (form, key, value) => {
	if (form[key] !== void 0) {
		if (Array.isArray(form[key])) form[key].push(value);
		else form[key] = [form[key], value];
	} else if (!key.endsWith("[]")) form[key] = value;
	else form[key] = [value];
};
var handleParsingNestedValues = (form, key, value, state) => {
	if (/(?:^|\.)(?:__proto__|constructor\.prototype)\./.test(key)) return;
	let nestedForm = form;
	const keys = key.split(".", 34);
	if (keys.length > 33) throwNestingLimitExceeded();
	keys.forEach((key, index) => {
		if (index === keys.length - 1) nestedForm[key] = value;
		else {
			if (!nestedForm[key] || typeof nestedForm[key] !== "object" || Array.isArray(nestedForm[key]) || nestedForm[key] instanceof File) {
				if (state.count++ >= MAX_NESTED_OBJECTS) throwNestingLimitExceeded();
				nestedForm[key] = Object.create(null);
			}
			nestedForm = nestedForm[key];
		}
	});
};
var throwNestingLimitExceeded = () => {
	throw new Error("Nesting limit exceeded");
};
// node_modules/hono/dist/utils/url.js
var splitPath = (path) => {
	const paths = path.split("/");
	if (paths[0] === "") paths.shift();
	return paths;
};
var splitRoutingPath = (routePath) => {
	const { groups, path } = extractGroupsFromPath(routePath);
	return replaceGroupMarks(splitPath(path), groups);
};
var extractGroupsFromPath = (path) => {
	const groups = [];
	path = path.replace(/\{(?:\{[\d,]+\}|[^}])+\}/g, (match, index) => {
		const mark = `@${index}`;
		groups.push([mark, match]);
		return mark;
	});
	return {
		groups,
		path
	};
};
var replaceGroupMarks = (paths, groups) => {
	for (let i = groups.length - 1; i >= 0; i--) {
		const [mark] = groups[i];
		for (let j = paths.length - 1; j >= 0; j--) if (paths[j].includes(mark)) {
			paths[j] = paths[j].replace(mark, groups[i][1]);
			break;
		}
	}
	return paths;
};
var patternCache = {};
var getPattern = (label, next) => {
	if (label === "*") return "*";
	const match = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
	if (match) {
		const cacheKey = `${label}#${next}`;
		if (!patternCache[cacheKey]) {
			if (match[2]) patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [
				cacheKey,
				match[1],
				new RegExp(`^(?:${match[2]})(?=/${next})`)
			] : [
				label,
				match[1],
				new RegExp(`^(?:${match[2]})$`)
			];
			else patternCache[cacheKey] = [
				label,
				match[1],
				true
			];
		}
		return patternCache[cacheKey];
	}
	return null;
};
var tryDecode = (str, decoder) => {
	try {
		return decoder(str);
	} catch {
		return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match) => {
			try {
				return decoder(match);
			} catch {
				return match;
			}
		});
	}
};
var decodeURIWithPreservedPercent = (value) => decodeURI(value.includes("%25") ? value.replace(/%25/g, "%2525") : value);
var getPath = (request) => {
	const url = request.url;
	const start = url.charCodeAt(0) === 47 ? 0 : url.indexOf("/", url.indexOf(":") + 4);
	let i = start;
	for (; i < url.length; i++) {
		const charCode = url.charCodeAt(i);
		if (charCode === 37) {
			const queryIndex = url.indexOf("?", i);
			const hashIndex = url.indexOf("#", i);
			const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
			const path = url.slice(start, end);
			const decoded = tryDecode(path, decodeURIWithPreservedPercent);
			if (/%(?![0-9A-Fa-f]{2})/.test(path)) {
				const rewritten = new URL("http://localhost");
				rewritten.pathname = decoded.replace(/[\\\t\n\r]/g, encodeURIComponent);
				if (tryDecode(rewritten.pathname, decodeURIWithPreservedPercent) !== decoded) return tryDecode(path.replace(/%(?![0-9A-Fa-f]{2})/g, "%25"), decodeURIWithPreservedPercent);
			}
			return decoded;
		} else if (charCode === 63 || charCode === 35) break;
	}
	return url.slice(start, i);
};
var getPathNoStrict = (request) => {
	const result = getPath(request);
	return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
};
var mergePath = (base, sub, ...rest) => {
	if (rest.length) sub = mergePath(sub, ...rest);
	return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
};
var tryDecodeURIComponent = (str) => str.indexOf("%") !== -1 ? tryDecode(str, decodeURIComponent_) : str;
var _decodeURI = (value) => {
	if (value.indexOf("+") !== -1) value = value.replace(/\+/g, " ");
	return tryDecodeURIComponent(value);
};
var _getQueryParam = (url, key, multiple) => {
	const hashIndex = url.indexOf("#", 8);
	if (hashIndex !== -1) url = url.slice(0, hashIndex);
	let encoded;
	if (!multiple && key && !/[%+&=]/.test(key)) {
		const queryIndex = url.indexOf("?", 8);
		let keyIndex = queryIndex;
		if (keyIndex === -1) return;
		if (!url.startsWith(key, keyIndex + 1)) keyIndex = url.indexOf(`&${key}`, keyIndex + 1);
		while (keyIndex !== -1) {
			const trailingKeyCode = url.charCodeAt(keyIndex + key.length + 1);
			if (trailingKeyCode === 61 || trailingKeyCode === 38 || isNaN(trailingKeyCode)) {
				if (keyIndex > queryIndex && /(?:^|&)[^=&]*[%+]/.test(url.slice(queryIndex + 1, keyIndex))) break;
				if (trailingKeyCode === 61) {
					const valueIndex = keyIndex + key.length + 2;
					const endIndex = url.indexOf("&", valueIndex);
					return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
				}
				return "";
			}
			keyIndex = url.indexOf(`&${key}`, keyIndex + 1);
		}
		encoded = /[%+]/.test(url);
		if (!encoded) return;
	}
	const results = Object.create(null);
	encoded ??= /[%+]/.test(url);
	let keyIndex = url.indexOf("?", 8);
	while (keyIndex !== -1) {
		const nextKeyIndex = url.indexOf("&", keyIndex + 1);
		let valueIndex = url.indexOf("=", keyIndex);
		if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) valueIndex = -1;
		let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
		if (encoded) name = _decodeURI(name);
		keyIndex = nextKeyIndex;
		if (name === "") continue;
		let value;
		if (valueIndex === -1) value = "";
		else {
			value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
			if (encoded) value = _decodeURI(value);
		}
		if (multiple) {
			if (!(results[name] && Array.isArray(results[name]))) results[name] = [];
			results[name].push(value);
		} else results[name] ??= value;
	}
	return key ? results[key] : results;
};
var getQueryParam = _getQueryParam;
var getQueryParams = (url, key) => {
	return _getQueryParam(url, key, true);
};
var decodeURIComponent_ = decodeURIComponent;
// node_modules/hono/dist/request.js
var utf8TextRegex = /^(?:text\/|application\/(?:[\w.-]+\+)?json|application\/x-www-form-urlencoded)(?!.*charset=(?!utf-?8\b))/i;
var HonoRequest = class {
	raw;
	#validatedData;
	#matchResult;
	routeIndex = 0;
	path;
	bodyCache = {};
	constructor(request, path = "/", matchResult = [[]]) {
		this.raw = request;
		this.path = path;
		this.#matchResult = matchResult;
	}
	param(key) {
		return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
	}
	#getDecodedParam(key) {
		const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
		const param = this.#getParamValue(paramKey);
		return param && tryDecodeURIComponent(param);
	}
	#getAllDecodedParams() {
		const decoded = {};
		const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
		for (const key of keys) {
			const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
			if (value !== void 0) decoded[key] = tryDecodeURIComponent(value);
		}
		return decoded;
	}
	#getParamValue(paramKey) {
		return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
	}
	query(key) {
		return getQueryParam(this.url, key);
	}
	queries(key) {
		return getQueryParams(this.url, key);
	}
	header(name) {
		if (name) return this.raw.headers.get(name) ?? void 0;
		const headerData = Object.create(null);
		this.raw.headers.forEach((value, key) => {
			headerData[key] = value;
		});
		return headerData;
	}
	async parseBody(options) {
		return parseBody(this, options);
	}
	#cachedBody = (key) => {
		const { bodyCache, raw } = this;
		const cached = bodyCache[key];
		if (cached) return cached;
		const contentType = raw.headers.get("content-type");
		if (key === "text") return bodyCache.text ??= !bodyCache.arrayBuffer && contentType && utf8TextRegex.test(contentType) ? raw.text() : this.#cachedBody("arrayBuffer").then((buffer) => new TextDecoder().decode(buffer));
		const bytes = bodyCache.arrayBuffer ??= bodyCache.text ? bodyCache.text.then((text) => new TextEncoder().encode(text).buffer) : raw.arrayBuffer();
		if (key === "arrayBuffer") return bytes;
		return bodyCache[key] ??= bytes.then((buffer) => new Response(buffer, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]());
	};
	json() {
		return this.#cachedBody("text").then((text) => JSON.parse(text));
	}
	text() {
		return this.#cachedBody("text");
	}
	arrayBuffer() {
		return this.#cachedBody("arrayBuffer");
	}
	bytes() {
		return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
	}
	blob() {
		return this.#cachedBody("blob");
	}
	formData() {
		return this.#cachedBody("formData");
	}
	addValidatedData(target, data) {
		(this.#validatedData ??= {})[target] = data;
	}
	valid(target) {
		return this.#validatedData?.[target];
	}
	get url() {
		return this.raw.url;
	}
	get method() {
		return this.raw.method;
	}
	get [GET_MATCH_RESULT]() {
		return this.#matchResult;
	}
};
// node_modules/hono/dist/utils/html.js
var HtmlEscapedCallbackPhase = {
	Stringify: 1,
	BeforeStream: 2,
	Stream: 3
};
var raw = (value, callbacks) => {
	const escapedString = new String(value);
	escapedString.isEscaped = true;
	escapedString.callbacks = callbacks;
	return escapedString;
};
var resolveCallback = async (str, phase, preserveCallbacks, context, buffer) => {
	if (typeof str === "object" && !(str instanceof String)) {
		if (!(str instanceof Promise)) str = str.toString();
		if (str instanceof Promise) str = await str;
	}
	const callbacks = str.callbacks;
	if (!callbacks?.length) return Promise.resolve(str);
	if (buffer) buffer[0] += str;
	else buffer = [str];
	const resStr = Promise.all(callbacks.map((c) => c({
		phase,
		buffer,
		context
	}))).then((res) => Promise.all(res.filter(Boolean).map((str) => resolveCallback(str, phase, false, context, buffer))).then(() => buffer[0]));
	if (preserveCallbacks) return raw(await resStr, callbacks);
	else return resStr;
};
// node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = (contentType, headers) => {
	return {
		"Content-Type": contentType,
		...headers
	};
};
var createResponseInstance = (body, init) => new Response(body, init);
var Context = class {
	#rawRequest;
	#req;
	errorHandler;
	env = {};
	#var;
	finalized = false;
	error;
	#status;
	#executionCtx;
	#res;
	#layout;
	#renderer;
	#notFoundHandler;
	#preparedHeaders;
	#matchResult;
	#path;
	constructor(req, options) {
		this.#rawRequest = req;
		if (options) {
			this.#executionCtx = options.executionCtx;
			this.env = options.env;
			this.#notFoundHandler = options.notFoundHandler;
			this.errorHandler = options.errorHandler;
			this.#path = options.path;
			this.#matchResult = options.matchResult;
		}
	}
	get req() {
		this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
		return this.#req;
	}
	get event() {
		if (this.#executionCtx && "respondWith" in this.#executionCtx) return this.#executionCtx;
		else throw Error("This context has no FetchEvent");
	}
	get executionCtx() {
		if (this.#executionCtx) return this.#executionCtx;
		else throw Error("This context has no ExecutionContext");
	}
	get res() {
		return this.#res ||= createResponseInstance(null, { headers: this.#preparedHeaders ??= new Headers() });
	}
	set res(_res) {
		if (this.#res && _res) {
			_res = createResponseInstance(_res.body, _res);
			for (const [k, v] of this.#res.headers.entries()) {
				if (k === "content-type") continue;
				if (k === "set-cookie") {
					const cookies = this.#res.headers.getSetCookie();
					_res.headers.delete("set-cookie");
					for (const cookie of cookies) _res.headers.append("set-cookie", cookie);
				} else _res.headers.set(k, v);
			}
		}
		this.#res = _res;
		this.finalized = true;
	}
	get render() {
		return (...args) => {
			this.#renderer ??= (content) => this.html(content);
			return this.#renderer(...args);
		};
	}
	get setLayout() {
		return (layout) => this.#layout = layout;
	}
	get getLayout() {
		return () => this.#layout;
	}
	get setRenderer() {
		return (renderer) => {
			this.#renderer = renderer;
		};
	}
	get header() {
		return (name, value, options) => {
			if (this.finalized && !this.#res.bodyUsed) this.#res = createResponseInstance(this.#res.body, this.#res);
			const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
			if (value === void 0) headers.delete(name);
			else if (options?.append) headers.append(name, value);
			else headers.set(name, value);
		};
	}
	get status() {
		return (status) => {
			this.#status = status;
		};
	}
	get set() {
		return (key, value) => {
			this.#var ??= /* @__PURE__ */ new Map();
			this.#var.set(key, value);
		};
	}
	get get() {
		return (key) => {
			return this.#var ? this.#var.get(key) : void 0;
		};
	}
	get var() {
		if (!this.#var) return {};
		return Object.fromEntries(this.#var);
	}
	#newResponse(data, arg, headers) {
		let responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders;
		if (typeof arg === "object" && arg.headers) {
			responseHeaders ??= new Headers();
			for (const [key, value] of new Headers(arg.headers)) if (key === "set-cookie") responseHeaders.append(key, value);
			else responseHeaders.set(key, value);
		}
		if (headers) {
			if (!responseHeaders) {
				let count = 0;
				for (const k in headers) if (++count > 1 || typeof headers[k] !== "string") {
					responseHeaders = new Headers();
					break;
				}
			}
			if (responseHeaders) for (const k in headers) {
				const v = headers[k];
				if (typeof v === "string") responseHeaders.set(k, v);
				else {
					responseHeaders.delete(k);
					for (const v2 of v) responseHeaders.append(k, v2);
				}
			}
		}
		return createResponseInstance(data, {
			status: typeof arg === "number" ? arg : arg?.status ?? this.#status,
			headers: responseHeaders ?? headers
		});
	}
	get newResponse() {
		return (...args) => this.#newResponse(...args);
	}
	get body() {
		return (data, arg, headers) => this.#newResponse(data, arg, headers);
	}
	get text() {
		return (text, arg, headers) => {
			return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(text, arg, setDefaultContentType(TEXT_PLAIN, headers));
		};
	}
	get json() {
		return (object, arg, headers) => {
			const body = JSON.stringify(object);
			if (body === void 0) throw new TypeError("Value is not JSON serializable");
			return this.#newResponse(body, arg, setDefaultContentType("application/json", headers));
		};
	}
	get html() {
		return (html, arg, headers) => {
			const res = (html) => this.#newResponse(html, arg, setDefaultContentType("text/html; charset=UTF-8", headers));
			return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
		};
	}
	get redirect() {
		return (location, status) => {
			const locationString = String(location);
			this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
			return this.newResponse(null, status ?? 302);
		};
	}
	get notFound() {
		return () => {
			this.#notFoundHandler ??= () => createResponseInstance();
			return this.#notFoundHandler(this);
		};
	}
};
// node_modules/hono/dist/compose.js
var toError = (err) => err instanceof Error ? err : new Error(typeof err === "string" ? err : void 0, { cause: err });
var compose = (middleware, onError, onNotFound) => {
	return (context, next) => {
		let index = -1;
		return dispatch(0);
		async function dispatch(i) {
			if (i <= index) throw new Error("next() called multiple times");
			index = i;
			let res;
			let isError = false;
			let handler;
			if (middleware[i]) {
				handler = middleware[i][0][0];
				context.req.routeIndex = i;
			} else handler = i === middleware.length && next || void 0;
			if (handler) try {
				res = await handler(context, () => {
					const routeIndex = context.req.routeIndex;
					return dispatch(i + 1).finally(() => context.req.routeIndex = routeIndex);
				});
			} catch (err) {
				if (onError) {
					const error = toError(err);
					context.error = error;
					res = await onError(error, context);
					isError = true;
				} else throw err;
			}
			else if (context.finalized === false && onNotFound) res = await onNotFound(context);
			if (res && (context.finalized === false || isError)) context.res = res;
			return context;
		}
	};
};
// node_modules/hono/dist/router.js
var METHODS = [
	"get",
	"post",
	"put",
	"delete",
	"options",
	"patch",
	"query"
];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = class extends Error {};
// node_modules/hono/dist/utils/constants.js
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";
var HANDLER_PARTS = Symbol.for("hono.handlerParts");
// node_modules/hono/dist/hono-base.js
var notFoundHandler = (c) => {
	return c.text("404 Not Found", 404);
};
var errorHandler = (err, c) => {
	if ("getResponse" in err) {
		const res = err.getResponse();
		return c.newResponse(res.body, res);
	}
	console.error(err);
	return c.text("Internal Server Error", 500);
};
var Hono$1 = class Hono {
	get;
	post;
	put;
	delete;
	options;
	patch;
	query;
	all;
	on;
	use;
	router;
	getPath;
	_basePath = "/";
	#path = "/";
	routes = [];
	constructor(options = {}) {
		[...METHODS, "all"].forEach((method) => {
			this[method] = (args1, ...args) => {
				const methodName = method.toUpperCase();
				if (typeof args1 === "string") this.#path = args1;
				else this.#addRoute(methodName, this.#path, args1);
				args.forEach((handler) => {
					this.#addRoute(methodName, this.#path, handler);
				});
				return this;
			};
		});
		this.on = (method, path, ...handlers) => {
			for (const p of [path].flat()) {
				this.#path = p;
				for (const m of [method].flat()) {
					const methodName = m.toUpperCase();
					for (const handler of handlers) this.#addRoute(methodName, this.#path, handler);
				}
			}
			return this;
		};
		this.use = (arg1, ...handlers) => {
			if (typeof arg1 === "string") this.#path = arg1;
			else {
				this.#path = "*";
				handlers.unshift(arg1);
			}
			handlers.forEach((handler) => {
				this.#addRoute("ALL", this.#path, handler);
			});
			return this;
		};
		const { strict, ...optionsWithoutStrict } = options;
		Object.assign(this, optionsWithoutStrict);
		this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
	}
	#clone() {
		const clone = new Hono({
			router: this.router,
			getPath: this.getPath
		});
		clone.errorHandler = this.errorHandler;
		clone.#notFoundHandler = this.#notFoundHandler;
		clone.routes = this.routes;
		return clone;
	}
	#notFoundHandler = notFoundHandler;
	errorHandler = errorHandler;
	route(path, app) {
		const subApp = this.basePath(path);
		app.routes.map((r) => {
			let handler;
			if (app.errorHandler === errorHandler) handler = r.handler;
			else {
				handler = async (c, next) => {
					const writable = c;
					const outer = c.errorHandler;
					writable.errorHandler = app.errorHandler;
					try {
						return (await compose([], app.errorHandler)(c, () => r.handler(c, next))).res;
					} finally {
						writable.errorHandler = outer;
					}
				};
				handler[COMPOSED_HANDLER] = r.handler;
			}
			subApp.#addRoute(r.method, r.path, handler, r.basePath);
		});
		return this;
	}
	basePath(path) {
		const subApp = this.#clone();
		subApp._basePath = mergePath(this._basePath, path);
		return subApp;
	}
	onError = (handler) => {
		this.errorHandler = handler;
		return this;
	};
	notFound = (handler) => {
		this.#notFoundHandler = handler;
		return this;
	};
	#addRoute(method, path, handler, baseRoutePath) {
		const parts = handler[HANDLER_PARTS];
		if (parts) {
			parts.forEach((part) => this.#addRoute(method, path, part, baseRoutePath));
			return;
		}
		path = mergePath(this._basePath, path);
		const r = {
			basePath: baseRoutePath !== void 0 ? mergePath(this._basePath, baseRoutePath) : this._basePath,
			path,
			method,
			handler
		};
		this.router.add(method, path, [handler, r]);
		this.routes.push(r);
	}
	#handleError(err, c) {
		const error = toError(err);
		c.error = error;
		return this.errorHandler(error, c);
	}
	#dispatch(request, executionCtx, env, method) {
		if (method === "HEAD") return (async () => new Response(null, await this.#dispatch(request, executionCtx, env, "GET")))();
		const path = this.getPath(request, { env });
		const matchResult = this.router.match(method, path);
		const c = new Context(request, {
			path,
			matchResult,
			env,
			executionCtx,
			notFoundHandler: this.#notFoundHandler,
			errorHandler: this.errorHandler
		});
		if (matchResult[0].length === 1) {
			let res;
			try {
				res = matchResult[0][0][0][0](c, async () => {
					c.res = await this.#notFoundHandler(c);
				});
			} catch (err) {
				return this.#handleError(err, c);
			}
			return res instanceof Promise ? res.then((resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
		}
		const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
		return (async () => {
			try {
				const context = await composed(c);
				if (!context.finalized) throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
				return context.res;
			} catch (err) {
				return this.#handleError(err, c);
			}
		})();
	}
	fetch = (request, ...rest) => {
		return this.#dispatch(request, rest[1], rest[0], request.method);
	};
	request = (input, requestInit, Env, executionCtx) => {
		if (input instanceof Request) return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
		input = input.toString();
		return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
	};
};
// node_modules/hono/dist/router/utils.js
var createNullObject = () => Object.create(null);
var checkOptionalParameter = (path) => {
	if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) return null;
	const segments = path.split("/");
	const results = [];
	let basePath = "";
	segments.forEach((segment) => {
		if (segment !== "" && !/\:/.test(segment)) basePath += "/" + segment;
		else if (/\:/.test(segment)) {
			if (segment.charCodeAt(segment.length - 1) === 63) {
				if (basePath.endsWith("*")) throw new UnsupportedPathError(path);
				if (results.length === 0 && basePath === "") results.push("/");
				else results.push(basePath);
				const optionalSegment = segment.slice(0, -1);
				basePath += "/" + optionalSegment;
				results.push(basePath);
			} else basePath += "/" + segment;
		}
	});
	return results.filter((v, i, a) => a.indexOf(v) === i);
};
// node_modules/hono/dist/router/reg-exp-router/matcher.js
var emptyParam = [];
function match(method, path) {
	const matchers = this.buildAllMatchers();
	const match = ((method, path) => {
		const matcher = matchers[method] || matchers["ALL"];
		const staticMatch = matcher[2][path];
		if (staticMatch) return staticMatch;
		const match = path.match(matcher[0]);
		if (!match) return [[], emptyParam];
		const index = match.indexOf("", 1);
		return [matcher[1][index], match];
	});
	this.match = match;
	return match(method, path);
}
// node_modules/hono/dist/router/reg-exp-router/node.js
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = "[^]*";
var PREFIXED_WILDCARD_REG_EXP_STR = "[^/]*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/[^]*)";
var PATH_ERROR = Symbol();
var regExpMetaChars = /* @__PURE__ */ new Set(".\\+*[^]$()");
function compareKey(a, b) {
	if (a.length === 1) return b.length === 1 ? a < b ? -1 : 1 : -1;
	if (b.length === 1) return 1;
	if (a === "[^]*" || a === "(?:|/[^]*)") return b === "[^]*" ? -1 : 1;
	else if (b === "[^]*" || b === "(?:|/[^]*)") return -1;
	if (a === "[^/]+") return 1;
	else if (b === "[^/]+") return -1;
	return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
var Node$1 = class Node {
	#index;
	#varIndex;
	#children = createNullObject();
	insert(tokens, index, paramMap, context, keys) {
		let node = this;
		for (let i = 0, len = tokens.length; i < len; i++) {
			const token = tokens[i];
			const pattern = token.length === 1 ? token === "*" ? i === len - 1 ? [
				"",
				"",
				ONLY_WILDCARD_REG_EXP_STR
			] : tokens[i + 1][0] !== "/" ? null : tokens[i - 1] === "/" ? [
				"",
				"",
				LABEL_REG_EXP_STR
			] : [
				"",
				"",
				PREFIXED_WILDCARD_REG_EXP_STR
			] : null : token === "/*" ? [
				"",
				"",
				TAIL_WILDCARD_REG_EXP_STR
			] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
			let nextNode;
			if (pattern) {
				const name = pattern[1];
				let regexpStr = pattern[2] || "[^/]+";
				if (name && pattern[2]) {
					if (regexpStr.startsWith("^")) throw PATH_ERROR;
					if (new RegExp(regexpStr).test("")) throw PATH_ERROR;
					regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
					if (/\((?!\?:)/.test(regexpStr)) throw PATH_ERROR;
					if (regexpStr.length === 1 && regExpMetaChars.has(regexpStr)) throw PATH_ERROR;
				}
				keys.push(regexpStr);
				nextNode = node.#children[regexpStr];
				if (!nextNode) {
					if (regexpStr !== "[^]*" && (regexpStr !== "(?:|/[^]*)" || node.#children["[^/]*"])) {
						for (const k in node.#children) if ((regexpStr.length > 1 || k.length > 1) && k !== "[^]*" && (k !== "(?:|/[^]*)" || regexpStr === "[^/]*")) throw PATH_ERROR;
					}
					nextNode = node.#children[regexpStr] = new Node();
				}
				if (name !== "") {
					nextNode.#varIndex ??= context.varIndex++;
					paramMap.push([name, nextNode.#varIndex]);
				}
			} else {
				keys.push(token);
				nextNode = node.#children[token];
				if (!nextNode) {
					for (const k in node.#children) if (k.length > 1 && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
					nextNode = node.#children[token] = new Node();
				}
			}
			node = nextNode;
		}
		if (node.#index !== void 0) throw PATH_ERROR;
		node.#index = index;
	}
	buildRegExpStr() {
		const strList = Object.keys(this.#children).sort(compareKey).map((k) => {
			const c = this.#children[k];
			const childStr = c.buildRegExpStr();
			return childStr === "" ? "" : (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + childStr;
		}).filter(Boolean);
		if (typeof this.#index === "number" && this.#index !== -1) strList.unshift(`#${this.#index}`);
		if (strList.length === 0) return "";
		if (strList.length === 1) return strList[0];
		return "(?:" + strList.join("|") + ")";
	}
};
// node_modules/hono/dist/router/reg-exp-router/trie.js
var Trie = class {
	#context = { varIndex: 0 };
	#root = new Node$1();
	#index = 0;
	paths = createNullObject();
	insert(path, isStatic) {
		const keys = [];
		if (isStatic) {
			this.#root.insert(path.split(""), -1, [], this.#context, keys);
			this.paths[path] = [
				-1,
				[],
				keys
			];
			return;
		}
		const paramAssoc = [];
		const groups = [];
		let markedPath = path;
		for (let i = 0;;) {
			let replaced = false;
			markedPath = markedPath.replace(/\{(?:\{[\d,]+\}|[^}])+\}/g, (m) => {
				const mark = `@\\${i}`;
				groups[i] = [mark, m];
				i++;
				replaced = true;
				return mark;
			});
			if (!replaced) break;
		}
		const tokens = markedPath.match(/(?::[^\/]+)|(?:\/\*$)|./gs) || [];
		for (let i = groups.length - 1; i >= 0; i--) {
			const [mark] = groups[i];
			for (let j = tokens.length - 1; j >= 0; j--) if (tokens[j].indexOf(mark) !== -1) {
				tokens[j] = tokens[j].replace(mark, groups[i][1]);
				break;
			}
		}
		this.#root.insert(tokens, this.#index, paramAssoc, this.#context, keys);
		this.paths[path] = [
			this.#index++,
			paramAssoc,
			keys
		];
	}
	buildRegExp() {
		let regexp = this.#root.buildRegExpStr();
		if (regexp === "") return [
			/^$/,
			[],
			[]
		];
		let captureIndex = 0;
		const indexReplacementMap = [];
		const paramReplacementMap = [];
		regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
			if (handlerIndex !== void 0) {
				indexReplacementMap[++captureIndex] = Number(handlerIndex);
				return "$()";
			}
			if (paramIndex !== void 0) {
				paramReplacementMap[Number(paramIndex)] = ++captureIndex;
				return "";
			}
			return "";
		});
		return [
			new RegExp(`^${regexp}`),
			indexReplacementMap,
			paramReplacementMap
		];
	}
};
// node_modules/hono/dist/router/reg-exp-router/router.js
function endsWithWildcard(keys) {
	const tail = keys[keys.length - 1];
	return tail === "[^]*" || tail === "(?:|/[^]*)";
}
function covers(wildcard, target) {
	const last = wildcard.length - 1;
	for (let i = 0; i < last; i++) if (wildcard[i] !== target[i]) return i === last - 1 && wildcard[i] === "[^/]*" && target.length === i;
	return wildcard[last] === "[^]*" || target.length === last || target[last] === "/";
}
var RegExpRouter = class {
	name = "RegExpRouter";
	#handlers;
	#tries;
	constructor() {
		this.#handlers = { ["ALL"]: [] };
		this.#tries = { ["ALL"]: new Trie() };
	}
	#insertPath(method, path) {
		try {
			this.#tries[method].insert(path, !/\*|\/:/.test(path));
		} catch (e) {
			throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
		}
	}
	add(method, path, handler) {
		const handlers = this.#handlers;
		if (!handlers) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
		const tries = this.#tries;
		if (!handlers[method]) {
			tries[method] = new Trie();
			handlers[method] = [...handlers["ALL"]];
			for (const p in tries["ALL"].paths) this.#insertPath(method, p);
		}
		if (path === "/*") path = "*";
		const methods = method === "ALL" ? Object.keys(handlers) : [method];
		const paths = checkOptionalParameter(path) || [path];
		for (const path of paths) for (const m of methods) {
			if (!tries[m].paths[path]) this.#insertPath(m, path);
			handlers[m].push([handler, path]);
		}
	}
	match = match;
	buildAllMatchers() {
		const matchers = createNullObject();
		for (const method of Object.keys(this.#handlers)) matchers[method] = this.#buildMatcher(method);
		this.#handlers = this.#tries = void 0;
		return matchers;
	}
	#buildMatcher(method) {
		const handlers = this.#handlers[method];
		const trie = this.#tries[method];
		const staticMap = createNullObject();
		const handlerData = [];
		const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
		const own = createNullObject();
		const entries = handlers.map(([h, p], i) => {
			(own[p] ??= []).push(i);
			return [h, trie.paths[p][1].reduceRight((map, [key, varIndex]) => {
				map[key] = paramReplacementMap[varIndex];
				return map;
			}, createNullObject())];
		});
		const wildcards = Object.keys(own).filter((p) => endsWithWildcard(trie.paths[p][2]));
		for (const path in trie.paths) {
			const [index, , keys] = trie.paths[path];
			const indexes = [...own[path]];
			for (const p of wildcards) if (p !== path && covers(trie.paths[p][2], keys)) indexes.push(...own[p]);
			const data = indexes.sort((a, b) => a - b).map((i) => entries[i]);
			if (index === -1) {
				const last = Math.max(-1, ...data.flatMap(([, map]) => Object.values(map)));
				staticMap[path] = [data, last === -1 ? emptyParam : path.match(regexp).slice(0, last + 1)];
			} else handlerData[index] = data;
		}
		return [
			regexp,
			indexReplacementMap.map((i) => handlerData[i]),
			staticMap
		];
	}
};
// node_modules/hono/dist/router/smart-router/router.js
var SmartRouter = class {
	name = "SmartRouter";
	#routers = [];
	#routes = [];
	constructor(init) {
		this.#routers = init.routers;
	}
	add(method, path, handler) {
		if (!this.#routes) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
		this.#routes.push([
			method,
			path,
			handler
		]);
	}
	match(method, path) {
		if (!this.#routes) throw new Error("Fatal error");
		const routers = this.#routers;
		const routes = this.#routes;
		const len = routers.length;
		let i = 0;
		let res;
		for (; i < len; i++) {
			const router = routers[i];
			try {
				for (let i = 0, len = routes.length; i < len; i++) router.add(...routes[i]);
				res = router.match(method, path);
			} catch (e) {
				if (e instanceof UnsupportedPathError) continue;
				throw e;
			}
			this.match = router.match.bind(router);
			this.#routers = [router];
			this.#routes = void 0;
			break;
		}
		if (i === len) throw new Error("Fatal error");
		this.name = `SmartRouter + ${this.activeRouter.name}`;
		return res;
	}
	get activeRouter() {
		if (this.#routes || this.#routers.length !== 1) throw new Error("No active router has been determined yet.");
		return this.#routers[0];
	}
};
// node_modules/hono/dist/router/trie-router/node.js
var emptyParams = createNullObject();
var order = 0;
var Node = class Node {
	#methods = [];
	#children = createNullObject();
	#patterns = [];
	#pattern;
	#params = emptyParams;
	insert(method, path, handler) {
		let curNode = this;
		const parts = splitRoutingPath(path);
		const possibleKeys = /* @__PURE__ */ new Set();
		let i = 0;
		for (const p of parts) {
			const pattern = getPattern(p, parts[++i]) || (p && p.indexOf("*") === p.length - 1 ? p : null);
			const isParam = Array.isArray(pattern);
			const key = isParam ? pattern[0] : pattern || p;
			const child = curNode.#children[key] ||= new Node();
			if (pattern && !child.#pattern) {
				child.#pattern = pattern;
				curNode.#patterns.push(child);
			}
			curNode = child;
			if (isParam) possibleKeys.add(pattern[1]);
		}
		const methodMap = createNullObject();
		methodMap[method] = {
			handler,
			possibleKeys: [...possibleKeys],
			score: ++order
		};
		curNode.#methods.push(methodMap);
	}
	#pushHandlerSets(handlerSets, node, method, nodeParams, params) {
		for (let i = 0, len = node.#methods.length; i < len; i++) {
			const m = node.#methods[i];
			const handlerSet = m[method] || m["ALL"];
			if (handlerSet) {
				handlerSet.params = createNullObject();
				handlerSets.push(handlerSet);
				for (let i = 0, len = handlerSet.possibleKeys.length; i < len; i++) {
					const key = handlerSet.possibleKeys[i];
					handlerSet.params[key] = params?.[key] && !i ? params[key] : nodeParams[key] ?? params?.[key];
				}
			}
		}
	}
	search(method, path) {
		const handlerSets = [];
		this.#params = emptyParams;
		let curNodes = [this];
		const parts = splitPath(path);
		const curNodesQueue = [];
		const len = parts.length;
		let partOffsets = null;
		for (let i = 0; i < len; i++) {
			const part = parts[i];
			const isLast = i === len - 1;
			const tempNodes = [];
			for (let j = 0, len2 = curNodes.length; j < len2; j++) {
				const node = curNodes[j];
				const nextNode = node.#children[part];
				if (nextNode && nextNode.#pattern === void 0) {
					nextNode.#params = node.#params;
					if (isLast) {
						if (nextNode.#children["*"]) this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
						this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
					} else tempNodes.push(nextNode);
				}
				for (const child of node.#patterns) {
					const pattern = child.#pattern;
					const params = node.#params === emptyParams ? {} : { ...node.#params };
					if (typeof pattern === "string") {
						if (pattern === "*" || part.startsWith(pattern.slice(0, -1))) {
							this.#pushHandlerSets(handlerSets, child, method, node.#params);
							if (pattern !== "*" || part !== "") {
								if (isLast && child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params);
								child.#params = params;
								tempNodes.push(child);
							}
						}
						continue;
					}
					const [, name, matcher] = pattern;
					if (!part && matcher === true) continue;
					if (matcher !== true) {
						if (!partOffsets) {
							partOffsets = [];
							let offset = path[0] === "/" ? 1 : 0;
							for (let p = 0; p < len; p++) {
								partOffsets[p] = offset;
								offset += parts[p].length + 1;
							}
						}
						const restPathString = path.slice(partOffsets[i]);
						const m = matcher.exec(restPathString);
						if (m) {
							if (!Object.hasOwn(params, name)) params[name] = m[0];
							this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
							if (m[0].length === restPathString.length && child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params, params);
							for (const _ in child.#children) {
								child.#params = params;
								const componentCount = m[0].match(/\//g)?.length ?? 0;
								(curNodesQueue[componentCount] ||= []).push(child);
								break;
							}
							continue;
						}
					}
					if (matcher === true || matcher.test(part)) {
						if (!Object.hasOwn(params, name)) params[name] = part;
						if (isLast) {
							this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
							if (child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
						} else {
							child.#params = params;
							tempNodes.push(child);
						}
					}
				}
			}
			const shifted = curNodesQueue.shift();
			curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
		}
		if (handlerSets[1]) handlerSets.sort((a, b) => {
			return a.score - b.score;
		});
		return [handlerSets.map(({ handler, params }) => [handler, params])];
	}
};
// node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = class {
	name = "TrieRouter";
	#node = new Node();
	add(method, path, handler) {
		for (const result of checkOptionalParameter(path) || [path]) this.#node.insert(method, result, handler);
	}
	match(method, path) {
		return this.#node.search(method, path);
	}
};
// node_modules/hono/dist/hono.js
var Hono = class extends Hono$1 {
	constructor(options = {}) {
		super(options);
		this.router = options.router ?? new SmartRouter({ routers: [new RegExpRouter(), new TrieRouter()] });
	}
};
// node_modules/qrcode/lib/can-promise.js
var require_can_promise = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = function() {
		return typeof Promise === "function" && Promise.prototype && Promise.prototype.then;
	};
}));
// node_modules/qrcode/lib/core/utils.js
var require_utils$1 = /* @__PURE__ */ __commonJSMin(((exports) => {
	var toSJISFunction;
	var CODEWORDS_COUNT = [
		0,
		26,
		44,
		70,
		100,
		134,
		172,
		196,
		242,
		292,
		346,
		404,
		466,
		532,
		581,
		655,
		733,
		815,
		901,
		991,
		1085,
		1156,
		1258,
		1364,
		1474,
		1588,
		1706,
		1828,
		1921,
		2051,
		2185,
		2323,
		2465,
		2611,
		2761,
		2876,
		3034,
		3196,
		3362,
		3532,
		3706
	];
	/**
	* Returns the QR Code size for the specified version
	*
	* @param  {Number} version QR Code version
	* @return {Number}         size of QR code
	*/
	exports.getSymbolSize = function getSymbolSize(version) {
		if (!version) throw new Error("\"version\" cannot be null or undefined");
		if (version < 1 || version > 40) throw new Error("\"version\" should be in range from 1 to 40");
		return version * 4 + 17;
	};
	/**
	* Returns the total number of codewords used to store data and EC information.
	*
	* @param  {Number} version QR Code version
	* @return {Number}         Data length in bits
	*/
	exports.getSymbolTotalCodewords = function getSymbolTotalCodewords(version) {
		return CODEWORDS_COUNT[version];
	};
	/**
	* Encode data with Bose-Chaudhuri-Hocquenghem
	*
	* @param  {Number} data Value to encode
	* @return {Number}      Encoded value
	*/
	exports.getBCHDigit = function(data) {
		let digit = 0;
		while (data !== 0) {
			digit++;
			data >>>= 1;
		}
		return digit;
	};
	exports.setToSJISFunction = function setToSJISFunction(f) {
		if (typeof f !== "function") throw new Error("\"toSJISFunc\" is not a valid function.");
		toSJISFunction = f;
	};
	exports.isKanjiModeEnabled = function() {
		return typeof toSJISFunction !== "undefined";
	};
	exports.toSJIS = function toSJIS(kanji) {
		return toSJISFunction(kanji);
	};
}));
// node_modules/qrcode/lib/core/error-correction-level.js
var require_error_correction_level = /* @__PURE__ */ __commonJSMin(((exports) => {
	exports.L = { bit: 1 };
	exports.M = { bit: 0 };
	exports.Q = { bit: 3 };
	exports.H = { bit: 2 };
	function fromString(string) {
		if (typeof string !== "string") throw new Error("Param is not a string");
		switch (string.toLowerCase()) {
			case "l":
			case "low": return exports.L;
			case "m":
			case "medium": return exports.M;
			case "q":
			case "quartile": return exports.Q;
			case "h":
			case "high": return exports.H;
			default: throw new Error("Unknown EC Level: " + string);
		}
	}
	exports.isValid = function isValid(level) {
		return level && typeof level.bit !== "undefined" && level.bit >= 0 && level.bit < 4;
	};
	exports.from = function from(value, defaultValue) {
		if (exports.isValid(value)) return value;
		try {
			return fromString(value);
		} catch (e) {
			return defaultValue;
		}
	};
}));
// node_modules/qrcode/lib/core/bit-buffer.js
var require_bit_buffer = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function BitBuffer() {
		this.buffer = [];
		this.length = 0;
	}
	BitBuffer.prototype = {
		get: function(index) {
			const bufIndex = Math.floor(index / 8);
			return (this.buffer[bufIndex] >>> 7 - index % 8 & 1) === 1;
		},
		put: function(num, length) {
			for (let i = 0; i < length; i++) this.putBit((num >>> length - i - 1 & 1) === 1);
		},
		getLengthInBits: function() {
			return this.length;
		},
		putBit: function(bit) {
			const bufIndex = Math.floor(this.length / 8);
			if (this.buffer.length <= bufIndex) this.buffer.push(0);
			if (bit) this.buffer[bufIndex] |= 128 >>> this.length % 8;
			this.length++;
		}
	};
	module.exports = BitBuffer;
}));
// node_modules/qrcode/lib/core/bit-matrix.js
var require_bit_matrix = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Helper class to handle QR Code symbol modules
	*
	* @param {Number} size Symbol size
	*/
	function BitMatrix(size) {
		if (!size || size < 1) throw new Error("BitMatrix size must be defined and greater than 0");
		this.size = size;
		this.data = new Uint8Array(size * size);
		this.reservedBit = new Uint8Array(size * size);
	}
	/**
	* Set bit value at specified location
	* If reserved flag is set, this bit will be ignored during masking process
	*
	* @param {Number}  row
	* @param {Number}  col
	* @param {Boolean} value
	* @param {Boolean} reserved
	*/
	BitMatrix.prototype.set = function(row, col, value, reserved) {
		const index = row * this.size + col;
		this.data[index] = value;
		if (reserved) this.reservedBit[index] = true;
	};
	/**
	* Returns bit value at specified location
	*
	* @param  {Number}  row
	* @param  {Number}  col
	* @return {Boolean}
	*/
	BitMatrix.prototype.get = function(row, col) {
		return this.data[row * this.size + col];
	};
	/**
	* Applies xor operator at specified location
	* (used during masking process)
	*
	* @param {Number}  row
	* @param {Number}  col
	* @param {Boolean} value
	*/
	BitMatrix.prototype.xor = function(row, col, value) {
		this.data[row * this.size + col] ^= value;
	};
	/**
	* Check if bit at specified location is reserved
	*
	* @param {Number}   row
	* @param {Number}   col
	* @return {Boolean}
	*/
	BitMatrix.prototype.isReserved = function(row, col) {
		return this.reservedBit[row * this.size + col];
	};
	module.exports = BitMatrix;
}));
// node_modules/qrcode/lib/core/alignment-pattern.js
var require_alignment_pattern = /* @__PURE__ */ __commonJSMin(((exports) => {
	/**
	* Alignment pattern are fixed reference pattern in defined positions
	* in a matrix symbology, which enables the decode software to re-synchronise
	* the coordinate mapping of the image modules in the event of moderate amounts
	* of distortion of the image.
	*
	* Alignment patterns are present only in QR Code symbols of version 2 or larger
	* and their number depends on the symbol version.
	*/
	var getSymbolSize = require_utils$1().getSymbolSize;
	/**
	* Calculate the row/column coordinates of the center module of each alignment pattern
	* for the specified QR Code version.
	*
	* The alignment patterns are positioned symmetrically on either side of the diagonal
	* running from the top left corner of the symbol to the bottom right corner.
	*
	* Since positions are simmetrical only half of the coordinates are returned.
	* Each item of the array will represent in turn the x and y coordinate.
	* @see {@link getPositions}
	*
	* @param  {Number} version QR Code version
	* @return {Array}          Array of coordinate
	*/
	exports.getRowColCoords = function getRowColCoords(version) {
		if (version === 1) return [];
		const posCount = Math.floor(version / 7) + 2;
		const size = getSymbolSize(version);
		const intervals = size === 145 ? 26 : Math.ceil((size - 13) / (2 * posCount - 2)) * 2;
		const positions = [size - 7];
		for (let i = 1; i < posCount - 1; i++) positions[i] = positions[i - 1] - intervals;
		positions.push(6);
		return positions.reverse();
	};
	/**
	* Returns an array containing the positions of each alignment pattern.
	* Each array's element represent the center point of the pattern as (x, y) coordinates
	*
	* Coordinates are calculated expanding the row/column coordinates returned by {@link getRowColCoords}
	* and filtering out the items that overlaps with finder pattern
	*
	* @example
	* For a Version 7 symbol {@link getRowColCoords} returns values 6, 22 and 38.
	* The alignment patterns, therefore, are to be centered on (row, column)
	* positions (6,22), (22,6), (22,22), (22,38), (38,22), (38,38).
	* Note that the coordinates (6,6), (6,38), (38,6) are occupied by finder patterns
	* and are not therefore used for alignment patterns.
	*
	* let pos = getPositions(7)
	* // [[6,22], [22,6], [22,22], [22,38], [38,22], [38,38]]
	*
	* @param  {Number} version QR Code version
	* @return {Array}          Array of coordinates
	*/
	exports.getPositions = function getPositions(version) {
		const coords = [];
		const pos = exports.getRowColCoords(version);
		const posLength = pos.length;
		for (let i = 0; i < posLength; i++) for (let j = 0; j < posLength; j++) {
			if (i === 0 && j === 0 || i === 0 && j === posLength - 1 || i === posLength - 1 && j === 0) continue;
			coords.push([pos[i], pos[j]]);
		}
		return coords;
	};
}));
// node_modules/qrcode/lib/core/finder-pattern.js
var require_finder_pattern = /* @__PURE__ */ __commonJSMin(((exports) => {
	var getSymbolSize = require_utils$1().getSymbolSize;
	var FINDER_PATTERN_SIZE = 7;
	/**
	* Returns an array containing the positions of each finder pattern.
	* Each array's element represent the top-left point of the pattern as (x, y) coordinates
	*
	* @param  {Number} version QR Code version
	* @return {Array}          Array of coordinates
	*/
	exports.getPositions = function getPositions(version) {
		const size = getSymbolSize(version);
		return [
			[0, 0],
			[size - FINDER_PATTERN_SIZE, 0],
			[0, size - FINDER_PATTERN_SIZE]
		];
	};
}));
// node_modules/qrcode/lib/core/mask-pattern.js
var require_mask_pattern = /* @__PURE__ */ __commonJSMin(((exports) => {
	/**
	* Data mask pattern reference
	* @type {Object}
	*/
	exports.Patterns = {
		PATTERN000: 0,
		PATTERN001: 1,
		PATTERN010: 2,
		PATTERN011: 3,
		PATTERN100: 4,
		PATTERN101: 5,
		PATTERN110: 6,
		PATTERN111: 7
	};
	/**
	* Weighted penalty scores for the undesirable features
	* @type {Object}
	*/
	var PenaltyScores = {
		N1: 3,
		N2: 3,
		N3: 40,
		N4: 10
	};
	/**
	* Check if mask pattern value is valid
	*
	* @param  {Number}  mask    Mask pattern
	* @return {Boolean}         true if valid, false otherwise
	*/
	exports.isValid = function isValid(mask) {
		return mask != null && mask !== "" && !isNaN(mask) && mask >= 0 && mask <= 7;
	};
	/**
	* Returns mask pattern from a value.
	* If value is not valid, returns undefined
	*
	* @param  {Number|String} value        Mask pattern value
	* @return {Number}                     Valid mask pattern or undefined
	*/
	exports.from = function from(value) {
		return exports.isValid(value) ? parseInt(value, 10) : void 0;
	};
	/**
	* Find adjacent modules in row/column with the same color
	* and assign a penalty value.
	*
	* Points: N1 + i
	* i is the amount by which the number of adjacent modules of the same color exceeds 5
	*/
	exports.getPenaltyN1 = function getPenaltyN1(data) {
		const size = data.size;
		let points = 0;
		let sameCountCol = 0;
		let sameCountRow = 0;
		let lastCol = null;
		let lastRow = null;
		for (let row = 0; row < size; row++) {
			sameCountCol = sameCountRow = 0;
			lastCol = lastRow = null;
			for (let col = 0; col < size; col++) {
				let module = data.get(row, col);
				if (module === lastCol) sameCountCol++;
				else {
					if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
					lastCol = module;
					sameCountCol = 1;
				}
				module = data.get(col, row);
				if (module === lastRow) sameCountRow++;
				else {
					if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
					lastRow = module;
					sameCountRow = 1;
				}
			}
			if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
			if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
		}
		return points;
	};
	/**
	* Find 2x2 blocks with the same color and assign a penalty value
	*
	* Points: N2 * (m - 1) * (n - 1)
	*/
	exports.getPenaltyN2 = function getPenaltyN2(data) {
		const size = data.size;
		let points = 0;
		for (let row = 0; row < size - 1; row++) for (let col = 0; col < size - 1; col++) {
			const last = data.get(row, col) + data.get(row, col + 1) + data.get(row + 1, col) + data.get(row + 1, col + 1);
			if (last === 4 || last === 0) points++;
		}
		return points * PenaltyScores.N2;
	};
	/**
	* Find 1:1:3:1:1 ratio (dark:light:dark:light:dark) pattern in row/column,
	* preceded or followed by light area 4 modules wide
	*
	* Points: N3 * number of pattern found
	*/
	exports.getPenaltyN3 = function getPenaltyN3(data) {
		const size = data.size;
		let points = 0;
		let bitsCol = 0;
		let bitsRow = 0;
		for (let row = 0; row < size; row++) {
			bitsCol = bitsRow = 0;
			for (let col = 0; col < size; col++) {
				bitsCol = bitsCol << 1 & 2047 | data.get(row, col);
				if (col >= 10 && (bitsCol === 1488 || bitsCol === 93)) points++;
				bitsRow = bitsRow << 1 & 2047 | data.get(col, row);
				if (col >= 10 && (bitsRow === 1488 || bitsRow === 93)) points++;
			}
		}
		return points * PenaltyScores.N3;
	};
	/**
	* Calculate proportion of dark modules in entire symbol
	*
	* Points: N4 * k
	*
	* k is the rating of the deviation of the proportion of dark modules
	* in the symbol from 50% in steps of 5%
	*/
	exports.getPenaltyN4 = function getPenaltyN4(data) {
		let darkCount = 0;
		const modulesCount = data.data.length;
		for (let i = 0; i < modulesCount; i++) darkCount += data.data[i];
		return Math.abs(Math.ceil(darkCount * 100 / modulesCount / 5) - 10) * PenaltyScores.N4;
	};
	/**
	* Return mask value at given position
	*
	* @param  {Number} maskPattern Pattern reference value
	* @param  {Number} i           Row
	* @param  {Number} j           Column
	* @return {Boolean}            Mask value
	*/
	function getMaskAt(maskPattern, i, j) {
		switch (maskPattern) {
			case exports.Patterns.PATTERN000: return (i + j) % 2 === 0;
			case exports.Patterns.PATTERN001: return i % 2 === 0;
			case exports.Patterns.PATTERN010: return j % 3 === 0;
			case exports.Patterns.PATTERN011: return (i + j) % 3 === 0;
			case exports.Patterns.PATTERN100: return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
			case exports.Patterns.PATTERN101: return i * j % 2 + i * j % 3 === 0;
			case exports.Patterns.PATTERN110: return (i * j % 2 + i * j % 3) % 2 === 0;
			case exports.Patterns.PATTERN111: return (i * j % 3 + (i + j) % 2) % 2 === 0;
			default: throw new Error("bad maskPattern:" + maskPattern);
		}
	}
	/**
	* Apply a mask pattern to a BitMatrix
	*
	* @param  {Number}    pattern Pattern reference number
	* @param  {BitMatrix} data    BitMatrix data
	*/
	exports.applyMask = function applyMask(pattern, data) {
		const size = data.size;
		for (let col = 0; col < size; col++) for (let row = 0; row < size; row++) {
			if (data.isReserved(row, col)) continue;
			data.xor(row, col, getMaskAt(pattern, row, col));
		}
	};
	/**
	* Returns the best mask pattern for data
	*
	* @param  {BitMatrix} data
	* @return {Number} Mask pattern reference number
	*/
	exports.getBestMask = function getBestMask(data, setupFormatFunc) {
		const numPatterns = Object.keys(exports.Patterns).length;
		let bestPattern = 0;
		let lowerPenalty = 1e400;
		for (let p = 0; p < numPatterns; p++) {
			setupFormatFunc(p);
			exports.applyMask(p, data);
			const penalty = exports.getPenaltyN1(data) + exports.getPenaltyN2(data) + exports.getPenaltyN3(data) + exports.getPenaltyN4(data);
			exports.applyMask(p, data);
			if (penalty < lowerPenalty) {
				lowerPenalty = penalty;
				bestPattern = p;
			}
		}
		return bestPattern;
	};
}));
// node_modules/qrcode/lib/core/error-correction-code.js
var require_error_correction_code = /* @__PURE__ */ __commonJSMin(((exports) => {
	var ECLevel = require_error_correction_level();
	var EC_BLOCKS_TABLE = [
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		2,
		2,
		1,
		2,
		2,
		4,
		1,
		2,
		4,
		4,
		2,
		4,
		4,
		4,
		2,
		4,
		6,
		5,
		2,
		4,
		6,
		6,
		2,
		5,
		8,
		8,
		4,
		5,
		8,
		8,
		4,
		5,
		8,
		11,
		4,
		8,
		10,
		11,
		4,
		9,
		12,
		16,
		4,
		9,
		16,
		16,
		6,
		10,
		12,
		18,
		6,
		10,
		17,
		16,
		6,
		11,
		16,
		19,
		6,
		13,
		18,
		21,
		7,
		14,
		21,
		25,
		8,
		16,
		20,
		25,
		8,
		17,
		23,
		25,
		9,
		17,
		23,
		34,
		9,
		18,
		25,
		30,
		10,
		20,
		27,
		32,
		12,
		21,
		29,
		35,
		12,
		23,
		34,
		37,
		12,
		25,
		34,
		40,
		13,
		26,
		35,
		42,
		14,
		28,
		38,
		45,
		15,
		29,
		40,
		48,
		16,
		31,
		43,
		51,
		17,
		33,
		45,
		54,
		18,
		35,
		48,
		57,
		19,
		37,
		51,
		60,
		19,
		38,
		53,
		63,
		20,
		40,
		56,
		66,
		21,
		43,
		59,
		70,
		22,
		45,
		62,
		74,
		24,
		47,
		65,
		77,
		25,
		49,
		68,
		81
	];
	var EC_CODEWORDS_TABLE = [
		7,
		10,
		13,
		17,
		10,
		16,
		22,
		28,
		15,
		26,
		36,
		44,
		20,
		36,
		52,
		64,
		26,
		48,
		72,
		88,
		36,
		64,
		96,
		112,
		40,
		72,
		108,
		130,
		48,
		88,
		132,
		156,
		60,
		110,
		160,
		192,
		72,
		130,
		192,
		224,
		80,
		150,
		224,
		264,
		96,
		176,
		260,
		308,
		104,
		198,
		288,
		352,
		120,
		216,
		320,
		384,
		132,
		240,
		360,
		432,
		144,
		280,
		408,
		480,
		168,
		308,
		448,
		532,
		180,
		338,
		504,
		588,
		196,
		364,
		546,
		650,
		224,
		416,
		600,
		700,
		224,
		442,
		644,
		750,
		252,
		476,
		690,
		816,
		270,
		504,
		750,
		900,
		300,
		560,
		810,
		960,
		312,
		588,
		870,
		1050,
		336,
		644,
		952,
		1110,
		360,
		700,
		1020,
		1200,
		390,
		728,
		1050,
		1260,
		420,
		784,
		1140,
		1350,
		450,
		812,
		1200,
		1440,
		480,
		868,
		1290,
		1530,
		510,
		924,
		1350,
		1620,
		540,
		980,
		1440,
		1710,
		570,
		1036,
		1530,
		1800,
		570,
		1064,
		1590,
		1890,
		600,
		1120,
		1680,
		1980,
		630,
		1204,
		1770,
		2100,
		660,
		1260,
		1860,
		2220,
		720,
		1316,
		1950,
		2310,
		750,
		1372,
		2040,
		2430
	];
	/**
	* Returns the number of error correction block that the QR Code should contain
	* for the specified version and error correction level.
	*
	* @param  {Number} version              QR Code version
	* @param  {Number} errorCorrectionLevel Error correction level
	* @return {Number}                      Number of error correction blocks
	*/
	exports.getBlocksCount = function getBlocksCount(version, errorCorrectionLevel) {
		switch (errorCorrectionLevel) {
			case ECLevel.L: return EC_BLOCKS_TABLE[(version - 1) * 4 + 0];
			case ECLevel.M: return EC_BLOCKS_TABLE[(version - 1) * 4 + 1];
			case ECLevel.Q: return EC_BLOCKS_TABLE[(version - 1) * 4 + 2];
			case ECLevel.H: return EC_BLOCKS_TABLE[(version - 1) * 4 + 3];
			default: return;
		}
	};
	/**
	* Returns the number of error correction codewords to use for the specified
	* version and error correction level.
	*
	* @param  {Number} version              QR Code version
	* @param  {Number} errorCorrectionLevel Error correction level
	* @return {Number}                      Number of error correction codewords
	*/
	exports.getTotalCodewordsCount = function getTotalCodewordsCount(version, errorCorrectionLevel) {
		switch (errorCorrectionLevel) {
			case ECLevel.L: return EC_CODEWORDS_TABLE[(version - 1) * 4 + 0];
			case ECLevel.M: return EC_CODEWORDS_TABLE[(version - 1) * 4 + 1];
			case ECLevel.Q: return EC_CODEWORDS_TABLE[(version - 1) * 4 + 2];
			case ECLevel.H: return EC_CODEWORDS_TABLE[(version - 1) * 4 + 3];
			default: return;
		}
	};
}));
// node_modules/qrcode/lib/core/galois-field.js
var require_galois_field = /* @__PURE__ */ __commonJSMin(((exports) => {
	var EXP_TABLE = /* @__PURE__ */ new Uint8Array(512);
	var LOG_TABLE = /* @__PURE__ */ new Uint8Array(256);
	(function initTables() {
		let x = 1;
		for (let i = 0; i < 255; i++) {
			EXP_TABLE[i] = x;
			LOG_TABLE[x] = i;
			x <<= 1;
			if (x & 256) x ^= 285;
		}
		for (let i = 255; i < 512; i++) EXP_TABLE[i] = EXP_TABLE[i - 255];
	})();
	/**
	* Returns log value of n inside Galois Field
	*
	* @param  {Number} n
	* @return {Number}
	*/
	exports.log = function log(n) {
		if (n < 1) throw new Error("log(" + n + ")");
		return LOG_TABLE[n];
	};
	/**
	* Returns anti-log value of n inside Galois Field
	*
	* @param  {Number} n
	* @return {Number}
	*/
	exports.exp = function exp(n) {
		return EXP_TABLE[n];
	};
	/**
	* Multiplies two number inside Galois Field
	*
	* @param  {Number} x
	* @param  {Number} y
	* @return {Number}
	*/
	exports.mul = function mul(x, y) {
		if (x === 0 || y === 0) return 0;
		return EXP_TABLE[LOG_TABLE[x] + LOG_TABLE[y]];
	};
}));
// node_modules/qrcode/lib/core/polynomial.js
var require_polynomial = /* @__PURE__ */ __commonJSMin(((exports) => {
	var GF = require_galois_field();
	/**
	* Multiplies two polynomials inside Galois Field
	*
	* @param  {Uint8Array} p1 Polynomial
	* @param  {Uint8Array} p2 Polynomial
	* @return {Uint8Array}    Product of p1 and p2
	*/
	exports.mul = function mul(p1, p2) {
		const coeff = new Uint8Array(p1.length + p2.length - 1);
		for (let i = 0; i < p1.length; i++) for (let j = 0; j < p2.length; j++) coeff[i + j] ^= GF.mul(p1[i], p2[j]);
		return coeff;
	};
	/**
	* Calculate the remainder of polynomials division
	*
	* @param  {Uint8Array} divident Polynomial
	* @param  {Uint8Array} divisor  Polynomial
	* @return {Uint8Array}          Remainder
	*/
	exports.mod = function mod(divident, divisor) {
		let result = new Uint8Array(divident);
		while (result.length - divisor.length >= 0) {
			const coeff = result[0];
			for (let i = 0; i < divisor.length; i++) result[i] ^= GF.mul(divisor[i], coeff);
			let offset = 0;
			while (offset < result.length && result[offset] === 0) offset++;
			result = result.slice(offset);
		}
		return result;
	};
	/**
	* Generate an irreducible generator polynomial of specified degree
	* (used by Reed-Solomon encoder)
	*
	* @param  {Number} degree Degree of the generator polynomial
	* @return {Uint8Array}    Buffer containing polynomial coefficients
	*/
	exports.generateECPolynomial = function generateECPolynomial(degree) {
		let poly = new Uint8Array([1]);
		for (let i = 0; i < degree; i++) poly = exports.mul(poly, new Uint8Array([1, GF.exp(i)]));
		return poly;
	};
}));
// node_modules/qrcode/lib/core/reed-solomon-encoder.js
var require_reed_solomon_encoder = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Polynomial = require_polynomial();
	function ReedSolomonEncoder(degree) {
		this.genPoly = void 0;
		this.degree = degree;
		if (this.degree) this.initialize(this.degree);
	}
	/**
	* Initialize the encoder.
	* The input param should correspond to the number of error correction codewords.
	*
	* @param  {Number} degree
	*/
	ReedSolomonEncoder.prototype.initialize = function initialize(degree) {
		this.degree = degree;
		this.genPoly = Polynomial.generateECPolynomial(this.degree);
	};
	/**
	* Encodes a chunk of data
	*
	* @param  {Uint8Array} data Buffer containing input data
	* @return {Uint8Array}      Buffer containing encoded data
	*/
	ReedSolomonEncoder.prototype.encode = function encode(data) {
		if (!this.genPoly) throw new Error("Encoder not initialized");
		const paddedData = new Uint8Array(data.length + this.degree);
		paddedData.set(data);
		const remainder = Polynomial.mod(paddedData, this.genPoly);
		const start = this.degree - remainder.length;
		if (start > 0) {
			const buff = new Uint8Array(this.degree);
			buff.set(remainder, start);
			return buff;
		}
		return remainder;
	};
	module.exports = ReedSolomonEncoder;
}));
// node_modules/qrcode/lib/core/version-check.js
var require_version_check = /* @__PURE__ */ __commonJSMin(((exports) => {
	/**
	* Check if QR Code version is valid
	*
	* @param  {Number}  version QR Code version
	* @return {Boolean}         true if valid version, false otherwise
	*/
	exports.isValid = function isValid(version) {
		return !isNaN(version) && version >= 1 && version <= 40;
	};
}));
// node_modules/qrcode/lib/core/regex.js
var require_regex = /* @__PURE__ */ __commonJSMin(((exports) => {
	var numeric = "[0-9]+";
	var alphanumeric = "[A-Z $%*+\\-./:]+";
	var kanji = "(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";
	kanji = kanji.replace(/u/g, "\\u");
	var byte = "(?:(?![A-Z0-9 $%*+\\-./:]|" + kanji + ")(?:.|[\r\n]))+";
	exports.KANJI = new RegExp(kanji, "g");
	exports.BYTE_KANJI = /* @__PURE__ */ new RegExp("[^A-Z0-9 $%*+\\-./:]+", "g");
	exports.BYTE = new RegExp(byte, "g");
	exports.NUMERIC = new RegExp(numeric, "g");
	exports.ALPHANUMERIC = new RegExp(alphanumeric, "g");
	var TEST_KANJI = new RegExp("^" + kanji + "$");
	var TEST_NUMERIC = /* @__PURE__ */ new RegExp("^[0-9]+$");
	var TEST_ALPHANUMERIC = /* @__PURE__ */ new RegExp("^[A-Z0-9 $%*+\\-./:]+$");
	exports.testKanji = function testKanji(str) {
		return TEST_KANJI.test(str);
	};
	exports.testNumeric = function testNumeric(str) {
		return TEST_NUMERIC.test(str);
	};
	exports.testAlphanumeric = function testAlphanumeric(str) {
		return TEST_ALPHANUMERIC.test(str);
	};
}));
// node_modules/qrcode/lib/core/mode.js
var require_mode = /* @__PURE__ */ __commonJSMin(((exports) => {
	var VersionCheck = require_version_check();
	var Regex = require_regex();
	/**
	* Numeric mode encodes data from the decimal digit set (0 - 9)
	* (byte values 30HEX to 39HEX).
	* Normally, 3 data characters are represented by 10 bits.
	*
	* @type {Object}
	*/
	exports.NUMERIC = {
		id: "Numeric",
		bit: 1,
		ccBits: [
			10,
			12,
			14
		]
	};
	/**
	* Alphanumeric mode encodes data from a set of 45 characters,
	* i.e. 10 numeric digits (0 - 9),
	*      26 alphabetic characters (A - Z),
	*   and 9 symbols (SP, $, %, *, +, -, ., /, :).
	* Normally, two input characters are represented by 11 bits.
	*
	* @type {Object}
	*/
	exports.ALPHANUMERIC = {
		id: "Alphanumeric",
		bit: 2,
		ccBits: [
			9,
			11,
			13
		]
	};
	/**
	* In byte mode, data is encoded at 8 bits per character.
	*
	* @type {Object}
	*/
	exports.BYTE = {
		id: "Byte",
		bit: 4,
		ccBits: [
			8,
			16,
			16
		]
	};
	/**
	* The Kanji mode efficiently encodes Kanji characters in accordance with
	* the Shift JIS system based on JIS X 0208.
	* The Shift JIS values are shifted from the JIS X 0208 values.
	* JIS X 0208 gives details of the shift coded representation.
	* Each two-byte character value is compacted to a 13-bit binary codeword.
	*
	* @type {Object}
	*/
	exports.KANJI = {
		id: "Kanji",
		bit: 8,
		ccBits: [
			8,
			10,
			12
		]
	};
	/**
	* Mixed mode will contain a sequences of data in a combination of any of
	* the modes described above
	*
	* @type {Object}
	*/
	exports.MIXED = { bit: -1 };
	/**
	* Returns the number of bits needed to store the data length
	* according to QR Code specifications.
	*
	* @param  {Mode}   mode    Data mode
	* @param  {Number} version QR Code version
	* @return {Number}         Number of bits
	*/
	exports.getCharCountIndicator = function getCharCountIndicator(mode, version) {
		if (!mode.ccBits) throw new Error("Invalid mode: " + mode);
		if (!VersionCheck.isValid(version)) throw new Error("Invalid version: " + version);
		if (version >= 1 && version < 10) return mode.ccBits[0];
		else if (version < 27) return mode.ccBits[1];
		return mode.ccBits[2];
	};
	/**
	* Returns the most efficient mode to store the specified data
	*
	* @param  {String} dataStr Input data string
	* @return {Mode}           Best mode
	*/
	exports.getBestModeForData = function getBestModeForData(dataStr) {
		if (Regex.testNumeric(dataStr)) return exports.NUMERIC;
		else if (Regex.testAlphanumeric(dataStr)) return exports.ALPHANUMERIC;
		else if (Regex.testKanji(dataStr)) return exports.KANJI;
		else return exports.BYTE;
	};
	/**
	* Return mode name as string
	*
	* @param {Mode} mode Mode object
	* @returns {String}  Mode name
	*/
	exports.toString = function toString(mode) {
		if (mode && mode.id) return mode.id;
		throw new Error("Invalid mode");
	};
	/**
	* Check if input param is a valid mode object
	*
	* @param   {Mode}    mode Mode object
	* @returns {Boolean} True if valid mode, false otherwise
	*/
	exports.isValid = function isValid(mode) {
		return mode && mode.bit && mode.ccBits;
	};
	/**
	* Get mode object from its name
	*
	* @param   {String} string Mode name
	* @returns {Mode}          Mode object
	*/
	function fromString(string) {
		if (typeof string !== "string") throw new Error("Param is not a string");
		switch (string.toLowerCase()) {
			case "numeric": return exports.NUMERIC;
			case "alphanumeric": return exports.ALPHANUMERIC;
			case "kanji": return exports.KANJI;
			case "byte": return exports.BYTE;
			default: throw new Error("Unknown mode: " + string);
		}
	}
	/**
	* Returns mode from a value.
	* If value is not a valid mode, returns defaultValue
	*
	* @param  {Mode|String} value        Encoding mode
	* @param  {Mode}        defaultValue Fallback value
	* @return {Mode}                     Encoding mode
	*/
	exports.from = function from(value, defaultValue) {
		if (exports.isValid(value)) return value;
		try {
			return fromString(value);
		} catch (e) {
			return defaultValue;
		}
	};
}));
// node_modules/qrcode/lib/core/version.js
var require_version = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Utils = require_utils$1();
	var ECCode = require_error_correction_code();
	var ECLevel = require_error_correction_level();
	var Mode = require_mode();
	var VersionCheck = require_version_check();
	var G18 = 7973;
	var G18_BCH = Utils.getBCHDigit(G18);
	function getBestVersionForDataLength(mode, length, errorCorrectionLevel) {
		for (let currentVersion = 1; currentVersion <= 40; currentVersion++) if (length <= exports.getCapacity(currentVersion, errorCorrectionLevel, mode)) return currentVersion;
	}
	function getReservedBitsCount(mode, version) {
		return Mode.getCharCountIndicator(mode, version) + 4;
	}
	function getTotalBitsFromDataArray(segments, version) {
		let totalBits = 0;
		segments.forEach(function(data) {
			const reservedBits = getReservedBitsCount(data.mode, version);
			totalBits += reservedBits + data.getBitsLength();
		});
		return totalBits;
	}
	function getBestVersionForMixedData(segments, errorCorrectionLevel) {
		for (let currentVersion = 1; currentVersion <= 40; currentVersion++) if (getTotalBitsFromDataArray(segments, currentVersion) <= exports.getCapacity(currentVersion, errorCorrectionLevel, Mode.MIXED)) return currentVersion;
	}
	/**
	* Returns version number from a value.
	* If value is not a valid version, returns defaultValue
	*
	* @param  {Number|String} value        QR Code version
	* @param  {Number}        defaultValue Fallback value
	* @return {Number}                     QR Code version number
	*/
	exports.from = function from(value, defaultValue) {
		if (VersionCheck.isValid(value)) return parseInt(value, 10);
		return defaultValue;
	};
	/**
	* Returns how much data can be stored with the specified QR code version
	* and error correction level
	*
	* @param  {Number} version              QR Code version (1-40)
	* @param  {Number} errorCorrectionLevel Error correction level
	* @param  {Mode}   mode                 Data mode
	* @return {Number}                      Quantity of storable data
	*/
	exports.getCapacity = function getCapacity(version, errorCorrectionLevel, mode) {
		if (!VersionCheck.isValid(version)) throw new Error("Invalid QR Code version");
		if (typeof mode === "undefined") mode = Mode.BYTE;
		const dataTotalCodewordsBits = (Utils.getSymbolTotalCodewords(version) - ECCode.getTotalCodewordsCount(version, errorCorrectionLevel)) * 8;
		if (mode === Mode.MIXED) return dataTotalCodewordsBits;
		const usableBits = dataTotalCodewordsBits - getReservedBitsCount(mode, version);
		switch (mode) {
			case Mode.NUMERIC: return Math.floor(usableBits / 10 * 3);
			case Mode.ALPHANUMERIC: return Math.floor(usableBits / 11 * 2);
			case Mode.KANJI: return Math.floor(usableBits / 13);
			case Mode.BYTE:
			default: return Math.floor(usableBits / 8);
		}
	};
	/**
	* Returns the minimum version needed to contain the amount of data
	*
	* @param  {Segment} data                    Segment of data
	* @param  {Number} [errorCorrectionLevel=H] Error correction level
	* @param  {Mode} mode                       Data mode
	* @return {Number}                          QR Code version
	*/
	exports.getBestVersionForData = function getBestVersionForData(data, errorCorrectionLevel) {
		let seg;
		const ecl = ECLevel.from(errorCorrectionLevel, ECLevel.M);
		if (Array.isArray(data)) {
			if (data.length > 1) return getBestVersionForMixedData(data, ecl);
			if (data.length === 0) return 1;
			seg = data[0];
		} else seg = data;
		return getBestVersionForDataLength(seg.mode, seg.getLength(), ecl);
	};
	/**
	* Returns version information with relative error correction bits
	*
	* The version information is included in QR Code symbols of version 7 or larger.
	* It consists of an 18-bit sequence containing 6 data bits,
	* with 12 error correction bits calculated using the (18, 6) Golay code.
	*
	* @param  {Number} version QR Code version
	* @return {Number}         Encoded version info bits
	*/
	exports.getEncodedBits = function getEncodedBits(version) {
		if (!VersionCheck.isValid(version) || version < 7) throw new Error("Invalid QR Code version");
		let d = version << 12;
		while (Utils.getBCHDigit(d) - G18_BCH >= 0) d ^= G18 << Utils.getBCHDigit(d) - G18_BCH;
		return version << 12 | d;
	};
}));
// node_modules/qrcode/lib/core/format-info.js
var require_format_info = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Utils = require_utils$1();
	var G15 = 1335;
	var G15_MASK = 21522;
	var G15_BCH = Utils.getBCHDigit(G15);
	/**
	* Returns format information with relative error correction bits
	*
	* The format information is a 15-bit sequence containing 5 data bits,
	* with 10 error correction bits calculated using the (15, 5) BCH code.
	*
	* @param  {Number} errorCorrectionLevel Error correction level
	* @param  {Number} mask                 Mask pattern
	* @return {Number}                      Encoded format information bits
	*/
	exports.getEncodedBits = function getEncodedBits(errorCorrectionLevel, mask) {
		const data = errorCorrectionLevel.bit << 3 | mask;
		let d = data << 10;
		while (Utils.getBCHDigit(d) - G15_BCH >= 0) d ^= G15 << Utils.getBCHDigit(d) - G15_BCH;
		return (data << 10 | d) ^ G15_MASK;
	};
}));
// node_modules/qrcode/lib/core/numeric-data.js
var require_numeric_data = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Mode = require_mode();
	function NumericData(data) {
		this.mode = Mode.NUMERIC;
		this.data = data.toString();
	}
	NumericData.getBitsLength = function getBitsLength(length) {
		return 10 * Math.floor(length / 3) + (length % 3 ? length % 3 * 3 + 1 : 0);
	};
	NumericData.prototype.getLength = function getLength() {
		return this.data.length;
	};
	NumericData.prototype.getBitsLength = function getBitsLength() {
		return NumericData.getBitsLength(this.data.length);
	};
	NumericData.prototype.write = function write(bitBuffer) {
		let i, group, value;
		for (i = 0; i + 3 <= this.data.length; i += 3) {
			group = this.data.substr(i, 3);
			value = parseInt(group, 10);
			bitBuffer.put(value, 10);
		}
		const remainingNum = this.data.length - i;
		if (remainingNum > 0) {
			group = this.data.substr(i);
			value = parseInt(group, 10);
			bitBuffer.put(value, remainingNum * 3 + 1);
		}
	};
	module.exports = NumericData;
}));
// node_modules/qrcode/lib/core/alphanumeric-data.js
var require_alphanumeric_data = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Mode = require_mode();
	/**
	* Array of characters available in alphanumeric mode
	*
	* As per QR Code specification, to each character
	* is assigned a value from 0 to 44 which in this case coincides
	* with the array index
	*
	* @type {Array}
	*/
	var ALPHA_NUM_CHARS = [
		"0",
		"1",
		"2",
		"3",
		"4",
		"5",
		"6",
		"7",
		"8",
		"9",
		"A",
		"B",
		"C",
		"D",
		"E",
		"F",
		"G",
		"H",
		"I",
		"J",
		"K",
		"L",
		"M",
		"N",
		"O",
		"P",
		"Q",
		"R",
		"S",
		"T",
		"U",
		"V",
		"W",
		"X",
		"Y",
		"Z",
		" ",
		"$",
		"%",
		"*",
		"+",
		"-",
		".",
		"/",
		":"
	];
	function AlphanumericData(data) {
		this.mode = Mode.ALPHANUMERIC;
		this.data = data;
	}
	AlphanumericData.getBitsLength = function getBitsLength(length) {
		return 11 * Math.floor(length / 2) + 6 * (length % 2);
	};
	AlphanumericData.prototype.getLength = function getLength() {
		return this.data.length;
	};
	AlphanumericData.prototype.getBitsLength = function getBitsLength() {
		return AlphanumericData.getBitsLength(this.data.length);
	};
	AlphanumericData.prototype.write = function write(bitBuffer) {
		let i = 0;
		for (; i + 2 <= this.data.length; i += 2) {
			let value = ALPHA_NUM_CHARS.indexOf(this.data[i]) * 45;
			value += ALPHA_NUM_CHARS.indexOf(this.data[i + 1]);
			bitBuffer.put(value, 11);
		}
		if (this.data.length % 2) bitBuffer.put(ALPHA_NUM_CHARS.indexOf(this.data[i]), 6);
	};
	module.exports = AlphanumericData;
}));
// node_modules/qrcode/lib/core/byte-data.js
var require_byte_data = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Mode = require_mode();
	function ByteData(data) {
		this.mode = Mode.BYTE;
		if (typeof data === "string") this.data = new TextEncoder().encode(data);
		else this.data = new Uint8Array(data);
	}
	ByteData.getBitsLength = function getBitsLength(length) {
		return length * 8;
	};
	ByteData.prototype.getLength = function getLength() {
		return this.data.length;
	};
	ByteData.prototype.getBitsLength = function getBitsLength() {
		return ByteData.getBitsLength(this.data.length);
	};
	ByteData.prototype.write = function(bitBuffer) {
		for (let i = 0, l = this.data.length; i < l; i++) bitBuffer.put(this.data[i], 8);
	};
	module.exports = ByteData;
}));
// node_modules/qrcode/lib/core/kanji-data.js
var require_kanji_data = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Mode = require_mode();
	var Utils = require_utils$1();
	function KanjiData(data) {
		this.mode = Mode.KANJI;
		this.data = data;
	}
	KanjiData.getBitsLength = function getBitsLength(length) {
		return length * 13;
	};
	KanjiData.prototype.getLength = function getLength() {
		return this.data.length;
	};
	KanjiData.prototype.getBitsLength = function getBitsLength() {
		return KanjiData.getBitsLength(this.data.length);
	};
	KanjiData.prototype.write = function(bitBuffer) {
		let i = 0;
		for (; i < this.data.length; i++) {
			let value = Utils.toSJIS(this.data[i]);
			if (value >= 33088 && value <= 40956) value -= 33088;
			else if (value >= 57408 && value <= 60351) value -= 49472;
			else throw new Error("Invalid SJIS character: " + this.data[i] + "\nMake sure your charset is UTF-8");
			value = (value >>> 8 & 255) * 192 + (value & 255);
			bitBuffer.put(value, 13);
		}
	};
	module.exports = KanjiData;
}));
// node_modules/dijkstrajs/dijkstra.js
var require_dijkstra = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/******************************************************************************
	* Created 2008-08-19.
	*
	* Dijkstra path-finding functions. Adapted from the Dijkstar Python project.
	*
	* Copyright (C) 2008
	*   Wyatt Baldwin <self@wyattbaldwin.com>
	*   All rights reserved
	*
	* Licensed under the MIT license.
	*
	*   http://www.opensource.org/licenses/mit-license.php
	*
	* THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
	* IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
	* FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
	* AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
	* LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
	* OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
	* THE SOFTWARE.
	*****************************************************************************/
	var dijkstra = {
		single_source_shortest_paths: function(graph, s, d) {
			var predecessors = {};
			var costs = {};
			costs[s] = 0;
			var open = dijkstra.PriorityQueue.make();
			open.push(s, 0);
			var closest, u, v, cost_of_s_to_u, adjacent_nodes, cost_of_e, cost_of_s_to_u_plus_cost_of_e, cost_of_s_to_v, first_visit;
			while (!open.empty()) {
				closest = open.pop();
				u = closest.value;
				cost_of_s_to_u = closest.cost;
				adjacent_nodes = graph[u] || {};
				for (v in adjacent_nodes) if (adjacent_nodes.hasOwnProperty(v)) {
					cost_of_e = adjacent_nodes[v];
					cost_of_s_to_u_plus_cost_of_e = cost_of_s_to_u + cost_of_e;
					cost_of_s_to_v = costs[v];
					first_visit = typeof costs[v] === "undefined";
					if (first_visit || cost_of_s_to_v > cost_of_s_to_u_plus_cost_of_e) {
						costs[v] = cost_of_s_to_u_plus_cost_of_e;
						open.push(v, cost_of_s_to_u_plus_cost_of_e);
						predecessors[v] = u;
					}
				}
			}
			if (typeof d !== "undefined" && typeof costs[d] === "undefined") {
				var msg = [
					"Could not find a path from ",
					s,
					" to ",
					d,
					"."
				].join("");
				throw new Error(msg);
			}
			return predecessors;
		},
		extract_shortest_path_from_predecessor_list: function(predecessors, d) {
			var nodes = [];
			var u = d;
			while (u) {
				nodes.push(u);
				predecessors[u];
				u = predecessors[u];
			}
			nodes.reverse();
			return nodes;
		},
		find_path: function(graph, s, d) {
			var predecessors = dijkstra.single_source_shortest_paths(graph, s, d);
			return dijkstra.extract_shortest_path_from_predecessor_list(predecessors, d);
		},
		/**
		* A very naive priority queue implementation.
		*/
		PriorityQueue: {
			make: function(opts) {
				var T = dijkstra.PriorityQueue, t = {}, key;
				opts = opts || {};
				for (key in T) if (T.hasOwnProperty(key)) t[key] = T[key];
				t.queue = [];
				t.sorter = opts.sorter || T.default_sorter;
				return t;
			},
			default_sorter: function(a, b) {
				return a.cost - b.cost;
			},
			/**
			* Add a new item to the queue and ensure the highest priority element
			* is at the front of the queue.
			*/
			push: function(value, cost) {
				var item = {
					value,
					cost
				};
				this.queue.push(item);
				this.queue.sort(this.sorter);
			},
			/**
			* Return the highest priority element in the queue.
			*/
			pop: function() {
				return this.queue.shift();
			},
			empty: function() {
				return this.queue.length === 0;
			}
		}
	};
	if (typeof module !== "undefined") module.exports = dijkstra;
}));
// node_modules/qrcode/lib/core/segments.js
var require_segments = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Mode = require_mode();
	var NumericData = require_numeric_data();
	var AlphanumericData = require_alphanumeric_data();
	var ByteData = require_byte_data();
	var KanjiData = require_kanji_data();
	var Regex = require_regex();
	var Utils = require_utils$1();
	var dijkstra = require_dijkstra();
	/**
	* Returns UTF8 byte length
	*
	* @param  {String} str Input string
	* @return {Number}     Number of byte
	*/
	function getStringByteLength(str) {
		return unescape(encodeURIComponent(str)).length;
	}
	/**
	* Get a list of segments of the specified mode
	* from a string
	*
	* @param  {Mode}   mode Segment mode
	* @param  {String} str  String to process
	* @return {Array}       Array of object with segments data
	*/
	function getSegments(regex, mode, str) {
		const segments = [];
		let result;
		while ((result = regex.exec(str)) !== null) segments.push({
			data: result[0],
			index: result.index,
			mode,
			length: result[0].length
		});
		return segments;
	}
	/**
	* Extracts a series of segments with the appropriate
	* modes from a string
	*
	* @param  {String} dataStr Input string
	* @return {Array}          Array of object with segments data
	*/
	function getSegmentsFromString(dataStr) {
		const numSegs = getSegments(Regex.NUMERIC, Mode.NUMERIC, dataStr);
		const alphaNumSegs = getSegments(Regex.ALPHANUMERIC, Mode.ALPHANUMERIC, dataStr);
		let byteSegs;
		let kanjiSegs;
		if (Utils.isKanjiModeEnabled()) {
			byteSegs = getSegments(Regex.BYTE, Mode.BYTE, dataStr);
			kanjiSegs = getSegments(Regex.KANJI, Mode.KANJI, dataStr);
		} else {
			byteSegs = getSegments(Regex.BYTE_KANJI, Mode.BYTE, dataStr);
			kanjiSegs = [];
		}
		return numSegs.concat(alphaNumSegs, byteSegs, kanjiSegs).sort(function(s1, s2) {
			return s1.index - s2.index;
		}).map(function(obj) {
			return {
				data: obj.data,
				mode: obj.mode,
				length: obj.length
			};
		});
	}
	/**
	* Returns how many bits are needed to encode a string of
	* specified length with the specified mode
	*
	* @param  {Number} length String length
	* @param  {Mode} mode     Segment mode
	* @return {Number}        Bit length
	*/
	function getSegmentBitsLength(length, mode) {
		switch (mode) {
			case Mode.NUMERIC: return NumericData.getBitsLength(length);
			case Mode.ALPHANUMERIC: return AlphanumericData.getBitsLength(length);
			case Mode.KANJI: return KanjiData.getBitsLength(length);
			case Mode.BYTE: return ByteData.getBitsLength(length);
		}
	}
	/**
	* Merges adjacent segments which have the same mode
	*
	* @param  {Array} segs Array of object with segments data
	* @return {Array}      Array of object with segments data
	*/
	function mergeSegments(segs) {
		return segs.reduce(function(acc, curr) {
			const prevSeg = acc.length - 1 >= 0 ? acc[acc.length - 1] : null;
			if (prevSeg && prevSeg.mode === curr.mode) {
				acc[acc.length - 1].data += curr.data;
				return acc;
			}
			acc.push(curr);
			return acc;
		}, []);
	}
	/**
	* Generates a list of all possible nodes combination which
	* will be used to build a segments graph.
	*
	* Nodes are divided by groups. Each group will contain a list of all the modes
	* in which is possible to encode the given text.
	*
	* For example the text '12345' can be encoded as Numeric, Alphanumeric or Byte.
	* The group for '12345' will contain then 3 objects, one for each
	* possible encoding mode.
	*
	* Each node represents a possible segment.
	*
	* @param  {Array} segs Array of object with segments data
	* @return {Array}      Array of object with segments data
	*/
	function buildNodes(segs) {
		const nodes = [];
		for (let i = 0; i < segs.length; i++) {
			const seg = segs[i];
			switch (seg.mode) {
				case Mode.NUMERIC:
					nodes.push([
						seg,
						{
							data: seg.data,
							mode: Mode.ALPHANUMERIC,
							length: seg.length
						},
						{
							data: seg.data,
							mode: Mode.BYTE,
							length: seg.length
						}
					]);
					break;
				case Mode.ALPHANUMERIC:
					nodes.push([seg, {
						data: seg.data,
						mode: Mode.BYTE,
						length: seg.length
					}]);
					break;
				case Mode.KANJI:
					nodes.push([seg, {
						data: seg.data,
						mode: Mode.BYTE,
						length: getStringByteLength(seg.data)
					}]);
					break;
				case Mode.BYTE: nodes.push([{
					data: seg.data,
					mode: Mode.BYTE,
					length: getStringByteLength(seg.data)
				}]);
			}
		}
		return nodes;
	}
	/**
	* Builds a graph from a list of nodes.
	* All segments in each node group will be connected with all the segments of
	* the next group and so on.
	*
	* At each connection will be assigned a weight depending on the
	* segment's byte length.
	*
	* @param  {Array} nodes    Array of object with segments data
	* @param  {Number} version QR Code version
	* @return {Object}         Graph of all possible segments
	*/
	function buildGraph(nodes, version) {
		const table = {};
		const graph = { start: {} };
		let prevNodeIds = ["start"];
		for (let i = 0; i < nodes.length; i++) {
			const nodeGroup = nodes[i];
			const currentNodeIds = [];
			for (let j = 0; j < nodeGroup.length; j++) {
				const node = nodeGroup[j];
				const key = "" + i + j;
				currentNodeIds.push(key);
				table[key] = {
					node,
					lastCount: 0
				};
				graph[key] = {};
				for (let n = 0; n < prevNodeIds.length; n++) {
					const prevNodeId = prevNodeIds[n];
					if (table[prevNodeId] && table[prevNodeId].node.mode === node.mode) {
						graph[prevNodeId][key] = getSegmentBitsLength(table[prevNodeId].lastCount + node.length, node.mode) - getSegmentBitsLength(table[prevNodeId].lastCount, node.mode);
						table[prevNodeId].lastCount += node.length;
					} else {
						if (table[prevNodeId]) table[prevNodeId].lastCount = node.length;
						graph[prevNodeId][key] = getSegmentBitsLength(node.length, node.mode) + 4 + Mode.getCharCountIndicator(node.mode, version);
					}
				}
			}
			prevNodeIds = currentNodeIds;
		}
		for (let n = 0; n < prevNodeIds.length; n++) graph[prevNodeIds[n]].end = 0;
		return {
			map: graph,
			table
		};
	}
	/**
	* Builds a segment from a specified data and mode.
	* If a mode is not specified, the more suitable will be used.
	*
	* @param  {String} data             Input data
	* @param  {Mode | String} modesHint Data mode
	* @return {Segment}                 Segment
	*/
	function buildSingleSegment(data, modesHint) {
		let mode;
		const bestMode = Mode.getBestModeForData(data);
		mode = Mode.from(modesHint, bestMode);
		if (mode !== Mode.BYTE && mode.bit < bestMode.bit) throw new Error("\"" + data + "\" cannot be encoded with mode " + Mode.toString(mode) + ".\n Suggested mode is: " + Mode.toString(bestMode));
		if (mode === Mode.KANJI && !Utils.isKanjiModeEnabled()) mode = Mode.BYTE;
		switch (mode) {
			case Mode.NUMERIC: return new NumericData(data);
			case Mode.ALPHANUMERIC: return new AlphanumericData(data);
			case Mode.KANJI: return new KanjiData(data);
			case Mode.BYTE: return new ByteData(data);
		}
	}
	/**
	* Builds a list of segments from an array.
	* Array can contain Strings or Objects with segment's info.
	*
	* For each item which is a string, will be generated a segment with the given
	* string and the more appropriate encoding mode.
	*
	* For each item which is an object, will be generated a segment with the given
	* data and mode.
	* Objects must contain at least the property "data".
	* If property "mode" is not present, the more suitable mode will be used.
	*
	* @param  {Array} array Array of objects with segments data
	* @return {Array}       Array of Segments
	*/
	exports.fromArray = function fromArray(array) {
		return array.reduce(function(acc, seg) {
			if (typeof seg === "string") acc.push(buildSingleSegment(seg, null));
			else if (seg.data) acc.push(buildSingleSegment(seg.data, seg.mode));
			return acc;
		}, []);
	};
	/**
	* Builds an optimized sequence of segments from a string,
	* which will produce the shortest possible bitstream.
	*
	* @param  {String} data    Input string
	* @param  {Number} version QR Code version
	* @return {Array}          Array of segments
	*/
	exports.fromString = function fromString(data, version) {
		const graph = buildGraph(buildNodes(getSegmentsFromString(data, Utils.isKanjiModeEnabled())), version);
		const path = dijkstra.find_path(graph.map, "start", "end");
		const optimizedSegs = [];
		for (let i = 1; i < path.length - 1; i++) optimizedSegs.push(graph.table[path[i]].node);
		return exports.fromArray(mergeSegments(optimizedSegs));
	};
	/**
	* Splits a string in various segments with the modes which
	* best represent their content.
	* The produced segments are far from being optimized.
	* The output of this function is only used to estimate a QR Code version
	* which may contain the data.
	*
	* @param  {string} data Input string
	* @return {Array}       Array of segments
	*/
	exports.rawSplit = function rawSplit(data) {
		return exports.fromArray(getSegmentsFromString(data, Utils.isKanjiModeEnabled()));
	};
}));
// node_modules/qrcode/lib/core/qrcode.js
var require_qrcode = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Utils = require_utils$1();
	var ECLevel = require_error_correction_level();
	var BitBuffer = require_bit_buffer();
	var BitMatrix = require_bit_matrix();
	var AlignmentPattern = require_alignment_pattern();
	var FinderPattern = require_finder_pattern();
	var MaskPattern = require_mask_pattern();
	var ECCode = require_error_correction_code();
	var ReedSolomonEncoder = require_reed_solomon_encoder();
	var Version = require_version();
	var FormatInfo = require_format_info();
	var Mode = require_mode();
	var Segments = require_segments();
	/**
	* QRCode for JavaScript
	*
	* modified by Ryan Day for nodejs support
	* Copyright (c) 2011 Ryan Day
	*
	* Licensed under the MIT license:
	*   http://www.opensource.org/licenses/mit-license.php
	*
	//---------------------------------------------------------------------
	// QRCode for JavaScript
	//
	// Copyright (c) 2009 Kazuhiko Arase
	//
	// URL: http://www.d-project.com/
	//
	// Licensed under the MIT license:
	//   http://www.opensource.org/licenses/mit-license.php
	//
	// The word "QR Code" is registered trademark of
	// DENSO WAVE INCORPORATED
	//   http://www.denso-wave.com/qrcode/faqpatent-e.html
	//
	//---------------------------------------------------------------------
	*/
	/**
	* Add finder patterns bits to matrix
	*
	* @param  {BitMatrix} matrix  Modules matrix
	* @param  {Number}    version QR Code version
	*/
	function setupFinderPattern(matrix, version) {
		const size = matrix.size;
		const pos = FinderPattern.getPositions(version);
		for (let i = 0; i < pos.length; i++) {
			const row = pos[i][0];
			const col = pos[i][1];
			for (let r = -1; r <= 7; r++) {
				if (row + r <= -1 || size <= row + r) continue;
				for (let c = -1; c <= 7; c++) {
					if (col + c <= -1 || size <= col + c) continue;
					if (r >= 0 && r <= 6 && (c === 0 || c === 6) || c >= 0 && c <= 6 && (r === 0 || r === 6) || r >= 2 && r <= 4 && c >= 2 && c <= 4) matrix.set(row + r, col + c, true, true);
					else matrix.set(row + r, col + c, false, true);
				}
			}
		}
	}
	/**
	* Add timing pattern bits to matrix
	*
	* Note: this function must be called before {@link setupAlignmentPattern}
	*
	* @param  {BitMatrix} matrix Modules matrix
	*/
	function setupTimingPattern(matrix) {
		const size = matrix.size;
		for (let r = 8; r < size - 8; r++) {
			const value = r % 2 === 0;
			matrix.set(r, 6, value, true);
			matrix.set(6, r, value, true);
		}
	}
	/**
	* Add alignment patterns bits to matrix
	*
	* Note: this function must be called after {@link setupTimingPattern}
	*
	* @param  {BitMatrix} matrix  Modules matrix
	* @param  {Number}    version QR Code version
	*/
	function setupAlignmentPattern(matrix, version) {
		const pos = AlignmentPattern.getPositions(version);
		for (let i = 0; i < pos.length; i++) {
			const row = pos[i][0];
			const col = pos[i][1];
			for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) if (r === -2 || r === 2 || c === -2 || c === 2 || r === 0 && c === 0) matrix.set(row + r, col + c, true, true);
			else matrix.set(row + r, col + c, false, true);
		}
	}
	/**
	* Add version info bits to matrix
	*
	* @param  {BitMatrix} matrix  Modules matrix
	* @param  {Number}    version QR Code version
	*/
	function setupVersionInfo(matrix, version) {
		const size = matrix.size;
		const bits = Version.getEncodedBits(version);
		let row, col, mod;
		for (let i = 0; i < 18; i++) {
			row = Math.floor(i / 3);
			col = i % 3 + size - 8 - 3;
			mod = (bits >> i & 1) === 1;
			matrix.set(row, col, mod, true);
			matrix.set(col, row, mod, true);
		}
	}
	/**
	* Add format info bits to matrix
	*
	* @param  {BitMatrix} matrix               Modules matrix
	* @param  {ErrorCorrectionLevel}    errorCorrectionLevel Error correction level
	* @param  {Number}    maskPattern          Mask pattern reference value
	*/
	function setupFormatInfo(matrix, errorCorrectionLevel, maskPattern) {
		const size = matrix.size;
		const bits = FormatInfo.getEncodedBits(errorCorrectionLevel, maskPattern);
		let i, mod;
		for (i = 0; i < 15; i++) {
			mod = (bits >> i & 1) === 1;
			if (i < 6) matrix.set(i, 8, mod, true);
			else if (i < 8) matrix.set(i + 1, 8, mod, true);
			else matrix.set(size - 15 + i, 8, mod, true);
			if (i < 8) matrix.set(8, size - i - 1, mod, true);
			else if (i < 9) matrix.set(8, 15 - i - 1 + 1, mod, true);
			else matrix.set(8, 15 - i - 1, mod, true);
		}
		matrix.set(size - 8, 8, 1, true);
	}
	/**
	* Add encoded data bits to matrix
	*
	* @param  {BitMatrix}  matrix Modules matrix
	* @param  {Uint8Array} data   Data codewords
	*/
	function setupData(matrix, data) {
		const size = matrix.size;
		let inc = -1;
		let row = size - 1;
		let bitIndex = 7;
		let byteIndex = 0;
		for (let col = size - 1; col > 0; col -= 2) {
			if (col === 6) col--;
			while (true) {
				for (let c = 0; c < 2; c++) if (!matrix.isReserved(row, col - c)) {
					let dark = false;
					if (byteIndex < data.length) dark = (data[byteIndex] >>> bitIndex & 1) === 1;
					matrix.set(row, col - c, dark);
					bitIndex--;
					if (bitIndex === -1) {
						byteIndex++;
						bitIndex = 7;
					}
				}
				row += inc;
				if (row < 0 || size <= row) {
					row -= inc;
					inc = -inc;
					break;
				}
			}
		}
	}
	/**
	* Create encoded codewords from data input
	*
	* @param  {Number}   version              QR Code version
	* @param  {ErrorCorrectionLevel}   errorCorrectionLevel Error correction level
	* @param  {ByteData} data                 Data input
	* @return {Uint8Array}                    Buffer containing encoded codewords
	*/
	function createData(version, errorCorrectionLevel, segments) {
		const buffer = new BitBuffer();
		segments.forEach(function(data) {
			buffer.put(data.mode.bit, 4);
			buffer.put(data.getLength(), Mode.getCharCountIndicator(data.mode, version));
			data.write(buffer);
		});
		const dataTotalCodewordsBits = (Utils.getSymbolTotalCodewords(version) - ECCode.getTotalCodewordsCount(version, errorCorrectionLevel)) * 8;
		if (buffer.getLengthInBits() + 4 <= dataTotalCodewordsBits) buffer.put(0, 4);
		while (buffer.getLengthInBits() % 8 !== 0) buffer.putBit(0);
		const remainingByte = (dataTotalCodewordsBits - buffer.getLengthInBits()) / 8;
		for (let i = 0; i < remainingByte; i++) buffer.put(i % 2 ? 17 : 236, 8);
		return createCodewords(buffer, version, errorCorrectionLevel);
	}
	/**
	* Encode input data with Reed-Solomon and return codewords with
	* relative error correction bits
	*
	* @param  {BitBuffer} bitBuffer            Data to encode
	* @param  {Number}    version              QR Code version
	* @param  {ErrorCorrectionLevel} errorCorrectionLevel Error correction level
	* @return {Uint8Array}                     Buffer containing encoded codewords
	*/
	function createCodewords(bitBuffer, version, errorCorrectionLevel) {
		const totalCodewords = Utils.getSymbolTotalCodewords(version);
		const dataTotalCodewords = totalCodewords - ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
		const ecTotalBlocks = ECCode.getBlocksCount(version, errorCorrectionLevel);
		const blocksInGroup1 = ecTotalBlocks - totalCodewords % ecTotalBlocks;
		const totalCodewordsInGroup1 = Math.floor(totalCodewords / ecTotalBlocks);
		const dataCodewordsInGroup1 = Math.floor(dataTotalCodewords / ecTotalBlocks);
		const dataCodewordsInGroup2 = dataCodewordsInGroup1 + 1;
		const ecCount = totalCodewordsInGroup1 - dataCodewordsInGroup1;
		const rs = new ReedSolomonEncoder(ecCount);
		let offset = 0;
		const dcData = new Array(ecTotalBlocks);
		const ecData = new Array(ecTotalBlocks);
		let maxDataSize = 0;
		const buffer = new Uint8Array(bitBuffer.buffer);
		for (let b = 0; b < ecTotalBlocks; b++) {
			const dataSize = b < blocksInGroup1 ? dataCodewordsInGroup1 : dataCodewordsInGroup2;
			dcData[b] = buffer.slice(offset, offset + dataSize);
			ecData[b] = rs.encode(dcData[b]);
			offset += dataSize;
			maxDataSize = Math.max(maxDataSize, dataSize);
		}
		const data = new Uint8Array(totalCodewords);
		let index = 0;
		let i, r;
		for (i = 0; i < maxDataSize; i++) for (r = 0; r < ecTotalBlocks; r++) if (i < dcData[r].length) data[index++] = dcData[r][i];
		for (i = 0; i < ecCount; i++) for (r = 0; r < ecTotalBlocks; r++) data[index++] = ecData[r][i];
		return data;
	}
	/**
	* Build QR Code symbol
	*
	* @param  {String} data                 Input string
	* @param  {Number} version              QR Code version
	* @param  {ErrorCorretionLevel} errorCorrectionLevel Error level
	* @param  {MaskPattern} maskPattern     Mask pattern
	* @return {Object}                      Object containing symbol data
	*/
	function createSymbol(data, version, errorCorrectionLevel, maskPattern) {
		let segments;
		if (Array.isArray(data)) segments = Segments.fromArray(data);
		else if (typeof data === "string") {
			let estimatedVersion = version;
			if (!estimatedVersion) {
				const rawSegments = Segments.rawSplit(data);
				estimatedVersion = Version.getBestVersionForData(rawSegments, errorCorrectionLevel);
			}
			segments = Segments.fromString(data, estimatedVersion || 40);
		} else throw new Error("Invalid data");
		const bestVersion = Version.getBestVersionForData(segments, errorCorrectionLevel);
		if (!bestVersion) throw new Error("The amount of data is too big to be stored in a QR Code");
		if (!version) version = bestVersion;
		else if (version < bestVersion) throw new Error("\nThe chosen QR Code version cannot contain this amount of data.\nMinimum version required to store current data is: " + bestVersion + ".\n");
		const dataBits = createData(version, errorCorrectionLevel, segments);
		const modules = new BitMatrix(Utils.getSymbolSize(version));
		setupFinderPattern(modules, version);
		setupTimingPattern(modules);
		setupAlignmentPattern(modules, version);
		setupFormatInfo(modules, errorCorrectionLevel, 0);
		if (version >= 7) setupVersionInfo(modules, version);
		setupData(modules, dataBits);
		if (isNaN(maskPattern)) maskPattern = MaskPattern.getBestMask(modules, setupFormatInfo.bind(null, modules, errorCorrectionLevel));
		MaskPattern.applyMask(maskPattern, modules);
		setupFormatInfo(modules, errorCorrectionLevel, maskPattern);
		return {
			modules,
			version,
			errorCorrectionLevel,
			maskPattern,
			segments
		};
	}
	/**
	* QR Code
	*
	* @param {String | Array} data                 Input data
	* @param {Object} options                      Optional configurations
	* @param {Number} options.version              QR Code version
	* @param {String} options.errorCorrectionLevel Error correction level
	* @param {Function} options.toSJISFunc         Helper func to convert utf8 to sjis
	*/
	exports.create = function create(data, options) {
		if (typeof data === "undefined" || data === "") throw new Error("No input text");
		let errorCorrectionLevel = ECLevel.M;
		let version;
		let mask;
		if (typeof options !== "undefined") {
			errorCorrectionLevel = ECLevel.from(options.errorCorrectionLevel, ECLevel.M);
			version = Version.from(options.version);
			mask = MaskPattern.from(options.maskPattern);
			if (options.toSJISFunc) Utils.setToSJISFunction(options.toSJISFunc);
		}
		return createSymbol(data, version, errorCorrectionLevel, mask);
	};
}));
// builtin:esm-external-require-fs
var require_builtin_esm_external_require_fs = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = m$5.default;
}));
// builtin:esm-external-require-util
var require_builtin_esm_external_require_util = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = m$4.default;
}));
// builtin:esm-external-require-stream
var require_builtin_esm_external_require_stream = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = m$3.default;
}));
// builtin:esm-external-require-zlib
var require_builtin_esm_external_require_zlib = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = m$2.default;
}));
// node_modules/pngjs/lib/chunkstream.js
var require_chunkstream = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var util = require_builtin_esm_external_require_util();
	var Stream = require_builtin_esm_external_require_stream();
	var ChunkStream = module.exports = function() {
		Stream.call(this);
		this._buffers = [];
		this._buffered = 0;
		this._reads = [];
		this._paused = false;
		this._encoding = "utf8";
		this.writable = true;
	};
	util.inherits(ChunkStream, Stream);
	ChunkStream.prototype.read = function(length, callback) {
		this._reads.push({
			length: Math.abs(length),
			allowLess: length < 0,
			func: callback
		});
		process.nextTick(function() {
			this._process();
			if (this._paused && this._reads && this._reads.length > 0) {
				this._paused = false;
				this.emit("drain");
			}
		}.bind(this));
	};
	ChunkStream.prototype.write = function(data, encoding) {
		if (!this.writable) {
			this.emit("error", /* @__PURE__ */ new Error("Stream not writable"));
			return false;
		}
		let dataBuffer;
		if (Buffer.isBuffer(data)) dataBuffer = data;
		else dataBuffer = Buffer.from(data, encoding || this._encoding);
		this._buffers.push(dataBuffer);
		this._buffered += dataBuffer.length;
		this._process();
		if (this._reads && this._reads.length === 0) this._paused = true;
		return this.writable && !this._paused;
	};
	ChunkStream.prototype.end = function(data, encoding) {
		if (data) this.write(data, encoding);
		this.writable = false;
		if (!this._buffers) return;
		if (this._buffers.length === 0) this._end();
		else {
			this._buffers.push(null);
			this._process();
		}
	};
	ChunkStream.prototype.destroySoon = ChunkStream.prototype.end;
	ChunkStream.prototype._end = function() {
		if (this._reads.length > 0) this.emit("error", /* @__PURE__ */ new Error("Unexpected end of input"));
		this.destroy();
	};
	ChunkStream.prototype.destroy = function() {
		if (!this._buffers) return;
		this.writable = false;
		this._reads = null;
		this._buffers = null;
		this.emit("close");
	};
	ChunkStream.prototype._processReadAllowingLess = function(read) {
		this._reads.shift();
		let smallerBuf = this._buffers[0];
		if (smallerBuf.length > read.length) {
			this._buffered -= read.length;
			this._buffers[0] = smallerBuf.slice(read.length);
			read.func.call(this, smallerBuf.slice(0, read.length));
		} else {
			this._buffered -= smallerBuf.length;
			this._buffers.shift();
			read.func.call(this, smallerBuf);
		}
	};
	ChunkStream.prototype._processRead = function(read) {
		this._reads.shift();
		let pos = 0;
		let count = 0;
		let data = Buffer.alloc(read.length);
		while (pos < read.length) {
			let buf = this._buffers[count++];
			let len = Math.min(buf.length, read.length - pos);
			buf.copy(data, pos, 0, len);
			pos += len;
			if (len !== buf.length) this._buffers[--count] = buf.slice(len);
		}
		if (count > 0) this._buffers.splice(0, count);
		this._buffered -= read.length;
		read.func.call(this, data);
	};
	ChunkStream.prototype._process = function() {
		try {
			while (this._buffered > 0 && this._reads && this._reads.length > 0) {
				let read = this._reads[0];
				if (read.allowLess) this._processReadAllowingLess(read);
				else if (this._buffered >= read.length) this._processRead(read);
				else break;
			}
			if (this._buffers && !this.writable) this._end();
		} catch (ex) {
			this.emit("error", ex);
		}
	};
}));
// node_modules/pngjs/lib/interlace.js
var require_interlace = /* @__PURE__ */ __commonJSMin(((exports) => {
	var imagePasses = [
		{
			x: [0],
			y: [0]
		},
		{
			x: [4],
			y: [0]
		},
		{
			x: [0, 4],
			y: [4]
		},
		{
			x: [2, 6],
			y: [0, 4]
		},
		{
			x: [
				0,
				2,
				4,
				6
			],
			y: [2, 6]
		},
		{
			x: [
				1,
				3,
				5,
				7
			],
			y: [
				0,
				2,
				4,
				6
			]
		},
		{
			x: [
				0,
				1,
				2,
				3,
				4,
				5,
				6,
				7
			],
			y: [
				1,
				3,
				5,
				7
			]
		}
	];
	exports.getImagePasses = function(width, height) {
		let images = [];
		let xLeftOver = width % 8;
		let yLeftOver = height % 8;
		let xRepeats = (width - xLeftOver) / 8;
		let yRepeats = (height - yLeftOver) / 8;
		for (let i = 0; i < imagePasses.length; i++) {
			let pass = imagePasses[i];
			let passWidth = xRepeats * pass.x.length;
			let passHeight = yRepeats * pass.y.length;
			for (let j = 0; j < pass.x.length; j++) if (pass.x[j] < xLeftOver) passWidth++;
			else break;
			for (let j = 0; j < pass.y.length; j++) if (pass.y[j] < yLeftOver) passHeight++;
			else break;
			if (passWidth > 0 && passHeight > 0) images.push({
				width: passWidth,
				height: passHeight,
				index: i
			});
		}
		return images;
	};
	exports.getInterlaceIterator = function(width) {
		return function(x, y, pass) {
			let outerXLeftOver = x % imagePasses[pass].x.length;
			let outerX = (x - outerXLeftOver) / imagePasses[pass].x.length * 8 + imagePasses[pass].x[outerXLeftOver];
			let outerYLeftOver = y % imagePasses[pass].y.length;
			let outerY = (y - outerYLeftOver) / imagePasses[pass].y.length * 8 + imagePasses[pass].y[outerYLeftOver];
			return outerX * 4 + outerY * width * 4;
		};
	};
}));
// node_modules/pngjs/lib/paeth-predictor.js
var require_paeth_predictor = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = function paethPredictor(left, above, upLeft) {
		let paeth = left + above - upLeft;
		let pLeft = Math.abs(paeth - left);
		let pAbove = Math.abs(paeth - above);
		let pUpLeft = Math.abs(paeth - upLeft);
		if (pLeft <= pAbove && pLeft <= pUpLeft) return left;
		if (pAbove <= pUpLeft) return above;
		return upLeft;
	};
}));
// node_modules/pngjs/lib/filter-parse.js
var require_filter_parse = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var interlaceUtils = require_interlace();
	var paethPredictor = require_paeth_predictor();
	function getByteWidth(width, bpp, depth) {
		let byteWidth = width * bpp;
		if (depth !== 8) byteWidth = Math.ceil(byteWidth / (8 / depth));
		return byteWidth;
	}
	var Filter = module.exports = function(bitmapInfo, dependencies) {
		let width = bitmapInfo.width;
		let height = bitmapInfo.height;
		let interlace = bitmapInfo.interlace;
		let bpp = bitmapInfo.bpp;
		let depth = bitmapInfo.depth;
		this.read = dependencies.read;
		this.write = dependencies.write;
		this.complete = dependencies.complete;
		this._imageIndex = 0;
		this._images = [];
		if (interlace) {
			let passes = interlaceUtils.getImagePasses(width, height);
			for (let i = 0; i < passes.length; i++) this._images.push({
				byteWidth: getByteWidth(passes[i].width, bpp, depth),
				height: passes[i].height,
				lineIndex: 0
			});
		} else this._images.push({
			byteWidth: getByteWidth(width, bpp, depth),
			height,
			lineIndex: 0
		});
		if (depth === 8) this._xComparison = bpp;
		else if (depth === 16) this._xComparison = bpp * 2;
		else this._xComparison = 1;
	};
	Filter.prototype.start = function() {
		this.read(this._images[this._imageIndex].byteWidth + 1, this._reverseFilterLine.bind(this));
	};
	Filter.prototype._unFilterType1 = function(rawData, unfilteredLine, byteWidth) {
		let xComparison = this._xComparison;
		let xBiggerThan = xComparison - 1;
		for (let x = 0; x < byteWidth; x++) {
			let rawByte = rawData[1 + x];
			let f1Left = x > xBiggerThan ? unfilteredLine[x - xComparison] : 0;
			unfilteredLine[x] = rawByte + f1Left;
		}
	};
	Filter.prototype._unFilterType2 = function(rawData, unfilteredLine, byteWidth) {
		let lastLine = this._lastLine;
		for (let x = 0; x < byteWidth; x++) {
			let rawByte = rawData[1 + x];
			let f2Up = lastLine ? lastLine[x] : 0;
			unfilteredLine[x] = rawByte + f2Up;
		}
	};
	Filter.prototype._unFilterType3 = function(rawData, unfilteredLine, byteWidth) {
		let xComparison = this._xComparison;
		let xBiggerThan = xComparison - 1;
		let lastLine = this._lastLine;
		for (let x = 0; x < byteWidth; x++) {
			let rawByte = rawData[1 + x];
			let f3Up = lastLine ? lastLine[x] : 0;
			let f3Left = x > xBiggerThan ? unfilteredLine[x - xComparison] : 0;
			let f3Add = Math.floor((f3Left + f3Up) / 2);
			unfilteredLine[x] = rawByte + f3Add;
		}
	};
	Filter.prototype._unFilterType4 = function(rawData, unfilteredLine, byteWidth) {
		let xComparison = this._xComparison;
		let xBiggerThan = xComparison - 1;
		let lastLine = this._lastLine;
		for (let x = 0; x < byteWidth; x++) {
			let rawByte = rawData[1 + x];
			let f4Up = lastLine ? lastLine[x] : 0;
			let f4Add = paethPredictor(x > xBiggerThan ? unfilteredLine[x - xComparison] : 0, f4Up, x > xBiggerThan && lastLine ? lastLine[x - xComparison] : 0);
			unfilteredLine[x] = rawByte + f4Add;
		}
	};
	Filter.prototype._reverseFilterLine = function(rawData) {
		let filter = rawData[0];
		let unfilteredLine;
		let currentImage = this._images[this._imageIndex];
		let byteWidth = currentImage.byteWidth;
		if (filter === 0) unfilteredLine = rawData.slice(1, byteWidth + 1);
		else {
			unfilteredLine = Buffer.alloc(byteWidth);
			switch (filter) {
				case 1:
					this._unFilterType1(rawData, unfilteredLine, byteWidth);
					break;
				case 2:
					this._unFilterType2(rawData, unfilteredLine, byteWidth);
					break;
				case 3:
					this._unFilterType3(rawData, unfilteredLine, byteWidth);
					break;
				case 4:
					this._unFilterType4(rawData, unfilteredLine, byteWidth);
					break;
				default: throw new Error("Unrecognised filter type - " + filter);
			}
		}
		this.write(unfilteredLine);
		currentImage.lineIndex++;
		if (currentImage.lineIndex >= currentImage.height) {
			this._lastLine = null;
			this._imageIndex++;
			currentImage = this._images[this._imageIndex];
		} else this._lastLine = unfilteredLine;
		if (currentImage) this.read(currentImage.byteWidth + 1, this._reverseFilterLine.bind(this));
		else {
			this._lastLine = null;
			this.complete();
		}
	};
}));
// node_modules/pngjs/lib/filter-parse-async.js
var require_filter_parse_async = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var util = require_builtin_esm_external_require_util();
	var ChunkStream = require_chunkstream();
	var Filter = require_filter_parse();
	var FilterAsync = module.exports = function(bitmapInfo) {
		ChunkStream.call(this);
		let buffers = [];
		let that = this;
		this._filter = new Filter(bitmapInfo, {
			read: this.read.bind(this),
			write: function(buffer) {
				buffers.push(buffer);
			},
			complete: function() {
				that.emit("complete", Buffer.concat(buffers));
			}
		});
		this._filter.start();
	};
	util.inherits(FilterAsync, ChunkStream);
}));
// node_modules/pngjs/lib/constants.js
var require_constants = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = {
		PNG_SIGNATURE: [
			137,
			80,
			78,
			71,
			13,
			10,
			26,
			10
		],
		TYPE_IHDR: 0x49484452,
		TYPE_IEND: 0x49454e44,
		TYPE_IDAT: 0x49444154,
		TYPE_PLTE: 0x504c5445,
		TYPE_tRNS: 0x74524e53,
		TYPE_gAMA: 0x67414d41,
		COLORTYPE_GRAYSCALE: 0,
		COLORTYPE_PALETTE: 1,
		COLORTYPE_COLOR: 2,
		COLORTYPE_ALPHA: 4,
		COLORTYPE_PALETTE_COLOR: 3,
		COLORTYPE_COLOR_ALPHA: 6,
		COLORTYPE_TO_BPP_MAP: {
			0: 1,
			2: 3,
			3: 1,
			4: 2,
			6: 4
		},
		GAMMA_DIVISION: 1e5
	};
}));
// node_modules/pngjs/lib/crc.js
var require_crc = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var crcTable = [];
	(function() {
		for (let i = 0; i < 256; i++) {
			let currentCrc = i;
			for (let j = 0; j < 8; j++) if (currentCrc & 1) currentCrc = 0xedb88320 ^ currentCrc >>> 1;
			else currentCrc = currentCrc >>> 1;
			crcTable[i] = currentCrc;
		}
	})();
	var CrcCalculator = module.exports = function() {
		this._crc = -1;
	};
	CrcCalculator.prototype.write = function(data) {
		for (let i = 0; i < data.length; i++) this._crc = crcTable[(this._crc ^ data[i]) & 255] ^ this._crc >>> 8;
		return true;
	};
	CrcCalculator.prototype.crc32 = function() {
		return this._crc ^ -1;
	};
	CrcCalculator.crc32 = function(buf) {
		let crc = -1;
		for (let i = 0; i < buf.length; i++) crc = crcTable[(crc ^ buf[i]) & 255] ^ crc >>> 8;
		return crc ^ -1;
	};
}));
// node_modules/pngjs/lib/parser.js
var require_parser = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var constants = require_constants();
	var CrcCalculator = require_crc();
	var Parser = module.exports = function(options, dependencies) {
		this._options = options;
		options.checkCRC = options.checkCRC !== false;
		this._hasIHDR = false;
		this._hasIEND = false;
		this._emittedHeadersFinished = false;
		this._palette = [];
		this._colorType = 0;
		this._chunks = {};
		this._chunks[constants.TYPE_IHDR] = this._handleIHDR.bind(this);
		this._chunks[constants.TYPE_IEND] = this._handleIEND.bind(this);
		this._chunks[constants.TYPE_IDAT] = this._handleIDAT.bind(this);
		this._chunks[constants.TYPE_PLTE] = this._handlePLTE.bind(this);
		this._chunks[constants.TYPE_tRNS] = this._handleTRNS.bind(this);
		this._chunks[constants.TYPE_gAMA] = this._handleGAMA.bind(this);
		this.read = dependencies.read;
		this.error = dependencies.error;
		this.metadata = dependencies.metadata;
		this.gamma = dependencies.gamma;
		this.transColor = dependencies.transColor;
		this.palette = dependencies.palette;
		this.parsed = dependencies.parsed;
		this.inflateData = dependencies.inflateData;
		this.finished = dependencies.finished;
		this.simpleTransparency = dependencies.simpleTransparency;
		this.headersFinished = dependencies.headersFinished || function() {};
	};
	Parser.prototype.start = function() {
		this.read(constants.PNG_SIGNATURE.length, this._parseSignature.bind(this));
	};
	Parser.prototype._parseSignature = function(data) {
		let signature = constants.PNG_SIGNATURE;
		for (let i = 0; i < signature.length; i++) if (data[i] !== signature[i]) {
			this.error(/* @__PURE__ */ new Error("Invalid file signature"));
			return;
		}
		this.read(8, this._parseChunkBegin.bind(this));
	};
	Parser.prototype._parseChunkBegin = function(data) {
		let length = data.readUInt32BE(0);
		let type = data.readUInt32BE(4);
		let name = "";
		for (let i = 4; i < 8; i++) name += String.fromCharCode(data[i]);
		let ancillary = Boolean(data[4] & 32);
		if (!this._hasIHDR && type !== constants.TYPE_IHDR) {
			this.error(/* @__PURE__ */ new Error("Expected IHDR on beggining"));
			return;
		}
		this._crc = new CrcCalculator();
		this._crc.write(Buffer.from(name));
		if (this._chunks[type]) return this._chunks[type](length);
		if (!ancillary) {
			this.error(/* @__PURE__ */ new Error("Unsupported critical chunk type " + name));
			return;
		}
		this.read(length + 4, this._skipChunk.bind(this));
	};
	Parser.prototype._skipChunk = function() {
		this.read(8, this._parseChunkBegin.bind(this));
	};
	Parser.prototype._handleChunkEnd = function() {
		this.read(4, this._parseChunkEnd.bind(this));
	};
	Parser.prototype._parseChunkEnd = function(data) {
		let fileCrc = data.readInt32BE(0);
		let calcCrc = this._crc.crc32();
		if (this._options.checkCRC && calcCrc !== fileCrc) {
			this.error(/* @__PURE__ */ new Error("Crc error - " + fileCrc + " - " + calcCrc));
			return;
		}
		if (!this._hasIEND) this.read(8, this._parseChunkBegin.bind(this));
	};
	Parser.prototype._handleIHDR = function(length) {
		this.read(length, this._parseIHDR.bind(this));
	};
	Parser.prototype._parseIHDR = function(data) {
		this._crc.write(data);
		let width = data.readUInt32BE(0);
		let height = data.readUInt32BE(4);
		let depth = data[8];
		let colorType = data[9];
		let compr = data[10];
		let filter = data[11];
		let interlace = data[12];
		if (depth !== 8 && depth !== 4 && depth !== 2 && depth !== 1 && depth !== 16) {
			this.error(/* @__PURE__ */ new Error("Unsupported bit depth " + depth));
			return;
		}
		if (!(colorType in constants.COLORTYPE_TO_BPP_MAP)) {
			this.error(/* @__PURE__ */ new Error("Unsupported color type"));
			return;
		}
		if (compr !== 0) {
			this.error(/* @__PURE__ */ new Error("Unsupported compression method"));
			return;
		}
		if (filter !== 0) {
			this.error(/* @__PURE__ */ new Error("Unsupported filter method"));
			return;
		}
		if (interlace !== 0 && interlace !== 1) {
			this.error(/* @__PURE__ */ new Error("Unsupported interlace method"));
			return;
		}
		this._colorType = colorType;
		let bpp = constants.COLORTYPE_TO_BPP_MAP[this._colorType];
		this._hasIHDR = true;
		this.metadata({
			width,
			height,
			depth,
			interlace: Boolean(interlace),
			palette: Boolean(colorType & constants.COLORTYPE_PALETTE),
			color: Boolean(colorType & constants.COLORTYPE_COLOR),
			alpha: Boolean(colorType & constants.COLORTYPE_ALPHA),
			bpp,
			colorType
		});
		this._handleChunkEnd();
	};
	Parser.prototype._handlePLTE = function(length) {
		this.read(length, this._parsePLTE.bind(this));
	};
	Parser.prototype._parsePLTE = function(data) {
		this._crc.write(data);
		let entries = Math.floor(data.length / 3);
		for (let i = 0; i < entries; i++) this._palette.push([
			data[i * 3],
			data[i * 3 + 1],
			data[i * 3 + 2],
			255
		]);
		this.palette(this._palette);
		this._handleChunkEnd();
	};
	Parser.prototype._handleTRNS = function(length) {
		this.simpleTransparency();
		this.read(length, this._parseTRNS.bind(this));
	};
	Parser.prototype._parseTRNS = function(data) {
		this._crc.write(data);
		if (this._colorType === constants.COLORTYPE_PALETTE_COLOR) {
			if (this._palette.length === 0) {
				this.error(/* @__PURE__ */ new Error("Transparency chunk must be after palette"));
				return;
			}
			if (data.length > this._palette.length) {
				this.error(/* @__PURE__ */ new Error("More transparent colors than palette size"));
				return;
			}
			for (let i = 0; i < data.length; i++) this._palette[i][3] = data[i];
			this.palette(this._palette);
		}
		if (this._colorType === constants.COLORTYPE_GRAYSCALE) this.transColor([data.readUInt16BE(0)]);
		if (this._colorType === constants.COLORTYPE_COLOR) this.transColor([
			data.readUInt16BE(0),
			data.readUInt16BE(2),
			data.readUInt16BE(4)
		]);
		this._handleChunkEnd();
	};
	Parser.prototype._handleGAMA = function(length) {
		this.read(length, this._parseGAMA.bind(this));
	};
	Parser.prototype._parseGAMA = function(data) {
		this._crc.write(data);
		this.gamma(data.readUInt32BE(0) / constants.GAMMA_DIVISION);
		this._handleChunkEnd();
	};
	Parser.prototype._handleIDAT = function(length) {
		if (!this._emittedHeadersFinished) {
			this._emittedHeadersFinished = true;
			this.headersFinished();
		}
		this.read(-length, this._parseIDAT.bind(this, length));
	};
	Parser.prototype._parseIDAT = function(length, data) {
		this._crc.write(data);
		if (this._colorType === constants.COLORTYPE_PALETTE_COLOR && this._palette.length === 0) throw new Error("Expected palette not found");
		this.inflateData(data);
		let leftOverLength = length - data.length;
		if (leftOverLength > 0) this._handleIDAT(leftOverLength);
		else this._handleChunkEnd();
	};
	Parser.prototype._handleIEND = function(length) {
		this.read(length, this._parseIEND.bind(this));
	};
	Parser.prototype._parseIEND = function(data) {
		this._crc.write(data);
		this._hasIEND = true;
		this._handleChunkEnd();
		if (this.finished) this.finished();
	};
}));
// node_modules/pngjs/lib/bitmapper.js
var require_bitmapper = /* @__PURE__ */ __commonJSMin(((exports) => {
	var interlaceUtils = require_interlace();
	var pixelBppMapper = [
		function() {},
		function(pxData, data, pxPos, rawPos) {
			if (rawPos === data.length) throw new Error("Ran out of data");
			let pixel = data[rawPos];
			pxData[pxPos] = pixel;
			pxData[pxPos + 1] = pixel;
			pxData[pxPos + 2] = pixel;
			pxData[pxPos + 3] = 255;
		},
		function(pxData, data, pxPos, rawPos) {
			if (rawPos + 1 >= data.length) throw new Error("Ran out of data");
			let pixel = data[rawPos];
			pxData[pxPos] = pixel;
			pxData[pxPos + 1] = pixel;
			pxData[pxPos + 2] = pixel;
			pxData[pxPos + 3] = data[rawPos + 1];
		},
		function(pxData, data, pxPos, rawPos) {
			if (rawPos + 2 >= data.length) throw new Error("Ran out of data");
			pxData[pxPos] = data[rawPos];
			pxData[pxPos + 1] = data[rawPos + 1];
			pxData[pxPos + 2] = data[rawPos + 2];
			pxData[pxPos + 3] = 255;
		},
		function(pxData, data, pxPos, rawPos) {
			if (rawPos + 3 >= data.length) throw new Error("Ran out of data");
			pxData[pxPos] = data[rawPos];
			pxData[pxPos + 1] = data[rawPos + 1];
			pxData[pxPos + 2] = data[rawPos + 2];
			pxData[pxPos + 3] = data[rawPos + 3];
		}
	];
	var pixelBppCustomMapper = [
		function() {},
		function(pxData, pixelData, pxPos, maxBit) {
			let pixel = pixelData[0];
			pxData[pxPos] = pixel;
			pxData[pxPos + 1] = pixel;
			pxData[pxPos + 2] = pixel;
			pxData[pxPos + 3] = maxBit;
		},
		function(pxData, pixelData, pxPos) {
			let pixel = pixelData[0];
			pxData[pxPos] = pixel;
			pxData[pxPos + 1] = pixel;
			pxData[pxPos + 2] = pixel;
			pxData[pxPos + 3] = pixelData[1];
		},
		function(pxData, pixelData, pxPos, maxBit) {
			pxData[pxPos] = pixelData[0];
			pxData[pxPos + 1] = pixelData[1];
			pxData[pxPos + 2] = pixelData[2];
			pxData[pxPos + 3] = maxBit;
		},
		function(pxData, pixelData, pxPos) {
			pxData[pxPos] = pixelData[0];
			pxData[pxPos + 1] = pixelData[1];
			pxData[pxPos + 2] = pixelData[2];
			pxData[pxPos + 3] = pixelData[3];
		}
	];
	function bitRetriever(data, depth) {
		let leftOver = [];
		let i = 0;
		function split() {
			if (i === data.length) throw new Error("Ran out of data");
			let byte = data[i];
			i++;
			let byte8, byte7, byte6, byte5, byte4, byte3, byte2, byte1;
			switch (depth) {
				default: throw new Error("unrecognised depth");
				case 16:
					byte2 = data[i];
					i++;
					leftOver.push((byte << 8) + byte2);
					break;
				case 4:
					byte2 = byte & 15;
					byte1 = byte >> 4;
					leftOver.push(byte1, byte2);
					break;
				case 2:
					byte4 = byte & 3;
					byte3 = byte >> 2 & 3;
					byte2 = byte >> 4 & 3;
					byte1 = byte >> 6 & 3;
					leftOver.push(byte1, byte2, byte3, byte4);
					break;
				case 1:
					byte8 = byte & 1;
					byte7 = byte >> 1 & 1;
					byte6 = byte >> 2 & 1;
					byte5 = byte >> 3 & 1;
					byte4 = byte >> 4 & 1;
					byte3 = byte >> 5 & 1;
					byte2 = byte >> 6 & 1;
					byte1 = byte >> 7 & 1;
					leftOver.push(byte1, byte2, byte3, byte4, byte5, byte6, byte7, byte8);
			}
		}
		return {
			get: function(count) {
				while (leftOver.length < count) split();
				let returner = leftOver.slice(0, count);
				leftOver = leftOver.slice(count);
				return returner;
			},
			resetAfterLine: function() {
				leftOver.length = 0;
			},
			end: function() {
				if (i !== data.length) throw new Error("extra data found");
			}
		};
	}
	function mapImage8Bit(image, pxData, getPxPos, bpp, data, rawPos) {
		let imageWidth = image.width;
		let imageHeight = image.height;
		let imagePass = image.index;
		for (let y = 0; y < imageHeight; y++) for (let x = 0; x < imageWidth; x++) {
			let pxPos = getPxPos(x, y, imagePass);
			pixelBppMapper[bpp](pxData, data, pxPos, rawPos);
			rawPos += bpp;
		}
		return rawPos;
	}
	function mapImageCustomBit(image, pxData, getPxPos, bpp, bits, maxBit) {
		let imageWidth = image.width;
		let imageHeight = image.height;
		let imagePass = image.index;
		for (let y = 0; y < imageHeight; y++) {
			for (let x = 0; x < imageWidth; x++) {
				let pixelData = bits.get(bpp);
				let pxPos = getPxPos(x, y, imagePass);
				pixelBppCustomMapper[bpp](pxData, pixelData, pxPos, maxBit);
			}
			bits.resetAfterLine();
		}
	}
	exports.dataToBitMap = function(data, bitmapInfo) {
		let width = bitmapInfo.width;
		let height = bitmapInfo.height;
		let depth = bitmapInfo.depth;
		let bpp = bitmapInfo.bpp;
		let interlace = bitmapInfo.interlace;
		let bits;
		if (depth !== 8) bits = bitRetriever(data, depth);
		let pxData;
		if (depth <= 8) pxData = Buffer.alloc(width * height * 4);
		else pxData = new Uint16Array(width * height * 4);
		let maxBit = Math.pow(2, depth) - 1;
		let rawPos = 0;
		let images;
		let getPxPos;
		if (interlace) {
			images = interlaceUtils.getImagePasses(width, height);
			getPxPos = interlaceUtils.getInterlaceIterator(width, height);
		} else {
			let nonInterlacedPxPos = 0;
			getPxPos = function() {
				let returner = nonInterlacedPxPos;
				nonInterlacedPxPos += 4;
				return returner;
			};
			images = [{
				width,
				height
			}];
		}
		for (let imageIndex = 0; imageIndex < images.length; imageIndex++) if (depth === 8) rawPos = mapImage8Bit(images[imageIndex], pxData, getPxPos, bpp, data, rawPos);
		else mapImageCustomBit(images[imageIndex], pxData, getPxPos, bpp, bits, maxBit);
		if (depth === 8) {
			if (rawPos !== data.length) throw new Error("extra data found");
		} else bits.end();
		return pxData;
	};
}));
// node_modules/pngjs/lib/format-normaliser.js
var require_format_normaliser = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function dePalette(indata, outdata, width, height, palette) {
		let pxPos = 0;
		for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
			let color = palette[indata[pxPos]];
			if (!color) throw new Error("index " + indata[pxPos] + " not in palette");
			for (let i = 0; i < 4; i++) outdata[pxPos + i] = color[i];
			pxPos += 4;
		}
	}
	function replaceTransparentColor(indata, outdata, width, height, transColor) {
		let pxPos = 0;
		for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
			let makeTrans = false;
			if (transColor.length === 1) {
				if (transColor[0] === indata[pxPos]) makeTrans = true;
			} else if (transColor[0] === indata[pxPos] && transColor[1] === indata[pxPos + 1] && transColor[2] === indata[pxPos + 2]) makeTrans = true;
			if (makeTrans) for (let i = 0; i < 4; i++) outdata[pxPos + i] = 0;
			pxPos += 4;
		}
	}
	function scaleDepth(indata, outdata, width, height, depth) {
		let maxOutSample = 255;
		let maxInSample = Math.pow(2, depth) - 1;
		let pxPos = 0;
		for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
			for (let i = 0; i < 4; i++) outdata[pxPos + i] = Math.floor(indata[pxPos + i] * maxOutSample / maxInSample + .5);
			pxPos += 4;
		}
	}
	module.exports = function(indata, imageData) {
		let depth = imageData.depth;
		let width = imageData.width;
		let height = imageData.height;
		let colorType = imageData.colorType;
		let transColor = imageData.transColor;
		let palette = imageData.palette;
		let outdata = indata;
		if (colorType === 3) dePalette(indata, outdata, width, height, palette);
		else {
			if (transColor) replaceTransparentColor(indata, outdata, width, height, transColor);
			if (depth !== 8) {
				if (depth === 16) outdata = Buffer.alloc(width * height * 4);
				scaleDepth(indata, outdata, width, height, depth);
			}
		}
		return outdata;
	};
}));
// node_modules/pngjs/lib/parser-async.js
var require_parser_async = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var util = require_builtin_esm_external_require_util();
	var zlib = require_builtin_esm_external_require_zlib();
	var ChunkStream = require_chunkstream();
	var FilterAsync = require_filter_parse_async();
	var Parser = require_parser();
	var bitmapper = require_bitmapper();
	var formatNormaliser = require_format_normaliser();
	var ParserAsync = module.exports = function(options) {
		ChunkStream.call(this);
		this._parser = new Parser(options, {
			read: this.read.bind(this),
			error: this._handleError.bind(this),
			metadata: this._handleMetaData.bind(this),
			gamma: this.emit.bind(this, "gamma"),
			palette: this._handlePalette.bind(this),
			transColor: this._handleTransColor.bind(this),
			finished: this._finished.bind(this),
			inflateData: this._inflateData.bind(this),
			simpleTransparency: this._simpleTransparency.bind(this),
			headersFinished: this._headersFinished.bind(this)
		});
		this._options = options;
		this.writable = true;
		this._parser.start();
	};
	util.inherits(ParserAsync, ChunkStream);
	ParserAsync.prototype._handleError = function(err) {
		this.emit("error", err);
		this.writable = false;
		this.destroy();
		if (this._inflate && this._inflate.destroy) this._inflate.destroy();
		if (this._filter) {
			this._filter.destroy();
			this._filter.on("error", function() {});
		}
		this.errord = true;
	};
	ParserAsync.prototype._inflateData = function(data) {
		if (!this._inflate) {
			if (this._bitmapInfo.interlace) {
				this._inflate = zlib.createInflate();
				this._inflate.on("error", this.emit.bind(this, "error"));
				this._filter.on("complete", this._complete.bind(this));
				this._inflate.pipe(this._filter);
			} else {
				let imageSize = ((this._bitmapInfo.width * this._bitmapInfo.bpp * this._bitmapInfo.depth + 7 >> 3) + 1) * this._bitmapInfo.height;
				let chunkSize = Math.max(imageSize, zlib.Z_MIN_CHUNK);
				this._inflate = zlib.createInflate({ chunkSize });
				let leftToInflate = imageSize;
				let emitError = this.emit.bind(this, "error");
				this._inflate.on("error", function(err) {
					if (!leftToInflate) return;
					emitError(err);
				});
				this._filter.on("complete", this._complete.bind(this));
				let filterWrite = this._filter.write.bind(this._filter);
				this._inflate.on("data", function(chunk) {
					if (!leftToInflate) return;
					if (chunk.length > leftToInflate) chunk = chunk.slice(0, leftToInflate);
					leftToInflate -= chunk.length;
					filterWrite(chunk);
				});
				this._inflate.on("end", this._filter.end.bind(this._filter));
			}
		}
		this._inflate.write(data);
	};
	ParserAsync.prototype._handleMetaData = function(metaData) {
		this._metaData = metaData;
		this._bitmapInfo = Object.create(metaData);
		this._filter = new FilterAsync(this._bitmapInfo);
	};
	ParserAsync.prototype._handleTransColor = function(transColor) {
		this._bitmapInfo.transColor = transColor;
	};
	ParserAsync.prototype._handlePalette = function(palette) {
		this._bitmapInfo.palette = palette;
	};
	ParserAsync.prototype._simpleTransparency = function() {
		this._metaData.alpha = true;
	};
	ParserAsync.prototype._headersFinished = function() {
		this.emit("metadata", this._metaData);
	};
	ParserAsync.prototype._finished = function() {
		if (this.errord) return;
		if (!this._inflate) this.emit("error", "No Inflate block");
		else this._inflate.end();
	};
	ParserAsync.prototype._complete = function(filteredData) {
		if (this.errord) return;
		let normalisedBitmapData;
		try {
			let bitmapData = bitmapper.dataToBitMap(filteredData, this._bitmapInfo);
			normalisedBitmapData = formatNormaliser(bitmapData, this._bitmapInfo);
			bitmapData = null;
		} catch (ex) {
			this._handleError(ex);
			return;
		}
		this.emit("parsed", normalisedBitmapData);
	};
}));
// node_modules/pngjs/lib/bitpacker.js
var require_bitpacker = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var constants = require_constants();
	module.exports = function(dataIn, width, height, options) {
		let outHasAlpha = [constants.COLORTYPE_COLOR_ALPHA, constants.COLORTYPE_ALPHA].indexOf(options.colorType) !== -1;
		if (options.colorType === options.inputColorType) {
			let bigEndian = (function() {
				let buffer = /* @__PURE__ */ new ArrayBuffer(2);
				new DataView(buffer).setInt16(0, 256, true);
				return new Int16Array(buffer)[0] !== 256;
			})();
			if (options.bitDepth === 8 || options.bitDepth === 16 && bigEndian) return dataIn;
		}
		let data = options.bitDepth !== 16 ? dataIn : new Uint16Array(dataIn.buffer);
		let maxValue = 255;
		let inBpp = constants.COLORTYPE_TO_BPP_MAP[options.inputColorType];
		if (inBpp === 4 && !options.inputHasAlpha) inBpp = 3;
		let outBpp = constants.COLORTYPE_TO_BPP_MAP[options.colorType];
		if (options.bitDepth === 16) {
			maxValue = 65535;
			outBpp *= 2;
		}
		let outData = Buffer.alloc(width * height * outBpp);
		let inIndex = 0;
		let outIndex = 0;
		let bgColor = options.bgColor || {};
		if (bgColor.red === void 0) bgColor.red = maxValue;
		if (bgColor.green === void 0) bgColor.green = maxValue;
		if (bgColor.blue === void 0) bgColor.blue = maxValue;
		function getRGBA() {
			let red;
			let green;
			let blue;
			let alpha = maxValue;
			switch (options.inputColorType) {
				case constants.COLORTYPE_COLOR_ALPHA:
					alpha = data[inIndex + 3];
					red = data[inIndex];
					green = data[inIndex + 1];
					blue = data[inIndex + 2];
					break;
				case constants.COLORTYPE_COLOR:
					red = data[inIndex];
					green = data[inIndex + 1];
					blue = data[inIndex + 2];
					break;
				case constants.COLORTYPE_ALPHA:
					alpha = data[inIndex + 1];
					red = data[inIndex];
					green = red;
					blue = red;
					break;
				case constants.COLORTYPE_GRAYSCALE:
					red = data[inIndex];
					green = red;
					blue = red;
					break;
				default: throw new Error("input color type:" + options.inputColorType + " is not supported at present");
			}
			if (options.inputHasAlpha) {
				if (!outHasAlpha) {
					alpha /= maxValue;
					red = Math.min(Math.max(Math.round((1 - alpha) * bgColor.red + alpha * red), 0), maxValue);
					green = Math.min(Math.max(Math.round((1 - alpha) * bgColor.green + alpha * green), 0), maxValue);
					blue = Math.min(Math.max(Math.round((1 - alpha) * bgColor.blue + alpha * blue), 0), maxValue);
				}
			}
			return {
				red,
				green,
				blue,
				alpha
			};
		}
		for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
			let rgba = getRGBA(data, inIndex);
			switch (options.colorType) {
				case constants.COLORTYPE_COLOR_ALPHA:
				case constants.COLORTYPE_COLOR:
					if (options.bitDepth === 8) {
						outData[outIndex] = rgba.red;
						outData[outIndex + 1] = rgba.green;
						outData[outIndex + 2] = rgba.blue;
						if (outHasAlpha) outData[outIndex + 3] = rgba.alpha;
					} else {
						outData.writeUInt16BE(rgba.red, outIndex);
						outData.writeUInt16BE(rgba.green, outIndex + 2);
						outData.writeUInt16BE(rgba.blue, outIndex + 4);
						if (outHasAlpha) outData.writeUInt16BE(rgba.alpha, outIndex + 6);
					}
					break;
				case constants.COLORTYPE_ALPHA:
				case constants.COLORTYPE_GRAYSCALE: {
					let grayscale = (rgba.red + rgba.green + rgba.blue) / 3;
					if (options.bitDepth === 8) {
						outData[outIndex] = grayscale;
						if (outHasAlpha) outData[outIndex + 1] = rgba.alpha;
					} else {
						outData.writeUInt16BE(grayscale, outIndex);
						if (outHasAlpha) outData.writeUInt16BE(rgba.alpha, outIndex + 2);
					}
					break;
				}
				default: throw new Error("unrecognised color Type " + options.colorType);
			}
			inIndex += inBpp;
			outIndex += outBpp;
		}
		return outData;
	};
}));
// node_modules/pngjs/lib/filter-pack.js
var require_filter_pack = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var paethPredictor = require_paeth_predictor();
	function filterNone(pxData, pxPos, byteWidth, rawData, rawPos) {
		for (let x = 0; x < byteWidth; x++) rawData[rawPos + x] = pxData[pxPos + x];
	}
	function filterSumNone(pxData, pxPos, byteWidth) {
		let sum = 0;
		let length = pxPos + byteWidth;
		for (let i = pxPos; i < length; i++) sum += Math.abs(pxData[i]);
		return sum;
	}
	function filterSub(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
		for (let x = 0; x < byteWidth; x++) {
			let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
			let val = pxData[pxPos + x] - left;
			rawData[rawPos + x] = val;
		}
	}
	function filterSumSub(pxData, pxPos, byteWidth, bpp) {
		let sum = 0;
		for (let x = 0; x < byteWidth; x++) {
			let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
			let val = pxData[pxPos + x] - left;
			sum += Math.abs(val);
		}
		return sum;
	}
	function filterUp(pxData, pxPos, byteWidth, rawData, rawPos) {
		for (let x = 0; x < byteWidth; x++) {
			let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
			let val = pxData[pxPos + x] - up;
			rawData[rawPos + x] = val;
		}
	}
	function filterSumUp(pxData, pxPos, byteWidth) {
		let sum = 0;
		let length = pxPos + byteWidth;
		for (let x = pxPos; x < length; x++) {
			let up = pxPos > 0 ? pxData[x - byteWidth] : 0;
			let val = pxData[x] - up;
			sum += Math.abs(val);
		}
		return sum;
	}
	function filterAvg(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
		for (let x = 0; x < byteWidth; x++) {
			let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
			let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
			let val = pxData[pxPos + x] - (left + up >> 1);
			rawData[rawPos + x] = val;
		}
	}
	function filterSumAvg(pxData, pxPos, byteWidth, bpp) {
		let sum = 0;
		for (let x = 0; x < byteWidth; x++) {
			let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
			let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
			let val = pxData[pxPos + x] - (left + up >> 1);
			sum += Math.abs(val);
		}
		return sum;
	}
	function filterPaeth(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
		for (let x = 0; x < byteWidth; x++) {
			let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
			let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
			let upleft = pxPos > 0 && x >= bpp ? pxData[pxPos + x - (byteWidth + bpp)] : 0;
			let val = pxData[pxPos + x] - paethPredictor(left, up, upleft);
			rawData[rawPos + x] = val;
		}
	}
	function filterSumPaeth(pxData, pxPos, byteWidth, bpp) {
		let sum = 0;
		for (let x = 0; x < byteWidth; x++) {
			let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
			let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
			let upleft = pxPos > 0 && x >= bpp ? pxData[pxPos + x - (byteWidth + bpp)] : 0;
			let val = pxData[pxPos + x] - paethPredictor(left, up, upleft);
			sum += Math.abs(val);
		}
		return sum;
	}
	var filters = {
		0: filterNone,
		1: filterSub,
		2: filterUp,
		3: filterAvg,
		4: filterPaeth
	};
	var filterSums = {
		0: filterSumNone,
		1: filterSumSub,
		2: filterSumUp,
		3: filterSumAvg,
		4: filterSumPaeth
	};
	module.exports = function(pxData, width, height, options, bpp) {
		let filterTypes;
		if (!("filterType" in options) || options.filterType === -1) filterTypes = [
			0,
			1,
			2,
			3,
			4
		];
		else if (typeof options.filterType === "number") filterTypes = [options.filterType];
		else throw new Error("unrecognised filter types");
		if (options.bitDepth === 16) bpp *= 2;
		let byteWidth = width * bpp;
		let rawPos = 0;
		let pxPos = 0;
		let rawData = Buffer.alloc((byteWidth + 1) * height);
		let sel = filterTypes[0];
		for (let y = 0; y < height; y++) {
			if (filterTypes.length > 1) {
				let min = 1e400;
				for (let i = 0; i < filterTypes.length; i++) {
					let sum = filterSums[filterTypes[i]](pxData, pxPos, byteWidth, bpp);
					if (sum < min) {
						sel = filterTypes[i];
						min = sum;
					}
				}
			}
			rawData[rawPos] = sel;
			rawPos++;
			filters[sel](pxData, pxPos, byteWidth, rawData, rawPos, bpp);
			rawPos += byteWidth;
			pxPos += byteWidth;
		}
		return rawData;
	};
}));
// node_modules/pngjs/lib/packer.js
var require_packer = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var constants = require_constants();
	var CrcStream = require_crc();
	var bitPacker = require_bitpacker();
	var filter = require_filter_pack();
	var zlib = require_builtin_esm_external_require_zlib();
	var Packer = module.exports = function(options) {
		this._options = options;
		options.deflateChunkSize = options.deflateChunkSize || 32768;
		options.deflateLevel = options.deflateLevel != null ? options.deflateLevel : 9;
		options.deflateStrategy = options.deflateStrategy != null ? options.deflateStrategy : 3;
		options.inputHasAlpha = options.inputHasAlpha != null ? options.inputHasAlpha : true;
		options.deflateFactory = options.deflateFactory || zlib.createDeflate;
		options.bitDepth = options.bitDepth || 8;
		options.colorType = typeof options.colorType === "number" ? options.colorType : constants.COLORTYPE_COLOR_ALPHA;
		options.inputColorType = typeof options.inputColorType === "number" ? options.inputColorType : constants.COLORTYPE_COLOR_ALPHA;
		if ([
			constants.COLORTYPE_GRAYSCALE,
			constants.COLORTYPE_COLOR,
			constants.COLORTYPE_COLOR_ALPHA,
			constants.COLORTYPE_ALPHA
		].indexOf(options.colorType) === -1) throw new Error("option color type:" + options.colorType + " is not supported at present");
		if ([
			constants.COLORTYPE_GRAYSCALE,
			constants.COLORTYPE_COLOR,
			constants.COLORTYPE_COLOR_ALPHA,
			constants.COLORTYPE_ALPHA
		].indexOf(options.inputColorType) === -1) throw new Error("option input color type:" + options.inputColorType + " is not supported at present");
		if (options.bitDepth !== 8 && options.bitDepth !== 16) throw new Error("option bit depth:" + options.bitDepth + " is not supported at present");
	};
	Packer.prototype.getDeflateOptions = function() {
		return {
			chunkSize: this._options.deflateChunkSize,
			level: this._options.deflateLevel,
			strategy: this._options.deflateStrategy
		};
	};
	Packer.prototype.createDeflate = function() {
		return this._options.deflateFactory(this.getDeflateOptions());
	};
	Packer.prototype.filterData = function(data, width, height) {
		let packedData = bitPacker(data, width, height, this._options);
		let bpp = constants.COLORTYPE_TO_BPP_MAP[this._options.colorType];
		return filter(packedData, width, height, this._options, bpp);
	};
	Packer.prototype._packChunk = function(type, data) {
		let len = data ? data.length : 0;
		let buf = Buffer.alloc(len + 12);
		buf.writeUInt32BE(len, 0);
		buf.writeUInt32BE(type, 4);
		if (data) data.copy(buf, 8);
		buf.writeInt32BE(CrcStream.crc32(buf.slice(4, buf.length - 4)), buf.length - 4);
		return buf;
	};
	Packer.prototype.packGAMA = function(gamma) {
		let buf = Buffer.alloc(4);
		buf.writeUInt32BE(Math.floor(gamma * constants.GAMMA_DIVISION), 0);
		return this._packChunk(constants.TYPE_gAMA, buf);
	};
	Packer.prototype.packIHDR = function(width, height) {
		let buf = Buffer.alloc(13);
		buf.writeUInt32BE(width, 0);
		buf.writeUInt32BE(height, 4);
		buf[8] = this._options.bitDepth;
		buf[9] = this._options.colorType;
		buf[10] = 0;
		buf[11] = 0;
		buf[12] = 0;
		return this._packChunk(constants.TYPE_IHDR, buf);
	};
	Packer.prototype.packIDAT = function(data) {
		return this._packChunk(constants.TYPE_IDAT, data);
	};
	Packer.prototype.packIEND = function() {
		return this._packChunk(constants.TYPE_IEND, null);
	};
}));
// node_modules/pngjs/lib/packer-async.js
var require_packer_async = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var util = require_builtin_esm_external_require_util();
	var Stream = require_builtin_esm_external_require_stream();
	var constants = require_constants();
	var Packer = require_packer();
	var PackerAsync = module.exports = function(opt) {
		Stream.call(this);
		let options = opt || {};
		this._packer = new Packer(options);
		this._deflate = this._packer.createDeflate();
		this.readable = true;
	};
	util.inherits(PackerAsync, Stream);
	PackerAsync.prototype.pack = function(data, width, height, gamma) {
		this.emit("data", Buffer.from(constants.PNG_SIGNATURE));
		this.emit("data", this._packer.packIHDR(width, height));
		if (gamma) this.emit("data", this._packer.packGAMA(gamma));
		let filteredData = this._packer.filterData(data, width, height);
		this._deflate.on("error", this.emit.bind(this, "error"));
		this._deflate.on("data", function(compressedData) {
			this.emit("data", this._packer.packIDAT(compressedData));
		}.bind(this));
		this._deflate.on("end", function() {
			this.emit("data", this._packer.packIEND());
			this.emit("end");
		}.bind(this));
		this._deflate.end(filteredData);
	};
}));
// builtin:esm-external-require-assert
var require_builtin_esm_external_require_assert = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = m$1.default;
}));
// builtin:esm-external-require-buffer
var require_builtin_esm_external_require_buffer = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = m.default;
}));
// node_modules/pngjs/lib/sync-inflate.js
var require_sync_inflate = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var assert = require_builtin_esm_external_require_assert().ok;
	var zlib = require_builtin_esm_external_require_zlib();
	var util = require_builtin_esm_external_require_util();
	var kMaxLength = require_builtin_esm_external_require_buffer().kMaxLength;
	function Inflate(opts) {
		if (!(this instanceof Inflate)) return new Inflate(opts);
		if (opts && opts.chunkSize < zlib.Z_MIN_CHUNK) opts.chunkSize = zlib.Z_MIN_CHUNK;
		zlib.Inflate.call(this, opts);
		this._offset = this._offset === void 0 ? this._outOffset : this._offset;
		this._buffer = this._buffer || this._outBuffer;
		if (opts && opts.maxLength != null) this._maxLength = opts.maxLength;
	}
	function createInflate(opts) {
		return new Inflate(opts);
	}
	function _close(engine, callback) {
		if (callback) process.nextTick(callback);
		if (!engine._handle) return;
		engine._handle.close();
		engine._handle = null;
	}
	Inflate.prototype._processChunk = function(chunk, flushFlag, asyncCb) {
		if (typeof asyncCb === "function") return zlib.Inflate._processChunk.call(this, chunk, flushFlag, asyncCb);
		let self = this;
		let availInBefore = chunk && chunk.length;
		let availOutBefore = this._chunkSize - this._offset;
		let leftToInflate = this._maxLength;
		let inOff = 0;
		let buffers = [];
		let nread = 0;
		let error;
		this.on("error", function(err) {
			error = err;
		});
		function handleChunk(availInAfter, availOutAfter) {
			if (self._hadError) return;
			let have = availOutBefore - availOutAfter;
			assert(have >= 0, "have should not go down");
			if (have > 0) {
				let out = self._buffer.slice(self._offset, self._offset + have);
				self._offset += have;
				if (out.length > leftToInflate) out = out.slice(0, leftToInflate);
				buffers.push(out);
				nread += out.length;
				leftToInflate -= out.length;
				if (leftToInflate === 0) return false;
			}
			if (availOutAfter === 0 || self._offset >= self._chunkSize) {
				availOutBefore = self._chunkSize;
				self._offset = 0;
				self._buffer = Buffer.allocUnsafe(self._chunkSize);
			}
			if (availOutAfter === 0) {
				inOff += availInBefore - availInAfter;
				availInBefore = availInAfter;
				return true;
			}
			return false;
		}
		assert(this._handle, "zlib binding closed");
		let res;
		do {
			res = this._handle.writeSync(flushFlag, chunk, inOff, availInBefore, this._buffer, this._offset, availOutBefore);
			res = res || this._writeState;
		} while (!this._hadError && handleChunk(res[0], res[1]));
		if (this._hadError) throw error;
		if (nread >= kMaxLength) {
			_close(this);
			throw new RangeError("Cannot create final Buffer. It would be larger than 0x" + kMaxLength.toString(16) + " bytes");
		}
		let buf = Buffer.concat(buffers, nread);
		_close(this);
		return buf;
	};
	util.inherits(Inflate, zlib.Inflate);
	function zlibBufferSync(engine, buffer) {
		if (typeof buffer === "string") buffer = Buffer.from(buffer);
		if (!(buffer instanceof Buffer)) throw new TypeError("Not a string or buffer");
		let flushFlag = engine._finishFlushFlag;
		if (flushFlag == null) flushFlag = zlib.Z_FINISH;
		return engine._processChunk(buffer, flushFlag);
	}
	function inflateSync(buffer, opts) {
		return zlibBufferSync(new Inflate(opts), buffer);
	}
	module.exports = exports = inflateSync;
	exports.Inflate = Inflate;
	exports.createInflate = createInflate;
	exports.inflateSync = inflateSync;
}));
// node_modules/pngjs/lib/sync-reader.js
var require_sync_reader = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var SyncReader = module.exports = function(buffer) {
		this._buffer = buffer;
		this._reads = [];
	};
	SyncReader.prototype.read = function(length, callback) {
		this._reads.push({
			length: Math.abs(length),
			allowLess: length < 0,
			func: callback
		});
	};
	SyncReader.prototype.process = function() {
		while (this._reads.length > 0 && this._buffer.length) {
			let read = this._reads[0];
			if (this._buffer.length && (this._buffer.length >= read.length || read.allowLess)) {
				this._reads.shift();
				let buf = this._buffer;
				this._buffer = buf.slice(read.length);
				read.func.call(this, buf.slice(0, read.length));
			} else break;
		}
		if (this._reads.length > 0) return /* @__PURE__ */ new Error("There are some read requests waitng on finished stream");
		if (this._buffer.length > 0) return /* @__PURE__ */ new Error("unrecognised content at end of stream");
	};
}));
// node_modules/pngjs/lib/filter-parse-sync.js
var require_filter_parse_sync = /* @__PURE__ */ __commonJSMin(((exports) => {
	var SyncReader = require_sync_reader();
	var Filter = require_filter_parse();
	exports.process = function(inBuffer, bitmapInfo) {
		let outBuffers = [];
		let reader = new SyncReader(inBuffer);
		new Filter(bitmapInfo, {
			read: reader.read.bind(reader),
			write: function(bufferPart) {
				outBuffers.push(bufferPart);
			},
			complete: function() {}
		}).start();
		reader.process();
		return Buffer.concat(outBuffers);
	};
}));
// node_modules/pngjs/lib/parser-sync.js
var require_parser_sync = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var hasSyncZlib = true;
	var zlib = require_builtin_esm_external_require_zlib();
	var inflateSync = require_sync_inflate();
	if (!zlib.deflateSync) hasSyncZlib = false;
	var SyncReader = require_sync_reader();
	var FilterSync = require_filter_parse_sync();
	var Parser = require_parser();
	var bitmapper = require_bitmapper();
	var formatNormaliser = require_format_normaliser();
	module.exports = function(buffer, options) {
		if (!hasSyncZlib) throw new Error("To use the sync capability of this library in old node versions, please pin pngjs to v2.3.0");
		let err;
		function handleError(_err_) {
			err = _err_;
		}
		let metaData;
		function handleMetaData(_metaData_) {
			metaData = _metaData_;
		}
		function handleTransColor(transColor) {
			metaData.transColor = transColor;
		}
		function handlePalette(palette) {
			metaData.palette = palette;
		}
		function handleSimpleTransparency() {
			metaData.alpha = true;
		}
		let gamma;
		function handleGamma(_gamma_) {
			gamma = _gamma_;
		}
		let inflateDataList = [];
		function handleInflateData(inflatedData) {
			inflateDataList.push(inflatedData);
		}
		let reader = new SyncReader(buffer);
		new Parser(options, {
			read: reader.read.bind(reader),
			error: handleError,
			metadata: handleMetaData,
			gamma: handleGamma,
			palette: handlePalette,
			transColor: handleTransColor,
			inflateData: handleInflateData,
			simpleTransparency: handleSimpleTransparency
		}).start();
		reader.process();
		if (err) throw err;
		let inflateData = Buffer.concat(inflateDataList);
		inflateDataList.length = 0;
		let inflatedData;
		if (metaData.interlace) inflatedData = zlib.inflateSync(inflateData);
		else {
			let imageSize = ((metaData.width * metaData.bpp * metaData.depth + 7 >> 3) + 1) * metaData.height;
			inflatedData = inflateSync(inflateData, {
				chunkSize: imageSize,
				maxLength: imageSize
			});
		}
		inflateData = null;
		if (!inflatedData || !inflatedData.length) throw new Error("bad png - invalid inflate data response");
		let unfilteredData = FilterSync.process(inflatedData, metaData);
		inflateData = null;
		let bitmapData = bitmapper.dataToBitMap(unfilteredData, metaData);
		unfilteredData = null;
		let normalisedBitmapData = formatNormaliser(bitmapData, metaData);
		metaData.data = normalisedBitmapData;
		metaData.gamma = gamma || 0;
		return metaData;
	};
}));
// node_modules/pngjs/lib/packer-sync.js
var require_packer_sync = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var hasSyncZlib = true;
	var zlib = require_builtin_esm_external_require_zlib();
	if (!zlib.deflateSync) hasSyncZlib = false;
	var constants = require_constants();
	var Packer = require_packer();
	module.exports = function(metaData, opt) {
		if (!hasSyncZlib) throw new Error("To use the sync capability of this library in old node versions, please pin pngjs to v2.3.0");
		let packer = new Packer(opt || {});
		let chunks = [];
		chunks.push(Buffer.from(constants.PNG_SIGNATURE));
		chunks.push(packer.packIHDR(metaData.width, metaData.height));
		if (metaData.gamma) chunks.push(packer.packGAMA(metaData.gamma));
		let filteredData = packer.filterData(metaData.data, metaData.width, metaData.height);
		let compressedData = zlib.deflateSync(filteredData, packer.getDeflateOptions());
		filteredData = null;
		if (!compressedData || !compressedData.length) throw new Error("bad png - invalid compressed data response");
		chunks.push(packer.packIDAT(compressedData));
		chunks.push(packer.packIEND());
		return Buffer.concat(chunks);
	};
}));
// node_modules/pngjs/lib/png-sync.js
var require_png_sync = /* @__PURE__ */ __commonJSMin(((exports) => {
	var parse = require_parser_sync();
	var pack = require_packer_sync();
	exports.read = function(buffer, options) {
		return parse(buffer, options || {});
	};
	exports.write = function(png, options) {
		return pack(png, options);
	};
}));
// node_modules/pngjs/lib/png.js
var require_png$1 = /* @__PURE__ */ __commonJSMin(((exports) => {
	var util = require_builtin_esm_external_require_util();
	var Stream = require_builtin_esm_external_require_stream();
	var Parser = require_parser_async();
	var Packer = require_packer_async();
	var PNGSync = require_png_sync();
	var PNG = exports.PNG = function(options) {
		Stream.call(this);
		options = options || {};
		this.width = options.width | 0;
		this.height = options.height | 0;
		this.data = this.width > 0 && this.height > 0 ? Buffer.alloc(4 * this.width * this.height) : null;
		if (options.fill && this.data) this.data.fill(0);
		this.gamma = 0;
		this.readable = this.writable = true;
		this._parser = new Parser(options);
		this._parser.on("error", this.emit.bind(this, "error"));
		this._parser.on("close", this._handleClose.bind(this));
		this._parser.on("metadata", this._metadata.bind(this));
		this._parser.on("gamma", this._gamma.bind(this));
		this._parser.on("parsed", function(data) {
			this.data = data;
			this.emit("parsed", data);
		}.bind(this));
		this._packer = new Packer(options);
		this._packer.on("data", this.emit.bind(this, "data"));
		this._packer.on("end", this.emit.bind(this, "end"));
		this._parser.on("close", this._handleClose.bind(this));
		this._packer.on("error", this.emit.bind(this, "error"));
	};
	util.inherits(PNG, Stream);
	PNG.sync = PNGSync;
	PNG.prototype.pack = function() {
		if (!this.data || !this.data.length) {
			this.emit("error", "No data provided");
			return this;
		}
		process.nextTick(function() {
			this._packer.pack(this.data, this.width, this.height, this.gamma);
		}.bind(this));
		return this;
	};
	PNG.prototype.parse = function(data, callback) {
		if (callback) {
			let onParsed, onError;
			onParsed = function(parsedData) {
				this.removeListener("error", onError);
				this.data = parsedData;
				callback(null, this);
			}.bind(this);
			onError = function(err) {
				this.removeListener("parsed", onParsed);
				callback(err, null);
			}.bind(this);
			this.once("parsed", onParsed);
			this.once("error", onError);
		}
		this.end(data);
		return this;
	};
	PNG.prototype.write = function(data) {
		this._parser.write(data);
		return true;
	};
	PNG.prototype.end = function(data) {
		this._parser.end(data);
	};
	PNG.prototype._metadata = function(metadata) {
		this.width = metadata.width;
		this.height = metadata.height;
		this.emit("metadata", metadata);
	};
	PNG.prototype._gamma = function(gamma) {
		this.gamma = gamma;
	};
	PNG.prototype._handleClose = function() {
		if (!this._parser.writable && !this._packer.readable) this.emit("close");
	};
	PNG.bitblt = function(src, dst, srcX, srcY, width, height, deltaX, deltaY) {
		srcX |= 0;
		srcY |= 0;
		width |= 0;
		height |= 0;
		deltaX |= 0;
		deltaY |= 0;
		if (srcX > src.width || srcY > src.height || srcX + width > src.width || srcY + height > src.height) throw new Error("bitblt reading outside image");
		if (deltaX > dst.width || deltaY > dst.height || deltaX + width > dst.width || deltaY + height > dst.height) throw new Error("bitblt writing outside image");
		for (let y = 0; y < height; y++) src.data.copy(dst.data, (deltaY + y) * dst.width + deltaX << 2, (srcY + y) * src.width + srcX << 2, (srcY + y) * src.width + srcX + width << 2);
	};
	PNG.prototype.bitblt = function(dst, srcX, srcY, width, height, deltaX, deltaY) {
		PNG.bitblt(this, dst, srcX, srcY, width, height, deltaX, deltaY);
		return this;
	};
	PNG.adjustGamma = function(src) {
		if (src.gamma) {
			for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
				let idx = src.width * y + x << 2;
				for (let i = 0; i < 3; i++) {
					let sample = src.data[idx + i] / 255;
					sample = Math.pow(sample, 1 / 2.2 / src.gamma);
					src.data[idx + i] = Math.round(sample * 255);
				}
			}
			src.gamma = 0;
		}
	};
	PNG.prototype.adjustGamma = function() {
		PNG.adjustGamma(this);
	};
}));
// node_modules/qrcode/lib/renderer/utils.js
var require_utils = /* @__PURE__ */ __commonJSMin(((exports) => {
	function hex2rgba(hex) {
		if (typeof hex === "number") hex = hex.toString();
		if (typeof hex !== "string") throw new Error("Color should be defined as hex string");
		let hexCode = hex.slice().replace("#", "").split("");
		if (hexCode.length < 3 || hexCode.length === 5 || hexCode.length > 8) throw new Error("Invalid hex color: " + hex);
		if (hexCode.length === 3 || hexCode.length === 4) hexCode = Array.prototype.concat.apply([], hexCode.map(function(c) {
			return [c, c];
		}));
		if (hexCode.length === 6) hexCode.push("F", "F");
		const hexValue = parseInt(hexCode.join(""), 16);
		return {
			r: hexValue >> 24 & 255,
			g: hexValue >> 16 & 255,
			b: hexValue >> 8 & 255,
			a: hexValue & 255,
			hex: "#" + hexCode.slice(0, 6).join("")
		};
	}
	exports.getOptions = function getOptions(options) {
		if (!options) options = {};
		if (!options.color) options.color = {};
		const margin = typeof options.margin === "undefined" || options.margin === null || options.margin < 0 ? 4 : options.margin;
		const width = options.width && options.width >= 21 ? options.width : void 0;
		const scale = options.scale || 4;
		return {
			width,
			scale: width ? 4 : scale,
			margin,
			color: {
				dark: hex2rgba(options.color.dark || "#000000ff"),
				light: hex2rgba(options.color.light || "#ffffffff")
			},
			type: options.type,
			rendererOpts: options.rendererOpts || {}
		};
	};
	exports.getScale = function getScale(qrSize, opts) {
		return opts.width && opts.width >= qrSize + opts.margin * 2 ? opts.width / (qrSize + opts.margin * 2) : opts.scale;
	};
	exports.getImageWidth = function getImageWidth(qrSize, opts) {
		const scale = exports.getScale(qrSize, opts);
		return Math.floor((qrSize + opts.margin * 2) * scale);
	};
	exports.qrToImageData = function qrToImageData(imgData, qr, opts) {
		const size = qr.modules.size;
		const data = qr.modules.data;
		const scale = exports.getScale(size, opts);
		const symbolSize = Math.floor((size + opts.margin * 2) * scale);
		const scaledMargin = opts.margin * scale;
		const palette = [opts.color.light, opts.color.dark];
		for (let i = 0; i < symbolSize; i++) for (let j = 0; j < symbolSize; j++) {
			let posDst = (i * symbolSize + j) * 4;
			let pxColor = opts.color.light;
			if (i >= scaledMargin && j >= scaledMargin && i < symbolSize - scaledMargin && j < symbolSize - scaledMargin) {
				const iSrc = Math.floor((i - scaledMargin) / scale);
				const jSrc = Math.floor((j - scaledMargin) / scale);
				pxColor = palette[data[iSrc * size + jSrc] ? 1 : 0];
			}
			imgData[posDst++] = pxColor.r;
			imgData[posDst++] = pxColor.g;
			imgData[posDst++] = pxColor.b;
			imgData[posDst] = pxColor.a;
		}
	};
}));
// node_modules/qrcode/lib/renderer/png.js
var require_png = /* @__PURE__ */ __commonJSMin(((exports) => {
	var fs = require_builtin_esm_external_require_fs();
	var PNG = require_png$1().PNG;
	var Utils = require_utils();
	exports.render = function render(qrData, options) {
		const opts = Utils.getOptions(options);
		const pngOpts = opts.rendererOpts;
		const size = Utils.getImageWidth(qrData.modules.size, opts);
		pngOpts.width = size;
		pngOpts.height = size;
		const pngImage = new PNG(pngOpts);
		Utils.qrToImageData(pngImage.data, qrData, opts);
		return pngImage;
	};
	exports.renderToDataURL = function renderToDataURL(qrData, options, cb) {
		if (typeof cb === "undefined") {
			cb = options;
			options = void 0;
		}
		exports.renderToBuffer(qrData, options, function(err, output) {
			if (err) cb(err);
			let url = "data:image/png;base64,";
			url += output.toString("base64");
			cb(null, url);
		});
	};
	exports.renderToBuffer = function renderToBuffer(qrData, options, cb) {
		if (typeof cb === "undefined") {
			cb = options;
			options = void 0;
		}
		const png = exports.render(qrData, options);
		const buffer = [];
		png.on("error", cb);
		png.on("data", function(data) {
			buffer.push(data);
		});
		png.on("end", function() {
			cb(null, Buffer.concat(buffer));
		});
		png.pack();
	};
	exports.renderToFile = function renderToFile(path, qrData, options, cb) {
		if (typeof cb === "undefined") {
			cb = options;
			options = void 0;
		}
		let called = false;
		const done = (...args) => {
			if (called) return;
			called = true;
			cb.apply(null, args);
		};
		const stream = fs.createWriteStream(path);
		stream.on("error", done);
		stream.on("close", done);
		exports.renderToFileStream(stream, qrData, options);
	};
	exports.renderToFileStream = function renderToFileStream(stream, qrData, options) {
		exports.render(qrData, options).pack().pipe(stream);
	};
}));
// node_modules/qrcode/lib/renderer/utf8.js
var require_utf8 = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Utils = require_utils();
	var BLOCK_CHAR = {
		WW: " ",
		WB: "▄",
		BB: "█",
		BW: "▀"
	};
	var INVERTED_BLOCK_CHAR = {
		BB: " ",
		BW: "▄",
		WW: "█",
		WB: "▀"
	};
	function getBlockChar(top, bottom, blocks) {
		if (top && bottom) return blocks.BB;
		if (top && !bottom) return blocks.BW;
		if (!top && bottom) return blocks.WB;
		return blocks.WW;
	}
	exports.render = function(qrData, options, cb) {
		const opts = Utils.getOptions(options);
		let blocks = BLOCK_CHAR;
		if (opts.color.dark.hex === "#ffffff" || opts.color.light.hex === "#000000") blocks = INVERTED_BLOCK_CHAR;
		const size = qrData.modules.size;
		const data = qrData.modules.data;
		let output = "";
		let hMargin = Array(size + opts.margin * 2 + 1).join(blocks.WW);
		hMargin = Array(opts.margin / 2 + 1).join(hMargin + "\n");
		const vMargin = Array(opts.margin + 1).join(blocks.WW);
		output += hMargin;
		for (let i = 0; i < size; i += 2) {
			output += vMargin;
			for (let j = 0; j < size; j++) {
				const topModule = data[i * size + j];
				const bottomModule = data[(i + 1) * size + j];
				output += getBlockChar(topModule, bottomModule, blocks);
			}
			output += vMargin + "\n";
		}
		output += hMargin.slice(0, -1);
		if (typeof cb === "function") cb(null, output);
		return output;
	};
	exports.renderToFile = function renderToFile(path, qrData, options, cb) {
		if (typeof cb === "undefined") {
			cb = options;
			options = void 0;
		}
		const fs = require_builtin_esm_external_require_fs();
		const utf8 = exports.render(qrData, options);
		fs.writeFile(path, utf8, cb);
	};
}));
// node_modules/qrcode/lib/renderer/terminal/terminal.js
var require_terminal$1 = /* @__PURE__ */ __commonJSMin(((exports) => {
	exports.render = function(qrData, options, cb) {
		const size = qrData.modules.size;
		const data = qrData.modules.data;
		const black = "\x1B[40m  \x1B[0m";
		const white = "\x1B[47m  \x1B[0m";
		let output = "";
		const hMargin = Array(size + 3).join(white);
		const vMargin = Array(2).join(white);
		output += hMargin + "\n";
		for (let i = 0; i < size; ++i) {
			output += white;
			for (let j = 0; j < size; j++) output += data[i * size + j] ? black : white;
			output += vMargin + "\n";
		}
		output += hMargin + "\n";
		if (typeof cb === "function") cb(null, output);
		return output;
	};
}));
// node_modules/qrcode/lib/renderer/terminal/terminal-small.js
var require_terminal_small = /* @__PURE__ */ __commonJSMin(((exports) => {
	var foregroundWhite = "\x1B[37m";
	var foregroundBlack = "\x1B[30m";
	var reset = "\x1B[0m";
	var lineSetupNormal = "\x1B[47m\x1B[30m";
	var lineSetupInverse = "\x1B[40m\x1B[37m";
	var createPalette = function(lineSetup, foregroundWhite, foregroundBlack) {
		return {
			"00": "\x1B[0m " + lineSetup,
			"01": reset + foregroundWhite + "▄" + lineSetup,
			"02": reset + foregroundBlack + "▄" + lineSetup,
			10: reset + foregroundWhite + "▀" + lineSetup,
			11: " ",
			12: "▄",
			20: reset + foregroundBlack + "▀" + lineSetup,
			21: "▀",
			22: "█"
		};
	};
	/**
	* Returns code for QR pixel
	* @param {boolean[][]} modules
	* @param {number} size
	* @param {number} x
	* @param {number} y
	* @return {'0' | '1' | '2'}
	*/
	var mkCodePixel = function(modules, size, x, y) {
		const sizePlus = size + 1;
		if (x >= sizePlus || y >= sizePlus || y < -1 || x < -1) return "0";
		if (x >= size || y >= size || y < 0 || x < 0) return "1";
		return modules[y * size + x] ? "2" : "1";
	};
	/**
	* Returns code for four QR pixels. Suitable as key in palette.
	* @param {boolean[][]} modules
	* @param {number} size
	* @param {number} x
	* @param {number} y
	* @return {keyof palette}
	*/
	var mkCode = function(modules, size, x, y) {
		return mkCodePixel(modules, size, x, y) + mkCodePixel(modules, size, x, y + 1);
	};
	exports.render = function(qrData, options, cb) {
		const size = qrData.modules.size;
		const data = qrData.modules.data;
		const inverse = !!(options && options.inverse);
		const lineSetup = options && options.inverse ? lineSetupInverse : lineSetupNormal;
		const palette = createPalette(lineSetup, inverse ? foregroundBlack : foregroundWhite, inverse ? foregroundWhite : foregroundBlack);
		const newLine = "\x1B[0m\n" + lineSetup;
		let output = lineSetup;
		for (let y = -1; y < size + 1; y += 2) {
			for (let x = -1; x < size; x++) output += palette[mkCode(data, size, x, y)];
			output += palette[mkCode(data, size, size, y)] + newLine;
		}
		output += reset;
		if (typeof cb === "function") cb(null, output);
		return output;
	};
}));
// node_modules/qrcode/lib/renderer/terminal.js
var require_terminal = /* @__PURE__ */ __commonJSMin(((exports) => {
	var big = require_terminal$1();
	var small = require_terminal_small();
	exports.render = function(qrData, options, cb) {
		if (options && options.small) return small.render(qrData, options, cb);
		return big.render(qrData, options, cb);
	};
}));
// node_modules/qrcode/lib/renderer/svg-tag.js
var require_svg_tag = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Utils = require_utils();
	function getColorAttrib(color, attrib) {
		const alpha = color.a / 255;
		const str = attrib + "=\"" + color.hex + "\"";
		return alpha < 1 ? str + " " + attrib + "-opacity=\"" + alpha.toFixed(2).slice(1) + "\"" : str;
	}
	function svgCmd(cmd, x, y) {
		let str = cmd + x;
		if (typeof y !== "undefined") str += " " + y;
		return str;
	}
	function qrToPath(data, size, margin) {
		let path = "";
		let moveBy = 0;
		let newRow = false;
		let lineLength = 0;
		for (let i = 0; i < data.length; i++) {
			const col = Math.floor(i % size);
			const row = Math.floor(i / size);
			if (!col && !newRow) newRow = true;
			if (data[i]) {
				lineLength++;
				if (!(i > 0 && col > 0 && data[i - 1])) {
					path += newRow ? svgCmd("M", col + margin, .5 + row + margin) : svgCmd("m", moveBy, 0);
					moveBy = 0;
					newRow = false;
				}
				if (!(col + 1 < size && data[i + 1])) {
					path += svgCmd("h", lineLength);
					lineLength = 0;
				}
			} else moveBy++;
		}
		return path;
	}
	exports.render = function render(qrData, options, cb) {
		const opts = Utils.getOptions(options);
		const size = qrData.modules.size;
		const data = qrData.modules.data;
		const qrcodesize = size + opts.margin * 2;
		const bg = !opts.color.light.a ? "" : "<path " + getColorAttrib(opts.color.light, "fill") + " d=\"M0 0h" + qrcodesize + "v" + qrcodesize + "H0z\"/>";
		const path = "<path " + getColorAttrib(opts.color.dark, "stroke") + " d=\"" + qrToPath(data, size, opts.margin) + "\"/>";
		const viewBox = "viewBox=\"0 0 " + qrcodesize + " " + qrcodesize + "\"";
		const svgTag = "<svg xmlns=\"http://www.w3.org/2000/svg\" " + (!opts.width ? "" : "width=\"" + opts.width + "\" height=\"" + opts.width + "\" ") + viewBox + " shape-rendering=\"crispEdges\">" + bg + path + "</svg>\n";
		if (typeof cb === "function") cb(null, svgTag);
		return svgTag;
	};
}));
// node_modules/qrcode/lib/renderer/svg.js
var require_svg = /* @__PURE__ */ __commonJSMin(((exports) => {
	exports.render = require_svg_tag().render;
	exports.renderToFile = function renderToFile(path, qrData, options, cb) {
		if (typeof cb === "undefined") {
			cb = options;
			options = void 0;
		}
		const fs = require_builtin_esm_external_require_fs();
		const xmlStr = "<?xml version=\"1.0\" encoding=\"utf-8\"?><!DOCTYPE svg PUBLIC \"-//W3C//DTD SVG 1.1//EN\" \"http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd\">" + exports.render(qrData, options);
		fs.writeFile(path, xmlStr, cb);
	};
}));
// node_modules/qrcode/lib/renderer/canvas.js
var require_canvas = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Utils = require_utils();
	function clearCanvas(ctx, canvas, size) {
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		if (!canvas.style) canvas.style = {};
		canvas.height = size;
		canvas.width = size;
		canvas.style.height = size + "px";
		canvas.style.width = size + "px";
	}
	function getCanvasElement() {
		try {
			return document.createElement("canvas");
		} catch (e) {
			throw new Error("You need to specify a canvas element");
		}
	}
	exports.render = function render(qrData, canvas, options) {
		let opts = options;
		let canvasEl = canvas;
		if (typeof opts === "undefined" && (!canvas || !canvas.getContext)) {
			opts = canvas;
			canvas = void 0;
		}
		if (!canvas) canvasEl = getCanvasElement();
		opts = Utils.getOptions(opts);
		const size = Utils.getImageWidth(qrData.modules.size, opts);
		const ctx = canvasEl.getContext("2d");
		const image = ctx.createImageData(size, size);
		Utils.qrToImageData(image.data, qrData, opts);
		clearCanvas(ctx, canvasEl, size);
		ctx.putImageData(image, 0, 0);
		return canvasEl;
	};
	exports.renderToDataURL = function renderToDataURL(qrData, canvas, options) {
		let opts = options;
		if (typeof opts === "undefined" && (!canvas || !canvas.getContext)) {
			opts = canvas;
			canvas = void 0;
		}
		if (!opts) opts = {};
		const canvasEl = exports.render(qrData, canvas, opts);
		const type = opts.type || "image/png";
		const rendererOpts = opts.rendererOpts || {};
		return canvasEl.toDataURL(type, rendererOpts.quality);
	};
}));
// node_modules/qrcode/lib/browser.js
var require_browser = /* @__PURE__ */ __commonJSMin(((exports) => {
	var canPromise = require_can_promise();
	var QRCode = require_qrcode();
	var CanvasRenderer = require_canvas();
	var SvgRenderer = require_svg_tag();
	function renderCanvas(renderFunc, canvas, text, opts, cb) {
		const args = [].slice.call(arguments, 1);
		const argsNum = args.length;
		const isLastArgCb = typeof args[argsNum - 1] === "function";
		if (!isLastArgCb && !canPromise()) throw new Error("Callback required as last argument");
		if (isLastArgCb) {
			if (argsNum < 2) throw new Error("Too few arguments provided");
			if (argsNum === 2) {
				cb = text;
				text = canvas;
				canvas = opts = void 0;
			} else if (argsNum === 3) {
				if (canvas.getContext && typeof cb === "undefined") {
					cb = opts;
					opts = void 0;
				} else {
					cb = opts;
					opts = text;
					text = canvas;
					canvas = void 0;
				}
			}
		} else {
			if (argsNum < 1) throw new Error("Too few arguments provided");
			if (argsNum === 1) {
				text = canvas;
				canvas = opts = void 0;
			} else if (argsNum === 2 && !canvas.getContext) {
				opts = text;
				text = canvas;
				canvas = void 0;
			}
			return new Promise(function(resolve, reject) {
				try {
					resolve(renderFunc(QRCode.create(text, opts), canvas, opts));
				} catch (e) {
					reject(e);
				}
			});
		}
		try {
			const data = QRCode.create(text, opts);
			cb(null, renderFunc(data, canvas, opts));
		} catch (e) {
			cb(e);
		}
	}
	exports.create = QRCode.create;
	exports.toCanvas = renderCanvas.bind(null, CanvasRenderer.render);
	exports.toDataURL = renderCanvas.bind(null, CanvasRenderer.renderToDataURL);
	exports.toString = renderCanvas.bind(null, function(data, _, opts) {
		return SvgRenderer.render(data, opts);
	});
}));
// node_modules/qrcode/lib/server.js
var require_server = /* @__PURE__ */ __commonJSMin(((exports) => {
	var canPromise = require_can_promise();
	var QRCode = require_qrcode();
	require_png();
	var Utf8Renderer = require_utf8();
	var TerminalRenderer = require_terminal();
	var SvgRenderer = require_svg();
	function checkParams(text, opts, cb) {
		if (typeof text === "undefined") throw new Error("String required as first argument");
		if (typeof cb === "undefined") {
			cb = opts;
			opts = {};
		}
		if (typeof cb !== "function") {
			if (!canPromise()) throw new Error("Callback required as last argument");
			else {
				opts = cb || {};
				cb = null;
			}
		}
		return {
			opts,
			cb
		};
	}
	function getStringRendererFromType(type) {
		switch (type) {
			case "svg": return SvgRenderer;
			case "terminal": return TerminalRenderer;
			default: return Utf8Renderer;
		}
	}
	function render(renderFunc, text, params) {
		if (!params.cb) return new Promise(function(resolve, reject) {
			try {
				return renderFunc(QRCode.create(text, params.opts), params.opts, function(err, data) {
					return err ? reject(err) : resolve(data);
				});
			} catch (e) {
				reject(e);
			}
		});
		try {
			return renderFunc(QRCode.create(text, params.opts), params.opts, params.cb);
		} catch (e) {
			params.cb(e);
		}
	}
	exports.create = QRCode.create;
	exports.toCanvas = require_browser().toCanvas;
	exports.toString = function toString(text, opts, cb) {
		const params = checkParams(text, opts, cb);
		return render(getStringRendererFromType(params.opts ? params.opts.type : void 0).render, text, params);
	};
}));
// src/lib/crypto.ts
var import_lib = /* @__PURE__ */ __toESM((/* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_server();
})))(), 1);
var BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function normalizeE164Phone(rawPhone) {
	const trimmed = String(rawPhone || "").trim();
	if (!trimmed) return "";
	const digits = trimmed.replace(/\D/g, "");
	if (!digits) return "";
	if (trimmed.startsWith("+")) return `+${digits}`;
	if (digits.startsWith("0")) return `+66${digits.slice(1)}`;
	return `+${digits}`;
}
function validateMobilePhone(rawPhone) {
	const e164 = normalizeE164Phone(rawPhone);
	if (!e164) return {
		valid: false,
		e164: "",
		reason: "Phone number is required"
	};
	const digits = e164.slice(1);
	if (digits.length < 8 || digits.length > 15) return {
		valid: false,
		e164,
		reason: "Invalid phone number length"
	};
	const tail = digits.startsWith("66") ? digits.slice(2) : digits.slice(-7);
	if (/^(\d)\1+$/.test(tail)) return {
		valid: false,
		e164,
		reason: "Please enter a real mobile phone number"
	};
	if (digits.startsWith("66")) {
		const local = digits.slice(2);
		if (!/^[689]\d{8}$/.test(local)) return {
			valid: false,
			e164,
			reason: "Thai mobile numbers must be 10 digits starting with 06, 08, or 09"
		};
	}
	return {
		valid: true,
		e164
	};
}
function hashOtpCode(code, salt) {
	return crypto.createHash("sha256").update(`${salt}:${code}`).digest("hex");
}
function generateOtpRef() {
	const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
	let out = "";
	for (let i = 0; i < 4; i++) out += chars[crypto.randomInt(0, 32)];
	return out;
}
function generateSixDigitOtp() {
	return String(crypto.randomInt(1e5, 1e6));
}
function randomHex(bytes = 16) {
	return crypto.randomBytes(bytes).toString("hex");
}
function hashPassword(password) {
	const salt = crypto.randomBytes(16).toString("hex");
	return `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}
function verifyPassword(password, storedHash) {
	if (!storedHash) return false;
	if (storedHash.includes(":")) {
		const [salt, key] = storedHash.split(":");
		if (!salt || !key) return false;
		const derived = crypto.scryptSync(password, salt, 64);
		const keyBuf = Buffer.from(key, "hex");
		return keyBuf.length === derived.length && crypto.timingSafeEqual(keyBuf, derived);
	}
	const sha = crypto.createHash("sha256").update(password).digest();
	const storedBuf = Buffer.from(storedHash, "hex");
	return storedBuf.length === sha.length && crypto.timingSafeEqual(storedBuf, sha);
}
function timingSafeHexEqual(aHex, bHex) {
	const a = Buffer.from(aHex, "hex");
	const b = Buffer.from(bHex, "hex");
	return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function base32Encode(buffer) {
	let bits = 0;
	let value = 0;
	let output = "";
	for (let i = 0; i < buffer.length; i++) {
		value = value << 8 | buffer[i];
		bits += 8;
		while (bits >= 5) {
			output += BASE32_ALPHABET[value >>> bits - 5 & 31];
			bits -= 5;
		}
	}
	if (bits > 0) output += BASE32_ALPHABET[value << 5 - bits & 31];
	return output;
}
function base32Decode(str) {
	const cleaned = String(str || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
	let bits = 0;
	let value = 0;
	const bytes = [];
	for (let i = 0; i < cleaned.length; i++) {
		const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
		if (idx === -1) continue;
		value = value << 5 | idx;
		bits += 5;
		if (bits >= 8) {
			bytes.push(value >>> bits - 8 & 255);
			bits -= 8;
		}
	}
	return Buffer.from(bytes);
}
function generateTotpSecret() {
	return base32Encode(crypto.randomBytes(20));
}
function formatSecretKey(secret) {
	return String(secret || "").replace(/(.{4})/g, "$1 ").trim();
}
function generateTotpCode(secret, stepOffset = 0, period = 30, nowMs = Date.now()) {
	const key = base32Decode(secret);
	const counter = Math.floor(nowMs / 1e3 / period) + stepOffset;
	const counterBuf = Buffer.alloc(8);
	counterBuf.writeUInt32BE(Math.floor(counter / 4294967296), 0);
	counterBuf.writeUInt32BE(counter >>> 0, 4);
	const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
	const offset = hmac[hmac.length - 1] & 15;
	const binary = (hmac[offset] & 127) << 24 | (hmac[offset + 1] & 255) << 16 | (hmac[offset + 2] & 255) << 8 | hmac[offset + 3] & 255;
	return String(binary % 1e6).padStart(6, "0");
}
function verifyTotpCode(secret, token, window = 1) {
	const cleaned = String(token || "").replace(/\D/g, "");
	if (cleaned.length !== 6 || !secret) return false;
	const tokenBuf = Buffer.from(cleaned, "utf8");
	for (let offset = -window; offset <= window; offset++) {
		const expected = generateTotpCode(secret, offset);
		const expectedBuf = Buffer.from(expected, "utf8");
		if (crypto.timingSafeEqual(tokenBuf, expectedBuf)) return true;
	}
	return false;
}
// src/lib/default-lessons.ts
var DEFAULT_PRACTICE_LESSONS = [
	{
		id: "lesson-1",
		en: {
			title: "Lesson 1: Analytical Number Series & General Ability",
			subtitle: "General Ability • 10 Questions",
			summaryTitle: "Core Concept: Patterns, Ratios, Speed & Logic",
			summaryText: "When numbers grow steadily without sudden jumps, check first- and second-level differences or multiply-and-add patterns. For word problems, convert units consistently before solving speed, percentage, work-rate, or set equations.",
			questions: [
				{
					q: "Find the next number in the sequence: 4, 9, 19, 39, 79, ___",
					options: [
						"119",
						"149",
						"159",
						"169"
					],
					answer: 2,
					explanation: "Each term doubles the previous term and adds 1: (4×2)+1 = 9, (9×2)+1 = 19, (19×2)+1 = 39, (39×2)+1 = 79, so (79×2)+1 = 159."
				},
				{
					q: "A training vehicle travels 120 km in 1 hour 30 minutes. What is its average speed in km/h?",
					options: [
						"75 km/h",
						"80 km/h",
						"85 km/h",
						"90 km/h"
					],
					answer: 1,
					explanation: "1 hour 30 minutes = 1.5 hours. Average speed = 120 km ÷ 1.5 hours = 80 km/h."
				},
				{
					q: "A training backpack originally costs 2,400 THB and is discounted by 15%. What is the sale price?",
					options: [
						"1,960 THB",
						"2,040 THB",
						"2,100 THB",
						"2,160 THB"
					],
					answer: 1,
					explanation: "15% of 2,400 = 360 THB. Sale price = 2,400 − 360 = 2,040 THB."
				},
				{
					q: "A cadet platoon has two squads in a ratio of 5 : 3. If there are 40 cadets in total, how many are in the smaller squad?",
					options: [
						"12",
						"15",
						"18",
						"25"
					],
					answer: 1,
					explanation: "Total parts = 5 + 3 = 8. Smaller squad = (3 ÷ 8) × 40 = 15 cadets."
				},
				{
					q: "Find the next number in the sequence: 3, 6, 11, 18, 27, ___",
					options: [
						"34",
						"36",
						"38",
						"40"
					],
					answer: 2,
					explanation: "The differences between consecutive terms increase by 2 each step: +3, +5, +7, +9, +11. So 27 + 11 = 38."
				},
				{
					q: "If 3x + 7 = 28, what is the value of 2x − 4?",
					options: [
						"10",
						"12",
						"14",
						"16"
					],
					answer: 0,
					explanation: "3x = 28 − 7 = 21, so x = 7. Substituting into 2x − 4 gives 2(7) − 4 = 10."
				},
				{
					q: "Cadet A can complete a report in 6 hours, and Cadet B can complete it in 3 hours. Working together, how long will they take?",
					options: [
						"1.5 hours",
						"2 hours",
						"2.5 hours",
						"3 hours"
					],
					answer: 1,
					explanation: "Combined rate = 1/6 + 1/3 = 3/6 = 1/2 report per hour, so together they take 2 hours."
				},
				{
					q: "Exam applicants increased from 500 last year to 625 this year. What is the percentage increase?",
					options: [
						"15%",
						"20%",
						"25%",
						"30%"
					],
					answer: 2,
					explanation: "% Change = [(625 − 500) ÷ 500] × 100 = (125 ÷ 500) × 100 = 25%."
				},
				{
					q: "Five fitness test scores are 72, 78, 84, 86, and 80. What is the arithmetic mean?",
					options: [
						"78",
						"80",
						"82",
						"84"
					],
					answer: 1,
					explanation: "Sum = 72 + 78 + 84 + 86 + 80 = 400. Mean = 400 ÷ 5 = 80."
				},
				{
					q: "Out of 50 cadets, 30 passed Swimming, 28 passed Running, and 10 passed both. How many passed neither?",
					options: [
						"2",
						"4",
						"8",
						"12"
					],
					answer: 0,
					explanation: "Passed at least one = 30 + 28 − 10 = 48. Therefore, passed neither = 50 − 48 = 2."
				}
			]
		},
		th: {
			title: "บทที่ 1: อนุกรมตัวเลขและความสามารถทั่วไป",
			subtitle: "ความสามารถทั่วไป • 10 ข้อ",
			summaryTitle: "หลักสำคัญ: อนุกรม อัตราส่วน ความเร็ว และตรรกะ",
			summaryText: "เมื่อตัวเลขเพิ่มขึ้นอย่างสม่ำเสมอให้หาผลต่างชั้นที่ 1–2 หรือรูปแบบคูณแล้วบวก ส่วนโจทย์ปัญหาให้แปลงหน่วยให้ตรงกันก่อนคำนวณความเร็ว ร้อยละ อัตราการทำงาน หรือโจทย์เซต",
			questions: [
				{
					q: "จงหาตัวเลขถัดไปในอนุกรม: 4, 9, 19, 39, 79, ___",
					options: [
						"119",
						"149",
						"159",
						"169"
					],
					answer: 2,
					explanation: "แต่ละพจน์เกิดจากการนำพจน์ก่อนหน้าคูณ 2 แล้วบวก 1: (4×2)+1 = 9, (9×2)+1 = 19, (19×2)+1 = 39, (39×2)+1 = 79 ดังนั้น (79×2)+1 = 159"
				},
				{
					q: "รถฝึกภาคสนามแล่นได้ระยะทาง 120 กิโลเมตร ในเวลา 1 ชั่วโมง 30 นาที ความเร็วเฉลี่ยของรถคันนี้คือกี่กิโลเมตรต่อชั่วโมง?",
					options: [
						"75 กม./ชม.",
						"80 กม./ชม.",
						"85 กม./ชม.",
						"90 กม./ชม."
					],
					answer: 1,
					explanation: "1 ชั่วโมง 30 นาที = 1.5 ชั่วโมง ดังนั้น ความเร็วเฉลี่ย = 120 กม. ÷ 1.5 ชม. = 80 กม./ชม."
				},
				{
					q: "เป้สนามราคาปกติ 2,400 บาท ลดราคา 15% จะต้องจ่ายเงินกี่บาท?",
					options: [
						"1,960 บาท",
						"2,040 บาท",
						"2,100 บาท",
						"2,160 บาท"
					],
					answer: 1,
					explanation: "ส่วนลด 15% ของ 2,400 = 360 บาท ราคาหลังหักส่วนลด = 2,400 − 360 = 2,040 บาท"
				},
				{
					q: "หมวดนักเรียนเตรียมทหารแบ่งเป็นสองหมู่ในอัตราส่วน 5 : 3 หากมีนักเรียนทั้งหมด 40 คน หมู่เล็กมีกี่คน?",
					options: [
						"12 คน",
						"15 คน",
						"18 คน",
						"25 คน"
					],
					answer: 1,
					explanation: "อัตราส่วนรวม = 5 + 3 = 8 ส่วน หมู่เล็ก = (3 ÷ 8) × 40 = 15 คน"
				},
				{
					q: "จงหาตัวเลขถัดไปในอนุกรม: 3, 6, 11, 18, 27, ___",
					options: [
						"34",
						"36",
						"38",
						"40"
					],
					answer: 2,
					explanation: "ผลต่างระหว่างพจน์ติดกันเพิ่มขึ้นทีละ 2 คือ +3, +5, +7, +9, +11 ดังนั้น 27 + 11 = 38"
				},
				{
					q: "ถ้า 3x + 7 = 28 แล้วค่าของ 2x − 4 เท่ากับข้อใด?",
					options: [
						"10",
						"12",
						"14",
						"16"
					],
					answer: 0,
					explanation: "3x = 28 − 7 = 21 จะได้ x = 7 นำไปแทนค่าใน 2x − 4 = 2(7) − 4 = 10"
				},
				{
					q: "นักเรียน ก ทำรายงานเสร็จใน 6 ชั่วโมง นักเรียน ข ทำเสร็จใน 3 ชั่วโมง หากช่วยกันทำจะเสร็จในกี่ชั่วโมง?",
					options: [
						"1.5 ชั่วโมง",
						"2 ชั่วโมง",
						"2.5 ชั่วโมง",
						"3 ชั่วโมง"
					],
					answer: 1,
					explanation: "อัตรารวมต่อชั่วโมง = 1/6 + 1/3 = 3/6 = 1/2 งาน/ชม. ดังนั้นช่วยกันทำจะใช้เวลา 2 ชั่วโมง"
				},
				{
					q: "จำนวนผู้สมัครสอบเพิ่มขึ้นจาก 500 คน ในปีก่อน เป็น 625 คน ในปีนี้ คิดเป็นเพิ่มขึ้นกี่เปอร์เซ็นต์?",
					options: [
						"15%",
						"20%",
						"25%",
						"30%"
					],
					answer: 2,
					explanation: "ร้อยละที่เพิ่มขึ้น = [(625 − 500) ÷ 500] × 100 = (125 ÷ 500) × 100 = 25%"
				},
				{
					q: "คะแนนทดสอบสมรรถภาพ 5 ครั้ง คือ 72, 78, 84, 86 และ 80 คะแนนเฉลี่ยคือข้อใด?",
					options: [
						"78",
						"80",
						"82",
						"84"
					],
					answer: 1,
					explanation: "ผลรวม = 72 + 78 + 84 + 86 + 80 = 400 ค่าเฉลี่ย = 400 ÷ 5 = 80"
				},
				{
					q: "จากผู้เข้าสอบ 50 คน สอบผ่านว่ายน้ำ 30 คน สอบผ่านวิ่ง 28 คน และผ่านทั้งสองอย่าง 10 คน จะมีคนที่ไม่ผ่านทั้งสองอย่างกี่คน?",
					options: [
						"2 คน",
						"4 คน",
						"8 คน",
						"12 คน"
					],
					answer: 0,
					explanation: "ผู้ที่ผ่านอย่างน้อยหนึ่งอย่าง = 30 + 28 − 10 = 48 คน ดังนั้นไม่ผ่านทั้งสองอย่าง = 50 − 48 = 2 คน"
				}
			]
		}
	},
	{
		id: "lesson-2",
		en: {
			title: "Lesson 2: Physics & Mechanics Fundamentals",
			subtitle: "Physics • 10 Questions",
			summaryTitle: "Core Concept: Kinematics, Forces, Energy, Electricity & Fluids",
			summaryText: "Master high-weight Armed Forces Prep Cadet physics concepts: uniform acceleration equations (SUVAT), Newton's laws, work-energy theorem, hydrostatic pressure, Ohm's law, projectile motion, and wave speed.",
			questions: [
				{
					q: "A car accelerates uniformly from rest at 3 m/s² for 4 seconds. What is its final velocity?",
					options: [
						"6 m/s",
						"9 m/s",
						"12 m/s",
						"16 m/s"
					],
					answer: 2,
					explanation: "Using v = u + at: v = 0 + (3)(4) = 12 m/s."
				},
				{
					q: "An object of mass 5 kg is pushed with a net force of 20 N on a frictionless surface. What is its acceleration?",
					options: [
						"2 m/s²",
						"4 m/s²",
						"5 m/s²",
						"10 m/s²"
					],
					answer: 1,
					explanation: "By Newton's Second Law (F = ma): a = F ÷ m = 20 ÷ 5 = 4 m/s²."
				},
				{
					q: "What is the kinetic energy of a 2 kg ball moving at a speed of 6 m/s?",
					options: [
						"12 J",
						"18 J",
						"24 J",
						"36 J"
					],
					answer: 3,
					explanation: "Ek = ½mv² = ½(2)(6²) = 36 Joules."
				},
				{
					q: "A ball is thrown straight upward with an initial speed of 20 m/s (use g = 10 m/s²). What is its maximum height?",
					options: [
						"10 m",
						"15 m",
						"20 m",
						"40 m"
					],
					answer: 2,
					explanation: "At maximum height v = 0. Using v² = u² − 2gH: 0 = 400 − 20H, so H = 20 m."
				},
				{
					q: "A constant horizontal force of 15 N moves a crate 8 m in the direction of the force. How much work is done?",
					options: [
						"60 J",
						"90 J",
						"120 J",
						"150 J"
					],
					answer: 2,
					explanation: "Work W = F·s = 15 × 8 = 120 Joules."
				},
				{
					q: "A resistor of 6 Ω is connected across a 12 V battery. What is the electric current flowing through it?",
					options: [
						"0.5 A",
						"2 A",
						"6 A",
						"18 A"
					],
					answer: 1,
					explanation: "By Ohm's Law (V = IR): I = V ÷ R = 12 ÷ 6 = 2 Amperes."
				},
				{
					q: "Two 4 Ω resistors are connected in parallel. What is their equivalent resistance?",
					options: [
						"1 Ω",
						"2 Ω",
						"4 Ω",
						"8 Ω"
					],
					answer: 1,
					explanation: "For identical resistors in parallel: Req = R ÷ n = 4 ÷ 2 = 2 Ω."
				},
				{
					q: "A sound wave has a frequency of 500 Hz and a wavelength of 0.68 m. What is its speed?",
					options: [
						"340 m/s",
						"300 m/s",
						"250 m/s",
						"170 m/s"
					],
					answer: 0,
					explanation: "Using v = fλ: v = 500 × 0.68 = 340 m/s."
				},
				{
					q: "What is the gauge pressure at a depth of 5 m below the surface of freshwater (ρ = 1,000 kg/m³, g = 10 m/s²)?",
					options: [
						"5,000 Pa",
						"10,000 Pa",
						"50,000 Pa",
						"100,000 Pa"
					],
					answer: 2,
					explanation: "Hydrostatic gauge pressure P = ρgh = 1,000 × 10 × 5 = 50,000 Pa (50 kPa)."
				},
				{
					q: "A machine lifts a 10 kg box vertically by 4 m in 2 seconds (use g = 10 m/s²). What is its average power output?",
					options: [
						"100 W",
						"200 W",
						"400 W",
						"800 W"
					],
					answer: 1,
					explanation: "Work W = mgh = 10 × 10 × 4 = 400 J. Power P = W ÷ t = 400 ÷ 2 = 200 Watts."
				}
			]
		},
		th: {
			title: "บทที่ 2: ฟิสิกส์และกลศาสตร์พื้นฐาน",
			subtitle: "ฟิสิกส์ • 10 ข้อ",
			summaryTitle: "หลักสำคัญ: การเคลื่อนที่ แรง พลังงาน ไฟฟ้า และของไหล",
			summaryText: "ทบทวนสูตรฟิสิกส์ที่ออกสอบเตรียมทหารเป็นประจำ ได้แก่ สมการการเคลื่อนที่ความเร่งคงที่ กฎนิวตัน งาน-พลังงาน ความดันของไหล กฎของโอห์ม คลื่น และกำลัง",
			questions: [
				{
					q: "รถยนต์เริ่มเคลื่อนที่จากหยุดนิ่งด้วยความเร่งคงที่ 3 m/s² เป็นเวลา 4 วินาที ความเร็วปลายเท่ากับเท่าใด?",
					options: [
						"6 m/s",
						"9 m/s",
						"12 m/s",
						"16 m/s"
					],
					answer: 2,
					explanation: "จากสูตร v = u + at จะได้ v = 0 + (3)(4) = 12 m/s"
				},
				{
					q: "ออกแรงลัพธ์ 20 N ผลักวัตถุมวล 5 kg บนพื้นไร้ความเสียดทาน วัตถุจะมีความเร่งเท่าใด?",
					options: [
						"2 m/s²",
						"4 m/s²",
						"5 m/s²",
						"10 m/s²"
					],
					answer: 1,
					explanation: "จากกฎข้อที่ 2 ของนิวตัน F = ma จะได้ a = F ÷ m = 20 ÷ 5 = 4 m/s²"
				},
				{
					q: "ลูกบอลมวล 2 kg เคลื่อนที่ด้วยอัตราเร็ว 6 m/s จะมีพลังงานจลน์เท่าใด?",
					options: [
						"12 J",
						"18 J",
						"24 J",
						"36 J"
					],
					answer: 3,
					explanation: "จากสูตร Ek = ½mv² จะได้ Ek = ½(2)(6²) = 36 จูล"
				},
				{
					q: "โยนลูกบอลขึ้นในแนวดิ่งด้วยความเร็วต้น 20 m/s (กำหนด g = 10 m/s²) ลูกบอลจะขึ้นไปได้สูงสุดกี่เมตร?",
					options: [
						"10 m",
						"15 m",
						"20 m",
						"40 m"
					],
					answer: 2,
					explanation: "ที่จุดสูงสุด v = 0 ใช้สูตร v² = u² − 2gH จะได้ 0 = 400 − 20H ดังนั้น H = 20 เมตร"
				},
				{
					q: "ออกแรงคงที่ 15 N ในแนวระดับผลักกล่องให้เคลื่อนที่ไปตามแนวแรงได้ระยะทาง 8 m เกิดงานเท่าใด?",
					options: [
						"60 J",
						"90 J",
						"120 J",
						"150 J"
					],
					answer: 2,
					explanation: "จากสูตรงาน W = F·s จะได้ W = 15 × 8 = 120 จูล"
				},
				{
					q: "นำตัวต้านทาน 6 Ω ต่อคร่อมแบตเตอรี่ 12 V จะมีกระแสไฟฟ้าไหลผ่านกี่แอมแปร์?",
					options: [
						"0.5 A",
						"2 A",
						"6 A",
						"18 A"
					],
					answer: 1,
					explanation: "จากกฎของโอห์ม V = IR จะได้ I = V ÷ R = 12 ÷ 6 = 2 แอมแปร์"
				},
				{
					q: "นำตัวต้านทานขนาด 4 Ω จำนวน 2 ตัว มาต่อแบบขนาน จะได้ความต้านทานรวมเท่าใด?",
					options: [
						"1 Ω",
						"2 Ω",
						"4 Ω",
						"8 Ω"
					],
					answer: 1,
					explanation: "ตัวต้านทานเท่ากันต่อขนาน ใช้ Req = R ÷ n = 4 ÷ 2 = 2 Ω"
				},
				{
					q: "คลื่นเสียงมีความถี่ 500 Hz และความยาวคลื่น 0.68 m อัตราเร็วของเสียงเท่ากับเท่าใด?",
					options: [
						"340 m/s",
						"300 m/s",
						"250 m/s",
						"170 m/s"
					],
					answer: 0,
					explanation: "จากสูตร v = fλ จะได้ v = 500 × 0.68 = 340 m/s"
				},
				{
					q: "จงหาความดันเกจที่ความลึก 5 m ใต้ผิวน้ำจืด (กำหนด ρ = 1,000 kg/m³, g = 10 m/s²)",
					options: [
						"5,000 Pa",
						"10,000 Pa",
						"50,000 Pa",
						"100,000 Pa"
					],
					answer: 2,
					explanation: "จากสูตรความดันของไหล P = ρgh = 1,000 × 10 × 5 = 50,000 Pa (50 kPa)"
				},
				{
					q: "เครื่องจักรยกกล่องมวล 10 kg ขึ้นในแนวดิ่งสูง 4 m ภายในเวลา 2 วินาที (g = 10 m/s²) มีกำลังเฉลี่ยกี่วัตต์?",
					options: [
						"100 W",
						"200 W",
						"400 W",
						"800 W"
					],
					answer: 1,
					explanation: "งาน W = mgh = 10 × 10 × 4 = 400 J ดังนั้นกำลัง P = W ÷ t = 400 ÷ 2 = 200 วัตต์"
				}
			]
		}
	},
	{
		id: "lesson-3",
		en: {
			title: "Lesson 3: English Grammar & Usage",
			subtitle: "English • 10 Questions",
			summaryTitle: "Core Concept: Conditionals, Tenses, Agreement & Usage",
			summaryText: "Uniformed service English exams heavily test If-Clauses (Types 1–3), tense sequencing, subject-verb agreement ('Each of', 'Neither...nor'), passive voice, gerunds, vocabulary, and polite conversation.",
			questions: [
				{
					q: "If I ___ the commanding officer, I would improve the training schedule immediately.",
					options: [
						"am",
						"was",
						"were",
						"have been"
					],
					answer: 2,
					explanation: "If-Clause Type 2 (unreal present) uses 'were' for all subjects in formal exam English: 'If I were..., I would + V.inf'."
				},
				{
					q: "Each of the cadets ___ required to complete the 1,000-meter run before Friday.",
					options: [
						"are",
						"is",
						"were",
						"have"
					],
					answer: 1,
					explanation: "'Each of + plural noun' takes a singular verb ('is'), because the head subject is 'Each'."
				},
				{
					q: "By the time the rescue unit arrived, the civilians ___ to higher ground.",
					options: [
						"move",
						"have moved",
						"had moved",
						"will move"
					],
					answer: 2,
					explanation: "An action completed before another past action ('arrived') requires Past Perfect ('had + V.3')."
				},
				{
					q: "The official exam results ___ announced on the website tomorrow morning.",
					options: [
						"will",
						"will be",
						"are being",
						"have been"
					],
					answer: 1,
					explanation: "Future Passive Voice uses 'will be + V.3' because the results receive the action of being announced."
				},
				{
					q: "She is responsible ___ coordinating the morning physical drill.",
					options: [
						"at",
						"with",
						"for",
						"on"
					],
					answer: 2,
					explanation: "The correct adjective-preposition collocation is 'responsible for + noun / V-ing'."
				},
				{
					q: "If the patrol had arrived five minutes earlier, they ___ the suspect.",
					options: [
						"caught",
						"will catch",
						"would catch",
						"would have caught"
					],
					answer: 3,
					explanation: "If-Clause Type 3 (unreal past) follows: If + Past Perfect (had + V.3), Subject + would have + V.3."
				},
				{
					q: "The candidates look forward to ___ their academy uniforms.",
					options: [
						"wear",
						"wearing",
						"wore",
						"worn"
					],
					answer: 1,
					explanation: "In 'look forward to', 'to' is a preposition, so it must be followed by a gerund (V-ing): 'wearing'."
				},
				{
					q: "Neither the squad leader nor the trainees ___ late for inspection yesterday.",
					options: [
						"is",
						"was",
						"were",
						"has been"
					],
					answer: 2,
					explanation: "With 'Neither...nor', the verb agrees with the nearer subject ('the trainees' — plural) and 'yesterday' requires past tense ('were')."
				},
				{
					q: "The officer gave a very 'concise' briefing before the operation. What is the closest meaning of 'concise'?",
					options: [
						"brief and clear",
						"lengthy and detailed",
						"confusing",
						"delayed"
					],
					answer: 0,
					explanation: "'Concise' means expressing much in few words — brief, clear, and to the point."
				},
				{
					q: "A: 'Would you mind turning down the radio?' — B: '___'",
					options: [
						"Yes, please do.",
						"Not at all. I'll lower it right now.",
						"Never mind, it's broken.",
						"You're welcome."
					],
					answer: 1,
					explanation: "Replying 'Not at all' to 'Would you mind...?' means 'I don't mind at all — I am happy to do it.'"
				}
			]
		},
		th: {
			title: "บทที่ 3: ไวยากรณ์และการใช้ภาษาอังกฤษ",
			subtitle: "ภาษาอังกฤษ • 10 ข้อ",
			summaryTitle: "หลักสำคัญ: If-Clause, Tenses, Subject-Verb Agreement และบทสนทนา",
			summaryText: "ข้อสอบภาษาอังกฤษเตรียมทหารออกเรื่อง If-Clause, การเรียง Tense, Passive Voice, ความสอดคล้องของประธาน-กริยา, Gerund, คำศัพท์ และบทสนทนาที่สุภาพเป็นประจำทุกปี",
			questions: [
				{
					q: "If I ___ the commanding officer, I would improve the training schedule immediately.",
					options: [
						"am",
						"was",
						"were",
						"have been"
					],
					answer: 2,
					explanation: "ประโยคเงื่อนไขแบบที่ 2 (If-Clause Type 2 สมมติขัดกับความจริงในปัจจุบัน) ใช้ 'were' กับประธานทุกตัว: If + S + were, S + would + V.inf"
				},
				{
					q: "Each of the cadets ___ required to complete the 1,000-meter run before Friday.",
					options: [
						"are",
						"is",
						"were",
						"have"
					],
					answer: 1,
					explanation: "โครงสร้าง 'Each of + นามพหูพจน์' ถือว่าประธานหลักคือ 'Each' จึงต้องใช้กริยาเอกพจน์คือ 'is'"
				},
				{
					q: "By the time the rescue unit arrived, the civilians ___ to higher ground.",
					options: [
						"move",
						"have moved",
						"had moved",
						"will move"
					],
					answer: 2,
					explanation: "เหตุการณ์ที่เกิดขึ้นและเสร็จสิ้นก่อนอีกเหตุการณ์หนึ่งในอดีต ('arrived') ต้องใช้ Past Perfect (had + V.3) จึงตอบ 'had moved'"
				},
				{
					q: "The official exam results ___ announced on the website tomorrow morning.",
					options: [
						"will",
						"will be",
						"are being",
						"have been"
					],
					answer: 1,
					explanation: "ผลสอบถูกประกาศในอนาคต (tomorrow morning) จึงต้องใช้ Future Passive Voice คือ 'will be + V.3'"
				},
				{
					q: "She is responsible ___ coordinating the morning physical drill.",
					options: [
						"at",
						"with",
						"for",
						"on"
					],
					answer: 2,
					explanation: "สำนวนคำบุพบทที่ถูกต้องคือ 'responsible for + คำนาม / V-ing' แปลว่ารับผิดชอบต่อ..."
				},
				{
					q: "If the patrol had arrived five minutes earlier, they ___ the suspect.",
					options: [
						"caught",
						"will catch",
						"would catch",
						"would have caught"
					],
					answer: 3,
					explanation: "If-Clause Type 3 (สมมติตรงข้ามกับอดีต) ใช้โครงสร้าง If + had + V.3, S + would have + V.3"
				},
				{
					q: "The candidates look forward to ___ their academy uniforms.",
					options: [
						"wear",
						"wearing",
						"wore",
						"worn"
					],
					answer: 1,
					explanation: "สำนวน 'look forward to' คำว่า to เป็นคำบุพบท จึงต้องตามด้วย V-ing (Gerund) คือ 'wearing'"
				},
				{
					q: "Neither the squad leader nor the trainees ___ late for inspection yesterday.",
					options: [
						"is",
						"was",
						"were",
						"has been"
					],
					answer: 2,
					explanation: "โครงสร้าง 'Neither...nor' กริยาผันตามประธานตัวหลัง ('the trainees' พหูพจน์) และมีคำว่า yesterday จึงใช้อดีตพหูพจน์ 'were'"
				},
				{
					q: "The officer gave a very 'concise' briefing before the operation. คำว่า 'concise' มีความหมายใกล้เคียงข้อใดที่สุด?",
					options: [
						"brief and clear (กระชับและชัดเจน)",
						"lengthy and detailed (ยืดยาว)",
						"confusing (สับสน)",
						"delayed (ล่าช้า)"
					],
					answer: 0,
					explanation: "'concise' แปลว่า กระชับ ได้ใจความ ชัดเจน ซึ่งตรงกับ 'brief and clear'"
				},
				{
					q: "A: 'Would you mind turning down the radio?' — B: '___'",
					options: [
						"Yes, please do.",
						"Not at all. I'll lower it right now.",
						"Never mind, it's broken.",
						"You're welcome."
					],
					answer: 1,
					explanation: "คำถาม 'Would you mind...?' แปลว่า 'คุณจะรังเกียจไหมถ้า...' หากยินดีทำให้ ต้องตอบปฏิเสธความรังเกียจว่า 'Not at all' (ไม่รังเกียจเลย)"
				}
			]
		}
	},
	{
		id: "lesson-4",
		en: {
			title: "Lesson 4: Thai Language & IT Essentials",
			subtitle: "Thai & IT • 10 Questions",
			summaryTitle: "Core Concept: Formal Thai Usage, Computing & Cybersecurity",
			summaryText: "Master high-frequency IT exam topics (network protocols, cybersecurity threats, hardware memory, Excel formulas, PDPA) alongside formal Thai idioms and polite vocabulary.",
			questions: [
				{
					q: "Which protocol secures web traffic between a browser and server using TLS/SSL encryption?",
					options: [
						"HTTP",
						"FTP",
						"HTTPS",
						"Telnet"
					],
					answer: 2,
					explanation: "HTTPS (Hypertext Transfer Protocol Secure) encrypts HTTP traffic over TLS/SSL to protect data in transit."
				},
				{
					q: "Which type of cyberattack tricks users into revealing passwords through fraudulent emails or fake login pages?",
					options: [
						"DDoS",
						"Phishing",
						"Defragmentation",
						"Overclocking"
					],
					answer: 1,
					explanation: "Phishing uses social engineering via deceptive emails, SMS, or lookalike websites to steal credentials or sensitive data."
				},
				{
					q: "In Microsoft Excel, which function calculates the arithmetic mean of cells A1 through A10?",
					options: [
						"=SUM(A1:A10)",
						"=COUNT(A1:A10)",
						"=AVERAGE(A1:A10)",
						"=MEDIAN(A1:A10)"
					],
					answer: 2,
					explanation: "=AVERAGE(A1:A10) returns the arithmetic mean of all numeric values in the specified range."
				},
				{
					q: "Why does enabling Two-Factor Authentication (2FA) significantly improve account security?",
					options: [
						"It makes passwords shorter",
						"It requires a second verification factor in addition to the password",
						"It disables HTTPS encryption",
						"It shares your password across devices"
					],
					answer: 1,
					explanation: "2FA protects accounts even if a password is leaked, because an attacker still lacks the second factor (such as an OTP code)."
				},
				{
					q: "What is the primary role of DNS (Domain Name System) on the Internet?",
					options: [
						"Translating domain names into IP addresses",
						"Scanning files for viruses",
						"Compressing PDF documents",
						"Cooling the computer CPU"
					],
					answer: 0,
					explanation: "DNS acts like the Internet's phonebook, translating human-readable domain names (e.g., astrebar.com) into numeric IP addresses."
				},
				{
					q: "Which type of computer memory is volatile and loses its data when power is turned off?",
					options: [
						"SSD",
						"ROM",
						"RAM",
						"USB Flash Drive"
					],
					answer: 2,
					explanation: "RAM (Random Access Memory) is volatile working memory; its contents are cleared once power is lost."
				},
				{
					q: "In Windows, which keyboard shortcut copies selected text or files to the clipboard?",
					options: [
						"Ctrl + C",
						"Ctrl + V",
						"Ctrl + X",
						"Ctrl + Z"
					],
					answer: 0,
					explanation: "Ctrl + C copies, Ctrl + V pastes, Ctrl + X cuts, and Ctrl + Z undoes the previous action."
				},
				{
					q: "What does the Thai idiom 'น้ำขึ้นให้รีบตัก' (Make hay while the sun shines) advise?",
					options: [
						"Wait until the last minute to start",
						"Seize a good opportunity promptly when it arises",
						"Avoid taking any risks",
						"Save water during droughts only"
					],
					answer: 1,
					explanation: "'น้ำขึ้นให้รีบตัก' means taking prompt advantage of a favorable opportunity before it passes."
				},
				{
					q: "In formal Thai vocabulary (คำสุภาพ), what is the polite term for 'ปลาช่อน' (snakehead fish)?",
					options: [
						"ปลาใบไม้",
						"ปลายาว",
						"ปลาหาง",
						"ปลาสีขาว"
					],
					answer: 2,
					explanation: "In classical Thai polite usage tested frequently in civil service exams, 'ปลาหาง' is the polite term for 'ปลาช่อน' (while 'ปลาใบไม้' is for ปลาสลิด)."
				},
				{
					q: "Under Thailand's PDPA (Personal Data Protection Act), what is generally required before collecting a citizen's personal data?",
					options: [
						"Posting it on social media first",
						"Charging a processing fee",
						"No legal basis is needed",
						"Clear consent or a valid lawful basis"
					],
					answer: 3,
					explanation: "PDPA requires data controllers to obtain explicit consent or rely on a legally recognized lawful basis (such as legal obligation or public interest)."
				}
			]
		},
		th: {
			title: "บทที่ 4: ภาษาไทยและเทคโนโลยีสารสนเทศ",
			subtitle: "ภาษาไทยและเทคโนโลยี • 10 ข้อ",
			summaryTitle: "หลักสำคัญ: การใช้ภาษาไทย คำสุภาพ และพื้นฐานไอที-ความปลอดภัยไซเบอร์",
			summaryText: "รวมแนวข้อสอบที่ออกบ่อยทั้งด้านเทคโนโลยีสารสนเทศ (โปรโตคอลเครือข่าย ภัยไซเบอร์ หน่วยความจำ Excel และกฎหมาย PDPA) และภาษาไทย (สำนวนและคำสุภาพ)",
			questions: [
				{
					q: "โปรโตคอลใดที่ใช้เข้ารหัสการรับส่งข้อมูลบนเว็บไซต์ผ่าน TLS/SSL เพื่อความปลอดภัย?",
					options: [
						"HTTP",
						"FTP",
						"HTTPS",
						"Telnet"
					],
					answer: 2,
					explanation: "HTTPS (Hypertext Transfer Protocol Secure) เข้ารหัสข้อมูลระหว่างเบราว์เซอร์และเซิร์ฟเวอร์ด้วย TLS/SSL"
				},
				{
					q: "ภัยคุกคามไซเบอร์รูปแบบใดที่หลอกลวงผู้ใช้ผ่านอีเมลหรือเว็บไซต์ปลอมเพื่อให้กรอกรหัสผ่าน?",
					options: [
						"DDoS",
						"Phishing",
						"Defragmentation",
						"Overclocking"
					],
					answer: 1,
					explanation: "Phishing คือการหลอกลวงทางวิศวกรรมสังคมผ่านอีเมล ข้อความ หรือหน้าล็อกอินปลอม เพื่อขโมยข้อมูลสำคัญและรหัสผ่าน"
				},
				{
					q: "ในโปรแกรม Microsoft Excel ฟังก์ชันใดใช้หาค่าเฉลี่ยเลขคณิตของช่วงเซลล์ A1 ถึง A10?",
					options: [
						"=SUM(A1:A10)",
						"=COUNT(A1:A10)",
						"=AVERAGE(A1:A10)",
						"=MEDIAN(A1:A10)"
					],
					answer: 2,
					explanation: "=AVERAGE(A1:A10) ใช้คำนวณค่าเฉลี่ยเลขคณิตของตัวเลขทั้งหมดในช่วงเซลล์ที่กำหนด"
				},
				{
					q: "การเปิดใช้งานการยืนยันตัวตนสองชั้น (2FA) ช่วยเพิ่มความปลอดภัยให้บัญชีผู้ใช้ได้อย่างไร?",
					options: [
						"ช่วยให้ตั้งรหัสผ่านได้สั้นลง",
						"ต้องใช้หลักฐานยืนยันตัวตนชั้นที่สองเพิ่มเติมนอกเหนือจากรหัสผ่าน",
						"ช่วยปิดการเข้ารหัส HTTPS",
						"ช่วยแชร์รหัสผ่านให้อุปกรณ์อื่นอัตโนมัติ"
					],
					answer: 1,
					explanation: "2FA ช่วยป้องกันบัญชีแม้รหัสผ่านจะรั่วไหล เพราะผู้ไม่หวังดียังต้องผ่านการยืนยันตัวตนอีกชั้น เช่น รหัส OTP 6 หลัก"
				},
				{
					q: "ระบบ DNS (Domain Name System) ในเครือข่ายอินเทอร์เน็ตทำหน้าที่หลักอย่างไร?",
					options: [
						"แปลงชื่อโดเมนเว็บไซต์ให้เป็นหมายเลข IP Address",
						"สแกนไวรัสในไฟล์เอกสาร",
						"บีบอัดขนาดไฟล์ PDF",
						"ระบายความร้อนให้หน่วยประมวลผล (CPU)"
					],
					answer: 0,
					explanation: "DNS ทำหน้าที่คล้ายสมุดโทรศัพท์ของอินเทอร์เน็ต คอยแปลงชื่อโดเมนที่มนุษย์จำง่ายให้เป็นหมายเลข IP Address"
				},
				{
					q: "หน่วยความจำชนิดใดเป็นหน่วยความจำชั่วคราวที่ข้อมูลจะหายไปเมื่อปิดเครื่องคอมพิวเตอร์?",
					options: [
						"SSD",
						"ROM",
						"RAM",
						"แฟลชไดรฟ์ (USB Flash Drive)"
					],
					answer: 2,
					explanation: "RAM (Random Access Memory) เป็นหน่วยความจำชั่วคราว (Volatile Memory) ข้อมูลจะถูกล้างเมื่อไม่มีกระแสไฟฟ้าเลี้ยง"
				},
				{
					q: "ในระบบปฏิบัติการ Windows ปุ่มลัดใดใช้สำหรับ 'คัดลอก' (Copy) ข้อความหรือไฟล์ที่เลือกไว้?",
					options: [
						"Ctrl + C",
						"Ctrl + V",
						"Ctrl + X",
						"Ctrl + Z"
					],
					answer: 0,
					explanation: "Ctrl + C = คัดลอก (Copy), Ctrl + V = วาง (Paste), Ctrl + X = ตัด (Cut), Ctrl + Z = ย้อนกลับ (Undo)"
				},
				{
					q: "สำนวนไทย 'น้ำขึ้นให้รีบตัก' มีความหมายตรงกับข้อใดมากที่สุด?",
					options: [
						"รอจนนาทีสุดท้ายค่อยลงมือทำ",
						"เมื่อมีโอกาสดีเข้ามาควรรีบคว้าและลงมือทำทันที",
						"หลีกเลี่ยงการทำงานทุกชนิดที่มีความเสี่ยง",
						"ประหยัดน้ำเฉพาะในช่วงฤดูแล้ง"
					],
					answer: 1,
					explanation: "'น้ำขึ้นให้รีบตัก' หมายถึง เมื่อมีโอกาสดีหรือจังหวะเหมาะเข้ามา ควรรีบฉวยโอกาสทำให้เกิดประโยชน์ก่อนจะสายเกินไป"
				},
				{
					q: "คำสุภาพของคำว่า 'ปลาช่อน' ตามหลักภาษาไทยคือข้อใด?",
					options: [
						"ปลาใบไม้",
						"ปลายาว",
						"ปลาหาง",
						"ปลาสีขาว"
					],
					answer: 2,
					explanation: "คำสุภาพที่ออกสอบราชการบ่อย: ปลาช่อน = ปลาหาง, ปลาสลิด = ปลาใบไม้, ปลาร้า = ปลามัจฉะ"
				},
				{
					q: "ตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA) ก่อนเก็บรวบรวมหรือใช้ข้อมูลส่วนบุคคลของประชาชน โดยหลักทั่วไปต้องดำเนินการอย่างไร?",
					options: [
						"โพสต์ประกาศลงโซเชียลมีเดียก่อน",
						"เรียกเก็บค่าธรรมเนียมจากเจ้าของข้อมูล",
						"เก็บและเผยแพร่ได้ทันทีโดยไม่ต้องขออนุญาต",
						"ต้องได้รับความยินยอมอย่างชัดเจนหรือมีฐานทางกฎหมายรองรับ"
					],
					answer: 3,
					explanation: "กฎหมาย PDPA กำหนดให้ผู้ควบคุมข้อมูลส่วนบุคคลต้องขอความยินยอมจากเจ้าของข้อมูลอย่างชัดแจ้ง หรืออาศัยฐานทางกฎหมายที่กำหนดไว้"
				}
			]
		}
	}
];
// src/lib/api-app.ts
var VALID_SERVICE_BRANCHES = /* @__PURE__ */ new Set([
	"",
	"army",
	"navy",
	"airforce",
	"police"
]);
function normalizeServiceBranch(val) {
	const v = String(val || "").trim().toLowerCase();
	return VALID_SERVICE_BRANCHES.has(v) ? v : "";
}
function defaultStudyProgress() {
	return {
		completedMocks: {},
		bookmarkedMocks: [],
		checklistByBranch: {},
		focusSessions: [],
		mistakes: [],
		quizStats: {
			totalAnswered: 0,
			totalCorrect: 0
		},
		studyDates: [],
		examDates: {}
	};
}
function normalizeStudyProgress(raw) {
	const base = defaultStudyProgress();
	if (!raw || typeof raw !== "object") return base;
	const r = raw;
	const qs = r.quizStats && typeof r.quizStats === "object" ? r.quizStats : {};
	return {
		completedMocks: r.completedMocks && typeof r.completedMocks === "object" && !Array.isArray(r.completedMocks) ? r.completedMocks : {},
		bookmarkedMocks: Array.isArray(r.bookmarkedMocks) ? [...new Set(r.bookmarkedMocks.map(String))] : [],
		checklistByBranch: r.checklistByBranch && typeof r.checklistByBranch === "object" && !Array.isArray(r.checklistByBranch) ? r.checklistByBranch : {},
		focusSessions: Array.isArray(r.focusSessions) ? r.focusSessions.slice(0, 200) : [],
		mistakes: Array.isArray(r.mistakes) ? r.mistakes.slice(0, 200) : [],
		quizStats: {
			totalAnswered: Math.max(0, Number(qs.totalAnswered) || 0),
			totalCorrect: Math.max(0, Number(qs.totalCorrect) || 0)
		},
		studyDates: Array.isArray(r.studyDates) ? [...new Set(r.studyDates.map(String))].sort().slice(-365) : [],
		examDates: r.examDates && typeof r.examDates === "object" && !Array.isArray(r.examDates) ? r.examDates : {}
	};
}
function buildPublicUser(u) {
	let prefs = {
		examReminders: true,
		timerChime: true,
		autoSave: true
	};
	try {
		if (u.preferences) prefs = {
			...prefs,
			...JSON.parse(u.preferences)
		};
	} catch {}
	return {
		id: u.id,
		discord_id: u.discord_id || "",
		email: u.email,
		full_name: u.full_name,
		avatar_url: u.avatar_url || "",
		phone_number: u.phone_number || "",
		phone_verified: Boolean(u.phone_verified && u.phone_number),
		role: u.role || "student",
		service_branch: normalizeServiceBranch(u.service_branch),
		branch_onboarded: Boolean(u.branch_onboarded),
		two_factor_enabled: Boolean(u.two_factor_enabled && u.two_factor_secret),
		language: u.language || "en",
		theme: u.theme || "system",
		preferences: prefs
	};
}
async function findUser(db, email, discordId) {
	const cleanEmail = String(email || "").trim().toLowerCase();
	const cleanDiscord = String(discordId || "").trim();
	if (!cleanEmail && !cleanDiscord) return null;
	return await db.prepare(`SELECT * FROM users
       WHERE (discord_id IS NOT NULL AND discord_id != '' AND discord_id = ?)
          OR (email IS NOT NULL AND lower(email) = ?)
       LIMIT 1`).bind(cleanDiscord || "__none__", cleanEmail || "__none__").first() || null;
}
async function putChallenge(db, otpKey, kind, payload, expiresAt, cooldownUntil = 0) {
	await db.prepare(`INSERT INTO otp_challenges (otp_key, kind, payload_json, expires_at, cooldown_until)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(otp_key) DO UPDATE SET
         kind = excluded.kind,
         payload_json = excluded.payload_json,
         expires_at = excluded.expires_at,
         cooldown_until = excluded.cooldown_until`).bind(otpKey, kind, JSON.stringify(payload), expiresAt, cooldownUntil).run();
}
async function getChallenge(db, otpKey) {
	const row = await db.prepare("SELECT otp_key, kind, payload_json, expires_at, cooldown_until FROM otp_challenges WHERE otp_key = ?").bind(otpKey).first();
	if (!row) return null;
	return {
		...row,
		payload: JSON.parse(row.payload_json)
	};
}
async function deleteChallenge(db, otpKey) {
	await db.prepare("DELETE FROM otp_challenges WHERE otp_key = ?").bind(otpKey).run();
}
async function sendDiscordDm(env, discordId, title, description, code, refCode) {
	const botToken = env.DISCORD_OTP_BOT_TOKEN || env.DISCORD_BOT_TOKEN || "";
	if (!botToken) throw new Error("Discord OTP bot token is not configured");
	const dmChanRes = await fetch("https://discord.com/api/v10/users/@me/channels", {
		method: "POST",
		headers: {
			Authorization: `Bot ${botToken}`,
			"Content-Type": "application/json"
		},
		body: JSON.stringify({ recipient_id: String(discordId) })
	});
	if (!dmChanRes.ok) {
		const errText = await dmChanRes.text();
		const err = /* @__PURE__ */ new Error(`Discord DM channel error (${dmChanRes.status}): ${errText}`);
		if (errText.includes("50007") || dmChanRes.status === 403) err.code = "DISCORD_DM_CLOSED";
		throw err;
	}
	const dmChannel = await dmChanRes.json();
	const msgRes = await fetch(`https://discord.com/api/v10/channels/${dmChannel.id}/messages`, {
		method: "POST",
		headers: {
			Authorization: `Bot ${botToken}`,
			"Content-Type": "application/json"
		},
		body: JSON.stringify({ embeds: [{
			title,
			description,
			color: 0xeab308,
			fields: [{
				name: "Verification Code",
				value: `**\`${code}\`**`,
				inline: true
			}, {
				name: "Reference",
				value: `\`${refCode}\``,
				inline: true
			}],
			footer: { text: "Astrebar Security • Expires in 5 minutes" },
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		}] })
	});
	if (!msgRes.ok) {
		const errText = await msgRes.text();
		const err = /* @__PURE__ */ new Error(`Discord DM send error (${msgRes.status}): ${errText}`);
		if (errText.includes("50007") || msgRes.status === 403) err.code = "DISCORD_DM_CLOSED";
		throw err;
	}
	return {
		channel: "discord_dm",
		deliveryMode: "discord_dm",
		destination: "Discord DM"
	};
}
async function sendResendEmail(env, toEmail, subject, html) {
	if (!env.RESEND_API_KEY) return {
		channel: "email",
		deliveryMode: "dev",
		destination: toEmail
	};
	const fromAddr = env.SMTP_FROM || "Astrebar <onboarding@resend.dev>";
	const res = await fetch("https://api.resend.com/emails", {
		method: "POST",
		headers: {
			Authorization: `Bearer ${env.RESEND_API_KEY}`,
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			from: fromAddr,
			to: [toEmail],
			subject,
			html
		})
	});
	if (!res.ok) {
		const txt = await res.text();
		throw new Error(`Resend API error (${res.status}): ${txt}`);
	}
	return {
		channel: "email",
		deliveryMode: "email",
		destination: toEmail
	};
}
async function assignDiscordAutoRole(env, userId, reason) {
	if (!env.DISCORD_BOT_TOKEN || !env.DISCORD_GUILD_ID || !env.DISCORD_AUTO_ROLE_ID || !userId) return;
	await fetch(`https://discord.com/api/v10/guilds/${env.DISCORD_GUILD_ID}/members/${userId}/roles/${env.DISCORD_AUTO_ROLE_ID}`, {
		method: "PUT",
		headers: {
			Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
			"X-Audit-Log-Reason": encodeURIComponent(reason)
		}
	}).catch(() => {});
}
async function loadPracticeLessons(db) {
	const { results } = await db.prepare("SELECT id, data_json FROM practice_lessons ORDER BY sort_order ASC, created_at ASC").all();
	if (!results || results.length === 0) return DEFAULT_PRACTICE_LESSONS;
	return results.map((r) => JSON.parse(r.data_json));
}
function createApiApp(env) {
	const app = new Hono().basePath("/api");
	app.get("/health", async (c) => {
		let dbConnected = false;
		try {
			await env.DB.prepare("SELECT 1").first();
			dbConnected = true;
		} catch {}
		return c.json({
			ok: true,
			dbConnected,
			runtime: "cloudflare-workers",
			timestamp: Date.now()
		});
	});
	app.post("/auth/register", async (c) => {
		try {
			const { fullName, email, password } = await c.req.json();
			const cleanEmail = String(email || "").trim().toLowerCase();
			if (!cleanEmail || !password) return c.json({
				success: false,
				message: "Email and password are required"
			}, 400);
			if (await findUser(env.DB, cleanEmail)) return c.json({
				success: false,
				message: "Email already in use"
			}, 400);
			const name = String(fullName || "").trim() || cleanEmail.split("@")[0];
			const pwHash = hashPassword(String(password));
			const defaultPrefs = JSON.stringify({
				examReminders: true,
				timerChime: true,
				autoSave: true
			});
			const res = await env.DB.prepare(`INSERT INTO users (email, password_hash, full_name, language, theme, preferences)
         VALUES (?, ?, ?, 'en', 'system', ?)`).bind(cleanEmail, pwHash, name, defaultPrefs).run();
			const created = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(res.meta.last_row_id).first();
			return c.json({
				success: true,
				user: created ? buildPublicUser(created) : null
			});
		} catch (err) {
			console.error("Register error:", err);
			return c.json({
				success: false,
				message: "Server error"
			}, 500);
		}
	});
	app.post("/auth/login", async (c) => {
		try {
			const { email, password } = await c.req.json();
			const user = await findUser(env.DB, String(email || "").trim().toLowerCase());
			if (!user || !user.password_hash || !verifyPassword(String(password || ""), user.password_hash)) return c.json({
				success: false,
				message: "Invalid email or password"
			}, 401);
			const publicUser = buildPublicUser(user);
			if (user.two_factor_enabled && user.two_factor_secret) {
				const challengeToken = randomHex(24);
				await putChallenge(env.DB, `2fa_login:${challengeToken}`, "2fa_login", {
					userPayload: publicUser,
					secret: user.two_factor_secret
				}, Date.now() + 3e5);
				return c.json({
					success: true,
					requires_2fa: true,
					challenge_token: challengeToken,
					email: user.email
				});
			}
			await env.DB.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").bind(user.id).run();
			return c.json({
				success: true,
				user: publicUser
			});
		} catch (err) {
			console.error("Login error:", err);
			return c.json({
				success: false,
				message: "Server error"
			}, 500);
		}
	});
	app.post("/auth/2fa/verify-login", async (c) => {
		try {
			const { challenge_token, code } = await c.req.json();
			if (!challenge_token || !code) return c.json({
				success: false,
				message: "Verification code is required"
			}, 400);
			const key = `2fa_login:${challenge_token}`;
			const ch = await getChallenge(env.DB, key);
			if (!ch || Date.now() > ch.expires_at) {
				await deleteChallenge(env.DB, key);
				return c.json({
					success: false,
					message: "Verification session expired. Please sign in again."
				}, 401);
			}
			if (!verifyTotpCode(ch.payload.secret, code, 1)) return c.json({
				success: false,
				message: "Invalid 6-digit code. Check your authenticator app and try again."
			}, 401);
			await deleteChallenge(env.DB, key);
			if (ch.payload.userPayload?.id) await env.DB.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").bind(ch.payload.userPayload.id).run().catch(() => {});
			return c.json({
				success: true,
				user: ch.payload.userPayload
			});
		} catch (err) {
			console.error("2FA login verify error:", err);
			return c.json({
				success: false,
				message: "Server error verifying 2FA code"
			}, 500);
		}
	});
	app.post("/auth/discord", async (c) => {
		try {
			const { discord_id, email, full_name, avatar_url } = await c.req.json();
			if (!discord_id && !email) return c.json({
				success: false,
				message: "Discord ID or email is required"
			}, 400);
			let user = await findUser(env.DB, email, discord_id);
			if (user) {
				await env.DB.prepare(`UPDATE users
           SET discord_id = COALESCE(?, discord_id),
               avatar_url = COALESCE(?, avatar_url),
               full_name = COALESCE(?, full_name),
               last_login_at = datetime('now')
           WHERE id = ?`).bind(discord_id || null, avatar_url || null, full_name || null, user.id).run();
				user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(user.id).first() || user;
			} else {
				const defaultPrefs = JSON.stringify({
					examReminders: true,
					timerChime: true,
					autoSave: true
				});
				const res = await env.DB.prepare(`INSERT INTO users (discord_id, email, full_name, avatar_url, language, theme, preferences)
           VALUES (?, ?, ?, ?, 'en', 'system', ?)`).bind(discord_id || null, String(email || `${discord_id}@discord.gg`).toLowerCase(), full_name || "Discord Cadet", avatar_url || "", defaultPrefs).run();
				user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(res.meta.last_row_id).first();
			}
			if (!user) return c.json({
				success: false,
				message: "Failed to resolve user"
			}, 500);
			const publicUser = buildPublicUser(user);
			if (user.two_factor_enabled && user.two_factor_secret) {
				const challengeToken = randomHex(24);
				await putChallenge(env.DB, `2fa_login:${challengeToken}`, "2fa_login", {
					userPayload: publicUser,
					secret: user.two_factor_secret
				}, Date.now() + 3e5);
				return c.json({
					success: true,
					requires_2fa: true,
					challenge_token: challengeToken,
					email: user.email
				});
			}
			return c.json({
				success: true,
				user: publicUser
			});
		} catch (err) {
			console.error("Discord auth error:", err);
			return c.json({
				success: false,
				message: "Server error during Discord authentication"
			}, 500);
		}
	});
	app.post("/auth/discord/token", async (c) => {
		try {
			const { code, redirect_uri } = await c.req.json();
			if (!code) return c.json({
				success: false,
				message: "Authorization code is required"
			}, 400);
			const clientId = env.DISCORD_CLIENT_ID || "";
			const clientSecret = env.DISCORD_CLIENT_SECRET || "";
			if (!clientId || !clientSecret) return c.json({
				success: false,
				message: "Discord OAuth2 is not configured on this Worker"
			}, 500);
			const origin = new URL(c.req.url).origin;
			const tokenParams = new URLSearchParams({
				client_id: clientId,
				client_secret: clientSecret,
				grant_type: "authorization_code",
				code: String(code),
				redirect_uri: redirect_uri || `${origin}/`
			});
			const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: tokenParams.toString()
			});
			if (!tokenRes.ok) return c.json({
				success: false,
				message: "Discord token exchange failed"
			}, 400);
			const tokenData = await tokenRes.json();
			const userRes = await fetch("https://discord.com/api/users/@me", { headers: { Authorization: `Bearer ${tokenData.access_token}` } });
			if (!userRes.ok) return c.json({
				success: false,
				message: "Failed to fetch Discord user profile"
			}, 400);
			const profile = await userRes.json();
			let guildJoined = false;
			if (env.DISCORD_BOT_TOKEN && env.DISCORD_GUILD_ID && profile.id && tokenData.access_token) try {
				const joinBody = { access_token: tokenData.access_token };
				if (env.DISCORD_AUTO_ROLE_ID) joinBody.roles = [env.DISCORD_AUTO_ROLE_ID];
				const joinRes = await fetch(`https://discord.com/api/v10/guilds/${env.DISCORD_GUILD_ID}/members/${profile.id}`, {
					method: "PUT",
					headers: {
						Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
						"Content-Type": "application/json"
					},
					body: JSON.stringify(joinBody)
				});
				if (joinRes.status === 201 || joinRes.status === 204) {
					guildJoined = true;
					if (joinRes.status === 204 && env.DISCORD_AUTO_ROLE_ID) await assignDiscordAutoRole(env, profile.id, "Auto-role via Astrebar Discord sign-in");
				}
			} catch {}
			const avatarUrl = profile.avatar ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png` : `https://cdn.discordapp.com/embed/avatars/${parseInt(profile.discriminator || "0", 10) % 5}.png`;
			const resolvedEmail = (profile.email || `${profile.username}@discord.gg`).toLowerCase();
			const displayName = profile.global_name || profile.username;
			let user = await findUser(env.DB, resolvedEmail, profile.id);
			if (user) {
				await env.DB.prepare(`UPDATE users SET discord_id = ?, avatar_url = COALESCE(?, avatar_url), full_name = COALESCE(?, full_name), last_login_at = datetime('now') WHERE id = ?`).bind(profile.id, avatarUrl, displayName, user.id).run();
				user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(user.id).first() || user;
			} else {
				const defaultPrefs = JSON.stringify({
					examReminders: true,
					timerChime: true,
					autoSave: true
				});
				const res = await env.DB.prepare(`INSERT INTO users (discord_id, email, full_name, avatar_url, language, theme, preferences)
           VALUES (?, ?, ?, ?, 'en', 'system', ?)`).bind(profile.id, resolvedEmail, displayName, avatarUrl, defaultPrefs).run();
				user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(res.meta.last_row_id).first();
			}
			if (!user) return c.json({
				success: false,
				message: "Failed to create Discord user"
			}, 500);
			const publicUser = buildPublicUser(user);
			if (user.two_factor_enabled && user.two_factor_secret) {
				const challengeToken = randomHex(24);
				await putChallenge(env.DB, `2fa_login:${challengeToken}`, "2fa_login", {
					userPayload: publicUser,
					secret: user.two_factor_secret
				}, Date.now() + 3e5);
				return c.json({
					success: true,
					requires_2fa: true,
					challenge_token: challengeToken,
					email: user.email,
					guild_joined: guildJoined
				});
			}
			return c.json({
				success: true,
				user: publicUser,
				guild_joined: guildJoined
			});
		} catch (err) {
			console.error("Discord token error:", err);
			return c.json({
				success: false,
				message: "Server error during Discord OAuth2"
			}, 500);
		}
	});
	app.post("/user/phone/send-otp", async (c) => {
		try {
			const { email, discord_id, phone_number } = await c.req.json();
			const cleanEmail = String(email || "").trim().toLowerCase();
			if (!cleanEmail && !discord_id) return c.json({
				success: false,
				message: "Email or Discord ID is required"
			}, 400);
			const validation = validateMobilePhone(phone_number);
			if (!validation.valid) return c.json({
				success: false,
				code: "INVALID_PHONE",
				message: validation.reason
			}, 400);
			const account = await findUser(env.DB, cleanEmail, discord_id);
			const resolvedEmail = (account?.email || cleanEmail || "").trim().toLowerCase();
			const resolvedDiscordId = String(account?.discord_id || discord_id || "").trim();
			const otpKey = `phone:${resolvedEmail || `discord:${resolvedDiscordId}`}`;
			const now = Date.now();
			const existing = await getChallenge(env.DB, otpKey);
			if (existing && existing.cooldown_until > now) {
				const waitSec = Math.ceil((existing.cooldown_until - now) / 1e3);
				return c.json({
					success: false,
					code: "COOLDOWN",
					retry_after: waitSec,
					message: `Please wait ${waitSec}s before requesting another OTP`
				}, 429);
			}
			const otpCode = generateSixDigitOtp();
			const salt = randomHex(12);
			const refCode = generateOtpRef();
			const displayPhone = String(phone_number || "").trim() || validation.e164;
			let delivery;
			const hasRealEmail = Boolean(resolvedEmail && !resolvedEmail.endsWith("@discord.gg"));
			if (resolvedDiscordId && (env.DISCORD_OTP_BOT_TOKEN || env.DISCORD_BOT_TOKEN)) try {
				delivery = await sendDiscordDm(env, resolvedDiscordId, "Astrebar Phone Verification", `Confirm changing your phone number to **${displayPhone}**.`, otpCode, refCode);
			} catch (err) {
				if (err.code === "DISCORD_DM_CLOSED" && hasRealEmail) delivery = await sendResendEmail(env, resolvedEmail, `Astrebar Verification Code: ${otpCode} (Ref: ${refCode})`, `<p>Your Astrebar phone verification code for <strong>${displayPhone}</strong> is <strong>${otpCode}</strong> (Ref: ${refCode}). Expires in 5 minutes.</p>`);
				else throw err;
			}
			else delivery = await sendResendEmail(env, resolvedEmail, `Astrebar Verification Code: ${otpCode} (Ref: ${refCode})`, `<p>Your Astrebar phone verification code for <strong>${displayPhone}</strong> is <strong>${otpCode}</strong> (Ref: ${refCode}). Expires in 5 minutes.</p>`);
			await putChallenge(env.DB, otpKey, "phone", {
				salt,
				codeHash: hashOtpCode(otpCode, salt),
				refCode,
				phoneE164: validation.e164,
				displayPhone,
				attempts: 0
			}, now + 3e5, now + 6e4);
			const payload = {
				success: true,
				phone_e164: validation.e164,
				ref_code: refCode,
				expires_in: 300,
				cooldown: 60,
				delivery_channel: delivery.channel,
				delivery_mode: delivery.deliveryMode,
				destination: delivery.destination
			};
			if (delivery.deliveryMode === "dev") payload.dev_otp = otpCode;
			return c.json(payload);
		} catch (err) {
			if (err?.code === "DISCORD_DM_CLOSED") return c.json({
				success: false,
				code: "DISCORD_DM_CLOSED",
				message: "Could not send Discord DM. Please allow direct messages from server members in Discord."
			}, 400);
			return c.json({
				success: false,
				message: "Failed to send OTP"
			}, 500);
		}
	});
	app.post("/user/phone/verify-otp", async (c) => {
		try {
			const { email, discord_id, phone_number, code } = await c.req.json();
			const cleanEmail = String(email || "").trim().toLowerCase();
			const cleanedCode = String(code || "").replace(/\D/g, "");
			if (!cleanEmail && !discord_id || cleanedCode.length !== 6) return c.json({
				success: false,
				code: "INVALID_CODE",
				message: "Please enter a valid 6-digit OTP"
			}, 400);
			const existingAcc = await findUser(env.DB, cleanEmail, discord_id);
			const resolvedEmail = (existingAcc?.email || cleanEmail || "").trim().toLowerCase();
			const resolvedDiscordId = String(existingAcc?.discord_id || discord_id || "").trim();
			const otpKey = `phone:${resolvedEmail || `discord:${resolvedDiscordId}`}`;
			const ch = await getChallenge(env.DB, otpKey);
			if (!ch || Date.now() > ch.expires_at) {
				await deleteChallenge(env.DB, otpKey);
				return c.json({
					success: false,
					code: "EXPIRED",
					message: "OTP expired. Please request a new code."
				}, 400);
			}
			const targetE164 = normalizeE164Phone(phone_number);
			if (targetE164 && targetE164 !== ch.payload.phoneE164) return c.json({
				success: false,
				code: "PHONE_MISMATCH",
				message: "Phone number changed. Please send a new OTP."
			}, 400);
			if (!timingSafeHexEqual(hashOtpCode(cleanedCode, ch.payload.salt), ch.payload.codeHash)) {
				const attempts = ch.payload.attempts + 1;
				if (attempts >= 5) {
					await deleteChallenge(env.DB, otpKey);
					return c.json({
						success: false,
						code: "EXPIRED",
						message: "Too many failed attempts. Please request a new OTP."
					}, 400);
				}
				await putChallenge(env.DB, otpKey, "phone", {
					...ch.payload,
					attempts
				}, ch.expires_at, ch.cooldown_until);
				return c.json({
					success: false,
					code: "INVALID_CODE",
					remaining_attempts: 5 - attempts,
					message: "Invalid 6-digit OTP code"
				}, 400);
			}
			const verifiedPhone = String(phone_number || "").trim() || ch.payload.displayPhone;
			await deleteChallenge(env.DB, otpKey);
			if (existingAcc) await env.DB.prepare("UPDATE users SET phone_number = ?, phone_verified = 1 WHERE id = ?").bind(verifiedPhone, existingAcc.id).run();
			const updated = await findUser(env.DB, resolvedEmail, resolvedDiscordId);
			return c.json({
				success: true,
				phone_number: verifiedPhone,
				phone_verified: true,
				user: updated ? buildPublicUser(updated) : null
			});
		} catch (err) {
			console.error("Verify phone OTP error:", err);
			return c.json({
				success: false,
				message: "Server error verifying OTP"
			}, 500);
		}
	});
	app.post("/user/profile", async (c) => {
		try {
			const { email, discord_id, full_name, phone_number, avatar_url, service_branch, branch_onboarded } = await c.req.json();
			const cleanEmail = String(email || "").trim().toLowerCase();
			const cleanDiscordId = String(discord_id || "").trim();
			const existingAccount = await findUser(env.DB, cleanEmail, cleanDiscordId);
			if (!existingAccount) return c.json({
				success: false,
				message: "User not found"
			}, 404);
			let nextPhone = existingAccount.phone_number || "";
			let nextPhoneVerified = existingAccount.phone_verified;
			if (phone_number !== void 0) {
				const trimmed = String(phone_number || "").trim();
				if (!trimmed) {
					nextPhone = "";
					nextPhoneVerified = 0;
				} else {
					if (!(Boolean(existingAccount.phone_verified) && normalizeE164Phone(trimmed) === normalizeE164Phone(existingAccount.phone_number || ""))) return c.json({
						success: false,
						code: "PHONE_OTP_REQUIRED",
						message: "Please verify your new phone number with OTP before saving."
					}, 400);
					nextPhone = trimmed;
				}
			}
			const nextFullName = full_name !== void 0 ? String(full_name).trim() : existingAccount.full_name;
			const nextAvatar = avatar_url !== void 0 ? String(avatar_url) : existingAccount.avatar_url || "";
			const nextBranch = service_branch !== void 0 ? normalizeServiceBranch(service_branch) : existingAccount.service_branch || "";
			const nextOnboarded = branch_onboarded !== void 0 ? branch_onboarded ? 1 : 0 : existingAccount.branch_onboarded;
			await env.DB.prepare(`UPDATE users
         SET full_name = ?, phone_number = ?, phone_verified = ?, avatar_url = ?, service_branch = ?, branch_onboarded = ?
         WHERE id = ?`).bind(nextFullName, nextPhone, nextPhoneVerified, nextAvatar, nextBranch, nextOnboarded, existingAccount.id).run();
			const updated = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(existingAccount.id).first();
			return c.json({
				success: true,
				message: "Profile updated successfully",
				user: updated ? buildPublicUser(updated) : null
			});
		} catch (err) {
			console.error("Profile error:", err);
			return c.json({
				success: false,
				message: "Failed to update profile"
			}, 500);
		}
	});
	app.post("/user/change-password", async (c) => {
		try {
			const { email, current_password, new_password } = await c.req.json();
			const user = await findUser(env.DB, email);
			if (!user) return c.json({
				success: false,
				message: "User not found"
			}, 404);
			if (user.password_hash && !verifyPassword(String(current_password || ""), user.password_hash)) return c.json({
				success: false,
				message: "Current password is incorrect"
			}, 400);
			if (!new_password || String(new_password).length < 6) return c.json({
				success: false,
				message: "New password must be at least 6 characters"
			}, 400);
			const newHash = hashPassword(String(new_password));
			await env.DB.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(newHash, user.id).run();
			return c.json({
				success: true,
				message: "Password updated successfully"
			});
		} catch {
			return c.json({
				success: false,
				message: "Server error changing password"
			}, 500);
		}
	});
	app.post("/user/2fa/setup", async (c) => {
		try {
			const { email } = await c.req.json();
			const cleanEmail = String(email || "").trim().toLowerCase();
			if (!cleanEmail) return c.json({
				success: false,
				message: "Email is required to set up 2FA"
			}, 400);
			const secret = generateTotpSecret();
			const issuer = "Astrebar";
			const otpauthUrl = `otpauth://totp/${encodeURIComponent(`${issuer}:${cleanEmail}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
			await putChallenge(env.DB, `2fa_setup:${cleanEmail}`, "2fa_setup", { secret }, Date.now() + 9e5);
			const svg = await import_lib.toString(otpauthUrl, {
				type: "svg",
				width: 176,
				margin: 2,
				errorCorrectionLevel: "M",
				color: {
					dark: "#111111",
					light: "#FFFFFF"
				}
			});
			const qrDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
			return c.json({
				success: true,
				secret,
				formattedSecret: formatSecretKey(secret),
				otpauthUrl,
				qrDataUrl
			});
		} catch (err) {
			console.error("2FA setup error:", err);
			return c.json({
				success: false,
				message: "Failed to generate 2FA setup QR code"
			}, 500);
		}
	});
	app.post("/user/2fa/verify-setup", async (c) => {
		try {
			const { email, code } = await c.req.json();
			const cleanEmail = String(email || "").trim().toLowerCase();
			const key = `2fa_setup:${cleanEmail}`;
			const ch = await getChallenge(env.DB, key);
			if (!ch || Date.now() > ch.expires_at) {
				await deleteChallenge(env.DB, key);
				return c.json({
					success: false,
					message: "Setup session expired. Please generate a new QR code."
				}, 400);
			}
			if (!verifyTotpCode(ch.payload.secret, code, 1)) return c.json({
				success: false,
				message: "Invalid 6-digit code. Please check your authenticator app and try again."
			}, 400);
			await env.DB.prepare("UPDATE users SET two_factor_enabled = 1, two_factor_secret = ? WHERE lower(email) = ?").bind(ch.payload.secret, cleanEmail).run();
			await deleteChallenge(env.DB, key);
			return c.json({
				success: true,
				enabled: true,
				message: "Two-Factor Authentication is now active!"
			});
		} catch {
			return c.json({
				success: false,
				message: "Server error enabling 2FA"
			}, 500);
		}
	});
	const handle2faToggle = async (c, forceDisable = false) => {
		try {
			const { email, enabled } = await c.req.json();
			const shouldEnable = forceDisable ? false : Boolean(enabled);
			const cleanEmail = String(email || "").trim().toLowerCase();
			if (!shouldEnable) await env.DB.prepare("UPDATE users SET two_factor_enabled = 0, two_factor_secret = NULL WHERE lower(email) = ?").bind(cleanEmail).run();
			else await env.DB.prepare("UPDATE users SET two_factor_enabled = 1 WHERE lower(email) = ?").bind(cleanEmail).run();
			return c.json({
				success: true,
				enabled: shouldEnable,
				message: shouldEnable ? "Two-Factor Authentication enabled" : "Two-Factor Authentication disabled"
			});
		} catch {
			return c.json({
				success: false,
				message: "Server error setting 2FA"
			}, 500);
		}
	};
	app.post("/user/2fa", (c) => handle2faToggle(c, false));
	app.post("/user/2fa/disable", (c) => handle2faToggle(c, true));
	app.post("/user/settings", async (c) => {
		try {
			const { email, language, theme, preferences } = await c.req.json();
			const user = await findUser(env.DB, email);
			if (!user) return c.json({
				success: true,
				message: "Settings saved",
				language,
				theme,
				preferences
			});
			let currentPrefs = {};
			try {
				if (user.preferences) currentPrefs = JSON.parse(user.preferences);
			} catch {}
			const mergedPrefs = {
				...currentPrefs,
				...preferences || {}
			};
			await env.DB.prepare("UPDATE users SET language = COALESCE(?, language), theme = COALESCE(?, theme), preferences = ? WHERE id = ?").bind(language || null, theme || null, JSON.stringify(mergedPrefs), user.id).run();
			return c.json({
				success: true,
				message: "Settings saved",
				language: language || user.language,
				theme: theme || user.theme,
				preferences: mergedPrefs
			});
		} catch {
			return c.json({
				success: false,
				message: "Failed to save settings"
			}, 500);
		}
	});
	app.post("/user/me", async (c) => {
		try {
			const { email, discord_id } = await c.req.json();
			const account = await findUser(env.DB, email, discord_id);
			if (!account) return c.json({
				success: false,
				message: "User not found"
			}, 404);
			return c.json({
				success: true,
				user: buildPublicUser(account)
			});
		} catch {
			return c.json({
				success: false,
				message: "Failed to fetch user"
			}, 500);
		}
	});
	app.post("/auth/forgot-password/send", async (c) => {
		try {
			const { email } = await c.req.json();
			const cleanEmail = String(email || "").trim().toLowerCase();
			if (!cleanEmail || !cleanEmail.includes("@")) return c.json({
				success: false,
				message: "Please enter a valid email address"
			}, 400);
			const account = await findUser(env.DB, cleanEmail);
			if (!account) return c.json({
				success: false,
				code: "USER_NOT_FOUND",
				message: "No account found with that email address"
			}, 404);
			const otpKey = `reset:${cleanEmail}`;
			const now = Date.now();
			const existing = await getChallenge(env.DB, otpKey);
			if (existing && existing.cooldown_until > now) {
				const waitSec = Math.ceil((existing.cooldown_until - now) / 1e3);
				return c.json({
					success: false,
					code: "COOLDOWN",
					retry_after: waitSec,
					message: `Please wait ${waitSec}s before requesting another reset code`
				}, 429);
			}
			const otpCode = generateSixDigitOtp();
			const salt = randomHex(12);
			const refCode = generateOtpRef();
			const delivery = account.discord_id && (env.DISCORD_OTP_BOT_TOKEN || env.DISCORD_BOT_TOKEN) ? await sendDiscordDm(env, account.discord_id, "Astrebar Password Reset", "Use this verification code to reset your Astrebar password.", otpCode, refCode) : await sendResendEmail(env, account.email, `Astrebar Password Reset Code: ${otpCode} (Ref: ${refCode})`, `<p>Your Astrebar password reset code is <strong>${otpCode}</strong> (Ref: ${refCode}). Expires in 5 minutes.</p>`);
			await putChallenge(env.DB, otpKey, "reset", {
				salt,
				codeHash: hashOtpCode(otpCode, salt),
				refCode,
				attempts: 0
			}, now + 3e5, now + 6e4);
			const payload = {
				success: true,
				ref_code: refCode,
				expires_in: 300,
				cooldown: 60,
				delivery_channel: delivery.channel,
				delivery_mode: delivery.deliveryMode,
				destination: delivery.destination
			};
			if (delivery.deliveryMode === "dev") payload.dev_otp = otpCode;
			return c.json(payload);
		} catch {
			return c.json({
				success: false,
				message: "Failed to send password reset code"
			}, 500);
		}
	});
	app.post("/auth/forgot-password/reset", async (c) => {
		try {
			const { email, code, new_password } = await c.req.json();
			const cleanEmail = String(email || "").trim().toLowerCase();
			const cleanedCode = String(code || "").replace(/\D/g, "");
			if (!cleanEmail || cleanedCode.length !== 6) return c.json({
				success: false,
				message: "Email and 6-digit OTP code are required"
			}, 400);
			if (!new_password || String(new_password).length < 6) return c.json({
				success: false,
				message: "New password must be at least 6 characters"
			}, 400);
			const otpKey = `reset:${cleanEmail}`;
			const ch = await getChallenge(env.DB, otpKey);
			if (!ch || Date.now() > ch.expires_at) {
				await deleteChallenge(env.DB, otpKey);
				return c.json({
					success: false,
					message: "Reset code expired. Please request a new code."
				}, 400);
			}
			if (!timingSafeHexEqual(hashOtpCode(cleanedCode, ch.payload.salt), ch.payload.codeHash)) {
				const attempts = ch.payload.attempts + 1;
				if (attempts >= 5) {
					await deleteChallenge(env.DB, otpKey);
					return c.json({
						success: false,
						message: "Too many failed attempts. Please request a new code."
					}, 400);
				}
				await putChallenge(env.DB, otpKey, "reset", {
					...ch.payload,
					attempts
				}, ch.expires_at, ch.cooldown_until);
				return c.json({
					success: false,
					message: "Invalid 6-digit verification code"
				}, 400);
			}
			await deleteChallenge(env.DB, otpKey);
			const newHash = hashPassword(String(new_password));
			await env.DB.prepare("UPDATE users SET password_hash = ? WHERE lower(email) = ?").bind(newHash, cleanEmail).run();
			return c.json({
				success: true,
				message: "Password has been reset successfully"
			});
		} catch {
			return c.json({
				success: false,
				message: "Server error resetting password"
			}, 500);
		}
	});
	app.post("/user/progress/get", async (c) => {
		try {
			const { email, discord_id } = await c.req.json();
			const account = await findUser(env.DB, email, discord_id);
			if (!account) return c.json({
				success: true,
				progress: defaultStudyProgress()
			});
			const row = await env.DB.prepare("SELECT progress_json FROM user_study_progress WHERE user_id = ?").bind(account.id).first();
			const parsed = row?.progress_json ? JSON.parse(row.progress_json) : null;
			return c.json({
				success: true,
				progress: normalizeStudyProgress(parsed)
			});
		} catch {
			return c.json({
				success: false,
				message: "Failed to load study progress"
			}, 500);
		}
	});
	app.post("/user/progress/sync", async (c) => {
		try {
			const { email, discord_id, progress } = await c.req.json();
			const account = await findUser(env.DB, email, discord_id);
			const normalized = normalizeStudyProgress(progress);
			if (account) await env.DB.prepare(`INSERT INTO user_study_progress (user_id, progress_json, updated_at)
           VALUES (?, ?, datetime('now'))
           ON CONFLICT(user_id) DO UPDATE SET progress_json = excluded.progress_json, updated_at = datetime('now')`).bind(account.id, JSON.stringify(normalized)).run();
			return c.json({
				success: true,
				progress: normalized
			});
		} catch {
			return c.json({
				success: false,
				message: "Failed to save study progress"
			}, 500);
		}
	});
	app.post("/user/focus-session", async (c) => {
		try {
			const { email, discord_id, lesson_title, duration_minutes } = await c.req.json();
			const mins = Math.max(1, Math.min(300, Math.round(Number(duration_minutes) || 25)));
			const title = String(lesson_title || "Focus Session").trim().slice(0, 200);
			const nowIso = (/* @__PURE__ */ new Date()).toISOString();
			const todayStr = nowIso.slice(0, 10);
			const entry = {
				id: Date.now(),
				lessonTitle: title,
				durationMinutes: mins,
				completedAt: nowIso
			};
			const account = await findUser(env.DB, email, discord_id);
			let savedProgress = null;
			if (account) {
				await env.DB.prepare("INSERT INTO focus_sessions (user_id, lesson_title, duration_minutes) VALUES (?, ?, ?)").bind(account.id, title, mins).run();
				const row = await env.DB.prepare("SELECT progress_json FROM user_study_progress WHERE user_id = ?").bind(account.id).first();
				const cur = normalizeStudyProgress(row?.progress_json ? JSON.parse(row.progress_json) : null);
				cur.focusSessions.unshift(entry);
				cur.focusSessions = cur.focusSessions.slice(0, 200);
				if (!cur.studyDates.includes(todayStr)) {
					cur.studyDates.push(todayStr);
					cur.studyDates.sort();
				}
				await env.DB.prepare(`INSERT INTO user_study_progress (user_id, progress_json, updated_at)
           VALUES (?, ?, datetime('now'))
           ON CONFLICT(user_id) DO UPDATE SET progress_json = excluded.progress_json, updated_at = datetime('now')`).bind(account.id, JSON.stringify(cur)).run();
				savedProgress = cur;
			}
			return c.json({
				success: true,
				session: entry,
				progress: savedProgress
			});
		} catch {
			return c.json({
				success: false,
				message: "Failed to record focus session"
			}, 500);
		}
	});
	const normalizeAnswerKeyInput = (raw) => {
		const mapChoice = (val) => {
			const s = String(val ?? "").trim().toUpperCase();
			if (s === "A" || s === "ก" || s === "1") return "A";
			if (s === "B" || s === "ข" || s === "2") return "B";
			if (s === "C" || s === "ค" || s === "3") return "C";
			if (s === "D" || s === "ง" || s === "4") return "D";
			return null;
		};
		let source = raw;
		if (typeof raw === "string") {
			const trimmed = raw.trim();
			if (!trimmed) return {};
			try {
				source = JSON.parse(trimmed);
			} catch {
				return {};
			}
		}
		if (!source || typeof source !== "object" || Array.isArray(source)) return {};
		const out = {};
		for (const [k, v] of Object.entries(source)) {
			const qNum = Number(k);
			const ch = mapChoice(v);
			if (Number.isInteger(qNum) && qNum >= 1 && qNum <= 200 && ch) out[String(qNum)] = ch;
		}
		return out;
	};
	const normalizeQuestionCount = (raw, keyObj) => {
		const maxKey = Object.keys(keyObj).reduce((m, k) => Math.max(m, Number(k) || 0), 0);
		const n = Math.round(Number(raw) || 0);
		if (n >= 1 && n <= 200) return Math.max(n, maxKey);
		return maxKey > 0 ? maxKey : 0;
	};
	app.get("/mock-tests", async (c) => {
		try {
			const { results } = await env.DB.prepare("SELECT id, title, subject, meta_info, pdf_url, pages, size_kb, answer_key, question_count FROM mock_tests ORDER BY id ASC").all();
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
					questionCount: normalizeQuestionCount(r.question_count, answerKey)
				};
			});
			c.header("Cache-Control", "no-cache");
			return c.json(list);
		} catch (err) {
			console.error("Error fetching mock tests:", err);
			return c.json({ error: "Failed to load mock tests" }, 500);
		}
	});
	app.post("/mock-tests", async (c) => {
		try {
			const { title, subject, meta, pdfUrl, answerKey, questionCount, email, discord_id } = await c.req.json();
			const requester = await findUser(env.DB, email, discord_id);
			if (!requester || requester.role !== "admin") return c.json({
				success: false,
				message: "Only administrators can add PDF mock tests."
			}, 403);
			if (!title || !subject) return c.json({
				success: false,
				message: "Title and subject are required"
			}, 400);
			const cleanUrl = String(pdfUrl || "").replace(/^\.\//, "/");
			const normKey = normalizeAnswerKeyInput(answerKey);
			const normCount = normalizeQuestionCount(questionCount, normKey);
			const keyJson = Object.keys(normKey).length > 0 ? JSON.stringify(normKey) : "";
			const res = await env.DB.prepare("INSERT INTO mock_tests (title, subject, meta_info, pdf_url, answer_key, question_count, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(String(title).trim(), String(subject).trim(), meta || "150 Questions • 180 Mins", cleanUrl, keyJson, normCount, requester.id).run();
			return c.json({
				success: true,
				test: {
					id: res.meta.last_row_id,
					title: String(title).trim(),
					subject: String(subject).trim(),
					meta: meta || "150 Questions • 180 Mins",
					pdfUrl: cleanUrl,
					answerKey: normKey,
					questionCount: normCount
				}
			});
		} catch {
			return c.json({
				success: false,
				message: "Failed to save mock test"
			}, 500);
		}
	});
	app.put("/mock-tests/answer-key", async (c) => {
		try {
			const { id, answerKey, questionCount, email, discord_id } = await c.req.json();
			const requester = await findUser(env.DB, email, discord_id);
			if (!requester || requester.role !== "admin") return c.json({
				success: false,
				message: "Only administrators can edit answer keys."
			}, 403);
			if (!id) return c.json({
				success: false,
				message: "Mock test ID is required"
			}, 400);
			const normKey = normalizeAnswerKeyInput(answerKey);
			const normCount = normalizeQuestionCount(questionCount, normKey);
			const keyJson = Object.keys(normKey).length > 0 ? JSON.stringify(normKey) : "";
			await env.DB.prepare("UPDATE mock_tests SET answer_key = ?, question_count = ? WHERE id = ?").bind(keyJson, normCount, id).run();
			return c.json({
				success: true,
				id,
				answerKey: normKey,
				questionCount: normCount
			});
		} catch {
			return c.json({
				success: false,
				message: "Failed to save answer key"
			}, 500);
		}
	});
	app.put("/mock-tests", async (c) => {
		try {
			const { id, title, subject, meta, pdfUrl, answerKey, questionCount, email, discord_id } = await c.req.json();
			const requester = await findUser(env.DB, email, discord_id);
			if (!requester || requester.role !== "admin") return c.json({
				success: false,
				message: "Only administrators can edit PDF mock tests."
			}, 403);
			if (!id || !title || !subject) return c.json({
				success: false,
				message: "ID, title, and subject are required"
			}, 400);
			const cleanUrl = String(pdfUrl || "").replace(/^\.\//, "/");
			if (answerKey !== void 0 || questionCount !== void 0) {
				const existing = await env.DB.prepare("SELECT answer_key, question_count FROM mock_tests WHERE id = ?").bind(id).first();
				const normKey = answerKey !== void 0 ? normalizeAnswerKeyInput(answerKey) : normalizeAnswerKeyInput(existing?.answer_key);
				const normCount = questionCount !== void 0 ? normalizeQuestionCount(questionCount, normKey) : normalizeQuestionCount(existing?.question_count, normKey);
				const keyJson = Object.keys(normKey).length > 0 ? JSON.stringify(normKey) : "";
				await env.DB.prepare("UPDATE mock_tests SET title = ?, subject = ?, meta_info = ?, pdf_url = ?, answer_key = ?, question_count = ? WHERE id = ?").bind(String(title).trim(), String(subject).trim(), meta || "", cleanUrl, keyJson, normCount, id).run();
				return c.json({
					success: true,
					test: {
						id,
						title: String(title).trim(),
						subject: String(subject).trim(),
						meta,
						pdfUrl: cleanUrl,
						answerKey: normKey,
						questionCount: normCount
					}
				});
			}
			await env.DB.prepare("UPDATE mock_tests SET title = ?, subject = ?, meta_info = ?, pdf_url = ? WHERE id = ?").bind(String(title).trim(), String(subject).trim(), meta || "", cleanUrl, id).run();
			const updated = await env.DB.prepare("SELECT answer_key, question_count FROM mock_tests WHERE id = ?").bind(id).first();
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
					questionCount: normalizeQuestionCount(updated?.question_count, normKey)
				}
			});
		} catch {
			return c.json({
				success: false,
				message: "Failed to update mock test"
			}, 500);
		}
	});
	app.delete("/mock-tests", async (c) => {
		try {
			const { id, email, discord_id } = await c.req.json();
			const requester = await findUser(env.DB, email, discord_id);
			if (!requester || requester.role !== "admin") return c.json({
				success: false,
				message: "Only administrators can delete PDF mock tests."
			}, 403);
			await env.DB.prepare("DELETE FROM mock_tests WHERE id = ?").bind(id).run();
			return c.json({ success: true });
		} catch {
			return c.json({
				success: false,
				message: "Failed to delete mock test"
			}, 500);
		}
	});
	app.get("/practice-lessons", async (c) => {
		const lessons = await loadPracticeLessons(env.DB);
		c.header("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
		return c.json(lessons);
	});
	app.post("/practice-lessons", async (c) => {
		try {
			const { lesson, email, discord_id } = await c.req.json();
			const requester = await findUser(env.DB, email, discord_id);
			if (!requester || requester.role !== "admin") return c.json({
				success: false,
				message: "Only administrators can manage practice lessons."
			}, 403);
			if (!lesson?.en?.title || !Array.isArray(lesson.en.questions) || lesson.en.questions.length === 0) return c.json({
				success: false,
				message: "Lesson title and at least one question are required"
			}, 400);
			const current = await loadPracticeLessons(env.DB);
			const existingCount = await env.DB.prepare("SELECT COUNT(*) as cnt FROM practice_lessons").first();
			if (!existingCount || existingCount.cnt === 0) for (let i = 0; i < current.length; i++) await env.DB.prepare("INSERT OR IGNORE INTO practice_lessons (id, sort_order, data_json) VALUES (?, ?, ?)").bind(current[i].id, i, JSON.stringify(current[i])).run();
			const newLesson = {
				id: `lesson-${Date.now()}`,
				en: lesson.en,
				th: lesson.th || lesson.en
			};
			await env.DB.prepare("INSERT INTO practice_lessons (id, sort_order, data_json) VALUES (?, ?, ?)").bind(newLesson.id, current.length, JSON.stringify(newLesson)).run();
			const lessons = await loadPracticeLessons(env.DB);
			return c.json({
				success: true,
				lesson: newLesson,
				lessons
			});
		} catch {
			return c.json({
				success: false,
				message: "Failed to save practice lesson"
			}, 500);
		}
	});
	app.delete("/practice-lessons", async (c) => {
		try {
			const { id, email, discord_id } = await c.req.json();
			const requester = await findUser(env.DB, email, discord_id);
			if (!requester || requester.role !== "admin") return c.json({
				success: false,
				message: "Only administrators can manage practice lessons."
			}, 403);
			if ((await loadPracticeLessons(env.DB)).length <= 1) return c.json({
				success: false,
				message: "Cannot delete the last remaining lesson"
			}, 400);
			await env.DB.prepare("DELETE FROM practice_lessons WHERE id = ?").bind(String(id)).run();
			const lessons = await loadPracticeLessons(env.DB);
			return c.json({
				success: true,
				lessons
			});
		} catch {
			return c.json({
				success: false,
				message: "Failed to delete practice lesson"
			}, 500);
		}
	});
	app.all("*", (c) => c.json({
		success: false,
		error: "API endpoint not found"
	}, 404));
	return app;
}
// src/pages/api/[...route].ts
var ____route__exports = /* @__PURE__ */ __exportAll({
	ALL: () => ALL,
	prerender: () => false
});
var ALL = async ({ request }) => {
	return createApiApp(env).fetch(request);
};
// \0virtual:astro:page:src/pages/api/[...route]@_@ts
var page = () => ____route__exports;
export { page };

//# sourceMappingURL=_.._CRsBwcyF.mjs.map