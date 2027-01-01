import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Build stamp: commit SHA in GitHub Actions, unique local stamp
// otherwise. Baked into the bundle (__BUILD_VERSION__), the index.html
// meta tag, and dist/version.json so the running page can detect a
// newer deploy and reload itself once — the permanent link stays
// clean, no ?v= cache-busting links needed. See
// src/utils/updateCheck.js.
const buildVersion = process.env.GITHUB_SHA
  ? process.env.GITHUB_SHA.slice(0, 12)
  : `local-${Date.now().toString(36)}`;

function buildStampPlugin() {
  return {
    name: 'instprint-build-stamp',
    transformIndexHtml(html) {
      return html.replace(
        '</head>',
        `    <meta name="instprint-build" content="${buildVersion}" />\n  </head>`,
      );
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: buildVersion, builtAt: new Date().toISOString() }),
      });
    },
  };
}

// base matches the GitHub Pages project path:
// https://aadarsh-rajput.github.io/instprint-website/
export default defineConfig({
  plugins: [react(), buildStampPlugin()],
  base: '/instprint-website/',
  define: {
    __BUILD_VERSION__: JSON.stringify(buildVersion),
  },
});
