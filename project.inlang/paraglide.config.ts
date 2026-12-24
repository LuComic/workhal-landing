import { defineConfig } from '@inlang/paraglide-js';

export default defineConfig({
	outdir: './src/lib/paraglide',
	emitTsDeclarations: true,
	// Keep development and production on the same generated module layout.
	// Switching layouts in one outdir can leave a running dev server with stale imports.
	outputStructure: 'locale-modules',
	strategy: ['url', 'cookie', 'preferredLanguage', 'baseLocale'],
	routeStrategies: [
		{ match: '/robots.txt', exclude: true },
		{ match: '/sitemap.xml', exclude: true }
	],
	cookieMaxAge: 60 * 60 * 24 * 365,
	urlPatterns: [
		{
			pattern: '/',
			localized: [
				['et', '/et'],
				['en', '/en']
			]
		},
		{
			pattern: '/:path(.*)?',
			localized: [
				['et', '/et/:path(.*)?'],
				['en', '/en/:path(.*)?']
			]
		}
	]
});
