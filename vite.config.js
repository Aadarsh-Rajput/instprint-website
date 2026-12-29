import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base matches the GitHub Pages project path:
// https://aadarsh-rajput.github.io/instprint-website/
export default defineConfig({
  plugins: [react()],
  base: '/instprint-website/',
});
