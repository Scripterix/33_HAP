import { defineConfig } from 'astro/config';
export default defineConfig({
  output: 'static',
  redirects: {
    '/sny/2026-11-21-miasto-o-stalym-ziarnie': '/sny/miasto-o-stalym-ziarnie'
  }
});
