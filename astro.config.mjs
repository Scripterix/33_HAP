import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import cleanDreamTitleRemark from './src/lib/remark-clean-dream-title.mjs';
export default defineConfig({
  markdown: { processor: satteri({ mdastPlugins: [cleanDreamTitleRemark] }) },
  output: 'static',
  redirects: {
    '/sny/2026-11-21-miasto-o-stalym-ziarnie': '/sny/miasto-o-stalym-ziarnie'
  }
});
