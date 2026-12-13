import { bindings, defineConfig } from 'cf/config';
import * as entrypoint from '@astrojs/cloudflare/entrypoints/server' with { type: 'cf-worker' };

export default defineConfig({
	worker: {
		name: 'astrebar',
		compatibilityDate: '2026-12-12',
		compatibilityFlags: ['nodejs_compat', 'global_fetch_strictly_public'],
		entrypoint,
		env: {
			ASSETS: bindings.assets(),
			DB: bindings.d1({ id: 'fb7e9bef-6c44-45b9-93f0-9a32877ffd30', name: 'astrebar-db' }),
			DISCORD_CLIENT_ID: bindings.text('1573746529884311582'),
			GITHUB_PDF_BASE_URL: bindings.text('https://github.com/StephanHunt/Astrebar/releases/download/v1.0'),
		},
		observability: {
			enabled: true,
			traces: {
				enabled: true,
			},
		},
	},
});
