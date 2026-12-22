import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteStaticCopy } from 'vite-plugin-static-copy';

export default defineConfig({
  plugins: [
    react(),
    viteStaticCopy({
      targets: [{ src: 'node_modules/@eveshipfit/images/dist/images/*', dest: 'esf-images', rename: { stripBase: true } }],
    }),
  ],
  build: { target: 'es2022' },
});
