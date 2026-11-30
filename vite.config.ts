
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type UserConfig } from 'vite';

export default defineConfig((): UserConfig => ({
  // Vercel hosts the application at the domain root
  base: '/',

  // Vercel serves files from the public directory
  publicDir: false as const,

  build: {
    outDir: 'public',
    emptyOutDir: false,
  },

  plugins: [
    react(),
    tailwindcss(),

    // Preserve unbundled source assets
    {
      name: 'copy-unbundled-src-assets',
      apply: 'build' as const,

      closeBundle(error?: Error): void {
        if (error) return;

        const srcAssets = path.resolve(__dirname, 'src/assets');
        const publicAssets = path.resolve(
          __dirname,
          'public/src/assets'
        );

        if (fs.existsSync(srcAssets)) {
          fs.cpSync(srcAssets, publicAssets, {
            recursive: true,
            force: true,
          });
        }
      },
    },
  ],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },

  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
}));
