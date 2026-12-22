import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

// Production (ukanm.ru, domain root) vs. GitHub Pages test copy (/anm-website).
// Build production with:  DEPLOY_TARGET=production pnpm build
const isProduction = process.env.DEPLOY_TARGET === 'production';

// The Pages host is <owner>.github.io, so it moves when the repository is
// transferred. Actions sets GITHUB_REPOSITORY_OWNER; outside CI nothing reads
// `site` except the sitemap, so the fallback only has to be a valid URL.
const pagesHost = process.env.GITHUB_REPOSITORY_OWNER
  ? `https://${process.env.GITHUB_REPOSITORY_OWNER.toLowerCase()}.github.io`
  : 'https://example.github.io';

export default defineConfig({
  site: isProduction ? 'https://ukanm.ru' : pagesHost,
  base: isProduction ? '/' : '/anm-website',
  output: 'static',
  // The Russian «О компании» is one page now; the two pages it replaced keep
  // their URLs and land on the matching section.
  redirects: {
    '/about/company/': `${isProduction ? '' : '/anm-website'}/about/#history`,
    '/territory/': `${isProduction ? '' : '/anm-website'}/about/#location`,
  },
  integrations: [
    react(),
    sitemap({
      i18n: {
        defaultLocale: 'ru',
        locales: {
          ru: 'ru-RU',
          en: 'en-US',
        },
      },
    }),
  ],
  build: {
    format: 'directory',
  },
  vite: {
    define: {
      'import.meta.env.PUBLIC_DEPLOY_TARGET': JSON.stringify(isProduction ? 'production' : 'staging'),
    },
  },
  image: {
    service: { entrypoint: 'astro/assets/services/sharp' },
  },
});
