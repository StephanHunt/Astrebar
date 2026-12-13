import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { createApiApp, type WorkerEnv } from '../../lib/api-app';

export const prerender = false;

export const ALL: APIRoute = async ({ request }) => {
	const app = createApiApp(env as unknown as WorkerEnv);
	return app.fetch(request);
};
