// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
	output: 'static',
	adapter: cloudflare({
		imageService: 'compile',
	}),
	integrations: [react()],
	prefetch: {
		prefetchAll: true,
		defaultStrategy: 'hover',
	},
	build: {
		inlineStylesheets: 'auto',
	},
});
